# 05 – Frontend Component Architecture

## 1. Frontend technology

The supplied Part 3 analysis reports React, React DOM, TypeScript, Vite, Tailwind CSS, Vitest, Testing Library and jsdom. Exact versions must be reconciled with the current manifests and lockfile.

Entry points reported:
- `index.html`
- `src/main.tsx`
- `src/App.tsx`

## 2. Provider and application hierarchy

```mermaid
flowchart TD
    Main[src/main.tsx]
    Theme[ThemeProvider]
    I18n[I18nProvider]
    Store[StoreProvider]
    Shell[MarketplaceShell]
    MainView[Selected main view]
    Header[Header]
    Footer[Footer]
    Drawers[Drawers]
    Modals[Modals]
    Toasts[ToastContainer]

    Main --> Theme --> I18n --> Store --> Shell
    Shell --> Header
    Shell --> MainView
    Shell --> Footer
    Shell --> Drawers
    Shell --> Modals
    Shell --> Toasts
```

The shell selects the main view and also hosts global layout elements, drawers, modals and toast notifications. The supplied report says the global overlays are mounted but render no visible content when closed.

## 3. Navigation

The application does not use a URL router in the reported implementation. `StoreContext` maintains `activeView`, and `App.tsx` switches on `activeView.page`. Browser URL state therefore does not represent the selected page in the way a router would.

## 4. Component inventory

| Component | Responsibility | Reported parent / context |
|---|---|---|
| `App` | Selects main page/view | Application root |
| `MarketplaceShell` | Main layout and global UI | App |
| `Header` | Navigation, search, menus | Shell; store/i18n |
| `CategoryDrawer` | Category navigation drawer | Shell |
| `Footer` | Footer navigation/content | Shell |
| `HomeView` | Home/landing content | Shell main view |
| `CatalogView` | Product listing and filters | Shell main view |
| `ProductCard` | Product summary and actions | Catalogue/product strips |
| `ProductDetailView` | Product details, variants, reviews | Shell main view |
| `CartDrawer` | Cart overlay | Shell |
| `CartPage` | Full cart page | Shell main view |
| `CheckoutView` | Multi-step checkout | Shell main view |
| `AccountView` | Account, orders and address tabs | Shell main view |
| `AuthModal` | Sign-in and registration | Global modal |
| `LocationModal` | Location selection | Global modal |
| `QuickViewModal` | Product quick view | Global modal |
| `ToastContainer` | Toast notifications | Shell |
| `RatingStars` | Rating display/input | Product/review components |
| `ProductStrip` | Horizontal product collection | Home/product areas |

This is the component inventory provided in the supplied analysis, not a guaranteed exhaustive AST-derived inventory.

## 5. Component-local state examples

- Header: search text and menu state.
- CatalogView: view mode and mobile filter state.
- ProductDetailView: selected image, quantity, variants, review form and zoom.
- CartDrawer: promo input.
- CheckoutView: step, address, delivery, payment and card placeholder fields.
- AuthModal: mode, credentials and submission state.
- LocationModal: location inputs.
- AccountView: address form.
- Product carousel/strip: active slide.

## 6. Store and custom hooks

The application has a large `StoreContext` that combines multiple domains. The audit counted 23 `useState` calls and 32 `useCallback` calls in the provider at the time of inspection.

Reported custom hooks extracted while preserving the existing provider/useStore contract:
- `useOverlayState`
- `useToastState`
- `useToastActions`
- `useLocationState`
- `useLocationActions`

These hooks are called inside the existing provider. The extraction did not introduce separate domain contexts. The public `useStore()` interface was intended to remain compatible.

## 7. Main state domains

- Catalogue and API status
- Navigation and filters
- Cart and saved-for-later
- Promotions
- Wishlist
- Recently viewed products
- Orders
- Addresses and selected location
- User and authentication loading state
- Reviews and helpful votes
- Overlay/modal/drawer state
- Toast notifications
- Cart badge animation state

## 8. Architecture assessment

### Strengths
- Centralized provider access through `useStore`.
- Components do not call the API client directly in the reported dependency structure.
- API client wrapper is separate.
- i18n and theme have dedicated providers/hooks.
- Reusable UI components are present.
- The report describes dark mode, RTL and localized UI support.

### Weaknesses / risks
- `StoreContext` coordinates too many domains.
- No URL router.
- Large components include ProductDetailView, CheckoutView, Header and CatalogView.
- Frontend data is partly bundled and partly API-backed.
- Tests exist, but the complete frontend behaviour is not covered.
- Persisted state is not fully runtime-validated.

### Direction
Prefer incremental extraction and focused tests. Preserve the existing `useStore()` contract while extracting hooks at the original hook positions. Avoid introducing separate contexts or broad rewrites without evidence and a separately approved plan.
