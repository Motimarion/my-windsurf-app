// ערוץ כף היד, לפי אפליקציית "כף היד במסורת" (דצמבר 2026).
//
// 28 מאפיינים ברשימה סגורה: צורת היד, הקווים הראשיים, קווים משניים וגבעות.
// שלושה מהם (צורת הכף, אורך האצבעות, מורה מול קמיצה) נמדדים גם בקוד מנקודות היד של MediaPipe Hands.
// הפרשנויות הן כירומנטיה מערבית מסורתית בלבד, וכל אחת מקושרת לטענה palm_lines (רמת ראיות D).
import type { Direction, ThemeId } from '../types';

export interface PalmFeature {
  /** המפתח באפליקציית כף היד; המזהה בכירופולוגיה הוא palm.<key>. */
  key: string;
  group?: string;
  label: string;
  /** מפתח ערך → התווית בעברית שמופיעה ברשימה הסגורה. */
  options: Record<string, string>;
  /** נמדד בקוד מנקודות היד כשהמדידה אמינה (ואפשר לתקן ידנית). */
  measured?: boolean;
}

const FULL = 'מלאה ובולטת';
const FLAT = 'שטוחה';
const MARKS = { clean: 'חלק ורציף', islands: 'עם איים', fork: 'מתפצל בקצה', breaks: 'קטוע' };

export const PALM_FEATURE_DEFS: PalmFeature[] = [
  { group: 'צורת היד', key: 'shape', label: 'צורת כף היד', options: { square: 'מרובעת, רחבה כמו ארוכה', rect: 'מלבנית, ארוכה מרוחבה' }, measured: true },
  { key: 'fingers', label: 'אורך האצבעות', options: { short: 'קצרות ביחס לכף', long: 'ארוכות ביחס לכף' }, measured: true },
  { key: 'thumb', label: 'אורך האגודל', options: { long: 'ארוך, מעבר לבסיס המורה', avg: 'בינוני', short: 'קצר' } },
  { key: 'indexRing', label: 'מורה מול קמיצה', options: { index: 'המורה ארוכה יותר', equal: 'שוות בערך', ring: 'הקמיצה ארוכה יותר' }, measured: true },
  { key: 'tips', label: 'קצות האצבעות', options: { square: 'מרובעים', round: 'מעוגלים', pointed: 'מחודדים', spatulate: 'מתרחבים (מרית)' } },
  { group: 'הקווים הראשיים', key: 'heartEnd', label: 'קו הלב: איפה מסתיים', options: { index: 'מתחת למורה', between: 'בין המורה לאמה', middle: 'מתחת לאמה' } },
  { key: 'heartShape', label: 'קו הלב: צורה', options: { curved: 'מתעקל כלפי מעלה', straight: 'ישר יחסית' } },
  { key: 'heartMarks', label: 'קו הלב: סימנים', options: MARKS },
  { key: 'headLen', label: 'קו הראש: אורך', options: { short: 'קצר, עד אמצע הכף', long: 'ארוך, חוצה את רוב הכף' } },
  { key: 'headShape', label: 'קו הראש: כיוון', options: { straight: 'ישר, רוחבי', sloping: 'יורד באלכסון לשורש היד' } },
  { key: 'headMarks', label: 'קו הראש: סימנים', options: MARKS },
  { key: 'headLife', label: 'תחילת קו הראש וקו החיים', options: { joined: 'מתחילים יחד', separate: 'מתחילים בנפרד' } },
  { key: 'lifeArc', label: 'קו החיים: הקשת', options: { wide: 'קשת רחבה אל מרכז הכף', close: 'צמוד לבסיס האגודל' } },
  { key: 'lifeDepth', label: 'קו החיים: עומק', options: { deep: 'עמוק וברור', faint: 'דק וחלש' } },
  { key: 'lifeMarks', label: 'קו החיים: סימנים', options: MARKS },
  { key: 'fate', label: 'קו הגורל (אנכי במרכז)', options: { clear: 'ברור', faint: 'חלש או מקוטע', absent: 'לא נראה' } },
  { key: 'single', label: 'קו רוחבי יחיד (לב וראש מאוחדים)', options: { yes: 'נראה', no: 'לא נראה' } },
  { group: 'קווים משניים', key: 'sun', label: 'קו השמש (אנכי מתחת לקמיצה)', options: { clear: 'ברור', faint: 'חלש', absent: 'לא נראה' } },
  { key: 'mercLine', label: 'קו מרקורי (אלכסוני אל הזרת)', options: { present: 'נראה', absent: 'לא נראה' } },
  { key: 'union', label: 'קווי הזוגיות (בצד הכף, מתחת לזרת)', options: { none: 'לא נראים', one: 'קו אחד', many: 'שניים או יותר' } },
  { key: 'bracelets', label: 'צמידי שורש היד', options: { one: 'אחד', two: 'שניים', three: 'שלושה או יותר' } },
  { group: 'הגבעות', key: 'venus', label: 'גבעת ונוס (בסיס האגודל)', options: { full: FULL, flat: FLAT } },
  { key: 'jupiter', label: 'גבעת יופיטר (מתחת למורה)', options: { full: FULL, flat: FLAT } },
  { key: 'saturn', label: 'גבעת שבתאי (מתחת לאמה)', options: { full: FULL, flat: FLAT } },
  { key: 'apollo', label: 'גבעת אפולו (מתחת לקמיצה)', options: { full: FULL, flat: FLAT } },
  { key: 'mercury', label: 'גבעת מרקורי (מתחת לזרת)', options: { full: FULL, flat: FLAT } },
  { key: 'luna', label: 'גבעת הירח (צד הכף, מול האגודל)', options: { full: FULL, flat: FLAT } },
  { key: 'mars', label: 'גבעת מאדים (מרכז צד הכף)', options: { full: FULL, flat: FLAT } },
];

