// סיכום משולב: נכתב אחרי כל הדוחות האחרים, ומחבר אותם לתמונה אחת בפרוזה רציפה.
// בנוסח הדוגמה המקובלת: בלי לציין מאיזה כלי הגיע כל דבר, בלי מקורות ובלי הסתייגויות.
import type { BigFiveTrait, ChannelId, Personal, Report, RiasecType } from '../types';
import { RIASEC_NAMES } from '../data/questionnaires';
import { COMM_STYLES } from '../data/communication';
import { ageAt } from '../data/personal';
import { PORTRAIT_BF } from './portrait';
import { BF_READING, COMM_READING, RIASEC_READING } from './questionnaireReadings';
import { handOf, palmReading } from './palmReading';
import { graphologyMeanings, type HwSection } from './graphologyReading';
import { drawingThemes } from './drawingReading';

type Band = 'low' | 'mid' | 'high';

export interface CombinedSummary {
  sections: HwSection[];
  /** כמה ממצאים נכנסו לסיכום (0: אין מה לסכם). */
  used: number;
}

const joinAnd = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} ו${xs[xs.length - 1]}`);
/** המשפט בלי המונח המקצועי שבסוגריים. */
const plain = (s: string) => s.replace(/\s*\([^)]*\)/g, '');
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const rShort = (k: RiasecType) => RIASEC_NAMES[k].replace(/ \([A-Z]\)$/, '');
/** "התחום החקרני, האמנותי והחברתי" */
const rDomains = (ks: RiasecType[]) =>
  ks.length === 1 ? `התחום ה${rShort(ks[0])}` : `התחומים ${joinAnd(ks.map((k) => `ה${rShort(k)}`))}`;
/** רשימת צירופים שיש בהם פסיקים משלהם: ", וגם" מונע בלבול. */
const joinAlso = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join('; ')}, וגם ${xs[xs.length - 1]}`);
const FINAL: Record<string, string> = { 'ם': 'מ', 'ן': 'נ', 'ץ': 'צ', 'ף': 'פ', 'ך': 'כ' };

/** "ישיר/ה" → "ישיר" או "ישירה" לפי המגדר שנבחר; בלי מגדר — נשאר בלשון כפולה. */
export function gendered(text: string, gender: Personal['gender'] | undefined): string {
  if (gender === 'זכר') return text.replace(/([֐-׿]+)\/[֐-׿]{1,2}(?![֐-׿])/g, '$1');
  if (gender === 'נקבה')
    return text.replace(/([֐-׿]+)\/([֐-׿]{1,2})(?![֐-׿])/g, (_, w: string, s: string) =>
      w.endsWith('ו') && s === 'ה' ? `${w.slice(0, -1)}ה` : `${w.slice(0, -1)}${FINAL[w[w.length - 1]] ?? w[w.length - 1]}${s}`,
    );
  return text;
}

// מפתחות הקריאה בכף היד לפי תחום.
const PALM_WILL = ['thumb', 'indexRing', 'jupiter', 'tips', 'lifeArc', 'lifeDepth', 'sun', 'fate', 'mars', 'saturn'];
const PALM_THINK = ['headShape', 'headLen', 'headMarks', 'luna', 'apollo', 'mercury', 'headLife'];
const PALM_EMO = ['heartShape', 'heartEnd', 'heartMarks', 'venus', 'union'];

