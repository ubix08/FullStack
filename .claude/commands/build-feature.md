# /build-feature Command

Full autonomous feature build loop: plan → architect → implement → test → review.

## Usage

```
/build-feature "Add user avatar upload"
/build-feature "Implement Stripe subscription billing with free trial"
/build-feature --task TASK-042   # Build from existing task
```

## Loop

```
Input: Feature description or TASK-*.md

Step 1: PLAN (Planner Agent)
  → Creates task tree in .claude/memory/tasks/
  → Identifies dependencies
  → Estimates complexity

Step 2: ARCHITECT (Architect Agent) — if new modules involved
  → Reviews architectural impact
  → Writes ADR if needed
  → Updates architecture.md

Step 3: IMPLEMENT (parallel where possible)
  → DB changes: DB Architect Agent
  → API: Backend Dev Agent  
  → UI: Frontend Dev Agent

Step 4: TEST (Tester Agent)
  → Unit tests
  → Integration tests
  → E2E tests for critical paths

Step 5: REVIEW (Reviewer Agent)
  → Code quality
  → Test coverage
  → If security-sensitive: Security Auditor

Step 6: ITERATE
  → If changes requested: loop back to Step 3
  → If approved: mark tasks complete, update CLAUDE.md state

Step 7: DONE
  → Update task statuses
  → Write session log entry
  → Ready for /deploy-staging
```

## Autonomy Level

The agent will:
- ✅ Make implementation decisions within the agreed architecture
- ✅ Choose specific libraries from the approved stack
- ✅ Write tests without asking
- ⚠️ Ask before: adding new npm packages, changing the DB schema in a destructive way
- ❌ Never: deploy to production, modify CI/CD, skip tests

## Feature Complexity Guide

| Description trigger            | Expected complexity | Typical loop time |
|-------------------------------|--------------------|--------------------|
| "Add X field to Y model"      | S                  | 15–30 min          |
| "New CRUD endpoint for X"     | M                  | 1–2 hours          |
| "Integrate X third-party API" | L                  | 2–4 hours          |
| "New billing system"          | XL                 | 1–2 days           |
