# Auth testing
- Admin login: POST /api/auth/login {"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD} (values from the server environment) -> {token,user}
- Use header Authorization: Bearer <token>
- The admin set by ADMIN_EMAIL / ADMIN_PASSWORD is the only account that can sign in. There are no manufacturer accounts.
- 5 failed attempts -> 15 min lockout (429).
