# Pierluigi Sfregola — portfolio

Due versioni convivono in questa repo:

| Versione | Dove | Online |
|---|---|---|
| **v1** — universo a inchiostro (sito attuale) | radice della repo (`index.html`, `assets/`) · istantanea nel branch `v1` | https://pigisfre.github.io/Pierluigi/ |
| **v2** — **Il Museo** (in costruzione) | cartella `app/` (Vite + React + Three.js) | https://pigisfre.github.io/Pierluigi/v2/ |

Il piano completo è in [`PLAN.md`](PLAN.md).

## Sviluppo del museo
```bash
cd app
npm install
npm run dev
```

## Pubblicazione
A ogni push su `main`, GitHub Actions (`.github/workflows/deploy.yml`) esegue `scripts/build-site.sh`:
mette v1 nella radice e il museo in `/v2/`, poi pubblica su GitHub Pages.
Richiede **Settings → Pages → Source: GitHub Actions**.

Per provare in locale la stessa build:
```bash
./scripts/build-site.sh   # risultato in _site/
```
