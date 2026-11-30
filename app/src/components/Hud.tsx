import { useEffect, useState } from 'react';
import { ui, type Lang } from '../content/i18n';
import type { RoomId } from '../content/rooms';

type Props = {
  lang: Lang;
  onToggleLang: () => void;
  simple: boolean;
  canUseMuseum: boolean;
  onToggleSimple: () => void;
  room: RoomId;
  onRoom: (r: RoomId) => void;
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

export function Hud({ lang, onToggleLang, simple, canUseMuseum, onToggleSimple, room, onRoom }: Props) {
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
        {canUseMuseum && !simple && (
          <nav className="rooms" aria-label={t.map}>
            <button type="button" className="chip label" aria-pressed={room === 'atrio'} onClick={() => onRoom('atrio')}>{t.roomLobby}</button>
            <button type="button" className="chip label" aria-pressed={room === 'progetti'} onClick={() => onRoom('progetti')}>{t.roomProjects}</button>
          </nav>
        )}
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
