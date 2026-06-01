from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from .domain import DeviceAccess


class PaymentGateway(Protocol):
    def create_invoice(self, user_id: str, amount_rub: int, description: str) -> str:
        """Return an external payment URL or invoice identifier."""


class AccessProvisioner(Protocol):
    def issue_device_access(self, user_id: str, device_id: str) -> DeviceAccess:
        """Provision VPN access and return a reference, not raw private config."""


@dataclass
class MockPaymentGateway:
    prefix: str = "invoice"

    def create_invoice(self, user_id: str, amount_rub: int, description: str) -> str:
        if amount_rub <= 0:
            raise ValueError("amount must be positive")
        return f"{self.prefix}:{user_id}:{amount_rub}:{description.replace(' ', '-')}"


@dataclass
class MockAccessProvisioner:
    def issue_device_access(self, user_id: str, device_id: str) -> DeviceAccess:
        return DeviceAccess(
            device_id=device_id,
            user_id=user_id,
            config_ref=f"mock-config-ref:{user_id}:{device_id}",
            active=True,
        )

