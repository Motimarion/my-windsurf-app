// דוחות השאלונים בנוסח המקובל: אישיות (Mini-IPIP), תחומי עניין (RIASEC) וסגנון תקשורת.
// כל משפט נגזר מהציונים בלבד. בלי פרק מקורות ובלי פרק הסתייגויות.
import type { BigFiveTrait, LikertAnswers, RiasecType, ScaleScore } from '../types';
import type { HwSection } from './graphologyReading';
import { BIG_FIVE_DESCRIPTIONS, BIG_FIVE_NAMES, RIASEC_NAMES, RIASEC_ORDER } from '../data/questionnaires';
import { BF_BAND_TEXT, BF_STRENGTH, RIASEC_TEXT } from '../data/reportText';
import { COMM_AXIS_NAMES, COMM_ITEMS, COMM_STYLES, NEAR_MIDPOINT, type CommStyle } from '../data/communication';
import type { CommResult } from './communication';
import { itemScore } from './scoring';

type Band = 'low' | 'mid' | 'high';
const LEVEL: Record<Band, string> = { low: 'נמוכה', mid: 'ממוצעת', high: 'גבוהה' };
const fmt = (n: number) => n.toFixed(2);

// ---------- אישיות ----------

/** מה צפוי בהתנהגות, ונקודה אחת לתשומת לב, לכל ממד ורמה. */
export const BF_READING: Record<BigFiveTrait, Record<Band, { expect: string; caution: string }>> = {
  E: {
    high: {
      expect: 'בעבודה ובלימודים צפויה הנאה ממשימות שכוללות אנשים, שיחה ועבודת צוות, והשתתפות פעילה בדיונים.',
      caution: 'כדאי לשים לב לתת מקום גם לאחרים בשיחה, ולשמור זמן לעבודה שקטה שדורשת ריכוז.',
    },
    mid: {
      expect: 'צפויה התאמה למצב: נוחות בעבודה בקבוצה, וגם יכולת לעבוד לבד כשצריך.',
      caution: 'כדאי לשים לב מתי עולה הצורך במנוחה מאנשים, ולתכנן אותה מראש בימים עמוסים.',
    },
    low: {
      expect: 'צפויה עבודה טובה במשימות עצמאיות ובמסגרות קטנות, והעדפה של הקשבה על פני דיבור בקבוצות גדולות.',
      caution: 'כדאי לשים לב שהקול יישמע בדיונים, למשל בהכנת נקודות מראש או בשיתוף בכתב.',
    },
  },
  A: {
    high: {
      expect: 'צפויה שותפות נעימה לעבודה, תשומת לב לצרכים של אחרים ונכונות לעזור.',
      caution: 'כדאי לשים לב לא לוותר על צרכים אישיים כדי לרצות אחרים, ולהתאמן באמירת "לא".',
    },
    mid: {
      expect: 'צפוי שיתוף פעולה והתחשבות, לצד עמידה על דעה אישית כשהדבר חשוב.',
      caution: 'כדאי לשים לב לאיזון בין עזרה לאחרים לבין המשימות האישיות.',
    },
    low: {
      expect: 'צפוי מיקוד במשימה ובמטרות האישיות, והבעת עמדה עניינית גם כשהיא לא פופולרית.',
      caution: 'כדאי לשים לב לאופן שבו המסרים מתקבלים, ולהקדיש מקום גם לקשר עם האנשים.',
    },
  },
  C: {
    high: {
      expect: 'צפויים תכנון מראש, עמידה בלוחות זמנים וסיום משימות ברמה גבוהה.',
      caution: 'כדאי לשים לב שהדרישה לסדר ולדיוק לא תהפוך ללחץ, ולהשאיר מקום לגמישות.',
    },
    mid: {
      expect: 'צפויה עמידה במחויבויות, בעיקר במשימות חשובות או במשימות עם מסגרת ברורה.',
      caution: 'כדאי להיעזר ברשימות ובתזכורות במשימות פחות מעניינות.',
    },
    low: {
      expect: 'צפויות ספונטניות, הסתגלות לשינויים ויכולת לאלתר כשהתוכנית משתנה.',
      caution: 'כדאי לשים לב למשימות עם מועד הגשה, ולפרק אותן מראש לצעדים קטנים.',
    },
  },
  N: {
    high: {
      expect: 'צפויה תגובה רגשית חזקה למצבים מלחיצים, ולעיתים זיהוי של בעיות לפני אחרים.',
      caution: 'כדאי לשים לב לסימני עומס, ולמצוא דרכי הרגעה שעובדות (תנועה, שיחה, הפסקות).',
    },
    mid: {
      expect: 'צפוי איזון ברוב המצבים, עם תגובה רגשית מוגברת בתקופות עמוסות.',
      caution: 'כדאי לשים לב לתקופות לחוצות במיוחד, ולתכנן בהן זמן להתאוששות.',
    },
    low: {
      expect: 'צפויים שקט ושיקול דעת גם במצבי לחץ, ותפקיד של גורם מייצב בקבוצה.',
      caution: 'כדאי לשים לב לא להמעיט בדאגות של אחרים, גם כשהמצב נראה פשוט.',
    },
  },
  I: {
    high: {
      expect: 'צפויה הנאה מלמידה, מרעיונות חדשים ומפתרון יצירתי של בעיות.',
      caution: 'כדאי לשים לב להביא רעיונות לביצוע, ולא רק להתחיל רעיונות חדשים.',
    },
    mid: {
      expect: 'צפוי עניין ברעיונות חדשים כשהם קשורים לעשייה, ושילוב בין חדש למוכר.',
      caution: 'כדאי לחפש אתגרים שמעוררים סקרנות, כדי לשמור על עניין לאורך זמן.',
    },
    low: {
      expect: 'צפויה העדפה למשימות ברורות ומוחשיות, ולדרכים בדוקות שכבר עובדות.',
      caution: 'כדאי לשים לב לפתיחות לדרכי עבודה חדשות כשהסביבה משתנה.',
    },
  },
};

