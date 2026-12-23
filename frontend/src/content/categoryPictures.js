// The picture of each category, in its window (CategoryTiles.jsx) and in the menu, by the category's name. The shop's own are
// in public/demo; those in public/categories were cropped from photographs shared under open licences,
// most of which ask for the photographer and the licence to be named: keep `by` with its photograph.
const wiki = (id) => `https://commons.wikimedia.org/w/index.php?curid=${id}`;
const flickr = (path) => `https://www.flickr.com/photos/${path}`;
const cc = (kind, version) => ({ name: `CC ${kind.toUpperCase()} ${version}`, url: `https://creativecommons.org/licenses/${kind}/${version}/` });

const wood = { src: "/categories/wood.jpg", by: "exfordy", from: flickr("32659528@N00/160302356"), licence: cc("by", "2.0") };
const toys = { src: "/categories/toys.jpg", by: "Adityamadhav83", from: wiki(26095841), licence: cc("by-sa", "3.0") };
const marble = { src: "/categories/marble.jpg", by: "lorda", from: flickr("20763982@N00/7454330656"), licence: cc("by-sa", "2.0") };
const meenakari = { src: "/categories/meenakari.jpg", by: "SpeakingArch", from: wiki(192033707), licence: cc("by-sa", "4.0") };
const jackets = { src: "/categories/jackets.jpg" }; // from the sujani story (SujaniScene.jsx)

// Everything under Handloom/Textiles, each with a small one (-s) for the menu
const textile = (file) => ({ src: `/categories/textiles/${file}.webp`, small: `/categories/textiles/${file}-s.webp` });

const PICTURES = {
  // What the shop sells now
  "sarees": { src: "/demo/banarasi-silk-saree.jpg", small: "/categories/textiles/sarees-s.webp" },
  "kanjeevaram": { ...textile("kanjeevaram"), by: "Arulraja", from: wiki(22700221), licence: cc("by-sa", "3.0") },
  "banaras": { ...textile("banaras"), by: "Daderot", from: wiki(30515928), licence: { name: "CC0", url: "https://creativecommons.org/publicdomain/zero/1.0/" } },
  "banaras silk": { ...textile("banaras-silk"), by: "Ashish Bhatnagar", from: wiki(10228992), licence: { name: "Public domain", url: "https://creativecommons.org/publicdomain/mark/1.0/" } },
  "tussar": { ...textile("tussar"), by: "Sailesh Patnaik", from: wiki(65006435), licence: cc("by-sa", "4.0") },
  "light weaves": { src: "/demo/jamdani-cotton-saree.jpg" },
  "handicrafts": { src: "/demo/mayur-brass-diya.jpg" },
  "textile décor": { src: "/demo/madder-cushion-cover.jpg" },
  "brass and metal": { src: "/demo/marigold-brass-urli.jpg" },
  "meenakari": meenakari,
  "wooden utility": wood,
  "pottery": { src: "/demo/neel-floral-vase.jpg" },
  "toys and games": toys,
  "stone and marble": marble,
  "jackets": jackets,
  "kantha and patchwork": jackets,
  // What it sold before, kept for when the owner puts one back
  "wooden handicrafts": wood,
  "perfumery and agarbathi": { src: "/categories/incense.jpg", by: "Vis M", from: "https://commons.wikimedia.org/wiki/File:Agarbatti_-_Lotus_fragrance.jpg", licence: cc("by-sa", "4.0") },
  "bidriware": { src: "/categories/bidri.jpg", by: "Randhirreddy", from: wiki(8501169), licence: cc("by-sa", "3.0") },
  "handloom/textiles": { src: "/demo/banarasi-silk-saree.jpg" },
  "metalcrafts": { src: "/demo/mayur-brass-diya.jpg" },
  "handcrafted jackets": jackets,
  "lehengas": { src: "/categories/lehenga.jpg", by: "Usblogger27", from: wiki(133074717), licence: cc("by-sa", "4.0") },
  "other wood handicrafts": { src: "/categories/blocks.jpg", by: "Subhashish Panigrahi", from: "https://commons.wikimedia.org/wiki/File:Wooden_printing_blocks.jpg", licence: cc("by-sa", "4.0") },
  "handicraft toys": toys,
  "channapatna lacquerware": { src: "/categories/channapatna.jpg", by: "HPNadig", from: wiki(9810907), licence: cc("by-sa", "3.0") },
  "blue art pottery": { src: "/demo/neel-floral-vase.jpg" },
  "home décor/linen": { src: "/demo/block-print-razai.jpg" },
  "jewellery": { src: "/demo/gulab-jhumkas.jpg" },
  "leather works": { src: "/demo/floral-saddle-bag.jpg" },
  "meenakari arts & crafts": meenakari,
};

// The rest of Handloom/Textiles, drawn by scripts/hot-pictures (src/kinds.js), since few of these cloths have a
// photograph that is free to use. Two dashes: a name that is also used elsewhere in the menu, with its heading.
const DRAWN = new Set(`
  all-kanjeevaram pure-zari printed-kanjeevaram blockprint-kanjeevaram kanjeevaram-ikat kanjeevaram-organza
  kanjeevaram-shibori kanjeevaram-twil embroided-kanjeevaram kanjeevaram-pattu-pettu-no-zari khadi-kanjeevaram
  printed-banaras-silk crepe-banaras banaras-tussar banaras-georgette banaras-tussar-georgette tussar-embroidery
  printed-tussar semi-tussar shibori-tussar organza organza-silk organza-embroidery ikat ikat-silk mysore-silk
  ksic-mysore-silk mysore-silk--mysore-silk printed-mysore-silk cotton silk-cotton crepe printed-crepe
  crepe-embroidery georgette georgette-embroidery printed-georgette rajasthani bagru dhabu modal maheshwari
  bandhini-gottapatti-border kota-duriya timeless-crafts shaped-by-time gadwal eco-print jamdani mashru patola-silk
  patan-patola chanderi-silk chaniya-silk printed-chiffon bandhini kota-silk kalamkari-silk kora linen munga-silk
  paithani printed-silk raw-silk satin-silk semi-kota soft-silk pavadai adult-pavadai kids-pavadai dhoti silk-dhoti
  silk-dhoti-vastram silk-shirt-material dupatta bandhini-dupatta kanjeevaram-dupatta salwar-material
  all-salwar-material banaras-silk-salwar-material bandhini-salwar-material chanderi-salwar-material
  cotton-salwar-material kota-salwar-material linen-salwar-material blouse-material blouse-material--kanjeevaram-silk
  blouse-material--banaras-silk blouse-material--bandhini blouse-material--chanderi-silk blouse-material--ikat-silk
  blouse-material--mashru-silk blouse-material--raw-silk blouse-material--tussar-silk
`.trim().split(/\s+/));

const slug = (name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// `under` is the name of its heading: Bandhini is a saree, and under Blouse Material a cloth
export function pictureOf(name, under = "") {
  const both = `${slug(under)}--${slug(name)}`;
  if (DRAWN.has(both)) return textile(both);
  return PICTURES[name.trim().toLowerCase()] || (DRAWN.has(slug(name)) ? textile(slug(name)) : undefined);
}
