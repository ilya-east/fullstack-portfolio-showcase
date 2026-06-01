# eXpress OU Bot MVP

FastAPI backend MVP for evaluating incident handling quality in enterprise chat
workflows.

This is a safe public project: it contains the real MVP structure and tests, but
no production credentials or customer data.

## Highlights

- `GET /status`
- `POST /command`
- `POST /notification/callback`
- JWT verification with `HS256`, `iss`, `aud`, `exp`, `nbf`, `iat`, `jti`
- Replay protection through `jti`
- `/ou_report` command parsing
- YAML-driven scoring matrix
- Deterministic weighted score calculation
- Text report builder with an analyzer boundary ready for LLM integration
- Tests for auth, command parsing and scoring

## Quick Start

1. Установить зависимости:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

2. Подготовить переменные окружения:

```bash
cp .env.example .env
```

Минимум обязательно заполнить:

- `BOT_ID`
- `BOT_SECRET_KEY`

3. Запустить сервис:

```bash
set -a
source .env
set +a
uvicorn src.app:app --host "${APP_HOST}" --port "${APP_PORT}"
```

## Команда отчета

```text
/ou_report incident=INC-123 from=2026-02-12T10:00:00Z to=2026-02-12T12:00:00Z target=this_chat
```

Параметры:

- `incident` - идентификатор инцидента
- `from` - начало окна анализа (ISO8601)
- `to` - конец окна анализа (ISO8601)
- `target` - `this_chat` или `service_chat`

## Тесты

```bash
pytest -q
```

## Текущее ограничение MVP

Анализ чата пока работает в режиме заглушки: критерии получают базовый балл `3/5`.
Следующий шаг: подключить реальный LLM-анализ сообщений и выдачу доказательств из переписки.

## Why This Matters

The project demonstrates how I approach backend tasks where security and
deterministic business rules matter: validate inputs, isolate trust boundaries,
keep scoring explainable and cover critical paths with tests.
