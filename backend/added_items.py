"""The pieces that were added to the shop beside the owner's first choice (shop_items.py), and every picture.

Everything in the shop has been researched and scored in the same way: buying evidence 50, search interest 20,
craft fit 15 and ease of stocking 15. The codes S, H and J are on the owner's list (products.csv in
.claude/skills/shop_items). The codes N, which fill the headings that list says little or nothing about, were
scored afterwards (added.csv beside it). For part of 23 December 2026 the best of them made up a "Hot right
now" shelf, which the owner has had taken away: everything is now shown by category and sub-category.

Every piece has a picture drawn by scripts/hot-pictures: frontend/public/hot/<code>.webp, an address the live
shop's items, bags and orders already hold, so it stays. A photograph the owner adds takes its place. As in
shop_items.py, nothing here says how, where or by whom a piece was made, and the prices are in shop_prices.py."""
from gap_items import PIECES as GAPS
from shop_items import ITEMS
from textile_items import PIECES as TEXTILES

PICTURES = "/hot/"  # a picture whose address starts with this was drawn, and gives way to a photograph

HOME = "Home Décor/Linen"
JACKETS = "Handcrafted Jackets"
LEHENGAS = "Lehengas > Rajasthani Lehengas"
TOYS = "Handicraft Toys"

# Code, name, category, description
MORE = [
    # ---- from the research
    ("H09", "Foldable wooden chess set with 32 pieces", f"{TOYS} > Board Games", "A chess board that folds shut to hold all 32 of its wooden pieces."),
    ("H10", "Painted peacock marble chowki pair", "Stone and Marble", "Two low marble chowkis, each painted with a peacock inside a flowered border."),
    ("H11", "Mughal floral ceramic cup set", f"{HOME} > Food & drink", "Ceramic cups and saucers with flowers in the Mughal style."),
    ("J06", "Longline printed cotton jacket-style shrug", JACKETS, "A long, light cotton shrug, printed all over and worn open."),
    ("J07", "Floral cotton tie-up sleeveless koti", JACKETS, "A sleeveless cotton koti with flowers, a small collar and ties at the front."),
    ("H12", "Jaipur blue pottery six-hook tile rack", "Blue Art Pottery", "A wall rack with blue and white tiles above six hooks."),
    ("H13", "Wooden incense holder with brass detail", "Perfumery and Agarbathi", "A long wooden holder that catches the ash of an incense stick, with brass details."),
    ("H14", "Elephant wall rack with seven hooks", f"{HOME} > Key holders and Wall Hangings", "Three painted elephants on a shelf above seven hooks, for keys and dupattas."),
    ("H15", "Carved sheesham keepsake box", "Wooden handicrafts", "A Sheesham wood box with a carved lid, for letters and small treasures."),
    ("H16", "Rajasthani Kathputli puppet pair", TOYS, "A pair of string puppets with painted faces, dressed for a performance."),
    ("H17", "Brass temple bell with hanging chain", "Metalcrafts", "A brass bell on a chain, to hang by the pooja room."),
    ("H18", "Meenakari dry-fruit gift box", "Meenakari Arts & Crafts", "A box with four compartments for dry fruits, bright with Meenakari colours."),
    ("J08", "Sequinned V-neck embroidered waistcoat", JACKETS, "A fitted waistcoat with a V-neck, embroidered with sequins for evenings."),
    ("H19", "Colourful wooden spinning top set", TOYS, "Wooden tops in bright stripes, spun with a string."),
    ("H20", "Wooden Pallanguzhi board and counters", f"{TOYS} > Board Games", "The old South Indian counting game: a wooden board with fourteen hollows, and its counters."),
    ("H21", "Painted jharokha mirror frame", f"{HOME} > Key holders and Wall Hangings", "A mirror in a frame shaped like a jharokha window, painted with flowers."),
    ("H22", "Blue printed wooden tea tray", f"{HOME} > Kitchenware", "A wooden tray with a blue and white printed base and two handles."),
    ("J09", "Women’s ikat-print Nehru vest", JACKETS, "A Nehru-collared vest with a print in the style of ikat."),
    ("J10", "Cotton embroidered cropped bomber", JACKETS, "A short cotton bomber with a stand collar and embroidered flowers down the front."),
    ("H23", "Blue and white ceramic pickle jar pair", f"{HOME} > Kitchenware", "Two lidded ceramic jars in blue and white, for pickles or for show."),
    ("H24", "Hand-painted marble elephant", "Stone and Marble", "A small marble elephant with a painted saddle cloth."),
    ("H25", "Cobalt Jaipur blue pottery coasters", "Blue Art Pottery", "Four cobalt coasters, each with a different pattern."),
    ("H26", "Carved trunk-up elephant figurine", "Wooden handicrafts", "A carved wooden elephant with its trunk raised."),
    ("H27", "Blue and white ceramic bud vase", f"{HOME} > Flower vases", "A small ceramic vase for a stem or two, with blue peacocks."),
    ("H28", "Cotton Jaipuri Razai with block print", f"{HOME} > Jaipuri Razai", "A soft cotton quilt with a block-printed pattern of flowers."),
    ("H29", "Channapatna lacquered ring stacker", "Channapatna Lacquerware", "Rings in bright lacquer colours that stack from large to small."),
    ("H30", "Four marble tea coasters", "Stone and Marble", "Four round marble coasters, each with its own ring of flowers."),
    # ---- pieces the other headings are known for
    ("N01", "Turned wooden candle stand pair", "Wooden handicrafts", "Two turned wooden stands, one tall and one short, for pillar candles."),
    ("N02", "Carved jaali wooden lantern", "Wooden handicrafts", "A wooden lantern cut through with a jaali of petals, so that its light falls in patterns."),
    ("N03", "Sandalwood agarbathi sticks", "Perfumery and Agarbathi", "Incense sticks with the warm scent of sandalwood."),
    ("N04", "Rose attar in a faceted bottle", "Perfumery and Agarbathi", "Rose attar in a small faceted bottle with a domed stopper."),
    ("N05", "Loban dhoop cones", "Perfumery and Agarbathi", "Dhoop cones with the resin scent of loban, for the evening pooja."),
    ("N06", "Mogra attar roll-on", "Perfumery and Agarbathi", "Attar with the scent of mogra, in a roll-on for the bag."),
    ("N07", "Bidri vase with flowering vines", "Bidriware", "A black Bidri vase with silver-coloured flowers climbing up its sides."),
    ("N08", "Bidri trinket box with a domed lid", "Bidriware", "A round Bidri box with a vine around its sides and petals on its lid."),
    ("N09", "Bidri elephant figurine", "Bidriware", "A black Bidri elephant wearing a patterned saddle cloth."),
    ("N10", "Bidri surahi with star motifs", "Bidriware", "A slim-necked Bidri surahi covered in rows of stars."),
    ("N11", "Bidri wall plate with a lotus medallion", "Bidriware", "A round Bidri plate with a lotus at its centre, to hang or to stand."),
    ("N12", "Scalloped brass urli", "Metalcrafts", "A wide brass bowl with a scalloped rim, to float flowers and a diya in."),
    ("N13", "Carved printing block set", "Other Wood handicrafts", "Wooden blocks carved with a paisley and a flower, for printing on cloth or paper."),
    ("N14", "Folding rehal book stand", "Other Wood handicrafts", "A wooden stand that opens to hold a book for reading, and folds flat."),
    ("N15", "Chakla belan rolling set", "Other Wood handicrafts", "A round wooden board and its rolling pin, for rotis."),
    ("N16", "Carved mandala wall panel", "Other Wood handicrafts", "A square wooden panel carved with a mandala, for the wall."),
    ("N17", "Wooden spice spoon set", "Other Wood handicrafts", "Four small wooden spoons in different woods, for masalas."),
    ("N18", "Kinhal painted parrot", f"{TOYS} > Kinhal Toys", "A bright green parrot on a painted stand, in the manner of Kinhal toys."),
    ("N19", "Channapatna baby rattle", "Channapatna Lacquerware", "A striped wooden rattle with loose rings, in bright lacquer colours."),
    ("N20", "Channapatna pull-along train", "Channapatna Lacquerware", "An engine and two wagons in bright lacquer colours, to pull along."),
    ("N21", "Channapatna bride and groom dolls", "Channapatna Lacquerware", "Two round-bottomed wooden dolls dressed as a bride and a groom."),
    ("N22", "Channapatna counting abacus", "Channapatna Lacquerware", "Fifty lacquered beads on five rows, for counting."),
    ("N23", "Blue pottery flower vase", "Blue Art Pottery", "A round vase in white, cobalt and turquoise, with a trail of flowers."),
    ("N24", "Blue pottery mug pair", "Blue Art Pottery", "Two mugs, one white with cobalt flowers and one the other way round."),
    ("N25", "Blue pottery serving bowl", "Blue Art Pottery", "A wide bowl with cobalt and turquoise petals inside."),
    ("N26", "Bandhani-print lehenga in red and marigold", LEHENGAS, "A full red skirt with a Bandhani-style print and a marigold border."),
    ("N27", "Leheriya striped lehenga", LEHENGAS, "A full skirt in slanting Leheriya stripes, with a deep pink border."),
    ("N28", "Mirror-work garba chaniya", LEHENGAS, "A black chaniya with bright flowers and mirrors, made to turn at garba."),
    ("N29", "Indigo print cotton lehenga", LEHENGAS, "A cream cotton skirt printed with indigo butis above an indigo border."),
    ("N30", "Teal festive lehenga with a lotus border", LEHENGAS, "A teal skirt with golden leaves, finished with a border of lotuses."),
    ("N31", "Marble keepsake box with flower motifs", "Stone and Marble", "A marble box with trails of flowers on its lid and sides."),
    ("N32", "Marble mortar and pestle", "Stone and Marble", "A footed marble mortar and its pestle, for fresh masalas."),
    ("N33", "Oxidised jhumka earrings", "Jewellery > Earrings", "Domed jhumkas with an oxidised finish and a row of small drops."),
    ("N34", "Kundan-style choker necklace", "Jewellery > Necklaces", "A choker in the Kundan style, in red, green and white, tied with a cord."),
    ("N35", "Mirror-work bangle set", "Jewellery > Bangles", "A stack of bright bangles set with small mirrors."),
    ("N36", "Peacock and lotus cuff", "Jewellery > Bracelets", "A wide cuff with peacocks on either side of a lotus."),
    ("N37", "Enamelled lotus brooch", "Jewellery > Brooches", "A pink lotus brooch with green leaves and five small drops."),
    ("N38", "Paisley cuff links", "Jewellery > Cuff links & tie clips", "Round, gold-coloured cuff links with a paisley on each."),
    ("N39", "Tooled leather saddle bag", "Leather Works > Bags & Purses", "A leather saddle bag with flowers tooled on its flap and a buckle."),
    ("N40", "Banjara mirror-work tote", "Leather Works > Banjara bags", "A tote in the Banjara style, with rows of mirrors, shells and pompoms."),
    ("N41", "Embroidered potli bag", "Leather Works > Potli bags", "A wine-coloured potli with golden flowers, closed with a tasselled cord."),
    ("N42", "Bifold leather wallet", "Leather Works > Wallets", "A leather wallet that folds once, with a mandala pressed inside."),
    ("N43", "Embossed passport cover", "Leather Works > Passport", "A leather passport cover with an elephant pressed into the front."),
    ("N44", "Braided leather belt", "Leather Works > Belts", "A belt braided from three shades of brown leather, with a brass-coloured buckle."),
    ("N45", "Meenakari peacock figurine", "Meenakari Arts & Crafts", "A peacock with its tail open, in blue and green Meenakari colours."),
    ("N46", "Meenakari kumkum box", "Meenakari Arts & Crafts", "A small lidded box for kumkum, with a band of flowers."),
    ("N47", "Meenakari surahi with a handle", "Meenakari Arts & Crafts", "A tall blue surahi with flowers in panels of red and green."),
]