const dimName = (k: BigFiveTrait) => BIG_FIVE_NAMES[k];

export function personalityReading(scores: ScaleScore<BigFiveTrait>[]): { sections: HwSection[]; summary: string; used: number } {
  const done = scores.filter((s) => s.mean !== null && s.band) as (ScaleScore<BigFiveTrait> & { mean: number; band: Band })[];
  if (!done.length) return { sections: [], summary: '', used: 0 };
  const sorted = [...done].sort((a, b) => b.mean - a.mean);
  const raw = (s: { mean: number; total: number }) => Math.round(s.mean * s.total);
  const top = sorted[0];
  const low = sorted[sorted.length - 1];

  const sections: HwSection[] = [
    {
      title: 'פרטי השאלון',
      details: [
        { label: 'שאלון', value: 'Mini-IPIP, מודל חמשת הגורמים הגדולים של האישיות (Big Five)' },
        { label: 'מספר פריטים', value: '20 (4 לכל ממד)' },
        { label: 'סולם תשובות', value: '1–5, מ"לא מתאר אותי כלל" עד "מתאר אותי מאוד"' },
        { label: 'טווח ציון לממד', value: '4–20' },
      ],
      paragraphs: [
        'השאלון בודק חמישה ממדים רחבים של אישיות: מוחצנות, נעימות, מצפוניות, נוירוטיות (רגישות רגשית) ואינטלקט/דמיון. בכל ממד חושב סכום ארבעת הפריטים, אחרי היפוך הפריטים שמנוסחים בכיוון ההפוך. הרמה נקבעת לפי ממוצע הפריטים: מתחת ל־2.5 רמה נמוכה, מעל 3.5 רמה גבוהה, וביניהם רמה ממוצעת.',
      ],
    },
    {
      title: 'פרופיל הציונים',
      paragraphs: [
        top.key === low.key
          ? `הממד שחושב הוא ${dimName(top.key)}, ברמה ${LEVEL[top.band]}.`
          : `הממד הבולט בפרופיל הוא ${dimName(top.key)} (רמה ${LEVEL[top.band]}), והממד הנמוך ביותר הוא ${dimName(low.key)} (רמה ${LEVEL[low.band]}).`,
      ],
      tables: [
        {
          headers: ['ממד', 'ציון גולמי (4–20)', 'ממוצע (1–5)', 'רמה'],
          rows: sorted.map((s) => [dimName(s.key), String(raw(s)), fmt(s.mean), LEVEL[s.band]]),
        },
      ],
    },
    {
      title: 'פירוש לפי ממד',
      subsections: sorted.map((s) => {
        const r = BF_READING[s.key][s.band];
        return {
          title: `${dimName(s.key)}: רמה ${LEVEL[s.band]}`,
          paragraphs: [`הממד בודק ${BIG_FIVE_DESCRIPTIONS[s.key]} ${BF_BAND_TEXT[s.key].text[s.band]} ${r.expect} ${r.caution}`],
        };
      }),
    },
  ];

  const strengths = sorted
    .filter((s) => s.band !== 'mid')
    .map((s) => BF_STRENGTH[s.key][s.band as 'high' | 'low']);
  const cautions = sorted.filter((s) => s.band !== 'mid').map((s) => BF_READING[s.key][s.band].caution);
  const summary =
    strengths.length > 0
      ? `פרופיל האישיות בולט ב${dimName(top.key)}, ומעיד על ${strengths.slice(0, 3).join(', ')}.`
      : 'פרופיל האישיות מאוזן: כל הממדים ברמה ממוצעת, ללא ממד בולט במיוחד.';
  sections.push({
    title: 'סיכום',
    paragraphs: [summary],
    blocks: [
      ...(strengths.length ? [{ label: 'חוזקות אפשריות', bullets: strengths }] : []),
      {
        label: 'נקודות לתשומת לב',
        bullets: cautions.length ? cautions : sorted.slice(0, 2).map((s) => BF_READING[s.key][s.band].caution),
      },
    ],
  });
  return { sections, summary, used: done.length };
}

