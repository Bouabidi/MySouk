# 07 – API Documentation

## 1. API client conventions

Reported client: `src/api/client.ts`.

- Base path: relative `/api/*`.
- Transport: browser `fetch`.
- JSON content type is added.
- Bearer token is attached when available.
- `credentials: 'include'` is set.
- Non-2xx responses throw `ApiError`.
- Response JSON parsing is attempted; non-JSON may yield `null`.

Exact global prefix and deployment rewrite rules should be checked against the current backend bootstrap and deployment configuration.

## 2. Reported API method inventory

| Client method | Purpose | Endpoint/method |
|---|---|---|
| `health` | Health check | `/api/health` (reported local health route) |
| `getProducts` | List products | Exact method/path not included in source excerpt |
| `getProduct` | Get product | Exact method/path not included |
| `getCategories` | List categories | Exact method/path not included |
| `getReviews` | List reviews | Exact method/path not included |
| `addReview` | Create review | Exact method/path not included |
| `markReviewHelpful` | Helpful vote | Exact method/path not included |
| `register` | Register user | Auth endpoint; exact method/path not included |
| `login` | Authenticate | Auth endpoint; exact method/path not included |
| `logout` | End session | Auth endpoint; exact method/path not included |
| `me` | Current user/session | `/me` route referenced by analysis; full prefix omitted |
| `syncCart` | Synchronize cart | Cart endpoint; exact method/path not included |
| `toggleWishlist` | Toggle wishlist | Wishlist endpoint; exact method/path not included |
| `addAddress` | Add address | Address endpoint; exact method/path not included |
| `deleteAddress` | Delete address | Address endpoint; exact method/path not included |
| `setDefaultAddress` | Set default address | Address endpoint; exact method/path not included |
| `validatePromo` | Validate promotion | Promo endpoint; exact method/path not included |
| `getOrders` | List orders | Orders endpoint; exact method/path not included |
| `createOrder` | Create order | Orders endpoint; exact method/path not included |

The inventory is based on method names in the supplied analysis. Do not infer HTTP verbs, payload schemas, response types or exact URL paths from names alone.

## 3. Error handling

The client:
1. Attempts JSON parsing.
2. Builds an `ApiError` for non-2xx responses.
3. Uses an array message joined with commas when present.
4. Otherwise uses scalar `message` or `error`.
5. Falls back to `Request failed (<status>)`.

Network errors may surface as `TypeError` and are handled by callers.

## 4. API documentation still required

For a complete API reference, inspect controllers and DTOs and add:
- exact HTTP method and path,
- authentication and authorization requirements,
- request DTO and validation rules,
- response schema,
- success and error status codes,
- pagination/filter/sort parameters,
- idempotency semantics,
- rate limits,
- example requests and responses.

This document intentionally does not invent these details.
