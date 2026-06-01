# Public Release Checklist

Before any production project becomes public:

1. Create a new clean repository without old git history.
2. Copy only reviewed source files.
3. Exclude `.env`, databases, backups, logs, screenshots with personal data,
   generated VPN configs and provider credentials.
4. Replace external integrations with mocks or documented adapter interfaces.
5. Remove customer names, Telegram IDs, payment IDs and internal IP addresses.
6. Run tests.
7. Run a secret scan.
8. Add `.env.example`, `README.md`, `.gitignore`, `SECURITY.md` and restrictive
   source-available licensing.
9. Keep production repositories private.

