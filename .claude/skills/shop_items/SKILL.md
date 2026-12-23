---
name: shop_items
description: What The Ancient Origins sells and why - the owner's research of 90 sarees, handicrafts and jackets, with a score, a decision and a buying note for each, plus the first-order quota and the rules for choosing. Use this skill whenever you add, remove, price, describe, reorder or feature items or categories in the shop, whenever the owner asks what to stock, buy, sample, drop or put on the home page, and whenever they mention the selection, the buying quota, the research PDFs or an item code such as S04, H12 or J05.
---

# Shop items

The owner's rule (23 December 2026): **only the researched items are in the shop, filed in the owner's own menu. Every other item is removed but kept**, so that it can come back. The one exception, asked for the same day, is the pieces added to fill the menu (below). The menu is the owner's list of 16 headings (`CATEGORY_TREE` in `backend/server.py`): the research's three headings replaced it for an hour and the owner asked for theirs back, so never rearrange, merge or shorten the menu unless asked.

## The data

`products.csv` (beside this file) is the owner's list of all 90 designs, 30 for each heading. Read it before answering anything about a particular item. The columns that matter:

| Column | Meaning |
| --- | --- |
| `product_id` | The item code, and its SKU in the shop: S sarees, H handicrafts, J jackets |
| `rank`, `points` | Its place among the 30, and its score out of 100 |
| `collection` | Its group in the research. Not a menu category: `MENU` in `backend/shop_items.py` says where each item is filed |
| `decision` | What to do with it (below) |
| `buying_note` | What to check with the maker before selling it |
| `signal`, `match`, `source`, `source_url` | The evidence: how much of a similar product someone else sold, and where |

What is in the shop is set out in `backend/shop_items.py`. A test (`backend/unit/test_shop_items.py`) holds the two together, so change both.

## Which to add and which to ignore

| Decision | How many | In the shop? |
| --- | --- | --- |
| Start | 5 | Yes: S02, S03, S04, S05, H01 |
| Trial | 20 | Yes: S06 to S13, H02 to H08, J01 to J05 |
| Verify supply | 1 | S01 (KSIC) is shown on trial since 24 December 2026. Never mark it Real until its supply and KSIC code are verified |
| Sample, By order, Enquiry | 64 | No, apart from the 27 added since. A menu category with nothing in it offers to take a request |

For buying stock, by score: 75 and over first, 70 to 74 only within the category limits below, 60 to 69 as pre-orders or samples, and under 60 not at first. The decision in the list says what is shown in the shop.

## The order

The menu keeps the order of the owner's list. Items go by rank, highest first: sarees, then handicrafts, then jackets. The research's own groups, in order (kept among the saved categories):

- **Sarees:** Light weaves, Printed cotton, Silk blends, Artisan prints, Occasion drapes, Silk traditions, Everyday drapes
- **Handicrafts:** Textile décor, Brass and metal, Meenakari, Wooden utility, Pottery, Wooden décor, Toys and games, Stone and marble
- **Jackets:** Festive kotis, Cropped jackets, Quilted jackets, Printed layers, Men’s jackets, Embroidered layers, Kantha and patchwork, Winter jackets

## The top menu

The row is Home, six headings, New arrivals, All categories, Special requests: the owner's sequence, and all six always show. The owner's rule (24 December 2026): **an admin's own order, set in Admin > Categories under "Display order", comes first; until there is one, what has sold most, then what scores best** (each heading's three best pieces). Never pick them any other way. `menu_places()` in `backend/server.py` does it. The shop page and the side menu follow the same display order.

## No Hot shelf

The owner had "Hot right now" taken away on 23 December 2026: the page, the menu link, the home page's row, the fires on the pictures and the tick in Inventory. Don't bring back a shelf of picks unless they ask. The shop is **arranged by category, then sub-category**, in the order of the menu, or by state if the shopper chooses that (`ByCategory` in `frontend/src/pages/Shop.jsx`); a category's own page is set out by its sub-categories, and "Newest first" or a price order gives one plain list.

