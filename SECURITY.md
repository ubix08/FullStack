# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Email: security@yourdomain.com

We aim to respond within 48 hours and patch critical issues within 7 days.

## Supported Versions

| Version | Supported |
|---------|-----------|
| main    | ✅        |
| < main  | ❌        |

## Security Practices in This Template

- All API routes require authentication + authorization
- Input validated with Zod on every endpoint
- Stripe webhook signatures verified
- Secrets managed via environment variables only
- Dependencies audited via `pnpm audit` in CI
- Security Auditor agent runs before every production deploy
- RBAC permission matrix enforced at the code level
