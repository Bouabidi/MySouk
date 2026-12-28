# 11 – Deployment and Infrastructure

## 1. Local development

The project scripts reported in the conversation include:

```powershell
npm run dev
npm run dev:server
npm run dev:client
npm run build
npm run start
npm run test:backend
npm run test:security
```

The backend was previously observed starting on `http://127.0.0.1:4000`; the health route was referenced as `/api/health`. Vite was observed serving on port 5174 after port 5173 was already occupied.

## 2. Environment configuration

The backend requires:
- `APP_ENV` with one of `development`, `test`, `staging`, `production`.
- `JWT_SECRET` exactly 64 hexadecimal characters (32 random bytes), as reported after Phase 1.

The user previously generated a session-scoped development secret in PowerShell. No `.env` edit was needed for that local run.

**Never copy real secret values into this documentation or Git.**

## 3. API proxy

The reported Vite configuration proxies `/api` to `http://127.0.0.1:4000` in local development.

## 4. Docker / PostgreSQL hardening history

Phase 1.2 reported:
- pinned internal Compose subnet `172.31.250.0/24`,
- server-side PostgreSQL `pg_hba.conf` enforcement,
- TLS minimum 1.2,
- SCRAM authentication,
- healthcheck and app dependency on healthy database,
- rejection of plaintext and superuser network login in isolated tests.

However, the implementation report explicitly stated that these changes were not applied to the live `mysouk-postgres-1` container. The live database and `.env` remained untouched.

## 5. Deployment unknowns

Not established from available evidence:
- current production host/platform,
- production DNS/TLS termination,
- secret-management service,
- production database topology,
- backup schedule and tested restore objectives,
- monitoring, alerting and log retention,
- deployment rollback process,
- CI/CD release gates,
- exact production Compose/cluster configuration.

## 6. Operational safety

Do not run database migrations, `db:push`, seed scripts, destructive Docker commands or production deployment actions as part of documentation generation. Verify the target database and environment before any operational command.
