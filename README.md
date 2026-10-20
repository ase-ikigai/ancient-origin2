# Here are your Instructions

## Sign-in settings

Google sign-in (create an OAuth "Web application" client at https://console.cloud.google.com/apis/credentials and add your site address under "Authorised JavaScript origins"):

- `backend/.env`: `GOOGLE_CLIENT_ID=<client id>`
- `frontend/.env`: `REACT_APP_GOOGLE_CLIENT_ID=<same client id>`

Forgot-password emails (any SMTP provider; for Gmail use an App Password):

- `backend/.env`: `FRONTEND_URL=https://your-site`, `SMTP_HOST`, `SMTP_PORT` (587 or 465), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`

Without these, the Google button says sign-in isn't set up yet, and reset emails are skipped (a warning is logged).
