# 09 – Security and Authentication

## 1. Authentication flow

The supplied frontend analysis reports:
- JWT bearer token stored under `mysouk_jwt` in localStorage.
- API client adds the Bearer token.
- API client also sets `credentials: 'include'`.
- Startup calls `/me` to restore the user.
- A 401 from `/me` removes the bearer token.
- Other startup failures keep the token but leave the user signed out.
- Backend analysis separately mentions an HttpOnly cookie; exact role is not established.

## 2. Authorization and account state

The prior backend architecture audit described guards on controllers. Exact role definitions, route permissions and authorization matrix were not supplied in the available source.

The frontend logout flow reportedly clears JWT, local user and orders, but retains cart, wishlist, address and promotion state. This persistence behaviour should be reviewed for cross-account data isolation.

## 3. Security findings from prior audit notes

| Finding | Severity in prior audit | Summary |
|---|---|---|
| JWT fallback secret | Critical | Initial audit found a fallback secret. Phase 1 reported this was removed; startup now requires a 64-hex-character secret and HS256. |
| Compose database credentials/port | Critical | Phase 1.2 introduced isolated TLS/network hardening, but it was not applied to the live database/container. |
| Demo account | High | Phase 1 reported default demo user creation and frontend demo credentials removed; explicit demo seed requires environment values. |
| CORS | Medium | `origin: true` with credentials was reported; allowlist review remains necessary. |
| Browser storage after logout | High | Account-specific state may persist across sign-out. |
| Review verification | Medium | Any signed-in review reportedly marked verified; business/security semantics need review. |
| Offline checkout | Critical commerce blocker | Local success/order can appear without a backend order. |
| Payment authorization | Critical commerce blocker | No real authorization was demonstrated. |

## 4. Phase 1 and Phase 1.2 implementation evidence (reported)

### Phase 1
- JWT fallback removed.
- Startup requires exactly 64 hexadecimal characters for `JWT_SECRET`.
- HS256 used for signing and verification.
- Tests rejected forged tokens, wrong keys, `alg:none` and tampered signatures.
- Default seed no longer creates a demo user.
- Explicit demo seed requires `DEMO_USER_EMAIL` and `DEMO_USER_PASSWORD` (12+ characters).
- Frontend demo button/credentials removed.

### Phase 1.2
- Test/evaluation database isolation guard and disposable helper added.
- PostgreSQL server-side TLS enforcement tested in an isolated stack.
- Runtime role guard added and tested in isolated conditions.
- The live `mysouk-postgres-1` container and `.env` were not changed.
- Positive proof of a compliant restricted role on a TLS-enabled PostgreSQL instance was listed as a remaining limitation.

These are reported implementation outcomes, not a new verification performed while generating this documentation.

## 5. Security requirements for further verification

- Review CORS against an explicit origin allowlist.
- Confirm cookie flags, token lifecycle and CSRF implications.
- Verify logout clears or isolates all account-specific browser state.
- Verify runtime DB role and TLS checks in a compliant TLS-enabled isolated test.
- Verify production secrets are injected securely and never committed.
- Review rate limiting, password policy and session invalidation.
- Verify review verification semantics.
- Separate payment authorization from order creation.
- Keep live database and `.env` changes behind a separate explicit approval.

## 6. Security status

The prior Phase 1/1.2 work improved security controls, but the reports explicitly did not establish production readiness. Live DB/container configuration remained unchanged at the time of the report.