// ---------- תחומי עניין ----------

export const RIASEC_READING: Record<RiasecType, { enjoy: string; env: string; hobbies: string; jobs: string }> = {
  R: {
    enjoy: 'עבודה עם הידיים, עם כלים, מכונות וחומרים, ותוצאה שאפשר לראות ולמשש.',
    env: 'סביבה מעשית, בשטח או בסדנה, עם משימות ברורות',
    hobbies: 'תיקונים ובנייה, גינון, טיולים וספורט',
    jobs: 'הנדסאות, חשמלאות, מכונאות, בנייה ושיפוצים, חקלאות',
  },
  I: {
    enjoy: 'לשאול שאלות, לחקור, לנתח מידע ולהבין איך דברים עובדים.',
    env: 'סביבה שקטה שמאפשרת עבודה עצמאית ולמידה מעמיקה',
    hobbies: 'קריאה מעמיקה, חידות ומשחקי חשיבה, מדע פופולרי',
    jobs: 'מחקר, רפואה, תכנות, ניתוח נתונים, הנדסה',
  },
  A: {
    enjoy: 'ליצור, להמציא ולבטא רעיונות במילים, בצורה, בצליל או בתנועה.',
    env: 'סביבה גמישה ופחות מובנית, שמעריכה מקוריות',
    hobbies: 'כתיבה, ציור וצילום, מוזיקה, תיאטרון',
    jobs: 'עיצוב גרפי, כתיבה ועריכה, אדריכלות, מוזיקה, משחק',
  },
  S: {
    enjoy: 'לעזור, ללמד, להדריך ולהקשיב לאנשים.',
    env: 'סביבה שיתופית שעובדת עם אנשים ונותנת תחושת משמעות',
    hobbies: 'התנדבות, הדרכת קבוצות, פעילות קהילתית',
    jobs: 'הוראה, ייעוץ, הדרכה, סיעוד, עבודה סוציאלית',
  },
  E: {
    enjoy: 'להוביל, לשכנע, להחליט ולקדם יוזמות.',
    env: 'סביבה דינמית עם יעדים, תחרות והשפעה',
    hobbies: 'ארגון אירועים, יזמות קטנה, פעילות ציבורית',
    jobs: 'ניהול, יזמות, מכירות ושיווק, משפטים, תפקידים ציבוריים',
  },
  C: {
    enjoy: 'לעבוד לפי סדר, נהלים ונתונים, ולדייק בפרטים.',
    env: 'סביבה מאורגנת עם נהלים ברורים וציפיות מוגדרות',
    hobbies: 'סידור ואיסוף, תכנון תקציב, משחקי אסטרטגיה',
    jobs: 'הנהלת חשבונות, אדמיניסטרציה, ניהול מידע, בנקאות, ביקורת',
  },
};

