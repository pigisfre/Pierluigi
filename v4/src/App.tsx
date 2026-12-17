// V4: un portatile in apertura; scorrendo si entra nello schermo e lo schermo diventa il sito.
import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { CONTACT, CV, EMAIL, GITHUB, PASSIONS, PROFILE, PROJECTS, type Project } from './content';
import { G } from './state';
import { buildLabel } from './version';
import { enter, toTop } from './nav';
import { initEffects, tune } from './effects';
import { isOn, melt, onPower, powerOn } from './tv';
import { onSound, setSound, soundOn } from './sound';
import { ASPECT, INTRO_BG, INTRO_FONTS, deviceFor, drawIntro, drawIntroFlat, introHit, introLayout } from './intro';

const Stage3D = lazy(() => import('./scene/Stage3D'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const NAV = [
  { id: 'profilo', label: 'Profilo' },
  { id: 'progetti', label: 'Progetti' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'contatti', label: 'Contatti' },
];

// ——— apertura ———

type VP = { w: number; h: number };
const viewport = (): VP => ({ w: document.documentElement.clientWidth, h: document.documentElement.clientHeight });

/** versione leggera: la stessa TV in CSS, la stessa accensione e lo stesso ingresso nello schermo */
function QuickDevice({ vp }: { vp: VP }) {
  const device = deviceFor(vp.w, vp.h);
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const draw = () => screen.current && drawIntro(screen.current, vp.w, vp.h, device, Math.min(2, devicePixelRatio || 1), melt(), G.power);
  useEffect(() => {
    let live = true;
    draw();
    Promise.all(INTRO_FONTS.map((f) => document.fonts.load(f))).then(() => live && draw());
    const off = onPower(() => {
      draw();
      host.current?.classList.toggle('is-on', G.power > 0);
    });
    // gli asterischi girano anche sullo schermo della TV, finché la si vede
    const spin = setInterval(() => G.power >= 1 && G.intro < 0.99 && !document.hidden && draw(), 60);
    return () => {
      live = false;
      off();
      clearInterval(spin);
    };
  }, [vp.w, vp.h, device]);
  // zoom verso lo schermo, guidato dallo scroll: scala e spostamento calcolati sul layout fermo
  useEffect(() => {
    const el = host.current!;
    const sc = screen.current!;
    el.style.transform = '';
    let x = 0;
    let y = 0;
    for (let n: HTMLElement | null = sc; n && n !== el.parentElement; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    const base = { cx: x + sc.offsetWidth / 2, cy: y + sc.offsetHeight / 2, w: sc.offsetWidth, h: sc.offsetHeight };
    el.style.transformOrigin = `${base.cx - el.offsetLeft}px ${base.cy - el.offsetTop}px`;
    const root = document.documentElement;
    const apply = () => {
      const e = G.intro;
      const k = Math.pow(Math.max(vp.w / base.w, vp.h / base.h), e);
      el.style.transform = `translate(${(vp.w / 2 - base.cx) * e}px, ${(vp.h / 2 - base.cy) * e}px) scale(${k})`;
      const r = knob.current!.getBoundingClientRect();
      root.style.setProperty('--knob-x', `${r.left + r.width / 2}px`);
      root.style.setProperty('--knob-y', `${r.top + r.height / 2}px`);
    };
    apply();
    addEventListener('scroll', apply, { passive: true });
    return () => removeEventListener('scroll', apply);
  }, [vp.w, vp.h, device]);
  return (
    <div className="qd qd-tv" ref={host}>
      <div className="qd-cab">
        <div className="qd-bezel">
          <canvas ref={screen} className="qd-screen" style={{ aspectRatio: String(ASPECT[device]) }} onClick={() => (G.power >= 1 ? enter() : powerOn(true))} />
        </div>
        <div className="qd-panel">
          <span className="qd-grille qd-grille-s" />
          <span className="qd-led" />
          <button ref={knob} type="button" className="qd-knob" tabIndex={-1} onClick={() => powerOn(true)} />
          <span className="qd-knob qd-knob-2" />
          <span className="qd-grille qd-grille-l" />
        </div>
      </div>
    </div>
  );
}

/** il primo blocco della pagina: identico allo schermo a tutto campo, poi scorre via */
function IntroScreen({ vp }: { vp: VP }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const n = introLayout(vp.w, vp.h).words.length;
    const drip = Array.from({ length: n }, () => 1);
    // quanto ogni blocco è a fuoco: sale sotto il mouse, scende piano quando si esce
    const hover = Array.from({ length: n }, () => 0);
    let target = -1;
    const draw = () => drawIntroFlat(cv, vp.w, vp.h, dpr, melt(), drip, hover);
    let live = true;
    draw();
    Promise.all(INTRO_FONTS.map((f) => document.fonts.load(f))).then(() => live && draw());
    const off = onPower(draw);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // di continuo una o due parole si sciolgono in macchie e si ricompongono
    const drips: { i: number; t: number; d: number; deep: number }[] = [];
    let nextDrip = 0;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const r = cv.getBoundingClientRect();
      // fermo finché il blocco non si vede o la TV è spenta
      if (r.bottom < 0 || r.top > innerHeight || G.intro < 0.98 || melt() < 1) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      hover.forEach((h, i) => {
        const goal = i === target ? 1 : 0;
        hover[i] = h + (goal - h) * Math.min(1, dt * (goal ? 9 : 4));
      });
      if (!reduced) {
        if (!nextDrip) nextDrip = now + 1800;
        if (now > nextDrip && drips.length < 2) {
          const free = drip.map((_, i) => i).filter((i) => !drips.some((d) => d.i === i));
          const i = free[(Math.random() * free.length) | 0];
          drips.push({ i, t: now, d: 1900 + Math.random() * 900, deep: 0.22 + Math.random() * 0.2 });
          nextDrip = now + 1400 + Math.random() * 2200;
        }
        for (let j = drips.length - 1; j >= 0; j--) {
          const d = drips[j];
          const x = Math.min(1, (now - d.t) / d.d);
          // si scioglie in fretta, resta liquida un attimo, poi torna scritta con calma
          const v = x < 0.22 ? 1 - (1 - d.deep) * Math.sin((x / 0.22) * (Math.PI / 2)) : x < 0.4 ? d.deep : d.deep + (1 - d.deep) * Math.pow((x - 0.4) / 0.6, 0.9);
          drip[d.i] = v;
          if (x >= 1) {
            drip[d.i] = 1;
            drips.splice(j, 1);
          }
        }
      }
      draw();
    };
    raf = requestAnimationFrame(tick);
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      target = e.pointerType === 'mouse' ? introHit(vp.w, vp.h, e.clientX - r.left, e.clientY - r.top) : -1;
    };
    const leave = () => (target = -1);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerleave', leave);
    return () => {
      live = false;
      off();
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerleave', leave);
    };
  }, [vp.w, vp.h]);
  return (
    <div className="intro-screen" style={{ height: vp.h, marginTop: -vp.h, background: INTRO_BG }} aria-hidden="true" onClick={enter}>
      <canvas ref={ref} className="intro-canvas" style={{ width: vp.w, height: vp.h }} />
    </div>
  );
}

