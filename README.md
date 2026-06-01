# Fullstack Portfolio Showcase

Production-minded backend and fullstack work by **Ilya Makeev**.

Website: https://ilyamakeev.online

This repository is a curated, security-clean portfolio for HR and technical
review. The original production services remain private because they contain
customer data, payment integrations, infrastructure details and proprietary
business logic.

## What This Shows

- Python backend services with FastAPI, validation and tests.
- Telegram products, Mini Apps and bot-driven workflows.
- API integrations, payments, provisioning and operations thinking.
- AI and automation-oriented product work.
- Safety-first engineering: secret hygiene, mocks, testable boundaries and
  production deployment notes.

## Projects

### 1. eXpress OU Bot MVP

Path: `projects/express-ou-bot`

FastAPI backend for incident-quality analysis in enterprise chat workflows.

Highlights:

- JWT verification for incoming bot callbacks.
- Replay protection with `jti`.
- Command parser for `/ou_report`.
- Weighted matrix scoring from YAML config.
- Test suite for auth, commands and scoring.

Run:

```bash
cd projects/express-ou-bot
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
pytest -q
```

### 2. IQGO Telegram Mini App

Path: `projects/iqgo-miniapp`

Telegram Mini App architecture for a share-first quiz product.

Highlights:

- Next.js frontend.
- Fastify API with rate limits, CORS and request validation.
- Telegraf bot for deep links and Web App launch.
- Shared TypeScript scoring package.
- Prisma schema for results, referrals and analytics events.

This is a safe source excerpt: environment files and production deployment
credentials are excluded.

### 3. JobVPN Showcase

Path: `projects/jobvpn-showcase`

Public architecture slice of a commercial Telegram VPN product.

Production system capabilities:

- Telegram bot and user lifecycle.
- Subscription/payment workflow.
- Device and access provisioning.
- Admin and user web panels.
- Operational scripts for outages, backups and migration.

The public version contains mock adapters and domain code only. It does not
include real payment handlers, VPN nodes, users, databases or credentials.

### 4. Research Safety Showcase

Path: `projects/research-safety-showcase`

Safety-first slice from a market-research automation project.

Highlights:

- Live execution gate defaults to disabled.
- Explicit environment checks.
- Risk budget validation.
- Negative-edge blocker pattern.
- Deterministic tests around promotion/safety decisions.

The production research logic, parameters and market edge code are private.

## Publication Policy

This repo is intentionally not open source. It is a review artifact. See
`LICENSE` and `SECURITY.md`.