export function combinedSummary(report: Report, personal?: Personal, at = new Date()): CombinedSummary {
  const g = personal?.gender;
  let used = 0;

  // ---------- האיסוף ----------
  const bf = new Map<BigFiveTrait, Band>();
  for (const b of report.bigFive) if (b.band) bf.set(b.key, b.band);
  used += bf.size;
  const bfLine = (k: BigFiveTrait) => (bf.has(k) ? plain(PORTRAIT_BF[k][bf.get(k)!].line) : '');

  const palmCh = report.channels.find((c) => c.channel.startsWith('palm') && c.observations.length);
  const palmTraits = palmCh ? palmReading(palmCh.observations, handOf(palmCh.channel)).traits : {};
  const palmOf = (keys: string[], max: number) => uniq(keys.map((k) => palmTraits[k] ?? '')).slice(0, max);
  used += Object.keys(palmTraits).length;

  const hwCh = report.channels.find((c) => c.channel === 'handwriting' && c.observations.length);
  const hw = hwCh ? graphologyMeanings(hwCh.observations) : [];
  const hwOf = (areas: string[], max: number) => uniq(hw.filter((m) => areas.includes(m.area)).map((m) => m.meaning)).slice(0, max);
  used += hw.length;

  const obsOf = (id: ChannelId) => report.channels.find((c) => c.channel === id)?.observations;
  const dr = drawingThemes({ tree: obsOf('drawingTree'), person: obsOf('drawingPerson') });
  used += dr.base.length + dr.attention.length;

  const comm = report.communication;
  if (comm) used++;
  const ranked = [...report.riasec].sort((a, b) => (b.mean ?? 0) - (a.mean ?? 0));
  const topR = report.hollandCode ? ([...report.hollandCode].slice(0, 3) as RiasecType[]) : [];
  const lowR = topR.length ? ranked.slice(-2).map((s) => s.key).filter((k) => !topR.includes(k)) : [];
  used += topR.length;

  if (!used) return { sections: [], used: 0 };

  const sections: HwSection[] = [];

  // ---------- פרטים ----------
  const details: { label: string; value: string }[] = [];
  if (personal?.fullName?.trim()) details.push({ label: 'שם', value: personal.fullName.trim() });
  const age = ageAt(personal?.birthDate, at);
  if (age !== null) details.push({ label: 'גיל', value: String(age) });
  if (personal?.occupation?.trim()) details.push({ label: 'עיסוק נוכחי', value: personal.occupation.trim() });
  details.push({ label: 'הופק', value: 'אוטומטית, אחרי הפקת כל הדוחות האחרים' });
  sections.push({ title: 'פרטים', details });

  // ---------- בקווים כלליים ----------
  const lead = [...bf.entries()].sort(([, a], [, b]) => Number(a === 'mid') - Number(b === 'mid'));
  const shorts = lead.slice(0, 3).map(([k, b]) => PORTRAIT_BF[k][b].short);
  const general: string[] = [];
  if (shorts.length) general.push(`בקווים כלליים עולה תמונה של ${joinAnd(shorts)}.`);
  else {
    const any = uniq([...palmOf([...PALM_WILL, ...PALM_EMO], 2), ...hwOf(['will', 'emotion'], 1), ...dr.base.slice(0, 1)]);
    if (any.length) general.push(`בקווים כלליים בולטים ${joinAnd(any)}.`);
  }
  if (comm) {
    const def = COMM_STYLES[comm.style];
    general.push(`בקשר עם אחרים בולט הסגנון ה${def.name}: ${gendered(def.tendency, g)}`);
  }
  if (topR.length) general.push(`העניין נמשך בעיקר אל ${rDomains(topR.slice(0, 2))}.`);
  if (general.length) sections.push({ title: 'בקווים כלליים', paragraphs: [general.join(' ')] });

  // ---------- מי עומד כאן ----------
  const who = [bfLine('E'), bfLine('C')].filter(Boolean);
  const willTraits = palmOf(['thumb', 'indexRing', 'jupiter', 'tips'], 2);
  if (willTraits.length) who.push(`לצד זה עולים ${joinAlso(willTraits)}.`);
  if (who.length) sections.push({ title: 'מי עומד כאן', paragraphs: [who.join(' ')] });

  // ---------- רגש ויחסים ----------
  const emo = [bfLine('A'), bfLine('N')].filter(Boolean);
  const emoT = uniq([...palmOf(PALM_EMO, 1), ...hwOf(['emotion'], 1)]).slice(0, 2);
  if (emoT.length) emo.push(`בעולם הרגשי ניכרים ${joinAlso(emoT)}.`);
  const spacing = hwOf(['layout'], 1);
  if (spacing.length) emo.push(`ביחסים עם אחרים יש ${spacing[0]}.`);
  if (emo.length) sections.push({ title: 'רגש ויחסים', paragraphs: [emo.join(' ')] });

  // ---------- חשיבה ודמיון ----------
  const think = [bfLine('I')].filter(Boolean);
  const thinkT = uniq([...palmOf(PALM_THINK, 2), ...hwOf(['thinking'], 1)]).slice(0, 3);
  if (thinkT.length) think.push(`בדרך החשיבה ניכרים ${joinAlso(thinkT)}.`);
  if (think.length) sections.push({ title: 'חשיבה ודמיון', paragraphs: [think.join(' ')] });

  // ---------- אנרגיה, דרך ויציבות ----------
  const energy: string[] = [];
  const energyT = uniq([...palmOf(['lifeArc', 'lifeDepth', 'fate', 'sun', 'mars', 'saturn'], 2), ...hwOf(['will'], 1)]).slice(0, 3);
  if (energyT.length) energy.push(`באנרגיה ובדרך בולטים ${joinAlso(energyT)}.`);
  if (dr.base.length) energy.push(`עולים גם ${joinAnd(dr.base.slice(0, 3))}.`);
  if (energy.length) sections.push({ title: 'אנרגיה, דרך ויציבות', paragraphs: [energy.join(' ')] });

  // ---------- בשיחה ובעבודה עם אחרים ----------
  if (comm) {
    const c = COMM_READING[comm.style];
    sections.push({
      title: 'בשיחה ובעבודה עם אחרים',
      paragraphs: [
        gendered(`בשיחה: ${c.conversation} בעבודה משותפת: ${c.meetings} כשיש מחלוקת: ${c.conflict} בקבלת החלטות: ${c.decisions}`, g),
        `מה שעוזר בתקשורת: ${joinAnd(c.helps)}.`,
      ],
    });
  }

  // ---------- מה מושך את העניין ----------
  if (topR.length) {
    const ps = topR.map((k) => `${rShort(k)}: ${RIASEC_READING[k].enjoy}`);
    const p = [`בראש תחומי העניין עומדים ${rDomains(topR)}.`, ...ps];
    if (lowR.length) p.push(`פחות מושכים ${rDomains(lowR)}.`);
    sections.push({ title: 'מה מושך את העניין', paragraphs: [p.join(' ')] });
  }

  // ---------- החוט המקשר ----------
  const THEME_PHRASE: Record<string, string> = {
    extraversion: 'היחס לאנשים ולחברה',
    warmth: 'החום והקשב לאחרים',
    order: 'הסדר והשיטתיות',
    stability: 'האופן שבו רגשות נחווים',
    imagination: 'הסקרנות והדמיון',
  };
  const agreeing = report.synthesis.themes
    .filter((t) => t.id !== 'other')
    .map((t) => ({ id: t.id, n: t.entries.filter((e) => e.vs === 'match').length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => THEME_PHRASE[x.id])
    .filter(Boolean)
    .slice(0, 2);
  const thread: string[] = [];
  if (agreeing.length) thread.push(`מה שחוזר שוב ושוב לאורך כל התמונה הוא ${agreeing.join(', וגם ')}. כאן התמונה עקבית במיוחד.`);
  else if (shorts.length) thread.push(`החוט שמחבר את התמונה הוא ${shorts[0]}, שחוזר בכמה אופנים לאורך הדרך.`);
  if (thread.length) sections.push({ title: 'החוט המקשר', paragraphs: thread });

  // ---------- חוזקות בולטות ----------
  const strengths = uniq([
    ...lead.filter(([, b]) => b !== 'mid').map(([k, b]) => PORTRAIT_BF[k][b].short),
    ...hw.map((m) => m.strength ?? ''),
    ...dr.base,
    ...palmOf([...PALM_WILL, ...PALM_EMO], 2),
  ]).slice(0, 6);
  if (strengths.length) sections.push({ title: 'חוזקות בולטות', bullets: strengths });

  // ---------- נקודות לצמיחה ----------
  const growth = uniq([
    ...lead.slice(0, 2).map(([k, b]) => BF_READING[k][b].caution),
    ...(comm ? COMM_READING[comm.style].watch.slice(0, 1).map((w) => gendered(`${w}.`, g)) : []),
    ...hw.map((m) => (m.attention ? `תשומת לב ל${m.attention}.` : '')),
    ...dr.attention.map((s) => `תשומת לב ל${s}.`),
  ]).slice(0, 4);
  if (growth.length) sections.push({ title: 'נקודות לצמיחה', bullets: growth });

  // ---------- כיוונים שכדאי לבחון ----------
  if (topR.length) {
    sections.push({
      title: 'כיוונים שכדאי לבחון',
      bullets: topR.map((k) => `${rShort(k)}: ${RIASEC_READING[k].jobs}. סביבה מתאימה: ${RIASEC_READING[k].env}.`),
    });
  }

  return { sections, used };
}
