from __future__ import annotations

import json
import os
from dataclasses import dataclass


def _split_csv(value: str) -> tuple[str, ...]:
    if not value:
        return ()
    return tuple(part.strip() for part in value.split(",") if part.strip())


@dataclass(frozen=True)
class Settings:
    app_host: str
    app_port: int
    bot_id: str
    bot_secret_key: str
    bot_secrets: dict[str, str]
    botx_allowed_issuers: tuple[str, ...]
    jwt_replay_ttl_seconds: int
    matrix_file: str


def load_settings() -> Settings:
    bot_secrets_raw = os.getenv("BOT_SECRETS_JSON", "").strip()
    bot_secrets: dict[str, str] = {}
    if bot_secrets_raw:
        parsed = json.loads(bot_secrets_raw)
        if not isinstance(parsed, dict):
            raise ValueError("BOT_SECRETS_JSON must be a JSON object")
        bot_secrets = {str(k): str(v) for k, v in parsed.items()}

    return Settings(
        app_host=os.getenv("APP_HOST", "0.0.0.0"),
        app_port=int(os.getenv("APP_PORT", "8080")),
        bot_id=os.getenv("BOT_ID", "").strip(),
        bot_secret_key=os.getenv("BOT_SECRET_KEY", "").strip(),
        bot_secrets=bot_secrets,
        botx_allowed_issuers=_split_csv(os.getenv("BOTX_ALLOWED_ISSUERS", "")),
        jwt_replay_ttl_seconds=int(os.getenv("JWT_REPLAY_TTL_SECONDS", "120")),
        matrix_file=os.getenv("MATRIX_FILE", "src/config/matrix.v1.yaml"),
    )

