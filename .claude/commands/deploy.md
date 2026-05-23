# /deploy-staging and /deploy-prod Commands

## /deploy-staging

Deploy current branch to staging environment.

### Steps
1. Confirm all tests pass: `pnpm test --run`
2. Confirm TypeScript clean: `pnpm typecheck`  
3. Run security audit (Security Auditor Agent)
4. Trigger Deployment Engineer Agent
5. Agent runs: `git push origin HEAD && vercel --target preview`
6. Wait for health check: `GET https://staging.yourapp.com/api/health`
7. Log deployment to `.claude/memory/deploys.md`

---

## /deploy-prod

⚠️ **REQUIRES EXPLICIT HUMAN APPROVAL**

Deploy to production. This command ALWAYS pauses for human confirmation.

### Pre-flight Checklist (automated)
- [ ] All CI checks passing
- [ ] Security audit: no CRITICAL or HIGH findings
- [ ] Reviewer Agent has approved current state
- [ ] Staging deployment healthy for ≥ 15 minutes
- [ ] DB migration tested on staging

### Human Confirmation Required
```
🚀 Ready to deploy to PRODUCTION
Branch: <branch>
Changes: <n> commits since last deploy
DB migrations: <list pending migrations or "none">

Type "DEPLOY" to confirm, or anything else to abort:
```

### Steps (after confirmation)
1. `npx prisma migrate deploy` (production DB)
2. `vercel --target production`
3. Health check: `GET https://yourapp.com/api/health`
4. If health check fails within 60s: auto-rollback with `vercel rollback`
5. Log to `.claude/memory/deploys.md`
6. Notify via session log

### Rollback
```
/rollback-prod    # Reverts to previous Vercel deployment + previous DB state (if migration was applied)
```
