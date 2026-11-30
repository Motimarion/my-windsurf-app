// שמירת "איפה עצרתי" ב־localStorage של המכשיר, כדי שבפתיחה חוזרת האפליקציה תחזור לאותו מסך.
// התהליך עצמו (תשובות, תמונות, פרטים) כבר נשמר ב־IndexedDB אחרי כל שינוי — כאן נשמר רק המיקום.
// כל גישה עטופה ב־try/catch: בגלישה פרטית או כשהדפדפן חוסם אחסון, האפליקציה ממשיכה לעבוד, רק בלי השמירה הזו.

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const LAST_KEY = 'insights.lastLocation.v1';

function store(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function read<T>(key: string, s: KeyValueStore | null): T | null {
  try {
    const raw = s?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown, s: KeyValueStore | null) {
  try {
    s?.setItem(key, JSON.stringify(value));
  } catch {
    /* אחסון חסום או מלא — מוותרים בשקט */
  }
}

// ---------- איפה עצרתי ----------

export interface LastLocation {
  hash: string;
  /** מזהה התהליך, אם המיקום בתוך תהליך. */
  sessionId?: string;
  at: number;
}

/** רק מסכים שכדאי לחזור אליהם: מסכי תהליך ומצב הלמידה. */
export function isResumable(hash: string): boolean {
  return /^#\/(s\/[a-z0-9]+(\/.*)?|learn)$/.test(hash);
}

export function saveLastLocation(hash: string, s: KeyValueStore | null = store(), now = Date.now()) {
  if (!isResumable(hash)) return;
  const m = /^#\/s\/([a-z0-9]+)/.exec(hash);
  write(LAST_KEY, { hash, ...(m ? { sessionId: m[1] } : {}), at: now } satisfies LastLocation, s);
}

/**
 * פתיחה מהקישור הראשי, בלי כתובת מסך (כמו https://…/insights/). רק אז חוזרים אוטומטית.
 * "#/" (מסך הבית, למשל אחרי לחיצה על הלוגו או רענון בו) לא נחשב — כך תמיד אפשר להגיע למסך הבית בכוונה.
 */
export const isFreshOpen = (hash: string) => hash === '' || hash === '#';

export const loadLastLocation = (s: KeyValueStore | null = store()) => read<LastLocation>(LAST_KEY, s);

export function clearLastLocation(s: KeyValueStore | null = store()) {
  try {
    s?.removeItem(LAST_KEY);
  } catch {
    /* ignore */
  }
}

// ---------- שמירה קבועה ----------

/**
 * מבקש מהדפדפן לא למחוק את הנתונים לבד כשחסר מקום (navigator.storage.persist).
 * הדפדפן מחליט בעצמו; ממשיכים בכל מקרה. נקרא אחרי פעולה של המשתמש (התחלת תהליך).
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted?.()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
