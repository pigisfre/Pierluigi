// V4: un portatile in apertura; scorrendo si entra nello schermo e lo schermo diventa il sito.
import { Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CV, EMAIL, GITHUB, SECTIONS } from './content';
import { G, emit, onChange } from './game/state';
import { flip, moveCursor } from './game/controls';
import { ASPECT, INTRO_BG, deviceFor, drawIntro, introLayout } from './intro';
import { W, H, SCALE, cardAt, drawFor, GRID } from './game/screens';
import { setSound, soundOn, sfx } from './game/audio';
import { buildLabel } from './version';
import { MISSION_INFO, missionLabel, missionPress, missionTap } from './game/minigames';
import { enter, goTo, toTop } from './game/nav';

const Stage3D = lazy(() => import('./scene/Stage3D'));

const sec = (id: string) => SECTIONS.find((s) => s.id === id)!;
const SEC_I = (id: string) => SECTIONS.findIndex((s) => s.id === id);
const PROFILO = sec('profilo');
const PROGETTI = sec('progetti');
const BONUS = sec('bonus');
const CONTATTI = sec('contatti');

const NAV = [
  { id: 'profilo', label: 'Profilo' },
  { id: 'missioni', label: 'Missioni' },
  { id: 'record', label: 'Record' },
  { id: 'passioni', label: 'Passioni' },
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

/** modalità rapida: lo stesso dispositivo in 2D, e lo stesso ingresso nello schermo */
function QuickDevice({ vp }: { vp: VP }) {
  const device = deviceFor(vp.w, vp.h);
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const draw = () => live && drawIntro(screen.current!, vp.w, vp.h, device, Math.min(2, devicePixelRatio || 1));
    draw();
    // ridisegna quando il font pixel è pronto
    document.fonts.load('700 16px Silkscreen').then(draw, draw);
    return () => {
      live = false;
    };
  }, [vp.w, vp.h, device]);
  // zoom verso lo schermo, guidato da --intro: scala e spostamento calcolati sul layout fermo
  useEffect(() => {
    const el = host.current!;
    const sc = screen.current!;
    let base = { cx: 0, cy: 0, w: 1, h: 1 };
    const measure = () => {
      let x = 0;
      let y = 0;
      for (let n: HTMLElement | null = sc; n && n !== el.parentElement; n = n.offsetParent as HTMLElement | null) {
        x += n.offsetLeft;
        y += n.offsetTop;
      }
      base = { cx: x + sc.offsetWidth / 2, cy: y + sc.offsetHeight / 2, w: sc.offsetWidth, h: sc.offsetHeight };
      el.style.transformOrigin = `${base.cx - el.offsetLeft}px ${base.cy - el.offsetTop}px`;
    };
    let raf = 0;
    const apply = () => {
      const e = G.intro;
      const full = Math.max(vp.w / base.w, vp.h / base.h);
      const k = Math.pow(full, e);
      el.style.transform = `translate(${(vp.w / 2 - base.cx) * e}px, ${(vp.h / 2 - base.cy) * e}px) scale(${k})`;
      raf = requestAnimationFrame(apply);
    };
    measure();
    raf = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(raf);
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
    <section className="intro-screen" style={{ height: vp.h, marginTop: -vp.h, background: INTRO_BG }} aria-label="Inizio" onClick={enter}>
      {items.map((it) => (
        <span key={it.text} className="intro-line" style={{ top: vp.h / 2 + it.y, fontSize: it.size, color: it.color, fontWeight: it.bold ? 700 : 400 }}>
          {it.text}
        </span>
      ))}
      <span className="intro-rule" style={{ top: vp.h / 2 + line.y, width: line.w }} />
    </section>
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
      <p className="pix">Accensione del portatile…</p>
      <span className="loader-bar" aria-hidden="true" />
      {slow && (
        <button type="button" className="btn" onClick={onQuick}>
          Passa alla modalità rapida
        </button>
      )}
    </div>
  );
}

// ——— schermi giocabili dentro la pagina ———

/** disegna una schermata del gioco in un canvas suo, solo quando è visibile */
function useScreen(section: number, page: number) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    cv.width = W * SCALE;
    cv.height = H * SCALE;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = 0;
    let on = false;
    const t0 = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 32) return;
      last = now;
      drawFor(ctx, (now - t0) / 1000, section, page);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) {
        on = true;
        raf = requestAnimationFrame(tick);
      } else if (!e.isIntersecting && on) {
        on = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(cv);
    drawFor(ctx, 0, section, page);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [section, page]);
  return ref;
}

const logical = (e: React.MouseEvent<HTMLCanvasElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] as const;
};

const AFTER = ['mission-2', 'mission-3', 'record'];

