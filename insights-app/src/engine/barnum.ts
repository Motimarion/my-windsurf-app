// ניסוי בארנום (אפקט פורר) בדוח: שתי קריאות מסורתיות באותו אורך — אחת מהתצפיות של המשתמש,
// ואחת מאותם מאפיינים בערך אחר. המשתמש מדרג את שתיהן בלי לדעת איזו שלו, ורק אחר כך זה נחשף.
import type { Report, TraditionNote } from '../types';
import { TRADITIONS } from '../data/channels';
import { HW_MEANINGS } from '../data/graphology';
import { PERSON_MEANINGS, TREE_MEANINGS, type DrawingMeaning } from '../data/drawingMeanings';

/**
 * החלק הפרשני של טענה מסורתית ("...מבטא X."), בלי התיאור של התוצר עצמו,
 * כדי שאי אפשר יהיה לזהות לפי הניסוח איזו קריאה נבנתה מהתוצרים של המשתמש.
 */
export function traitOf(t: TraditionNote): string {
  const m = /מבטא(?:ת|ים|ות)?\s+([^.]+)\./.exec(t.text);
  return (m ? m[1] : t.text).trim();
}

export interface BarnumPair {
  /** מה שהמסורות אומרות לפי התצפיות של המשתמש */
  own: TraditionNote[];
  /** מה שהן היו אומרות על אותם מאפיינים, אילו התוצר נראה אחרת */
  other: TraditionNote[];
}

/**
 * לכל מאפיין שיש לו טענה מסורתית אצל המשתמש: טענה על אותו מאפיין בערך אחר.
 * מאפיין בלי ערך חלופי לא נכנס לאף אחת מהקריאות, ולכן הן תמיד באותו אורך.
 */
export function barnumReadings(report: Report, max = 6): BarnumPair {
  const own: TraditionNote[] = [];
  const other: TraditionNote[] = [];
  const features = new Set<string>();
  const ownTraits = new Set<string>();
  const otherTraits = new Set<string>();
  for (const t of report.channels.flatMap((c) => c.traditions)) {
    if (own.length >= max) break;
    const key = `${t.channel}|${t.featureId}`;
    const trait = traitOf(t);
    if (features.has(key) || ownTraits.has(trait)) continue;
    const alt = TRADITIONS.find(
      (x) =>
        x.channel === t.channel &&
        x.featureId === t.featureId &&
        x.value !== t.value &&
        traitOf(x) !== trait &&
        !ownTraits.has(traitOf(x)) &&
        !otherTraits.has(traitOf(x)),
    );
    if (!alt) continue;
    features.add(key);
    ownTraits.add(trait);
    otherTraits.add(traitOf(alt));
    own.push(t);
    other.push(alt);
  }
  return { own, other };
}

// ---------- גרסת הסטודנטים: כתב יד, ציור עץ וציור אדם, חלק שווה לכל אחד ----------

type Tone = 'base' | 'attention';
type Pair = { own: TraditionNote; other: TraditionNote; tone: Tone };

/** האם הטענה מחמיאה או מסתייגת. קובעים כדי ששתי הקריאות יישמעו באותו טון, ושהדירוג לא ילך אחרי המחמאה. */
function hwTone(t: TraditionNote): Tone {
  const m = HW_MEANINGS.find((x) => x.feature === t.featureId && x.value === t.value);
  return m && !m.strength && m.attention ? 'attention' : 'base';
}

function hwPairs(own: TraditionNote[]): Pair[] {
  const out: Pair[] = [];
  for (const t of own) {
    const alt = TRADITIONS.find(
      (x) =>
        x.channel === t.channel &&
        x.featureId === t.featureId &&
        x.value !== t.value &&
        traitOf(x) !== traitOf(t) &&
        hwTone(x) === hwTone(t),
    );
    if (alt) out.push({ own: t, other: alt, tone: hwTone(t) });
  }
  return out;
}

/** מילים כלליות, שחזרה עליהן לא אומרת שזה אותו רעיון. */
const GENERIC = new Set(['רצון', 'צורך', 'תחושת', 'תחושה', 'קושי', 'קשר', 'בקשר', 'עצמית', 'עצמי', 'אחרים']);
/** מילות התוכן של ביטוי. "ביטחון עצמי" ו"ביטחון ורצון להיראות" חולקים מילה, ולכן הם חזרה. */
const wordsOf = (t: TraditionNote) =>
  traitOf(t)
    .split(/[\s,]+/)
    .map((w) => (w.length > 4 && w.startsWith('ו') ? w.slice(1) : w))
    .filter((w) => w.length > 2 && !GENERIC.has(w));
