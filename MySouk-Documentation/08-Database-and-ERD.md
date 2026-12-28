# 08 – Database and ERD

## 1. Technology

The available analysis identifies PostgreSQL accessed through Prisma.

The prior architecture audit reported nine Prisma models and two migrations at the time of inspection. The exact current schema was not included in the available Part 3 content, so model names, fields and relationships are not reproduced here.

## 2. Known data domains

The application analysis references data for:
- users/authentication,
- products and categories,
- carts,
- orders,
- addresses,
- promotions,
- reviews,
- wishlist,
- helpful votes.

These are functional domains, not a verified list of Prisma model names.

## 3. Conceptual ERD (not schema-verified)

```mermaid
erDiagram
    USER ||--o{ ADDRESS : has
    USER ||--o{ ORDER : places
    USER ||--o{ REVIEW : writes
    USER ||--o{ CART_ITEM : owns
    USER ||--o{ WISHLIST_ITEM : saves
    PRODUCT ||--o{ REVIEW : receives
    PRODUCT ||--o{ CART_ITEM : appears_in
    PRODUCT ||--o{ WISHLIST_ITEM : appears_in
    ORDER ||--|{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : referenced_by
```

This is a conceptual domain picture only. It must not be treated as a faithful Prisma ERD: actual relation names, optionality, uniqueness, cascade rules and join-table design are not verified.

## 4. Data integrity and business concerns

The available audit notes identify:
- monetary fields using floating-point values as a concern,
- duplicated pricing/promotion calculations,
- stock reservation/decrement not established,
- product/variant validation concerns,
- wishlist product foreign-key/existence validation concerns,
- account-specific browser storage persistence after sign-out.

These findings should be checked against the current schema and services before remediation.

## 5. Required schema documentation

A complete ERD should be generated from the current `schema.prisma` and migrations, including:
- exact model and field names,
- scalar types and nullability,
- primary and foreign keys,
- unique and compound indexes,
- relation cardinalities,
- delete/update actions,
- enums,
- defaults,
- migration history.

## 6. Safety note

No database was accessed or changed to generate this document. Do not run `db:push`, migrations, seed scripts or destructive schema commands merely to produce documentation. Static inspection of schema and migration files is sufficient for the next documentation pass.
