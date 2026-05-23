# /review Command

Triggers a full code review on the current branch using the Reviewer Agent and Security Auditor.

## Steps

1. Get current diff: `git diff main...HEAD`
2. List changed files: `git diff main...HEAD --name-only`
3. Run automated checks:
   - `pnpm typecheck`
   - `pnpm lint`
   - `pnpm test --run`
   - `pnpm test:coverage`
4. Invoke Reviewer Agent (`.claude/agents/reviewer.md`) with the diff and check results
5. If changed files include auth/payments/webhooks/admin: invoke Security Auditor Agent
6. Output combined review report
7. Write report to `.claude/memory/reviews/review-<branch>-<timestamp>.md`

## Usage

```
/review
/review --security-only
/review --quick          # Skip E2E, just lint + typecheck + unit tests
```
