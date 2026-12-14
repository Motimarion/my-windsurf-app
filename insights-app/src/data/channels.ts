import type { BlockReason, ChannelId, Observation, TraditionNote } from '../types';
import { PALM_FEATURE_DEFS, PALM_READINGS, palmId, palmLabel, palmTraditionText } from './palm';
import { HW_EXTRA_FEATURES, HW_EXTRA_TRADITIONS } from './graphology';
import { DRAWING_LINE_FEATURE } from './drawingMeanings';

export interface FeatureDef {
  id: string;
  label: string;
  options: string[];
  /** מאפיין שמחושב אוטומטית מהפיקסלים (ולא מסומן ידנית). */
  computed?: boolean;
  /** נמדד בקוד מנקודות היד כשהמדידה אמינה, ואפשר לתקן ידנית (כף היד בלבד). */
  measured?: boolean;
  /** כותרת קבוצה שמוצגת לפני המאפיין (כף היד בלבד). */
  group?: string;
}

export interface ChannelDef {
  id: ChannelId;
  title: string;
  short: string;
  icon: string;
  kind: 'palm' | 'handwriting' | 'drawing';
  instructions: string[];
  features: FeatureDef[];
}

/**
 * ערך אחיד לכל מאפיין שאי אפשר לקבוע מהתמונה. מותר בכל מאפיין שאינו מחושב, עם סיבת חסימה.
 * עד 25.11.2026 חלק מהמאפיינים כללו את "לא ניתן לזהות" ברשימה; ערך ישן כזה מתורגם לערך הזה בקריאה.
 */
export const UNDETERMINED = 'לא ניתן לקבוע';
const LEGACY_UNDETERMINED = ['לא ניתן לזהות'];

/** סיבות חסימה למאפיין בודד. אלה דיווחים (של אדם או של המודל), לא מדידה של התמונה. */
export const BLOCK_REASONS: BlockReason[] = ['תאורה', 'טשטוש', 'הסתרה', 'זווית', 'אחר'];

/**
 * מאפיינים שהוסרו מהסכמה. תצפיות ישנות שלהם נשארות באחסון המקומי (לא מוחקים נתונים),
 * אבל לא נכנסות לדוח, לשילוב, לבקשה למודל או להשוואה.
 */
export const RETIRED_FEATURES: Record<string, string> = {
  'hw.pressure': 'לחץ כתיבה לא ניתן להסקה מצילום סטטי: כהות הקו תלויה בעט, בנייר, בתאורה ובמצלמה. המאפיין הוסר ב־25.11.2026.',
  'palm.lineClarity': 'ערוץ כף היד הוחלף ב־14.12.2026 ברשימת 28 המאפיינים של אפליקציית כף היד. בהירות הקווים נבדקת עכשיו בבדיקת האיכות ובמצלמה.',
  'palm.heartLineEnd': 'ערוץ כף היד הוחלף ב־14.12.2026 ברשימת 28 המאפיינים של אפליקציית כף היד. המאפיין המקביל: "קו הלב: איפה מסתיים".',
  'palm.headLineShape': 'ערוץ כף היד הוחלף ב־14.12.2026 ברשימת 28 המאפיינים של אפליקציית כף היד. המאפיין המקביל: "קו הראש: כיוון".',
  'palm.lifeLineArc': 'ערוץ כף היד הוחלף ב־14.12.2026 ברשימת 28 המאפיינים של אפליקציית כף היד. המאפיין המקביל: "קו החיים: הקשת".',
};

/** ערך חוקי למאפיין: מהרשימה הסגורה, או "לא ניתן לקבוע" במאפיין שאינו מחושב. */
export const isAllowedValue = (f: FeatureDef, value: string) =>
  f.options.includes(value) || (!f.computed && value === UNDETERMINED);

/** תרגום ערכים ישנים: "לא ניתן לזהות" → "לא ניתן לקבוע". */
export const normalizeValue = (value: string) => (LEGACY_UNDETERMINED.includes(value) ? UNDETERMINED : value);

/** תצפיות פעילות של ערוץ: בלי מאפיינים שהוסרו, ועם ערכים מנורמלים. לא משנה את מה ששמור. */
export function activeObservations(list: Observation[] | undefined): Observation[] {
  return (list ?? [])
    .filter((o) => !(o.featureId in RETIRED_FEATURES))
    .map((o) => (LEGACY_UNDETERMINED.includes(o.value) ? { ...o, value: UNDETERMINED } : o));
}

