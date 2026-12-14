// קריאה בכף היד בנוסח המקובל: היד בכללותה, הקווים הראשיים, הגבעות, סימנים מיוחדים ותמונה כללית.
// המבנה והטון לפי "דוגמה לקריאה בכף היד" (על בסיס Cheiro, Palmistry for All, 1916, ומדריכים מקובלים).
// נבנה רק מהטבלה הקבועה (data/palm.ts) ומהתצפיות. בלי מודל, בלי תוקף מדעי, ובלי שום אמירה על
// בריאות, בריאות הנפש, עתיד או התאמה לעבודה.
import type { Observation } from '../types';
import { PALM_FEATURE_DEFS, PALM_READINGS, palmId, palmLabel } from '../data/palm';
import { UNDETERMINED } from '../data/channels';

export const PALM_READING_LABEL = 'לפי המסורת · להדגמה בלבד · ללא תוקף מדעי';

/** ארבעת היסודות: צורת הכף × אורך האצבעות. */
const ELEMENTS: Record<string, [string, string]> = {
  earth: ['יד אדמה', 'אדם מעשי ויציב, שסומך על מה שאפשר לגעת בו ואוהב לבנות דברים בידיים'],
  air: ['יד אוויר', 'אדם סקרן שחי ברעיונות ובשיחה, אוהב ללמוד, להסביר ולשאול'],
  fire: ['יד אש', 'אדם של אנרגיה ויוזמה, שמתלהב מהר ומתחיל דברים בלהט'],
  water: ['יד מים', 'אדם רגיש ובעל דמיון, שקולט את מצבי הרוח של אחרים ומרגיש עמוק'],
};

/** איך כל ערך נשמע בתוך משפט על הקו או על האצבע (התיאור, לפני המשמעות). */
const DESC: Record<string, Record<string, string>> = {
  shape: { square: 'כף יד מרובעת', rect: 'כף יד מלבנית' },
  fingers: { short: 'אצבעות קצרות', long: 'אצבעות ארוכות' },
  thumb: { long: 'ארוך, מגיע מעבר לבסיס האצבע המורה', avg: 'באורך בינוני', short: 'קצר' },
  indexRing: { index: 'האצבע המורה ארוכה מהקמיצה', equal: 'המורה והקמיצה באורך דומה', ring: 'הקמיצה ארוכה מהמורה' },
  tips: { square: 'הקצוות מרובעים', round: 'הקצוות מעוגלים', pointed: 'הקצוות מחודדים', spatulate: 'הקצוות מתרחבים כמו מרית' },
  lifeDepth: { deep: 'עמוק וברור', faint: 'דק ועדין' },
  lifeMarks: { clean: 'רציף', islands: 'יש עליו לולאות קטנות (איים)', fork: 'מתפצל בקצה', breaks: 'קטוע במקומות' },
  lifeArc: { wide: 'מקיף בקשת רחבה את בסיס האגודל', close: 'נשאר צמוד לבסיס האגודל' },
  headLen: { long: 'ארוך, חוצה את רוב כף היד', short: 'קצר, מגיע עד אמצע כף היד' },
  headLife: { joined: 'מתחיל צמוד לקו החיים', separate: 'מתחיל בנפרד מקו החיים' },
  headShape: { straight: 'עובר ישר לרוחב היד', sloping: 'נוטה כלפי מטה לכיוון גבעת הירח' },
  headMarks: { clean: 'רציף', islands: 'יש עליו לולאות קטנות (איים)', fork: 'מסתיים במזלג קטן', breaks: 'קטוע במקומות' },
  heartShape: { curved: 'מתעקל כלפי מעלה', straight: 'עובר ישר יחסית' },
  heartEnd: { index: 'מסתיים מתחת לאצבע המורה', between: 'מסתיים בין האצבע המורה לאצבע האמצעית', middle: 'מסתיים מתחת לאצבע האמצעית' },
  heartMarks: { clean: 'רציף', islands: 'יש עליו לולאות קטנות (איים)', fork: 'מתפצל בקצה', breaks: 'קטוע במקומות' },
  fate: { clear: 'ברור, עולה במרכז כף היד', faint: 'חלש או מקוטע', absent: 'לא נראה ביד הזו' },
  single: { yes: 'קו הלב וקו הראש מתאחדים לקו רוחבי אחד' },
};

/** פריט בנוסח "**תווית:** תיאור. משמעות." */
interface ItemDef {
  label: string;
  keys: string[];
  /** פתיח המשמעות, ואות שמחוברת לכל תכונה (ל, כ, או כלום). */
  lead: string;
  each?: string;
}

const HAND_ITEMS: ItemDef[] = [
  { label: 'האגודל', keys: ['thumb'], lead: 'המסורת רואה בזה ' },
  { label: 'האצבעות', keys: ['indexRing', 'tips'], lead: 'סימן מסורתי ', each: 'ל' },
];

