import { Suspense, useEffect, useState, type CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { CHAPTERS, type Chapter } from './content';
import { Scene } from './scene/Scene';
import { goTo, initScroll } from './scroll';
import { carStep, carTo } from './scene/poses';
import { ProjectsDialog } from './ProjectsDialog';

function ChapterSection({ c }: { c: Chapter }) {
  return (
    <section
      id={c.id}
      className="chapter"
      data-chapter={c.id}
      data-steps={c.steps.length + 1 /* + il passo "manifesto" */}
      data-step="0"
      style={{ height: `${(c.steps.length + 1) * 100 + 40}vh` }}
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
        <div className="smoke" />
        {CHAPTERS.map((c) => (
          <p
            key={c.id}
            className="manifesto"
            data-manifesto={c.id}
            style={{ '--len': c.manifesto.length } as CSSProperties}
          >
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

      {/* nome dell'oggetto sulla pedana + frecce per far girare la giostra */}
      <div className="picker" aria-label="Scegli un oggetto">
        <button type="button" className="pick-arrow" aria-label="Oggetto precedente" onClick={() => carStep(-1)}>
          <span aria-hidden="true">←</span>
        </button>
        <button
          type="button"
          className="pick-name"
          data-car-name
          onClick={(e) => goTo((e.currentTarget.dataset.id as string) || CHAPTERS[0].id)}
        >
          {CHAPTERS[0].n} {CHAPTERS[0].label}
        </button>
        <button type="button" className="pick-arrow" aria-label="Oggetto successivo" onClick={() => carStep(1)}>
          <span aria-hidden="true">→</span>
        </button>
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
                    carTo(CHAPTERS.indexOf(c));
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
          <p>Sei oggetti, sei parti di me. Scorri per esplorarli, oppure scegline uno dalla pedana.</p>
          <span className="scroll-cue" aria-hidden="true">
            Scorri
          </span>
        </section>

        {CHAPTERS.map((c) => (
          <ChapterSection key={c.id} c={c} />
        ))}

        <section id="finale" className="chapter finale" data-chapter="finale" data-steps="1" data-step="0" aria-labelledby="finale-t">
          <div className="pin">
            <div className="finale-copy">
              <span className="label">Fine del giro</span>
              <h2 id="finale-t">
                Una persona,
                <br />
                <em>più prospettive.</em>
              </h2>
              <p>Tocca un oggetto per tornarci, oppure scrivimi.</p>
              <div className="finale-cta">
                <a className="cta" href="mailto:pigisfre@gmail.com">
                  Scrivimi <span aria-hidden="true">↗</span>
                </a>
                <a className="cta cta-ghost" href="../">
                  Versione classica
                </a>
              </div>
            </div>
          </div>
        </section>

        <footer className="foot">
          <span>Pierluigi Sfregola © 2026</span>
          <a href="mailto:pigisfre@gmail.com">pigisfre@gmail.com</a>
        </footer>
      </main>

      <ProjectsDialog open={projectsOpen} onClose={() => setProjectsOpen(false)} />
    </>
  );
}
