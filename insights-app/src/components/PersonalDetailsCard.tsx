// פרטים אישיים (רשות): נשמרים במכשיר עם כל שינוי, ומופיעים בראש הדוח.
import type { Personal, Session } from '../types';
import { GENDERS, ageAt } from '../data/personal';
import { radioKeys, rovingIndex } from './ui';

const field = {
  width: '100%',
  minHeight: 44,
  borderRadius: 10,
  border: '1px solid var(--line)',
  padding: '0 12px',
  background: 'var(--surface)',
  color: 'var(--ink)',
  font: 'inherit',
} as const;

export default function PersonalDetailsCard({ session, update }: { session: Session; update: (fn: (s: Session) => Session) => void }) {
  const p = session.personal ?? {};
  const age = ageAt(p.birthDate, new Date());
  const today = new Date().toISOString().slice(0, 10);

  function set<K extends keyof Personal>(key: K, value: Personal[K] | undefined) {
    update((s) => {
      const next: Personal = { ...(s.personal ?? {}) };
      if (value === undefined || value === '') delete next[key];
      else next[key] = value;
      const { personal: _old, ...rest } = s;
      void _old;
      return Object.keys(next).length ? { ...rest, personal: next } : (rest as Session);
    });
  }

  function clearAll() {
    update((s) => {
      const { personal: _old, ...rest } = s;
      void _old;
      return rest as Session;
    });
  }

  const hasAny = Object.keys(p).length > 0;

  return (
    <div className="card">
      <div className="row spread">
        <h2 style={{ margin: 0 }}>פרטים אישיים (רשות)</h2>
        {hasAny && (
          <button className="btn sm danger" onClick={clearAll}>
            מחיקת הפרטים
          </button>
        )}
      </div>
      <p className="small muted">
        מופיעים בראש הדוח ובקובץ ה־PDF. נשמרים במכשיר הזה בלבד, לא נשלחים למודל AI, ולא משפיעים על אף ציון או פרשנות.
        נמחקים יחד עם התהליך.
      </p>
      <div className="grid grid-2">
        <label className="stack" style={{ display: 'block' }}>
          <span className="small">שם מלא</span>
          <input
            value={p.fullName ?? ''}
            onChange={(e) => set('fullName', e.target.value)}
            maxLength={80}
            style={field}
            autoComplete="name"
          />
        </label>
        <label className="stack" style={{ display: 'block' }}>
          <span className="small">תאריך לידה</span>
          <input type="date" value={p.birthDate ?? ''} max={today} min="1900-01-01" onChange={(e) => set('birthDate', e.target.value)} style={field} />
        </label>
        <label className="stack" style={{ display: 'block' }}>
          <span className="small">עיסוק או תחום לימודים</span>
          <input
            value={p.occupation ?? ''}
            onChange={(e) => set('occupation', e.target.value)}
            maxLength={80}
            style={field}
            placeholder="למשל: מורה למדעים, סטודנט לחינוך"
          />
        </label>
        <div>
          <span className="small" id="gender-label">
            מגדר
          </span>
          <div className="chips" style={{ marginTop: 6 }} role="radiogroup" aria-labelledby="gender-label" onKeyDown={radioKeys}>
            {GENDERS.map((g, i) => (
              <button
                key={g}
                className={`chip ${p.gender === g ? 'on' : ''}`}
                role="radio"
                aria-checked={p.gender === g}
                tabIndex={rovingIndex(i, GENDERS.indexOf(p.gender ?? ('' as never)))}
                onClick={() => set('gender', p.gender === g ? undefined : g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>
      {age !== null && age < 18 && (
        <div className="notice warn small" role="alert" style={{ marginTop: 10 }}>
          לפי תאריך הלידה הגיל הוא {age}. המערכת מיועדת לבגירים בני 18 ומעלה בלבד.
        </div>
      )}
    </div>
  );
}
