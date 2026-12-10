# PS / CV — Il Museo · Piano v2

> Documento di lavoro, aggiornato a ogni decisione.
> Stato: **fase 2 — test di realismo pubblicato** (Sala 02 su /v2/#progetti), in attesa di approvazione · ultima modifica: 30/11/2026

---

## 1. Obiettivo

Un portfolio che funzioni per **due pubblici**:

| Pubblico | Cosa vuole | Cosa gli diamo |
|---|---|---|
| Recruiter / aziende | Capire in 30 secondi chi sei e cosa sai fare | Didascalie brevi, **CV sempre a un clic**, pagina CV leggibile, stampabile e indicizzata |
| Clienti / curiosi / community | Essere colpiti e ricordarsi di te | Un **museo 3D realistico** da visitare, con il Kiosk come installazione interattiva |

Regola d'oro: **l'esperienza è il "wow", ma il contenuto non resta mai prigioniero del 3D.**

> 🔒 **Regola di riservatezza: non nominare MAI i clienti** dei progetti fatti a lavoro (né nei testi, né nelle didascalie, né nelle opere, né nei file). Si nominano solo i datori di lavoro (Deloitte, Capgemini Engineering) e il settore in modo generico.

---

## 2. Il concept: il museo

Una **galleria d'arte contemporanea** (white cube: muri chiari, cemento, faretti su binario).
Ogni **sala è una sezione**, ogni **opera è un punto importante**, ogni opera ha la sua **didascalia museale**:

> **Kiosk**, 2025
> *Java, Spring Boot, React, TypeScript, PostgreSQL su totem touch*
> Sviluppo full stack del totem e della dashboard di gestione.
> Collezione Deloitte

### Le sale

| Sala | Contenuto | Opere / elementi |
|---|---|---|
| **Atrio** | Ingresso della mostra | Titolo a parete (nome + ruolo), piantina, biglietteria = **CV** |
| **Sala 1 · La persona** | Chi sei, come lavori | Ritratto / statua su piedistallo, testo a parete sull'approccio, timeline del percorso |
| **Sala 2 · Progetti** | I progetti | **Installazione Kiosk** al centro; *Piattaforma enterprise* (scultura di nodi); *Tooling dati*; *Interfacce* (Capgemini) |
| **Sala 3 · Archivio** | Esperienze e formazione | Vetrine con reperti: Deloitte, Capgemini (×2), Laurea Uniba, competenze, lingue |
| **Sala 4 · Collezione privata** | Hobby | Vinile/musica, manga/anime, sport, cinema; **memory** come gioco del museo |
| **Bookshop / uscita** | Contatti | Email, LinkedIn, GitHub, CV scaricabile, libro dei visitatori |

### Come ci si muove: visita guidata
- Clic su un'opera → la camera ci va davanti da sola; frecce **precedente / successiva**.
- **Piantina** sempre disponibile per saltare tra le sale.
- Trascinando ci si guarda intorno; nessun WASD obbligatorio.
- Tastiera: ← → tra le opere, Invio per avvicinarsi/aprire, Esc per tornare.
- Linguetta **CV** fissa sul bordo dello schermo, da ogni punto del museo.

### Riferimenti
- **arcmarumo.com** → navigazione da tastiera, HUD con ora e stato.
- **adrienquechon.com** → loader 0–100%, tipografia editoriale, easter egg.
- **webdesign.kernjosh.com** → oggetti personali come racconto, tono giocoso.
- **get-daffed.com** → pulizia, linguetta "CV" sempre visibile.

---

## 3. Il pezzo forte: l'installazione Kiosk

Plastico in scala su una pedana al centro della Sala Progetti. Avvicinandosi parte la scena, a passi (pulsanti o scroll):

1. Il **camion per il trasporto dei rifiuti** arriva all'ingresso del **termovalorizzatore (TMV)** e si ferma al **totem**.
2. L'**autista mostra il QR** al lettore del totem → sullo schermo compare l'interfaccia (React).
3. Verifica: i dati viaggiano totem → backend Spring Boot → PostgreSQL.
4. Il camion passa sulla **pesa**: il peso viene registrato.
5. La **sbarra si alza** → il camion entra nell'impianto per il conferimento.
6. Dietro le quinte: la **dashboard web** registra l'ingresso in tempo reale.

Ogni passo ha una didascalia: *cosa succede* + *cosa ho costruito io*.

---

## 4. Resa visiva: realistica

Bozzetto di riferimento (solo composizione, **non** la resa finale): ![Sala 2 · Progetti](docs/v2-sala-progetti.png)

Obiettivo: **qualità da render architettonico**, fluido anche su telefono.

| Elemento | Tecnica |
|---|---|
| Sale (muri, pavimenti, soffitti, luce) | Modellate e illuminate in **Blender (Cycles)**, luce **"cotta" nelle texture** (lightmap): ombre morbide e luce indiretta realistiche, costo zero a runtime |
| Oggetti interattivi (camion, totem, sbarra, vetrine) | Modelli dettagliati con **materiali PBR** (metallo, vetro, plastica, vernice) e luce real-time |
| Ambiente | **HDRI** per riflessi credibili |
| Post-processing | Occlusione ambientale, leggero bloom sugli schermi, tone mapping cinematografico |
| Opere d'arte | Poster/illustrazioni che rappresentano i progetti (niente screenshot riservati) |
| Asset | Texture/HDRI da **Poly Haven** (CC0); modelli da librerie con licenza libera o modellati apposta |
| Peso | Modelli compressi (Draco/Meshopt), texture KTX2, **una sala alla volta** |

Palette: bianco caldo, cemento, nero. Tipografia: vedi § 4.1.

### 4.1 Tipografia — regole

Ispirata alla grafica dei musei contemporanei (scuola svizzera: un solo grottesco, gerarchia data da peso e larghezza).

| Regola | Dettaglio |
|---|---|
| **Due famiglie, non di più** | **Archivo** (grottesco con asse di larghezza) per tutto; **Newsreader** solo in **corsivo** e solo per i **titoli delle opere** (convenzione reale delle didascalie museali) |
| **Larghezza come gerarchia** | Archivo **largo** (wdth 125, peso 800) per titoli a parete, nome della mostra, marchio; larghezza normale per testi e interfaccia |
| **Scala modulare 1.333** (base 16 px) | 12 · 16 · 21 · 28 · 38 · 50 · 90 px. Nessuna dimensione fuori scala |
| **Pesi limitati** | 400 testo, 500 etichette, 700 titoli di sezione, 800 titoli a parete |
| **Maiuscolo** | Solo etichette brevi (≤ 4 parole), sempre con tracking +0.08em; mai frasi intere |
| **Tracking** | −0.02em solo sopra i 38 px; 0 sul testo corrente |
| **Numeri** | Cifre tabellari per date, orari, numeri di sala e di catalogo |
| **Misura** | Testo corrente 60–70 caratteri per riga, interlinea 1.5; titoli interlinea ~1.0 |
| **Niente monospace decorativo** | Il "look terminale" è vietato salvo dove si mostra davvero del codice |
| **Coerenza nel 3D** | Testi a parete e didascalie nelle sale usano lo stesso sistema |

Didascalia tipo:

> **Pierluigi Sfregola** (Archivo 700)
> *Kiosk* (Newsreader corsivo), 2025 (cifre tabellari)
> Java, Spring Boot, React, PostgreSQL su totem touch (Archivo 400)
> COLLEZIONE DELOITTE (etichetta, maiuscolo +0.08em)

---

## 5. Tecnologia

| Cosa | Scelta |
|---|---|
| Base | **Vite + React + TypeScript** |
| 3D | **Three.js + React Three Fiber + drei**, post-processing con `@react-three/postprocessing` |
| Modellazione e bake | **Blender** da script (Python), esportazione **glTF/GLB** |
| Animazioni | **GSAP** (camera della visita guidata, scena Kiosk) |
| Contenuti | File JSON/Markdown separati (testi, didascalie, CV) |
| Pubblicazione | **GitHub Pages** con **GitHub Actions** a ogni push |
| SEO / recruiter | Pagina `/cv` in HTML statico + PDF; meta Open Graph |

Requisiti non negoziabili:
- **Modalità semplice** automatica senza WebGL o con "riduci movimento"; la piantina diventa il menu del sito classico.
- **Telefono**: visita guidata a tocchi, qualità grafica adattiva.
- **Performance**: prima sala visibile in < 3 s su 4G; resto caricato in background.
- **Accessibilità**: tutto raggiungibile da tastiera, contenuti come HTML vero (non solo nel canvas).

---

## 6. Fasi

Ogni fase finisce con **qualcosa da vedere online** (anteprima) e la tua approvazione.

| # | Fase | Output | Serve da te |
|---|---|---|---|
| **0** | **Decisioni e materiali** | Sezione 7 compilata, contenuti raccolti | ✅ risposte |
| 1 ✅ | **Setup** | Progetto React + R3F, build e deploy automatici, sito attuale archiviato come `v1` | — |
| 2 ✅ | **Test di realismo** | Una sala (Progetti) in Blender con luce cotta, vista nel browser. Valida pipeline e resa | approvazione resa |
| 3 | **Prototipo navigabile** | Tutte le sale in versione grezza, visita guidata, piantina, didascalie, linguetta CV | feedback |
| 4 | **Sale definitive** | Modellazione, materiali e bake di tutte le sale, opere d'arte | feedback opere |
| 5 | **Installazione Kiosk** | Storyboard (6 riquadri) → camion, totem, sbarra, impianto → animazione | dettagli progetto |
| 6 | **Contenuti** | Testi e didascalie definitivi, pagina `/cv`, PDF, SEO, IT/EN | testi |
| 7 | **Chicche** | Memory, libro dei visitatori, easter egg, suoni (se sì) | idee |
| 8 | **Rifinitura e lancio** | Telefono, accessibilità, performance, test, dominio | dominio |

---

## 7. Fase 0 — Decisioni e materiali

### Già decise ✅
- Concept: **museo**, galleria contemporanea, **visita guidata**.
- Sale: Atrio, La persona, Progetti, Archivio, Collezione privata, Bookshop.
- Resa: **realistica** (sale con luce cotta + oggetti PBR).
- TMV = **termovalorizzatore**.

### Decise il 30/11/2026 ✅
| # | Domanda | Decisione |
|---|---|---|
| D1 | Lingue | **IT + EN** con selettore |
| D2 | Suono | **Sì, spento di default**, pulsante audio |
| D3 | Dominio | **GitHub Pages ora**, dominio proprio al lancio |
| D4 | Ritratto in Sala 1 | **Busto/statua stilizzata** |
| D5 | Libro dei visitatori | Rimandato alla fase 7 |

### Materiali da raccogliere
_Esclusi per scelta: numeri/risultati, livello di inglese, voto di laurea, foto._
| # | Cosa | Stato |
|---|---|---|
| M1 | Deloitte: titolo esatto e data di inizio | ⏳ |
| M2 | Link LinkedIn | ⏳ |
| M3 | Kiosk: camion per trasporto rifiuti · il QR lo mostra l'autista · c'è la pesa · cliente **mai** nominato | ✅ |
| M4 | Kiosk: cosa mostra lo schermo del totem (passi dell'interfaccia) e cosa mostra la dashboard | ⏳ |
| M5 | Piattaforma enterprise: cosa si può dire (settore generico, senza clienti) | ⏳ |

---

## 8. Fase 2 — test di realismo (30/11/2026)

| Render Blender (riferimento) | Nel browser, stessa inquadratura |
|---|---|
| ![Blender](docs/v2-fase2-blender.png) | ![Browser](docs/v2-fase2-browser.png) |

Vista della visita: ![Sala 02](docs/v2-fase2-sala.png)

**Pipeline** (cartella `blender/`, Blender 4.2 LTS) — tutto con `BLENDER=blender42 ./bake.sh` (~30 min su CPU):
1. `prepare_textures.py` → texture CC0 Poly Haven (garage_floor, white_plaster_02, asphalt_floor) portate a toni neutri da galleria.
2. `artworks.html` → opere, didascalie, testo di sala, schermo del totem (sistema tipografico del museo).
3. `build_sala_progetti.py` → geometria con bevel, 6 faretti + luce d'ambiente, **due lightmap** (stanza / oggetti, 2048 px, 96 campioni), panorama HDR a 360° per i riflessi, export GLB.
4. `denoise_lightmap.py` → OpenImageDenoise. `finalize_lightmap.py` → stesso bilanciamento del bianco per le due lightmap, WebP.

**Nel browser:** materiali PBR (MeshStandard/Physical) con texture reali, luce diffusa dalla lightmap, solo riflessi dall'HDR della sala, AgX + leggero contrasto, MSAA e bloom sullo schermo del totem.
Esposizione tarata **sui numeri** confrontando la luminosità con il render di Blender (parametri di sviluppo: `?cam=blender&exp=&spec=&tm=`).

**Peso della sala:** ~2 MB (modello 0,7 MB, lightmap 140 KB, HDR 1 MB, texture ~1 MB).

**Da migliorare più avanti:**
- camion, totem e sbarra sono volumi semplici → modelli dettagliati e animati in fase 5;
- riflessi planari veri sul pavimento (oggi il riflesso viene dall'HDR, non dagli oggetti vicini);
- sui telefoni: verificare prestazioni reali (riflessi e post-processing sono già disattivati sui dispositivi touch).

---

## 9. V3 — "un oggetto per sezione" (dal 07/12/2026)

Nuova direzione proposta da Pierluigi, ispirata a un video TikTok di un sito per una bibita
(lattine in fila → una lattina protagonista su sfondo "tramonto" → testi brevi che cambiano
con lo scroll → scritta gigante dietro l'oggetto). Le versioni v1 e v2 restano intatte.

- **Codice:** `v3/` (Vite + React + three.js / R3F). Anteprima su `/Pierluigi/v3/`.
- **Struttura:** le stesse sezioni del sito attuale, ognuna è **un oggetto**:
  01 La persona → avatar stile videogioco (con badge al collo, senza loghi) ·
  02 Progetti → **laptop** ✅ · 03 Contatti → biglietto da visita ·
  04 Fuori schermo → vinile, manga, manubrio, ciak · 05 Curriculum → foglio del CV ·
  06 Memory → carte. In apertura tutti gli oggetti in fila, già cliccabili.
- **Stile:** "videogioco" (forme morbide, colori pieni, luce di contorno); atmosfera come nel
  video: scuro → tramonto arancione quando un oggetto è protagonista.
- **Avatar:** Higgsfield da questa sessione non genera con il piano gratuito (ogni modello
  richiede un piano a pagamento; nessun credito speso). Pierluigi lo genera gratis con
  Gemini/ChatGPT con il prompt concordato; lo scontorno lo facciamo noi.
  Decisione: l'avatar stilizzato è ammesso (eccezione alla regola "niente foto");
  le foto originali non si pubblicano.
- **Gli altri oggetti** si fanno in 3D in codice (gratis), così ruotano davvero con lo scroll.
- **Regole invariate:** mai i clienti; niente numeri/risultati, livello di inglese, voto.

**Stato:**
- ✅ Struttura, scroll a capitoli, sfondo che si scalda, scritta gigante.
- ✅ **Regia del video** (rifatta dopo il feedback "non hai creato l'effetto del video"),
  tutta in `v3/src/scene/poses.ts`:
  1. apertura a **giostra**: gli oggetti girano su un anello, quello davanti sta su una
     **pedana luminosa** (colore per sezione) con anello-lampada sopra, **pavimento lucido**
     che riflette, luce fredda da studio; gira da sola, frecce e nome sotto la pedana;
  2. scorrendo, l'oggetto davanti **si alza dalla pedana**, gli altri volano via, lo sfondo
     diventa tramonto;
  3. da protagonista è **enorme, inclinato in diagonale, tagliato dai bordi**, ruota a ogni
     passo; testi compatti a sinistra;
  4. ultimo passo di ogni capitolo = **manifesto**: oggetto dritto al centro, scritta gigante
     dietro (FULL STACK, OLTRE IL CODICE, …) e fumo;
  5. esce di lato, il prossimo arriva dal fondo; **finale** con tutti in fila diagonale sul
     pavimento lucido ("Una persona, più prospettive.").
  Limite onesto: il video è un filmato pre-renderizzato fotorealistico; qui è 3D in tempo
  reale, stessa coreografia ma resa meno "cinematografica".
- ✅ Laptop 3D: arriva girando, si mostra chiuso con il monogramma PS, si apre;
  lo schermo cambia con lo scroll (avvio → Kiosk → piattaforma enterprise → codice).
  Clic: nella fila porta alla sezione, da protagonista apre il pannello dei progetti.
- ✅ **Personaggio 3D modellato in Blender** (`v3/tools/character.py`, Blender 4.5 in modalità
  script): figura originale stilizzata, corpo con modificatore Skin + suddivisione, ricci a
  metaball con piccole spirali, barba corta come guscio sulla pelle, occhi chiari, felpa nera,
  cargo, sneakers e cordino arancioni, badge senza scritte. Esportata in
  `v3/public/models/character.glb` con compressione Draco (decoder in `v3/public/draco/`,
  nessun CDN). Nel sito respira e gira la testa verso il mouse (`Character.tsx`).
  Rigenerare: `blender -b -P tools/character.py -- public/models/character.glb [anteprima.png]`.
- ✅ **Studio più realistico:** sfondo e fumo in shader dentro la scena, scritta del manifesto in 3D
  nella nebbia, pedana a gradini con LED, lampada ad anello con fascio volumetrico, pavimento
  in cemento lucido (texture CC0 Poly Haven in `v3/public/tex/`), ombre di contatto, post-processing
  (bloom, vignettatura, grana, tone mapping neutro).
- ⏳ Contatti, Fuori schermo, Curriculum, Memory: segnaposto traslucidi con la forma finale.
- ⏳ Pannelli delle altre sezioni: per ora rimandano alla versione classica.
- ⏳ Inglese (deciso IT+EN in fase 0) da aggiungere.

## 10. V4 — la sala giochi (cartella `v4/`, online su /v4/)

Nuova direzione: un cabinato arcade anni '80 di design originale è il protagonista; il suo
schermo è il sito. Ispirazione di concetto (un unico oggetto 3D il cui schermo contiene il
sito, regia a scroll, suoni), ricostruita "clean room" col metodo Replica: note in
`v4/replica/recon.md`, token in `v4/replica/design/tokens.json` (contrasto verificato).
Nessun codice, testo, immagine o suono del riferimento.

- **Sala**: buio, neon, pavimento lucido, due cabinati in penombra ("STACK RUN", "BUG HUNT").
- **Cabinato**: costruito in codice dal profilo laterale (`scene/Cabinet.tsx`), grafiche
  disegnate su canvas (`scene/art.ts`), joystick e pulsanti A / B / START cliccabili.
- **Schermo CRT** (`scene/crt.ts`): curvatura, scanline, maschera RGB, disturbo al cambio
  sezione, accensione e spegnimento a riga.
- **Il gioco "Full Stack"** (`game/screens.ts`, 320×240, font Silkscreen sulla sua griglia di 8px):
  schermata iniziale (solo "FULL STACK GAME"), Crea il giocatore (profilo come finta
  creazione del personaggio, poi la sua storia), Le missioni (tre progetti, ognuno con un
  giochino in `game/minigames.ts`: totem del Kiosk, rilascio dei microservizi, impila lo
  stack), Record (il CV come tabella dei record; A apre il CV completo, stampabile), Gioco
  bonus · Le mie passioni (Memory con gli hobby), Contatti, poi lo spegnimento.
- **Originalità**: controllati i portfolio "arcade" esistenti; evitati i cliché del genere
  (font Press Start 2P, PRESS START, INSERT COIN, PLAYER SELECT, SAVE FILE, CONTINUE?).
  Nessun link alla v1.
- **Comandi**: scroll, frecce, Invio/A, Esc/B, clic su joystick/pulsanti/schermo, pad nella
  didascalia. Didascalia accessibile accanto (desktop) o sotto (mobile) allo schermo.
- **Suoni** sintetizzati in WebAudio, spenti di default. **Modalità rapida**: solo lo schermo
  2D senza 3D (automatica se WebGL manca; three.js non viene scaricato).
- Niente personaggio. Contatti: email e GitHub (LinkedIn ancora da inserire). Lingue nel CV senza livello.
