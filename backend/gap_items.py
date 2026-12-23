"""A piece for every other title in the menu that had none.

The owner found the Patchwork jackets empty on 24 December 2026 and asked for one item in each empty title. These
are the ones outside Handloom/Textiles, in the order of the menu; under KSIC Mysore Silk, the saree that was
waiting there (S01) is shown instead. Like the textiles, they fill the owner's menu and weren't chosen by score, so
added.csv doesn't have them. The full prices rest on what others ask (prices.csv in .claude/skills/shop_items) and
the pictures are drawn by scripts/hot-pictures (src/gaps.js), in this same order.

A style is called a style, and nothing says where, how or by whom a piece was made: that waits for its maker."""
from textile_items import ASK

JACKETS, HOME, JEWELLERY, LEATHER = "Handcrafted Jackets", "Home Décor/Linen", "Jewellery", "Leather Works"


def written(about: str, facts: dict) -> str:
    """The description as shoppers read it, with its details under it."""
    return "\n".join([about, "", "## Details", *(f"- **{k}:** {v}" for k, v in facts.items()), "", ASK])


# Name, category, full price, about it, details, highlights, what to check first
_ROWS = [
    ("Midnight long jacket with embroidered roses", f"{JACKETS} > Afreen", 1799,
     "Pink roses climb both fronts of a long midnight-blue jacket and follow its sleeves down to the cuffs. Wear it open over a plain kurta or a dress.",
     {"Colour": "Midnight blue, rose pink and gold", "Design": "Embroidered-look roses and leaves", "Border and finish": "A gold-coloured edge and collar", "Fabric": "Cotton blend", "Size": "S to XL, to be confirmed for each piece"},
     ["Climbing roses", "Long, open front", "For evenings out"], "Ask what the maker means by Afreen, and whether the roses are embroidered or printed."),
    ("Sujani-style running-stitch jacket", f"{JACKETS} > Sujani", 1999,
     "Rows and rows of small running stitches cross a cream jacket, around flowers, leaves and paisleys in four colours. The red lining shows as you move.",
     {"Colour": "Cream, red, blue, green and mustard", "Design": "Flowers, leaves and paisleys between rows of running stitch", "Border and finish": "A red edge and collar", "Fabric": "Cotton, with a cotton lining", "Size": "S to XL, to be confirmed for each piece"},
     ["Rows of running stitch", "Three-quarter sleeves", "Red lining"], "Call it Sujani only if its maker confirms the craft. Until then it stays Sujani-style."),
    ("Cropped patchwork quilted jacket", f"{JACKETS} > Patchwork", 1799,
     "Squares of printed cotton, each in a colour and pattern of its own, quilted together into a short jacket with a tasselled tie. No two sides match, and that is the charm of it.",
     {"Colour": "Many colours, with a plum edge", "Design": "Patchwork squares of small prints", "Border and finish": "A plum collar and a tie with two tassels", "Fabric": "Quilted cotton", "Size": "S to XL, to be confirmed for each piece"},
     ["Many-coloured patches", "Lightly quilted", "Tasselled tie"], "Ask whether the patches are new cloth or reused, and whether the colours run in the wash."),
    ("Blue floral ceramic bathroom set of three", f"{HOME} > Bathroom", 1299,
     "A soap dispenser, a tumbler and a soap dish in white ceramic, with blue flowers on a turquoise vine. Three small things that make a washbasin look cared for.",
     {"Colour": "White, cobalt blue and turquoise", "Design": "Blue flowers on a winding vine", "Material": "Glazed ceramic, with a metal pump", "In the set": "Soap dispenser, tumbler and soap dish", "Size": "To be confirmed for each set"},
     ["Set of three", "Blue flowers", "Glazed ceramic"], "Check that the pump doesn't rust and that spare ones can be had."),
    ("Block-print cotton bedsheet with two pillow covers", f"{HOME} > Beddings", 799,
     "Small blue and red flowers in even rows on cream, inside a deep blue border with a white vine. A fresh, light set for a double bed.",
     {"Colour": "Cream, blue and red", "Design": "Rows of small flowers in the block-print style", "Border and finish": "A blue border with a white vine", "Fabric": "Cotton", "Size": "Double bed, usually about 90 x 100 inches, with two pillow covers"},
     ["For a double bed", "Two pillow covers", "Light cotton"], "Ask for the thread count and the true size, and whether it is block-printed or screen-printed."),
    ("Striped cotton durrie", f"{HOME} > Floor & rugs", 1499,
     "Bands of brick red, indigo, mustard and green on natural cream, with little stars along the red ones. It lies flat, folds away easily and suits a floor or a charpai.",
     {"Colour": "Cream, brick red, indigo, mustard and green", "Design": "Stripes, with rows of small stars", "Border and finish": "A cream fringe at both ends", "Fabric": "Cotton", "Size": "Usually about 3 x 5 feet"},
     ["Flat and foldable", "Fringed ends", "Rows of stars"], "Ask for its weight and whether the colours are fast. The price rests on few comparisons."),
    ("Brass filter coffee maker with tumbler and davara", f"{HOME} > Coffee & tea makers", 2999,
     "The South Indian way to begin a morning: a two-part brass filter that lets the coffee drip slowly, and a tumbler and davara to pour it between until it froths.",
     {"Colour": "Warm golden brass", "Design": "Plain, with raised bands", "Material": "Brass", "In the set": "Two-part filter with its lid, one tumbler and one davara", "Size": "To be confirmed for each set"},
     ["Slow-drip filter", "Tumbler and davara", "For filter coffee"], "Ask for the maker's word that the inside is safe for food, and whether it is lined with tin."),
    ("Many-coloured patchwork table runner", f"{HOME} > Patchwork Table runners", 899,
     "Small printed squares in every colour, stitched into one long runner with a wine-red edge. It brightens a plain wooden table on any day of the week.",
     {"Colour": "Many colours, with a wine-red edge", "Design": "Patchwork squares of small prints", "Border and finish": "A thread fringe at both ends", "Fabric": "Cotton", "Size": "Usually about 16 x 60 inches"},
     ["Many-coloured patches", "Fringed ends", "Brightens plain wood"], "Ask whether the colours run in the wash, since it will need washing."),
    ("Navy glasswork table runner with small mirrors", f"{HOME} > Glasswork table runners", 999,
     "Five bright medallions on navy, each ringed with little mirrors that catch the lamplight. Made for a festive dinner, or for a sideboard with diyas on it.",
     {"Colour": "Navy, pink, mustard and green", "Design": "Medallions ringed with small mirrors", "Border and finish": "A pink border with mirrors, and a fringe at both ends", "Fabric": "Cotton blend, with small mirrors", "Size": "Usually about 16 x 60 inches"},
     ["Small mirrors", "Five medallions", "For festive tables"], "Ask whether the mirrors are glass or plastic and check that none has a sharp edge."),
    ("Patchwork wall hanging with an elephant", f"{HOME} > Patchwork wall hangings", 899,
     "A blue elephant in a golden saddle cloth stands in a frame of many-coloured patches, with small mirrors above and below and a row of tassels along the foot.",
     {"Colour": "Blue, cream and many colours", "Design": "An elephant framed by patchwork squares", "Border and finish": "Small mirrors and nine tassels", "Fabric": "Cotton blend", "Size": "Usually about 30 x 40 inches"},
     ["Blue elephant", "Row of tassels", "Ready to hang"], "Ask whether the rod comes with it. The picture shows one."),
    ("Kundan-style kamarbandh with red and green stones", f"{JEWELLERY} > Body Jewellery", 799,
     "Red and green stones in rings of white, set side by side to follow the waist, with a pearl-like drop under each. A fine chain closes it at the back.",
     {"Colour": "Gold tone, red, green and white", "Design": "Thirteen round settings in the Kundan style", "Material": "Gold-tone metal, with glass stones and imitation pearls", "Size": "To be confirmed, with a chain to adjust it"},
     ["Kundan-style settings", "Pearl-like drops", "For sarees and lehengas"], "Ask what the metal is, whether it has nickel in it, and the smallest and largest waist it fits."),
    ("Flower hair pins for a bun, set of five", f"{JEWELLERY} > Pins & clips", 499,
     "Five golden flowers with red, green and blue centres and three little drops each, to tuck around a bun. Wear all five for a wedding, or one on its own.",
     {"Colour": "Gold tone, red, green and blue", "Design": "Eight-petalled flowers with drops", "Material": "Gold-tone metal, with glass stones and imitation pearls", "In the set": "Five pins", "Size": "To be confirmed for each set"},
     ["Set of five", "Three drops on each", "For buns and braids"], "Ask what the metal is, and check that the ends of the pins are smooth."),
    ("Fringed boho shoulder bag", f"{LEATHER} > Boho bags", 1499,
     "A tan bag with a long swinging fringe, a few bright beads and a flower medallion pressed into its flap. Room for a phone, a purse and a small book.",
     {"Colour": "Tan, with red, green and cream beads", "Design": "A flower medallion on the flap", "Border and finish": "A long fringe with beads", "Material": "Leather, to be confirmed with its maker", "Size": "To be confirmed for each piece"},
     ["Long fringe", "Bright beads", "Shoulder strap"], "Ask whether it is full leather, suede or a leather look, and put that in the description."),
    ("Tan weekender travel bag", f"{LEATHER} > Travel", 3999,
     "A roomy tan bag with dark handles, two brass-coloured buckles and a zip along the top. Packed on a Friday evening, it is all that two days away need.",
     {"Colour": "Tan and dark brown", "Design": "A flower medallion between the straps", "Border and finish": "Brass-coloured buckles and zip", "Material": "Leather, to be confirmed with its maker", "Size": "To be confirmed for each piece"},
     ["For a weekend away", "Two buckled straps", "Zip along the top"], "Ask what leather it is, how much it holds and what the lining and zip are."),
    ("Wine-coloured waist pouch with paisleys", f"{LEATHER} > Waist Pouches", 999,
     "Two paisleys and a flower pressed into the front of a wine-coloured pouch, on a belt of its own. It keeps money and a phone close, and both hands free.",
     {"Colour": "Wine red", "Design": "Two paisleys and a flower, pressed in", "Border and finish": "Cream stitching and a brass-coloured zip", "Material": "Leather, to be confirmed with its maker", "Size": "To be confirmed, with a belt to adjust"},
     ["Keeps hands free", "Pressed paisleys", "Zipped front"], "Ask what leather it is, and whether a large phone fits inside."),
]

# Code: name, category, full price, description, highlights, what to check first
PIECES = {f"F{n:02d}": (name, path, price, written(about, facts), says, check)
          for n, (name, path, price, about, facts, says, check) in enumerate(_ROWS, 1)}
PRICES = {code: p[2] for code, p in PIECES.items()}
