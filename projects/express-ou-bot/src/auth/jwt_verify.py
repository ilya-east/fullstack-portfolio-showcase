from __future__ import annotations

import threading
import time
from dataclasses import dataclass
from typing import Any

import jwt
from jwt import InvalidTokenError

from src.settings import Settings


class AuthError(Exception):
    pass


@dataclass(frozen=True)
class VerifiedToken:
    bot_id: str
    issuer: str
    jti: str
    exp: int
    claims: dict[str, Any]


class ReplayGuard:
    def __init__(self, ttl_seconds: int) -> None:
        self.ttl_seconds = ttl_seconds
        self._seen: dict[str, float] = {}
        self._lock = threading.Lock()

    def seen_or_add(self, jti: str, exp_unix: int) -> bool:
        now = time.time()
        purge_before = now - self.ttl_seconds
        with self._lock:
            expired = [key for key, ts in self._seen.items() if ts < purge_before]
            for key in expired:
                self._seen.pop(key, None)

            if jti in self._seen:
                return True

            self._seen[jti] = max(float(exp_unix), now)
            return False


def _extract_bearer_token(authorization_header: str | None) -> str:
    if not authorization_header:
        raise AuthError("Missing authorization header")
    parts = authorization_header.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise AuthError("Authorization header must use Bearer token")
    return parts[1].strip()


def _extract_audience_and_bot_id(unverified_claims: dict[str, Any]) -> tuple[str, str]:
    aud_claim = unverified_claims.get("aud")
    if isinstance(aud_claim, str) and aud_claim:
        return aud_claim, aud_claim
    if isinstance(aud_claim, list) and aud_claim and isinstance(aud_claim[0], str):
        return aud_claim[0], aud_claim[0]
    raise AuthError("JWT claim 'aud' is missing or invalid")


def _resolve_secret(bot_id: str, settings: Settings) -> str:
    if bot_id in settings.bot_secrets:
        return settings.bot_secrets[bot_id]
    if settings.bot_secret_key:
        return settings.bot_secret_key
    raise AuthError("No secret key found for bot_id from JWT aud")


def verify_botx_jwt(
    authorization_header: str | None,
    settings: Settings,
    replay_guard: ReplayGuard,
) -> VerifiedToken:
    token = _extract_bearer_token(authorization_header)

    try:
        unverified_claims = jwt.decode(
            token,
            options={
                "verify_signature": False,
                "verify_exp": False,
                "verify_nbf": False,
                "verify_iat": False,
                "verify_aud": False,
            },
            algorithms=["HS256"],
        )
    except InvalidTokenError as exc:
        raise AuthError("Invalid JWT format") from exc

    audience, bot_id = _extract_audience_and_bot_id(unverified_claims)
    secret = _resolve_secret(bot_id, settings)

    try:
        claims = jwt.decode(
            token,
            secret,
            algorithms=["HS256"],
            audience=audience,
            options={"require": ["iss", "aud", "exp", "nbf", "iat", "jti"]},
        )
    except InvalidTokenError as exc:
        raise AuthError(f"JWT verification failed: {exc}") from exc

    issuer = str(claims["iss"])
    if settings.botx_allowed_issuers and issuer not in settings.botx_allowed_issuers:
        raise AuthError(f"JWT issuer '{issuer}' is not trusted")

    jti = str(claims["jti"])
    exp = int(claims["exp"])
    if replay_guard.seen_or_add(jti, exp):
        raise AuthError("Replay detected by JWT jti")

    return VerifiedToken(
        bot_id=bot_id,
        issuer=issuer,
        jti=jti,
        exp=exp,
        claims=claims,
    )

