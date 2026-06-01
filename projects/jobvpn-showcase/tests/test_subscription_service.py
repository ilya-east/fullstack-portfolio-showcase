from datetime import datetime, timedelta, timezone

import pytest

from jobvpn_showcase.adapters import MockAccessProvisioner, MockPaymentGateway
from jobvpn_showcase.domain import SubscriptionStatus, UserAccount
from jobvpn_showcase.service import SubscriptionService


def test_start_payment_returns_provider_reference():
    account = UserAccount(
        user_id="demo-user",
        status=SubscriptionStatus.EXPIRED,
        expires_at=datetime.now(timezone.utc) - timedelta(days=1),
    )
    service = SubscriptionService(MockPaymentGateway(), MockAccessProvisioner(), monthly_price_rub=399)

    invoice = service.start_payment(account)

    assert invoice.startswith("invoice:demo-user:399")


def test_active_subscription_can_provision_device():
    account = UserAccount(
        user_id="demo-user",
        status=SubscriptionStatus.ACTIVE,
        expires_at=datetime.now(timezone.utc) + timedelta(days=10),
    )
    service = SubscriptionService(MockPaymentGateway(), MockAccessProvisioner())

    access = service.provision_device(account, "phone")

    assert access.active is True
    assert access.config_ref == "mock-config-ref:demo-user:phone"


def test_expired_subscription_cannot_provision_device():
    account = UserAccount(
        user_id="demo-user",
        status=SubscriptionStatus.EXPIRED,
        expires_at=datetime.now(timezone.utc) - timedelta(days=1),
    )
    service = SubscriptionService(MockPaymentGateway(), MockAccessProvisioner())

    with pytest.raises(PermissionError):
        service.provision_device(account, "phone")

