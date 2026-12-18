# Auth testing

## The admin
The admin is the account named by `ADMIN_EMAIL` / `ADMIN_PASSWORD` in the backend environment.
The backend creates it, or resets its password, every time it starts. No other account can use
the portal, and there are no manufacturer accounts.

For the pytest suites, set `ADMIN_EMAIL`/`ADMIN_PASSWORD` to the same values the server uses.

## Signing in
- Portal login: POST /api/auth/login {"email":…,"password":…,"role":"admin"} -> {token,user}
- Shop login: the same endpoint with `role` left out; it accepts any account.
- Use header `Authorization: Bearer <token>`
- 5 failed attempts -> 15 min lockout (429). A restart of the backend clears the admin's lockout.
