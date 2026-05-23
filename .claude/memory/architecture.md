# System Architecture
> Maintained by Architect Agent. Updated after every ADR.

## Overview

Full-stack SaaS web application built with Next.js 14 App Router, TypeScript, Prisma, and Supabase. Designed for multi-tenant use with RBAC, subscription billing, and file storage.

## System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Internet                              │
└──────────────────────────┬──────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │   Vercel    │ (CDN + Edge)
                    │  Next.js   │
                    └──────┬──────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
   ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐
   │  Supabase   │  │   Stripe    │  │   Resend    │
   │  Auth + DB  │  │  Payments   │  │   Email     │
   │  + Storage  │  └─────────────┘  └─────────────┘
   └─────────────┘
          │
   ┌──────▼──────┐
   │ Trigger.dev │
   │Background   │
   │   Jobs      │
   └─────────────┘
```

## Module Boundaries

| Module             | Owns                              | Does NOT own                    |
|--------------------|-----------------------------------|---------------------------------|
| `src/app/`         | Routing, layouts, pages           | Business logic, DB access       |
| `src/app/api/`     | HTTP interface, validation, auth  | Complex business rules          |
| `src/lib/auth/`    | Authentication, authorization     | User data CRUD                  |
| `src/lib/payments/`| Stripe integration                | Subscription business logic     |
| `src/lib/db/`      | Prisma client, query helpers      | Business rules                  |
| `src/components/`  | UI rendering, user interaction    | API calls (use hooks)           |
| `src/hooks/`       | Data fetching, client state       | Business logic                  |
| `src/types/`       | Shared TypeScript interfaces      | Implementation                  |

## Data Flow

```
User Action
    │
    ▼
React Component (UI rendering only)
    │ calls
    ▼
Custom Hook (useUser, usePayments...)
    │ fetches from
    ▼
API Route Handler (validates input, checks auth/authz)
    │ calls
    ▼
Business Logic (src/lib/) ← no framework dependencies
    │ reads/writes
    ▼
Prisma ORM
    │
    ▼
PostgreSQL (Supabase)
```

## ADR Index

| ADR     | Decision                             | Status   |
|---------|--------------------------------------|----------|
| ADR-001 | Use Prisma over raw SQL              | accepted |
| ADR-002 | Use Supabase Auth over custom JWT    | accepted |
| ADR-003 | Use Resend over SendGrid             | accepted |
| ADR-004 | Use Trigger.dev for background jobs  | accepted |

## Scalability Model

- **Current:** Single Vercel deployment, shared Supabase instance
- **Scale trigger:** > 10k MAU or response p99 > 500ms
- **Next step:** Read replicas for DB, Edge middleware for auth, queue for email

## Known Technical Debt

| Item                              | Impact | Remediation          | Due     |
|-----------------------------------|--------|----------------------|---------|
| No DB connection pooling metrics  | Medium | Add Prisma telemetry | Q2 2024 |
| Missing pagination on /api/posts  | Low    | Add cursor pagination| Q2 2024 |
