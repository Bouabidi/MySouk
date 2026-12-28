# 12 – Architecture Assessment and Roadmap

## 1. Overall assessment

The supplied architecture audit concluded: **MINOR RESTRUCTURING RECOMMENDED**.

The backend was assessed as conventional and generally sound in structure, with small organizational improvements. The frontend has several real maintainability concerns, especially the large StoreContext, lack of URL routing, bundled catalogue data and the need for broader tests. The recommendation was incremental improvement, not a rewrite.

## 2. Main findings

| ID | Priority | Finding | Direction |
|---|---|---|---|
| R1 | P1 | Large multi-domain StoreContext | Extract hooks incrementally while preserving `useStore()` |
| R2 | P1 | No URL router | Add routing only if addressable navigation is required |
| R3 | P1 | Bundled product catalogue alongside API | Decide authoritative source and offline fallback |
| R4 | P1 | Frontend test coverage initially absent | Establish tests before structural changes |
| R5 | P2 | Prisma seed outside TypeScript build coverage | Add explicit typecheck/build coverage |
| R6 | P2 | Feature grouping can be improved | Defer; avoid duplicate feature/store logic |
| R7 | P2 | Frontend types may drift from backend DTOs | Investigate before introducing shared contracts |
| R8 | P2 | Several large components | Extract subcomponents/hooks when touched |
| R9 | P2 | Test helpers mixed with test files | Move helpers to a dedicated helpers folder |
| R10 | P3 | PrismaService placement inconsistent | Move under database folder |
| R11 | P2 | No custom exception filter identified | Add only if a uniform error contract is needed |
| R12 | P3 | Pricing helpers inline | Extract when complexity justifies it |
| R13 | P3 | Large translation file | Split by language only if useful |
| R14 | P3 | Documentation placement | Optional cleanup; not a confirmed defect |
| R15 | P2 | Single package for client/server | Measure install/image impact before changing |
| R16 | P2 | CORS reflects origins with credentials | Handle as a separate security workstream |

The audit corrected its count: seven structural recommendations R1–R5, R9 and R10 were confirmed; R14 was subjective. R16 was a confirmed security configuration fact but belongs to a separate security track.

## 3. Completed incremental work reported

- Frontend test infrastructure and tests added.
- StoreContext P0/P1 regression tests added.
- `useToasts` extraction completed.
- `useOverlayState` extraction completed.
- Location state/actions extracted while keeping persistence effect in provider.
- Reported final test baseline after these steps: 178 passed and 1 expected failure, with no actual failures.
- Phase 1 security work and Phase 1.2 hardening were committed separately; Phase 1.2 commit reported as `fa7401a`.

These are historical implementation reports. Check current Git status and source before relying on them.

## 4. Recommended roadmap

### Phase A – Stabilize tests
- Keep tests as a safety net for state extraction.
- Add focused tests for persistence edge cases and race conditions.
- Add browser-level coverage for critical checkout and auth paths.

### Phase B – Small backend organization changes
- Move test helpers into `server/test/helpers/`.
- Move PrismaService into `server/src/database/`.
- Add explicit seed typechecking.
- Update references and run all affected tests/builds.

### Phase C – Continue StoreContext decomposition
- Select low-coupling state groups first.
- Preserve exact hook-call order and state ownership.
- Preserve `useStore()` public contract.
- Avoid introducing separate contexts unless render/performance evidence justifies them.

### Phase D – Routing
- Decide which pages need stable URLs.
- Define URL and browser-history behaviour before adding a router.
- Add route tests and preserve current navigation semantics.

### Phase E – Catalogue source of truth
- Decide whether API or bundled data is authoritative.
- Define offline behaviour explicitly.
- Align seed data and frontend fallback.
- Review pricing and currency ownership.

### Phase F – Optional improvements
- Component extraction,
- type-contract alignment,
- uniform API error contract,
- pagination,
- translation splitting,
- deployment/install optimization,
- CORS allowlist review.

## 5. Critical commerce blockers

Prior audit findings include:
- orders could be created without payment authorization,
- offline checkout could show a local success without a server order,
- stock was not reserved/decremented in the initial audit,
- zero stock was treated as 99,
- unknown products/quantities/variants had validation concerns,
- floating-point monetary fields and currency mismatches were identified,
- shipping/promo calculations differed,
- idempotency was not visible,
- browser storage could retain account-specific data across sign-out.

These issues require current-source revalidation before being treated as current defects. They are not resolved merely by the frontend folder restructuring.

## 6. Production-readiness statement

The available reports explicitly did not establish production readiness. Payment, stock, order integrity, live database configuration, operational backup/restore, CORS and end-to-end testing need separate evidence and review.

## 7. Change-control principle

Keep documentation, read-only assessment, implementation and production operations separate. Every code or infrastructure change should have a clearly scoped approval, exact changed-file list, test evidence and explicit statement of what was not touched.
