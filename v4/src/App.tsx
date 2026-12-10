import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { EMAIL, GITHUB, SECTIONS } from './content';
import { G, onChange } from './game/state';
import { STEPS, actionA, actionB, goToStep, next, onKey, prev, readScroll, setBlocks, tapScreen } from './game/controls';
import { screenCanvas } from './game/loop';
import { W, H } from './game/screens';
import { setSound, soundOn, sfx } from './game/audio';

const Stage3D = lazy(() => import('./scene/Stage3D'));

const snapshot = () => `${G.section}:${G.page}`;
const useGame = () => useSyncExternalStore(onChange, snapshot);

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

function QuickScreen() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    el.appendChild(screenCanvas);
    const click = (e: MouseEvent) => {
      const r = screenCanvas.getBoundingClientRect();
      tapScreen(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    };
    screenCanvas.addEventListener('click', click);
    return () => {
      screenCanvas.removeEventListener('click', click);
      screenCanvas.remove();
    };
  }, []);
  return (
    <div className="quick">
      <div className="quick-tube" ref={host} />
    </div>
  );
}

function Caption() {
  useGame();
  const s = SECTIONS[G.section];
  const p = s.pages[G.page];
  const total = SECTIONS.length;
  return (
    <aside className="caption" aria-hidden="true" style={{ ['--accent' as string]: s.accent }}>
      <p className="cap-stage">
        <span>Stage {G.section + 1}/{total}</span>
        <span>{s.game}</span>
      </p>
      <p className="cap-kicker">{p.kicker}</p>
      <h2 className="cap-title">{p.title}</h2>
      <p className="cap-body">{p.body}</p>
      {p.tags && (
        <ul className="cap-tags">
          {p.tags.slice(0, 6).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <div className="pad">
        <button type="button" className="pad-btn" tabIndex={-1} onClick={prev} aria-label="Indietro">
          ◀
        </button>
        <button type="button" className="pad-a" tabIndex={-1} onClick={actionA}>
          <span className="pad-key">A</span> {s.action?.label ?? 'Avanti'}
        </button>
        <button type="button" className="pad-btn" tabIndex={-1} onClick={next} aria-label="Avanti">
          ▶
        </button>
      </div>
    </aside>
  );
}

function Track() {
  const refs = useRef<HTMLElement[]>([]);
  useLayoutEffect(() => {
    setBlocks(refs.current);
    readScroll();
  }, []);
  const add = (i: number) => (el: HTMLElement | null) => {
    if (el) refs.current[i] = el;
  };
  return (
    <main className="track">
      <section ref={add(0)} className="block" aria-labelledby="hero-title" />
      {STEPS.slice(1).map((st, i) => {
        const s = SECTIONS[st.section];
        const p = s.pages[st.page];
        return (
          <section ref={add(i + 1)} key={i} className="block" id={st.page === 0 ? s.id : undefined}>
            <div className="sr-only">
              <h2>
                {s.label}: {p.title}
              </h2>
              <p>{p.body}</p>
              {p.tags && <p>{p.tags.join(', ')}</p>}
              {s.action?.href && <a href={s.action.href}>{s.action.label}</a>}
            </div>
          </section>
        );
      })}
      <section ref={add(STEPS.length)} className="block block-end" />
    </main>
  );
}

export function App() {
  const [ready, setReady] = useState(false);
  const [quick, setQuick] = useState(() => !hasWebGL() || read('v4-quick') === '1');
  const [sound, setSnd] = useState(() => read('v4-sound') === '1');

  useEffect(() => {
    const fonts = Promise.all([
      document.fonts.load('8px "Press Start 2P"'),
      document.fonts.load('italic 800 64px Archivo'),
      document.fonts.load('800 32px Archivo'),
    ]);
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const upd = () => {
      readScroll();
      root.style.setProperty('--intro', G.intro.toFixed(3));
      root.style.setProperty('--outro', G.outro.toFixed(3));
      root.dataset.played = G.intro > 0.85 ? '1' : '0';
      root.dataset.over = G.outro > 0.6 ? '1' : '0';
    };
    upd();
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', upd);
      window.removeEventListener('resize', upd);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (sound) setSound(true);
  }, [sound]);

  const toggleSound = () => {
    const v = !soundOn();
    setSound(v);
    setSnd(v);
    if (v) sfx.coin();
  };
  const toggleQuick = () => {
    const v = !quick;
    setQuick(v);
    try {
      localStorage.setItem('v4-quick', v ? '1' : '0');
    } catch {
      /* storage non disponibile */
    }
  };

  return (
    <>
      <div className="stage" data-quick={quick ? '1' : '0'}>
        {quick ? <QuickScreen /> : ready && (
          <Suspense fallback={null}>
            <Stage3D />
          </Suspense>
        )}
      </div>

      <header className="hud">
        <a className="brand" href="#top" onClick={(e) => (e.preventDefault(), goToStep(0))}>
          PS<span>ARCADE</span>
        </a>
        <nav className="hud-nav" aria-label="Impostazioni">
          <button type="button" onClick={toggleSound} aria-pressed={sound}>
            Suono {sound ? 'on' : 'off'}
          </button>
          <button type="button" onClick={toggleQuick} aria-pressed={quick}>
            <span className="lg">Modalità </span>rapida
          </button>
          <a href="../">
            <span className="lg">Versione </span>classica
          </a>
        </nav>
      </header>

      <div className="hero" id="top">
        <p className="pix">Insert coin</p>
        <h1 id="hero-title">
          Pierluigi Sfregola<em>Full Stack Developer.</em>
        </h1>
        <p className="hero-sub">Un portfolio da giocare: ogni sezione è una schermata del cabinato.</p>
        <p className="hint pix">Scorri per avvicinarti ↓</p>
      </div>

      <Caption />

      <div className="end" aria-live="polite">
        <p className="pix">Game over?</p>
        <h2>Grazie per aver giocato.</h2>
        <div className="end-cta">
          <button type="button" className="btn btn-main" onClick={() => goToStep(1)}>
            Gioca ancora
          </button>
          <a className="btn" href={`mailto:${EMAIL}`}>
            Scrivimi
          </a>
          <a className="btn" href={GITHUB} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a className="btn" href="../">
            Versione classica
          </a>
        </div>
      </div>

      <Track />
      <p className="sr-only">
        Comandi: frecce per muoverti, Invio o A per il pulsante A, Esc o B per tornare indietro.
      </p>
      <button type="button" className="sr-only" onClick={actionB}>
        Indietro
      </button>
    </>
  );
}
