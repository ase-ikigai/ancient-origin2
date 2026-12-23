# Here are your Instructions

## Getting into the admin portal

The store ships empty and with no accounts. The first time you open **Portal** in the site header
(or "Staff portal" in the footer), `/login` offers **Claim this store**: pick your own
email and password there and you become the admin. That form disappears as soon as an admin
exists, so claim the store before you share the address with anyone.

The account that claims the store is the **main admin**: only it can add or remove other admins,
under **Admins**. They sign in at the same `/login` page. Every item is given to one admin, and
its buyers pay that admin, using the details they saved under **Payments** (for Razorpay, the key
ID and secret from their own Razorpay account).

`ADMIN_EMAIL`/`ADMIN_PASSWORD` are no longer used to create an account — only the backend test
suites read them, to log in as the admin you claimed the store with.

## Sign-in settings

Google sign-in (create an OAuth "Web application" client at https://console.cloud.google.com/apis/credentials and add your site address under "Authorised JavaScript origins"):

- `backend/.env`: `GOOGLE_CLIENT_ID=<client id>`
- `frontend/.env`: `REACT_APP_GOOGLE_CLIENT_ID=<same client id>`

Forgot-password emails (any SMTP provider; for Gmail use an App Password):

- `backend/.env`: `FRONTEND_URL=https://your-site`, `SMTP_HOST`, `SMTP_PORT` (587 or 465), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`

Order emails: whenever an order reaches a new step, the customer (at the address they registered with, and the one typed at the checkout if it's different) and `ORDERS_EMAIL` (`orders@theancientorigins.com` unless set) are each emailed, using the same SMTP settings. They come from `ORDERS_EMAIL`, so the SMTP service must be allowed to send as that address. The order's history in the workspace shows who was emailed, or why nobody was.

What the shop sells: the menu is the owner's own list, `CATEGORY_TREE` in `backend/server.py`. `backend/shop_items.py` holds the 26 items chosen from the owner's research and where each is filed in that menu (the whole list and the rules are in `.claude/skills/shop_items`). They were put in once, by `shop_items_once()` and `owners_menu_once()`. Everything that was in the shop before is saved: items in Inventory under "Hidden and saved", categories out of the menu at the foot of Categories. Everything in the shop has a price. A shopper sees its picture, its price and any reviews; "Add to bag" is there only once an admin has marked it Real.

Requests: a category or state with nothing in stock offers to take a request, and the Special requests page takes those and custom orders. Both forms need a mobile number and an email address. Each is emailed to `SUPPORT_EMAIL` (`support@theancientorigins.com` unless set), and replying to that email answers the shopper. Every request, with who asked, is also listed under Customer chat > Special requests, which says if the email couldn't be sent. One that couldn't be sent is tried again every ten minutes for a week.

Customer chat (Customer chat in the admin workspace):

- AI answers need an API key. The main admin pastes one under Customer chat > Settings: either a free Google Gemini key from [Google AI Studio](https://aistudio.google.com/apikey), or a Claude key (`sk-ant-…`), which is paid. The shop tells them apart by itself. `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` on the server takes precedence. Without a key, the chat still answers from its saved questions and the items on sale.
- On Gemini's free plan Google may keep and review what it is sent and use it to improve its products, so email addresses, phone numbers and the names on accounts are removed first. When one free model's allowance runs out, the next answers. With billing turned on for the Google project, Google doesn't use the content that way.
- Questions the assistant can't answer are emailed to `SUPPORT_EMAIL` with the customer's contact details; a guest is asked for an email address and a phone number first. They use the same SMTP settings, and `FRONTEND_URL` for the link to the chat.
- A chat is deleted a day after its last message (`CHAT_LIFE` in `backend/server.py`), unless "Keep chat" is on for it. Special requests are not.
- A pasted key is encrypted with `JWT_SECRET`, as are payment details; if that changes, enter them again.

Without these, the Google button says sign-in isn't set up yet, and reset emails are skipped (a warning is logged).

## Tests

Every test must pass with at least 95% coverage before a push. Deploys don't wait for the tests on GitHub, which run alongside and only report.

```bash
pip install -r backend/unit/requirements.txt      # once
(cd frontend && npm ci --legacy-peer-deps)         # once
scripts/test-report.sh                             # both suites + coverage summary
```

- Backend: `backend/unit/` (pytest, in-memory Mongo; payments, Google and email are faked).
- Frontend: `frontend/src/__tests__/` (Jest + React Testing Library, API mocked).
- Each GitHub Actions run shows the coverage table on its summary page and keeps the full reports as the `coverage` artifact.
