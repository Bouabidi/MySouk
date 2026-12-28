# 06 – Frontend Data Flows

## 1. API client

Reported file: `src/api/client.ts`.

Behaviour:
- Uses relative `/api/*` paths.
- Uses `fetch`.
- Adds JSON `Content-Type`.
- Adds a Bearer token when available.
- Sets `credentials: 'include'`.
- Parses JSON responses; non-JSON responses can result in `null`.
- Throws an `ApiError` for non-2xx responses.
- Error message handling joins arrays with commas, uses scalar `message`/`error`, or falls back to `Request failed (<status>)`.
- Network `TypeError` handling is performed by calling contexts/components rather than a universal retry mechanism.

## 2. Catalogue data flow

The frontend initializes catalogue state from bundled `src/data/products.ts`, then calls the catalogue API. A non-empty API response replaces the bundled state; an empty response reportedly leaves the bundled data in place; a failure marks the application offline.

This creates two sources of product data. The authoritative source and offline-fallback policy should be explicitly decided.

## 3. Authentication data flow

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant LS as localStorage
    participant API as NestJS API
    UI->>LS: Read mysouk_jwt
    UI->>API: GET /me (Bearer token, credentials include)
    alt Valid session
        API-->>UI: User/session data
        UI->>UI: Restore account state
    else 401
        API-->>UI: 401
        UI->>LS: Remove mysouk_jwt
    else Other error
        API-->>UI: Error
        UI->>UI: Keep token; signed out
    end
```

The report also mentions a separate HttpOnly cookie on the backend. The exact cookie purpose and relationship to the bearer token require direct backend configuration inspection.

## 4. Cart data flow

- Guest: local frontend state.
- Authenticated: server synchronization with a reported 350 ms debounce.
- Login/register: local and remote quantities are merged.
- Backend sync: reported transactional replacement of server cart.

## 5. Wishlist data flow

- Guest wishlist is local.
- Authenticated wishlist calls the server API.
- Local state is updated as part of the user interaction.

## 6. Address and location data flow

- Address create: server response is adopted.
- Address delete/default: optimistic local update followed by server result.
- Location selection: local-only state and persistence; no endpoint identified.

## 7. Reviews and helpful votes

- Reviews are fetched from the API with local fallback on failure.
- Review submission calls the API.
- Helpful votes update local state and call the server for authenticated users.
- Guest helpful-vote state is local and does not have server identity deduplication.

## 8. Checkout data flow

Required frontend checkout fields reported:
- full name,
- street,
- city,
- country.

Postal code is optional. Native form constraints are used. Card inputs are placeholders and no card details are sent to a payment provider in the reported flow.

Online order creation validates on the backend:
- at least one item,
- address,
- delivery and payment enum values,
- currency,
- product IDs,
- quantities and variants.

Offline checkout can create a local order with a random ID, clear the cart and persist the order under `mysouk_orders`. This order is not a backend order.

## 9. Browser persistence

| Key / storage item | Reported purpose |
|---|---|
| `mysouk_jwt` | Bearer token |
| `mysouk_location` | Selected location |
| `mysouk_helpful` | Local helpful-vote state |
| `mysouk_orders` | Offline/local orders |
| Other `mysouk_*` state keys | Cart, wishlist, promo and related state; exact complete key inventory should be verified |

Do not treat this table as a complete key inventory. The original report did not provide every key and lifecycle rule.

## 10. Data-flow risks

- Persisted values are not fully runtime-validated.
- Late `/me` success can overwrite a newer login.
- Stale `/me` 401 can clear a token.
- Guest helpful votes can be duplicated across clients.
- Offline and server orders are mixed in frontend state.
- Cart and order calculations are duplicated.
- Promotional rules are duplicated between frontend/backend.
- Fixed currency conversion rates may become stale.
- Address errors may be swallowed.
- No HTTP timeout was identified.
- Concurrent order submissions/idempotency are not fully guarded.
