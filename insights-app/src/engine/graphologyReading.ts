// חוות דעת גרפולוגית בנוסח המקובל: פרטי הדגימה, התרשמות כללית, סידור הכתב בדף, חשיבה, רגש,
// כוח רצון, החתימה מול גוף הכתב, חוזקות, נקודות לתשומת לב וסיכום (בלי פרק הסתייגויות, לבקשת מוטי).
// המבנה והטון לפי "דוגמה לחוות דעת גרפולוגית". נבנית רק מהטבלה הקבועה (data/graphology.ts) ומהתצפיות.
// בלי מודל, בלי תוקף מדעי, ובלי שום אמירה על בריאות, עתיד או התאמה לעבודה.
import type { Background, Observation } from '../types';
import { HW_MEANINGS, type Gender, type HwArea, type HwMeaning } from '../data/graphology';
import { UNDETERMINED } from '../data/channels';

export interface HwSection {
  title: string;
  /** פרטים בנוסח "תווית: ערך" (פרטי הדגימה). */
  details?: { label: string; value: string }[];
  paragraphs?: string[];
  bullets?: string[];
  /** קבוצות עם תווית מודגשת: רשימת "תווית: ערך" או תבליטים (דוח הציורים). */
  blocks?: { label: string; items?: { label: string; value: string }[]; bullets?: string[] }[];
  /** טבלאות (דוחות השאלונים). */
  tables?: { headers: string[]; rows: string[][] }[];
  /** פסקאות שמופיעות אחרי הטבלה. */
  notes?: string[];
  /** תתי־פרקים עם כותרת משנה ופסקאות (פירוש לפי ממד). */
  subsections?: { title: string; paragraphs: string[] }[];
}

export interface GraphologyReading {
  sections: HwSection[];
  /** הסיכום בלבד, לדיוקן האישי. */
  summary: string;
  used: number;
}

const VERB: Record<Gender, [string, string]> = {
  m: ['מלמד', 'מעיד'],
  f: ['מלמדת', 'מעידה'],
  mp: ['מלמדים', 'מעידים'],
  fp: ['מלמדות', 'מעידות'],
};

/** סדר המאפיינים בהתרשמות הכללית. */
const IMPRESSION_ORDER = ['hw.size', 'hw.slant', 'hw.connection', 'hw.form', 'hw.spacing', 'hw.baseline'];

const AREAS: [HwArea, string][] = [
  ['layout', 'סידור הכתב בדף'],
  ['thinking', 'תחום החשיבה'],
  ['emotion', 'תחום הרגש והיחסים עם אחרים'],
  ['will', 'כוח רצון והתמדה'],
  ['signature', 'החתימה מול גוף הכתב'],
];

function joinAnd(xs: string[]): string {
  if (xs.length < 2) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} ו${xs[xs.length - 1]}`;
}

function joinAlso(xs: string[]): string {
  if (xs.length < 2) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')}, וגם ${xs[xs.length - 1]}`;
}

/** המשמעויות שנמצאו בכתב (לסיכום המשולב). */
export function graphologyMeanings(obs: Observation[]): HwMeaning[] {
  const found: HwMeaning[] = [];
  for (const o of obs) {
    if (o.value === UNDETERMINED) continue;
    const m = HW_MEANINGS.find((x) => x.feature === o.featureId && x.value === o.value);
    if (m) found.push(m);
  }
  return found;
}

