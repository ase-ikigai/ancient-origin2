"""A first price, in rupees, for every piece in the shop with a code of ours.

The owner asked for these on 23 December 2026. They were set from what other sellers ask for similar pieces
(prices.csv in .claude/skills/shop_items has the comparison behind each), not from what the owner pays, which
isn't known. The owner changes any of them in Admin > Inventory, and theirs always wins.

S01, the KSIC saree, is on trial until its supply is verified. KSIC sets its price, so check this one with them."""

from gap_items import PRICES as GAPS
from textile_items import PRICES as TEXTILES

PRICES = {
    "S01": 14999, "S02": 1499, "S03": 1999, "S04": 1999, "S05": 2799, "S06": 2499, "S07": 2499, "S08": 2299, "S09": 1499, "S10": 2499, "S11": 1799,
    "S12": 2999, "S13": 1299,
    "H01": 699, "H02": 599, "H03": 349, "H04": 599, "H05": 499, "H06": 449, "H07": 999, "H08": 899, "H09": 899, "H10": 499,
    "H11": 1199, "H12": 1299, "H13": 249, "H14": 499, "H15": 699, "H16": 399, "H17": 1499, "H18": 499, "H19": 349, "H20": 1199,
    "H21": 1499, "H22": 549, "H23": 899, "H24": 699, "H25": 699, "H26": 999, "H27": 399, "H28": 2499, "H29": 549, "H30": 999,
    "J01": 1299, "J02": 799, "J03": 1199, "J04": 1699, "J05": 1499, "J06": 899, "J07": 699, "J08": 999, "J09": 999, "J10": 1999,
    "N01": 899, "N02": 1299, "N03": 249, "N04": 499, "N05": 199, "N06": 349, "N07": 3999, "N08": 2499, "N09": 1299, "N10": 5499,
    "N11": 4499, "N12": 2299, "N13": 499, "N14": 499, "N15": 699, "N16": 1699, "N17": 249, "N18": 699, "N19": 349, "N20": 499,
    "N21": 599, "N22": 499, "N23": 899, "N24": 799, "N25": 899, "N26": 1999, "N27": 1799, "N28": 1999, "N29": 1999, "N30": 2999,
    "N31": 1499, "N32": 799, "N33": 299, "N34": 599, "N35": 449, "N36": 499, "N37": 349, "N38": 599, "N39": 2999, "N40": 1199,
    "N41": 699, "N42": 699, "N43": 599, "N44": 899, "N45": 799, "N46": 349, "N47": 1999,
    "GODAWAN": 1299,
    **TEXTILES, **GAPS,  # written with each piece
}
