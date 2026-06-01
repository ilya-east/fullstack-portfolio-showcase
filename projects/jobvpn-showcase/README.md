# JobVPN Showcase

Public architecture slice of a commercial Telegram VPN product.

The production system includes a Telegram bot, user lifecycle, subscriptions,
payment integration, device provisioning, admin workflows, operational scripts
and support tooling.

This repository intentionally contains only safe domain code and mock adapters.
No real users, payments, VPN nodes, configs, databases, logs or credentials are
included.

## What This Demonstrates

- Separating domain logic from provider APIs.
- Designing payment and provisioning as replaceable adapters.
- Keeping subscription state deterministic and testable.
- Making outage/recovery operations explicit.
- Treating Telegram as a product surface, not just a chat bot.

## Run Tests

```bash
PYTHONPATH=src pytest -q
```

