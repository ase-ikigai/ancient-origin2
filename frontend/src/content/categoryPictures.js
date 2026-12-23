// The picture in each category's window (CategoryTiles.jsx), by the category's name. The shop's own are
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

const PICTURES = {
  // What the shop sells now
  "sarees": { src: "/demo/banarasi-silk-saree.jpg" },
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

export const pictureOf = (name) => PICTURES[name.trim().toLowerCase()];
