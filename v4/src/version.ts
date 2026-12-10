// Se il browser ha in cache una versione vecchia della pagina, passa a quella nuova.
declare const __BUILD__: string;
export const BUILD = __BUILD__;

export function buildLabel() {
  const d = new Date(BUILD);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export async function ensureLatest() {
  if (import.meta.env.DEV) return;
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const { build } = (await r.json()) as { build: string };
    const url = new URL(location.href);
    if (build !== BUILD && url.searchParams.get('v') !== build) {
      url.searchParams.set('v', build);
      location.replace(url.toString());
    }
  } catch {
    /* offline o rete lenta: si resta su questa versione */
  }
}
