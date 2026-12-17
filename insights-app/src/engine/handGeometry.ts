// מדידת צורת היד מנקודות היד של MediaPipe Hands, במכשיר בלבד (מתוך אפליקציית "כף היד במסורת").
//
// MediaPipe מחזיר 21 נקודות ביד, גם בתלת־ממד (מטרים), ולכן היחסים נמדדים במרחב
// ויד מוטה מעט לא מותחת אותם. ספי המדידה הם הערכה ולא תקן מכויל.
// אם המודל לא נטען (אין רשת, דפדפן ישן), הכול ממשיך בלי מדידה.
import type { HandGeometry, Observation } from '../types';
import { palmId, palmLabel } from '../data/palm';

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export interface HandsResult {
  multiHandLandmarks?: Landmark[][];
  multiHandWorldLandmarks?: Landmark[][];
}

/** ספים: מתי כף "מלבנית", מתי אצבעות "ארוכות", מורה מול קמיצה. BAND = כמה קרוב לסף נחשב גבולי. */
export const TH = { palm: 1.55, fingers: 0.78, dHi: 1.03, dLo: 0.97, BAND: 0.05, DBAND: 0.015, TILT: 25 };

export function geometry(r: HandsResult | null | undefined): HandGeometry | null {
  const W = r?.multiHandWorldLandmarks?.[0];
  if (!W || W.length < 21) return null;
  const sub = (a: number, b: number) => [W[a].x - W[b].x, W[a].y - W[b].y, W[a].z - W[b].z];
  const len = (v: number[]) => Math.hypot(v[0], v[1], v[2]);
  const d = (a: number, b: number) => len(sub(a, b));
  const chain = (...p: number[]) => p.slice(1).reduce((s, q, i) => s + d(p[i], q), 0);
  const palmLen = d(0, 9);
  const a = sub(5, 0);
  const b = sub(17, 0);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tilt = (Math.acos(Math.min(1, Math.abs(n[2]) / (len(n) || 1))) * 180) / Math.PI;
  return {
    palmRatio: palmLen / d(5, 17),
    fingerRatio: chain(9, 10, 11, 12) / palmLen,
    d2d4: chain(5, 6, 7, 8) / chain(13, 14, 15, 16),
    thumbRatio: chain(2, 3, 4) / palmLen,
    tiltDeg: tilt,
    reliability: tilt > TH.TILT ? 'low' : 'high',
  };
}

/** הערכים שהמדידה קובעת, ואילו מהם קרובים לסף. */
export function fromMeasure(g: HandGeometry) {
  const near = (v: number, t: number) => Math.abs(v / t - 1) < TH.BAND;
  const values: Record<string, string> = {
    shape: g.palmRatio > TH.palm ? 'rect' : 'square',
    fingers: g.fingerRatio > TH.fingers ? 'long' : 'short',
    indexRing: g.d2d4 > TH.dHi ? 'index' : g.d2d4 < TH.dLo ? 'ring' : 'equal',
  };
  const borderline: string[] = [];
  if (near(g.palmRatio, TH.palm)) borderline.push('shape');
  if (near(g.fingerRatio, TH.fingers)) borderline.push('fingers');
  if (Math.min(Math.abs(g.d2d4 / TH.dLo - 1), Math.abs(g.d2d4 / TH.dHi - 1)) < TH.DBAND) borderline.push('indexRing');
  return { values, borderline };
}

/** תצפיות "מחושבות" מהמדידה: רק כשהיד שטוחה מול המצלמה (אמינות טובה). */
export function measuredObservations(g: HandGeometry | null | undefined): Observation[] {
  if (!g || g.reliability !== 'high') return [];
  const { values } = fromMeasure(g);
  return Object.entries(values).map(([k, v]) => ({ featureId: palmId(k), value: palmLabel(k, v), source: 'computed' as const }));
}

/**
 * פנים כף היד מול המצלמה? ביד ימין שמצולמת מלפנים, בסיס המורה נמצא עם כיוון השעון ביחס לבסיס הזרת סביב שורש היד.
 * מצלמה אחורית בלבד (לא בתמונת מראה).
 */
export function palmFacing(lm: Landmark[], hand: 'right' | 'left', w: number, h: number): boolean {
  const ax = (lm[5].x - lm[0].x) * w;
  const ay = (lm[5].y - lm[0].y) * h;
  const bx = (lm[17].x - lm[0].x) * w;
  const by = (lm[17].y - lm[0].y) * h;
  const cr = ax * by - ay * bx;
  return hand === 'right' ? cr < 0 : cr > 0;
}

// ---------- טעינת MediaPipe Hands (מקומית, בדפדפן) ----------

// הקבצים מועתקים ל־public/mediapipe בבנייה (scripts/copy-mediapipe.mjs) ונטענים מהאתר עצמו, בלי CDN חיצוני.
const MP_BASE = `${import.meta.env.BASE_URL}mediapipe/`;

interface HandsInstance {
  setOptions(o: Record<string, unknown>): void;
  onResults(cb: (r: HandsResult) => void): void;
  send(i: { image: CanvasImageSource }): Promise<void>;
}

let loader: Promise<HandsInstance> | null = null;

/** טוען את MediaPipe Hands פעם אחת, מהאתר עצמו. התמונות לא נשלחות לשום מקום. */
/** בלי WebGL ה־MediaPipe מקפיץ חלון alert באנגלית; עדיף לוותר על המדידה בשקט. */
function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function loadHands(): Promise<HandsInstance> {
  if (loader) return loader;
  if (!hasWebGL()) return Promise.reject(new Error('no-webgl'));
  loader = new Promise<HandsInstance>((resolve, reject) => {
    const w = window as unknown as { Hands?: new (o: { locateFile: (f: string) => string }) => HandsInstance };
    const make = () => {
      try {
        const h = new w.Hands!({ locateFile: (f) => MP_BASE + f });
        h.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.4, minTrackingConfidence: 0.4 });
        resolve(h);
      } catch (e) {
        reject(e);
      }
    };
    if (w.Hands) return make();
    const s = document.createElement('script');
    s.src = MP_BASE + 'hands.js';
    s.onload = make;
    s.onerror = () => reject(new Error('mediapipe-load'));
    document.head.append(s);
  });
  loader.catch(() => {
    loader = null;
  });
  return loader;
}

let queue: Promise<unknown> = Promise.resolve();

/** נקודות היד לתמונה אחת. תמונה אחת בכל פעם דרך המודל; מגבלת זמן כדי שלא ייתקע. */
export function detectHand(image: CanvasImageSource, timeoutMs = 20000): Promise<HandsResult> {
  const run = async () => {
    const h = await Promise.race([
      loadHands(),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs)),
    ]);
    return new Promise<HandsResult>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      h.onResults((r) => {
        clearTimeout(t);
        resolve(r);
      });
      Promise.resolve(h.send({ image })).catch((e) => {
        clearTimeout(t);
        reject(e);
      });
    });
  };
  const p = queue.then(run, run);
  queue = p.catch(() => undefined);
  return p;
}

/** מדידה מתמונה שמורה (אחרי העלאה). נכשל בשקט: מחזיר null. */
export async function measureBlob(blob: Blob): Promise<HandGeometry | null> {
  try {
    const bmp = await createImageBitmap(blob);
    const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return geometry(await detectHand(c));
  } catch {
    return null;
  }
}
