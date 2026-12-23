// A picture for each of the pieces that fill the titles under Handloom/Textiles (backend/textile_items.py),
// in the same order: T01 is the first. A piece is one length of the cloth its title's picture shows (kinds.js),
// shown whole, so that the two are never the same picture and nothing for sale is cut off.
import { one } from "./kinds.js";

export const TITLES = `
  timeless-crafts shaped-by-time all-kanjeevaram pure-zari printed-kanjeevaram blockprint-kanjeevaram
  kanjeevaram-ikat kanjeevaram-organza kanjeevaram-shibori kanjeevaram-twil embroided-kanjeevaram
  kanjeevaram-pattu-pettu-no-zari khadi-kanjeevaram banaras-silk printed-banaras-silk crepe-banaras banaras-tussar
  banaras-georgette banaras-tussar-georgette tussar-embroidery printed-tussar semi-tussar shibori-tussar organza-silk
  organza-embroidery ikat-silk gadwal eco-print mashru mysore-silk/mysore-silk printed-mysore-silk patola-silk
  patan-patola chanderi-silk chaniya-silk printed-chiffon silk-cotton bandhini kalamkari-silk kora munga-silk
  paithani crepe-embroidery printed-georgette printed-silk raw-silk satin-silk semi-kota soft-silk dhabu
  bandhini-gottapatti-border adult-pavadai kids-pavadai silk-dhoti silk-dhoti-vastram silk-shirt-material
  bandhini-dupatta kanjeevaram-dupatta all-salwar-material banaras-silk-salwar-material bandhini-salwar-material
  chanderi-salwar-material cotton-salwar-material kota-salwar-material linen-salwar-material
  blouse-material/kanjeevaram-silk blouse-material/banaras-silk blouse-material/bandhini blouse-material/chanderi-silk
  blouse-material/ikat-silk blouse-material/mashru-silk blouse-material/raw-silk blouse-material/tussar-silk
`.trim().split(/\s+/);

export default Object.fromEntries(TITLES.map((t, i) => [`T${String(i + 1).padStart(2, "0")}`, () => one(t)]));
