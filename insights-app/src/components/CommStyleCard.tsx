// סעיף "סגנון תקשורת" בדוח: תרשים ארבעה רבעים ותיאור הסגנון כנטייה.
// צבעים מפורשים בתוך ה־SVG (ולא משתני CSS) כדי שייצוא ה־PDF יציג אותם נכון.
import type { CommResult } from '../engine/communication';
import { COMM_AXIS_NAMES, COMM_STYLES, type CommStyle } from '../data/communication';

const BAND = { low: 'נמוך', mid: 'בינוני', high: 'גבוה' } as const;

/** מיקום כל סגנון ברבע שלו (x: אסרטיביות משמאל לימין, y: היענות מלמטה למעלה). */
const QUAD: Record<CommStyle, { x: number; y: number }> = {
  analyzer: { x: 0, y: 1 },
  driver: { x: 1, y: 1 },
  supporter: { x: 0, y: 0 },
  promoter: { x: 1, y: 0 },
};

function Quadrant({ result }: { result: CommResult }) {
  const S = 260;
  const pad = 30;
  const inner = S - pad * 2;
  const as = result.axes.find((a) => a.key === 'AS')!.mean!;
  const rs = result.axes.find((a) => a.key === 'RS')!.mean!;
  // ציר x: אסרטיביות 1 → 5 משמאל לימין; ציר y: היענות 1 (למטה) → 5 (למעלה)
  const px = pad + ((as - 1) / 4) * inner;
  const py = pad + (1 - (rs - 1) / 4) * inner;
  const half = inner / 2;
  return (
    <svg
      viewBox={`0 0 ${S} ${S}`}
      width="100%"
      style={{ maxWidth: 300, display: 'block', margin: '0 auto', direction: 'ltr' }}
      role="img"
      aria-label={`תרשים סגנון תקשורת: אסרטיביות ${as.toFixed(2)}, היענות רגשית ${rs.toFixed(2)}, סגנון ${COMM_STYLES[result.style].name}`}
    >
      {(Object.keys(QUAD) as CommStyle[]).map((k) => {
        const q = QUAD[k];
        const on = k === result.style;
        const blend = result.blend.includes(k);
        return (
          <g key={k}>
            <rect
              x={pad + q.x * half}
              y={pad + q.y * half}
              width={half}
              height={half}
              fill={on ? '#4f8a8f' : blend ? '#a9c9cb' : '#eef0ef'}
              fillOpacity={on ? 0.35 : blend ? 0.35 : 1}
              stroke="#9aa0aa"
              strokeOpacity={0.5}
            />
            {/* השם בקצה החיצוני של הרבע, כדי שנקודת התוצאה לא תסתיר אותו */}
            <text
              x={pad + q.x * half + half / 2}
              y={q.y === 0 ? pad + 20 : pad + inner - 14}
              textAnchor="middle"
              fontSize="15"
              fontWeight={on ? 700 : 400}
              fill="#3b4254"
            >
              {COMM_STYLES[k].name}
            </text>
          </g>
        );
      })}
      <circle cx={px} cy={py} r={7} fill="#2f5d62" stroke="#ffffff" strokeWidth={2} />
      {/* תוויות בקצוות הצירים, בלי חיצים — כך הכיוון לא מתהפך בעברית */}
      <text x={pad} y={S - 8} textAnchor="start" fontSize="10" fill="#6b7180">
        שואל/ת
      </text>
      <text x={S / 2} y={S - 8} textAnchor="middle" fontSize="10" fontWeight={700} fill="#6b7180">
        אסרטיביות
      </text>
      <text x={S - pad} y={S - 8} textAnchor="end" fontSize="10" fill="#6b7180">
        מוביל/ה
      </text>
      <text x={14} y={pad + 4} textAnchor="end" fontSize="10" fill="#6b7180" transform={`rotate(-90 14 ${pad + 4})`}>
        מבטא/ת
      </text>
      <text x={14} y={S / 2} textAnchor="middle" fontSize="10" fontWeight={700} fill="#6b7180" transform={`rotate(-90 14 ${S / 2})`}>
        היענות רגשית
      </text>
      <text x={14} y={S - pad - 4} textAnchor="start" fontSize="10" fill="#6b7180" transform={`rotate(-90 14 ${S - pad - 4})`}>
        מאופק/ת
      </text>
    </svg>
  );
}

export default function CommStyleCard({ result }: { result: CommResult | null }) {
  if (!result) {
    return <div className="card muted small">שאלון התקשורת לא הושלם, ולכן לא חושב סגנון. לא משלימים ולא מנחשים.</div>;
  }
  const def = COMM_STYLES[result.style];
  return (
    <div className="card">
      <p className="tiny muted" style={{ marginTop: 0 }}>
        <span className="badge layer-questionnaire">נתוני שאלון</span> מחושב בקוד משאלון התקשורת בלבד — לא מהתמונות ולא מהשאלונים
        האחרים. פריטי הדגמה שלא תוקפו.
      </p>
      <div className="grid grid-2" style={{ alignItems: 'center' }}>
        <Quadrant result={result} />
        <div>
          <div className="small muted">הסגנון שעולה מהתשובות</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 700 }}>{def.name}</div>
          {result.nearMidpoint && (
            <div className="notice small" style={{ margin: '6px 0' }}>
              התוצאה קרובה לאמצע הסולם, ולכן זה <strong>שילוב</strong>
              {result.blend.length ? ` עם ${result.blend.map((b) => COMM_STYLES[b].name).join(' ו־')}` : ''}, לא סגנון חד.
            </div>
          )}
          <table>
            <tbody>
              {result.axes.map((a) => (
                <tr key={a.key}>
                  <td className="small">{COMM_AXIS_NAMES[a.key].name}</td>
                  <td className="small">{a.mean?.toFixed(2)}</td>
                  <td className="small">{a.band ? BAND[a.band] : '—'}</td>
                  <td className="tiny muted">
                    {COMM_AXIS_NAMES[a.key].low} ↔ {COMM_AXIS_NAMES[a.key].high}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="small" style={{ margin: '10px 0 0', paddingInlineStart: 18 }}>
        <li>
          <strong>נטייה:</strong> {def.tendency}
        </li>
        <li>
          <strong>מה בדרך כלל עוזר בתקשורת:</strong> {def.helps}
        </li>
        <li>
          <strong>לשים לב:</strong> {def.watch}
        </li>
      </ul>
      <p className="tiny muted" style={{ margin: '8px 0 0' }}>
        סגנון הוא העדפה שמשתנה לפי מצב, תפקיד ואנשים. הוא לא קובע יכולת, לא מתאים לגיוס או להשמה, ולא מחליף שיחה.
      </p>
    </div>
  );
}
