# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two audiences, equally important:
- Recruiters and HR looking for a full stack developer, who scan the site in a few minutes.
- Tech leads and companies who want to judge how Pierluigi works and what he can build.

## Product Purpose
Personal portfolio of Pierluigi Sfregola, Full Stack Developer (Java / Spring Boot, React / Angular). It presents his profile, projects, CV (Record), passions and contacts. Success means being remembered: the site must stay in the visitor's mind for its originality, while still making contact easy.

## Positioning
The main version (v4, "sala giochi") is a dark 80s-arcade experience built around an original procedural 3D arcade cabinet: the CRT screen is the site, and every section is a "game" (start screen "FULL STACK GAME", player setup, three missions with a mini-game each, Record table, bonus memory game of his passions, two-player Contatti). Sounds are synthesized and off by default; a quick 2D mode skips the 3D download.

## Operating Context
- Live at https://pigisfre.github.io/Pierluigi/v4/, deployed with GitHub Pages (.github/workflows/deploy.yml, scripts/build-site.sh).
- v4 is the version to work on. v1 (repo root), v2 "Museo" (app/, paused) and v3 (v3/) stay untouched.
- Stack (v4/): Vite, React, TypeScript, three.js with @react-three/fiber, drei and postprocessing. The game screen is a 320×240 canvas drawn into a CRT shader.
- Visitors use desktop and phones; the mobile layout must keep working.

## Capabilities and Constraints
- Never name clients of work projects; only employers (Deloitte, Capgemini Engineering) and generic sectors.
- No numbers or results, no English level, no degree grade, no photo. Original photos must never be published.
- The site must stay original: inspired only by the concept of odama.io, never copying code, copy, assets, sounds or logos from it or other arcade portfolios.
- No links to v1 from v4. The CV is shown inside v4 (printable dialog).
- All copy is in Italian.

## Brand Commitments
- Name: Pierluigi Sfregola, "PS" mark; title "Full Stack Developer".
- Game vocabulary: "Full Stack Game", "Crea il giocatore", "Le missioni", "Record", "Gioco bonus · Le mie passioni", "Contatti".
- No character or mascot.

## Evidence on Hand
- CV data and projects in v4/src/content.ts (employers, roles, skills, education).
- Three work projects described generically (Kiosk, Enterprise, Strumenti); no screenshots, no metrics, no testimonials. Do not invent any.

## Product Principles
- Memorable first: every section is a game, not a page with a game skin.
- Clear at a glance: the visitor always knows where they are and what to do next.
- Privacy and discretion over detail: generic sectors, no clients, no figures.
- Original, never borrowed.

## Accessibility & Inclusion
- Keyboard controls (arrows, Enter/A, Esc/B) alongside clicks and taps.
- Quick 2D mode for devices without WebGL or for anyone who prefers it.
- Sound off by default.
