# LIMS Platform

Multi-tenant Laboratory Information Management System scaffold targeting the `"Foundation Complete"` milestone from the supplied roadmap.

## Included In This Slice

- `npm` workspace monorepo with `apps/web`, `apps/api`, and shared `packages`
- React + TypeScript + Vite frontend with Tailwind CSS v4
- Fastify + TypeScript API with health and auth routes
- Drizzle ORM + PostgreSQL foundation schema for tenants, users, sessions, and audit logs
- Real bcrypt password hashing and JWT-based access/refresh flow
- Tenant context and role-based middleware primitives
- Seed script and auth verification script
- Generated initial SQL migration

## Workspace Layout

```text
.
├── apps
│   ├── api
│   └── web
├── drizzle
│   └── migrations
├── packages
│   ├── db
│   ├── shared
│   └── ui
├── docker-compose.yml
├── drizzle.config.ts
└── .env.example
```

## Quick Start

1. Copy the example environment file.

```bash
cp .env.example .env
```

2. Start PostgreSQL.

```bash
docker compose up -d postgres
```

3. Install dependencies.

```bash
npm install
```

4. Run migrations and seed the first tenant and super admin.

```bash
npm run db:migrate
npm run seed
```

5. Start the web and API apps together.

```bash
npm run dev
```

6. In a separate terminal, verify the auth flow.

```bash
npm run verify:auth
```

## Default Seed Credentials

- Tenant code: `DEMO`
- Email: `admin@demo.local`
- Password: `ChangeMe123!`

## Useful Commands

```bash
npm run dev
npm run build
npm run typecheck
npm run db:generate
npm run db:migrate
npm run seed
npm run verify:auth
```

## Implemented Endpoints

- `GET /health`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /me`
- `GET /tenants/current`
- `GET /admin/users`

## Foundation Schema

- `tenants`
- `users`
- `sessions`
- `audit_logs`

All tenant-scoped tables include `tenant_id`, foreign keys, and indexes.

## Next Recommended Build Order

1. Expand the shared design system kit beyond the base primitives.
2. Add stronger auth hardening such as lockout, password policy, and session/device metadata.
3. Implement the Test Master schema and API.
4. Add frontend auth persistence/refresh handling and route guards.
5. Add integration tests for auth, tenant isolation, and role gating.