# Everything in the shop with its score out of 100, best first. On a tie the better buying grade goes first, then the higher count.
# test_added_items.py holds this to the two files of scores
POINTS = {
    "N33": 79, "S02": 79, "S04": 77, "S03": 77, "N34": 76, "S05": 76, "N05": 75, "N03": 75, "H01": 75, "S06": 74, "S07": 73, "S08": 73,
    "H02": 72, "J01": 72, "J03": 72, "H03": 72, "J02": 72, "H04": 72, "N04": 72, "H06": 72, "H05": 72, "S09": 72, "J04": 71, "N13": 71,
    "S10": 70, "S11": 69, "N17": 68, "N14": 68, "N43": 68, "H07": 68, "S12": 67, "N27": 66, "H08": 65, "N01": 65, "S13": 65, "J05": 65,
    "N41": 65, "N06": 65, "H09": 62, "H10": 62, "H11": 62, "N44": 62, "J06": 62, "J07": 62, "H12": 62, "H13": 61, "H14": 61, "H15": 61,
    "H16": 61, "N32": 59, "H17": 59, "J08": 59, "H18": 59, "N12": 59, "H22": 58, "N42": 58, "H19": 58, "J09": 58, "J10": 58, "H20": 58,
    "N20": 58, "H21": 58, "N26": 56, "H23": 55, "N15": 55, "H24": 55, "N29": 53, "N28": 53, "N46": 52, "N36": 52, "N45": 52, "H25": 52,
    "H26": 51, "N40": 51, "N37": 51, "H27": 49, "N24": 49, "H28": 49, "N25": 49, "N47": 49, "N35": 49, "N23": 49, "N19": 48, "N21": 48,
    "N38": 48, "H29": 48, "N30": 46, "N39": 45, "N09": 45, "N02": 45, "N07": 45, "N22": 45, "N11": 45, "H30": 42, "N16": 42, "N31": 42,
    "N08": 38, "N18": 38, "N10": 35,
}
BY_SCORE = list(POINTS)

# The plate the owner asked for beside the home page's film about the Godawan, whose button leads to it (23 December
# 2026). It wasn't chosen by score. Nothing here says that a sale helps the birds: that is for the owner to
# arrange, with a named fund, and only then to be written in.
PLATE = "GODAWAN"
ASKED = [(PLATE, "Godawan blue pottery wall plate", "Blue Art Pottery", "A round wall plate in blue, turquoise and white. The Godawan, the great Indian bustard, walks through desert grass under a low sun.")]

# Everything with a picture: these, the textiles (textile_items.py), what fills the other titles (gap_items.py), and S01
PICTURED = [*BY_SCORE, PLATE, *TEXTILES, *GAPS, *(row[0] for row in ITEMS if row[0] not in BY_SCORE)]


def picture(code: str) -> str:
    return f"{PICTURES}{code}.webp"