/** כמה תצפיות של מאפיינים שהוסרו שמורות בתהליך (לבקרת האיכות ולהבהרה בדוח). */
export const retiredCount = (all: Partial<Record<ChannelId, Observation[]>>) =>
  Object.values(all).reduce((n, list) => n + (list ?? []).filter((o) => o.featureId in RETIRED_FEATURES).length, 0);

/** 28 המאפיינים של אפליקציית כף היד (data/palm.ts), באותה רשימה סגורה. */
const PALM_FEATURES: FeatureDef[] = PALM_FEATURE_DEFS.map((f) => ({
  id: palmId(f.key),
  label: f.label,
  options: Object.values(f.options),
  ...(f.measured ? { measured: true } : {}),
  ...(f.group ? { group: f.group } : {}),
}));

const PALM_INSTRUCTIONS = [
  'הדרך הקלה: "סריקה חיה". המצלמה בודקת שהיד במסגרת וחדה ומצלמת לבד. אם בדיקה לא עוברת, היא מצלמת בכל זאת אחרי כמה שניות.',
  'כף פתוחה ושטוחה מול המצלמה, אצבעות צמודות, אור יום רך מהצד, בלי פלאש.',
  'כל כף היד ושורש כף היד בתוך התמונה, על רקע חלק.',
  'גם צילום לא מושלם מתקבל. מה שלא נראה מסומן "לא ניתן לקבוע".',
];

const DRAWING_COMPUTED: FeatureDef[] = [
  { id: 'drawing.size', label: 'גודל הציור ביחס לדף (מחושב)', options: ['קטן', 'בינוני', 'גדול'], computed: true },
  {
    id: 'drawing.placement',
    label: 'מיקום הציור על הדף (מחושב)',
    options: ['מרכז', 'צד ימין', 'צד שמאל', 'חלק עליון', 'חלק תחתון'],
    computed: true,
  },
];

const PHOTO_PAGE = [
  'צלמו את הדף כולו מלמעלה, מקביל לשולחן, בתאורה אחידה וללא צל.',
  'ודאו שארבע פינות הדף נראות בתמונה.',
];

/** עץ ואדם הם ערוצים נפרדים: דף נפרד, הוראה נפרדת ודוגמה סינתטית נפרדת. */
const TREE_INSTRUCTIONS = [
  'ציירו עץ אחד בעיפרון, על דף A4 לבן נפרד (לא על הדף של ציור האדם).',
  'כל סוג עץ מתאים. אין "נכון" או "לא נכון", וזה לא מבחן ציור.',
  'עדיף בלי מחק. אם מחקתם, זה בסדר — המערכת לא מתחשבת בזה.',
  ...PHOTO_PAGE,
];

const PERSON_INSTRUCTIONS = [
  'ציירו אדם שלם בעיפרון, על דף A4 לבן נפרד (לא על הדף של ציור העץ).',
  'כל סגנון מתאים, גם דמות פשוטה. לא צריך לצייר מישהו מסוים.',
  'עדיף בלי מחק. אם מחקתם, זה בסדר — המערכת לא מתחשבת בזה.',
  ...PHOTO_PAGE,
];

