# Pierluigi Sfregola — portfolio

Tre versioni convivono in questa repo:

| Versione | Dove | Online |
|---|---|---|
| **v1** — universo a inchiostro (sito attuale) | radice della repo (`index.html`, `assets/`) · istantanea nel branch `v1` | https://pigisfre.github.io/Pierluigi/ |
| **v2** — **Il Museo** (in pausa) | cartella `app/` (Vite + React + Three.js) | https://pigisfre.github.io/Pierluigi/v2/ |
| **v3** — **un oggetto per sezione** (in costruzione) | cartella `v3/` (Vite + React + Three.js) | https://pigisfre.github.io/Pierluigi/v3/ |
| **v4** — **sala giochi**: un cabinato anni '80, ogni sezione è una schermata di gioco (in costruzione) | cartella `v4/` (Vite + React + Three.js) | https://pigisfre.github.io/Pierluigi/v4/ |

Il piano completo è in [`PLAN.md`](PLAN.md).

## Sviluppo
```bash
cd v4        # oppure v3/, o app/ per il museo
npm install
npm run dev
```

## Pubblicazione
A ogni push su `main`, GitHub Actions (`.github/workflows/deploy.yml`) esegue `scripts/build-site.sh`:
mette v1 nella radice, il museo in `/v2/` e la v3 in `/v3/`, la v4 in `/v4/`, poi pubblica su GitHub Pages.
Richiede **Settings → Pages → Source: GitHub Actions**.

Per provare in locale la stessa build:
```bash
./scripts/build-site.sh   # risultato in _site/
```