- Nine headings have no sub-categories in the owner's list, and none of the first ten jackets fits Afreen, Sujani or Patchwork, so those pieces are under their heading alone. Ask before adding a sub-category.
- **The 99 pieces that were on sale stay**, and the Godawan plate with them: 25 from the research's first choice, 27 more from `products.csv`, and 47 with codes N01 to N47 that fill the headings that list has little or nothing for (`backend/added_items.py`). The N ones were researched and scored afterwards, by the same weights, in `added.csv` beside this file. Its counts are what search results showed for other sellers' listings in December 2026; the pages themselves were mostly not opened.
- **Every last title under Handloom/Textiles has a piece with a full listing**: T01 to T73, in `backend/textile_items.py`. The owner asked for it on 23 December 2026 after a picture beside each title turned out not to be what they meant: "generate inventory for each item in the sub-sub category". When they ask for inventory they mean products: a name, a full and a selling price, a description, details, highlights, a state and a picture. These weren't chosen by score, so `added.csv` leaves them out, but `prices.csv` has what each price rests on. Each has a note on what to check with its maker, shown to admins in Inventory. KSIC Mysore Silk has S01.
- **No title in the menu is empty.** The owner found Patchwork empty on 24 December 2026 and asked for one item in each of the 16 empty titles: F01 to F15 in `backend/gap_items.py`, written like the T pieces, and S01 for KSIC. What "Afreen" means to the owner isn't known: F01 is a guess, so ask. A new title in the menu needs a piece too.
- **They are blends, priced as blends.** Several titles name something that costs many times more (Pure Zari, Patan Patola, Khadi, Munga Silk). The pieces under them are called "-style" or "look" and say what they are. If the owner stocks the real thing, write it up and price it afresh; khadi needs a KVIC certificate and muga a Silk Mark.
- **Every piece is filed under a state** (`backend/item_states.py`), as the owner asked the same day. It is the state its craft is known for, not where the piece was made, which nobody has confirmed: the shop writes "Craft of Karnataka", never "From" or "Made in". Some have no one home (chiffon, crêpe, a plain wooden board) and went to the likeliest. A new piece needs a state there too.
- **A close score needs a close match.** Grade ratings of a similar product (plastic boxes, a set of three) as a related style, one grade down, as the owner's research does.
- The points are `buy_grade` x 10 + `trend_grade` x 4 + `fit_grade` x 3 + `ease_grade` x 3. Buying: 4 for 500 or more buyers or ratings of a close match, 3 for 100, 2 for fewer, 1 for none; a related style is marked down. `test_added_items.py` holds the files and the order together.
- **Every piece has a picture**, drawn by `scripts/hot-pictures`, S01 included. **It shows the whole product**, nothing cut off at an edge (the owner's rule, 23 December 2026), and a card gives the name in full. They stay at `/hot/<code>.webp`, because the live shop's items, bags and orders hold that address. The owner had the "Sample picture" labels taken off, so don't put them back. The first photograph the owner uploads takes a drawing's place.
- **The Godawan plate** (`GODAWAN`, in `ASKED` in `backend/added_items.py`) is the owner's own request, not chosen by score. The button under the home page's Godawan film leads to it: "Want to support these birds? Click here!" Those words are the owner's. The owner priced it themselves: 2,300, selling at 2,000, which doesn't end with the holiday sale. They have said that the money goes to the shop, not to the birds, so never write that buying it helps the birds until the owner names who receives what.
- **Every title under Handloom/Textiles has a picture of its own**, in the menu, in the windows and on its page (`frontend/src/content/categoryPictures.js`). Four are real photographs under open licences and name their photographers; the rest are drawn from what each cloth is known for (`scripts/hot-pictures/src/kinds.js`). They show a kind of cloth, not a piece for sale; the T pieces have pictures of their own (`src/pieces.js`). A picture the owner sets in Admin > Categories comes first. A new or renamed category needs a new one: draw it, or it borrows a piece's or its heading's.
- An admin can take away the added pieces, and every drawn picture, with `DELETE /api/admin/added-items`, and put them back with `POST`. Anything the owner has priced or photographed stays.

## The first order

Ten designs: S01 to S05, H01, H02, H04, J01 and J04. Start with one of each, and a second only where repeat demand is expected.

| Heading | Lowest score | Most designs | Units |
| --- | --- | --- | --- |
| Sarees | 75 | 5 | 5 to 10 |
| Handicrafts | 72 | 3 | 3 to 6 |
| Jackets | 71 | 2 | 2 to 4 |

A pair of lamps counts as one unit. Confirm KSIC supply before ordering S01. Where two scores are within two points, keep both if they serve different needs and fit the limits; to choose between them, compare sales over the same period, then verified buyers. Reorder from the shop's own completed sales and the profit on each.

## Before an item can be bought

0. **Keep the shop simple** (the owner's rule, 24 December 2026). A shopper sees a piece's picture and price, and reviews if there are any. Admins also see the Trial/Real switch, which says what can be bought. That is all: no "Ask for this piece", no "Price on request", nothing more on a card. The description and details are on the piece's own page.
1. **Price.** The owner asked for a price on every piece (23 December 2026). The first ones are in `backend/shop_prices.py`, and `prices.csv` beside this file gives what other sellers ask for similar pieces, with each comparison. They are **not** based on what the owner pays, which isn't known, so check each against its cost and delivery: the checkout adds no delivery charge. `first_prices_once()` gave them out once, only where the owner had set none, and the owner's own price always wins. For a new piece, find what others ask, suggest a price and say what it rests on. An item can't be saved into the shop without one. S01 has a first price too, but KSIC sets the real one, so check it with them before S01 is marked Real.
   **The holiday sale** the owner asked for takes 40% off every piece until the end of 6 January 2027. `holiday_sale_once()` set each `sale_price`, and `end_holiday_sale()` takes them off again by itself, so the prices here are what shoppers pay from 7 January. They must really be charged then: a full price that nobody is ever asked is a false discount, so don't extend the sale without end or raise a price to cut it.
   **A piece marked Real that is in stock can be ordered at once**, cash on delivery included. One that can't be supplied should be marked out of stock.
2. **Photographs.** Only the owner's own, or ones they have the right to use. Never a seller's from `source_url`.
3. **Stock, origin and fibre**, checked with the maker, with the `buying_note` done.

## What not to say

- The figures in `signal` are other sellers' sales or ratings of similar products. They are for choosing, and never for shoppers: don't call an item a best-seller, or show a rating, because of them.
- Call a blend a blend. "Banarasi-style" and "Kanjeevaram-style" stay "-style".
- Don't say handwoven, handmade, pure silk or real zari, or name a town, unless the maker has confirmed it.

## How to change the shop

- **One item:** Admin > Inventory. "Show: Hidden and saved" lists what was removed, and "Put in store" returns an item with its category.
- **A category:** Admin > Categories. "Saved categories" at the foot has the research's groups, and anything else taken out.
- **Many at once on the live site:** the live database can't be reached from here, so write a function that runs once at start-up, like `owners_menu_once()` in `backend/server.py`: a new marker, safe to run twice, and hiding rather than deleting. That one has already run, so editing `backend/shop_items.py` alone changes nothing that is live.
