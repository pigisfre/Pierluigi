import { createPortal } from 'react-dom';
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CV, EMAIL, GITHUB, SECTIONS } from './content';
import { G, emit, onChange } from './game/state';
import { STEPS, actionA, actionB, goToSection, goToStep, next, onKey, prev, readScroll, setBlocks, tapScreen } from './game/controls';
import { screenCanvas } from './game/loop';
import { W, H } from './game/screens';
import { setSound, soundOn, sfx } from './game/audio';
import { buildLabel } from './version';
import { missionLabel } from './game/minigames';

const Stage3D = lazy(() => import('./scene/Stage3D'));

const snapshot = () => `${G.section}:${G.page}:${G.page > 0 ? missionLabel(G.page - 1) : ''}`;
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

const CONTATTI = SECTIONS.findIndex((s) => s.id === 'contatti');

const openCv = () => {
  G.cv = true;
  emit();
};

/** mail come testo vero, copiabile, con il link a GitHub */
function MailBox() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const r = document.createRange();
      const el = document.getElementById('cap-mail');
      if (el) {
        r.selectNodeContents(el);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(r);
        document.execCommand('copy');
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="cap-mail">
      <a id="cap-mail" href={`mailto:${EMAIL}`} tabIndex={-1}>
        {EMAIL}
      </a>
      <button type="button" tabIndex={-1} onClick={copy}>
        {copied ? 'Copiata!' : 'Copia'}
      </button>
      <a className="cap-gh" href={GITHUB} target="_blank" rel="noreferrer" tabIndex={-1}>
        github.com/pigisfre
      </a>
    </div>
  );
}

/** mentre arriva il 3D: un messaggio in tema e, se tarda, la via veloce */
function Loader({ onQuick }: { onQuick: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="loader" role="status">
      <p className="pix">Accensione del cabinato…</p>
      <span className="loader-bar" aria-hidden="true" />
      {slow && (
        <button type="button" className="btn" onClick={onQuick}>
          Gioca in modalità rapida
        </button>
      )}
    </div>
  );
}

function Caption() {
  useGame();
  const s = SECTIONS[G.section];
  const p = s.pages[G.page];
  const total = SECTIONS.length;
  return (
    <aside className="caption" aria-hidden="true">
      <p className="cap-stage">
        <span>Schermata {G.section + 1}/{total}</span>
        <span>{s.game}</span>
      </p>
      {p.kicker.toLowerCase() !== s.game.toLowerCase() && <p className="cap-kicker">{p.kicker}</p>}
      <h2 className="cap-title">{p.title}</h2>
      <p className="cap-body">{p.body}</p>
      {s.id === 'contatti' && <MailBox />}
      {p.howto && (
        <p className="cap-howto">
          <span>Come si gioca</span> {p.howto}
        </p>
      )}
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
          <span className="pad-key">A</span> {s.id === 'progetti' && G.page > 0 ? missionLabel(G.page - 1) : p.actionLabel ?? s.action?.label ?? 'Avanti'}
        </button>
        <button type="button" className="pad-btn" tabIndex={-1} onClick={next} aria-label="Avanti">
          ▶
        </button>
      </div>
      <p className="cap-keys">
        <kbd>Invio</kbd> = A · <kbd>Esc</kbd> = B, indietro · <kbd>frecce</kbd> per muoverti
      </p>
    </aside>
  );
}

