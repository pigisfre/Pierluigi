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
The main version (v4) is a clean professional portfolio. It opens on a photorealistic render of a generic laptop (no brand) on an oak desk: a Blender frame sequence (landscape and portrait) scrubbed by scroll moves the camera to the screen, then the screen scales up until it fills the window and becomes the first block of the page. Then a calm editorial page: Profilo, Progetti (three work projects, each with a drawn diagram of how it works), Curriculum (full CV inline, printable), Passioni, Contatti. If the frames fail to load, a CSS laptop replays the same zoom. No games, no sounds.

## Operating Context
- Live at https://pigisfre.github.io/Pierluigi/v4/, deployed with GitHub Pages (.github/workflows/deploy.yml, scripts/build-site.sh).
- v4 is the version to work on. v1 (repo root), v2 "Museo" (app/, paused) and v3 (v3/) stay untouched.
- Stack (v4/): Vite, React, TypeScript; no WebGL. Frames are WebP in v4/public/frames/<land|port>/ with corners.json (screen corners per frame); the live intro canvas is mapped onto the rendered screen with a CSS matrix3d homography and matches the HTML intro block exactly at full zoom. Assets: Poly Haven CC0 (HDRI, oak texture, plant); the laptop and props are modelled by script.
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
- Memorable opening, sober page: the laptop zoom is the one authored moment; the rest reads like a well-made portfolio.
- Clear at a glance: the visitor always knows where they are and what to do next.
- Privacy and discretion over detail: generic sectors, no clients, no figures.
- Original, never borrowed.

## Accessibility & Inclusion
- Quick 2D mode for devices without WebGL or for anyone who prefers it.
