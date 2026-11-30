#!/usr/bin/env bash
# Pipeline completa della Sala 02: texture → bake → denoise → WebP.
# Richiede Blender 4.2+ con OpenImageDenoise (comando: $BLENDER, default "blender").
set -euo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
SAMPLES="${SAMPLES:-64}"; SIZE="${SIZE:-2048}"
"$BLENDER" -b --factory-startup -P build_sala_progetti.py -- --bake --samples "$SAMPLES" --size "$SIZE"
"$BLENDER" -b --factory-startup -P denoise_lightmap.py -- renders/sala-progetti-light-raw.png renders/sala-progetti-light-dn.png
python3 finalize_lightmap.py renders/sala-progetti-light-dn.png ../app/public/models/sala-progetti-light.webp 0.3
echo "Sala 02 pronta in app/public/models/"
