# Ancient Origin — PRD

## Original problem statement
Ancient origin- basic points. A vibe-coded app built to sell indian, handwoven silk sarees with lots of varieties, colours, designs and from different cultures. Theme: connecting different cultures from india, no matter where it is from. from mysore silks to banaras sarees. Titles: "Tales of indian heritage, redefined." / "Sarees that speak for their own."
Landing: ancient app with classic Indian temple architecture and dancers; starts with an old statue lying in ruins, as the user scrolls it moves to a dancer in a pose, then the main title. Below: what it does, about us, who's it for, history. Analyse reference pictures for what makes modern UI work, apply that template to all features.
Features: 1) separate admin and manufacturer logins; admin adds/deletes sarees (name, image, description), sets in/out of stock; manufacturer adds/deletes (delete = out of stock), accepts orders and sends updates to admin, which updates the app; smooth admin-manufacturer communication. 2) Explore our store button -> shop with 'clearance sale', 'out of stock', 'fresh arrivals', high price to low price. Professional, sleek, minimal, old-fashioned ancient India theme. If possible an 'other' section for t-shirts. Minimise credit waste.
Follow-up: Add ChatGPT AI integration -> user chose BOTH (shopper stylist chat + AI description writer), model balancing cost: gpt-5.4-mini.

## Architecture
- FastAPI (single server.py) + MongoDB (uuid `id` fields, `_id` excluded) + React (CRA, Tailwind, shadcn, framer-motion)
- Auth: JWT bearer (localStorage), bcrypt, roles admin/manufacturer, lockout after 5 fails (X-Forwarded-For key)
- Images: Emergent object storage, served via /api/files/{path}
- AI: emergentintegrations LlmChat openai gpt-5.4-mini, SSE streaming (/api/ai/stylist, /api/ai/describe); stylist history in ai_chats, 30 msgs/day/IP

## Personas
Shoppers (guest), Admin (store owner, vachhi3@gmail.com), Manufacturers/weavers

## Implemented (2026-10-16, iteration 3)
- Admin stays signed in 30 days; header Admin/Manufacturer buttons go straight in when signed in; admin can open Manufacturer portal "as" any manufacturer (X-Act-As-Manufacturer header, audited in db.audit) with switch/back banner
- Razorpay keys read from gitignored backend/.secrets.env (read fresh per request, no restart) or env vars in production

## Implemented (2026-10-16, iteration 2)
- Scroll story: Nataraja (tandava) -> "Then there was the creation" (temple karana reliefs, Natya Shastra; eyes stage removed per user) -> zoom out to full dancer -> title; gold temple-arch frames, rotating mandala, maroon glow, side scripts
- Headline font Bodoni Moda; header Admin / Manufacturer buttons (/login?role=...)
- Checkout stepper Bag -> Delivery -> Payment -> Confirmed; Razorpay Standard Checkout code ready (create order + signature verify), auto-enabled when RAZORPAY_KEY_ID/SECRET set; until then 'pay on confirmation'
- Live updates: customer LiveTracker (5s), portal LiveActivity feed + toasts + 5s badge polling

## Implemented (2026-10-16)
- Landing scroll story (statue -> dancer -> title), embers, grain, info sections (About/History are [placeholder]), origins strip
- Store: All / Fresh Arrivals / Clearance / Out of Stock / Other (apparel), region filter, price sort, detail, cart drawer, guest checkout (no payment) with order number
- Admin portal: overview stats, orders (assign, timeline, post update, confirm & publish), catalogue (add/edit/delete, image upload, stock toggle, sale price), approvals, manufacturers
- Manufacturer portal: assigned orders (accept/decline, Weaving/Ready/Dispatched updates), my sarees (submit for approval, delete = out of stock)
- Unread badges (20s polling); AI stylist chat; AI "Write description" in product form
- Seed: 6 sarees + 2 tees (AI-generated images)

## Backlog
- P0: user to add Razorpay test keys -> test real payment
- P1: online payment confirmation email/SMS, shopper order tracking page (API /api/track exists), wishlist, search
- P2: shopper accounts, reviews, multi-image per saree, multi-language, analytics; mobile hamburger menu; themed delete dialogs

## Next tasks
Replace [placeholder] About/History/contact text with real content.
