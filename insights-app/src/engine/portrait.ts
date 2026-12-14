// דיוקן אישי: כל הערוצים בקול אחד, בשפה נגישה עם מונחים מקצועיים במקומם.
// בלי הסתייגויות בתוך הטקסט (ההבהרה מופיעה פעם אחת במסך הפתיחה), ובלי שום אמירה על
// בריאות, בריאות הנפש או התאמה לעבודה. הניסוח בצירופי שם, כדי שלא יהיה תלוי במגדר.
import type { BigFiveTrait, ChannelId, Report, RiasecType } from '../types';
import { RIASEC_NAMES } from '../data/questionnaires';
import { RIASEC_TEXT } from '../data/reportText';
import { COMM_STYLES } from '../data/communication';
import { palmReading } from './palmReading';

type Band = 'low' | 'mid' | 'high';

/** לכל תכונה ורמה: צירוף קצר לשורת הפתיחה, ומשפט עם המונח המקצועי בסוגריים. */
export const PORTRAIT_BF: Record<BigFiveTrait, Record<Band, { short: string; line: string }>> = {
  E: {
    high: { short: 'חברותיות ואנרגיה', line: 'האנרגיה מגיעה מאנשים: נוחות בשיחה פתוחה, במרכז העניינים ובקבוצה (מוחצנות גבוהה).' },
    mid: { short: 'איזון בין חברה לשקט', line: 'מעבר נוח בין חברה לזמן לבד, לפי מה שהמצב מזמין (מוחצנות בינונית).' },
    low: { short: 'שקט פנימי ועומק', line: 'האנרגיה נטענת בשקט ובמסגרות קטנות, עם העדפה לשיחה עמוקה על פני רעש (מופנמות).' },
  },
  A: {
    high: { short: 'חום ואמפתיה', line: 'קשב לרגשות של אחרים ורצון לשתף פעולה ולעזור (נעימות גבוהה).' },
    mid: { short: 'התחשבות לצד עמידה על שלך', line: 'התחשבות באחרים בלי לוותר על הצרכים והדעות האישיים (נעימות בינונית).' },
    low: { short: 'ישירות ועצמאות', line: 'אמירה ישירה של הדעה ועצמאות מחשבתית, גם כשהסביבה חושבת אחרת (נעימות נמוכה).' },
  },
  C: {
    high: { short: 'סדר ושיטתיות', line: 'אהבה לתכנון, לסגירת משימות ולסדר ברור (מצפוניות גבוהה).' },
    mid: { short: 'סדר גמיש', line: 'הקפדה על סדר כשזה חשוב, וגמישות כשאפשר (מצפוניות בינונית).' },
    low: { short: 'ספונטניות וגמישות', line: 'זרימה עם מה שקורה, אלתור ופחות היצמדות לתוכניות (מצפוניות נמוכה).' },
  },
  // N גבוה הוא רגישות רגשית; הניסוח נשאר בתחום מזג ותגובה, לא בתחום בריאות הנפש.
  N: {
    high: { short: 'רגישות ועוצמה רגשית', line: 'דברים נחווים בעוצמה, עם תגובה מהירה למה שקורה מסביב (רגישות רגשית גבוהה).' },
    mid: { short: 'יציבות עם רגישות', line: 'שמירה על איזון ברוב המצבים, עם רגישות כשמשהו נוגע באמת (יציבות רגשית בינונית).' },
    low: { short: 'קור רוח', line: 'רוגע ויציבות, גם כשיש לחץ או אי ודאות (יציבות רגשית גבוהה).' },
  },
  I: {
    high: { short: 'סקרנות ודמיון', line: 'משיכה לרעיונות חדשים, לדמיון ולשיחה מופשטת (פתיחות לחוויה גבוהה).' },
    mid: { short: 'סקרנות מעשית', line: 'שילוב של סקרנות לרעיונות חדשים עם העדפה למה שעובד (פתיחות לחוויה בינונית).' },
    low: { short: 'מעשיות ושורשיות', line: 'העדפה למוכר ולמוכח, ומיקוד במה שאפשר ליישם כאן ועכשיו (פתיחות לחוויה נמוכה).' },
  },
};

/** ריכוך של מסורות שמנוסחות בשפה שלילית או קרובה לתחום בריאות הנפש. */
const SOFTEN: Record<string, string> = {
  'חוסר ביטחון': 'צניעות ונטייה לתפוס מעט מקום',
  'עייפות': 'צורך בהאטה ובמנוחה',
  'קושי ביצירת קשר': 'זהירות לפני שנפתחים לאחרים',
  'ריחוק חברתי': 'שמירה על מרחב אישי',
  'רגישות': 'רגישות לסביבה',
};

