// חישוב סגנון התקשורת: תחנת קוד. מקבל רק את תשובות שאלון התקשורת — לא תמונות, לא AI ולא שאלונים אחרים.
import type { LikertAnswers, ScaleScore } from '../types';
import { COMM_ITEMS, COMM_ORDER, COMM_STYLES, NEAR_MIDPOINT, type CommAxis, type CommStyle } from '../data/communication';
import { scoreScales } from './scoring';

export interface CommResult {
  axes: ScaleScore<CommAxis>[];
  /** הסגנון לפי הרבע. */
  style: CommStyle;
  /** כשציר קרוב לאמצע: הסגנונות השכנים שגם הם מתאימים (התוצאה היא שילוב, לא סגנון חד). */
  blend: CommStyle[];
  /** ציר אחד לפחות קרוב לאמצע הסולם. */
  nearMidpoint: boolean;
}

const styleAt = (asHigh: boolean, rsHigh: boolean): CommStyle =>
  asHigh ? (rsHigh ? 'promoter' : 'driver') : rsHigh ? 'supporter' : 'analyzer';

/** null אם אחד הצירים לא חושב (חסרים פריטים) — לא משלימים ולא מנחשים סגנון. */
export function communicationStyle(answers: LikertAnswers | undefined): CommResult | null {
  const axes = scoreScales(COMM_ITEMS, answers ?? {}, COMM_ORDER);
  const as = axes.find((a) => a.key === 'AS')!.mean;
  const rs = axes.find((a) => a.key === 'RS')!.mean;
  if (as === null || rs === null) return null;
  const asHigh = as >= 3;
  const rsHigh = rs >= 3;
  const style = styleAt(asHigh, rsHigh);
  const asNear = Math.abs(as - 3) < NEAR_MIDPOINT;
  const rsNear = Math.abs(rs - 3) < NEAR_MIDPOINT;
  const blend = new Set<CommStyle>();
  if (asNear) blend.add(styleAt(!asHigh, rsHigh));
  if (rsNear) blend.add(styleAt(asHigh, !rsHigh));
  if (asNear && rsNear) blend.add(styleAt(!asHigh, !rsHigh));
  return { axes, style, blend: [...blend], nearMidpoint: asNear || rsNear };
}

export const styleName = (s: CommStyle) => COMM_STYLES[s].name;
