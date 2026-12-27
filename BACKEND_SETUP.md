# NestJS and PostgreSQL backend

## Start locally

1. Start Docker Desktop.
2. Copy `.env.example` to `.env` and replace every placeholder (never commit `.env`). Set `APP_ENV=development`, a `JWT_SECRET` (see below) and matching `POSTGRES_*` / `DATABASE_URL` values.
3. Run `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres` (PostgreSQL is published on `127.0.0.1` only).
4. Run `npx prisma migrate deploy`.
5. Run `npm run db:seed` (sample catalog; development/test only).
6. Run `npm run dev`.

`npm run dev` starts the NestJS API on port 4000 and Vite on port 5173.
`npm start` serves the built frontend and API together on port 4000.

## Environment

Configuration is validated at startup (`server/src/config/app-config.ts`); invalid configuration stops the process with a message that never includes secret values.

- `APP_ENV` (required): `development`, `test`, `staging` or `production`. `staging` and `production` require `NODE_ENV=production`; the others forbid it.
- `JWT_SECRET` (required in every environment): exactly 64 hexadecimal characters (32 random bytes), not repetitive. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Tokens are signed and verified with HS256 and expire after 7 days.
- `DATABASE_URL` (required): PostgreSQL connection string. In `staging`/`production` it must include `sslmode=require&sslaccept=strict&sslcert=<CA file path>` (verified with Prisma 6.19.3: validates CA trust, hostname and expiry; do not use `sslmode=verify-full` or `accept_invalid_certs`).
- `PORT` (default 4000) and `HOST` (default `127.0.0.1`; containers use `0.0.0.0`).
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`: required by Docker Compose; there are no defaults.

`.env` is read only for development (`APP_ENV=development`, or `APP_ENV` unset with a non-production `NODE_ENV`). Tests, staging and production must receive variables from the process environment or a secrets manager. Do not pass secrets as Docker build arguments or `VITE_*` variables: anything prefixed `VITE_` is embedded in the public frontend bundle. Keep `.env*` (except `.env.example`) out of Git, images and CI logs.

Changing `JWT_SECRET` invalidates every issued token (users must sign in again). Secrets are never rotated automatically. If the former built-in fallback secret may have been used in any deployment, replace the secret there; do not keep the old key as a grace period. Changing `POSTGRES_PASSWORD` in Compose does not change the password stored in an existing database volume.

## Staging and production deployment

```
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

Provide `APP_ENV`, `DATABASE_URL`, `JWT_SECRET`, `POSTGRES_*` and `TLS_CERT_DIR` from the deployment environment. `TLS_CERT_DIR` must contain `server.crt`, `server.key` and `ca.crt`; the server certificate must include the DNS name `postgres` in its subjectAltName, and the application mounts only `ca.crt` (`sslcert=/run/certs/ca.crt`). The production database has no published port and sits on an internal Docker network; only the application container is published (loopback by default, set `APP_BIND_ADDRESS` when a reverse proxy runs elsewhere). The application image runs as a non-root user with a read-only filesystem.

Running this against an existing installation recreates the `postgres` container (data in the existing volume is kept) and requires the operator to provision TLS and roles first.

### Database roles

Use three roles; Prisma `schema.prisma` is unchanged and the runtime never needs DDL rights.

- Administrative (`POSTGRES_USER`): creates roles and grants. Not used by the application.
- Migration (`mysouk_migrator`): owns the schema objects and runs `prisma migrate deploy`.
- Runtime (`mysouk_app`): `SELECT/INSERT/UPDATE/DELETE` on tables and `USAGE/SELECT` on sequences only; used in the application's `DATABASE_URL`.

```
CREATE ROLE mysouk_migrator LOGIN PASSWORD '<migration-password>';
CREATE ROLE mysouk_app LOGIN PASSWORD '<runtime-password>';
REVOKE ALL ON DATABASE <db> FROM PUBLIC;
GRANT CONNECT ON DATABASE <db> TO mysouk_migrator, mysouk_app;
GRANT USAGE, CREATE ON SCHEMA public TO mysouk_migrator;
GRANT USAGE ON SCHEMA public TO mysouk_app;
ALTER DEFAULT PRIVILEGES FOR ROLE mysouk_migrator IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mysouk_app;
ALTER DEFAULT PRIVILEGES FOR ROLE mysouk_migrator IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO mysouk_app;
```

