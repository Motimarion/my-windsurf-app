import { useMemo } from 'react';
import type { Report } from '../types';
import { personPortrait } from '../engine/portrait';

const ICON: Record<string, string> = {
  self: '◐',
  talk: '✦',
  interests: '◇',
  palm: '✋',
  handwriting: '✎',
  drawings: '❦',
  thread: '∞',
};

/** דיוקן אישי: כל הערוצים בקול אחד, בראש הדוח. */
export default function PortraitCard({ report }: { report: Report }) {
  const p = useMemo(() => personPortrait(report), [report]);
  return (
    <section className="portrait" aria-label="דיוקן אישי">
      <p className="portrait-kicker">דיוקן אישי</p>
      <p className="portrait-headline">{p.headline}</p>
      <div className="portrait-grid">
        {p.parts.map((x) => (
          <article key={x.id} className={`portrait-part portrait-${x.id}`}>
            <h3>
              <span aria-hidden="true" className="portrait-icon">
                {ICON[x.id]}
              </span>
              {x.title}
            </h3>
            <p>{x.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
