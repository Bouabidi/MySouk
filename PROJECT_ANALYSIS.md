# MySouk Project Analysis

> Implementation update: the Express/JSON backend described below has been replaced with a NestJS/Prisma/PostgreSQL backend. See [BACKEND_SETUP.md](BACKEND_SETUP.md). The Nest/PostgreSQL implementation is the runtime implementation recorded in this workspace.

## 1. Executive summary

| Item | Finding |
|---|---|
| What it is | MySouk: a responsive, multilingual marketplace prototype covering catalog browsing, cart, wishlist, authentication, checkout, reviews, and account views. |
| Current state | Build passes; API health passes; static assets resolve. The application is demo/prototype-level, not production-ready. |
| Primary stack | React 19, TypeScript 5.7, Vite 6, Tailwind CSS 4, Express 5, Node.js ES modules. |
| UI architecture | SPA with React Context-based state and in-memory navigation; no client-side router. |
| API/data | Local Express REST API backed by a JSON file. |
| Data baseline | 28 products, 8 categories, 12 seeded reviews, 1 demo user, 1 demo order. |
| Key verification | `npm run build` passes. API reports healthy and serves 28 products. All detected seed image references exist in `public`. |
| Production gaps | No static asset serving in Express, no automated tests, no CI, no deployment configuration, and no real payment/shipping providers. |

[ASSUMPTION] “Global” and “120+ countries” are marketing claims; the implementation does not contain geographic availability or shipping-provider integration.

Sources: [package.json](package.json), [src/App.tsx](src/App.tsx), [server/index.mjs](server/index.mjs), [index.html](index.html)

## 2. Inventory & structure