function CvDialog() {
  useSyncExternalStore(onChange, () => G.cv);
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (G.cv && !d.open) {
      d.showModal();
      closeRef.current?.focus();
    }
    if (!G.cv && d.open) d.close();
  });
  const close = () => {
    G.cv = false;
    emit();
  };
  return createPortal(
    <dialog ref={ref} className="cv" aria-labelledby="cv-title" onClose={close}>
      <div className="cv-bar">
        <span>Record · Curriculum</span>
        <div>
          <button type="button" onClick={() => window.print()}>
            Stampa / PDF
          </button>
          <button type="button" onClick={close} aria-label="Chiudi il curriculum" ref={closeRef}>
            Chiudi ✕
          </button>
        </div>
      </div>
      <div className="cv-body">
        <h1 id="cv-title">{CV.name}</h1>
        <p className="cv-role">{CV.role}</p>
        <p className="cv-sum">{CV.summary}</p>
        <ul className="cv-contacts">
          <li>
            <b>Email</b>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </li>
          <li>
            <b>GitHub</b>
            <a href={GITHUB} target="_blank" rel="noreferrer">
              github.com/pigisfre
            </a>
          </li>
          <li>
            <b>Dove</b>
            {CV.where}
          </li>
        </ul>

        <h2>Esperienze professionali</h2>
        {CV.jobs.map((j) => (
          <div className="cv-item" key={j.when}>
            <p className="cv-when">{j.when}</p>
            <div>
              <h3>
                {j.org}
                <span>{j.role}</span>
              </h3>
              <p>{j.text}</p>
              {j.tags.length > 0 && (
                <ul className="cv-tags">
                  {j.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}

        <h2>Progetti in evidenza</h2>
        <div className="cv-grid">
          {CV.projects.map((p) => (
            <div key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          ))}
        </div>

        <h2>Competenze tecniche</h2>
        <div className="cv-grid">
          {CV.skills.map((s) => (
            <div key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>

        <h2>Formazione</h2>
        <div className="cv-item">
          <p className="cv-when">{CV.education.when}</p>
          <div>
            <h3>
              {CV.education.title}
              <span>{CV.education.org}</span>
            </h3>
          </div>
        </div>

        <div className="cv-grid">
          <div>
            <h2>Competenze personali</h2>
            <p>{CV.soft.join(' · ')}</p>
          </div>
          <div>
            <h2>Lingue</h2>
            <p>{CV.languages.join(' · ')}</p>
          </div>
        </div>
        <p className="cv-gdpr">{CV.gdpr}</p>
      </div>
    </dialog>,
    document.body,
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
                {s.game}: {p.title}
              </h2>
              <p>{p.body}</p>
              {p.tags && <p>{p.tags.join(', ')}</p>}
              {s.action?.href && <a href={s.action.href} tabIndex={-1}>{s.action.label}</a>}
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
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fonts = Promise.all([
      document.fonts.load('8px Silkscreen'),
      document.fonts.load('700 8px Silkscreen'),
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
      if (endRef.current) endRef.current.inert = G.outro <= 0.6;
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
          <Suspense fallback={<Loader onQuick={toggleQuick} />}>
            <Stage3D />
          </Suspense>
        )}
        {!quick && !ready && <Loader onQuick={toggleQuick} />}
      </div>

      <header className="hud">
        <a className="brand" href="#top" title={`Versione v4 · aggiornata il ${buildLabel()}`} onClick={(e) => (e.preventDefault(), goToStep(0))}>
          PS
        </a>
        <nav className="hud-nav" aria-label="Scorciatoie e impostazioni">
          <button type="button" className="hud-go" onClick={openCv}>
            CV
          </button>
          <button type="button" className="hud-go" onClick={() => goToSection(CONTATTI)}>
            Contatti
          </button>
          <button type="button" onClick={toggleSound} aria-pressed={sound}>
            Suono: {sound ? 'on' : 'off'}
          </button>
          <button type="button" onClick={toggleQuick} aria-pressed={quick}>
            <span className="lg">Modalità </span>rapida: {quick ? 'on' : 'off'}
          </button>
        </nav>
      </header>

      <div className="scrim" />
      <div className="hero" id="top">
        <h1 id="hero-title">
          Pierluigi Sfregola<em>Full Stack Developer</em>
        </h1>
        <p className="hint pix">Scorri e gioca ↓</p>
      </div>

      <Caption />

      <div className="end" aria-live="polite" ref={endRef} inert>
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
        </div>
      </div>

      <CvDialog />
      <Track />
      <p className="sr-only">
        Comandi: frecce per muoverti, Invio o A per il pulsante A, Esc o B per tornare indietro.
      </p>
      <button type="button" className="sr-only sr-fixed" onClick={actionB}>
        Indietro
      </button>
    </>
  );
}