export const CHANNELS: ChannelDef[] = [
  {
    id: 'palmRight',
    title: 'כף יד ימין',
    short: 'יד ימין',
    icon: '✋',
    kind: 'palm',
    instructions: PALM_INSTRUCTIONS,
    features: PALM_FEATURES,
  },
  {
    id: 'palmLeft',
    title: 'כף יד שמאל',
    short: 'יד שמאל',
    icon: '🤚',
    kind: 'palm',
    instructions: PALM_INSTRUCTIONS,
    features: PALM_FEATURES,
  },
  {
    id: 'handwriting',
    title: 'דוגמת כתב יד בעברית',
    short: 'כתב יד',
    icon: '✍️',
    kind: 'handwriting',
    instructions: [
      'כתבו 5–8 שורות בעברית, בכתב רגיל, על דף לבן ללא שורות.',
      'מומלץ להעתיק טקסט ניטרלי (למשל מתכון), בלי שמות ובלי פרטים מזהים — תוכן אישי עלול להשפיע על הפרשנות.',
      'השתמשו בעט כחול או שחור.',
      'בסוף הטקסט חתמו כרגיל, כמו על מסמך.',
      'צלמו מלמעלה, כל הדף בתוך המסגרת, בלי צל.',
    ],
    features: [
      { id: 'hw.lines', label: 'מספר שורות (מחושב)', options: ['1–3', '4–8', '9+'], computed: true },
      { id: 'hw.slant', label: 'נטיית האותיות', options: ['קדימה (בכיוון הכתיבה)', 'זקופה', 'אחורה', 'משתנה'] },
      { id: 'hw.size', label: 'גודל האותיות', options: ['קטן', 'בינוני', 'גדול'] },
      { id: 'hw.spacing', label: 'מרווח בין מילים', options: ['צפוף', 'בינוני', 'מרווח'] },
      { id: 'hw.baseline', label: 'קו הבסיס של השורות', options: ['עולה', 'ישר', 'יורד', 'גלי'] },
      ...HW_EXTRA_FEATURES,
    ],
  },
  {
    id: 'drawingTree',
    title: 'ציור עץ',
    short: 'עץ',
    icon: '🌳',
    kind: 'drawing',
    instructions: TREE_INSTRUCTIONS,
    features: [
      ...DRAWING_COMPUTED,
      DRAWING_LINE_FEATURE,
      { id: 'tree.roots', label: 'שורשים', options: ['מצוירים', 'לא מצוירים'] },
      { id: 'tree.crown', label: 'צורת הצמרת', options: ['מעוגלת / ענן', 'ענפים פתוחים', 'מחודדת', 'אחר'] },
      { id: 'tree.trunk', label: 'עובי הגזע', options: ['דק', 'בינוני', 'עבה'] },
      { id: 'tree.fruit', label: 'פירות או פרחים', options: ['מצוירים', 'לא מצוירים'] },
      { id: 'tree.ground', label: 'קו קרקע', options: ['מצויר', 'לא מצויר'] },
    ],
  },
  {
    id: 'drawingPerson',
    title: 'ציור אדם',
    short: 'אדם',
    icon: '🧍',
    kind: 'drawing',
    instructions: PERSON_INSTRUCTIONS,
    features: [
      ...DRAWING_COMPUTED,
      DRAWING_LINE_FEATURE,
      { id: 'person.completeness', label: 'שלמות הדמות', options: ['דמות מלאה', 'דמות חלקית', 'ראש בלבד'] },
      { id: 'person.style', label: 'סגנון', options: ['מציאותי', 'סכמטי (קווים)', 'מופשט'] },
      { id: 'person.face', label: 'פרטי פנים', options: ['מלאים', 'חלקיים', 'ללא'] },
      { id: 'person.hands', label: 'ידיים', options: ['גלויות', 'מוסתרות', 'חסרות'] },
    ],
  },
];

export const channelById = (id: ChannelId) => CHANNELS.find((c) => c.id === id)!;

/**
 * שכבה ג׳ — פרשנויות מסורתיות.
 * כל רשומה מנוסחת כ״במסורת נטען ש...״ ומקושרת לטענה בשכבה ב׳ שמדרגת את הראיות.
 * המערכת לעולם לא מציגה טקסטים אלה כממצא על האדם.
 */
const T = (
  channel: TraditionNote['channel'],
  featureId: string,
  value: string,
  tradition: string,
  text: string,
  claimId: string,
): TraditionNote => ({ id: `${featureId}=${value}`, channel, featureId, value, tradition, text, claimId });

const PALM = 'כירומנטיה (קריאה בכף היד)';
const GRAPH = 'גרפולוגיה קלאסית';
const KOCH = 'מבחן העץ (Koch, 1949)';
const HTP = 'בית־עץ־אדם (Buck, 1948) / ציור דמות (Machover, 1949)';

