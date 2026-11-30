# PS / CV — Personal Universe v2 · Piano

> Documento di lavoro: lo aggiorniamo man mano che decidiamo.
> Stato: **bozza da approvare** · ultima modifica: 30/11/2026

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

## 3. Il concept: "il diorama di carta"

Un **piccolo mondo 3D** visto dall'alto in leggera prospettiva (isometrica), costruito come un **diorama di carta**:
gli oggetti e il personaggio sono **illustrazioni a inchiostro ritagliate** (come le sagome di carta) messe in piedi in uno spazio 3D vero, con luci, ombre e profondità.

Perché così:
- è **coerente** con lo stile inchiostro/carta che già hai (e con gli asset disegnati);
- è **realizzabile bene**: un personaggio 3D realistico richiede un modellatore/animatore, una sagoma illustrata animata invece no;
- è **originale**: unisce il gioco di Josh Kern (WASD) con un vero spazio 3D.

### Come si gioca
1. **Loader** — barra 0–100%, "BOOTING PERSONAL UNIVERSE…".
2. **Il mondo** — il tuo personaggio al centro di una piccola isola/scrivania. Intorno, **5 stazioni**:

| Stazione | Oggetto nel mondo | Contenuto |
|---|---|---|
| 01 La persona | Scrivania con laptop | Profilo, approccio, percorso |
| 02 Progetti | **Il totem Kiosk** | Scena 3D del Kiosk + piattaforma enterprise |
| 03 Contatti | Cassetta della posta | Email, LinkedIn, GitHub |
| 04 Fuori schermo | Angolo con vinile, manubri, manga | Hobby + memory |
| 05 Archivio | Schedario | Curriculum completo |

3. **Muoversi** — WASD / frecce (desktop), tocco per "vai lì" (telefono), oppure clic su una stazione. Avvicinandosi compare l'etichetta, **Invio** apre la sezione.
4. **Sempre disponibili**: menu, linguetta **CV**, tasto "modalità semplice" (niente 3D, pagina classica).

---

## 4. Il pezzo forte: il Kiosk in 3D

Una **mini-animazione 3D interattiva** che racconta il progetto, in 4–5 passi (con scroll o pulsanti avanti/indietro):

1. Un mezzo arriva e si ferma davanti al **totem**.
2. Sullo schermo del totem compare l'interfaccia (React) → **scansione del QR**.
3. Il sistema verifica (animazione dei dati che viaggiano: totem → backend Spring Boot → PostgreSQL).
4. La sbarra si alza → il mezzo **entra nel TMV**.
5. Dietro le quinte: la **dashboard web** di gestione che vede l'ingresso in tempo reale.

Ogni passo ha una didascalia breve: *cosa succede* + *cosa ho costruito io*.
Così un recruiter capisce il progetto senza leggere un muro di testo, e un cliente vede che sai raccontare un sistema.

> ⚠️ Da chiarire con te: cosa significa **TMV**, che tipo di mezzo (camion? auto?), se si può nominare il cliente o va anonimizzato.

---

## 5. Direzione visiva — da scegliere

**A. Inchiostro su carta (consigliata)** — grigio carta #c8c8c3, nero inchiostro, bianco sporco; contorni disegnati a mano anche sul 3D (shader "toon + outline"); tipografia Space Grotesk + corsivo Georgia. Continuità con l'identità attuale.

**B. Monitor notturno** — fondo quasi nero, interfaccia mono da terminale/CRT (stile Arc), il mondo 3D come "simulazione" sullo schermo. Più tech, meno personale.

**C. Ibrido** — mondo inchiostro/carta, ma le sezioni si aprono come finestre di un "sistema operativo" scuro (HUD, terminale, cartelle). Il contrasto carta/schermo racconta "oltre il codice".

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
| 2 | **Prototipo "grigio"** | Mondo con forme semplici: camera, personaggio che si muove, 5 stazioni, pannelli che si aprono. Serve a capire se *è divertente* | feedback |
| 3 | **Stile** | Shader inchiostro, sagome di carta, loader, tipografia, HUD, linguetta CV | scelta A/B/C |
| 4 | **Contenuti** | Tutte le sezioni con i testi veri, pagina `/cv`, PDF, SEO, anteprima LinkedIn | testi/dati |
| 5 | **Kiosk 3D** | Prima uno storyboard (5 riquadri), poi la scena animata | dettagli progetto |
| 6 | **Fuori schermo e chicche** | Hobby, memory, easter egg (es. un terminale nascosto) | idee |
| 7 | **Rifinitura e lancio** | Telefono, accessibilità, performance, test, dominio | dominio? |

---

## 8. Domande per te (fase 0)

1. **TMV**: cosa significa? Che mezzo entra (camion, auto, persona)? Possiamo dire il nome del cliente?
2. **Direzione visiva**: A, B o C?
3. **Personaggio**: va bene la sagoma illustrata (diorama di carta)? Oppure vuoi un vero modello 3D (in quel caso serve un modello fatto da un 3D artist o generato con strumenti dedicati)?
4. **Suono**: un sottofondo/suoni leggeri attivabili (come Adrien)? Sì / no.
5. **Lingue**: solo italiano o anche inglese?
6. **Dominio**: vuoi un dominio tuo (es. `pierluigisfregola.dev`)?
7. **Dati mancanti**: titolo e data di inizio in Deloitte, link LinkedIn.
8. **Easter egg**: qualcosa di tuo da nascondere nel mondo (una battuta, una citazione, un oggetto)?
