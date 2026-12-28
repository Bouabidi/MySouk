# 03 – Business Workflows

## 1. Catalogue browsing

```mermaid
flowchart TD
    A[Open application] --> B[Initialize bundled catalogue state]
    B --> C[Request catalogue API]
    C -->|Non-empty response| D[Replace catalogue state]
    C -->|Empty response| E[Keep bundled catalogue]
    C -->|Request failure| F[Set offline state]
    D --> G[Render catalogue]
    E --> G
    F --> G
```

The supplied analysis reports that a non-empty API response replaces the bundled catalogue, an empty response leaves the bundled data in place, and failure marks the application offline.

## 2. Authentication and session restoration

```mermaid
flowchart TD
    A[Application starts] --> B[Read mysouk_jwt]
    B --> C{Token present?}
    C -->|No| D[Continue as guest]
    C -->|Yes| E[Call /me]
    E -->|Success| F[Restore user and account data]
    E -->|401| G[Remove bearer token]
    E -->|Other failure| H[Keep token; user remains signed out]
    G --> D
    H --> D
```

Login and registration also restore/synchronize account state. The analysis reports that a late `/me` success may overwrite a newer login and a stale `/me` 401 may clear the token; these are race-condition risks requiring verification and remediation.

## 3. Cart synchronization

```mermaid
flowchart TD
    A[Shopper changes cart] --> B[Update frontend cart state]
    B --> C{Authenticated and online?}
    C -->|No| D[Keep local cart]
    C -->|Yes| E[Debounce 350 ms]
    E --> F[Call cart sync API]
    F --> G[Backend transaction replaces server cart]
    G --> H[Update frontend from response]
```

At login/register, the reported behaviour merges local and remote quantities. Exact conflict policy and stock validation need further confirmation.

## 4. Wishlist

```mermaid
flowchart TD
    A[Toggle wishlist item] --> B[Update local wishlist]
    B --> C{Authenticated and online?}
    C -->|No| D[Keep local state]
    C -->|Yes| E[Call wishlist API]
    E --> F[Server-backed wishlist state]
```

Guest wishlist state is local. The supplied analysis reports server synchronization for authenticated users.

## 5. Addresses and location

- Address add: API response is adopted by the frontend.
- Address delete/default: frontend updates optimistically and then adopts the server result.
- Location selection: local-only persistence; no API endpoint was identified.

Potential concern: address errors may be swallowed in some paths. Exact user-facing failure behaviour should be tested.

## 6. Reviews and helpful votes

- Reviews are requested from the API.
- If the API request fails, local fallback data is used.
- A submitted review may be treated as verified when the user is signed in; this was identified as a business-rule/security concern in the prior audit.
- Helpful votes update local state and call the server endpoint when authenticated.
- Guest helpful-vote deduplication is local and is not server-identity-backed.

## 7. Checkout and order creation

```mermaid
flowchart TD
    A[Open checkout] --> B[Enter delivery details]
    B --> C[Select delivery and payment option]
    C --> D[Frontend form validation]
    D --> E{Online API path available?}
    E -->|Yes| F[Submit order to backend]
    F --> G[Backend validates items, address, enums, currency and variants]
    G --> H[Order response]
    E -->|No| I[Create local offline order]
    I --> J[Persist local order and clear local cart]
    H --> K[Show order result]
    J --> K
```

The offline path is not a backend order. Card fields are reported as placeholders; no card data is sent to or authorized by a payment provider. Payment authorization, inventory reservation, refunds and fulfilment are not established.

## 8. Workflow risks

- Offline local orders can be confused with server-backed orders.
- No complete payment authorization flow was demonstrated.
- Concurrent order submission/idempotency protection was not demonstrated.
- Cart/order calculations and promotional rules were reported as duplicated.
- Currency display and backend calculation responsibilities need a single authoritative definition.