export const palmId = (key: string) => `palm.${key}`;
export const palmLabel = (key: string, value: string) => PALM_FEATURE_DEFS.find((f) => f.key === key)!.options[value];

/**
 * הגדרות לתיאור (נוספות לבקשה למנוע בערוצי כף היד). תיאור בלבד, בלי פרשנות.
 */
export const PALM_DEFINITIONS = [
  'הגדרות: כף מרובעת = רוחב הכף בערך כמו אורכה משורש היד לבסיס האצבעות. אצבעות ארוכות = האמה ארוכה בערך כמו אורך הכף.',
  'קו הלב הוא הקו הרוחבי העליון, קו הראש הוא הרוחבי האמצעי, קו החיים מקיף את בסיס האגודל, קו הגורל עולה אנכית במרכז הכף.',
  'סימנים על קו: חלק ורציף; עם איים = לולאות קטנות לאורכו; מתפצל בקצה; קטוע.',
  'גבעה מלאה = כרית בולטת שרואים לפי הצללה וקימור. אם אי אפשר לשפוט נפח מהצילום, כתוב "לא ניתן לקבוע".',
  'קווים דקים (גורל, שמש, מרקורי, זוגיות) חפש במכוון. קו שנראה לאורך קטע של ממש, אפילו בקושי, נחשב קיים. אם האזור נראה היטב ואין בו קו, בחר "לא נראה" או "לא נראים". אל תמציא קו שלא רואים.',
].join('\n');

/**
 * פרשנויות מסורתיות (כירומנטיה מערבית, המאות ה־19 וה־20), מתוך הטבלה הקבועה של אפליקציית כף היד.
 * [מפתח, ערך, נושא המשפט, מה "מבטא" לפי המסורת, נושא בשילוב, כיוון].
 * הנושא והכיוון הם תרגום שלנו לצורך השוואה לשאלון בלבד.
 */
