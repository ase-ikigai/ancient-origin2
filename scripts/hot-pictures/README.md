# The shop's drawn pictures

Every picture in `frontend/public/hot/` is drawn here, from scratch, as a small 3D scene. None is a photograph, or copied from anyone's. There is one for every piece in the shop, named after its code in `backend/added_items.py` `backend/textile_items.py` or `backend/gap_items.py`.

So are those in `frontend/public/categories/textiles/`, but for four real photographs (kanjeevaram, banaras, banaras-silk, tussar): one for each title under Handloom/Textiles in the menu, with a small copy (`-s`) for the menu itself. `kinds.txt` lists them, and `frontend/src/content/categoryPictures.js` says which title has which.

**The whole product shows in every picture**, as the owner asked on 23 December 2026: nothing cut off at an edge. A saree hangs over a rail with its pleats, border and pallu all in view (`whole` in `shapes.js`); a piece that reached an edge has more room given in `ROOM` in `index.js`. Only the menu's pictures, which show a kind of cloth, may be close-ups.

They are only for the time before the photoshoot. Upload a real photograph in Admin > Inventory and it takes the drawing's place.

## Drawing one again

Needs a Mac with Google Chrome. Close other heavy apps first: this uses the graphics chip fully, for about 15 seconds a picture.

```bash
cd scripts/hot-pictures && npm install
node draft.mjs look 40 460 H15 'N0*'   # a quick look, all on one sheet: out/look.png
node draft.mjs - 100 800 H15           # the real one, saved for the shop
node draft.mjs - 100 640 textiles/linen # the same for a title in the menu
./all.sh                               # every picture that isn't there yet
```

The scenes are in `src/`: `cloth.js` for sarees, `wear.js` for jackets and lehengas, `craft1.js` to `craft3.js` for the rest, `godawan.js` for the plate with the bustard, `kinds.js` for the menu's titles, whose cloth is hung, folded or rolled by `shapes.js`, `pieces.js` for T01 to T73, which show the cloth of a title as a whole piece, and `gaps.js` for F01 to F15. `core.js` has the light, the materials and the shapes, and `motifs.js` the patterns.

`three` and `three-gpu-pathtracer` stay at the versions in `package.json`: newer ones no longer draw this way.
