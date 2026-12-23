"""What the shop sells, from the owner's research of 23 December 2026 ("Ancient Origins Selection").

Of the 90 designs scored, the 26 marked Start, Trial or Verify supply are in the shop. The ones marked
Sample, By order or Enquiry are left out: their collections are in the menu and offer to take a request.
All 90, with the rules for choosing, are in .claude/skills/shop_items.

The research gives no prices, photographs or stock, so the items carry none: the shop says "Price on
request" until the owner adds them. Nothing here claims how, where or by whom a piece was made, because
the research says to check that with each maker first."""

# Each heading's collections, in the order they were ranked
TREE = [
    ("Sarees", ["Light weaves", "Printed cotton", "Silk blends", "Artisan prints", "Occasion drapes", "Silk traditions", "Everyday drapes"]),
    ("Handicrafts", ["Textile décor", "Brass and metal", "Meenakari", "Wooden utility", "Pottery", "Wooden décor", "Toys and games", "Stone and marble"]),
    ("Jackets", ["Festive kotis", "Cropped jackets", "Quilted jackets", "Printed layers", "Men’s jackets", "Embroidered layers", "Kantha and patchwork", "Winter jackets"]),
]

HOLD = "Verify supply"  # in the inventory, but not shown to shoppers until the owner puts it in the store

# Code, name, category, decision, points out of 100, what to check before selling it, description
ITEMS = [
    ("S01", "KSIC Mysore silk with a narrow zari border", "Sarees > Silk traditions", HOLD, 80, "Verify allocation and the KSIC code before listing it.",
     "Mysore silk in one plain colour, finished with a narrow zari border."),
    ("S02", "Indigo printed mulmul saree", "Sarees > Printed cotton", "Start", 79, "Check the washed cotton for colour bleed.",
     "Mulmul is a fine, light cotton that softens with wear. This one is printed in indigo."),
    ("S03", "Checked cotton Kota Doria", "Sarees > Light weaves", "Start", 77, "Photograph the open checks against light.",
     "Kota Doria is known for its small open checks, which keep a cotton saree airy and light."),
    ("S04", "Ajrakh print on modal", "Sarees > Artisan prints", "Start", 77, "Show block edges and disclose the actual fibre.",
     "An Ajrakh pattern of repeating geometry on modal, a soft fabric that drapes close."),
    ("S05", "Ivory linen and silk blend with zari", "Sarees > Light weaves", "Start", 76, "Confirm the exact blend. The comparison uses 90% linen and 10% silk.",
     "An ivory saree in a blend of linen and silk, with zari for a little light at the edges."),
    ("S06", "White cotton Jamdani with scattered motifs", "Sarees > Light weaves", "Trial", 74, "Verify handweaving before charging a premium.",
     "White cotton with small Jamdani motifs scattered across it."),
    ("S07", "Wine Banarasi-style brocade blend", "Sarees > Silk blends", "Trial", 73, "Start with one wine and gold design. Label the blend.",
     "Wine and gold brocade in the Banarasi style. It is a blended fabric, not pure silk."),
    ("S08", "Gold-motif Kanjeevaram-style blend", "Sarees > Silk blends", "Trial", 73, "Keep the blend separate from pure zari.",
     "Gold motifs in the Kanjeevaram style. It is a blended fabric, not pure silk or pure zari."),
    ("S09", "Madder and black Bagru cotton", "Sarees > Printed cotton", "Trial", 72, "Check the printer’s origin and test the dye.",
     "Cotton printed in the Bagru style, in madder red and black."),
    ("S10", "Kota silk with a floral edge", "Sarees > Light weaves", "Trial", 70, "Check silk content. Test cotton Kota first.",
     "A light Kota saree with a floral pattern along its edge."),
    ("S11", "Sequin-embroidered georgette", "Sarees > Occasion drapes", "Trial", 69, "Inspect sequin attachment and lining needs.",
     "Flowing georgette embroidered with sequins, for evenings and celebrations."),
    ("S12", "Maheshwari silk-cotton with narrow zari", "Sarees > Light weaves", "Trial", 67, "Searches surged but the buyer base is small. Start with one.",
     "A Maheshwari saree in silk and cotton, with a narrow line of zari."),
    ("S13", "Floral printed crêpe with matching blouse", "Sarees > Everyday drapes", "Trial", 65, "Compare drape and print quality against chiffon.",
     "Printed crêpe with flowers all over, and a blouse to match."),
    ("H01", "Embroidered mirror-work door toran", "Handicrafts > Textile décor", "Start", 75, "Publish doorway width and check mirror attachment.",
     "An embroidered toran with mirror work, to hang across the top of a doorway."),
    ("H02", "Small brass Akhand diya", "Handicrafts > Brass and metal", "Trial", 72, "Give lamp weight and dimensions. Check the base.",
     "A small brass lamp for a steady flame at the pooja."),
    ("H03", "Multicolour elephant door hanging", "Handicrafts > Textile décor", "Trial", 72, "Check the string and tassels. Publish the full drop.",
     "A string of elephants in many colours, to hang beside a door or window."),
    ("H04", "Brass Kamakshi deepam pair", "Handicrafts > Brass and metal", "Trial", 72, "Check that both lamps match and sit level.",
     "Two brass Kamakshi lamps, sold as a pair."),
    ("H05", "Compact brass lotus Ganesha idol", "Handicrafts > Brass and metal", "Trial", 72, "Confirm brass composition, weight and base size.",
     "A compact brass Ganesha seated on a lotus."),
    ("H06", "Meenakari-style steel pooja thali", "Handicrafts > Meenakari", "Trial", 72, "Confirm painted, printed or enamel finish.",
     "A steel pooja thali decorated in the Meenakari style."),
    ("H07", "Sheesham masala box with 12 containers", "Handicrafts > Wooden utility", "Trial", 68, "Choose removable steel inserts and a well-fitting lid.",
     "A Sheesham wood box that keeps twelve spices together, each in its own container."),
    ("H08", "Painted elephant display stool", "Handicrafts > Wooden décor", "Trial", 65, "Sell locally first. Confirm load guidance with the maker.",
     "A painted elephant that holds up a small top. Made for display, not for sitting on."),
    ("J01", "Kutchi-style beaded print jacket", "Jackets > Festive kotis", "Trial", 72, "Printed cotton blend with beads. Verify handwork separately.",
     "A printed cotton-blend jacket in the Kutchi style, with beads."),
    ("J02", "Black appliqué Navratri koti", "Jackets > Festive kotis", "Trial", 72, "Plan a festival drop. Verify the fabric before calling it silk.",
     "A black koti with appliqué, for garba nights and other celebrations."),
    ("J03", "Ivory embroidered tie-front crop jacket", "Jackets > Cropped jackets", "Trial", 72, "Use three-quarter sleeves and give the finished length.",
     "A cropped ivory jacket with embroidery, tied at the front."),
    ("J04", "Reversible floral cotton quilted vest", "Jackets > Quilted jackets", "Trial", 71, "Show both sides and allow for a layer underneath.",
     "A quilted cotton vest with flowers, which can be worn either way round."),
    ("J05", "Woven cotton Nehru jacket with three pockets", "Jackets > Men’s jackets", "Trial", 65, "Start with one neutral and list actual chest measurements.",
     "A Nehru jacket in woven cotton, with three pockets."),
]