| Area | Contents | Purpose |
|---|---|---|
| Root | `index.html`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json` | Browser entry, dependencies/scripts, Vite proxy/build configuration, TypeScript settings. |
| `src/` | React application source | UI, state, API client, content, localization, theming, and types. |
| `src/components/layout/` | Header, Footer, CategoryDrawer | Global navigation, search, account controls, category menu, and footer. |
| `src/components/home/` | Hero, categories, deals, product strips | Marketplace landing page sections. |
| `src/components/catalog/` | CatalogView | Product search, category/brand/price/rating filtering, sorting, and grid/list modes. |
| `src/components/product/` | ProductCard, ProductDetailView | Product cards, variants, gallery, reviews, bundles, and related products. |
| `src/components/cart/` | CartDrawer, CartPage | Cart preview, quantities, removal, saved-for-later, promo, totals. |
| `src/components/checkout/` | CheckoutView | Address, delivery, payment, review, confirmation, and receipt UI. |
| `src/components/account/` | AccountView | Orders, wishlist, addresses, and language/currency/theme settings. |
| `src/components/modals/` | Authentication, location, quick view | Modal workflows. |
| `src/components/common/` | Logo, stars, toast container | Shared presentation components. |
| `src/store/` | `src/store/StoreContext.tsx` | Central application state and most API mutations. |
| `src/i18n/` | Context and translations | English, Arabic, French, German; currency conversion; RTL handling. |
| `src/theme/` | ThemeContext | Light/dark/system theme and persistence. |
| `src/data/` | Products, categories, banners, reviews | Static TypeScript seed content. |
| `src/api/` | `src/api/client.ts` | Typed REST wrapper and JWT/localStorage handling. |
| `src/types/` | `src/types/index.ts` | Shared domain and UI types. |
| `server/` | Express API and JSON persistence | API routes, JWT/password logic, seed export, database access. |
| `public/images/` | 3 banners and product images | Static assets referenced by seed/catalog data. |
| `dist/` | Compiled Vite output | Generated production bundle; exists but is not served by the Express process. |
| `.github/modernize/.runtime/` | Copilot modernization runtime files | Tooling metadata, unrelated to application runtime. |

Key server files:

- [server/index.mjs](server/index.mjs): REST API and order calculation.
- [server/auth.mjs](server/auth.mjs): Password hashing and custom HS256 JWT.
- [server/db.mjs](server/db.mjs): JSON cache, seeding, and atomic save.
- [server/seed.json](server/seed.json): Generated seed snapshot.
- [server/db.json](server/db.json): Runtime JSON database.
- [server/export-seed.mjs](server/export-seed.mjs): Exports TypeScript data to JSON.

Missing or absent project material:

- No README or project documentation.
- No test files or test script.
- No lint script or linter configuration.
- No CI workflow.
- No `.env.example`.
- No Dockerfile or deployment manifest.
- No root `.gitignore`; only modernization-runtime ignore metadata exists.
- No license file.
- No database migration or schema tooling.

## 3. Architecture & data flow

| Concern | Current implementation |
|---|---|
| Browser entry | `index.html` → `src/main.tsx` → `src/App.tsx`. |
| Navigation | `activeView` in `StoreContext`; `switch` in `App.tsx` renders one of seven pages. No URL/router integration. |
| Providers | `ThemeProvider` → `I18nProvider` → `StoreProvider` → shell. |
| Initial catalog | Uses static `PRODUCTS` immediately, then replaces it with `/api/products` when available. |
| Initial session | Calls `/api/auth/me`, restores user/cart/wishlist/addresses/orders when authenticated. |
| Local storage | Cart, wishlist, orders, reviews, addresses, location, theme, language, currency, promotions, and recent views. |
| API | Relative `/api/*` requests; Vite proxies to `127.0.0.1:4000` during development. |
| Authentication | JWT in `localStorage` plus HttpOnly session cookie. Bearer and cookie extraction are supported. |
| Persistence | `server/db.json` is loaded into memory and rewritten atomically through `db.json.tmp`. |
| Catalog | Static TypeScript seed exports are the source for initial JSON seed; runtime updates come from `db.json`. |
| Orders | Server recalculates prices from database products and variant deltas; client-provided prices are not trusted. |
| Reviews | API supports create and helpful-marking; local state also provides offline fallback. |

API surface:

- Health/catalog: health, categories, products, product detail.
- Reviews: list, create, mark helpful.
- Auth: register, login, logout, me, profile update.
- User data: cart GET/PUT, wishlist GET/toggle, addresses GET/POST/DELETE/default.
- Commerce: promo validation, order create/list.

Storage and state details:

- Guest carts and account data persist in browser storage.
- Signed-in cart changes synchronize to the server after a 350 ms debounce.
- On login, server and local carts merge by cart key using the maximum quantity.
- Signed-in orders are loaded from the server.
- Offline checkout creates a local order even when the API is unavailable.
- Payment choices are stored with the order only; no payment provider is invoked.

Development flow:

- `npm run dev` launches API and Vite concurrently.
- API listens only on `127.0.0.1:4000`.
- Vite listens on `0.0.0.0:5173`.
- `npm start` launches only the API; it does not serve `dist/` or `/`.

Runtime-verified mismatch:

- API root `/` returns HTTP 404.
- `vite.config.ts` exposes `/api` to port 4000, but `server/index.mjs` has no static route for the built frontend.

## 4. Scope & requirements

| Status | Feature/deliverable |
|---|---|
| Present | Four-language content and RTL support for Arabic. |
| Present | USD, EUR, AED, and GBP display conversion using fixed client rates. |
| Present | Responsive marketplace home, catalog, product detail, cart, checkout, and account pages. |
| Present | Category, text, brand, price, rating, stock, delivery, and deal filters. |
| Present | Grid/list catalog mode and sorting. |
| Present | Variants with storage/color variants and server-validated price deltas. |
| Present | JWT registration/login/logout and demo account. |
| Present | Server-backed cart, wishlist, addresses, reviews, and orders. |
| Present | Local/offline fallback for catalog-adjacent interactions and checkout. |
| Present | Light/dark/system themes. |
| Present | Toast notifications and modal flows. |
| Present | Demo order status tracking. |
| Partially implemented | Price conversion: UI converts display prices, but server order totals remain in the base/product currency model. |
| Partially implemented | Payment: card/cash/wallet choices exist, but no real payment processing. |
| Partially implemented | Addresses: client and server CRUD exist, but default-address invariants are incomplete. |
| Partially implemented | Orders: create/list and status presentation exist, but status is not updated through admin/API workflows. |
| Implied, not implemented | Real inventory reservation or stock decrement. |
| Implied, not implemented | Real shipment carrier, ETA, tracking, customs, or duty integration. |
| Implied, not implemented | Fraud, tax jurisdiction, refund, return, or dispute processing. |
| Implied, not implemented | Search indexing or server pagination. |
| Implied, not implemented | Admin/catalog management. |
| Implied, not implemented | Production security, monitoring, backups, or audit logs. |

Out-of-scope under the current materials:

- Mobile native applications.
- Third-party seller marketplace operations.
- Merchant onboarding and payouts.
- Regulatory/KYC or PCI-compliant processing.
- Real-time inventory/order events.
- International warehouse/routing logic.

## 5. Risks, bottlenecks & pre-mortem

| Priority | Failure mode | Evidence/early warning |
|---|---|---|
| Critical | Server secret or credentials exposed | Default JWT secret is embedded in `server/auth.mjs`; demo password and credentials are intentional but public. |
| Critical | Local JSON becomes corrupted or lost | `db.json` is the only runtime database; no backup, locking, migrations, or concurrency control. |
| Critical | Concurrent writes corrupt state or lose updates | `getDb()` holds one process-wide cache; `saveDb()` does non-transactional JSON rewrites; simultaneous processes can race. |
| High | “Production” start serves no UI | `npm start` runs only `server/index.mjs`, while no static middleware serves `dist`. |
| High | Currency inconsistency | Fixed client rates apply to display prices; checkout and server totals do not establish a currency conversion contract. |
| High | Payment order accepted without payment | `paymentMethod` is descriptive only; no provider, authorization, or webhook evidence exists. |
| High | Stock oversold | Orders cap quantity by current product stock for each item but do not decrement stock or reserve inventory. |
| High | Guest/local order is mistaken for completed purchase | Offline checkout creates and stores an order locally without server validation or payment. |
| High | Address state becomes invalid | Address CRUD does not enforce exactly one default or prevent removing the last address. |
| Medium | Stale static and runtime catalogs diverge | `server/seed.json`, `server/db.json`, and TypeScript seed modules are three representations. |
| Medium | Catalog/review metrics drift | Creating reviews does not update `reviewCount` or `rating`; no server recalculation exists. |
| Medium | Cart state overwritten | Signed-in cart synchronization can restore a server cart while guest/local merge behavior is still applying. |
| Medium | Bundle warning becomes operational issue | Production build produces a 507.46 kB JavaScript chunk and warns about the 500 kB threshold. |
| Medium | API availability silently falls back | `apiStatus` becomes offline and UI switches to unauthenticated local behavior. |
| Low | Seed regeneration can lose customizations | `export-seed.mjs` overwrites `seed.json` from static TypeScript modules. |

Early pre-mortem warning signs:

- Build passes but `start` shows API-only behavior.
- Logged-in user receives multiple cart variants or stale quantities.
- Repeated checkout reuses stock even after orders.
- Review counts never match reviews.
- Order totals differ after currency changes.
- `db.json` contains malformed or conflicting concurrent writes.
- Several browsers report different demo user/address/order state.

## 6. Data/code quality & unknowns

| Finding | Assessment |
|---|---|
| TypeScript strict mode | Enabled for `src`; build passes. |
| Test coverage | No project tests found. |
| Build verification | `npm run build` passes. |
| Asset validation | No missing product/category image references detected. |
| Seed consistency | Seed and runtime JSON currently contain matching counts: 28/8/12. |
| Duplicate promo logic | Promo codes and free-shipping thresholds exist separately in client and server. |
| Duplicate fallback orders | Both client and server calculate delivery ETA, totals, and promo discount independently. |
| JWT implementation | Custom HS256 signing is present rather than a library/framework implementation. |
| Password storage | Uses salted `scrypt`; this is appropriate as a starting point. |
| CORS | `origin: true` is permissive and unsuitable for a production allowlist. |
| API binding | Server listens on loopback only; deployment configuration is absent. |
| JSON atomic writes | Temporary-file rename is more robust than direct write, but no locking/backup/versioning. |
| Anonymous helpful votes | Anonymous helpful-voting can repeatedly increment the same review. |
| Address defaults | Default address setting does not explicitly clear all other defaults. |
| API client completeness | `me`, cart, wishlist, address, order, promo, and review methods exist; several GET methods are unused. |
| Documentation | No README or architecture/API documentation. |
| Dependency lock | A `package-lock.json` is present, but package versions should be treated as lock-resolved. |

Open questions:

1. Is `db.json` intended as a permanent product database or development seed only?
2. Who owns product and stock data in production?
3. Which payment provider and settlement model are required?
4. Are currencies fixed display rates or live exchange rates?
5. Which country/tax/shipping rules are legally and commercially required?
6. Is guest checkout allowed, or should authentication be mandatory?
7. Should cart/wishlist/orders be server-authoritative from the start?
8. What are the real order-status transitions and permissions?
9. Are users required to verify email or implement password recovery?
10. What deployment platform and domain will host API/UI?
11. Is the API intended to support mobile/third-party clients?
12. What review moderation and abuse controls are required?

## 7. Actionable next steps

| Priority | Action | Owner | Effort |
|---|---|---|---|
| P0 | Add production hosting: serve `dist/` from Express or deploy frontend and API together with explicit routing. | DevOps/Backend | 1–2 days |
| P0 | Replace JSON persistence with a managed database and transaction/locking strategy. | Backend/DB | 3–5 days |
| P0 | Add an environment-based JWT secret, restrict CORS, remove demo credentials from production builds, and add rate limiting. | Backend/Security | 2–3 days |
| P0 | Decide and document the exact checkout contract: guest or authenticated, payment provider, currency, tax, and shipping. | Product/Backend | 2–4 days |
| P0 | Implement real inventory reservation/decrement and prevent overselling. | Backend/DB | 2–3 days |
| P1 | Establish a single order-pricing source of truth and remove or isolate client fallback calculations. | Backend/Frontend | 2–3 days |
| P1 | Enforce address invariants: exactly one default and no orphaned default state. | Frontend/Backend | 1 day |
| P1 | Separate static seed generation from runtime database; prevent accidental seed overwrites. | Backend | 1 day |
| P1 | Add API smoke tests, React/component tests, and order/cart/auth integration tests. | QA/Frontend/Backend | 4–6 days |
| P1 | Add CI build/test jobs and dependency/security scanning. | DevOps | 1–2 days |
| P1 | Integrate a real payment provider or explicitly disable/payment-gate “checkout” until ready. | Backend/Product | 3–7 days |
| P2 | Add pagination/search indexing, loading/error states, and API observability. | Backend/Frontend | 3–5 days |
| P2 | Split the 507 kB bundle with route/component code splitting and asset optimization. | Frontend | 1–2 days |
| P2 | Add README, API reference, environment template, architecture notes, and run/deploy instructions. | Tech Lead | 1–2 days |
| P2 | Define admin workflows for products, inventory, order states, review moderation, and promo management. | Product/Backend | 5–10 days |
| P3 | Consider URL routing, server-side rendering, analytics, and international deployment as future phases. | Architecture/Product | Discovery 2–3 days |
