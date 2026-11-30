import { rooms } from '../content/rooms';
import { ui, type Lang } from '../content/i18n';

export function SimpleMode({ lang, note }: { lang: Lang; note?: string }) {
  const t = ui[lang];
  return (
    <main className="simple">
      <p className="eyebrow">{t.subtitle}</p>
      <h1>{t.title}<em>.</em></h1>
      <p className="lead">{note ?? t.simpleIntro}</p>
      <ol className="plan">
        {rooms.map((r) => (
          <li key={r.id} id={r.id}>
            <span className="num">{r.number}</span>
            <div>
              <h2>{r.name[lang]}</h2>
              <p>{r.summary[lang]}</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
