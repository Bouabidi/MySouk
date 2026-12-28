# MySouk

**A full-stack e-commerce marketplace built with React, TypeScript, NestJS, Prisma and PostgreSQL.**

MySouk is a full-stack marketplace project designed to provide a modern shopping experience, with product discovery, customer accounts, shopping cart management and order workflows.

> **Project status:** Under active development. Some commerce and production-readiness capabilities are still under development or require further validation. This project should not yet be considered production-ready.

## Overview

MySouk combines a React-based frontend with a NestJS backend and a PostgreSQL database.

The project focuses on:
- A responsive marketplace user interface.
- Structured frontend and backend architecture.
- REST API communication.
- Authentication and user account management.
- Product, cart and order workflows.
- Security, testing and maintainability.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT |
| Testing | Vitest, Testing Library, Node.js test runner |
| Development | npm, Git, Docker |

## Features

### Marketplace
- Product catalogue and product details.
- Product categories and discovery.
- Product reviews and helpful-review interactions.
- Responsive marketplace interface.

### Customer Experience
- User registration and login.
- Shopping cart management.
- Wishlist functionality.
- Address management.
- Location selection.
- Promotional code validation.
- Order creation and order history workflows.

### Backend
- REST API built with NestJS.
- Prisma-based database access.
- Authentication and authorization foundations.
- Separate backend modules for marketplace functionality.
- PostgreSQL integration.

### Security and Quality
- JWT configuration validation.
- PostgreSQL security and runtime-role hardening work.
- Isolated database testing infrastructure.
- Frontend component and store tests.
- Automated build and type-checking workflows.

## Architecture

```mermaid
flowchart TD
    U[Customer] --> FE[React Frontend]
    FE --> API[REST API]
    API --> AUTH[Authentication Module]
    API --> CAT[Catalog Module]
    API --> CART[Cart Module]
    API --> ORD[Orders Module]
    API --> REV[Reviews Module]
    API --> WISH[Wishlist Module]
    API --> PROMO[Promotions Module]
    AUTH --> DB[(PostgreSQL)]
    CAT --> DB
    CART --> DB
    ORD --> DB
    REV --> DB
    WISH --> DB
    PROMO --> DB
    DB --> PRISMA[Prisma ORM]
```

The frontend communicates with the backend through API endpoints under `/api`.

## Project Structure

```text
MySouk/
├── prisma/                  # Prisma schema and database seed
├── server/                  # NestJS backend
│   ├── src/
│   │   ├── addresses/
│   │   ├── auth/
│   │   ├── cart/
│   │   ├── catalog/
│   │   ├── orders/
│   │   ├── promos/
│   │   ├── reviews/
│   │   └── wishlist/
│   └── test/
├── src/                     # React frontend
│   ├── components/
│   ├── data/
│   ├── store/
│   ├── test/
│   └── views/
├── MySouk-Documentation/    # Project documentation
├── package.json
├── vite.config.ts
├── vitest.config.ts
└── README.md
```

## Getting Started

### Prerequisites

Install the following tools:

- Node.js (use a version compatible with the project's dependencies).
- npm.
- PostgreSQL.
- Git.

Docker may also be used for the database infrastructure where configured.

### 1. Clone the repository

```bash
git clone https://github.com/Bouabidi/MySouk.git
cd MySouk
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create your local environment configuration using the provided example:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the required database connection and application settings.

At minimum, check the following variables and their requirements in the project configuration:

- `APP_ENV`
- `DATABASE_URL`
- `JWT_SECRET`

Use a secure, unique JWT secret. Never commit `.env` or publish real credentials, API keys or private certificates.

### 4. Prepare the database

Make sure PostgreSQL is running and that `DATABASE_URL` points to the intended development database.

Use the database setup procedure documented by the project. Database commands such as `db:push`, migrations and seed commands modify database state; do not run them against a production database.

### 5. Start the development environment

```bash
npm run dev
```

The command starts the NestJS backend and Vite frontend.

The development server URLs depend on the local port configuration. The backend has previously been configured on port `4000`, and Vite may select another available port.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start backend and frontend development servers |
| `npm run dev:client` | Start the Vite frontend |
| `npm run dev:server` | Start the NestJS backend in watch mode |
| `npm run build` | Generate Prisma client and build frontend and backend |
| `npm run start` | Start the compiled backend |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Synchronize Prisma schema with the database |
| `npm run db:migrate` | Run Prisma development migrations |
| `npm run db:seed` | Run the configured database seed |
| `npm run db:seed:demo` | Explicitly seed a demo user when configured |
| `npm run db:studio` | Open Prisma Studio |
| `npm run test:backend` | Run backend integration tests |
| `npm run test:security` | Run backend security configuration tests |

Frontend tests can be run with:

```bash
npx vitest run
```

## Documentation

The `MySouk-Documentation/` directory contains the project's Markdown documentation, including:

- Project overview and requirements.
- Actors and use cases.
- Business workflows.
- System and backend architecture.
- Frontend component architecture.
- Frontend data flows.
- API documentation.
- Database and ERD documentation.
- Security and authentication.
- Testing and quality.
- Deployment and infrastructure.
- Architecture assessment and roadmap.

Some architectural details and production capabilities remain subject to further verification. Refer to the individual documents for their stated scope and limitations.

## Current Limitations

MySouk is an evolving project. The following areas require further implementation or validation before a production release:

- Real payment authorization and payment-provider integration.
- Reliable stock reservation and inventory updates.
- Transaction-safe order and checkout processing.
- Idempotency and protection against duplicate order creation.
- Further validation of pricing, promotions and currency handling.
- Production deployment and live database security migration.
- Additional end-to-end and security testing.

A successful local build or test run does not by itself establish production readiness.

## Security

If you discover a security issue, do not publish credentials or exploit details in a public issue.

Never commit:
- `.env` files.
- JWT secrets or API keys.
- Database passwords.
- Private keys or certificates.
- Database backups containing private data.
- Personal customer information.

## License

No license has currently been specified. All rights are reserved unless a license is added to this repository.

---

**MySouk** — Full-stack marketplace development with a focus on architecture, security and maintainable software.