// ——— sezioni ———

function Label({ children }: { children: string }) {
  // la parola gigante in verticale sul lato; il filtro "liquido" la fa solidificare quando arrivi
  const id = `liq-${children.toLowerCase()}`;
  return (
    <p className="sec-label">
      <svg className="liq-defs" width="0" height="0" aria-hidden="true">
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="0" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" />
        </filter>
      </svg>
      <span className="side-word">
        {children}
      </span>
    </p>
  );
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

/** icone a linea per i riquadri del profilo */
function FactIcon({ name }: { name: 'layers' | 'pin' }) {
  return (
    <svg className="fact-icon" viewBox="0 0 24 24" aria-hidden="true">
      {name === 'pin' ? (
        <>
          <path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21Z" />
          <circle cx="12" cy="9.8" r="2.4" />
        </>
      ) : (
        <>
          <path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5Z" />
          <path d="M3.5 12 12 16.5 20.5 12" />
          <path d="M3.5 16 12 20.5 20.5 16" />
        </>
      )}
    </svg>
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
              <FactIcon name={f.icon} />
              <dt>{f.k}</dt>
              <dd>{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="tl">
        <div className="tl-pin">
          <h3 className="tl-title">Il mio percorso</h3>
          <div className="tl-view">
            <ol className="tl-track">
              <li className="tl-rail" aria-hidden="true">
                <span className="tl-fill" />
              </li>
              {PROFILE.path.map((p) => (
                <li key={p.org} className="tl-item">
                  <span className="tl-dot" aria-hidden="true" />
                  <p className="tl-when">{p.when}</p>
                  <h4 className="tl-org">{p.org}</h4>
                  <pre className="tl-art" aria-hidden="true">{p.art.join('\n')}</pre>
                </li>
              ))}
            </ol>
          </div>
        </div>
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
    <section id="progetti" className="sec sec-r">
      <Label>Progetti</Label>
      <div className="sec-main">
        <h2 className="statement">
          Tre progetti di lavoro <span>Interfacce, servizi e dati per esigenze operative concrete, raccontati senza nomi di clienti.</span>
        </h2>
      </div>
      <div className="projects">
        {PROJECTS.map((p) => (
          <article key={p.id} id={p.id} className="project">
            <div className="project-pin">
              <div className="project-text">
                <h3>{p.name}</h3>
                <p className="lead">{p.lead}</p>
                <p>{p.body}</p>
                <p className="project-role">{p.role}</p>
                <Tags list={p.tags} />
              </div>
              <Diagram d={p.diagram} />
            </div>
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
          Esperienza e competenze <span>Il curriculum completo, da leggere qui o da salvare in PDF.</span>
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

/** una "copertina" in caratteri, generata: niente immagini vere */
function asciiCover(kind: 'rings' | 'waves', cols = 18, rows = 9) {
  const ramp = ' .:-=+*#';
  const out: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const u = (x - cols / 2) / (cols / 2);
      const v = ((y - rows / 2) / (rows / 2)) * 1.1;
      const f = kind === 'rings' ? 0.5 + 0.5 * Math.cos(Math.hypot(u, v) * 9) : 0.5 + 0.5 * Math.sin(u * 4 + Math.sin(v * 3) * 2.2 + v * 5);
      line += ramp[Math.min(ramp.length - 1, Math.floor(f * ramp.length))];
    }
    out.push(line);
  }
  return out.join('\n');
}

function Passioni() {
  return (
    <section id="passioni" className="sec sec-r sec-quiet">
      <Label>Passioni</Label>
      <div className="sec-main">
        <h2 className="statement">
          {PASSIONS.statement} <span>{PASSIONS.body}</span>
        </h2>
        <div className="shelf">
          <div className="shelf-row">
            <h3 className="shelf-label">Anime</h3>
            <ul className="shelf-items">
              {PASSIONS.anime.map((t) => (
                <li key={t} className="vhs">
                  <span className="vhs-window" aria-hidden="true">
                    <span className="vhs-reel" />
                    <span className="vhs-reel" />
                  </span>
                  <span className="vhs-label">{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="shelf-row">
            <h3 className="shelf-label">Musica</h3>
            <ul className="shelf-items">
              {PASSIONS.music.map((m) => (
                <li key={m.name} className="cd">
                  <span className="cd-disc" aria-hidden="true" />
                  <span className="cd-case">
                    <pre className="cd-art" aria-hidden="true">{asciiCover(m.pattern)}</pre>
                    <span className="cd-name">{m.name}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="shelf-row">
            <h3 className="shelf-label">Palestra</h3>
            <ul className="shelf-items">
              {PASSIONS.gym.map((g) => (
                <li key={g.name} className="gym">
                  <pre className="gym-art" aria-hidden="true">{g.art.join('\n')}</pre>
                  <span className="gym-name">{g.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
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
        <h2 className="big" aria-label={CONTACT.title}>
          {CONTACT.title.split(' ').map((w, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              <span className="w" aria-hidden="true" style={{ ['--rv-d' as string]: `${i * 110}ms` }}>
                {w}
              </span>
            </Fragment>
          ))}
        </h2>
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

// ora e data di chi visita (fuso del suo dispositivo), aggiornate ogni 20 secondi
const fmtTime = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
const fmtDate = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// meteo di dove si trova chi visita, senza chiedere il permesso della posizione:
// 1) posizione approssimativa dall'indirizzo IP (GeoJS, gratuito, senza chiave);
// 2) se è bloccata, la città del fuso orario del dispositivo (geocoding di Open-Meteo);
// poi il tempo attuale da Open-Meteo. In cache per 20 minuti; se tutto fallisce, niente meteo.
type Meteo = { t: number; code: number; day: boolean; at: number };
const METEO_KEY = 'v4-meteo3';
const json = (url: string, signal: AbortSignal) => fetch(url, { signal }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
type Pos = { lat: number; lon: number };
const okPos = (lat: unknown, lon: unknown): Pos | null => {
  const a = Number(lat), o = Number(lon);
  return Number.isFinite(a) && Number.isFinite(o) && Math.abs(a) <= 90 && Math.abs(o) <= 180 ? { lat: a, lon: o } : null;
};
async function visitorPos(signal: AbortSignal): Promise<Pos | null> {
  try {
    const j = await json('https://get.geojs.io/v1/ip/geo.json', signal);
    const p = okPos(j?.latitude, j?.longitude);
    if (p) return p;
  } catch {
    if (signal.aborted) return null;
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const city = tz.split('/').pop()?.replace(/_/g, ' ');
    if (!city || !tz.includes('/')) return null;
    const j = await json(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=it&name=${encodeURIComponent(city)}`, signal);
    return okPos(j?.results?.[0]?.latitude, j?.results?.[0]?.longitude);
  } catch {
    return null;
  }
}
function meteoLabel(code: number) {
  if (code === 0) return 'sereno';
  if (code <= 2) return 'poco nuvoloso';
  if (code === 3) return 'nuvoloso';
  if (code <= 48) return 'nebbia';
  if (code <= 57) return 'pioviggine';
  if (code <= 67) return 'pioggia';
  if (code <= 77) return 'neve';
  if (code <= 82) return 'rovesci';
  if (code <= 86) return 'neve';
  return 'temporale';
}
function useMeteo() {
  const [m, setM] = useState<Meteo | null>(() => {
    try {
      const c = JSON.parse(sessionStorage.getItem(METEO_KEY) || 'null') as Meteo | null;
      return c && Date.now() - c.at < 20 * 60000 ? c : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (m) return;
    const ctl = new AbortController();
    visitorPos(ctl.signal)
      .then((p) =>
        p
          ? json(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&current=temperature_2m,weather_code,is_day&timezone=auto`, ctl.signal)
          : null,
      )
      .then((j) => {
        if (!j) return;
        const t = j?.current?.temperature_2m;
        const code = j?.current?.weather_code;
        if (typeof t !== 'number' || typeof code !== 'number') return;
        const v = { t, code, day: j?.current?.is_day !== 0, at: Date.now() };
        setM(v);
        try {
          sessionStorage.setItem(METEO_KEY, JSON.stringify(v));
        } catch {
          /* niente cache: pazienza */
        }
      })
      .catch(() => {});
    return () => ctl.abort();
  }, [m]);
  return m;
}

// icona del tempo disegnata a tratto, come gli asterischi: sole o luna, nuvole, pioggia, neve, nebbia, temporale
function MeteoIcon({ code, day }: { code: number; day: boolean }) {
  const kind =
    code === 0 ? 'clear'
    : code <= 2 ? 'partly'
    : code === 3 ? 'cloud'
    : code <= 48 ? 'fog'
    : code <= 57 ? 'drizzle'
    : code <= 67 ? 'rain'
    : code <= 77 ? 'snow'
    : code <= 82 ? 'showers'
    : code <= 86 ? 'snow'
    : 'storm';
  const sun = (cx: number, cy: number, r: number) => (
    <g>
      <circle cx={cx} cy={cy} r={r} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
        return <path key={a} d={`M${cx + c * (r + 2.2)} ${cy + s * (r + 2.2)}L${cx + c * (r + 4)} ${cy + s * (r + 4)}`} />;
      })}
    </g>
  );
  const moon = (cx: number, cy: number, r: number) => <path d={`M${cx + r * 0.35} ${cy - r}a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.45}a${r * 0.8} ${r * 0.8} 0 0 1 ${-r * 0.65} ${-r * 1.45}z`} />;
  const sky = (cx: number, cy: number, r: number) => (day ? sun(cx, cy, r) : moon(cx, cy, r));
  const cloud = <path d="M7 18h10.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.2 10 4 4 0 0 0 7 18z" />;
  const cloudHigh = <path d="M7 14.5h10.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.2 6.5 4 4 0 0 0 7 14.5z" />;
  let body;
  if (kind === 'clear') body = day ? sun(12, 12, 4.5) : moon(10, 11.5, 7);
  else if (kind === 'partly') body = (<>{sky(8.5, 8, 3)}<path d="M8 20h9.5a3.2 3.2 0 0 0 .4-6.4 4.6 4.6 0 0 0-8.7-.9A3.7 3.7 0 0 0 8 20z" /></>);
  else if (kind === 'cloud') body = cloud;
  else if (kind === 'fog') body = (<><path d="M4 8h16M6 12h12M4 16h16M8 20h8" /></>);
  else if (kind === 'drizzle') body = (<>{cloudHigh}<path d="M9 18v1M13 18v1M17 18v1M11 21v.5M15 21v.5" /></>);
  else if (kind === 'rain') body = (<>{cloudHigh}<path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" /></>);
  else if (kind === 'showers') body = (<>{sky(17.5, 5.5, 2.4)}<path d="M6.5 15h9.5a3.2 3.2 0 0 0 .4-6.4 4.6 4.6 0 0 0-8.7-.9A3.7 3.7 0 0 0 6.5 15z" /><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" /></>);
  else if (kind === 'snow') body = (<>{cloudHigh}<path d="M9 17.5v3M7.7 18.2l2.6 1.6M7.7 19.8l2.6-1.6M15 17.5v3M13.7 18.2l2.6 1.6M13.7 19.8l2.6-1.6" /></>);
  else body = (<>{cloudHigh}<path d="M12.5 15l-2 3.5h3l-2 3.5" /></>);
  return (
    <svg className="meteo-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {body}
    </svg>
  );
}

function HudInfo() {
  const now = useClock();
  const m = useMeteo();
  return (
    <div className="hud-info">
      <span className="hud-time">{fmtTime.format(now)}</span>
      <span className="hud-date">{fmtDate.format(now).replace(/\./g, '')}</span>
      {m && (
        <span className="hud-meteo" title={meteoLabel(m.code)}>
          <MeteoIcon code={m.code} day={m.day} />
          <span className="sr-only">{meteoLabel(m.code)}, </span>
          {Math.round(m.t)}°
        </span>
      )}
    </div>
  );
}

// marchio: le iniziali con l'asterisco del nome che gira piano
function Logo() {
  return (
    <a className="logo" href="#top" title={`Aggiornato il ${buildLabel()}`} onClick={(e) => (e.preventDefault(), toTop())}>
      <span className="sr-only">Pierluigi Sfregola, torna all'inizio</span>
      <span aria-hidden="true">P</span>
      <svg className="logo-star" viewBox="-10 -10 20 20" aria-hidden="true">
        <path d="M0-7.5V7.5M-6.5-3.75 6.5 3.75M-6.5 3.75 6.5-3.75" />
      </svg>
      <span aria-hidden="true">S</span>
    </a>
  );
}

function Hud() {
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
  // dal menu si "cambia canale": un lampo di statico e si è nella sezione
  const jump = (id: string) => {
    setOpen(false);
    tune(id);
  };
  return (
    <header className="hud">
      <HudInfo />
      <Logo />
      <div className="hud-right" ref={menuRef}>
        <nav className="hud-nav" aria-label="Sezioni">
          {NAV.map((n) => (
            <button key={n.id} type="button" onClick={() => jump(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
        <SoundToggle />
        <button type="button" className="hud-menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          {open ? 'Chiudi' : 'Menu'}
        </button>
        {open && (
          <nav id="menu" className="menu" aria-label="Sezioni">
            {NAV.map((n) => (
              <button key={n.id} type="button" onClick={() => jump(n.id)}>
                {n.label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}

// interruttore dell'audio: solo testo
function SoundToggle() {
  const [on, setOn] = useState(soundOn);
  useEffect(() => onSound(setOn), []);
  return (
    <button type="button" className="hud-sound" aria-pressed={on} onClick={() => setSound(!on)}>
      Audio <span className="hud-sound-state">{on ? 'on' : 'off'}</span>
    </button>
  );
}

// ——— barra di avanzamento: un indicatore da monitor che si riempie scendendo ———

function Progress() {
  const ref = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<{ id: string; label: string; at: number }[]>([]);
  const [cur, setCur] = useState('');
  useEffect(() => {
    const el = ref.current!;
    const num = el.querySelector<HTMLElement>('.prog-num')!;
    let range = { a: 0, b: 1 };
    const measure = () => {
      const body = document.querySelector<HTMLElement>('.page-body');
      if (!body) return;
      const a = body.getBoundingClientRect().top + scrollY - 72;
      const b = Math.max(a + 1, document.documentElement.scrollHeight - innerHeight);
      range = { a, b };
      setMarks(
        NAV.map((n) => {
          const s = document.getElementById(n.id);
          const y = s ? s.getBoundingClientRect().top + scrollY - 72 : a;
          return { ...n, at: Math.min(1, Math.max(0, (y - range.a) / (range.b - range.a))) };
        }),
      );
    };
    let last = '';
    const upd = () => {
      const p = Math.min(1, Math.max(0, (scrollY - range.a) / (range.b - range.a)));
      el.style.setProperty('--p', p.toFixed(4));
      num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      let id = '';
      for (const n of NAV) {
        const s = document.getElementById(n.id);
        if (s && s.getBoundingClientRect().top < innerHeight * 0.45) id = n.id;
      }
      if (id !== last) setCur((last = id));
    };
    measure();
    upd();
    // le altezze cambiano quando i progetti si fissano e quando arrivano i caratteri
    const ro = new ResizeObserver(() => (measure(), upd()));
    ro.observe(document.body);
    addEventListener('scroll', upd, { passive: true });
    return () => {
      ro.disconnect();
      removeEventListener('scroll', upd);
    };
  }, []);
  return (
    <div className="prog" ref={ref}>
      <span className="prog-name" aria-hidden="true">
        {NAV.find((n) => n.id === cur)?.label ?? ''}
      </span>
      <div className="prog-track">
        <span className="prog-fill" />
        {marks.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`prog-mark${m.id === cur ? ' is-on' : ''}`}
            style={{ top: `${m.at * 100}%` }}
            aria-label={`Vai a ${m.label}`}
            onClick={() => tune(m.id)}
          />
        ))}
      </div>
      <span className="prog-num" aria-hidden="true">
        000
      </span>
    </div>
  );
}

// ——— l'indicatore del canale, come sui televisori: compare grande quando si cambia sezione ———

const CHANNELS = [...NAV.slice(0, 3), { id: 'passioni', label: 'Passioni' }, NAV[3]];

function Osd() {
  const [cur, setCur] = useState(-1);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    let last = -1;
    let t = 0;
    const upd = () => {
      let i = -1;
      CHANNELS.forEach((c, k) => {
        const s = document.getElementById(c.id);
        if (s && s.getBoundingClientRect().top < innerHeight * 0.45) i = k;
      });
      if (i === last) return;
      setCur((last = i));
      if (i < 0) return;
      setPop(true);
      clearTimeout(t);
      t = window.setTimeout(() => setPop(false), 1400);
    };
    upd();
    addEventListener('scroll', upd, { passive: true });
    return () => {
      removeEventListener('scroll', upd);
      clearTimeout(t);
    };
  }, []);
  const c = CHANNELS[cur];
  return (
    <div className={`osd${pop ? ' is-pop' : ''}${c ? '' : ' is-off'}`} aria-hidden="true">
      <span className="osd-ch">CH {String(cur + 1).padStart(2, '0')}</span>
      <span className="osd-name">{c?.label ?? ''}</span>
    </div>
  );
}

// ——— la curvatura del tubo ———

/**
 * Tutto quello che c'è sotto (pagina, barra in alto, indicatori) viene piegato come dietro un
 * vetro bombato: un filtro SVG di spostamento applicato con backdrop-filter. Il testo resta
 * testo vero (si seleziona, si legge, si indicizza); cambia solo come lo si vede.
 * Per ora solo i browser basati su Chromium lo disegnano bene; gli altri tengono il vetro piatto.
 */
const BEND = 0.022; // quanto si piega: a filo degli angoli il contenuto rientra di circa il 2%
const bendOk = () => {
  try {
    const ua = navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } };
    const chromium = !!ua.userAgentData?.brands?.some((b) => /Chromium/.test(b.brand));
    return chromium && CSS.supports('backdrop-filter', 'url(#a)') && matchMedia('(pointer: fine)').matches;
  } catch {
    return false;
  }
};

function bendMap(W: number, H: number) {
  // mappa a bassa risoluzione (il filtro la allarga): rosso = spostamento orizzontale, verde = verticale
  const w = Math.max(64, Math.round(W / 4));
  const h = Math.max(48, Math.round(H / 4));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const img = g.createImageData(w, h);
  const d = img.data;
  // spostamento massimo (agli angoli), in px: serve a scegliere la scala del filtro
  const max = BEND * 2 * (W / 2);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w) * 2 - 1;
      const y = ((j + 0.5) / h) * 2 - 1;
      const r2 = x * x + y * y;
      // ogni punto mostra quello che sta un po' più verso il bordo: il centro si gonfia,
      // le righe dritte si incurvano verso fuori come su un tubo catodico
      const dx = x * BEND * r2 * (W / 2);
      const dy = y * BEND * r2 * (H / 2) * 1.15;
      const k = (j * w + i) * 4;
      d[k] = Math.round(128 + (dx / max) * 127);
      d[k + 1] = Math.round(128 + (dy / max) * 127);
      d[k + 2] = 128;
      d[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return { url: c.toDataURL('image/png'), scale: max * 2 };
}

function Bend() {
  const [on] = useState(bendOk);
  const [map, setMap] = useState<{ url: string; scale: number; w: number; h: number } | null>(null);
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  useEffect(() => {
    if (!on) return;
    const make = () => {
      const { w, h } = viewport();
      setMap({ ...bendMap(w, h), w, h });
    };
    make();
    let t = 0;
    const resize = () => {
      clearTimeout(t);
      t = window.setTimeout(make, 150);
    };
    addEventListener('resize', resize);
    return () => {
      removeEventListener('resize', resize);
      clearTimeout(t);
    };
  }, [on]);
  // la curva arriva insieme al vetro, negli ultimi metri dello zoom
  useEffect(() => {
    if (!on || !map) return;
    const root = document.documentElement;
    let last = -1;
    const upd = () => {
      const g = Math.min(1, Math.max(0, (G.intro - 0.86) / 0.14));
      const v = Math.round(g * 40) / 40;
      if (v === last) return;
      last = v;
      disp.current?.setAttribute('scale', String(map.scale * v));
      root.classList.toggle('crt-bend', v > 0);
    };
    upd();
    addEventListener('scroll', upd, { passive: true });
    return () => {
      removeEventListener('scroll', upd);
      root.classList.remove('crt-bend');
    };
  }, [on, map]);
  if (!on || !map) return null;
  return (
    <>
      <svg className="bend-defs" width="0" height="0" aria-hidden="true">
        <filter id="crt-bend" x="0" y="0" width={map.w} height={map.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage href={map.url} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="bend" aria-hidden="true" />
    </>
  );
}

// ——— il vetro dello schermo ———

/** il bordo del tubo: un rettangolo con angoli molto tondi e lati che si gonfiano verso fuori */
function tubePath(W: number, H: number) {
  const f = Math.min(28, Math.max(12, W * 0.02));
  const l = f;
  const t = f;
  const r = W - f;
  const b = H - f * 1.35;
  const m = Math.min(W, H);
  const rx = m * 0.05; // come --tube-r
  const ry = m * 0.065;
  const bt = f * 0.9; // quanto si gonfiano sopra e sotto
  const bs = f * 0.9; // e ai lati
  const cx = W / 2;
  const cy = (t + b) / 2;
  return [
    `M${l + rx},${t}`,
    `Q${cx},${t - bt} ${r - rx},${t}`,
    `Q${r},${t} ${r},${t + ry}`,
    `Q${r + bs},${cy} ${r},${b - ry}`,
    `Q${r},${b} ${r - rx},${b}`,
    `Q${cx},${b + bt} ${l + rx},${b}`,
    `Q${l},${b} ${l},${b - ry}`,
    `Q${l - bs},${cy} ${l},${t + ry}`,
    `Q${l},${t} ${l + rx},${t}Z`,
  ].join(' ');
}

function Tube() {
  const [vp, setVp] = useState(viewport);
  useEffect(() => {
    const on = () => setVp(viewport());
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, []);
  const d = tubePath(vp.w, vp.h);
  return (
    <svg className="glass-tube" viewBox={`0 0 ${vp.w} ${vp.h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="tube-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.08" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.9" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.07" />
        </linearGradient>
        <filter id="tube-blur" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {/* la plastica intorno al vetro */}
      <path d={`M-50,-50H${vp.w + 50}V${vp.h + 50}H-50Z ${d}`} fillRule="evenodd" fill="#0c0b0a" />
      {/* ombra che il bordo getta sul vetro, poi il filo di luce sullo spigolo */}
      <path d={d} fill="none" stroke="#000" strokeOpacity="0.7" strokeWidth="18" filter="url(#tube-blur)" />
      <path d={d} fill="none" stroke="url(#tube-edge)" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Dopo lo zoom si guarda il sito "attraverso" lo schermo del portatile: cornice scura,
 * riflessi sul vetro che restano fermi mentre il contenuto scorre, trama dei subpixel e
 * luminosità non uniforme. Il tubo è bombato: angoli molto arrotondati e bordi che scuriscono.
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
      <div className="glass-scan" />
      <div className="glass-grain" />
      <div className="glass-roll" />
      <div className="glass-flicker" />
      <div className="glass-vignette" />
      <div className="glass-curve" />
      <div className="glass-sheen" />
      <div className="glass-window" />
      <div className="glass-frame">
        <Tube />
      </div>
    </div>
  );
}

// ——— app ———

export function App() {
  const [fallback, setFallback] = useState(() => !hasWebGL());
  const [active, setActive] = useState(true);
  // il 3D va a scatti: portatile in CSS (salvo chi ha chiesto di tenere il 3D)
  const slow = () => {
    try {
      if (localStorage.getItem('v4-3d') === '1') return;
    } catch {
      /* storage non disponibile */
    }
    setFallback(true);
  };
  const [vp, setVp] = useState(viewport);
  const heroRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // effetti della pagina principale (dopo che i caratteri hanno dato le misure giuste)
  useEffect(() => {
    let off = () => {};
    let live = true;
    document.fonts.ready.then(() => live && (off = initEffects(bodyRef.current!)));
    return () => {
      live = false;
      off();
    };
  }, []);

  // apertura: la camera va dal portatile allo schermo intero mentre si scorre il primo tratto
  useEffect(() => {
    const root = document.documentElement;
    const upd = () => {
      const hero = heroRef.current;
      if (!hero) return;
      const span = Math.max(1, hero.offsetHeight - innerHeight);
      const x = Math.min(1, Math.max(0, scrollY / span));
      // chi scorre senza girare la manopola accende comunque la TV
      if (scrollY > 4 && !isOn()) powerOn(false);
      G.intro = x * x * (3 - 2 * x);
      root.style.setProperty('--intro', G.intro.toFixed(4));
      // all'apertura c'è solo la TV: la barra in alto arriva quando lo schermo riempie la finestra
      root.classList.toggle('hud-off', G.intro < 0.9);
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

  return (
    <>
      <Hud />
      <Progress />
      <Osd />
      <Bend />
      <Glass />

      <div className="stage" aria-hidden="true">
        {fallback ? (
          <QuickDevice vp={vp} />
        ) : (
          <Suspense fallback={null}>
            <Stage3D active={active} onSlow={slow} />
          </Suspense>
        )}
      </div>

      <button type="button" className="knob-hint" onClick={() => powerOn(true)}>
        <span className="knob-hint-line" aria-hidden="true" />
        Accendi la TV
      </button>
      <div className="hero-wrap" ref={heroRef} id="top">
        <div className="hero">
          <h1 className="sr-only">
            {PROFILE.name}, {PROFILE.role}
          </h1>
        </div>
      </div>

      <main className="page">
        <IntroScreen vp={vp} />
        <div className="page-body" ref={bodyRef}>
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

    </>
  );
}
