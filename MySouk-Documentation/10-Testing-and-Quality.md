# 10 – Testing and Quality

## 1. Test infrastructure

The conversation reports that the following frontend test packages were installed after explicit approval:
- Vitest 4.1.12
- jsdom 26.1.0
- @testing-library/react 16.3.3
- @testing-library/dom 10.4.2
- @testing-library/jest-dom 6.9.1

Reported configuration files:
- `vitest.config.ts`
- test setup file
- `tsconfig.test.json`

Exact package versions should be confirmed against the current lockfile.

## 2. Reported frontend test evidence

At the latest R1 extraction verification point:
- 7 test files,
- 178 passed,
- 1 expected failure (`it.fails` documenting checkout duplicate-submit behaviour),
- 0 skipped,
- 0 actual failures.

Additional checks reported as passing:
- test TypeScript typecheck,
- `tsc -b`,
- frontend build.

The build emitted the usual Vite chunk-size warning.

Earlier component-level reports included AuthModal, CheckoutView and accessibility-related tests. The exact complete test inventory should be obtained from the current repository.

## 3. Known test limitations

- jsdom 26.1.0 does not enforce `minLength` in the same way as a browser; tests assert the attribute rather than claiming browser enforcement.
- Checkout duplicate-submit behaviour has an expected-failure test; no complete submit lock was demonstrated.
- Whitespace-only phone input was reported as accepted.
- No dedicated hook-order test was added for the extracted hooks.
- Some gaps remained around toast text, selected-location setter identity across language changes and malformed stored location data.
- G30 checks render-count stability, not exact render counts.
- The full browser checkout and payment-provider flow was not verified.

## 4. Backend/security testing evidence

Prior reports described:
- security configuration tests,
- backend integration tests against a disposable database,
- JWT attack-case tests,
- PostgreSQL TLS acceptance/rejection tests,
- runtime role guard tests.

Phase 1.2 reported 7/7 test-database guard tests and 15/15 role-guard tests. Isolated TLS tests covered valid CA/hostname, plaintext rejection, superuser network login rejection, untrusted CA, hostname mismatch and wrong password. The positive compliant-role TLS case remained a limitation.

## 5. Recommended quality gates

Before each structural extraction:
1. Run focused regression tests.
2. Run the full frontend suite.
3. Run test typecheck.
4. Run `tsc -b`.
5. Run production build.
6. Inspect `git diff --check` and exact changed-file list.
7. Confirm no unapproved backend, database, Docker, `.env` or dependency changes.

Before production claims, additionally require real-browser critical-path tests, backend integration/security evidence, payment and inventory semantics, operational checks and a documented deployment review.