const rName = (k: RiasecType) => RIASEC_NAMES[k];
const rShort = (k: RiasecType) => RIASEC_NAMES[k].replace(/ \([A-Z]\)$/, '');

export function interestsReading(scores: ScaleScore<RiasecType>[]): { sections: HwSection[]; summary: string; used: number } {
  if (scores.length === 0 || scores.some((s) => s.mean === null)) return { sections: [], summary: '', used: 0 };
  // מיון יציב לפי הסדר הקנוני בתיקו
  const sorted = [...scores].sort((a, b) => (b.mean as number) - (a.mean as number));
  const top3 = sorted.slice(0, 3);
  const code = top3.map((s) => s.key).join('');
  const m = (s: ScaleScore<RiasecType>) => s.mean as number;

  const notes: string[] = [];
  const fourth = sorted[3];
  if (fourth && m(top3[2]) - m(fourth) < 0.3) {
    notes.push(
      `ציונים קרובים: התחום הרביעי, ${rShort(fourth.key)}, קרוב בציונו לתחום השלישי, ולכן גם הקוד ${top3[0].key}${top3[1].key}${fourth.key} ראוי לבדיקה.`,
    );
  }
  const range = m(sorted[0]) - m(sorted[sorted.length - 1]);
  notes.push(
    range >= 1.5
      ? 'בידול הפרופיל: גבוה. יש הבדל ברור בין התחומים האהובים לבין הפחות אהובים, ולכן הקוד חד וברור.'
      : range >= 0.75
        ? 'בידול הפרופיל: בינוני. יש העדפה ברורה לחלק מהתחומים, אבל גם התחומים האחרים לא רחוקים.'
        : 'בידול הפרופיל: נמוך. הציונים קרובים זה לזה, ולכן הקוד פחות חד. כדאי לבדוק את התחומים המובילים יחד עם התחום הרביעי.',
  );
  const i0 = RIASEC_ORDER.indexOf(top3[0].key);
  const i1 = RIASEC_ORDER.indexOf(top3[1].key);
  const d = Math.min(Math.abs(i0 - i1), 6 - Math.abs(i0 - i1));
  notes.push(
    d === 1
      ? `עקביות במשושה של Holland: גבוהה. ${rShort(top3[0].key)} ו${rShort(top3[1].key)} סמוכים במשושה, ולכן הם משתלבים בקלות זה בזה.`
      : d === 2
        ? `עקביות במשושה של Holland: בינונית. ${rShort(top3[0].key)} ו${rShort(top3[1].key)} רחוקים צעד אחד זה מזה במשושה.`
        : `עקביות במשושה של Holland: נמוכה. ${rShort(top3[0].key)} ו${rShort(top3[1].key)} נמצאים בצדדים מנוגדים של המשושה, וכדאי לחפש עיסוק שמשלב ביניהם בדרך יצירתית.`,
  );

  const lows = sorted.slice(-2);
  const summary = `קוד הולנד הוא ${code}: עניין מוביל ב${RIASEC_TEXT[top3[0].key].desc}, ואחריו ב${RIASEC_TEXT[top3[1].key].desc}.`;

  const sections: HwSection[] = [
    {
      title: 'פרטי השאלון',
      details: [
        { label: 'שאלון', value: 'תחומי עניין תעסוקתיים לפי מודל Holland (RIASEC)' },
        { label: 'מספר פריטים', value: '30 (5 לכל תחום)' },
        { label: 'סולם תשובות', value: '1–5, מ"לא הייתי נהנה/ית כלל" עד "הייתי נהנה/ית מאוד"' },
        { label: 'ציון לתחום', value: 'ממוצע הפריטים, 1–5' },
      ],
      paragraphs: [
        'המודל מחלק את תחומי העניין לשישה טיפוסים: מעשי (R), חקרני (I), אמנותי (A), חברתי (S), יזמי (E) ומנהלי־מסורתי (C). שלושת התחומים עם הציון הגבוה ביותר יוצרים את "קוד הולנד", שמסכם את סוג העבודה והסביבה שמעוררים עניין.',
      ],
    },
    {
      title: `קוד הולנד: ${code} (${top3.map((s) => rShort(s.key)).join(', ')})`,
      tables: [
        {
          headers: ['תחום', 'ציון (1–5)', 'דירוג'],
          rows: sorted.map((s, i) => [rName(s.key), fmt(m(s)), String(i + 1)]),
        },
      ],
      notes,
    },
    {
      title: 'פירוש שלושת התחומים המובילים',
      subsections: top3.map((s, i) => ({
        title: `${i + 1}. ${rName(s.key)}: ציון ${fmt(m(s))}`,
        paragraphs: [
          `תחום זה מתאר עניין ב${RIASEC_TEXT[s.key].desc}. מי שהתחום הזה בולט אצלו בדרך כלל אוהב ${RIASEC_READING[s.key].enjoy} סביבה מתאימה: ${RIASEC_READING[s.key].env}.`,
        ],
      })).concat({
        title: 'תחומים נמוכים',
        paragraphs: [
          `${lows.map((s) => `${rShort(s.key)} (${fmt(m(s))})`).join(' ו')}. עיסוקים שנשענים בעיקר על ${lows.map((s) => `התחום ה${rShort(s.key)}`).join(' או על ')} צפויים לעורר פחות עניין.`,
        ],
      }),
    },
    {
      title: 'תחומי עיסוק לבדיקה',
      tables: [
        {
          headers: ['תחום', 'עיסוקים לדוגמה'],
          rows: top3.map((s) => [rName(s.key), RIASEC_READING[s.key].jobs]),
        },
      ],
      notes: [
        `סביבת עבודה מתאימה: ${RIASEC_READING[top3[0].key].env}, ובמידה מסוימת גם ${RIASEC_READING[top3[1].key].env}.`,
        `תחביבים שמתאימים לקוד: ${top3.map((s) => RIASEC_READING[s.key].hobbies).join('; ')}.`,
      ],
    },
    {
      title: 'איך להשתמש בדוח',
      bullets: [
        'לבחור שניים־שלושה עיסוקים מהטבלה ולקרוא עליהם: מה עושים ביום עבודה רגיל ומה צריך ללמוד.',
        'לשוחח עם אנשים שעובדים בתחומים האלה, או לבקר במקום עבודה.',
        'להשוות את הקוד לחוויות קודמות: באילו משימות הייתה הנאה ובאילו פחות.',
        'לחזור לדוח לפני החלטה על לימודים או על שינוי תפקיד.',
      ],
    },
  ];
  return { sections, summary, used: scores.length };
}

