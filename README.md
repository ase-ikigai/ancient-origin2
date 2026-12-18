# Here are your Instructions

## Getting into the admin portal

The admin is the account named by `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the backend's environment
(on Render: the backend service's Environment tab). Every time the backend starts it creates that
account if it is missing, or resets its password to `ADMIN_PASSWORD`, and clears earlier failed
sign-in attempts for it. No other account can open the portal: anyone who was made admin before
becomes a normal shopper. Sign in at `/login`.

After changing either value on Render, let the service redeploy (Render does this on save), then
sign in with the new values.

## Sign-in settings

Google sign-in (create an OAuth "Web application" client at https://console.cloud.google.com/apis/credentials and add your site address under "Authorised JavaScript origins"):

- `backend/.env`: `GOOGLE_CLIENT_ID=<client id>`
- `frontend/.env`: `REACT_APP_GOOGLE_CLIENT_ID=<same client id>`

Forgot-password emails (any SMTP provider; for Gmail use an App Password):

- `backend/.env`: `FRONTEND_URL=https://your-site`, `SMTP_HOST`, `SMTP_PORT` (587 or 465), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`

Without these, the Google button says sign-in isn't set up yet, and reset emails are skipped (a warning is logged).