type Row = [string, string, string, string, ThemeId, Direction];
export const PALM_READINGS: Row[] = [
  ['thumb', 'long', 'אגודל ארוך', 'כוח רצון ונטייה להוביל', 'extraversion', 1],
  ['thumb', 'avg', 'אגודל באורך בינוני', 'איזון בין עמידה על שלך להקשבה לאחרים', 'other', 0],
  ['thumb', 'short', 'אגודל קצר', 'גמישות ונכונות ללכת עם הזרם', 'other', 0],
  ['indexRing', 'index', 'מורה ארוכה מהקמיצה', 'ביטחון עצמי ושאיפה להוביל', 'stability', 1],
  ['indexRing', 'equal', 'מורה וקמיצה באורך דומה', 'איזון בין שאפתנות ליצירתיות', 'other', 0],
  ['indexRing', 'ring', 'קמיצה ארוכה מהמורה', 'יצירתיות, אהבה לבמה ונכונות לסיכון', 'imagination', 1],
  ['tips', 'square', 'קצות אצבעות ישרים', 'סדר, שיטתיות ואהבה לכללים', 'order', 1],
  ['tips', 'round', 'קצות אצבעות עגולים', 'גמישות, חברותיות והסתגלות קלה', 'extraversion', 1],
  ['tips', 'pointed', 'קצות אצבעות חדים', 'רגישות, אידיאליזם וחוש ליופי', 'imagination', 1],
  ['tips', 'spatulate', 'קצות אצבעות רחבים', 'מרץ, מקוריות ואהבה לעשייה', 'other', 0],
  ['heartEnd', 'index', 'סיום קו הלב מתחת לאצבע הראשונה', 'אהבה אידיאליסטית ונאמנה עם ציפיות גבוהות', 'warmth', 1],
  ['heartEnd', 'between', 'סיום קו הלב באמצע בין שתי האצבעות', 'איזון בין הלב לשכל, חום שבא עם שיקול דעת', 'stability', 1],
  ['heartEnd', 'middle', 'סיום קו הלב מתחת לאצבע האמצעית', 'רגש ישיר ותשוקתי שמתגלה במעשים', 'other', 0],
  ['heartShape', 'curved', 'קו לב שעולה בקשת', 'הבעה גלויה וחמה של רגשות', 'warmth', 1],
  ['heartShape', 'straight', 'קו לב שטוח', 'רגשות מופנמים שנחשפים לאט', 'extraversion', -1],
  ['heartMarks', 'clean', 'קו לב רציף', 'רגש יציב וזורם', 'stability', 1],
  ['heartMarks', 'islands', 'לולאות על קו הלב', 'תקופות של רגישות יתר', 'stability', -1],
  ['heartMarks', 'fork', 'פיצול בסוף קו הלב', 'יכולת לראות ברגש את שני הצדדים', 'other', 0],
  ['heartMarks', 'breaks', 'קו לב עם הפסקות', 'תפניות חדות בחיי הרגש', 'other', 0],
  ['headLen', 'short', 'קו ראש שמגיע עד אמצע הכף', 'חשיבה מהירה וממוקדת', 'other', 0],
  ['headLen', 'long', 'קו ראש שחוצה את רוב הכף', 'חשיבה יסודית שבוחנת כל צד', 'order', 1],
  ['headShape', 'straight', 'קו ראש אופקי', 'חשיבה מעשית והגיונית', 'order', 1],
  ['headShape', 'sloping', 'קו ראש שנוטה כלפי מטה', 'דמיון ויצירתיות', 'imagination', 1],
  ['headMarks', 'clean', 'קו ראש רציף', 'ריכוז יציב', 'order', 1],
  ['headMarks', 'islands', 'לולאות על קו הראש', 'תקופות של פיזור או עומס מחשבתי', 'other', 0],
  ['headMarks', 'fork', 'פיצול בסוף קו הראש ("מזלג הסופר")', 'שילוב של דמיון והיגיון', 'imagination', 1],
  ['headMarks', 'breaks', 'קו ראש עם הפסקות', 'שינוי חד בדרך החשיבה', 'other', 0],
  ['headLife', 'joined', 'קו ראש וקו חיים שיוצאים מאותה נקודה', 'זהירות בצעדים חדשים וקשר חזק לבית', 'extraversion', -1],
  ['headLife', 'separate', 'קו ראש וקו חיים שיוצאים בנקודות שונות', 'עצמאות ונכונות לקפוץ למים', 'extraversion', 1],
  ['lifeArc', 'wide', 'קשת רחבה של קו החיים', 'חיוניות, שמחת חיים ואהבה לאנשים', 'extraversion', 1],
  ['lifeArc', 'close', 'קו חיים שקרוב לאגודל', 'אנרגיה שמורה ואהבה למעגל קרוב', 'extraversion', -1],
  ['lifeDepth', 'deep', 'קו חיים חרוט היטב', 'מרץ יציב ונוכחות חזקה', 'extraversion', 1],
  ['lifeDepth', 'faint', 'קו חיים עדין', 'אנרגיה עדינה ונטייה לחסוך בכוחות', 'extraversion', -1],
  ['lifeMarks', 'clean', 'קו חיים רציף', 'מהלך יציב', 'stability', 1],
  ['lifeMarks', 'islands', 'לולאות על קו החיים', 'תקופות שבהן האנרגיה מתפזרת', 'other', 0],
  ['lifeMarks', 'fork', 'פיצול בסוף קו החיים', 'משיכה לנסיעות ולשינוי מקום', 'other', 0],
  ['lifeMarks', 'breaks', 'קו חיים עם הפסקות', 'שינוי גדול באורח החיים', 'other', 0],
  ['fate', 'clear', 'קו גורל בולט', 'תחושת כיוון ודרך עקבית', 'order', 1],
  ['fate', 'faint', 'קו גורל עדין או מקוטע', 'דרך שמשתנה וגמישות לבחור מחדש', 'other', 0],
  ['fate', 'absent', 'היעדר קו גורל', 'עצמאות ממסגרות וקביעה עצמית של הדרך', 'other', 0],
  ['single', 'yes', 'קו רוחבי יחיד שמאחד את הלב והראש', 'ריכוז עז שבו הרגש והשכל פועלים יחד', 'other', 0],
  ['sun', 'clear', 'קו שמש בולט', 'כישרון שמקבל הכרה וסיפוק ממה שעושים', 'other', 0],
  ['sun', 'faint', 'קו שמש עדין', 'כישרון שעוד מחפש במה', 'other', 0],
  ['sun', 'absent', 'היעדר קו שמש', 'הישגים שבאים מעבודה שקטה', 'other', 0],
  ['mercLine', 'present', 'קו מרקורי', 'חוש עסקי וכישרון לתקשורת', 'other', 0],
  ['union', 'none', 'היעדר קווי זוגיות', 'עצמאות רגשית', 'other', 0],
  ['union', 'one', 'קו זוגיות יחיד', 'השקעה בקשר מרכזי', 'warmth', 1],
  ['union', 'many', 'כמה קווי זוגיות', 'לב שנקשר עמוקות יותר מפעם אחת', 'other', 0],
  ['bracelets', 'three', 'שלושה צמידים ברורים בשורש היד', 'מזל ויציבות', 'other', 0],
  ['venus', 'full', 'גבעת ונוס בולטת', 'חום, חושניות ואהבת החיים', 'warmth', 1],
  ['venus', 'flat', 'גבעת ונוס נמוכה', 'איפוק ואנרגיה שקטה', 'extraversion', -1],
  ['jupiter', 'full', 'גבעת יופיטר בולטת', 'שאפתנות ורצון להוביל', 'order', 1],
  ['jupiter', 'flat', 'גבעת יופיטר נמוכה', 'צניעות והעדפה לפעול מאחורי הקלעים', 'extraversion', -1],
  ['saturn', 'full', 'גבעת שבתאי בולטת', 'רצינות ואחריות', 'order', 1],
  ['saturn', 'flat', 'גבעת שבתאי נמוכה', 'קלילות ופחות כובד ראש', 'order', -1],
  ['apollo', 'full', 'גבעת אפולו בולטת', 'חוש אסתטי ואהבת יצירה', 'imagination', 1],
  ['apollo', 'flat', 'גבעת אפולו נמוכה', 'העדפה למעשי על פני האמנותי', 'imagination', -1],
  ['mercury', 'full', 'גבעת מרקורי בולטת', 'שנינות וכושר ביטוי', 'extraversion', 1],
  ['mercury', 'flat', 'גבעת מרקורי נמוכה', 'ביטוי מאופק והעדפה להקשיב', 'extraversion', -1],
  ['luna', 'full', 'גבעת הירח בולטת', 'דמיון עשיר ואינטואיציה', 'imagination', 1],
  ['luna', 'flat', 'גבעת הירח נמוכה', 'מציאותיות', 'imagination', -1],
  ['mars', 'full', 'גבעת מאדים בולטת', 'אומץ והתמדה', 'stability', 1],
  ['mars', 'flat', 'גבעת מאדים נמוכה', 'הימנעות מעימותים', 'other', 0],
];

/** טקסט המסורת בניסוח הקבוע של המערכת ("במסורת נטען ש... מבטא ..."). */
export const palmTraditionText = (subject: string, trait: string) => `במסורת נטען ש${subject} מבטא ${trait}.`;