export function graphologyReading(obs: Observation[], background: Background = {}, textLines?: number): GraphologyReading {
  const found = graphologyMeanings(obs);
  const byFeature = (f: string) => found.find((m) => m.feature === f);
  const sections: HwSection[] = [];
  if (!found.length) return { sections, summary: '', used: 0 };

  // פרטי הדגימה
  const linesObs = obs.find((o) => o.featureId === 'hw.lines')?.value;
  const lines = textLines !== undefined ? `${textLines} שורות` : linesObs ? `${linesObs} שורות` : 'כמה שורות';
  const src = background.handwritingSource === 'הועתק מטקסט' ? ', שהועתקו מטקסט' : background.handwritingSource === 'כתיבה חופשית' ? ', בכתיבה חופשית' : '';
  const sig = byFeature('hw.signature');
  const details = [{ label: 'דוגמת הכתב', value: `${lines} בעברית${src}${sig ? ', ובסופן חתימה' : ''}, מצולמות` }];
  if (background.writingHand) details.push({ label: 'יד כותבת', value: `יד ${background.writingHand}` });
  sections.push({ title: 'פרטי הדגימה', details });

  // 1. התרשמות כללית
  const descs = IMPRESSION_ORDER.map(byFeature).filter((x): x is HwMeaning => !!x).map((m) => m.desc);
  const impression: string[] = [];
  if (descs.length) impression.push(`הכתב ${joinAnd(descs)}.`);
  const margin = byFeature('hw.margin');
  if (margin) impression.push(`${margin.desc}.`);
  const v = (f: string) => byFeature(f)?.value;
  const adj: string[] = [];
  if (['ישר', 'עולה'].includes(v('hw.baseline') ?? '') && (v('hw.margin') === 'רחבים ושמורים' || v('hw.spacing') === 'בינוני')) adj.push('מאורגנת');
  if (v('hw.slant') === 'קדימה (בכיוון הכתיבה)' || v('hw.form') === 'מעוגלות' || v('hw.baseline') === 'עולה') adj.push('חיה');
  if (v('hw.slant') === 'זקופה' || v('hw.form') === 'זוויתיות') adj.push('מאופקת');
  if (v('hw.margin') === 'לא סדירים' || v('hw.baseline') === 'גלי') adj.push('ספונטנית');
  const paras1 = impression.length ? [impression.join(' ')] : [];
  if (adj.length) paras1.push(`במבט כולל, תמונת הכתב ${joinAnd(adj)}.`);
  let n = 0;
  if (paras1.length) sections.push({ title: `${++n}. התרשמות כללית`, paragraphs: paras1 });

  // פרקי התחומים: משפט לכל סימן, "מלמד על" ו"מעיד על" לסירוגין.
  for (const [area, title] of AREAS) {
    const ms = found.filter((m) => m.area === area);
    if (!ms.length) continue;
    const paras = ms.map((m, i) => `${m.subject} ${VERB[m.gender][i % 2]} על ${m.meaning}.`);
    sections.push({ title: `${++n}. ${title}`, paragraphs: paras });
  }

  const strengths = [...new Set(found.map((m) => m.strength).filter((x): x is string => !!x))];
  const attention = [...new Set(found.map((m) => m.attention).filter((x): x is string => !!x))];
  if (strengths.length) sections.push({ title: `${++n}. נקודות חוזק`, bullets: strengths });
  if (attention.length) sections.push({ title: `${++n}. נקודות לתשומת לב`, bullets: attention });

  // סיכום
  const summary: string[] = [];
  if (strengths.length) summary.push(`מכתב היד עולה תמונה של אדם שבולטים אצלו ${joinAlso(strengths.slice(0, 3))}.`);
  else summary.push(`מכתב היד עולה תמונה של ${found[0].meaning}.`);
  if (attention.length) summary.push(`לצד זה, כדאי לשים לב ל${attention[0]}.`);
  sections.push({ title: `${++n}. סיכום`, paragraphs: [summary.join(' ')] });

  return { sections, summary: summary.join(' '), used: found.length };
}

/** חוות הדעת כטקסט רציף (להעתקה). */
export function graphologyReadingText(r: GraphologyReading): string {
  const out: string[] = [];
  for (const s of r.sections) {
    out.push(s.title);
    for (const d of s.details ?? []) out.push(`${d.label}: ${d.value}`);
    out.push(...(s.paragraphs ?? []));
    for (const b of s.bullets ?? []) out.push(`• ${b}`);
  }
  return out.join('\n');
}
