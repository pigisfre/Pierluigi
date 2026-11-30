import { useEffect, useState } from 'react';
import { ui, type Lang } from '../content/i18n';

type Props = {
  lang: Lang;
  onToggleLang: () => void;
  simple: boolean;
  canUseMuseum: boolean;
  onToggleSimple: () => void;
};

function useBariClock() {
  const fmt = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setTime(fmt()), 15000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export function Hud({ lang, onToggleLang, simple, canUseMuseum, onToggleSimple }: Props) {
  const t = ui[lang];
  const time = useBariClock();
  return (
    <>
      <header className="hud hud-top">
        <a className="brand" href="./" aria-label="PS / CV">
          <span className="brand-mark">PS<span>/</span>CV</span> <small className="label">{t.title}</small>
        </a>
        <div className="hud-right">
          <span className="clock label">BARI {time}</span>
          <button type="button" className="chip label" onClick={onToggleLang}>{t.switchLang}</button>
          <button type="button" className="chip label" disabled title={t.soundSoon}>{t.sound}</button>
        </div>
      </header>

      <div className="hud hud-bottom">
        <p className="building"><strong className="label">{t.building}</strong> — {t.buildingNote}</p>
        {canUseMuseum && (
          <button type="button" className="chip label" onClick={onToggleSimple}>
            {simple ? t.museumMode : t.simpleMode}
          </button>
        )}
      </div>

      {/* Linguetta CV sempre visibile: per ora porta al curriculum del sito v1 */}
      <a className="cv-tab" href="../#curriculum">
        <span>{t.cv}</span>
      </a>
    </>
  );
}