def paths() -> list:
    """Every category as its path from the top, each heading before its collections."""
    return [p for top, kinds in TREE for p in ([top], *([top, k] for k in kinds))]


# Later the same day the owner asked for their own menu back (CATEGORY_TREE in server.py), so each item is
# filed in it instead of in the collections above, which are kept among the saved categories.
SAREES = "Handloom/Textiles > Sarees"
MENU = {
    "S01": f"{SAREES} > Mysore Silk > KSIC Mysore Silk", "S02": f"{SAREES} > Cotton", "S03": f"{SAREES} > Rajasthani > Kota Duriya",
    "S04": f"{SAREES} > Rajasthani > Modal", "S05": f"{SAREES} > Linen", "S06": f"{SAREES} > Jamdani", "S07": f"{SAREES} > Banaras",
    "S08": f"{SAREES} > Kanjeevaram", "S09": f"{SAREES} > Rajasthani > Bagru", "S10": f"{SAREES} > Kota Silk",
    "S11": f"{SAREES} > Georgètte > Georgètte embroidery", "S12": f"{SAREES} > Rajasthani > Maheshwari", "S13": f"{SAREES} > Crèpe > Printed Crèpe",
    "H01": "Home Décor/Linen > Key holders and Wall Hangings", "H02": "Metalcrafts", "H03": "Home Décor/Linen > Key holders and Wall Hangings",
    "H04": "Metalcrafts", "H05": "Metalcrafts", "H06": "Meenakari Arts & Crafts", "H07": "Home Décor/Linen > Kitchenware", "H08": "Wooden handicrafts",
    **{code: "Handcrafted Jackets" for code in ("J01", "J02", "J03", "J04", "J05")},
}


def nearest(collection: str) -> str:
    """Where anything else in one of the collections goes in the owner's menu."""
    top, _, kind = collection.partition(" > ")
    if top != "Handicrafts":
        return SAREES if top == "Sarees" else "Handcrafted Jackets"
    return {"Brass and metal": "Metalcrafts", "Meenakari": "Meenakari Arts & Crafts", "Wooden utility": "Wooden handicrafts", "Wooden décor": "Wooden handicrafts",
            "Pottery": "Blue Art Pottery", "Toys and games": "Handicraft Toys", "Stone and marble": "Stone and Marble"}.get(kind, "Home Décor/Linen")
