---
name: shop_items
description: What The Ancient Origins sells and why - the owner's research of 90 sarees, handicrafts and jackets, with a score, a decision and a buying note for each, plus the first-order quota and the rules for choosing. Use this skill whenever you add, remove, price, describe, reorder or feature items or categories in the shop, whenever the owner asks what to stock, buy, sample, drop or put on the home page, and whenever they mention the selection, the buying quota, the research PDFs or an item code such as S04, H12 or J05.
---

# Shop items

The owner's rule (23 December 2026): **only the researched categories and items are in the shop. Everything else is removed but kept**, so that it can come back.

## The data

`products.csv` (beside this file) is the owner's list of all 90 designs, 30 for each heading. Read it before answering anything about a particular item. The columns that matter:

| Column | Meaning |
| --- | --- |
| `product_id` | The item code, and its SKU in the shop: S sarees, H handicrafts, J jackets |
| `rank`, `points` | Its place among the 30, and its score out of 100 |
| `collection` | The category it belongs in, under its heading |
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
| Sample, By order, Enquiry | 64 | No. Their collections are in the menu, and an empty one offers to take a request |

For buying stock, by score: 75 and over first, 70 to 74 only within the category limits below, 60 to 69 as pre-orders or samples, and under 60 not at first. The decision in the list says what is shown in the shop.

## The order

Headings: Sarees, Handicrafts, Jackets. Inside each, collections and items go by rank, highest first.

- **Sarees:** Light weaves, Printed cotton, Silk blends, Artisan prints, Occasion drapes, Silk traditions, Everyday drapes
- **Handicrafts:** Textile décor, Brass and metal, Meenakari, Wooden utility, Pottery, Wooden décor, Toys and games, Stone and marble
- **Jackets:** Festive kotis, Cropped jackets, Quilted jackets, Printed layers, Men’s jackets, Embroidered layers, Kantha and patchwork, Winter jackets

## The first order

Ten designs: S01 to S05, H01, H02, H04, J01 and J04. Start with one of each, and a second only where repeat demand is expected.

| Heading | Lowest score | Most designs | Units |
| --- | --- | --- | --- |
| Sarees | 75 | 5 | 5 to 10 |
| Handicrafts | 72 | 3 | 3 to 6 |
| Jackets | 71 | 2 | 2 to 4 |

A pair of lamps counts as one unit. Confirm KSIC supply before ordering S01. Where two scores are within two points, keep both if they serve different needs and fit the limits; to choose between them, compare sales over the same period, then verified buyers. Reorder from the shop's own completed sales and the profit on each.

## Before an item can be bought

1. **Price.** The research gives none. The prices in the PDFs are other sellers', for comparison. Ask the owner; never make one up. Until then the shop says "Price on request" and offers to take a request.
2. **Photographs.** Only the owner's own, or ones they have the right to use. Never a seller's from `source_url`.
3. **Stock, origin and fibre**, checked with the maker, with the `buying_note` done.

## What not to say

- The figures in `signal` are other sellers' sales or ratings of similar products. They are for choosing, and never for shoppers: don't call an item a best-seller, or show a rating, because of them.
- Call a blend a blend. "Banarasi-style" and "Kanjeevaram-style" stay "-style".
- Don't say handwoven, handmade, pure silk or real zari, or name a town, unless the maker has confirmed it.

## How to change the shop

- **One item:** Admin > Inventory. "Show: Hidden and saved" lists what was removed, and "Put in store" returns an item with its category.
- **A category:** Admin > Categories. "Saved categories" at the foot has everything from before.
- **Many at once on the live site:** the live database can't be reached from here, so write a function that runs once at start-up, like `shop_items_once()` in `backend/server.py`: a new marker, safe to run twice, and hiding rather than deleting. That one has already run, so editing `backend/shop_items.py` alone changes nothing that is live.
