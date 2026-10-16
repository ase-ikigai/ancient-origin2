# Auth testing
- Admin login: POST /api/auth/login {"email":"vachhi3@gmail.com","password":"Origin@2026","role":"admin"} -> {token,user}
- Use header Authorization: Bearer <token>
- Manufacturer accounts are created by admin via POST /api/admin/manufacturers {name,email,password,region}; login with role "manufacturer".
- Wrong role for an account returns 401. 5 failed attempts -> 15 min lockout (429).
