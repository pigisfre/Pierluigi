import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ui, type Lang } from './content/i18n';
import { Hud } from './components/Hud';
import { SimpleMode } from './components/SimpleMode';
import { Loader } from './components/Loader';
import type { RoomId } from './content/rooms';

const Museum = lazy(() => import('./scene/Museum'));

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('museum-lang');
    if (saved === 'it' || saved === 'en') return saved;
  } catch { /* storage non disponibile */ }
  return navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const webgl = useMemo(hasWebGL, []);
  const reducedMotion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [simple, setSimple] = useState(!webgl || reducedMotion);
  const [room, setRoom] = useState<RoomId>(() => (location.hash === '#progetti' ? 'progetti' : 'atrio'));
  const t = ui[lang];

  useEffect(() => {
    history.replaceState(null, '', room === 'atrio' ? location.pathname : `#${room}`);
  }, [room]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem('museum-lang', lang); } catch { /* ignore */ }
  }, [lang]);

  return (
    <>
      {simple ? (
        <SimpleMode lang={lang} note={!webgl ? t.noWebgl : undefined} />
      ) : (
        <Suspense fallback={<Loader label={t.loading} />}>
          <Museum lang={lang} room={room} />
        </Suspense>
      )}
      <Hud
        lang={lang}
        onToggleLang={() => setLang(lang === 'it' ? 'en' : 'it')}
        simple={simple}
        canUseMuseum={webgl}
        onToggleSimple={() => setSimple(!simple)}
        room={room}
        onRoom={setRoom}
      />
    </>
  );
}
