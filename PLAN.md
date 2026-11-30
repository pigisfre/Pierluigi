# PS / CV — Personal Universe v2 · Piano

> Documento di lavoro: lo aggiorniamo man mano che decidiamo.
> Stato: **concept scelto: il museo** · ultima modifica: 30/11/2026

---

## 1. Obiettivo

Un sito che funzioni per **due pubblici**:

| Pubblico | Cosa vuole | Cosa gli diamo |
|---|---|---|
| Recruiter / aziende | Capire in 30 secondi chi sei e cosa sai fare | Curriculum sempre a un clic, leggibile, stampabile, indicizzato |
| Clienti / curiosi / community dev | Essere colpiti, ricordarsi di te | Un **universo interattivo** da esplorare, con un progetto raccontato in 3D |

Regola d'oro: **l'esperienza è il "wow", ma il contenuto non resta mai prigioniero dell'esperienza.**

---

## 2. Cosa prendiamo dai riferimenti

| Sito | Cosa funziona | Cosa ci portiamo |
|---|---|---|
| **arcmarumo.com** | Interfaccia da "monitor/CRT", orologio live, micro-testi mono, navigazione da tastiera (← → per i progetti, Invio per aprire) | Navigazione da tastiera tra le "stazioni", HUD con ora di Bari e stato |
| **adrienquechon.com** | Loader con barra 0–100%, tipografia editoriale enorme, sfondo WebGL fluido, scroll morbido (Lenis), easter egg ("CONFIDENTIAL / DO_NOT_OPEN") | Loader "booting universe", titoli grandi, un easter egg per i curiosi |
| **webdesign.kernjosh.com** | Oggetti reali ritagliati sparsi su carta, **"use WASD"** per muovere un omino, tono giocoso e scritto a mano | **Il concetto principale**: un personaggio che cammina tra gli oggetti con WASD/frecce |
| **get-daffed.com** | Pulizia, tipografia bold, logo 3D cromato, linguetta **"CV"** fissa sul bordo | Linguetta "CV" sempre visibile → apre il curriculum da qualsiasi punto |

---

## 3. Il concept: il museo (scelto il 30/11/2026)

Il sito è un **museo contemporaneo** (galleria "white cube": muri chiari, pavimento in cemento, faretti su binario).
Ogni **sala è una sezione**, ogni **opera è un punto importante**: nella Sala Progetti ogni opera è un progetto.
Ogni opera ha la sua **didascalia museale** (titolo, anno, tecnica = tecnologie, descrizione breve, "collezione" = azienda).

| Sala | Contenuto |
|---|---|
| **Atrio** | Nome come titolo della mostra, piantina, biglietteria = **CV** sempre a portata |
| **Sala 1 · La persona** | Ritratto/statua su piedistallo, testo a parete sull'approccio, timeline del percorso |
| **Sala 2 · Progetti** | Opere = progetti. Al centro l'**installazione Kiosk** (scena 3D interattiva). Piattaforma enterprise come scultura di nodi, tooling dati e interfacce come opere a parete |
| **Sala 3 · Archivio** | Esperienze e formazione come reperti nelle **vetrine** |
| **Sala 4 · Collezione privata** | Hobby come opere (vinile, manga, sport, cinema); il **memory** è il gioco del museo |
| **Bookshop / uscita** | Contatti, CV scaricabile, libro dei visitatori |

### Come ci si muove: visita guidata
- Clic su un'opera → la camera ci va davanti da sola; frecce "opera precedente / successiva".
- **Piantina** sempre disponibile per saltare tra le sale (è anche la base della modalità semplice).
- Trascinando ci si guarda intorno; niente WASD obbligatorio.
- Tastiera: ← → tra le opere, Invio per avvicinarsi/aprire, Esc per tornare.

### Stile: galleria contemporanea (A)
Palette grigio carta / bianco caldo / nero inchiostro, luce morbida con ombre vere, tipografia Space Grotesk + corsivo Georgia + mono per le didascalie.
Le opere dei progetti sono **poster/illustrazioni** che rappresentano il progetto (niente screenshot aziendali riservati).
Prima immagine di riferimento: ![Sala 2 · Progetti](docs/v2-sala-progetti.png)

---

## 4. Il pezzo forte: l'installazione Kiosk

Un **plastico in scala** su una pedana al centro della Sala Progetti. Avvicinandosi parte la scena (passi con pulsanti o scroll):

