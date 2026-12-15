// V4: un portatile in apertura; scorrendo si entra nello schermo e lo schermo diventa il sito.
import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { CONTACT, CV, EMAIL, GITHUB, PASSIONS, PROFILE, PROJECTS, type Project } from './content';
import { G } from './state';
import { buildLabel } from './version';
import { goTo, enter, toTop } from './nav';
import { ASPECT, INTRO_BG, deviceFor, drawIntro, introLayout } from './intro';

const Stage3D = lazy(() => import('./scene/Stage3D'));

const NAV = [
  { id: 'profilo', label: 'Profilo' },
  { id: 'progetti', label: 'Progetti' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'contatti', label: 'Contatti' },
];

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
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage non disponibile */
  }
};

// ——— apertura ———

type VP = { w: number; h: number };
const viewport = (): VP => ({ w: document.documentElement.clientWidth, h: document.documentElement.clientHeight });

/** versione leggera: lo stesso dispositivo in 2D, e lo stesso ingresso nello schermo */
function QuickDevice({ vp }: { vp: VP }) {
  const device = deviceFor(vp.w, vp.h);
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const draw = () => live && drawIntro(screen.current!, vp.w, vp.h, device, Math.min(2, devicePixelRatio || 1));
    draw();
    document.fonts.load('800 32px Archivo').then(draw, draw);
    return () => {
      live = false;
    };
  }, [vp.w, vp.h, device]);
  // zoom verso lo schermo, guidato dallo scroll: scala e spostamento calcolati sul layout fermo
  useEffect(() => {
    const el = host.current!;
    const sc = screen.current!;
    let x = 0;
    let y = 0;
    for (let n: HTMLElement | null = sc; n && n !== el.parentElement; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    const base = { cx: x + sc.offsetWidth / 2, cy: y + sc.offsetHeight / 2, w: sc.offsetWidth, h: sc.offsetHeight };
    el.style.transformOrigin = `${base.cx - el.offsetLeft}px ${base.cy - el.offsetTop}px`;
    const apply = () => {
      const e = G.intro;
      const k = Math.pow(Math.max(vp.w / base.w, vp.h / base.h), e);
      el.style.transform = `translate(${(vp.w / 2 - base.cx) * e}px, ${(vp.h / 2 - base.cy) * e}px) scale(${k})`;
    };
    apply();
    addEventListener('scroll', apply, { passive: true });
    return () => removeEventListener('scroll', apply);
  }, [vp.w, vp.h, device]);
  return (
    <div className={`qd qd-${device}`} ref={host}>
      <div className="qd-lid">
        <canvas ref={screen} className="qd-screen" style={{ aspectRatio: String(ASPECT[device]) }} onClick={enter} />
      </div>
      {device === 'laptop' && <div className="qd-base" />}
    </div>
  );
}

/** il primo blocco della pagina: identico allo schermo a tutto campo, poi scorre via */
function IntroScreen({ vp }: { vp: VP }) {
  const { items, line } = introLayout(vp.w, vp.h);
  return (
    <div className="intro-screen" style={{ height: vp.h, marginTop: -vp.h, background: INTRO_BG }} aria-hidden="true" onClick={enter}>
      {items.map((it) => (
        <span
          key={it.text}
          className="intro-line"
          style={{ top: vp.h / 2 + it.y, fontSize: it.size, color: it.color, fontWeight: it.weight, fontStyle: it.italic ? 'italic' : 'normal', letterSpacing: `${it.track ?? 0}em` }}
        >
          {it.text}
        </span>
      ))}
      <span className="intro-rule" style={{ top: vp.h / 2 + line.y, width: line.w }} />
    </div>
  );
}

/** mentre arriva il 3D; se tarda, la via veloce */
function Loader({ onQuick }: { onQuick: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="loader" role="status">
      <p>Caricamento della scena…</p>
      <span className="loader-bar" aria-hidden="true" />
      {slow && (
        <button type="button" className="btn" onClick={onQuick}>
          Passa alla versione leggera
        </button>
      )}
    </div>
  );
}

// ——— sezioni ———

function Label({ children }: { children: string }) {
  return <p className="sec-label">{children}</p>;
}

