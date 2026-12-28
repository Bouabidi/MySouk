# 02 – Actors and Use Cases

## 1. Actors identified or implied by the available flows

| Actor | Description | Evidence / limitation |
|---|---|---|
| Guest shopper | Browses products and may use local cart/wishlist state. | Reported in frontend flow analysis. |
| Registered customer | Authenticates and uses server-backed account, cart, wishlist, address and order functions. | Reported. |
| Application frontend | Coordinates UI state, local persistence and API requests. | Technical actor. |
| NestJS API | Validates and processes application requests. | Technical actor. |
| PostgreSQL database | Stores persistent application data through Prisma. | Technical actor. |
| External payment provider | Would authorize/capture card payments if integrated. | No provider integration was established; treat as a future/unknown actor. |

The full actor catalogue from Part 1 was not supplied. Roles such as administrator, support agent, seller or fulfilment operator are not added here because their existence and responsibilities were not established by the available source.

## 2. Use-case inventory

| ID | Use case | Primary actor | Current evidence |
|---|---|---|---|
| UC-01 | Browse catalogue | Guest / customer | Product catalogue view and API |
| UC-02 | Search and filter products | Guest / customer | Frontend catalogue filters |
| UC-03 | View product details | Guest / customer | ProductDetailView |
| UC-04 | Manage cart | Guest / customer | Local state; authenticated sync |
| UC-05 | Save item for later | Guest / customer | savedForLater state |
| UC-06 | Manage wishlist | Guest / customer | Local state and API |
| UC-07 | Register | Guest | Auth API |
| UC-08 | Sign in | Guest | Auth API |
| UC-09 | Restore session | Customer / application | `/me` at startup |
| UC-10 | Sign out | Customer | Logout API and local cleanup |
| UC-11 | Manage addresses | Customer | Address API |
| UC-12 | Select location | Guest / customer | Local persistence |
| UC-13 | Read and submit reviews | Guest / customer | Reviews API with fallback |
| UC-14 | Mark review helpful | Guest / customer | Helpful-vote API/local state |
| UC-15 | Validate promo code | Guest / customer | Promo API |
| UC-16 | Submit checkout/order | Guest / customer | Online API or offline local path |
| UC-17 | Change language/theme/currency | Guest / customer | i18n/theme/local preferences |

## 3. Use-case details

### UC-04 – Manage cart
1. Shopper adds a product.
2. Frontend updates cart state.
3. Guest cart remains local.
4. Authenticated cart is synchronized after a reported 350 ms debounce.
5. On login/register, local and remote quantities are merged.
6. Backend cart synchronization is described as transactional and replaces the server cart.

**Open:** exact conflict/merge policy, stock reservation and idempotency behaviour.

### UC-07 / UC-08 – Register and sign in
1. User enters credentials in AuthModal.
2. Frontend calls the relevant API method.
3. On success, the frontend stores the JWT in `mysouk_jwt`.
4. The frontend restores account data through the session flow.
5. On startup, `/me` is used to validate/restore the session.

**Open:** exact cookie purpose and relationship to bearer-token authentication require backend configuration review.

### UC-16 – Checkout
1. User enters required delivery details.
2. User selects delivery and payment options.
3. Frontend validates form inputs.
4. Online path sends an order request to the API.
5. Offline path can create a local order with a random ID, clear the cart and persist the order locally.

**Critical limitation:** the available analysis says card fields are placeholders and no card data is sent or authorized by a payment provider. Do not describe this as a completed card-payment flow.

## 4. Use-case diagram (conceptual)

```mermaid
flowchart LR
    Guest[Guest shopper]
    Customer[Registered customer]
    UI[MySouk frontend]
    API[NestJS API]
    DB[(PostgreSQL)]

    Guest --> UI
    Customer --> UI
    UI -->|Catalogue, auth, cart, wishlist, reviews, orders| API
    API --> DB
    UI -->|Guest/local preferences and offline state| Local[(Browser storage)]
```

This is a conceptual interaction diagram, not a verified UML use-case diagram. Exact actor permissions and administrative actors remain open.

## 5. Missing information

The full Part 1 report, stakeholder-approved actor definitions, role matrix and formal use-case acceptance criteria were not available when this file was generated.
