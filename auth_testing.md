# Auth testing

## Getting an admin
There is no seeded admin any more. The first one is created through the portal:

- Open `/login` (the "Portal" link in the header, or "Admin & weaver portal" in the footer).
- While the store has no admin, that page shows **Claim this store** instead of the login form.
- GET `/api/portal/setup` -> `{"needed": true|false}`
- POST `/api/portal/setup` {name,email,password} -> {token,user} and the form closes for good.
  Once an admin exists, that endpoint returns 409 — it is the only unauthenticated way in.

For the pytest suites, set `ADMIN_EMAIL`/`ADMIN_PASSWORD` to the account you claimed the store
with. Without them the admin tests skip rather than claim the store themselves.

## Signing in
- Portal login: POST /api/auth/login {"email":…,"password":…,"role":"admin"|"manufacturer"} -> {token,user}
- Shop login: the same endpoint with `role` left out; it accepts any account, and staff who use it
  are sent on to their own portal.
- Use header `Authorization: Bearer <token>`
- Manufacturer accounts are created by the admin via POST /api/admin/manufacturers {name,email,password,region}.
- Wrong role for an account returns 401. 5 failed attempts -> 15 min lockout (429).
