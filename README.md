# Pierluigi Sfregola — CV interattivo

Sito personale/portfolio: un piccolo universo "a inchiostro" con quattro oggetti da esplorare
(La persona, Progetti, Fuori schermo, Contatti) e una vista curriculum stampabile.

**Online:** https://pigisfre.github.io/Pierluigi/

## Struttura
- `index.html` — tutto il contenuto (leggibile anche senza JavaScript, da Google e dai sistemi di selezione).
- `assets/style.css` — stile, layout responsive e versione di stampa (solo curriculum).
- `assets/app.js` — esplorazione a pannelli, animazioni, interruttori degli hobby e memory.
- `assets/og-cover.png` — anteprima per LinkedIn/WhatsApp. `assets/favicon.svg` — icona.

## Provarlo in locale
```bash
python3 -m http.server 8000
```
poi apri http://localhost:8000

## Pubblicazione
GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.
