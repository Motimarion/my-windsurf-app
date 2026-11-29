// קלט הנומרולוגיה (רשות). התאריך והשם קיימים רק בשדות הטופס עד החישוב, ואז מתאפסים.
// מה שנשמר בתהליך: שני מספרים בלבד.
import { useState } from 'react';
import type { Session } from '../types';
import { lifePathNumber, nameNumber } from '../engine/numerology';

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

export default function NumerologyCard({ session, update }: { session: Session; update: (fn: (s: Session) => Session) => void }) {
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const saved = session.numerology;

  function compute() {
    setErr(null);
    const lp = date ? lifePathNumber(date) : null;
    const nn = name.trim() ? nameNumber(name) : null;
    if (date && !lp) return setErr('התאריך לא תקין (או בעתיד).');
    if (name.trim() && !nn) return setErr('לחישוב מספר השם צריך לכתוב את השם באותיות עבריות.');
    if (!lp && !nn) return setErr('כתבו תאריך לידה, שם, או את שניהם.');
    update((s) => ({ ...s, numerology: { ...(lp ? { lifePath: lp.value } : {}), ...(nn ? { nameNumber: nn.value } : {}), at: Date.now() } }));
    // פרטיות: הפרטים האישיים לא נשמרים — מנקים את השדות מיד אחרי החישוב
    setDate('');
    setName('');
  }

  function clear() {
    update((s) => {
      const { numerology: _n, ...rest } = s;
      void _n;
      return rest as Session;
    });
  }

  return (
    <div className="card">
      <h2>נומרולוגיה (רשות)</h2>
      <p className="small muted" style={{ marginTop: 0 }}>
        מסורת בלבד, בלי תמיכה מחקרית. היא לא משפיעה על אף ציון. <strong>התאריך והשם לא נשמרים:</strong> הם משמשים לחישוב
        אחד בדפדפן ונמחקים, ונשמרים רק שני מספרים.
      </p>
      {saved ? (
        <div className="row spread">
          <span className="small">
            נשמר: {saved.lifePath ? `מספר שביל חיים ${saved.lifePath}` : ''}
            {saved.lifePath && saved.nameNumber ? ' · ' : ''}
            {saved.nameNumber ? `מספר שם ${saved.nameNumber}` : ''}
          </span>
          <button className="btn sm danger" onClick={clear}>
            מחיקת המספרים
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-2">
            <label className="stack" style={{ display: 'block' }}>
              <span className="small">תאריך לידה</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={field} autoComplete="off" />
            </label>
            <label className="stack" style={{ display: 'block' }}>
              <span className="small">שם (באותיות עבריות)</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} style={field} autoComplete="off" placeholder="למשל: דנה" />
            </label>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn primary" onClick={compute}>
              חישוב ושמירת המספרים בלבד
            </button>
          </div>
          {err && (
            <div className="notice warn small" role="alert" style={{ marginTop: 8 }}>
              {err}
            </div>
          )}
        </>
      )}
    </div>
  );
}
