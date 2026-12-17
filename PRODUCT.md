# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two audiences, equally important:
- Recruiters and HR looking for a full stack developer, who scan the site in a few minutes.
- Tech leads and companies who want to judge how Pierluigi works and what he can build.

## Product Purpose
Personal portfolio of Pierluigi Sfregola, Full Stack Developer (Java / Spring Boot, React / Angular). It presents his profile, projects, CV, passions and contacts. Success means being remembered: the site must stay in the visitor's mind for its originality, while still making contact easy.

## Positioning
The main version (v4) is a clean professional portfolio. It opens on a generic 1980s tube TV (dark plastic cabinet, screen on the left, right panel with silver speaker grilles, two knobs and a power LED; no brand) floating in a dark empty space with a soft shadow, built in real-time three.js. A small mono label "Accendi la TV" sits next to the power knob; turning the knob (or clicking the screen, or simply scrolling) switches the TV on with a CRT power-on effect (a bright line that widens, a flash, fading static) and then the camera glides straight into the screen and stops when it fills the window; the screen becomes the first block of the page and scrolling continues into the site. Then a calm dark editorial page (warm graphite #151412, ivory text #efe9de, one coral accent #ff7a5c; headings weight 500, sentence-case labels, radii sized to the element, no trailing periods on headings, 4px spacing grid; the CV prints light): Profilo, Progetti (three work projects, each with a drawn diagram of how it works), Curriculum (full CV inline, printable), Passioni, Contatti. Without WebGL, or if the 3D stutters, a CSS TV replays the same power-on and zoom. Main page motion: Lenis inertial scroll (mouse only), headings that rise on view, projects pinned while their diagram builds step by step, a "channel change" static flash from the menu and a faint one between sections, the contact title growing at the end. In Chromium desktop browsers everything under the glass (page, meters) is also bent like a curved tube: a full-viewport transparent layer with backdrop-filter pointing at an SVG feDisplacementMap barrel map (generated on a canvas per viewport size; content pulls in toward the edges so straight lines bow outward, about 2% at the corners). The text stays real DOM text; the bend ramps in with the glass at the end of the zoom. Other browsers and touch devices keep the flat glass. The whole page sits behind a marked CRT tube glass: a thicker dark surround drawn as an SVG tube shape whose sides bulge outward (with a soft shadow cast on the glass and a thin light catch on the edge, brighter at the top), strongly rounded tube corners, a soft light band along the top of the glass, a denser RGB aperture mask with dark column gaps, a red/cyan fringe on all page text, edges and corners that sink into shadow with a slightly brighter centre (a bulged-glass look, without distorting the content), dense crawling scanlines, a visible RGB aperture mask, stronger grain, a brighter window reflection, warm phosphor glow on the text, slight colour split on large headings, a more frequent flicker and a visible rolling band. A TV-style channel indicator ("CH 02 Progetti", JetBrains Mono, coral number) sits bottom-left and briefly pops larger when the section changes; on phones it only shows during the pop. The TV screen (and the first page block, drawn by the same 2D canvas function so they match at full zoom) shows name and job as a giant type manifesto that fills the screen edge to edge: PIERLUIGI ✱ / SFREGOLA / FULL ✱ STACK / DEVELOPER on wide screens (staggered left and right; the first name is one word), one block per row alternating sides on phones, with giant drawn asterisks (three round-capped strokes, a vector shape, not a font glyph) as separators that rotate slowly (one clockwise, one counter-clockwise; also on the TV screen while it is visible); Oswald 700 in coral, rendered slightly out of focus (a softly blurred core plus a glow underneath, each word with its own amount of blur; pre-rendered once per block, so the animation only composites). With a mouse, hovering a coral block brings it into focus (sharp version cross-fades in, eases back out on leave); the captions are unaffected. Small JetBrains Mono captions sit in the empty gaps (Front end + back end left of SFREGOLA; Modugno (BA), oggi in Deloitte left of DEVELOPER); no tech stack list. When the TV switches on the words are liquid blobs that merge, then solidify into the blurred letters (canvas blur plus alpha threshold, with a downscale fallback where canvas filters are missing); once settled, one or two blocks at a time keep melting back into blobs and re-forming (every 1.5–3.5 s, each melt about 2–3 s; the liquid layer gets the same soft edge as the text). The power-on melt lasts about 3.4 s so it is still visible as the screen fills the window. Works without WebGL too. Inspired only by the concept of project-cult.digital's liquid type; nothing copied. A right-side progress meter (coral fill with phosphor glow, clickable section ticks, 000–100 readout) appears after the intro. Profilo: two facts with coral line icons (Settori, Base) and a horizontal strip "Il mio percorso" (only places and years: university, Capgemini Engineering, Deloitte) that stays pinned while vertical scrolling slides it sideways and fills its line; each step has a small original ASCII drawing that resolves from noise when it lights up. Every section after the intro is named by one giant vertical word in coral (Oswald 700, uppercase; the contact title is Oswald 600), alternating left and right (Profilo left, Progetti right, Curriculum left, Passioni right, Contatti left), sized to fill the viewport height and sticky while its section scrolls; it arrives "liquid" (blur plus alpha threshold, so letters melt and then solidify) and so does the contact title. On phones the word sits horizontally above the section, alternating alignment. Passioni: a shelf of drawn objects, never real images (copyright): anime as VHS tapes with title labels (Cowboy Bebop, Jujutsu Kaisen, Bleach), artists as CDs with generated ASCII covers whose disc slides out on hover (Drake, A$AP Rocky), gym as ASCII dumbbells and kettlebell. Only titles and names, no logos, characters or covers. Reduced motion turns all of it off. The TV faces the camera straight on and stays still (no sway or bob); the top bar is hidden on the opening and only arrives once the screen fills the window and stays black when on: no coloured light spills onto the cabinet. Sounds are generated live with the Web Audio API, no audio files: the knob's click, the tube's power-on (low thunk, mains hum, a faint high whine, static fading out) and a short static hiss on menu channel changes. They only start after a user gesture, and a text toggle "Audio on/off" in the top bar mutes them (the choice is remembered in the browser). The top bar is text only, no boxes or outlines, in JetBrains Mono with phosphor glow, and sits above the glass so it stays sharp (not bent): left the time and date in Modugno (Europe/Rome) and the current Modugno weather from Open-Meteo (free, no key, fetched from the visitor's browser, cached 20 min, hidden if it fails); centre a P✱S logo in coral Oswald whose drawn asterisk rotates slowly (back to top); right the sections as text plus the audio toggle. No dark band: after the intro whatever scrolls under it is only blurred (backdrop blur that fades out downward), with no colour added. On phones: time and temperature, logo, Audio and a text Menu. No games.

## Operating Context
- Live at https://pigisfre.github.io/Pierluigi/v4/, deployed with GitHub Pages (.github/workflows/deploy.yml, scripts/build-site.sh).
- v4 is the version to work on. v1 (repo root), v2 "Museo" (app/, paused) and v3 (v3/) stay untouched.
- Stack (v4/): Vite, React, TypeScript, three.js with @react-three/fiber and drei. The TV is modelled in code (no mesh files); its screen is a canvas drawn to match the HTML intro block exactly at full zoom.
- Visitors use desktop and phones; the mobile layout must keep working.

## Capabilities and Constraints
- Never name clients of work projects; only employers (Deloitte, Capgemini Engineering) and generic sectors.
- No numbers or results, no English level, no degree grade, no photo. Original photos must never be published.
- The site must stay original: inspired only by the concept of odama.io, never copying code, copy, assets, sounds or logos from it or other arcade portfolios.
- No links to v1 from v4. The CV is shown inside v4 (printable dialog).
- All copy is in Italian.

## Brand Commitments
- Name: Pierluigi Sfregola, "PS" mark; title "Full Stack Developer".
- Plain professional Italian: Profilo, Progetti, Curriculum, Passioni, Contatti. No game vocabulary (removed by request).
- No character or mascot.

## Evidence on Hand
- CV data and projects in v4/src/content.ts (employers, roles, skills, education).
- Three work projects described generically (Kiosk, Enterprise, Strumenti); no screenshots, no metrics, no testimonials. Do not invent any.

## Product Principles
- Memorable opening, sober page: the TV power-on and zoom is the one authored moment; the rest reads like a well-made portfolio.
- Clear at a glance: the visitor always knows where they are and what to do next.
- Privacy and discretion over detail: generic sectors, no clients, no figures.
- Original, never borrowed.

## Accessibility & Inclusion
- Quick 2D mode for devices without WebGL or for anyone who prefers it.
