# Runbook: запуск Single CTS + бот ОУ

Актуальность: сверено по официальной документации eXpress **12 февраля 2026**.

Источники:
- https://docs.express.ms/server-installation/installation/installing-cts/
- https://docs.express.ms/server-installation/installation/installing-cts/media-server/
- https://docs.express.ms/server-installation/installation/installing-cts/cts/single-cts/
- https://docs.express.ms/chatbots/developer-guide/api/bot-api/

## 1. Цель текущего запуска

Поднять минимальный рабочий контур:

- `Media server`
- `Single CTS`
- backend бота из этого проекта
- регистрация бота в админке CTS
- тест команды `/ou_report` в групповом чате ОУ

## 2. Что нужно до старта

Чеклист входных данных:

- `FQDN` для Media (пример: `media.company.local`)
- `FQDN` для CTS (пример: `cts.company.local`)
- TLS сертификаты и ключи для Media и CTS (`express.crt`, `express.key`)
- Доступы к Docker registry eXpress: `Login/Password`
- Параметры от вендора/партнера: `cts_id`, `rts_host`, `rts_id`, `rts_token`
- Белый IP для Media (или корректная NAT 1:1 схема)
- Открытые сетевые порты для Media и CTS

Критично проверить время на серверах:

- NTP должен быть синхронизирован на всех узлах (JWT очень чувствителен ко времени).

## 3. Порядок работ

Работаем строго по порядку:

1. Развернуть Media.
2. Развернуть Single CTS.
3. Подключить Media к CTS через `turnserver_shared_key`.
4. Запустить backend бота.
5. Создать бота в админке CTS.
6. Добавить бота в рабочий чат ОУ.
7. Проверить end-to-end команду `/ou_report`.

## 4. Этап A: Media server

## A1. Базовая подготовка Media

```bash
apt update
apt install -y chrony
systemctl enable chrony
systemctl restart chrony
chronyc sources -v
```

Проверка:

- `chronyc sources -v` показывает рабочие источники времени.

## A2. Установка Media контейнеров

```bash
docker login -u Login -p Password registry.public.express
docker run --rm registry.public.express/dpl:voex-release dpl-install | bash

mkdir -p /opt/express-voice
cd /opt/express-voice
echo DPL_IMAGE_TAG=voex-release > dpl.env
dpl --init
```

## A3. Сертификаты и DH

```bash
cd /opt/express-voice
mkdir -p certs
cp /path/to/media-cert-chain.crt certs/express.crt
cp /path/to/media-unencrypted.key certs/express.key
openssl dhparam -out certs/dhparam.pem 2048
```

## A4. Настройка `/opt/express-voice/settings.yaml`

Минимально проверить/задать:

- `ccs_host: media FQDN`
- `api_internal_token: <strong-token>`
- `turnserver_external_ip: [<public-ip>]`
- `turnserver_shared_key: <generated-key>`
- `turnserver_listening_ip: <bind-ip>`
- `janus_keep_private_host: true` и `janus_nat_1_1_mapping` при NAT 1:1

Генерация `turnserver_shared_key`:

```bash
cat /proc/sys/kernel/random/uuid | tr -d '-' | base64 | cut -b 1-22
```

Сохраните ключ отдельно: он понадобится в `Single CTS`.

## A5. Подъем Media

```bash
cd /opt/express-voice
dpl -p
dpl -d
```

Проверка:

- контейнеры Media подняты (`docker ps`)
- порт управления Janus доступен внутри хоста (`172.17.0.1:8188` или ваш bind)

## 5. Этап B: Single CTS

## B1. Установка контейнеров CTS

```bash
docker login -u Login -p Password registry.public.express
docker run --rm registry.public.express/dpl:cts-release dpl-install | bash

mkdir -p /opt/express
cd /opt/express
echo DPL_IMAGE_TAG=cts-release > dpl.env
dpl --init
```

## B2. Сертификаты CTS

```bash
cd /opt/express
mkdir -p certs
cp /path/to/cts-cert-chain.crt certs/express.crt
cp /path/to/cts-unencrypted.key certs/express.key
```

## B3. Мониторинг агенты (рекомендуется)

```bash
cd /opt/express
dpl cadvinstall
dpl nxinstall
```

Проверка:

- процессы `cadvisor` и `node_exporter` запущены.

## B4. Настройка `/opt/express/settings.yaml`

Обязательное для вашего случая:

- `ccs_host: <cts-fqdn>`
- `cts_id: '<from-vendor>'`
- `rts_host: '<from-vendor>'`
- `rts_id: '<from-vendor>'`
- `rts_token` значение из закрытого канала поставщика, не хранить в Git
- `janus_enabled: true`
- `janus_url: ws://172.17.0.1:8188`
- `turnserver_shared_key: <key-from-media>`

Опционально:

- `admin_url: /not-admin`
- `admin_allow`, `prometheus_allow`
- `le_email` при Let's Encrypt

## B5. Подъем CTS

```bash
cd /opt/express
dpl -d
```

Проверка:

- web-админка CTS открывается по `https://<cts-fqdn>/admin` (или ваш `admin_url`)
- сервисы в `docker ps` в статусе `Up`

## 6. Этап C: Подключение backend бота

В этом проекте backend уже готов как MVP-каркас.

## C1. Запуск backend

```bash
cd /home/express
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
```

Заполнить `.env`:

- `BOT_ID` (после создания бота в CTS)
- `BOT_SECRET_KEY` (после создания бота в CTS)
- `BOTX_ALLOWED_ISSUERS` (FQDN вашего BotX/CTS)

Запуск:

```bash
set -a
source .env
set +a
.venv/bin/uvicorn src.app:app --host 0.0.0.0 --port 8080
```

Проверка:

- `GET /status` возвращает `status=ok`

## 7. Этап D: Создание бота в админке CTS

Создайте бота и заполните:

- `url`: `https://<bot-backend-fqdn>/command` (или ваш маршрут через gateway/reverse proxy)
- `proto_version: 4`
- `enabled: true`

Для вашего сценария ОУ:

- `allowed_data: all`
- `allow_chat_creating: false`
- `communication_availability: all`
- `show_in_catalog: true`

Сохраните:

- `id` (BOT_ID)
- `secret_key` (BOT_SECRET_KEY)

Внесите их в `.env` backend и перезапустите сервис.

## 8. Этап E: Проверка end-to-end

1. Добавить бота в групповой чат ОУ.
2. Отправить:

```text
/ou_report incident=INC-001 from=2026-02-12T10:00:00Z to=2026-02-12T11:00:00Z target=this_chat
```

3. Убедиться, что бот возвращает отчет.

Если нет ответа:

- проверить доступность backend URL с CTS узла
- проверить JWT ошибки в логах backend
- проверить, что `allowed_data=all` и бот реально добавлен в чат

## 9. Definition of Done для первого запуска

Считаем запуск успешным, когда:

- CTS и Media стабильно работают после рестарта.
- Бот зарегистрирован и получает команды в групповом чате.
- `/ou_report` возвращает отчет без ошибок аутентификации.
- Логи не содержат постоянных 5xx/401 при нормальном сценарии.

## 10. Что делаем сразу после первого успешного запуска

1. Подключаем реальный сбор сообщений инцидента вместо заглушки.
2. Подключаем LLM API и строгую JSON-схему ответа.
3. Включаем маскирование ПДн перед отправкой в LLM.
4. Добавляем публикацию отчета через BotX API в отдельный служебный чат.
