import time

import jwt
import pytest

from src.auth.jwt_verify import AuthError, ReplayGuard, verify_botx_jwt
from src.settings import Settings


TEST_SIGNING_VALUE = "unit-test-signing-value-with-32-bytes"


def _make_settings() -> Settings:
    return Settings(
        app_host="0.0.0.0",
        app_port=8080,
        bot_id="",
        bot_secret_key=TEST_SIGNING_VALUE,
        bot_secrets={},
        botx_allowed_issuers=("cts.company.local",),
        jwt_replay_ttl_seconds=120,
        matrix_file="src/config/matrix.v1.yaml",
    )


def _make_token(jti: str = "token-1") -> str:
    now = int(time.time())
    claims = {
        "aud": ["bot-id-1"],
        "exp": now + 60,
        "iat": now,
        "iss": "cts.company.local",
        "jti": jti,
        "nbf": now,
    }
    return jwt.encode(claims, TEST_SIGNING_VALUE, algorithm="HS256")


def test_verify_jwt_success() -> None:
    settings = _make_settings()
    replay_guard = ReplayGuard(ttl_seconds=120)
    token = _make_token()
    verified = verify_botx_jwt(f"Bearer {token}", settings, replay_guard)
    assert verified.bot_id == "bot-id-1"
    assert verified.issuer == "cts.company.local"


def test_verify_jwt_replay_is_blocked() -> None:
    settings = _make_settings()
    replay_guard = ReplayGuard(ttl_seconds=120)
    token = _make_token("same-jti")
    verify_botx_jwt(f"Bearer {token}", settings, replay_guard)
    with pytest.raises(AuthError):
        verify_botx_jwt(f"Bearer {token}", settings, replay_guard)