Run migrations as a one-off with the migration role's URL: `docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm --no-deps -e DATABASE_URL=<migration-url> app node node_modules/prisma/build/index.js migrate deploy`. Migrating an existing database to this model means transferring object ownership to the migration role and granting privileges to the runtime role; plan this with a DBA, take a backup first, and do not do it automatically.

### Server-side TLS enforcement and runtime role guard

`docker-compose.prod.yml` renders `docker/postgres/pg_hba.conf.template` at container start and loads it with `hba_file`. PostgreSQL uses the first matching rule: the bootstrap superuser is rejected for network login, any other role on the pinned `backend` subnet (`BACKEND_SUBNET`, default `172.31.250.0/24`, change it if it collides) must use `hostssl` with SCRAM, and everything else (including all plaintext) is rejected. `ssl=on` alone would not do this. Local socket logins (`docker exec`) use SCRAM; use them for administration. The `postgres` service has a `pg_isready` healthcheck and `app` waits for it.

When `APP_ENV` is `staging` or `production`, the application checks its own role after connecting and refuses to start (printing only check names) if the role is a superuser, has CREATEROLE/CREATEDB/REPLICATION/BYPASSRLS, can CREATE in the database or schema, owns the database, schema or any object, inherits an elevated role, or connects without TLS. The role guard cannot see roles' passwords, whether other roles exist, `pg_hba.conf`, or backups; operators must still verify those and the `ALTER DEFAULT PRIVILEGES` grants.

Validated only in isolated containers; the live `mysouk-postgres-1` has not been changed.

## Database commands

- `npm run db:generate`: generate Prisma Client.
- `npm run db:migrate`: create and apply a migration.
- `npm run db:push`: synchronize the schema without creating a migration.
- `npm run db:seed`: insert missing sample catalog and review data from `src/data/`. It only runs when `APP_ENV` is `development` or `test` and creates no user accounts. Existing records are not overwritten or deleted.
- `npm run db:seed:demo`: opt-in demo account for local development/test. Requires `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` (at least 12 characters) in the environment and the sample catalog. It never modifies an existing user and never prints the password.
- `npm run db:studio`: open Prisma Studio.

### Demo accounts in existing databases

Earlier versions created `usr-demo-1` (`demo@mysouk.com`) with a published password. In any shared or production database, an authorized administrator should check `SELECT id, email, "createdAt" FROM "User" WHERE id = 'usr-demo-1' OR email = 'demo@mysouk.com';`, review linked orders and addresses, and then choose an approved procedure (for example a password reset to a random value, or removal once dependent orders are handled). The schema has no disable flag, and nothing is deleted or changed automatically.
## API compatibility

The backend is organized into domain modules under `server/src/`, each with controllers and services; DTOs validate input. Authentication uses guards, and API request logging uses middleware. Prisma and PostgreSQL are the runtime data store; TypeScript catalog files are used only for seeding and the existing frontend fallback.

The `/api/*` routes cover health, catalog, reviews, authentication, cart, wishlist, addresses, promos, and orders. Payments remain simulated: creating an order does not charge a payment method.

## Backend integration test

Build first with `npm run build`, then run `npm run test:security` (configuration, seed guard and Compose checks; the Compose check needs Docker) and `node --test server/test/deploy-config.test.cjs server/test/test-database-guard.test.cjs`.

Database-backed tests must run through the disposable helper, which starts a private, labelled PostgreSQL container, network and volume (`msf-phase=1.2`), exports only `TEST_DATABASE_URL` to the child, and removes everything afterwards:

```
node server/test/with-disposable-db.cjs -- node --test server/test/backend.integration.test.cjs server/test/role-guard.test.cjs
```

The tests refuse to run without `TEST_DATABASE_URL`, never fall back to `DATABASE_URL`, reject a target that matches the application's `DATABASE_URL` (or the one in `.env`, compared by host, port and database), require a `*test*` database name, a loopback or explicitly allowed host, and a server-side `mysouk-disposable-test` marker. On Windows a hard-killed helper can leave resources behind; `node server/test/with-disposable-db.cjs --reap` removes only labelled resources whose owner process is gone.

`.tsupgrader/runtime-validation/eval-plan.json` uses the same helper plus `server/test/eval-launch.cjs`, which sets `APP_ENV=test`, `NODE_ENV=test`, a fresh random `JWT_SECRET`, and a private schema in the disposable database.
