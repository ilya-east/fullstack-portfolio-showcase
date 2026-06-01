# IQGO Telegram Mini App

Safe source excerpt of a Telegram Mini App product.

## Architecture

- `apps/web`: Next.js frontend for Telegram Web App.
- `apps/api`: Fastify API with validation, CORS and rate limits.
- `apps/bot`: Telegraf bot entrypoint and referral deep links.
- `packages/shared`: shared scoring and quiz domain logic.

## Product Features

- 60-second quiz flow.
- Client-side Telegram Web App integration.
- API validation with `zod`.
- Share/deep-link mechanics for viral referrals.
- Result persistence boundary with Prisma schema.
- Shared TypeScript scoring package used by frontend and backend.

## Security Notes

The production `.env` files are intentionally excluded. Use `.env.example` as
the public schema.

## Local Shape

```bash
npm install
npm run build
```

The public repo is intended for technical review. It is not a production
deployment bundle.