const LINE_ITEMS: ItemDef[] = [
  { label: 'קו החיים', keys: ['lifeDepth', 'lifeMarks', 'lifeArc'], lead: 'לפי המסורת קו החיים לא מנבא את אורך החיים, וכאן הוא נקרא ', each: 'כ' },
  { label: 'קו הראש', keys: ['headLen', 'headLife', 'headShape', 'headMarks'], lead: 'המסורת קוראת בזה ' },
  { label: 'קו הלב', keys: ['heartShape', 'heartEnd', 'heartMarks'], lead: 'המסורת קוראת בזה ' },
  { label: 'קו הגורל', keys: ['fate'], lead: 'לפי המסורת זה מראה ' },
  { label: 'קו רוחבי יחיד', keys: ['single'], lead: 'המסורת רואה בזה ' },
];

/** גבעות וסימנים: [מפתח, שם, איפה]. */
const MOUNTS: [string, string, string][] = [
  ['venus', 'גבעת ונוס', 'בבסיס האגודל'],
  ['jupiter', 'גבעת יופיטר', 'מתחת לאצבע המורה'],
  ['saturn', 'גבעת שבתאי', 'מתחת לאצבע האמצעית'],
  ['apollo', 'גבעת אפולו', 'מתחת לקמיצה'],
  ['mercury', 'גבעת מרקורי', 'מתחת לזרת'],
  ['luna', 'גבעת הירח', 'בצד החיצוני של כף היד, מול האגודל'],
  ['mars', 'גבעת מאדים', 'במרכז הצד החיצוני של כף היד'],
];
const SIGNS: [string, string, string][] = [
  ['sun', 'קו השמש (אפולו)', 'אנכי, מתחת לקמיצה'],
  ['mercLine', 'קו מרקורי', 'באלכסון אל הזרת'],
  ['union', 'קווי הזוגיות', 'בצד כף היד, מתחת לזרת'],
  ['bracelets', 'צמידי שורש היד', 'בקפלי שורש היד'],
];

export interface PalmItem {
  /** התווית המודגשת. */
  label: string;
  /** איפה זה ביד (לגבעות ולסימנים), בסוגריים אחרי התווית. */
  where?: string;
  text: string;
}

export interface PalmSection {
  title: string;
  /** פסקה פותחת בלי תווית (איזו יד נקראת). */
  intro?: string;
  items: PalmItem[];
}

export interface PalmReading {
  element?: { name: string; text: string };
  /** הקריאה בסעיפים: היד בכללותה, הקווים הראשיים, הגבעות, סימנים מיוחדים. */
  sections: PalmSection[];
  /** התמונה הכללית: כמה משפטים שמחברים את הכול. */
  summary: string;
  /** כמה מאפיינים נכנסו לקריאה. */
  used: number;
  /** התכונה לפי המסורת, לכל מאפיין שנקרא (לסיכום המשולב). */
  traits: Record<string, string>;
}

/** מפתח הערך לפי התווית בעברית, או null כשלא נקבע. */
function keyOf(obs: Observation[], key: string): string | null {
  const o = obs.find((x) => x.featureId === palmId(key));
  if (!o || o.value === UNDETERMINED) return null;
  const def = PALM_FEATURE_DEFS.find((f) => f.key === key)!;
  return Object.entries(def.options).find(([, label]) => label === o.value)?.[0] ?? null;
}

const traitOf = (key: string, value: string) => PALM_READINGS.find(([k, v]) => k === key && v === value)?.[3];

