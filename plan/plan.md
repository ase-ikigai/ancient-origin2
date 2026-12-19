# Ancient Origin — "Tales of Indian heritage, redefined."

An online store for handwoven Indian silk sarees from across India, from Mysore silk to Banarasi, Kanjeevaram, Paithani, Baluchari and more. A cinematic, temple-inspired landing page leads into the shop. Separate admin and manufacturer portals handle stock and orders.

## Who it's for
- **Shoppers**: people in India and abroad looking for authentic regional handwoven sarees.
- **Admin (store owner)**: manages the catalogue, stock and orders, and decides what shoppers see.
- **Manufacturers / weavers**: add their sarees, accept orders and send progress updates to the admin.

## Design analysis of the reference images
- **Warm, low-key light**: golden-hour sun and aarti flames against deep shadow. Pages use dark backgrounds with warm highlights instead of flat white.
- **Limited palette**: maroon, temple gold, ivory and ember, with black-and-white used for heritage moments (the dancer photo).
- **Close crops**: hands, borders, pallu and folds rather than full product shots. Texture is what sells the saree.
- **Subject over the type** (Yokai Reborn): a very large high-contrast serif headline, a second word in an accent colour, the subject image overlapping the text, a small minimal nav, floating particles (petals or embers) and one bold stat.
- **Smooth blends**: images fade into the background with soft vignettes and grain, so there are no hard boxes. The background continues from one section to the next.
- **Conclusion**: the effect comes mostly from art direction (lighting, cropping, blending, oversized serif type), not from a template. This look applies to every page, including the shop and portals (in a calmer form there).

## Core features and experience
**Landing page (scroll story)**
1. Opening scene: a ruined ancient temple statue in dim, smoky light with drifting embers.
2. As the user scrolls, the statue dissolves into a classical dancer in a pose (Odissi/Bharatanatyam style).
3. The title appears: "Tales of Indian heritage, redefined." with the secondary line "Sarees that speak for their own." and an **Explore Our Store** button.
4. Info sections: What we do · About us · Who it's for · Our history (how Ancient Origin started, with [placeholder] text for the real story).
5. A strip of regional origins (Mysore, Banaras, Kanchipuram, Paithan, Bengal, etc.) linking to the filtered shop.

**Shop**
- Sections/filters: **Fresh Arrivals**, **Clearance Sale**, **Out of Stock**, plus sorting by **Price: High to Low** (and Low to High).
- Filter by region/origin. Saree cards show image, name, origin, price, sale price and stock badge.
- Saree detail page with description, origin story and add to cart.
- Cart and guest checkout (name, phone, address). Orders are placed **without online payment**; the store confirms them later.

**Admin portal (login)**
- Add a saree (name, image upload, description, origin, price, optional sale price, fresh-arrival flag) and delete sarees.
- Mark items in stock or out of stock. Move items to clearance.
- Create and remove manufacturer accounts.
- View all orders, assign an order to a manufacturer, and see the update timeline.
- Approve manufacturer-submitted sarees before they appear in the shop.

**Manufacturer portal (login)**
- Add sarees (sent to the admin for approval). "Delete" marks the saree out of stock.
- Accept or decline orders assigned to them.
- Post status updates (Accepted → Weaving/Preparing → Ready → Dispatched, plus a short note).

**Admin ↔ manufacturer communication**
- Each order has one shared timeline: status changes and notes from both sides in date order.
- A notification badge in each portal shows new updates.
- When the admin confirms a manufacturer's update, the order status shoppers would see changes too.

## User flow
- Shopper: Landing scroll story → Explore Our Store → browse by section/region/price → saree detail → cart → guest checkout → confirmation with an order number.
- Admin: Login → dashboard (new orders, pending approvals, low stock) → assign order → follows the manufacturer's updates → confirms status.
- Manufacturer: Login → assigned orders → accept → post progress updates → add new sarees for approval.

## UI/UX feel
- Dark, cinematic heritage look: charcoal-black backgrounds, maroon and temple-gold accents, ivory text.
- Oversized editorial serif headlines with a decorative accent word. Clean sans-serif body text.
- Scroll-driven image crossfades, slow parallax, floating embers/petals, grain overlay and soft vignettes.
- Gold zari-style thin border motifs as dividers. Pill buttons with gentle glow on hover.
- Portals use the same palette, kept calm and readable for daily use. Fully mobile responsive.

## Implementation phases
**Phase 1 — MVP (built now)**
- Full landing page scroll story with AI-generated visuals in one consistent style, plus info sections.
- Shop with Fresh Arrivals, Clearance Sale, Out of Stock, price sorting, region filter, detail page, cart and guest checkout (no payment).
- Admin and manufacturer logins and portals with everything listed above, including the shared order timeline.

**Phase 2**
- Online payments, and order confirmation emails/SMS to shoppers.
- Shopper order tracking page, wishlist, search.

**Phase 3**
- Optional shopper accounts with order history, reviews, multiple images and videos per saree, multi-language support, analytics for the admin.

## Assumptions
- The reference images were used for style analysis only. They are not used on the site, because their rights are unknown. Landing visuals will be AI-generated to match their mood.
- Your answers to the earlier questions didn't come through, so the recommended defaults apply: guest checkout without payment, no shopper accounts, AI-generated landing visuals, one fixed admin who creates manufacturer accounts.
- Admin and manufacturer login use email and password.
- Admins can upload saree images in the portals.
- Prices are in Indian Rupees (₹).
- Manufacturer-added sarees need admin approval before going live. A manufacturer's "delete" only marks the saree out of stock. A real delete is admin-only.
- Clearance Sale shows sarees with a sale price. Fresh Arrivals shows sarees flagged as new or added in the last 30 days.
- "About us" and "History" use clearly marked [placeholder] text until real content is provided.
- A few sample sarees will be shown so the shop isn't empty at launch.

**Phase 4**

create a qr code that works like this:
- When scanned, the qr code directs the user to a "special" page which contains the about page and then a button
saying, "Want to Explore? Take your time."
- to access the qr code, create a seperate link here in cursor i can PRINT so that when im setting up a stall, i can attach that sticker to the bag/saree,etc.
- here's the about page(you can make your own changes in font, text, sizing, paragraphing, designing, etc.):
   he Ancient Origins - Just another company?!

About 4 months ago, an idea sparked in my Dad's mind that gave birth to this app - "What if, and only if, we could sell Indian traditions to people all over the world, and not limit it only to the common people?" It looked like just another random thought that most people get at 4pm every day. But not this time. We immediately got to work. And after months of hard work, an app came to life that is not just an app, but a tradition, a lifestyle, an emotion(in bold).

Hear the voice of Indian makers, that are not heard until now. The Ancient Origins brings sarees, blue pottery, earrings, woodwork, leather, handmade textiles and even a chess board! So, why wait any longer? Get ready to immerse yourself in a world that you've never seen before, and that includes you, everyday shoppers!

- Chiku, editor