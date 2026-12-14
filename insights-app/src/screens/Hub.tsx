import type { ImageRecord, Session } from '../types';
import StepNav, { stepList } from '../components/StepNav';
import { go } from '../router';
import PersonalDetailsCard from '../components/PersonalDetailsCard';
import { IS_AUDIENCE } from '../edition';

const STATE_TEXT = { done: 'הושלם', partial: 'בתהליך', todo: 'טרם התחיל' } as const;
const STATE_BADGE = { done: 'ok', partial: 'warn', todo: '' } as const;

export default function Hub({ session, images, update }: { session: Session; images: ImageRecord[]; update: (fn: (s: Session) => Session) => void }) {
  const steps = stepList(session, images);
  const QUEST_KEYS = ['ipip', 'riasec', 'comm'];
  const questDone = steps.filter((s) => QUEST_KEYS.includes(s.key)).every((s) => s.state === 'done');
  const channels = steps.slice(0, 5);
  const quests = steps.filter((s) => QUEST_KEYS.includes(s.key));

  return (
    <>
      <StepNav session={session} images={images} active="hub" />
      <div className="row spread" style={{ marginBottom: 8 }}>
        <div>
          <h1 style={{ marginBottom: 0 }}>{session.label}</h1>
          {session.isDemo && <span className="badge warn">נתוני הדגמה סינתטיים</span>}
          {session.isDemo && !IS_AUDIENCE && (
            <button className="btn ghost sm" onClick={() => go({ name: 'learn' })}>
              מה קורה בכל תחנה? מצב למידה ←
            </button>
          )}
        </div>
      </div>

      <PersonalDetailsCard session={session} update={update} />

      <div className="card">
        <h2>שאלונים</h2>
        <p className="small muted">הציונים וסגנון התקשורת בדוח מחושבים מהשאלונים בלבד. ההתקדמות נשמרת אוטומטית.</p>
        <div className="grid grid-2">
          {quests.map((st) => (
            <button key={st.key} className="card flat" style={{ textAlign: 'start', cursor: 'pointer', margin: 0, font: 'inherit', color: 'inherit' }} onClick={() => go(st.route)}>
              <div className="row spread">
                <strong>
                  {st.icon} {({ ipip: 'שאלון אישיות — Mini-IPIP (20 פריטים)', riasec: 'נטיות תעסוקתיות — RIASEC (30 פריטים)', comm: 'סגנון תקשורת — 16 פריטים' } as Record<string, string>)[st.key]}
                </strong>
                <span className={`badge ${STATE_BADGE[st.state]}`}>{STATE_TEXT[st.state]}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>תמונות (רשות)</h2>
        <p className="small muted">כל ערוץ כולל הוראות צילום ובדיקת איכות. אפשר לדלג על כל ערוץ.</p>
        <div className="grid grid-3">
          {channels.map((st) => (
            <button key={st.key} className="card flat" style={{ textAlign: 'start', cursor: 'pointer', margin: 0, font: 'inherit', color: 'inherit' }} onClick={() => go(st.route)}>
              <div style={{ fontSize: 28 }} aria-hidden>
                {st.icon}
              </div>
              <div className="row spread">
                <strong>{st.label}</strong>
                <span className={`badge ${STATE_BADGE[st.state]}`}>{STATE_TEXT[st.state]}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row spread">
          <div>
            <h2 style={{ marginBottom: 4 }}>הפקת הדוח</h2>
            <p className="small muted" style={{ margin: 0 }}>
              {questDone ? 'השאלונים הושלמו — אפשר להריץ ניתוח.' : 'אפשר להריץ ניתוח גם עם נתונים חלקיים; סולמות חסרים יסומנו.'}
            </p>
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => go({ name: 'analyze', id: session.id })}>
              הרצת ניתוח
            </button>
            {session.analyzedAt && (
              <button className="btn" onClick={() => go({ name: 'report', id: session.id })}>
                לדוח האחרון
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
