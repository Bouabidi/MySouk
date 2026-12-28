# 04 – System and Backend Architecture

## 1. High-level architecture

```mermaid
flowchart TB
    Browser[Browser]
    React[React + TypeScript frontend]
    API[NestJS HTTP API]
    Prisma[Prisma service]
    DB[(PostgreSQL)]

    Browser --> React
    React -->|HTTP /api/*| API
    API --> Prisma
    Prisma --> DB
```

Local development uses Vite and a proxy from `/api` to the NestJS backend. The supplied analysis also reports a production arrangement in which NestJS serves the frontend and API; the exact deployed topology was not independently verified here.

## 2. Backend technology and modules

Reported backend technology:
- NestJS
- TypeScript
- Prisma
- PostgreSQL

Reported domain modules:
- addresses
- auth
- cart
- catalog
- orders
- promos
- reviews
- wishlist

The report describes a conventional module/controller/service/DTO structure. `DatabaseModule` is global and provides Prisma access.

## 3. Prisma service placement

The analysis identified `server/src/prisma.service.ts` at the source root while the database module lives under `database/`. Moving the service into `server/src/database/` was recommended as a small structural cleanup, not a functional requirement.

## 4. Backend architecture observations

- Controllers use guards in the reported structure.
- Several files throw built-in HTTP exceptions.
- No custom global exception filter was identified in the supplied audit.
- CORS was reported as `origin: true` with credentials in `main.ts`; this should be treated as a security configuration concern and reviewed separately.
- Prisma seed imports frontend data from `src/data`; the seed file was reported outside the TypeScript project build coverage.
- The API client uses a relative `/api/*` base path.

## 5. API lifecycle and validation

The available Part 3 analysis identifies backend validation for order creation including:
- at least one item,
- address,
- delivery/payment enum values,
- currency,
- product IDs,
- quantities and variants.

Exact DTO schemas, pipes, guards, status codes and controller routes were not supplied in full. See `07-API-Documentation.md`.

## 6. Backend module diagram

```mermaid
flowchart TB
    App[NestJS AppModule]
    DB[DatabaseModule / PrismaService]
    Auth[AuthModule]
    Catalog[CatalogModule]
    Cart[CartModule]
    Orders[OrdersModule]
    Addresses[AddressesModule]
    Promos[PromosModule]
    Reviews[ReviewsModule]
    Wishlist[WishlistModule]

    App --> DB
    App --> Auth
    App --> Catalog
    App --> Cart
    App --> Orders
    App --> Addresses
    App --> Promos
    App --> Reviews
    App --> Wishlist
    Auth --> DB
    Catalog --> DB
    Cart --> DB
    Orders --> DB
    Addresses --> DB
    Promos --> DB
    Reviews --> DB
    Wishlist --> DB
```

This diagram represents the reported module inventory and shared database dependency. It does not assert every exact NestJS import edge.

## 7. Missing Part 2 evidence

The complete Part 2 report was not available. The following remain unverified:
- exact module dependency graph,
- complete endpoint and DTO definitions,
- guard/role matrix,
- full request lifecycle and exception mapping,
- exact Prisma schema and migrations,
- transaction boundaries outside the reported cart/order flows,
- deployment/container topology and production environment settings.
