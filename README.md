# Cloud LIMS v3

A production-grade, multi-tenant Laboratory Information Management System for diagnostic labs.

## Architecture

```
                    ┌──────────────┐
                    │   Browser    │
                    └──────┬───────┘
                           │ HTTP/HTTPS
                    ┌──────▼───────┐
                    │   nginx      │ (apps/web — Vite SPA)
                    └──────┬───────┘
                           │ API calls
                    ┌──────▼───────┐
                    │   Fastify    │ (apps/api — tRPC server)
                    │   + tRPC     │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │   SQLite     │ (via better-sqlite3)
                    └──────────────┘
```

### Stack
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, TanStack Query, tRPC Client
- **Backend**: Fastify 5, tRPC Server 11, TypeScript, Zod validation
- **Database**: SQLite via better-sqlite3, Drizzle ORM
- **Auth**: JWT (jose), bcryptjs, refresh token rotation, 8-tier RBAC
- **UI**: Custom design system (LimsButton, LimsCard, LimsTable, etc.)

## Project Structure

```
/
├── apps/
│   ├── api/           # Fastify + tRPC backend (port 3000)
│   ├── web/           # React + Vite frontend (port 5173)
│   └── Dockerfile     # Per-app Docker images
├── packages/
│   ├── db/            # Database schema, migrations, seed
│   ├── shared/        # Shared Zod schemas and types
│   └── ui/            # Design system components
├── docker-compose.yml
├── .github/workflows/ci.yml
└── drizzle/           # SQL migration files
```

## Quick Start — Development

### Prerequisites
- [Bun](https://bun.sh) 1.3+
- Node.js 22+ (for IDE tooling)

### Setup

```bash
# Install dependencies
bun install

# Create environment file
cp .env.example .env.local
# Edit .env.local with your JWT_SECRET

# Run database migrations
bun db:migrate

# Seed default admin user
bun seed

# Start development servers (API + Web concurrently)
bun dev
```

The API runs at `http://localhost:3000` and the Web app at `http://localhost:5173`.

### Default Login
After seeding:
- **Email**: `admin@lims.local`
- **Password**: `admin123`

## Docker — Production-like Stack

```bash
# Build and start all services
bun docker:build
bun docker:up

# View logs
bun docker:logs

# Rebuild after changes
bun docker:rebuild

# Stop all services
bun docker:down
```

Requires a `JWT_SECRET` environment variable set on the host.

## API Health Check

```bash
curl http://localhost:3000/health
```

Returns:
```json
{
  "status": "ok",
  "timestamp": "2026-07-29T12:00:00.000Z",
  "uptime": 123.45,
  "environment": "production",
  "database": "ok",
  "version": "3.0.0"
}
```

## Modules

| Module | Route | Status |
|--------|-------|--------|
| Auth & RBAC | `/login`, `/api/trpc/auth.*` | ✅ |
| Test Master | `/tests` | ✅ |
| Referral Partners | `/referrals` | ✅ |
| Patient Registration | `/registrations` | ✅ |
| Sample Collection | `/samples` | ✅ |
| Result Entry | `/results` | ✅ |
| Diagnostic Reports | `/reports` | ✅ |
| Billing & Payments | `/billing` | ✅ |
| Inventory | `/inventory` | ✅ |
| Quality Control | `/qc` | ✅ |

## Security Features

- **JWT authentication** with short-lived access tokens (15 min)
- **Refresh token rotation** — old tokens invalidated on each refresh
- **bcrypt password hashing** (salt rounds: 10)
- **8-tier Role-Based Access Control** (SUPER_ADMIN → VIEWER)
- **Tenant isolation** — data scoped per tenant at the query level
- **Rate limiting** — 100 req/min (production) / 1000 req/min (development)
- **HTTP security headers** — HSTS, X-Frame-Options, CSP, Permissions-Policy
- **CORS** — origin whitelist via `ALLOWED_ORIGINS` env var
- **Audit logging** — all create/update/delete operations tracked
- **Immutable report snapshots** — report content frozen at finalization

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | `production` or `development` |
| `API_PORT` | No | `3000` | API server port |
| `API_HOST` | No | `0.0.0.0` | API server bind address |
| `JWT_SECRET` | **Yes** | — | 64+ char random string for token signing |
| `DATABASE_URL` | No | `./data/lims.db` | SQLite database path |
| `ALLOWED_ORIGINS` | No | — | Comma-separated CORS origins (production) |

## CI/CD

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push/PR:
1. TypeScript type checking
2. Oxlint linting
3. API build
4. Web build
5. Migration validation
6. Docker image builds

## Database

```bash
# Generate a new migration after schema changes
bun db:generate

# Apply pending migrations
bun db:migrate

# Re-seed with default data
bun seed
```

## License

Private — Internal use only.
