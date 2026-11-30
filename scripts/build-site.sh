#!/usr/bin/env bash
# Assembla il sito da pubblicare su GitHub Pages:
#   /      → sito v1 (file nella radice della repo)
#   /v2/   → il museo (progetto in app/), anteprima finché non è pronto
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/_site"
rm -rf "$OUT" && mkdir -p "$OUT"

# v1
cp "$ROOT/index.html" "$OUT/"
cp -r "$ROOT/assets" "$OUT/assets"
touch "$OUT/.nojekyll"

# v2 (museo)
cd "$ROOT/app"
npm ci --no-audit --no-fund
npm run build
cp -r "$ROOT/app/dist" "$OUT/v2"

echo "Sito pronto in $OUT"
