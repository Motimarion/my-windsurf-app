// אפיון קצר לפי המסורת: מה הכירומנטיה המערבית הקלאסית אומרת על כף היד הזו, בכמה משפטים.
// נבנה רק מהטבלה הקבועה (data/palm.ts) ומהתצפיות. בלי מודל, בלי תוקף מדעי, ובלי שום אמירה על
// בריאות, בריאות הנפש, עתיד או התאמה לעבודה.
import type { Observation } from '../types';
import { PALM_FEATURE_DEFS, PALM_READINGS, palmId } from '../data/palm';
import { UNDETERMINED } from '../data/channels';

export const PALM_READING_LABEL = 'לפי המסורת · להדגמה בלבד · ללא תוקף מדעי';

/** ארבעת היסודות: צורת הכף × אורך האצבעות. */
const ELEMENTS: Record<string, [string, string]> = {
  earth: ['יד אדמה', 'אדם מעשי ויציב, שסומך על מה שאפשר לגעת בו ואוהב לבנות דברים בידיים'],
  air: ['יד אוויר', 'אדם סקרן שחי ברעיונות ובשיחה, אוהב ללמוד, להסביר ולשאול'],
  fire: ['יד אש', 'אדם של אנרגיה ויוזמה, שמתלהב מהר ומתחיל דברים בלהט'],
  water: ['יד מים', 'אדם רגיש ובעל דמיון, שקולט את מצבי הרוח של אחרים ומרגיש עמוק'],
};

const GROUPS: [string, string[]][] = [
  ['ברגש ובאהבה', ['heartEnd', 'heartShape', 'venus', 'union', 'heartMarks']],
  ['במחשבה', ['headShape', 'headLen', 'headMarks', 'luna', 'single', 'headLife']],
  ['באנרגיה ובדרך', ['lifeArc', 'lifeDepth', 'fate', 'sun', 'mars', 'lifeMarks', 'bracelets']],
  ['ברצון ובאופי', ['thumb', 'indexRing', 'tips', 'jupiter', 'saturn', 'apollo', 'mercury', 'mercLine']],
];

export interface PalmReading {
  element?: { name: string; text: string };
  /** משפט אחד לכל תחום, עד שני מאפיינים בכל משפט. */
  lines: { title: string; text: string }[];
  /** כמה מאפיינים נכנסו לאפיון. */
  used: number;
}

/** מפתח הערך לפי התווית בעברית, או null כשלא נקבע. */
function keyOf(obs: Observation[], key: string): string | null {
  const o = obs.find((x) => x.featureId === palmId(key));
  if (!o || o.value === UNDETERMINED) return null;
  const def = PALM_FEATURE_DEFS.find((f) => f.key === key)!;
  return Object.entries(def.options).find(([, label]) => label === o.value)?.[0] ?? null;
}

const traitOf = (key: string, value: string) => PALM_READINGS.find(([k, v]) => k === key && v === value)?.[3];

export function palmReading(obs: Observation[]): PalmReading {
  const shape = keyOf(obs, 'shape');
  const fingers = keyOf(obs, 'fingers');
  const el = shape && fingers ? (shape === 'square' ? (fingers === 'short' ? 'earth' : 'air') : fingers === 'short' ? 'fire' : 'water') : null;
  const lines: PalmReading['lines'] = [];
  let used = 0;
  for (const [title, keys] of GROUPS) {
    const traits: string[] = [];
    for (const k of keys) {
      const v = keyOf(obs, k);
      const t = v ? traitOf(k, v) : undefined;
      if (t && !traits.includes(t)) traits.push(t);
      if (traits.length === 2) break;
    }
    if (!traits.length) continue;
    used += traits.length;
    const joined = traits.length === 2 ? `${traits[0]}, וגם ${traits[1]}` : traits[0];
    lines.push({ title, text: `${title}: ${joined}.` });
  }
  return { element: el ? { name: ELEMENTS[el][0], text: ELEMENTS[el][1] } : undefined, lines, used };
}

/** האפיון כטקסט רציף (להעתקה ולדוח). */
export function palmReadingText(r: PalmReading): string {
  const head = r.element ? `${r.element.name}: ${r.element.text}.` : '';
  return [head, ...r.lines.map((l) => l.text)].filter(Boolean).join(' ');
}
