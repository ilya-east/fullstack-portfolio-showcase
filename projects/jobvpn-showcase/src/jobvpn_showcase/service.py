from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone

from .adapters import AccessProvisioner, PaymentGateway
from .domain import DeviceAccess, UserAccount


@dataclass
class SubscriptionService:
    payment_gateway: PaymentGateway
    access_provisioner: AccessProvisioner
    monthly_price_rub: int = 299

    def start_payment(self, account: UserAccount) -> str:
        return self.payment_gateway.create_invoice(
            user_id=account.user_id,
            amount_rub=self.monthly_price_rub,
            description="JobVPN monthly subscription",
        )

    def provision_device(self, account: UserAccount, device_id: str, now: datetime | None = None) -> DeviceAccess:
        if not account.is_active(now or datetime.now(timezone.utc)):
            raise PermissionError("subscription is not active")

        return self.access_provisioner.issue_device_access(account.user_id, device_id)

