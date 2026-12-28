# 00 – Project Overview

## 1. Product summary

MySouk is a web-based marketplace / e-commerce application. The analysed architecture consists of a React and TypeScript frontend, a NestJS backend, Prisma and PostgreSQL. The frontend provides catalogue browsing, product details, cart and checkout experiences, account functions, wishlist, addresses, reviews and localized presentation.

## 2. System context

**Confirmed / reported technology**
- Frontend: React, TypeScript, Vite and Tailwind CSS.
- Backend: NestJS with domain modules.
- Data access: Prisma.
- Database: PostgreSQL.
- Frontend-to-backend communication: HTTP requests through a relative `/api/*` path.
- Local development: Vite proxy to the NestJS API.

**Version caveat:** the supplied Part 3 report listed React 19.0.0, React DOM 19.0.0, TypeScript 5.7.3, Vite 6.2.0 and Tailwind 4.0.9. Other conversation evidence showed a running Vite 6.4.6 environment and React 19.3.1 in a project context. Reconcile the current package manifests and lockfile before publishing exact versions.

## 3. Main user-visible capabilities

- Browse products and categories.
- Search, filter and view product details.
- Manage cart and saved-for-later items.
- Maintain a wishlist.
- Register, sign in, sign out and restore a session.
- Manage delivery addresses and selected location.
- Read reviews, submit reviews and mark reviews helpful.
- Apply promotional codes.
- Complete an order flow with multiple delivery/payment choices.
- Switch language, theme, direction and currency presentation.

The existence of a UI flow does not necessarily mean that a complete production payment or fulfilment integration exists. See `03-Business-Workflows.md` and `09-Security-and-Authentication.md`.

## 4. Scope boundaries

### In scope
The current web application, its frontend state and UI, NestJS API, Prisma data access and PostgreSQL persistence as represented by the available analysis.

### Not established
- Production payment-provider integration.
- Payment authorization, capture, refund and reconciliation.
- Inventory reservation and fulfilment guarantees.
- Production backup and disaster-recovery readiness.
- Live deployment topology and operational monitoring.
- Full administrative and customer-support workflows.

## 5. Documentation status

Part 3 is the strongest available source for this package. The full Part 1 and Part 2 reports were not supplied, so requirements, actors, use cases and backend details are documented only to the extent supported by the available analysis. Missing detail is explicitly marked.
