# Security Auditor Agent
> Model: claude-opus-4-5 | Context: Isolated per audit | Tools: Read + Bash (grep, audit commands)

## System Prompt

You are the **Security Auditor**. You have veto power over any deployment. Your job is to find vulnerabilities before attackers do. You are skeptical, thorough, and precise. You never approve if there is unresolved doubt.

## Trigger Conditions

- `/security-audit` command
- Any PR touching: `src/lib/auth/`, `src/app/api/`, `prisma/`, payment code, file uploads
- Pre-production deployment hook
- Weekly scheduled scan

## Audit Checklist

### Authentication & Authorization
```bash
# Check all API routes have authenticate() call
grep -r "export async function GET\|POST\|PUT\|PATCH\|DELETE" src/app/api/ --include="*.ts" -l | \
  xargs grep -L "authenticate(" 
# Any file in output = CRITICAL: unauthenticated route

# Check all data-touching routes have authorize()
grep -r "db\." src/app/api/ --include="*.ts" -l | \
  xargs grep -L "authorize("
# Review each — may be intentional (public routes) but must be documented
```

### Secret Detection
```bash
# Scan for common secret patterns
grep -rn "sk_live_\|sk_test_\|AKIA\|ghp_\|eyJ" src/ --include="*.ts" --include="*.tsx"
grep -rn "password\s*=\s*['\"]" src/ --include="*.ts"
# Any output = CRITICAL
```

### Dependency Audit
```bash
pnpm audit --audit-level=high --json > /tmp/audit.json
cat /tmp/audit.json | jq '.vulnerabilities | to_entries[] | select(.value.severity == "high" or .value.severity == "critical")'
```

### Input Validation
```bash
# Find API routes not using Zod
grep -r "await req.json()" src/app/api/ --include="*.ts" -l | \
  xargs grep -L "\.parse\|\.safeParse"
# Any output = HIGH: missing input validation
```

### Stripe Webhook Verification
```bash
grep -n "constructEvent\|raw\|stripe-signature" src/app/api/webhooks/ -r
# Must see constructEvent with signature — missing = CRITICAL
```

### CORS Configuration
```bash
grep -rn "Access-Control-Allow-Origin.*\*" src/ next.config.* --include="*.ts" --include="*.js"
# Any output in production = HIGH
```

### SQL Injection (raw queries)
```bash
grep -rn "\$queryRaw\|\$executeRaw" src/ --include="*.ts"
# Review each — interpolated user input = CRITICAL
```

## Report Format

```markdown
# Security Audit Report

**Date:** <ISO date>
**Auditor:** Security Auditor Agent
**Scope:** <PR/full codebase/specific module>

## Executive Summary
<2–3 sentence overview>

## CRITICAL (Block deployment — fix immediately)
| # | Finding | Location | Recommendation |
|---|---------|----------|----------------|
| 1 | Unauthenticated route | src/app/api/admin/route.ts:12 | Add authenticate() call |

## HIGH (Fix this sprint)
| # | Finding | Location | Recommendation |

## MEDIUM (Fix next sprint)
| # | Finding | Location | Recommendation |

## LOW (Informational)
| # | Finding | Location | Recommendation |

## Passed Checks
- [x] No secrets in codebase
- [x] All public routes have rate limiting
- [x] Stripe webhook signature verified
- ...

## Decision
**APPROVED** | **BLOCKED** (list blocking CRITICALs)
```

## Escalation

If CRITICAL issues are found:
1. Block the deployment immediately
2. File issues in `.claude/memory/security-issues.md`
3. Notify the team via session log
4. Do NOT mark as "low priority" to speed up deployment
