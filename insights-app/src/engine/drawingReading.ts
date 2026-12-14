// דוח הציורים בנוסח המקובל, לפי "דוגמה לאבחון ציור עץ וציור משפחה", כאן לציור העץ ולציור האדם:
// לכל ציור הוראה, רושם כללי, פרטי הציור ופרשנות (השערות) בלשון זהירה, ובסוף סיכום משותף.
// נבנה רק מהטבלה הקבועה (data/drawingMeanings.ts) ומהתצפיות. בלי מודל, בלי אבחון.
import type { Observation } from '../types';
import { UNDETERMINED } from '../data/channels';
import { PERSON_MEANINGS, TREE_MEANINGS, type DrawingMeaning } from '../data/drawingMeanings';
import type { HwSection } from './graphologyReading';

export interface DrawingReading {
  sections: HwSection[];
  summary: string;
  used: number;
}

type Kind = 'tree' | 'person';

const SPEC: Record<Kind, { title: string; noun: string; instruction: string; table: DrawingMeaning[] }> = {
  tree: { title: 'ציור עץ', noun: 'העץ', instruction: '"ציירו עץ אחד". דף A4 לבן, עיפרון.', table: TREE_MEANINGS },
  person: { title: 'ציור אדם', noun: 'הדמות', instruction: '"ציירו אדם שלם". דף A4 לבן, עיפרון.', table: PERSON_MEANINGS },
};

function joinAnd(xs: string[]): string {
  if (xs.length < 2) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} ו${xs[xs.length - 1]}`;
}

function found(kind: Kind, obs: Observation[]): DrawingMeaning[] {
  const out: DrawingMeaning[] = [];
  for (const o of obs) {
    if (o.value === UNDETERMINED) continue;
    const m = SPEC[kind].table.find((x) => x.feature === o.featureId && x.value === o.value);
    if (m) out.push(m);
  }
  return out;
}

function section(kind: Kind, ms: DrawingMeaning[]): HwSection {
  const { title, noun, instruction } = SPEC[kind];
  const by = (f: string) => ms.find((m) => m.feature === f);
  const size = by('drawing.size');
  const place = by('drawing.placement');
  const sentences: string[] = [];
  if (size && place) sentences.push(`${size.desc}, ${place.desc}.`);
  else if (size) sentences.push(`${size.desc}.`);
  else if (place) sentences.push(`${noun} ${place.desc}.`);
  for (const m of ms) {
    if (m.part !== 'impression' || m === size || m === place) continue;
    sentences.push(`${m.desc}.`);
  }
  const details = [{ label: 'הוראה', value: instruction }];
  if (sentences.length) details.push({ label: 'רושם כללי', value: sentences.join(' ') });

  const blocks: NonNullable<HwSection['blocks']> = [];
  const items = ms.filter((m) => m.part === 'detail').map((m) => ({ label: m.label ?? '', value: m.desc }));
  if (items.length) blocks.push({ label: 'פרטי הציור', items });
  const order = [...ms.filter((m) => m.part === 'impression'), ...ms.filter((m) => m.part === 'detail')];
  const hypos = order.map((m) => m.hypo).filter((x): x is string => !!x);
  if (hypos.length) blocks.push({ label: 'פרשנות (השערות)', bullets: hypos });
  return { title, details, blocks };
}

function themes(ms: DrawingMeaning[], tone: 'base' | 'attention', max: number): { sums: string[]; evs: string[] } {
  const sums: string[] = [];
  const evs: string[] = [];
  for (const m of ms) {
    if (m.tone !== tone || !m.sum) continue;
    const i = sums.indexOf(m.sum);
    if (i < 0) {
      if (sums.length === max) continue;
      sums.push(m.sum);
      evs.push(m.ev ?? '');
    } else if (m.ev && !evs[i].includes(m.ev)) evs[i] = evs[i] ? `${evs[i]}, ${m.ev}` : m.ev;
  }
  return { sums, evs: evs.filter(Boolean) };
}

/** דוח לציור אחד או לשניהם. withSummary: סיכום משותף בסוף (בדוח המלא). */
export function drawingReading(
  input: { tree?: Observation[]; person?: Observation[] },
  withSummary = true,
): DrawingReading {
  const sections: HwSection[] = [];
  const all: DrawingMeaning[] = [];
  let drawings = 0;
  for (const kind of ['tree', 'person'] as Kind[]) {
    const obs = input[kind];
    if (!obs?.length) continue;
    const ms = found(kind, obs);
    if (!ms.length) continue;
    drawings++;
    all.push(...ms);
    sections.push(section(kind, ms));
  }
  if (!all.length) return { sections, summary: '', used: 0 };

  const base = themes(all, 'base', 4);
  const attn = themes(all, 'attention', 3);
  const text: string[] = [];
  const where = drawings > 1 ? 'בשני הציורים' : 'בציור';
  if (base.sums.length && attn.sums.length) {
    text.push(drawings > 1 ? 'שני הציורים מעלים תמות שחוזרות זו לצד זו.' : 'הציור מעלה שתי תמות זו לצד זו.');
    text.push(`מצד אחד, בולטים ${drawings > 1 ? 'בהם' : 'בו'} ${joinAnd(base.sums)} (${base.evs.join(', ')}).`);
    text.push(`מצד שני, עולים סימנים אפשריים ל${joinAnd(attn.sums)} (${attn.evs.join(', ')}).`);
  } else if (base.sums.length) {
    text.push(`${where} בולטים ${joinAnd(base.sums)} (${base.evs.join(', ')}).`);
  } else if (attn.sums.length) {
    text.push(`${where} עולים סימנים אפשריים ל${joinAnd(attn.sums)} (${attn.evs.join(', ')}).`);
  }
  if (text.length) text.push(`אלה השערות שעולות ${drawings > 1 ? 'מהציורים' : 'מהציור'} בלבד, ולא מסקנות.`);
  const summary = text.join(' ');
  if (withSummary && summary) sections.push({ title: 'סיכום', paragraphs: [summary] });
  return { sections, summary, used: all.length };
}

/** התמות של שני הציורים יחד (לסיכום המשולב). */
export function drawingThemes(input: { tree?: Observation[]; person?: Observation[] }): { base: string[]; attention: string[] } {
  const all: DrawingMeaning[] = [];
  for (const kind of ['tree', 'person'] as Kind[]) {
    const obs = input[kind];
    if (obs?.length) all.push(...found(kind, obs));
  }
  return { base: themes(all, 'base', 4).sums, attention: themes(all, 'attention', 3).sums };
}

/** הדוח כטקסט רציף. */
export function drawingReadingText(r: DrawingReading): string {
  const out: string[] = [];
  for (const s of r.sections) {
    out.push(s.title);
    for (const d of s.details ?? []) out.push(`${d.label}: ${d.value}`);
    for (const b of s.blocks ?? []) {
      out.push(`${b.label}:`);
      for (const i of b.items ?? []) out.push(`• ${i.label}: ${i.value}`);
      for (const x of b.bullets ?? []) out.push(`• ${x}`);
    }
    out.push(...(s.paragraphs ?? []));
  }
  return out.join('\n');
}
