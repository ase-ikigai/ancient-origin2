#!/bin/bash
# Every piece not yet drawn, at full quality: two browsers at a time, a fresh one for each six pieces.
# A piece the graphics chip gives up on is drawn again in the next pass.
cd "$(dirname "$0")"
SHOP=../../frontend/public/hot
left() { for c in $(cat codes.txt); do [ -s "$SHOP/$c.webp" ] || echo "$c"; done; }
for pass in 1 2 3; do
  [ -z "$(left)" ] && break
  left | xargs -P 2 -n 6 node draft.mjs - 100 800 | cut -c1-160
done
echo "drawn: $(ls $SHOP/*.webp | wc -l), blank: $(find $SHOP -name '*.webp' -size -10k | wc -l), missing: $(left | tr '\n' ' ')"
