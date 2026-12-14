import type { PalmReading } from '../engine/palmReading';

/** הקריאה בכף היד בנוסח המקובל: כותרת לכל סעיף, תווית מודגשת לכל קו וגבעה, ותמונה כללית בסוף. */
export default function PalmReadingView({ reading, small }: { reading: PalmReading; small?: boolean }) {
  const cls = small ? 'small' : undefined;
  return (
    <div className="palm-reading">
      {reading.sections.map((s) => (
        <section key={s.title}>
          <h4 style={{ margin: '12px 0 4px' }}>{s.title}</h4>
          {s.intro && (
            <p className={cls} style={{ margin: '4px 0' }}>
              {s.intro}
            </p>
          )}
          {s.items.map((i) => (
            <p key={i.label} className={cls} style={{ margin: '4px 0' }}>
              <strong>{i.label}</strong>
              {i.where ? ` (${i.where})` : ''}
              {i.where ? ': ' : ''}
              {!i.where && <strong>:</strong>} {i.text}
            </p>
          ))}
        </section>
      ))}
      {reading.summary && (
        <section>
          <h4 style={{ margin: '12px 0 4px' }}>התמונה הכללית</h4>
          <p className={cls} style={{ margin: '4px 0' }}>
            {reading.summary}
          </p>
        </section>
      )}
    </div>
  );
}
