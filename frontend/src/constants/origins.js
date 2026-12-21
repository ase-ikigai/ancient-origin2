// Paintings of the great weaving towns, shared by the store's region arches and the story page
export const ORIGIN_IMG = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/";

export const ORIGINS = [
  { name: "Mysore", state: "Karnataka", img: "0dce0d2fb9734988389c078574fe1290216110c699e21dbda12a7d711d19b78f.jpeg" },
  { name: "Banaras", state: "Uttar Pradesh", img: "1ce0404c91c3e6df389cebfd516af16a111b0c8e44e597764487d3f14d34ea9f.jpeg" },
  { name: "Kanchipuram", state: "Tamil Nadu", img: "dabcce0a80c1d3568f7a1a5d33fa8dc03213dd36f478d74a789b81e85f9680ce.jpeg" },
  { name: "Paithan", state: "Maharashtra", img: "2e698f8fbc956c68b5c9b055dd5534ffee4870ebaad97f0b0476791a7bc7a0c5.jpeg" },
  { name: "Bishnupur", state: "West Bengal", img: "7a421613856a290dd64868c65af7422c5c1549d63478232c407ead17cd0b2e06.jpeg" },
  { name: "Kerala", state: "Kerala", img: "3d81d06734a58350ca14e16934c90d3957d28eb2d7d2ae266b890f973a85527f.jpeg" },
];

export const originImage = (name) => {
  const o = ORIGINS.find((x) => x.name.toLowerCase() === String(name || "").trim().toLowerCase());
  return o ? ORIGIN_IMG + o.img : null;
};

// Store categories, in shelf order, with the photograph each arch wears
export const CATEGORIES = [
  { k: "saree", l: "Sarees", img: "/demo/banarasi-silk-saree.jpg" },
  { k: "jewellery", l: "Jewellery", img: "/demo/gulab-jhumkas.jpg" },
  { k: "pottery", l: "Blue pottery", img: "/demo/neel-floral-vase.jpg" },
  { k: "decor", l: "Home décor", img: "/demo/mayur-brass-diya.jpg" },
  { k: "textiles", l: "Textiles", img: "/demo/block-print-razai.jpg" },
  { k: "leather", l: "Leather", img: "/demo/floral-saddle-bag.jpg" },
];
export const categoryLabel = (k) => (k === "apparel" ? "Heritage apparel" : CATEGORIES.find((c) => c.k === k)?.l || "Sarees");
