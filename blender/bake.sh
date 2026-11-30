#!/usr/bin/env bash
# Pipeline completa della Sala 02: texture → bake (stanza + oggetti) → denoise → WebP → panorama HDR.
# Richiede Blender 4.2+ con OpenImageDenoise (variabile BLENDER, default "blender").
set -euo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
SAMPLES="${SAMPLES:-96}"; SIZE="${SIZE:-2048}"
python3 prepare_textures.py
"$BLENDER" -b --factory-startup -P build_sala_progetti.py -- --bake --env --samples "$SAMPLES" --size "$SIZE"
for g in shell props; do
  "$BLENDER" -b --factory-startup -P denoise_lightmap.py -- renders/light-$g-raw.png renders/light-$g-dn.png
done
GAINS=$(python3 finalize_lightmap.py renders/light-shell-dn.png ../app/public/models/sala-progetti-light-shell.webp 0.3)
python3 finalize_lightmap.py renders/light-props-dn.png ../app/public/models/sala-progetti-light-props.webp 0.3 "$GAINS"
echo "bilanciamento del bianco: $GAINS"
echo "Sala 02 pronta in app/public/models/"
