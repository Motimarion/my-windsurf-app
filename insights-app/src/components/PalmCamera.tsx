// סריקה חיה של כף היד (מתוך palm-camera, עם שינוי אחד: הבדיקות לא חוסמות).
//
// חובה (קל לעמוד בהן): זוהתה יד · כל כף היד והאצבעות בתוך המסגרת · התמונה לא מטושטשת.
// רשות (הנחיה בלבד): פנים כף היד · גודל · יד שטוחה · יציבות · אור.
// צילום אוטומטי: כשהכול עובר; או אחרי 8 שניות כשבדיקות החובה עוברות; ובכל מקרה אחרי 15 שניות.
// כפתור "צילום עכשיו" זמין תמיד. הכול במכשיר: הווידאו לא נשמר ולא נשלח.
import { useEffect, useRef, useState } from 'react';
import { detectHand, geometry, loadHands, palmFacing, TH, type Landmark } from '../engine/handGeometry';
import { laplacianVariance, meanStd, toGray } from '../engine/imageAnalysis';

const SOFT_AFTER_MS = 8000;
const HARD_AFTER_MS = 15000;

interface Check {
  id: string;
  label: string;
  ok: boolean | null; // null = לא נבדק
  must: boolean;
  tip: string;
}

interface Props {
  hand: 'right' | 'left';
  onCapture: (blob: Blob, note?: string) => void;
  onClose: () => void;
}

const inside = (p: Landmark, m = 0.01) => p.x > m && p.x < 1 - m && p.y > m && p.y < 1 - m;

