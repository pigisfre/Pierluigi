# Render dell'apertura

`scene.py` costruisce la scena in Blender 4.2 (portatile generico modellato da script, scrivania in rovere, pianta, tazza, quaderno) e rende la sequenza che la v4 fa scorrere con lo scroll.

Materiali e luce da Poly Haven (CC0), da scaricare in `assets/`: HDRI `photo_studio_loft_hall` (2k) come `hdri/loft.hdr`, texture `oak_veneer_01` (2k) come `tex/oak_diff.jpg`, `tex/oak_nor.jpg`, `tex/oak_rough.jpg`, modello `potted_plant_04` in `models/potted_plant_04/`.

```bash
ASSETS=./assets blender -b -noaudio -P scene.py -- land 64 20 "" out/land
ASSETS=./assets blender -b -noaudio -P scene.py -- port 64 20 "" out/port
```

Argomenti: orientamento (`land` 1600×900 o `port` 750×1334), numero di fotogrammi, campioni, fotogrammi da rendere (vuoto = tutti), cartella d'uscita. Oltre ai PNG scrive `corners.json` con gli angoli dello schermo per ogni fotogramma. I PNG vanno convertiti in WebP in `public/frames/<orientamento>/000.webp…063.webp`, insieme a `corners.json`.
