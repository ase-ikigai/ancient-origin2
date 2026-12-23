# The shop's drawn pictures

Every picture in `frontend/public/hot/` is drawn here, from scratch, as a small 3D scene. None is a photograph, or copied from anyone's. There is one for every piece in the shop, named after its code in `backend/added_items.py`.

So are those in `frontend/public/categories/textiles/`, but for four real photographs (kanjeevaram, banaras, banaras-silk, tussar): one for each title under Handloom/Textiles in the menu, with a small copy (`-s`) for the menu itself. `kinds.txt` lists them, and `frontend/src/content/categoryPictures.js` says which title has which.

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

The scenes are in `src/`: `cloth.js` for sarees, `wear.js` for jackets and lehengas, `craft1.js` to `craft3.js` for the rest, `godawan.js` for the plate with the bustard, and `kinds.js` for the menu's titles, whose cloth is hung, folded or rolled by `shapes.js`. `core.js` has the light, the materials and the shapes, and `motifs.js` the patterns.

`three` and `three-gpu-pathtracer` stay at the versions in `package.json`: newer ones no longer draw this way.