export default function PalmCamera({ hand, onCapture, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [checks, setChecks] = useState<Check[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [model, setModel] = useState<'loading' | 'ok' | 'none'>('loading');
  const [left, setLeft] = useState(HARD_AFTER_MS);
  const done = useRef(false);
  const captureRef = useRef<((note?: string) => void) | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    const t0 = Date.now();
    let mustSince = 0;
    let allSince = 0;
    let prev: Landmark[] | null = null;
    let modelOk = false;

    const capture = (note?: string) => {
      if (done.current || !video.current) return;
      done.current = true;
      const v = video.current;
      const c = document.createElement('canvas');
      const s = Math.min(1, 3200 / Math.max(v.videoWidth, v.videoHeight));
      c.width = Math.round(v.videoWidth * s);
      c.height = Math.round(v.videoHeight * s);
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob((b) => b && onCapture(b, note), 'image/jpeg', 0.92);
    };
    captureRef.current = capture;

    const tick = async () => {
      if (stopped || done.current) return;
      const v = video.current;
      const elapsed = Date.now() - t0;
      setLeft(Math.max(0, HARD_AFTER_MS - elapsed));
      if (elapsed >= HARD_AFTER_MS) return capture('הצילום נלקח אוטומטית אחרי 15 שניות, לפני שכל הבדיקות עברו. איכות הצילום עשויה להיות נמוכה יותר, והניתוח ימשיך בכל זאת.');
      if (v && v.videoWidth) {
        const s = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(v.videoWidth * s);
        c.height = Math.round(v.videoHeight * s);
        const x = c.getContext('2d')!;
        x.drawImage(v, 0, 0, c.width, c.height);
        const g = toGray(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        const { mean } = meanStd(g);
        const sharp = laplacianVariance(g);
        let lm: Landmark[] | undefined;
        let tilt: number | null = null;
        if (modelOk) {
          try {
            const r = await detectHand(c, 4000);
            lm = r.multiHandLandmarks?.[0];
            tilt = geometry(r)?.tiltDeg ?? null;
          } catch {
            /* ממשיכים בלי נקודות */
          }
        }
        const xs = lm?.map((p) => p.x) ?? [];
        const ys = lm?.map((p) => p.y) ?? [];
        const span = lm ? Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) : 0;
        const moved = lm && prev ? Math.max(...lm.map((p, i) => Math.hypot(p.x - prev![i].x, p.y - prev![i].y))) : 1;
        prev = lm ?? null;
        const list: Check[] = [
          { id: 'hand', label: 'זוהתה כף יד', ok: modelOk ? !!lm : null, must: true, tip: 'הציגו כף יד פתוחה מול המצלמה' },
          {
            id: 'whole',
            label: 'כל כף היד והאצבעות במסגרת',
            ok: modelOk ? !!lm && [0, 1, 4, 5, 8, 9, 12, 13, 16, 17, 20].every((i) => inside(lm![i])) : null,
            must: true,
            tip: 'הרחיקו מעט את הטלפון',
          },
          { id: 'sharp', label: 'התמונה לא מטושטשת', ok: sharp >= 12, must: true, tip: 'החזיקו את הטלפון יציב רגע' },
          { id: 'palm', label: 'פנים כף היד', ok: lm ? palmFacing(lm, hand, c.width, c.height) : null, must: false, tip: `הפכו ל${hand === 'right' ? 'פנים יד ימין' : 'פנים יד שמאל'}` },
          { id: 'size', label: 'היד ממלאת את רוב המסגרת', ok: lm ? span >= 0.45 : null, must: false, tip: 'קרבו מעט את הטלפון' },
          { id: 'flat', label: 'היד שטוחה מול המצלמה', ok: tilt === null ? null : tilt <= TH.TILT, must: false, tip: 'החזיקו את הטלפון מקביל לכף' },
          { id: 'steady', label: 'יציב', ok: lm ? moved < 0.02 : null, must: false, tip: 'עצרו לרגע' },
          { id: 'light', label: 'אור מתאים', ok: mean >= 70 && mean <= 210, must: false, tip: mean < 70 ? 'הוסיפו אור' : 'התרחקו ממקור האור' },
        ];
        setChecks(list);
        const now = Date.now();
        const mustOk = list.filter((k) => k.must).every((k) => k.ok !== false);
        const allOk = list.every((k) => k.ok !== false);
        mustSince = mustOk ? mustSince || now : 0;
        allSince = allOk ? allSince || now : 0;
        if (allOk && now - allSince >= 600) return capture();
        if (mustOk && elapsed >= SOFT_AFTER_MS && now - mustSince >= 800)
          return capture('הצילום נלקח אוטומטית אחרי כמה שניות, כשבדיקות החובה עברו וחלק מבדיקות הרשות לא. איכות הצילום עשויה להיות נמוכה יותר, והניתוח ימשיך בכל זאת.');
      }
      timer = setTimeout(tick, 250);
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (stopped) return;
        video.current!.srcObject = stream;
        await video.current!.play();
      } catch {
        setErr('לא הצלחתי לפתוח את המצלמה בדפדפן הזה. אפשר לסגור ולהשתמש ב"צילום במצלמה" או ב"העלאת קובץ".');
        return;
      }
      loadHands()
        .then(() => {
          modelOk = true;
          setModel('ok');
        })
        .catch(() => setModel('none'));
      tick();
    })();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      captureRef.current = null;
    };
  }, [hand, onCapture]);

  const tips = checks.filter((k) => k.ok === false).map((k) => k.tip);

  return (
    <div className="card" role="dialog" aria-label="סריקה חיה של כף היד">
      <div className="row spread">
        <h3 style={{ margin: 0 }}>סריקה חיה: {hand === 'right' ? 'יד ימין' : 'יד שמאל'}</h3>
        <button className="btn sm ghost" onClick={onClose}>
          סגירה
        </button>
      </div>
      {err ? (
        <div className="notice warn small" role="alert" style={{ marginTop: 10 }}>
          {err}
        </div>
      ) : (
        <>
          <video ref={video} playsInline muted style={{ width: '100%', maxHeight: '55vh', borderRadius: 12, background: '#000', marginTop: 10 }} />
          <ul className="analysis-list small" style={{ marginTop: 8 }}>
            {checks.map((k) => (
              <li key={k.id}>
                <span aria-hidden>{k.ok === null ? '•' : k.ok ? '✓' : k.must ? '✗' : '○'}</span> {k.label}
                {!k.must && <span className="muted"> (רשות)</span>}
              </li>
            ))}
          </ul>
          <p className="small muted" role="status">
            {model === 'loading' && 'טוען את זיהוי היד… '}
            {model === 'none' && 'זיהוי היד לא נטען כאן, ולכן נבדקים רק האור והחדות. '}
            {tips.length ? `${tips.slice(0, 2).join('; ')}. ` : ''}
            המצלמה מצלמת לבד כשהכול מוכן, ובכל מקרה תוך {Math.ceil(left / 1000)} שניות.
          </p>
          <button
            className="btn primary"
            onClick={() =>
              captureRef.current?.(checks.length && checks.every((k) => k.ok !== false) ? undefined : 'הצילום נלקח ידנית לפני שכל הבדיקות עברו. הניתוח ימשיך בכל זאת.')
            }
          >
            צילום עכשיו
          </button>
        </>
      )}
    </div>
  );
}
