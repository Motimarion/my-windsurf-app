// סגנונות תקשורת: תומך, מקדם, מנתח, משימתי.
// מבוסס על מודל הסגנונות החברתיים (Merrill & Reid, 1981): שני צירים —
//   אסרטיביות (AS): עד כמה אדם נוטה להוביל ולומר (גבוה) או לשאול ולהקשיב (נמוך);
//   היענות רגשית (RS): עד כמה אדם מבטא רגש ומתמקד בקשר (גבוה) או שומר על איפוק ומתמקד במשימה (נמוך).
// הפריטים כאן מקוריים (השאלון המסחרי מוגן בזכויות יוצרים) ולא תוקפו — פריטי הדגמה. החישוב: מהשאלון בלבד, לא מתמונות.
import type { LikertItem } from './questionnaires';

export type CommAxis = 'AS' | 'RS';
export type CommStyle = 'supporter' | 'promoter' | 'analyzer' | 'driver';

export const COMM_ITEMS: LikertItem<CommAxis>[] = [
  { id: 'c1', text: 'בדיון אני מציג/ה את דעתי מהר ובביטחון.', scale: 'AS', reverse: false },
  { id: 'c2', text: 'קל לאחרים לדעת מה אני מרגיש/ה.', scale: 'RS', reverse: false },
  { id: 'c3', text: 'אני מעדיף/ה להחליט מהר, גם בלי כל המידע.', scale: 'AS', reverse: false },
  { id: 'c4', text: 'כשאני מסביר/ה משהו, אני משתמש/ת בסיפורים ובדוגמאות אישיות.', scale: 'RS', reverse: false },
  { id: 'c5', text: 'כשמשהו לא מתקדם, אני לוקח/ת פיקוד.', scale: 'AS', reverse: false },
  { id: 'c6', text: 'בעבודה חשוב לי קודם כול הקשר עם האנשים.', scale: 'RS', reverse: false },
  { id: 'c7', text: 'בישיבות אני מדבר/ת יותר משאני מקשיב/ה.', scale: 'AS', reverse: false },
  { id: 'c8', text: 'אני מביע/ה התלהבות בקול ובתנועות.', scale: 'RS', reverse: false },
  { id: 'c9', text: 'אני מבקש/ת דברים באופן ישיר, בלי הקדמות.', scale: 'AS', reverse: false },
  { id: 'c10', text: 'אני פותח/ת שיחת עבודה בשיחה אישית קצרה.', scale: 'RS', reverse: false },
  { id: 'c11', text: 'אני מתאים/ה את הקצב שלי לאחרים, גם אם זה מאט אותי.', scale: 'AS', reverse: true },
  { id: 'c12', text: 'אני מעדיף/ה להתמקד בעובדות ובנתונים, לא ברגשות.', scale: 'RS', reverse: true },
  { id: 'c13', text: 'לפני שאני מביע/ה עמדה, אני שואל/ת שאלות.', scale: 'AS', reverse: true },
  { id: 'c14', text: 'בפגישות אני שומר/ת על הבעת פנים ניטרלית.', scale: 'RS', reverse: true },
  { id: 'c15', text: 'אני נמנע/ת מעימות, גם כשאני לא מסכים/ה.', scale: 'AS', reverse: true },
  { id: 'c16', text: 'אני מעדיף/ה תקשורת כתובה ועניינית על פני שיחה.', scale: 'RS', reverse: true },
];

export const COMM_SCALE_LABELS = ['לא מתאר אותי כלל', 'לא מתאר אותי', 'ניטרלי', 'מתאר אותי', 'מתאר אותי מאוד'];

export const COMM_ORDER: CommAxis[] = ['AS', 'RS'];

export const COMM_AXIS_NAMES: Record<CommAxis, { name: string; low: string; high: string }> = {
  AS: { name: 'אסרטיביות', low: 'שואל/ת ומקשיב/ה', high: 'מוביל/ה ואומר/ת' },
  RS: { name: 'היענות רגשית', low: 'מאופק/ת וממוקד/ת משימה', high: 'מבטא/ת רגש וממוקד/ת קשר' },
};

export interface CommStyleDef {
  id: CommStyle;
  name: string;
  /** מיקום בצירים: אסרטיביות גבוהה/נמוכה, היענות גבוהה/נמוכה. */
  as: 'high' | 'low';
  rs: 'high' | 'low';
  tendency: string;
  /** מה בדרך כלל עוזר בתקשורת עם אדם בסגנון הזה. */
  helps: string;
  /** נקודה שכדאי לשים לב אליה. */
  watch: string;
}

export const COMM_STYLES: Record<CommStyle, CommStyleDef> = {
  driver: {
    id: 'driver',
    name: 'משימתי',
    as: 'high',
    rs: 'low',
    tendency: 'נוטה להוביל, לדבר ישיר ולהתמקד בתוצאות ובלוחות זמנים.',
    helps: 'להגיע מוכנים, לדבר בקצרה ועל השורה התחתונה, ולהציע אפשרויות לבחירה.',
    watch: 'בקצב מהיר אחרים עלולים להרגיש שלא נשמעו.',
  },
  promoter: {
    id: 'promoter',
    name: 'מקדם',
    as: 'high',
    rs: 'high',
    tendency: 'נוטה להלהיב, לדבר על רעיונות וחזון, ולגייס אנשים סביבם.',
    helps: 'לתת מקום לרעיונות ולשיחה, ולסכם בכתב מה הוחלט ומי עושה מה.',
    watch: 'ההתלהבות עלולה להקדים את הפרטים ואת המעקב.',
  },
  supporter: {
    id: 'supporter',
    name: 'תומך',
    as: 'low',
    rs: 'high',
    tendency: 'נוטה להקשיב, לשמור על יחסים טובים ולחפש הסכמה.',
    helps: 'שיחה רגועה, זמן לחשוב, ושאלה ישירה לדעה — בלי לחץ.',
    watch: 'הרצון להימנע מעימות עלול להסתיר אי־הסכמה.',
  },
  analyzer: {
    id: 'analyzer',
    name: 'מנתח',
    as: 'low',
    rs: 'low',
    tendency: 'נוטה לשאול, לבדוק נתונים ולחשוב לפני שמחליט.',
    helps: 'מידע מסודר מראש, נימוקים ונתונים, וזמן לעבור עליהם.',
    watch: 'הצורך בעוד מידע עלול לעכב החלטות.',
  },
};

/** מתחת למרחק הזה מאמצע הסולם (3) הציר נחשב "קרוב לאמצע", והסגנון מוצג כשילוב. */
export const NEAR_MIDPOINT = 0.25;
