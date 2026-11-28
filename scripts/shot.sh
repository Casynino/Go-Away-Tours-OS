#!/bin/bash
# Screenshot a local page with headless Chrome, so a change can be looked at without opening a browser.
#   scripts/shot.sh <path-or-url> <out.png> [width] [height] [scrollY]
# Examples:
#   scripts/shot.sh /            /tmp/home-phone.png 390 844
#   scripts/shot.sh /tours       /tmp/tours.png 1440 900 1800     (scrolled 1800px down)
# Note: with a scroll offset, fixed bars (header, tab bar) appear where they sit on the tall capture, not on the crop.
# The dev server must already be running on http://localhost:3000.
set -euo pipefail
TARGET="$1"; OUT="$2"; W="${3:-1440}"; H="${4:-900}"; Y="${5:-0}"
case "$TARGET" in http*) URL="$TARGET" ;; *) URL="http://localhost:3000$TARGET" ;; esac
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PROFILE="$(mktemp -d)"
# A tall window stands in for scrolling: capture from the top down to scrollY + H, then crop the last H pixels.
FULL=$((Y + H))
# Chrome's window cannot be narrower than about 500px, so the page is shown inside a frame of the exact width.
ENC=$(python3 -c "import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=''))" "$URL")
WIN=$(( W < 500 ? 500 : W ))
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check \
  --user-data-dir="$PROFILE" --force-device-scale-factor=1 --window-size="$WIN,$FULL" \
  --virtual-time-budget=9000 --screenshot="$OUT" "http://localhost:3000/__frame.html?w=$W&h=$FULL&u=$ENC" >/dev/null 2>&1 || true
rm -rf "$PROFILE"
if [ -f "$OUT" ]; then
  python3 - "$OUT" "$W" "$H" "$Y" <<'PY'
import sys
from PIL import Image
p, w, h, y = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
im = Image.open(p); im.crop((0, y, w, min(y + h, im.height))).save(p)
PY
fi
[ -f "$OUT" ] && echo "saved $OUT" || { echo "screenshot failed"; exit 1; }