function MissionScreen({ i }: { i: number }) {
  const ref = useScreen(SEC_I('progetti'), i + 1);
  const label = useSyncExternalStore(onChange, () => missionLabel(i));
  const go = (r: 'next' | void) => {
    if (r === 'next') goTo(AFTER[i]);
  };
  const press = () => go(missionPress(i));
  return (
    <div className="mini">
      <canvas
        ref={ref}
        className="mini-screen"
        tabIndex={0}
        aria-label={`Missione ${i + 1}: ${MISSION_INFO[i].game.toLowerCase()}. Premi Invio per giocare.`}
        onClick={(e) => go(missionTap(i, ...logical(e)))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            press();
          }
        }}
      />
      <div className="mini-pad">
        <button type="button" className="pad-a" onClick={press}>
          <span className="pad-key">A</span> {label}
        </button>
        <p className="mini-hint">Tocca lo schermo o premi Invio</p>
      </div>
    </div>
  );
}

function MemoryScreen() {
  const ref = useScreen(SEC_I('bonus'), 0);
  const won = useSyncExternalStore(onChange, () => G.memory.won);
  const tap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const i = cardAt(...logical(e));
    if (i >= 0) flip(i);
    else if (G.memory.won) flip(0);
  };
  const key = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowLeft') moveCursor(k === 'ArrowRight' ? 1 : -1);
    else if (k === 'ArrowDown' && G.cursor < GRID.cols) moveCursor(GRID.cols);
    else if (k === 'ArrowUp' && G.cursor >= GRID.cols) moveCursor(-GRID.cols);
    else if (k === 'Enter' || k === ' ') flip(G.cursor);
    else if (k !== 'ArrowDown' && k !== 'ArrowUp') return;
    e.preventDefault();
    emit();
  };
  return (
    <div className="mini">
      <canvas
        ref={ref}
        className="mini-screen"
        tabIndex={0}
        aria-label="Memory delle mie passioni: frecce per scegliere, Invio per girare la carta."
        onClick={tap}
        onKeyDown={key}
      />
      <div className="mini-pad">
        <button type="button" className="pad-a" onClick={() => flip(G.cursor)}>
          <span className="pad-key">A</span> {won ? 'Gioca ancora' : 'Gira la carta'}
        </button>
        <p className="mini-hint">Tocca le carte, o frecce e Invio</p>
      </div>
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
      <Label>Il giocatore</Label>
      <div className="sec-main">
        <h2 className="statement">
          Full Stack Developer. <span>{PROFILO.pages[0].body}</span>
        </h2>
        <dl className="facts">
          <div>
            <dt>Classe</dt>
            <dd>Full Stack</dd>
          </div>
          <div>
            <dt>Oggi</dt>
            <dd>Deloitte</dd>
          </div>
          <div>
            <dt>Prima</dt>
            <dd>Capgemini Engineering</dd>
          </div>
          <div>
            <dt>Base</dt>
            <dd>Modugno (BA), vicino Bari</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function Missioni() {
  const [intro, ...missions] = PROGETTI.pages;
  return (
    <section id="missioni" className="sec">
      <Label>Le missioni</Label>
      <div className="sec-main">
        <h2 className="statement">
          {intro.title} <span>Ogni missione racconta un progetto di lavoro: leggila, oppure giocala.</span>
        </h2>
      </div>
      <div className="missions">
        {missions.map((m, i) => (
          <article key={m.kicker} id={`mission-${i + 1}`} className="mission">
            <div className="mission-text">
              <h3>{MISSION_INFO[i].name.charAt(0) + MISSION_INFO[i].name.slice(1).toLowerCase()}</h3>
              <p className="lead">{m.title}</p>
              <p>{m.body}</p>
              <Tags list={m.tags} />
              <p className="howto">
                <b>Il gioco: {MISSION_INFO[i].game.toLowerCase()}.</b> {m.howto}
              </p>
            </div>
            <MissionScreen i={i} />
          </article>
        ))}
      </div>
    </section>
  );
}

function Record() {
  return (
    <section id="record" className="sec">
      <Label>Record</Label>
      <div className="sec-main">
        <h2 className="statement">
          La tabella dei record. <span>Esperienze, competenze e formazione: il curriculum completo, da leggere qui o da salvare.</span>
        </h2>
        <button type="button" className="btn" onClick={() => window.print()}>
          Stampa / PDF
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

        <h4>Progetti in evidenza</h4>
        <div className="cv-grid">
          {CV.projects.map((p) => (
            <div key={p.title}>
              <h5>{p.title}</h5>
              <p>{p.text}</p>
            </div>
          ))}
        </div>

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

        <div className="cv-grid">
          <div>
            <h4>Competenze personali</h4>
            <p>{CV.soft.join(' · ')}</p>
          </div>
          <div>
            <h4>Lingue</h4>
            <p>{CV.languages.join(' · ')}</p>
          </div>
        </div>
        <p className="cv-gdpr">{CV.gdpr}</p>
      </div>
    </section>
  );
}

function Passioni() {
  const p = BONUS.pages[0];
  return (
    <section id="passioni" className="sec">
      <Label>Gioco bonus</Label>
      <div className="mission mission-solo">
        <div className="mission-text">
          <h2 className="statement">
            {p.title} <span>{p.body}</span>
          </h2>
          <Tags list={p.tags} />
        </div>
        <MemoryScreen />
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
        {copied ? 'Copiata!' : 'Copia'}
      </button>
    </div>
  );
}

function Contatti() {
  const p = CONTATTI.pages[0];
  return (
    <section id="contatti" className="sec sec-end">
      <Label>Contatti</Label>
      <div className="sec-main">
        <h2 className="big">{p.title}</h2>
        <p className="lead">{p.body}</p>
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

type HudProps = { quick: boolean; setQuick: (v: boolean) => void; sound: boolean; toggleSound: () => void };

function Hud({ quick, setQuick, sound, toggleSound }: HudProps) {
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
      <a className="brand" href="#top" title={`Versione v4 · aggiornata il ${buildLabel()}`} onClick={(e) => (e.preventDefault(), toTop())}>
        PS
      </a>
      <div className="mode" role="group" aria-label="Modalità">
        <button type="button" aria-pressed={!quick} onClick={() => setQuick(false)}>
          3D
        </button>
        <button type="button" aria-pressed={quick} onClick={() => setQuick(true)}>
          Rapida
        </button>
      </div>
      <div className="hud-right" ref={menuRef}>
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
            <button type="button" className="menu-sound" aria-pressed={sound} onClick={toggleSound}>
              Suono: {sound ? 'on' : 'off'}
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}

// ——— app ———

export function App() {
  const [ready, setReady] = useState(false);
  const [quick, setQuickState] = useState(() => !hasWebGL() || read('v4-quick') === '1');
  const [sound, setSnd] = useState(() => read('v4-sound') === '1');
  const [toast, setToast] = useState(false);
  const [active, setActive] = useState(true);
  const [vp, setVp] = useState(viewport);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fonts = Promise.all([
      document.fonts.load('8px Silkscreen'),
      document.fonts.load('700 8px Silkscreen'),
      document.fonts.load('italic 800 64px Archivo'),
      document.fonts.load('800 32px Archivo'),
    ]);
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
      G.outro = 0;
      root.style.setProperty('--intro', G.intro.toFixed(4));
      // il blocco HTML compare solo quando lo schermo copre tutta la finestra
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

  useEffect(() => {
    if (sound) setSound(true);
  }, [sound]);

  const toggleSound = () => {
    const v = !soundOn();
    setSound(v);
    setSnd(v);
    write('v4-sound', v ? '1' : '0');
    if (v) sfx.coin();
  };
  const setQuick = (v: boolean) => {
    setQuickState(v);
    setToast(false);
    write('v4-quick', v ? '1' : '0');
  };
  // il 3D va a scatti e l'utente non ha mai scelto: modalità rapida, con un avviso
  const onSlow = () => {
    if (read('v4-quick') !== null) return;
    setQuickState(true);
    setToast(true);
  };

  return (
    <>
      <Hud quick={quick} setQuick={setQuick} sound={sound} toggleSound={toggleSound} />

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
            Pierluigi Sfregola<em>Full Stack Developer</em>
          </h1>
          <p className="hero-sub">Tre missioni da giocare e il mio curriculum, dentro lo schermo.</p>
          <button type="button" className="hint pix" onClick={enter}>
            Scorri ed entra ↓
          </button>
        </div>
      </div>

      <main className="page">
        <IntroScreen vp={vp} />
        <div className="page-body">
        <Profilo />
        <Missioni />
        <Record />
        <Passioni />
        <Contatti />
        <footer className="foot">
          <span>PS · Pierluigi Sfregola</span>
          <span>Aggiornato il {buildLabel()}</span>
        </footer>
        </div>
      </main>

      {toast && (
        <div className="toast" role="status">
          <p>
            <b>Modalità rapida attiva.</b> Il 3D andava a scatti su questo dispositivo, quindi sono passato alla versione leggera. Puoi tornare al 3D dall'interruttore in alto.
          </p>
          <button type="button" className="btn btn-small" onClick={() => setToast(false)}>
            Chiudi
          </button>
        </div>
      )}
    </>
  );
}
