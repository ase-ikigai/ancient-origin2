# The Hot shelf's sample pictures

Every picture in `frontend/public/hot/` is drawn here, from scratch, as a small 3D scene. None is a photograph, or copied from anyone's, and the shop labels each one "Sample picture". Each is named after its piece's code in `backend/hot_items.py`.

They are only for the time before the photoshoot. Upload a real photograph in Admin > Inventory and it takes the sample's place.

## Drawing one again

Needs a Mac with Google Chrome. Close other heavy apps first: this uses the graphics chip fully, for about 15 seconds a picture.

```bash
cd scripts/hot-pictures && npm install
node draft.mjs look 40 460 H15 'N0*'   # a quick look, all on one sheet: out/look.png
node draft.mjs - 100 800 H15           # the real one, saved for the shop
./all.sh                               # every picture that isn't there yet
```

The scenes are in `src/`: `cloth.js` for sarees, `wear.js` for jackets and lehengas, `craft1.js` to `craft3.js` for the rest. `core.js` has the light, the materials and the shapes, and `motifs.js` the patterns.

`three` and `three-gpu-pathtracer` stay at the versions in `package.json`: newer ones no longer draw this way.
