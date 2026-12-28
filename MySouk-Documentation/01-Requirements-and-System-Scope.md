# 01 – Requirements and System Scope

## 1. Scope statement

MySouk provides a browser-based shopping experience backed by a NestJS API and PostgreSQL persistence. The following requirements are extracted from the available architecture and flow analysis. They are not a substitute for stakeholder-approved product requirements.

## 2. Functional requirements

| ID | Requirement | Status / evidence |
|---|---|---|
| FR-01 | The application shall display a product catalogue. | Reported; bundled catalogue data and catalogue API are present. |
| FR-02 | Users shall be able to search/filter catalogue products. | Reported; frontend filters and catalogue view exist. |
| FR-03 | Users shall be able to open product details. | Reported; ProductDetailView exists. |
| FR-04 | Users shall be able to add products to a cart. | Reported; guest/local and authenticated sync paths exist. |
| FR-05 | Users shall be able to save cart items for later. | Reported; saved-for-later state exists. |
| FR-06 | Users shall be able to manage a wishlist. | Reported; local guest state and server sync exist. |
| FR-07 | Users shall be able to register and authenticate. | Reported; register/login/logout/me API methods exist. |
| FR-08 | The application shall restore an authenticated session on startup. | Reported; `/me` request is used. |
| FR-09 | Users shall be able to manage delivery addresses. | Reported; add/delete/default-address API methods exist. |
| FR-10 | Users shall be able to select a location. | Reported; local persistence, no API endpoint identified. |
| FR-11 | Users shall be able to read and submit reviews. | Reported; API with local fallback. |
| FR-12 | Users shall be able to mark reviews helpful. | Reported; API and local guest state. |
| FR-13 | Users shall be able to validate promotional codes. | Reported; promo validation endpoint exists. |
| FR-14 | Users shall be able to submit an order. | Reported; order creation API and offline local-order path exist. |
| FR-15 | The interface shall support English, Arabic, French and German. | Reported by Part 3. |
| FR-16 | The interface shall support RTL presentation for Arabic. | Reported by Part 3. |
| FR-17 | The interface shall support theme selection. | Reported; ThemeProvider and useTheme exist. |
| FR-18 | The interface shall support currency presentation modes. | Reported; fixed conversion rates are used in frontend presentation. |

## 3. Non-functional requirements and quality concerns

| ID | Requirement / concern | Status |
|---|---|---|
| NFR-01 | API errors should be represented consistently to callers. | API client has an `ApiError`; a uniform application-wide contract remains a recommendation. |
| NFR-02 | Authenticated API requests should carry the required credentials. | Bearer token and `credentials: include` are reported. |
| NFR-03 | User-specific state should not leak across accounts. | Needs continued verification; some local state persists after logout. |
| NFR-04 | Persisted browser data should be validated before use. | Gap reported; malformed values are not fully runtime-validated. |
| NFR-05 | Order submission should resist duplicate/concurrent submissions. | Gap reported; no complete idempotency protection demonstrated. |
| NFR-06 | Payment should be authorized by a real payment system before an order is treated as paid. | Not established; card fields are described as nonfunctional placeholders. |
| NFR-07 | The frontend should support addressable navigation where required. | Not currently met by URL routing; activeView-based switching is used. |
| NFR-08 | Automated frontend regression tests should cover critical flows. | Test infrastructure and tests exist, but coverage is not complete. |
| NFR-09 | The API should have bounded request waiting/retry behaviour where appropriate. | HTTP timeout/retry support was identified as a potential gap. |
| NFR-10 | Catalogue data and pricing rules should have a clear authoritative source. | Duplicate/bundled data and duplicated promo/cart calculations were reported. |

## 4. Business rules requiring product confirmation

The available analysis mentions:
- Product quantity and variant validation during order creation.
- Required checkout fields: full name, street, city and country; postal code optional.
- Delivery and payment enum validation by the backend.
- Currency code passed to the backend, where recalculation is described.
- Fixed frontend exchange rates for display.
- Guest/offline checkout may create a local order that is not sent to the backend.

These rules should be confirmed by product owners. They must not be interpreted as a complete approved business-rule catalogue.

## 5. Open requirements questions

1. Is offline checkout an intended supported mode or a temporary fallback?
2. Which payment methods are actually operational, and what are their authorization/capture semantics?
3. Is stock reserved at checkout, order creation, payment authorization or another point?
4. Which party owns final product prices, discounts, shipping and currency conversion?
5. What are the required cancellation, refund, return and fulfilment workflows?
6. Which pages must be addressable by URL and support browser back/forward?
7. What are the accessibility, performance, availability and retention targets?

## 6. Traceability

Requirements above are based on the supplied Part 3 analysis and prior audit notes. The original complete Part 1 requirements report was not available; stakeholder approval and acceptance criteria remain open.