1. Il mezzo arriva e si ferma davanti al **totem**.
2. Sullo schermo compare l'interfaccia (React) → **scansione del QR**.
3. Verifica: i dati viaggiano totem → backend Spring Boot → PostgreSQL.
4. La sbarra si alza → il mezzo **entra nel TMV (termovalorizzatore)** per conferire i rifiuti.
5. Dietro le quinte: la **dashboard web** di gestione vede l'ingresso in tempo reale.

> TMV = **termovalorizzatore**. Da chiarire: tipo di mezzo (compattatore rifiuti?), chi mostra il QR, se c'è la pesa, se si può nominare il cliente.

---

## 5. Direzione visiva

Scelta: **A — galleria contemporanea**, con qualche dettaglio a inchiostro (didascalie, cornici, opere).

---

## 6. Tecnologia

| Cosa | Scelta | Perché |
|---|---|---|
| Base | **Vite + React + TypeScript** | Veloce; mostra le tue competenze React |
| 3D | **Three.js con React Three Fiber + drei** | Standard per siti 3D, ottimo con React |
| Animazioni | **GSAP** (timeline del Kiosk), **Lenis** (scroll morbido) | Gli stessi strumenti dei siti di riferimento |
| Contenuti | File di testo/JSON separati dal codice | Aggiorni il CV senza toccare il 3D |
| Pubblicazione | **GitHub Pages con GitHub Actions** (build automatica a ogni push) | Gratis, già configurato sulla tua repo |
| SEO / recruiter | Pagina `/cv` in HTML statico + versione PDF | Leggibile da Google e dai sistemi di selezione |

Requisiti non negoziabili:
- **Fallback senza WebGL** e rispetto di "riduci movimento" → modalità semplice automatica.
- **Telefono**: controllo a tocco, scena alleggerita, testo sempre leggibile.
- **Performance**: caricamento iniziale leggero (obiettivo < 3 s su 4G), modelli e texture compressi.
- **Accessibilità**: tutto raggiungibile da tastiera, sezioni come HTML vero (non solo dentro il canvas).
- **Bilingue IT / EN** (consigliato, visto che lavori con team internazionali).

---

## 7. Fasi di sviluppo

Ogni fase finisce con **qualcosa da vedere online** in un'anteprima, e la tua approvazione prima di passare alla successiva.

| # | Fase | Cosa ottieni | Dipende da te |
|---|---|---|---|
| 0 | **Decisioni** | Risposte alle domande sotto, materiali raccolti | ✅ sì |
| 1 | **Setup** | Nuovo progetto, build e pubblicazione automatica; il sito attuale salvato come `v1` | — |
| 2 | **Prototipo "grigio"** | Museo con forme semplici: sale, visita guidata tra le opere, piantina, didascalie che si aprono. Serve a capire se *funziona e piace* | feedback |
| 3 | **Stile** | Luci, materiali, opere, didascalie, loader, tipografia, HUD, linguetta CV | — |
| 4 | **Contenuti** | Tutte le sezioni con i testi veri, pagina `/cv`, PDF, SEO, anteprima LinkedIn | testi/dati |
| 5 | **Kiosk 3D** | Prima uno storyboard (5 riquadri), poi la scena animata | dettagli progetto |
| 6 | **Fuori schermo e chicche** | Hobby, memory, easter egg (es. un terminale nascosto) | idee |
| 7 | **Rifinitura e lancio** | Telefono, accessibilità, performance, test, dominio | dominio? |

---

## 8. Domande per te (fase 0)

1. ~~TMV~~ → **termovalorizzatore** ✅. Resta: tipo di mezzo, chi mostra il QR, pesa sì/no, nome del cliente sì/no.
2. ~~Direzione visiva~~ → **A, galleria contemporanea** ✅
3. ~~Concept~~ → **museo con visita guidata** ✅ (il diorama è stato scartato)
4. **Suono**: un sottofondo/suoni leggeri attivabili (come Adrien)? Sì / no.
5. **Lingue**: solo italiano o anche inglese?
6. **Dominio**: vuoi un dominio tuo (es. `pierluigisfregola.dev`)?
7. **Dati mancanti**: titolo e data di inizio in Deloitte, link LinkedIn.
8. **Easter egg**: qualcosa di tuo da nascondere nel mondo (una battuta, una citazione, un oggetto)?
