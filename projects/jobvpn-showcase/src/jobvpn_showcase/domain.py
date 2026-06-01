from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from enum import StrEnum


class SubscriptionStatus(StrEnum):
    TRIAL = "trial"
    ACTIVE = "active"
    EXPIRED = "expired"
    BLOCKED = "blocked"


@dataclass(frozen=True)
class UserAccount:
    user_id: str
    status: SubscriptionStatus
    expires_at: datetime
    devices_limit: int = 1

    def is_active(self, now: datetime | None = None) -> bool:
        current_time = now or datetime.now(timezone.utc)
        return self.status in {SubscriptionStatus.TRIAL, SubscriptionStatus.ACTIVE} and self.expires_at > current_time

    def extend(self, days: int, now: datetime | None = None) -> "UserAccount":
        if days <= 0:
            raise ValueError("days must be positive")

        current_time = now or datetime.now(timezone.utc)
        base = max(self.expires_at, current_time)
        return UserAccount(
            user_id=self.user_id,
            status=SubscriptionStatus.ACTIVE,
            expires_at=base + timedelta(days=days),
            devices_limit=self.devices_limit,
        )


@dataclass(frozen=True)
class DeviceAccess:
    device_id: str
    user_id: str
    config_ref: str
    active: bool