function Tags({ list }: { list?: string[] }) {
  if (!list?.length) return null;
  return (
    <ul className="tags">
      {list.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

function Profilo() {
  return (
    <section id="profilo" className="sec">
      <Label>Profilo</Label>
      <div className="sec-main">
        <h2 className="statement">
          {PROFILE.statement} <span>{PROFILE.body}</span>
        </h2>
        <dl className="facts">
          {PROFILE.facts.map((f) => (
            <div key={f.k}>
              <dt>{f.k}</dt>
              <dd>{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Arrow() {
  return (
    <svg className="flow-arrow" viewBox="0 0 40 12" aria-hidden="true">
      <path d="M0 6h36M31 1l6 5-6 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** schema di come funziona il progetto: livelli collegati da frecce */
function Diagram({ d }: { d: Project['diagram'] }) {
  return (
    <figure className="flow">
      <ol className="flow-row">
        {d.layers.map((layer, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <li className="flow-link" aria-hidden="true">
                <Arrow />
              </li>
            )}
            <li className="flow-layer">
              {layer.map((n, j) => (
                <div key={j} className={`flow-node${n.tone ? ` is-${n.tone}` : ''}`}>
                  <b>{n.label}</b>
                  {n.sub && <span>{n.sub}</span>}
                </div>
              ))}
            </li>
          </Fragment>
        ))}
      </ol>
      {d.note && <p className="flow-note">{d.note}</p>}
      <figcaption>{d.caption}</figcaption>
    </figure>
  );
}

function Progetti() {
  return (
    <section id="progetti" className="sec">
      <Label>Progetti</Label>
      <div className="sec-main">
        <h2 className="statement">
          Tre progetti di lavoro. <span>Interfacce, servizi e dati per esigenze operative concrete, raccontati senza nomi di clienti.</span>
        </h2>
      </div>
      <div className="projects">
        {PROJECTS.map((p) => (
          <article key={p.id} id={p.id} className="project">
            <div className="project-text">
              <h3>{p.name}</h3>
              <p className="lead">{p.lead}</p>
              <p>{p.body}</p>
              <p className="project-role">{p.role}</p>
              <Tags list={p.tags} />
            </div>
            <Diagram d={p.diagram} />
          </article>
        ))}
      </div>
    </section>
  );
}

function Curriculum() {
  return (
    <section id="curriculum" className="sec">
      <Label>Curriculum</Label>
      <div className="sec-main">
        <h2 className="statement">
          Esperienza e competenze. <span>Il curriculum completo, da leggere qui o da salvare in PDF.</span>
        </h2>
        <button type="button" className="btn" onClick={() => window.print()}>
          Stampa o salva in PDF
        </button>
      </div>
      <div className="cv">
        <div className="cv-head">
          <h3 className="cv-name">{CV.name}</h3>
          <p className="cv-role">{CV.role}</p>
          <p className="cv-sum">{CV.summary}</p>
          <ul className="cv-contacts">
            <li>
              <b>Email</b> <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </li>
            <li>
              <b>GitHub</b>{' '}
              <a href={GITHUB} target="_blank" rel="noreferrer">
                github.com/pigisfre
              </a>
            </li>
            <li>
              <b>Dove</b> {CV.where}
            </li>
          </ul>
        </div>

        <h4>Esperienze professionali</h4>
        {CV.jobs.map((j) => (
          <div className="cv-item" key={j.when}>
            <p className="cv-when">{j.when}</p>
            <div>
              <h5>
                {j.org}
                <span>{j.role}</span>
              </h5>
              <p>{j.text}</p>
              <Tags list={j.tags} />
            </div>
          </div>
        ))}

        <h4>Competenze tecniche</h4>
        <div className="cv-grid">
          {CV.skills.map((s) => (
            <div key={s.title}>
              <h5>{s.title}</h5>
              <p>{s.text}</p>
            </div>
          ))}
        </div>

        <h4>Formazione</h4>
        <div className="cv-item">
          <p className="cv-when">{CV.education.when}</p>
          <div>
            <h5>
              {CV.education.title}
              <span>{CV.education.org}</span>
            </h5>
          </div>
        </div>

        <h4>Competenze personali</h4>
        <p className="cv-line">{CV.soft.join(' · ')}</p>

        <h4>Lingue</h4>
        <p className="cv-line">{CV.languages.join(' · ')}</p>

        <p className="cv-gdpr">{CV.gdpr}</p>
      </div>
    </section>
  );
}

function Passioni() {
  return (
    <section id="passioni" className="sec sec-quiet">
      <Label>Passioni</Label>
      <div className="sec-main">
        <h2 className="statement">
          {PASSIONS.statement} <span>{PASSIONS.body}</span>
        </h2>
      </div>
    </section>
  );
}

function MailBox() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const el = document.getElementById('mail-text');
      if (el) {
        const r = document.createRange();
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
    <div className="mail">
      <a id="mail-text" href={`mailto:${EMAIL}`}>
        {EMAIL}
      </a>
      <button type="button" className="btn btn-small" onClick={copy} aria-live="polite">
        {copied ? 'Copiata' : 'Copia'}
      </button>
    </div>
  );
}

function Contatti() {
  return (
    <section id="contatti" className="sec sec-end">
      <Label>Contatti</Label>
      <div className="sec-main">
        <h2 className="big">{CONTACT.title}</h2>
        <p className="lead">{CONTACT.body}</p>
        <MailBox />
        <div className="cta">
          <a className="btn btn-main" href={`mailto:${EMAIL}`}>
            Scrivimi
          </a>
          <a className="btn" href={GITHUB} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </div>
    </section>
  );
}

// ——— barra in alto ———

function ModeSwitch({ quick, setQuick }: { quick: boolean; setQuick: (v: boolean) => void }) {
  return (
    <div className="mode" role="group" aria-label="Animazione d’apertura">
      <button type="button" aria-pressed={!quick} onClick={() => setQuick(false)}>
        3D
      </button>
      <button type="button" aria-pressed={quick} onClick={() => setQuick(true)}>
        Leggera
      </button>
    </div>
  );
}

function Hud({ quick, setQuick }: { quick: boolean; setQuick: (v: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const out = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener('keydown', esc);
    addEventListener('pointerdown', out);
    return () => {
      removeEventListener('keydown', esc);
      removeEventListener('pointerdown', out);
    };
  }, [open]);
  const jump = (id: string) => {
    setOpen(false);
    goTo(id);
  };
  return (
    <header className="hud">
      <a className="brand" href="#top" title={`Aggiornato il ${buildLabel()}`} onClick={(e) => (e.preventDefault(), toTop())}>
        PS
      </a>
      <nav className="hud-nav" aria-label="Sezioni">
        {NAV.map((n) => (
          <button key={n.id} type="button" onClick={() => jump(n.id)}>
            {n.label}
          </button>
        ))}
      </nav>
      <div className="hud-right" ref={menuRef}>
        <div className="hud-mode">
          <ModeSwitch quick={quick} setQuick={setQuick} />
        </div>
        <button type="button" className="hud-cta" onClick={() => jump('contatti')}>
          Scrivimi
        </button>
        <button type="button" className="hud-menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          <span className="sr-only">Menu</span>
          <span className="burger" aria-hidden="true" />
        </button>
        {open && (
          <nav id="menu" className="menu" aria-label="Sezioni">
            {NAV.map((n) => (
              <button key={n.id} type="button" onClick={() => jump(n.id)}>
                {n.label}
              </button>
            ))}
            <div className="menu-mode">
              <span>Apertura</span>
              <ModeSwitch quick={quick} setQuick={setQuick} />
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}

// ——— il vetro dello schermo ———

/**
 * Dopo lo zoom si guarda il sito "attraverso" lo schermo del portatile: cornice scura,
 * riflessi sul vetro che restano fermi mentre il contenuto scorre, trama dei subpixel e
 * luminosità non uniforme. Schermo piatto: nessuna curvatura.
 */
function Glass() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current!;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.setProperty('--gx', x.toFixed(3));
      el.style.setProperty('--gy', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    // i riflessi si spostano appena, al contrario della testa di chi guarda
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', move, { passive: true });
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div className="glass" ref={ref} aria-hidden="true">
      <div className="glass-light" />
      <div className="glass-pixels" />
      <div className="glass-sheen" />
      <div className="glass-window" />
      <div className="glass-frame" />
    </div>
  );
}

// ——— app ———

export function App() {
  const [ready, setReady] = useState(false);
  const [quick, setQuickState] = useState(() => !hasWebGL() || read('v4-quick') === '1');
  const [toast, setToast] = useState(false);
  const [active, setActive] = useState(true);
  const [vp, setVp] = useState(viewport);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fonts = Promise.all([document.fonts.load('800 32px Archivo'), document.fonts.load('italic 700 32px Archivo'), document.fonts.load('500 16px Archivo')]);
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).finally(() => setReady(true));
  }, []);

  // apertura: la camera va dal portatile allo schermo intero mentre si scorre il primo tratto
  useEffect(() => {
    const root = document.documentElement;
    const upd = () => {
      const hero = heroRef.current;
      if (!hero) return;
      const span = Math.max(1, hero.offsetHeight - innerHeight);
      const x = Math.min(1, Math.max(0, scrollY / span));
      G.intro = x * x * (3 - 2 * x);
      root.style.setProperty('--intro', G.intro.toFixed(4));
      // il blocco HTML compare solo quando lo schermo copre tutta la finestra
      // il vetro e la cornice dello schermo arrivano negli ultimi metri dello zoom
      root.style.setProperty('--glass', Math.min(1, Math.max(0, (G.intro - 0.86) / 0.14)).toFixed(3));
      root.style.setProperty('--enter', Math.min(1, Math.max(0, (x - 0.985) / 0.015)).toFixed(3));
      // finché lo schermo non è a tutto campo, il blocco resta agganciato alla finestra
      root.style.setProperty('--lag', `${Math.max(0, span - scrollY)}px`);
      // fondo della barra in alto solo dopo lo schermo d'apertura
      root.style.setProperty('--band', scrollY > span + innerHeight * 0.85 ? '1' : '0');
      setActive(scrollY < span + innerHeight * 0.5);
    };
    const resize = () => {
      setVp(viewport());
      upd();
    };
    upd();
    addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', resize);
    return () => {
      removeEventListener('scroll', upd);
      removeEventListener('resize', resize);
    };
  }, []);

  const setQuick = (v: boolean) => {
    setQuickState(v);
    setToast(false);
    write('v4-quick', v ? '1' : '0');
  };
  // il 3D va a scatti e l'utente non ha mai scelto: versione leggera, con un avviso
  const onSlow = () => {
    if (read('v4-quick') !== null) return;
    setQuickState(true);
    setToast(true);
  };

  return (
    <>
      <Hud quick={quick} setQuick={setQuick} />
      <Glass />

      <div className="stage" aria-hidden="true">
        {quick ? (
          <QuickDevice vp={vp} />
        ) : ready ? (
          <Suspense fallback={<Loader onQuick={() => setQuick(true)} />}>
            <Stage3D active={active} onSlow={onSlow} />
          </Suspense>
        ) : (
          <Loader onQuick={() => setQuick(true)} />
        )}
      </div>

      <div className="hero-wrap" ref={heroRef} id="top">
        <div className="scrim" />
        <div className="hero">
          <h1 id="hero-title">
            {PROFILE.name}
            <em>{PROFILE.role}</em>
          </h1>
          <p className="hero-sub">Applicazioni web dal frontend al backend. Il portfolio è dentro lo schermo.</p>
          <button type="button" className="hint" onClick={enter}>
            Scorri per entrare
            <svg viewBox="0 0 12 16" aria-hidden="true">
              <path d="M6 1v13M1 9l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <main className="page">
        <IntroScreen vp={vp} />
        <div className="page-body">
          <Profilo />
          <Progetti />
          <Curriculum />
          <Passioni />
          <Contatti />
          <footer className="foot">
            <span>Pierluigi Sfregola · Full Stack Developer</span>
            <span>Aggiornato il {buildLabel()}</span>
          </footer>
        </div>
      </main>

      {toast && (
        <div className="toast" role="status">
          <p>
            <b>Versione leggera attiva.</b> Il 3D andava a scatti su questo dispositivo. Puoi riattivarlo dall’interruttore in alto.
          </p>
          <button type="button" className="btn btn-small" onClick={() => setToast(false)}>
            Chiudi
          </button>
        </div>
      )}
    </>
  );
}
