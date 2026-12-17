// אפליקציית הסטודנטים (VITE_AUDIENCE=1): רק קלט ותוצאה.
// אין הוראות, בדיקות איכות, סימון תצפיות או תחנת AI על המסך. כל ההגדרות קבועות בקוד; הסטודנט בוחר רק איך להכניס כל קלט.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChannelId, ImageRecord, Session } from '../types';
import { go, useRoute } from '../router';
import { useSession } from '../useSession';
import { listSessions, saveSession, uid } from '../storage/db';
import { requestPersistentStorage } from '../storage/progress';
import { CHANNELS } from '../data/channels';
import { MINI_IPIP, RIASEC_ITEMS } from '../data/questionnaires';
import { COMM_ITEMS } from '../data/communication';
import { progress } from '../engine/scoring';
import { useObjectUrls } from '../useObjectUrls';
import PalmCamera from '../components/PalmCamera';
import Quest from '../screens/Quest';
import ReportView from '../screens/ReportView';
import { addImage, removeImage, usePending, waitForIdle } from './background';

type Update = (fn: (s: Session) => Session) => void;

export const STUDENT_DISCLAIMER =
  'להתנסות ולשיחה בלבד, לא אבחון. השאלונים מבוססים מחקרית; הקריאה בכף היד, בכתב ובציורים נשענת על מסורות פרשנות.';

// ---------- פתיחה ----------
function StudentHome() {
  const [last, setLast] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    listSessions()
      .then((all) => setLast(all.filter((s) => !s.isDemo).sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null))
      .catch(() => undefined);
  }, []);

  async function start() {
    setBusy(true);
    void requestPersistentStorage();
    const id = uid();
    const now = Date.now();
    const s: Session = {
      id,
      label: `תהליך ${new Date(now).toLocaleDateString('he-IL')}`,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      // לחיצה על "מתחילים" אחרי שורת ההבהרה היא האישור באפליקציית הסטודנטים
      consent: { version: 'students-1', acceptedAt: now, items: ['students-start'] },
      ipip: {},
      riasec: {},
      observations: {},
    };
    await saveSession(s);
    go({ name: 'hub', id });
  }

  return (
    <section className="hero student-home">
      <h1 style={{ marginTop: 0, marginBottom: 4 }}>כירופולוגיה</h1>
      <p className="hero-tagline">קריאה בכף יד, ציור וכתב יד</p>
      <p className="disclaimer-once" role="note">
        {STUDENT_DISCLAIMER}
      </p>
      <div className="row" style={{ marginTop: 18 }}>
        <button className="btn primary" onClick={start} disabled={busy}>
          מתחילים
        </button>
        {last && (
          <button className="btn" onClick={() => go({ name: last.analyzedAt ? 'report' : 'hub', id: last.id })}>
            המשך מאיפה שעצרתי
          </button>
        )}
      </div>
    </section>
  );
}

// ---------- קלט תמונה אחד ----------
function ImageInput({
  session,
  channel,
  img,
  update,
  reloadImages,
}: {
  session: Session;
  channel: ChannelId;
  img: ImageRecord | undefined;
  update: Update;
  reloadImages: () => Promise<unknown>;
}) {
  const def = CHANNELS.find((c) => c.id === channel)!;
  const isPalm = def.kind === 'palm';
  const busy = usePending(channel);
  const [live, setLive] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const items = useMemo(() => (img ? [{ key: 'img' as const, blob: img.blob }] : []), [img]);
  const url = useObjectUrls(items).img;

  async function take(blob: Blob | undefined, note?: string) {
    if (!blob || busy) return;
    setErr(null);
    setErr(await addImage(session, channel, blob, update, reloadImages, note));
  }
  function onFile(input: HTMLInputElement) {
    const f = input.files?.[0];
    input.value = '';
    void take(f);
  }

  return (
    <div className="input-row">
      <div className="input-thumb" aria-hidden>
        {url ? <img src={url} alt="" /> : <span>{def.icon}</span>}
      </div>
      <div className="input-main">
        <div className="row spread">
          <strong>{def.kind === 'palm' ? def.short : def.title.replace('דוגמת ', '').replace(' בעברית', '')}</strong>
          {busy ? <span className="badge">רגע…</span> : img ? <span className="badge ok">✓</span> : null}
        </div>
        <div className="chips" style={{ marginTop: 6 }}>
          {isPalm && (
            <button className="chip" disabled={busy} onClick={() => setLive(true)}>
              סריקה חיה
            </button>
          )}
          <label className={`chip file-btn ${busy ? 'is-disabled' : ''}`}>
            צילום
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy} onChange={(e) => onFile(e.currentTarget)} />
          </label>
          <label className={`chip file-btn ${busy ? 'is-disabled' : ''}`}>
            העלאה
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => onFile(e.currentTarget)} />
          </label>
          {img && !busy && (
            <button className="chip" onClick={() => void removeImage(session.id, channel, update, reloadImages)} aria-label={`מחיקת ${def.short}`}>
              מחיקה
            </button>
          )}
        </div>
        {err && (
          <p className="tiny" role="alert" style={{ color: 'var(--fail)', margin: '6px 0 0' }}>
            {err}
          </p>
        )}
      </div>
      {live && (
        <PalmCamera
          hand={channel === 'palmRight' ? 'right' : 'left'}
          onClose={() => setLive(false)}
          onCapture={(blob, note) => {
            setLive(false);
            void take(blob, note);
          }}
        />
      )}
    </div>
  );
}