export const TRADITIONS: TraditionNote[] = [
  ...PALM_READINGS.map(([key, value, subject, trait]) =>
    T('palm', palmId(key), palmLabel(key, value), PALM, palmTraditionText(subject, trait), 'palm_lines'),
  ),

  T('handwriting', 'hw.slant', 'קדימה (בכיוון הכתיבה)', GRAPH, 'בגרפולוגיה נטען שנטייה קדימה מבטאת פנייה לזולת והבעה רגשית.', 'hw_personality'),
  T('handwriting', 'hw.slant', 'זקופה', GRAPH, 'בגרפולוגיה נטען שכתב זקוף מבטא שליטה עצמית ואיפוק.', 'hw_personality'),
  T('handwriting', 'hw.slant', 'אחורה', GRAPH, 'בגרפולוגיה נטען שנטייה לאחור מבטאת הסתייגות או זהירות חברתית.', 'hw_personality'),
  T('handwriting', 'hw.size', 'גדול', GRAPH, 'בגרפולוגיה נטען שכתב גדול מבטא ביטחון עצמי וצורך בנראות.', 'hw_personality'),
  T('handwriting', 'hw.size', 'קטן', GRAPH, 'בגרפולוגיה נטען שכתב קטן מבטא ריכוז ותשומת לב לפרטים.', 'hw_personality'),
  T('handwriting', 'hw.baseline', 'עולה', GRAPH, 'בגרפולוגיה נטען שקו בסיס עולה מבטא אופטימיות.', 'hw_personality'),
  T('handwriting', 'hw.baseline', 'יורד', GRAPH, 'בגרפולוגיה נטען שקו בסיס יורד מבטא עייפות. (בפועל — זווית הדף והצילום משפיעות מאוד.)', 'hw_personality'),
  T('handwriting', 'hw.spacing', 'מרווח', GRAPH, 'בגרפולוגיה נטען שמרווחים גדולים בין מילים מבטאים צורך במרחב אישי.', 'hw_personality'),
  ...HW_EXTRA_TRADITIONS.map(([f, v, text]) => T('handwriting', f, v, GRAPH, text, 'hw_personality')),

  T('drawingTree', 'tree.roots', 'מצוירים', KOCH, 'במבחן העץ נטען ששורשים מבטאים צורך בביסוס ובקשר לעבר.', 'drawing_signs'),
  T('drawingTree', 'tree.fruit', 'מצוירים', KOCH, 'במבחן העץ נטען שפירות מבטאים הישגיות או תחושת פוריות.', 'drawing_signs'),
  T('drawingTree', 'tree.trunk', 'עבה', KOCH, 'במבחן העץ נטען שגזע עבה מבטא תחושת כוח ויציבות.', 'drawing_signs'),
  T('drawingTree', 'tree.trunk', 'דק', KOCH, 'במבחן העץ נטען שגזע דק מבטא רגישות.', 'drawing_signs'),
  T('drawingTree', 'tree.crown', 'ענפים פתוחים', KOCH, 'במבחן העץ נטען שענפים פתוחים מבטאים פתיחות לסביבה.', 'drawing_signs'),
  T('drawingTree', 'drawing.size', 'קטן', HTP, 'במסורת הציורים ההשלכתיים נטען שציור קטן מבטא חוסר ביטחון.', 'drawing_signs'),
  T('drawingTree', 'drawing.size', 'גדול', HTP, 'במסורת הציורים ההשלכתיים נטען שציור גדול מבטא ביטחון או התפשטות.', 'drawing_signs'),
  T('drawingTree', 'drawing.placement', 'צד שמאל', HTP, 'ב־HTP נטען שמיקום בצד שמאל של הדף מבטא התמקדות בעבר.', 'drawing_signs'),
  T('drawingTree', 'drawing.placement', 'צד ימין', HTP, 'ב־HTP נטען שמיקום בצד ימין של הדף מבטא התמקדות בעתיד.', 'drawing_signs'),

  T('drawingPerson', 'person.hands', 'מוסתרות', HTP, 'בפרשנות ציור הדמות נטען שידיים מוסתרות מבטאות קושי ביצירת קשר.', 'drawing_signs'),
  T('drawingPerson', 'person.face', 'ללא', HTP, 'בפרשנות ציור הדמות נטען שהיעדר פרטי פנים מבטא ריחוק חברתי.', 'drawing_signs'),
  T('drawingPerson', 'person.completeness', 'ראש בלבד', HTP, 'בפרשנות ציור הדמות נטען שציור ראש בלבד מבטא התמקדות אינטלקטואלית.', 'drawing_signs'),
  T('drawingPerson', 'drawing.size', 'קטן', HTP, 'במסורת הציורים ההשלכתיים נטען שדמות קטנה מבטאת חוסר ביטחון.', 'drawing_signs'),
  T('drawingPerson', 'drawing.size', 'גדול', HTP, 'במסורת הציורים ההשלכתיים נטען שדמות גדולה מבטאת ביטחון או התפשטות.', 'drawing_signs'),
];

export const traditionsFor = (channel: ChannelId, featureId: string, value: string) =>
  TRADITIONS.filter(
    (t) =>
      (t.channel === channel || (t.channel === 'palm' && channel.startsWith('palm'))) &&
      t.featureId === featureId &&
      t.value === value,
  );
