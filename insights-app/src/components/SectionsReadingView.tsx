import type { HwSection } from '../engine/graphologyReading';

/** דוח בנוסח המקובל: כותרת לכל פרק, פרטים בנוסח "תווית: ערך", פסקאות ותבליטים. משמש לגרפולוגיה ולשאר הדוחות. */
export default function SectionsReadingView({ sections, small }: { sections: HwSection[]; small?: boolean }) {
  const cls = small ? 'small' : undefined;
  return (
    <div className="sections-reading">
      {sections.map((s) => (
        <section key={s.title}>
          <h4 style={{ margin: '12px 0 4px' }}>{s.title}</h4>
          {(s.details ?? []).map((d) => (
            <p key={d.label} className={cls} style={{ margin: '2px 0' }}>
              <strong>{d.label}:</strong> {d.value}
            </p>
          ))}
          {(s.paragraphs ?? []).map((p, i) => (
            <p key={i} className={cls} style={{ margin: '4px 0' }}>
              {p}
            </p>
          ))}
          {s.bullets && s.bullets.length > 0 && (
            <ul className={cls} style={{ margin: '4px 0', paddingInlineStart: 18 }}>
              {s.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