/** החלק שאחרי "מבטא/ת/ים/ות" ועד הנקודה, בלי הערות בסוגריים. */
export function traitFromTradition(text: string): string | null {
  const m = /מבטא(?:ת|ים|ות)?\s+([^.(]+)/.exec(text);
  if (!m) return null;
  const t = m[1].trim();
  return SOFTEN[t] ?? t;
}

const joinAnd = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} ו${xs[xs.length - 1]}`);
/** חיבור של צירופים שיש בהם פסיקים או ו׳ משלהם: ", וגם" מונע בלבול. */
const joinAlso = (xs: string[], pre = '') => xs.map((x) => `${pre}${x}`).join(', וגם ');
const withL = (xs: string[]) => joinAlso(xs, 'ל');

export interface PortraitPart {
  id: 'self' | 'talk' | 'interests' | 'palm' | 'handwriting' | 'drawings' | 'thread';
  title: string;
  text: string;
}

export interface Portrait {
  headline: string;
  parts: PortraitPart[];
}

function channelTraits(report: Report, pred: (c: ChannelId) => boolean, max: number): string[] {
  const out: string[] = [];
  for (const c of report.channels.filter((x) => pred(x.channel))) {
    for (const t of c.traditions) {
      const tr = traitFromTradition(t.text);
      if (tr && !out.includes(tr)) out.push(tr);
      if (out.length === max) return out;
    }
  }
  return out;
}

const THEME_SHORT: Record<string, string> = {
  extraversion: 'היחס לאנשים ולחברה',
  warmth: 'החום והקשב לאחרים',
  order: 'הסדר והשיטתיות',
  stability: 'האופן שבו רגשות נחווים',
  imagination: 'הסקרנות והדמיון',
};

export function personPortrait(report: Report): Portrait {
  const parts: PortraitPart[] = [];
  const scored = report.bigFive.filter((b) => b.band);
  const order = (b: (typeof scored)[number]) => (b.band === 'mid' ? 1 : 0);
  const lead = [...scored].sort((a, b) => order(a) - order(b));
  const shorts = lead.slice(0, 3).map((b) => PORTRAIT_BF[b.key][b.band as Band].short);

  if (scored.length) {
    parts.push({ id: 'self', title: 'מי עומד כאן', text: lead.map((b) => PORTRAIT_BF[b.key][b.band as Band].line).join(' ') });
  }

  if (report.communication) {
    const c = report.communication;
    const def = COMM_STYLES[c.style];
    const blend = c.blend.length ? ` עם נגיעות של הסגנון ה${c.blend.map((s) => COMM_STYLES[s].name).join(' וה')}` : '';
    parts.push({ id: 'talk', title: 'בשיחה ובעבודה עם אחרים', text: `סגנון התקשורת הבולט הוא ה${def.name}${blend}: ${def.tendency}` });
  }

  if (report.hollandCode) {
    const ks = [...report.hollandCode].slice(0, 2) as RiasecType[];
    const names = ks.map((k) => RIASEC_NAMES[k]);
    const descs = ks.map((k) => RIASEC_TEXT[k].desc);
    parts.push({
      id: 'interests',
      title: 'מה מושך את העניין',
      text: `בתחומי העניין (מודל Holland) בולטים ${joinAnd(names)}: משיכה ${joinAlso(descs, 'ל')}.`,
    });
  }

  const palmCh = report.channels.find((c) => c.channel.startsWith('palm') && c.observations.length);
  if (palmCh) {
    const r = palmReading(palmCh.observations);
    const bits: string[] = [];
    if (r.element) bits.push(`זוהי ${r.element.name}: ${r.element.text}.`);
    const first = r.lines.slice(0, 2).map((l) => l.text);
    bits.push(...first);
    if (bits.length) parts.push({ id: 'palm', title: 'מה כף היד מספרת', text: bits.join(' ') });
  }

  const hw = channelTraits(report, (c) => c === 'handwriting', 2);
  if (hw.length) parts.push({ id: 'handwriting', title: 'מה הכתב מספר', text: `בקריאה גרפולוגית, צורת הכתב נקשרת ${withL(hw)}.` });

  const dr = channelTraits(report, (c) => c.startsWith('drawing'), 2);
  if (dr.length) parts.push({ id: 'drawings', title: 'מה הציורים מספרים', text: `בפרשנות ההשלכתית של הציורים (מבחן העץ ובית־עץ־אדם), הסימנים מצביעים ${joinAlso(dr, 'על ')}.` });

  // החוט המקשר: נושא שבו המסורות והשאלון הולכים באותו כיוון.
  const agreeing = report.synthesis.themes
    .filter((t) => t.id !== 'other')
    .map((t) => ({ t, n: t.entries.filter((e) => e.vs === 'match').length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  if (agreeing.length) {
    const top = agreeing.slice(0, 2).map((x) => THEME_SHORT[x.t.id]).filter(Boolean);
    parts.push({
      id: 'thread',
      title: 'החוט המקשר',
      text: `הנקודה שחוזרת גם בשאלונים וגם בתוצרים היא ${joinAlso(top)}. כאן התמונה עקבית במיוחד.`,
    });
  }

  const headline = shorts.length ? `בקווים כלליים עולה תמונה של ${joinAnd(shorts)}.` : 'השאלונים עוד לא הושלמו, ולכן הדיוקן נשען על התוצרים בלבד.';
  return { headline, parts };
}

/** הדיוקן כטקסט רציף, להעתקה. */
export function portraitText(p: Portrait): string {
  return [p.headline, ...p.parts.map((x) => `${x.title}: ${x.text}`)].join('\n');
}