const overlaps = (words: Iterable<string>, t: TraditionNote) => {
  const own = new Set(wordsOf(t));
  for (const w of words) if (own.has(w)) return true;
  return false;
};

const DRAWINGS = {
  drawingTree: { table: TREE_MEANINGS, tradition: 'מבחן העץ (Koch, 1949)' },
  drawingPerson: { table: PERSON_MEANINGS, tradition: 'ציור דמות (Machover, 1949)' },
} as const;

/** לציור: ביטוי קצר מהתצפיות, ומולו ביטוי באותו טון מתוך ערכים שלא נראו בציור הזה. */
function drawingPairs(channel: keyof typeof DRAWINGS, seen: { featureId: string; value: string }[]): Pair[] {
  const { table, tradition } = DRAWINGS[channel];
  const usable = table.filter((m): m is DrawingMeaning & { sum: string; tone: Tone } => !!m.sum && !!m.tone);
  const isSeen = (m: DrawingMeaning) => seen.some((o) => o.featureId === m.feature && o.value === m.value);
  // מאפיין שלא תואר (או "לא ניתן לקבוע") לא משמש חלופה: לא יודעים אם הוא נכון לציור הזה.
  const described = (m: DrawingMeaning) => usable.some((x) => x.feature === m.feature) && seen.some((o) => o.featureId === m.feature && table.some((x) => x.feature === o.featureId && x.value === o.value));
  const note = (m: DrawingMeaning & { sum: string }): TraditionNote => ({
    id: `${channel}:${m.feature}=${m.value}`,
    channel,
    featureId: m.feature,
    value: m.value,
    tradition,
    text: m.sum,
    claimId: 'drawing_signs',
  });
  const mine = usable.filter(isSeen);
  const mineSums = new Set(mine.map((m) => m.sum));
  const alts = usable.filter((m) => !isSeen(m) && described(m) && !mineSums.has(m.sum));
  const out: Pair[] = [];
  for (const m of [...mine].sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'base' ? -1 : 1))) {
    const i = alts.findIndex((a) => a.tone === m.tone && !overlaps(wordsOf(note(a)), note(m)));
    if (i < 0) continue;
    out.push({ own: note(m), other: note(alts[i]), tone: m.tone });
    alts.splice(i, 1);
  }
  return out;
}

/**
 * שתי קריאות באותו אורך ובאותו טון, מתוך כתב היד, ציור העץ וציור האדם בתורות,
 * כך שאף ערוץ לא תופס את כל המקום. כף היד לא נכנסת.
 */
export function balancedReadings(report: Report, max = 6): BarnumPair {
  const ch = (id: string) => report.channels.find((c) => c.channel === id);
  const queues = [
    // הדמות ראשונה: יש לה הכי פחות חלופות באותו טון, ולכן היא בוחרת לפני האחרים.
    drawingPairs('drawingPerson', ch('drawingPerson')?.observations ?? []),
    hwPairs(ch('handwriting')?.traditions ?? []),
    drawingPairs('drawingTree', ch('drawingTree')?.observations ?? []),
  ];
  const own: TraditionNote[] = [];
  const other: TraditionNote[] = [];
  const used = new Set<string>();
  while (own.length < max && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (own.length >= max) break;
      let p = q.shift();
      while (p && (overlaps(used, p.own) || overlaps(used, p.other) || overlaps(wordsOf(p.own), p.other))) p = q.shift();
      if (!p) continue;
      [...wordsOf(p.own), ...wordsOf(p.other)].forEach((w) => used.add(w));
      own.push(p.own);
      other.push(p.other);
    }
  }
  return { own, other };
}

/** סדר ההצגה קבוע לכל תהליך (לא מתחלף בטעינה מחדש), ונקבע לפי התו האחרון של המזהה. */
export const ownShownFirst = (sessionId: string) => (parseInt(sessionId.slice(-1), 16) || 0) % 2 === 0;

export type BarnumVerdict = 'similar' | 'own-higher' | 'other-higher';

/** הפרש של נקודה אחת או פחות נחשב "דומה". */
export function barnumVerdict(own: number, other: number): BarnumVerdict {
  const d = own - other;
  return d >= 2 ? 'own-higher' : d <= -2 ? 'other-higher' : 'similar';
}
