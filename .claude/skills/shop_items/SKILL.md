---
name: shop_items
description: What The Ancient Origins sells and why - the owner's research of 90 sarees, handicrafts and jackets, with a score, a decision and a buying note for each, plus the first-order quota and the rules for choosing. Use this skill whenever you add, remove, price, describe, reorder or feature items or categories in the shop, whenever the owner asks what to stock, buy, sample, drop or put on the home page, and whenever they mention the selection, the buying quota, the research PDFs or an item code such as S04, H12 or J05.
---

# Shop items

The owner's rule (23 December 2026): **only the researched items are in the shop, filed in the owner's own menu. Every other item is removed but kept**, so that it can come back. The one exception, asked for the same day, is the pieces added for the Hot shelf (below). The menu is the owner's list of 16 headings (`CATEGORY_TREE` in `backend/server.py`): the research's three headings replaced it for an hour and the owner asked for theirs back, so never rearrange, merge or shorten the menu unless asked.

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
| Verify supply | 1 | S01 (KSIC) is in Inventory but hidden, until its supply and KSIC code are verified |
| Sample, By order, Enquiry | 64 | No, apart from the 27 added with the Hot shelf. A menu category with nothing in it offers to take a request |

For buying stock, by score: 75 and over first, 70 to 74 only within the category limits below, 60 to 69 as pre-orders or samples, and under 60 not at first. The decision in the list says what is shown in the shop.

## The order

The menu keeps the order of the owner's list. Items go by rank, highest first: sarees, then handicrafts, then jackets. The research's own groups, in order (kept among the saved categories):

- **Sarees:** Light weaves, Printed cotton, Silk blends, Artisan prints, Occasion drapes, Silk traditions, Everyday drapes
- **Handicrafts:** Textile décor, Brass and metal, Meenakari, Wooden utility, Pottery, Wooden décor, Toys and games, Stone and marble
- **Jackets:** Festive kotis, Cropped jackets, Quilted jackets, Printed layers, Men’s jackets, Embroidered layers, Kantha and patchwork, Winter jackets

## The Hot shelf

"Hot right now" holds **the best 40% of each heading by score**, out of everything in the shop, to the nearest whole piece (two of five or six, four of ten, five of twelve): 39 pieces under all 16 headings, set out in `backend/hot_items.py`. The owner's rules: score everything before choosing (leaving something out because nobody had researched it isn't fair), real names, never "Wooden handicrafts 1", and each piece connected to its own category. The Hot page groups them by heading, with a link to the rest of each, and every hot piece has a small fire on its picture.

- **50 are on the owner's list** (`products.csv`), scored there.
- **47 have codes N01 to N47** and fill the headings that list has little or nothing for. They were researched and scored afterwards, by the same weights, in `added.csv` beside this file. Its counts are what search results showed for other sellers' listings in December 2026; the pages themselves were mostly not opened.
- **No fixed score decides it.** The owner's rule is 40% of each category, whatever the points, so a hot Bidri vase has 45 and a saree with 73 isn't hot. Look at the points, not the fire, when deciding what to buy. On a tie, the better buying grade goes first, then the higher count.
- **A close score needs a close match.** Grade ratings of a similar product (plastic boxes, a set of three) as a related style, one grade down, as the owner's research does.
- The points are `buy_grade` x 10 + `trend_grade` x 4 + `fit_grade` x 3 + `ease_grade` x 3. Buying: 4 for 500 or more buyers or ratings of a close match, 3 for 100, 2 for fewer, 1 for none; a related style is marked down. `test_hot_items.py` holds both files, the ranking and the shelf together.
- A new score changes nothing that is live by itself: `BY_SCORE` has to follow, and a function that runs once, like `hot_forty_percent_once()`.
- **Every piece has a picture**, drawn by `scripts/hot-pictures`, S01 and the ones that aren't hot included. The owner had the "Sample picture" labels taken off, so don't put them back. The first photograph the owner uploads takes a drawing's place.
- An admin can take away the pieces added for the shelf, and every drawn picture, with `DELETE /api/admin/hot-placeholders`, and put them back with `POST`. Anything the owner has priced or photographed stays.
- "Hot" says what the owner has picked. Don't say that these are selling fast.

## The first order

Ten designs: S01 to S05, H01, H02, H04, J01 and J04. Start with one of each, and a second only where repeat demand is expected.

| Heading | Lowest score | Most designs | Units |
| --- | --- | --- | --- |
| Sarees | 75 | 5 | 5 to 10 |
| Handicrafts | 72 | 3 | 3 to 6 |
| Jackets | 71 | 2 | 2 to 4 |

A pair of lamps counts as one unit. Confirm KSIC supply before ordering S01. Where two scores are within two points, keep both if they serve different needs and fit the limits; to choose between them, compare sales over the same period, then verified buyers. Reorder from the shop's own completed sales and the profit on each.

## Before an item can be bought

1. **Price.** The owner asked for a price on every piece (23 December 2026). The first ones are in `backend/shop_prices.py`, and `prices.csv` beside this file gives what other sellers ask for similar pieces, with each comparison. They are **not** based on what the owner pays, which isn't known, so check each against its cost and delivery: the checkout adds no delivery charge. `first_prices_once()` gave them out once, only where the owner had set none, and the owner's own price always wins. For a new piece, find what others ask, suggest a price and say what it rests on. With no price a piece says "Price on request" and offers to take a request. S01 has none: KSIC sets it.
   **The holiday sale** the owner asked for takes 40% off every piece until the end of 6 January 2027. `holiday_sale_once()` set each `sale_price`, and `end_holiday_sale()` takes them off again by itself, so the prices here are what shoppers pay from 7 January. They must really be charged then: a full price that nobody is ever asked is a false discount, so don't extend the sale without end or raise a price to cut it.
   **A piece with a price that is in stock can be ordered at once**, cash on delivery included. One that can't be supplied should be marked out of stock.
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