// ---------- סגנון תקשורת ----------

export const COMM_READING: Record<
  CommStyle,
  { conversation: string; meetings: string; conflict: string; decisions: string; writing: string; helps: string[]; watch: string[] }
> = {
  driver: {
    conversation: 'ישיר/ה וממוקד/ת, מגיע/ה מהר לשורה התחתונה.',
    meetings: 'מוביל/ה את הדיון לעבר החלטה ומחלק/ת משימות.',
    conflict: 'מתמודד/ת ישירות ובקצב מהיר, ומתמקד/ת בפתרון.',
    decisions: 'מחליט/ה מהר, גם על בסיס מידע חלקי.',
    writing: 'הודעות קצרות, עם שורה תחתונה ובקשה ברורה.',
    helps: ['להגיע מוכנים ולדבר בקצרה', 'להציג אפשרויות ותוצאות צפויות', 'לתת מקום להחלטה ולא להאריך בפרטים'],
    watch: ['לתת לאחרים זמן לסיים את דבריהם', 'לשאול לדעתם של השקטים בחדר', 'לבדוק איך המסר התקבל, ולא רק אם הובן'],
  },
  promoter: {
    conversation: 'חם/ה ומלא/ת אנרגיה, משתמש/ת בסיפורים ובדוגמאות.',
    meetings: 'מעלה רעיונות, מלהיב/ה ומגייס/ת אנשים סביב חזון.',
    conflict: 'מנסה לשמור על אווירה טובה, ולעיתים מגיב/ה ברגש.',
    decisions: 'מחליט/ה לפי תחושה ולפי ההתלהבות של האנשים מסביב.',
    writing: 'הודעות חמות ומלאות רעיונות, לעיתים ארוכות מהנדרש.',
    helps: ['לתת מקום לרעיונות ולשיחה', 'להכיר בתרומה בפומבי', 'לסכם בכתב מה הוחלט ומי עושה מה'],
    watch: ['לבדוק פרטים לפני התחייבות', 'לעקוב אחרי הביצוע גם אחרי שההתלהבות יורדת', 'לתת מקום לנתונים ולספקות של אחרים'],
  },
  supporter: {
    conversation: 'מקשיב/ה, סבלני/ת ומתעניין/ת באדם שמולו.',
    meetings: 'תורם/ת לאווירה טובה, מגשר/ת ומחפש/ת הסכמה.',
    conflict: 'נוטה להימנע מעימות ישיר ולהרגיע את הרוחות.',
    decisions: 'מעדיף/ה להחליט בהסכמה ואחרי התייעצות.',
    writing: 'הודעות אדיבות ואישיות, עם התחשבות ברגשות הנמען.',
    helps: ['שיחה רגועה ואישית', 'זמן לחשוב לפני תשובה', 'שאלה ישירה לדעה, בלי לחץ'],
    watch: ['להביע אי־הסכמה בזמן, לפני שהיא מצטברת', 'לומר "לא" כשצריך', 'לא לקחת על עצמו/ה יותר מדי כדי לעזור'],
  },
  analyzer: {
    conversation: 'שקול/ה ומדויק/ת, שואל/ת שאלות לפני שמביע/ה עמדה.',
    meetings: 'מביא/ה נתונים, בודק/ת סיכונים ומעיר/ה על פרטים.',
    conflict: 'נשען/ת על עובדות ונימוקים, ולעיתים מתרחק/ת רגשית.',
    decisions: 'מחליט/ה אחרי איסוף מידע ובחינת חלופות.',
    writing: 'הודעות מסודרות ומפורטות, עם נימוקים.',
    helps: ['מידע מסודר מראש', 'נימוקים ונתונים', 'זמן לעבור על החומר לפני החלטה'],
    watch: ['להחליט גם כשאין את כל המידע', 'לשתף מחשבות בשלב מוקדם', 'לבטא גם הערכה ורגש, ולא רק ניתוח'],
  },
};

