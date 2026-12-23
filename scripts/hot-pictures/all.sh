#!/bin/bash
# Every picture not yet drawn, at full quality: two browsers at a time, a fresh one for each six.
# One the graphics chip gives up on is drawn again in the next pass.
cd "$(dirname "$0")"
SHOP=../../frontend/public
left() {
  for c in $(cat codes.txt); do [ -s "$SHOP/hot/$c.webp" ] || echo "$c"; done
  for c in $(cat kinds.txt); do [ -s "$SHOP/categories/$c.webp" ] || echo "$c"; done
}
for pass in 1 2 3; do
  [ -z "$(left)" ] && break
  left | grep -v / | xargs -P 2 -n 6 node draft.mjs - 100 800 | cut -c1-160
  left | grep / | xargs -P 2 -n 6 node draft.mjs - 100 640 | cut -c1-160
done
echo "blank: $(find $SHOP/hot $SHOP/categories/textiles -name '*[a-zA-Z0-9].webp' ! -name '*-s.webp' -size -8k | wc -l), missing: $(left | tr '\n' ' ')"