// ---------- מסך הקלטים ----------
const QUESTS = [
  { which: 'ipip' as const, label: 'שאלון אישיות', icon: '◐', items: MINI_IPIP },
  { which: 'riasec' as const, label: 'שאלון תחומי עניין', icon: '⬡', items: RIASEC_ITEMS },
  { which: 'comm' as const, label: 'שאלון תקשורת', icon: '◇', items: COMM_ITEMS },
];

function Inputs({
  session,
  images,
  update,
  reloadImages,
}: {
  session: Session;
  images: ImageRecord[];
  update: Update;
  reloadImages: () => Promise<unknown>;
}) {
  return (
    <>
      <div className="card">
        {CHANNELS.map((c) => (
          <ImageInput key={c.id} session={session} channel={c.id} img={images.find((i) => i.channel === c.id)} update={update} reloadImages={reloadImages} />
        ))}
      </div>
      <div className="card">
        {QUESTS.map((q) => {
          const p = progress(q.items, session[q.which] ?? {});
          const done = p.done === p.total;
          return (
            <div className="input-row" key={q.which}>
              <div className="input-thumb" aria-hidden>
                <span>{q.icon}</span>
              </div>
              <div className="input-main">
                <div className="row spread">
                  <strong>{q.label}</strong>
                  {done ? <span className="badge ok">✓</span> : p.done > 0 ? <span className="badge">{p.done}/{p.total}</span> : null}
                </div>
                <div className="chips" style={{ marginTop: 6 }}>
                  <button className="chip" onClick={() => go({ name: 'quest', id: session.id, which: q.which })}>
                    {done ? 'עריכה' : p.done > 0 ? 'המשך' : 'מילוי'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
        <button className="btn primary lg" onClick={() => go({ name: 'analyze', id: session.id })}>
          הפקת הדוח
        </button>
      </div>
    </>
  );
}

// ---------- הכנת הדוח: מחכה לעבודות ברקע ועובר לדוח ----------
function Working({ session, update }: { session: Session; update: Update }) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void waitForIdle().then(() => {
      update((s) => ({ ...s, analyzedAt: Date.now() }));
      window.location.replace(`#/s/${session.id}/report`);
    });
  }, [session.id, update]);
  return (
    <div className="card" style={{ textAlign: 'center', padding: '48px 16px' }} aria-live="polite">
      <div className="spinner" aria-hidden />
      <p style={{ marginTop: 16 }}>מכין את הדוח…</p>
    </div>
  );
}

function StudentSession({ id, toast }: { id: string; toast: (m: string) => void }) {
  const route = useRoute();
  const { session, images, update, reloadImages, error } = useSession(id);
  if (error) return <div className="notice warn">{error}</div>;
  if (session === undefined) return <p className="muted">טוען…</p>;
  if (session === null) {
    return (
      <div className="card">
        <button className="btn primary" onClick={() => go({ name: 'home' })}>
          מתחילים מחדש
        </button>
      </div>
    );
  }
  switch (route.name) {
    case 'quest':
      return <Quest key={route.which} session={session} images={images} which={route.which} update={update} />;
    case 'analyze':
      return <Working session={session} update={update} />;
    case 'report':
      return session.analyzedAt ? (
        <ReportView session={session} images={images} toast={toast} update={update} />
      ) : (
        <Working session={session} update={update} />
      );
    default:
      return <Inputs session={session} images={images} update={update} reloadImages={reloadImages} />;
  }
}

export default function StudentApp() {
  const route = useRoute();
  const [msg, setMsg] = useState<string | null>(null);
  const toast = useCallback((m: string) => setMsg(m), []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  const sessionId = 'id' in route ? route.id : null;

  return (
    <>
      <header className="app-header no-print">
        <button className="brand" onClick={() => go({ name: 'home' })} aria-label="מסך הבית">
          <span className="brand-mark" aria-hidden>
            ◈
          </span>
          <span>כירופולוגיה</span>
        </button>
        {sessionId && route.name !== 'hub' && (
          <button className="btn ghost sm" onClick={() => go({ name: 'hub', id: sessionId })}>
            → לקלטים
          </button>
        )}
      </header>
      <main className="container">
        {sessionId ? <StudentSession key={sessionId} id={sessionId} toast={toast} /> : <StudentHome />}
      </main>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