const AXIS_WHAT = {
  AS: 'עד כמה אדם מוביל, אומר ומחליט (גבוה) או שואל, מקשיב ומתאים את עצמו (נמוך)',
  RS: 'עד כמה אדם מבטא רגש ומתמקד בקשר (גבוה) או שומר על איפוק ומתמקד במשימה (נמוך)',
} as const;

const position = (mean: number) =>
  Math.abs(mean - 3) < NEAR_MIDPOINT ? 'קרוב לאמצע' : mean >= 3 ? 'מעל האמצע' : 'מתחת לאמצע';

export function communicationReading(
  result: CommResult | null,
  answers?: LikertAnswers,
): { sections: HwSection[]; summary: string; used: number } {
  if (!result) return { sections: [], summary: '', used: 0 };
  const st = COMM_STYLES[result.style];
  const rd = COMM_READING[result.style];
  const blendNames = result.blend.map((b) => COMM_STYLES[b].name);
  const headline = `הסגנון הבולט: ${st.name}${blendNames.length ? `, עם נגיעות של ${blendNames.join(' ו')}` : ''}`;
  const summary = `סגנון התקשורת הבולט הוא ${st.name}${blendNames.length ? `, עם נגיעות של ${blendNames.join(' ו')}` : ''}. מי שהסגנון שלו ${st.name} ${st.tendency}`;
  const mark = (s: CommStyle) => COMM_STYLES[s].name + (s === result.style ? ' ✔' : result.blend.includes(s) ? ' (נגיעה)' : '');

  const sections: HwSection[] = [
    {
      title: 'פרטי השאלון והמודל',
      details: [
        { label: 'מודל', value: 'הסגנונות החברתיים (Merrill & Reid): תומך, מקדם, מנתח, משימתי' },
        { label: 'מספר פריטים', value: '16 (8 לכל ציר)' },
        { label: 'ציון', value: 'ממוצע 1–5 לכל ציר, אחרי היפוך הפריטים ההפוכים' },
      ],
      paragraphs: [
        'המודל ממקם כל אדם על שני צירים. ציר האסרטיביות בודק עד כמה אדם נוטה להוביל ולומר, או לשאול ולהקשיב. ציר ההיענות הרגשית בודק עד כמה אדם מבטא רגש ומתמקד בקשר, או שומר על איפוק ומתמקד במשימה. השילוב של שני הצירים יוצר ארבעה סגנונות.',
      ],
    },
    {
      title: headline,
      tables: [
        {
          headers: ['ציר', 'מה הציר בודק', 'ציון', 'מיקום ביחס לאמצע (3)'],
          rows: result.axes.map((a) => [COMM_AXIS_NAMES[a.key].name, AXIS_WHAT[a.key], fmt(a.mean as number), position(a.mean as number)]),
        },
        {
          headers: ['', 'היענות רגשית נמוכה', 'היענות רגשית גבוהה'],
          rows: [
            ['אסרטיביות גבוהה', mark('driver'), mark('promoter')],
            ['אסרטיביות נמוכה', mark('analyzer'), mark('supporter')],
          ],
        },
      ],
      notes: [
        `מי שהסגנון שלו ${st.name} ${st.tendency}${
          result.nearMidpoint
            ? ` ציון שקרוב לאמצע הסולם (פחות מ־${NEAR_MIDPOINT} מ־3) מוסיף נגיעה של הסגנון השכן, ולכן התמונה היא שילוב ולא סגנון חד.`
            : ''
        }`,
      ],
    },
    {
      title: `איך ${st.name} מתקשר/ת`,
      blocks: [
        {
          label: 'בפירוט',
          items: [
            { label: 'בשיחה', value: rd.conversation },
            { label: 'בישיבות ובקבוצה', value: rd.meetings },
            { label: 'בקונפליקט', value: rd.conflict },
            { label: 'בקבלת החלטות', value: rd.decisions },
            { label: 'בכתב', value: rd.writing },
          ],
        },
      ],
    },
    { title: 'מה עוזר בתקשורת', bullets: rd.helps },
    { title: 'נקודות לתשומת לב', bullets: [st.watch, ...rd.watch] },
    {
      title: 'מול סגנונות אחרים',
      tables: [
        {
          headers: ['סגנון', 'מה מאפיין אותו', 'מה עוזר בתקשורת איתו'],
          rows: (Object.keys(COMM_STYLES) as CommStyle[])
            .filter((s) => s !== result.style)
            .map((s) => [COMM_STYLES[s].name, COMM_STYLES[s].tendency, COMM_STYLES[s].helps]),
        },
      ],
    },
  ];

  if (answers) {
    const rows = COMM_ITEMS.filter((i) => answers[i.id] !== undefined).map((i) => [
      i.text + (i.reverse ? ' (הפוך)' : ''),
      COMM_AXIS_NAMES[i.scale].name,
      String(answers[i.id]),
      String(itemScore(answers[i.id], i.reverse)),
    ]);
    if (rows.length) {
      sections.push({
        title: 'פירוט התשובות',
        tables: [{ headers: ['פריט', 'ציר', 'תשובה', 'ציון בחישוב'], rows }],
        notes: ['בפריטים שמסומנים "הפוך" הציון בחישוב הוא 6 פחות התשובה.'],
      });
    }
  }
  return { sections, summary, used: result.axes.length };
}
