import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { CHAPTERS, type Chapter } from './content';
import { Scene } from './scene/Scene';
import { goTo, initScroll } from './scroll';
import { ProjectsDialog } from './ProjectsDialog';

function ChapterSection({ c }: { c: Chapter }) {
  return (
    <section
      id={c.id}
      className="chapter"
      data-chapter={c.id}
      data-steps={c.steps.length}
      data-step="0"
      style={{ height: `${c.steps.length * 100 + 60}vh` }}
      aria-labelledby={`${c.id}-t0`}
    >
      <div className="pin">
        <div className="steps">
          {c.steps.map((s, i) => (
            <article key={i} className="step" data-i={i}>
              <span className="label">{s.kicker}</span>
              <h2 id={`${c.id}-t${i}`}>
                {s.title[0]}
                <br />
                <em>{s.title[1]}</em>
              </h2>
              <p>{s.body}</p>
              {s.tags && (
                <ul className="tags">
                  {s.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
        <div className="chapter-foot">
          {c.id === 'progetti' ? (
            <button type="button" className="cta" onClick={() => window.dispatchEvent(new Event('open-projects'))}>
              Apri i progetti <span aria-hidden="true">↗</span>
            </button>
          ) : (
            <a className="cta" href={`../#${c.legacy}`}>
              Apri la sezione <span aria-hidden="true">↗</span>
            </a>
          )}
          {c.pending && <span className="pending">{c.pending}</span>}
          {c.steps.length > 1 && (
            <ol className="dots" aria-hidden="true">
              {c.steps.map((_, i) => (
                <li key={i} data-i={i} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [projectsOpen, setProjectsOpen] = useState(false);

  useEffect(() => initScroll(), []);
  useEffect(() => {
    const open = () => setProjectsOpen(true);
    window.addEventListener('open-projects', open);
    return () => window.removeEventListener('open-projects', open);
  }, []);

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <div className="backdrop-warm" />
        {CHAPTERS.filter((c) => c.manifesto).map((c) => (
          <p key={c.id} className="manifesto" data-manifesto={c.id}>
            {c.manifesto}
          </p>
        ))}
      </div>

      <div className="stage">
        <Canvas dpr={[1, 2]} camera={{ fov: 35, position: [0, 0.35, 8] }} gl={{ antialias: true, alpha: true }} style={{ touchAction: 'pan-y' }}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      <div className="lineup" aria-label="Oggetti">
        {CHAPTERS.map((c, i) => (
          <button key={c.id} type="button" className="lineup-label" data-lineup={i} onClick={() => goTo(c.id)}>
            {c.n} {c.label}
          </button>
        ))}
      </div>

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Pierluigi Sfregola, torna all'inizio">
          <span className="brand-mark">PS</span>
          <span className="brand-name">Pierluigi Sfregola</span>
        </a>
        <nav aria-label="Sezioni">
          <ol>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    goTo(c.id);
                  }}
                >
                  <small>{c.n}</small> {c.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <a className="classic" href="../">
          Versione classica
        </a>
      </header>

      <main>
        <section className="intro" id="top" aria-labelledby="hero-title">
          <span className="label">Pierluigi Sfregola · Full Stack Developer</span>
          <h1 id="hero-title">
            Oltre
            <br />
            <em>il codice.</em>
          </h1>
          <p>Ogni oggetto racconta una parte di me. Scorri per esplorarli, oppure scegline uno.</p>
          <span className="scroll-cue" aria-hidden="true">
            Scorri
          </span>
        </section>

        {CHAPTERS.map((c) => (
          <ChapterSection key={c.id} c={c} />
        ))}

        <footer className="foot">
          <span>Pierluigi Sfregola © 2026</span>
          <a href="mailto:pigisfre@gmail.com">pigisfre@gmail.com</a>
        </footer>
      </main>

      <ProjectsDialog open={projectsOpen} onClose={() => setProjectsOpen(false)} />
    </>
  );
}
