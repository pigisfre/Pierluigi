#!/usr/bin/env bash
# Assembla il sito da pubblicare su GitHub Pages:
#   /      → sito v1 (file nella radice della repo)
#   /v2/   → il museo (progetto in app/), anteprima finché non è pronto
#   /v3/   → "un oggetto per sezione" (progetto in v3/), anteprima
#   /v4/   → la sala giochi: un cabinato anni '80 (progetto in v4/), anteprima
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

# v3 (un oggetto per sezione)
cd "$ROOT/v3"
npm ci --no-audit --no-fund
npm run build
cp -r "$ROOT/v3/dist" "$OUT/v3"

# v4 (sala giochi)
cd "$ROOT/v4"
npm ci --no-audit --no-fund
npm run build
cp -r "$ROOT/v4/dist" "$OUT/v4"

echo "Sito pronto in $OUT"