/** "א, ב וג" */
function joinAnd(xs: string[]): string {
  if (xs.length < 2) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} ו${xs[xs.length - 1]}`;
}

/** עד שתי תכונות, בנוסח "א, וגם ב". */
function joinTraits(ts: string[], each = ''): string {
  const t = ts.slice(0, 2).map((x) => each + x);
  return t.length === 2 ? `${t[0]}, וגם ${t[1]}` : t[0];
}

export type Hand = 'right' | 'left';

const HAND_INTRO: Record<Hand, string> = {
  right:
    'זו קריאה של יד ימין. לפי המסורת, יד שמאל מראה את מה שנולדת איתו, ויד ימין מראה את מה שעשית ממנו. אצל רוב האנשים יד ימין היא היד הדומיננטית, ולכן קוראים בעיקר בה.',
  left: 'זו קריאה של יד שמאל. לפי המסורת, יד שמאל מראה את מה שנולדת איתו, ויד ימין מראה את מה שעשית ממנו. אצל מי שיד שמאל היא הדומיננטית, קוראים בעיקר בה.',
};

export const handOf = (channel: string): Hand | undefined =>
  channel === 'palmRight' ? 'right' : channel === 'palmLeft' ? 'left' : undefined;

export function palmReading(obs: Observation[], hand?: Hand): PalmReading {
  let used = 0;
  const allTraits: Record<string, string> = {};

  const item = (def: ItemDef): PalmItem | null => {
    const vals = def.keys.map((k) => [k, keyOf(obs, k)] as const).filter((x): x is [string, string] => !!x[1]);
    const descs = vals.map(([k, v]) => DESC[k]?.[v]).filter(Boolean) as string[];
    if (!descs.length) return null;
    // משמעויות: סימן "רציף" הוא הכי פחות מעניין, ולכן אחרון.
    const ranked = [...vals].sort(([, a], [, b]) => Number(a === 'clean') - Number(b === 'clean'));
    const traits: string[] = [];
    for (const [k, v] of ranked) {
      const t = traitOf(k, v);
      if (t && !traits.includes(t)) {
        traits.push(t);
        allTraits[k] = t;
      }
    }
    used += vals.length;
    const desc = joinAnd(descs);
    const text = traits.length ? `${desc}. ${def.lead}${joinTraits(traits, def.each)}.` : `${desc}.`;
    return { label: def.label, text };
  };

  const placed = (list: [string, string, string][]): PalmItem[] =>
    list.flatMap(([k, name, where]) => {
      const v = keyOf(obs, k);
      if (!v) return [];
      used += 1;
      const t = traitOf(k, v);
      if (!t) return [];
      allTraits[k] = t;
      return [{ label: name, where, text: `${palmLabel(k, v)}. לפי המסורת, ${t}.` }];
    });

  // היד בכללותה
  const shape = keyOf(obs, 'shape');
  const fingers = keyOf(obs, 'fingers');
  const el = shape && fingers ? (shape === 'square' ? (fingers === 'short' ? 'earth' : 'air') : fingers === 'short' ? 'fire' : 'water') : null;
  const element = el ? { name: ELEMENTS[el][0], text: ELEMENTS[el][1] } : undefined;
  const handItems: PalmItem[] = [];
  const shapeDesc = [shape && DESC.shape[shape], fingers && DESC.fingers[fingers]].filter(Boolean) as string[];
  if (shapeDesc.length) {
    used += shapeDesc.length;
    const d = shapeDesc.join(' ו');
    handItems.push({
      label: 'צורת היד',
      text: element ? `${d}, יד מהסוג שהמסורת קוראת לו "${element.name}". זו יד של ${element.text}.` : `${d}.`,
    });
  }
  for (const def of HAND_ITEMS) {
    const it = item(def);
    if (it) handItems.push(it);
  }

  const lineItems = LINE_ITEMS.map(item).filter((x): x is PalmItem => !!x);
  const mountItems = placed(MOUNTS);
  const signItems = placed(SIGNS);

  const sections: PalmSection[] = [];
  if (handItems.length) sections.push({ title: 'היד בכללותה', intro: hand ? HAND_INTRO[hand] : undefined, items: handItems });
  if (lineItems.length) sections.push({ title: 'הקווים הראשיים', items: lineItems });
  if (mountItems.length) sections.push({ title: 'הגבעות', items: mountItems });
  if (signItems.length) sections.push({ title: 'סימנים מיוחדים', items: signItems });

  // התמונה הכללית: הטיפוס, ותכונה אחת מכל תחום (רצון, מחשבה, רגש, אנרגיה).
  const pick = (keys: string[]) => keys.map((k) => allTraits[k]).find(Boolean);
  const highlights = [
    pick(['thumb', 'indexRing', 'jupiter', 'tips']),
    pick(['headShape', 'headMarks', 'headLen', 'luna']),
    pick(['heartShape', 'heartEnd', 'venus']),
    pick(['lifeArc', 'lifeDepth', 'sun']),
  ].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
  const summary: string[] = [];
  if (element) summary.push(`זו ${element.name}, ידו של ${element.text}.`);
  if (highlights.length) {
    const lead = element ? 'לצד זה בולטים בה' : 'ביד הזו בולטים';
    const list = highlights.length > 1 ? `${highlights.slice(0, -1).join(', ')}, וגם ${highlights[highlights.length - 1]}` : highlights[0];
    summary.push(`${lead} ${list}.`);
  }
  const fate = keyOf(obs, 'fate');
  if (fate === 'clear') summary.push('קו הגורל הברור נקרא כדרך שיש לה כיוון עקבי.');
  else if (fate === 'absent' || fate === 'faint') summary.push('קו הגורל העדין נקרא כמי שבונה את הדרך בעצמו, ולא מקבל אותה מוכנה.');

  return { element, sections, summary: summary.join(' '), used, traits: allTraits };
}

/** הקריאה כטקסט רציף (להעתקה ולדוח). */
export function palmReadingText(r: PalmReading): string {
  const out: string[] = [];
  for (const s of r.sections) {
    out.push(s.title);
    if (s.intro) out.push(s.intro);
    for (const i of s.items) out.push(`${i.label}${i.where ? ` (${i.where})` : ''}: ${i.text}`);
  }
  if (r.summary) out.push('התמונה הכללית', r.summary);
  return out.join('\n');
}
