// חישוב נומרולוגי: פונקציות טהורות. לא שומרות דבר — מי שקורא להן שומר רק את המספרים.
import { GEMATRIA, MASTER_NUMBERS } from '../data/numerology';

const digitSum = (n: number) => String(n).split('').reduce((a, d) => a + Number(d), 0);

/** צמצום לספרה אחת, חוץ ממספרי מאסטר. מחזיר גם את השלבים, להסבר. */
export function reduce(n: number): { value: number; steps: number[] } {
  const steps = [n];
  let v = n;
  while (v > 9 && !MASTER_NUMBERS.includes(v)) {
    v = digitSum(v);
    steps.push(v);
  }
  return { value: v, steps };
}

/** תאריך בפורמט YYYY-MM-DD (כמו ש־<input type="date"> מחזיר). null לתאריך לא תקין או עתידי. */
export function lifePathNumber(isoDate: string, today = new Date()): { value: number; steps: number[] } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1900 || dt.getTime() > today.getTime()) return null;
  const sum = digitSum(Number(`${m[1]}${m[2]}${m[3]}`));
  const r = reduce(sum);
  return { value: r.value, steps: r.steps };
}

/** מספר שם לפי גימטריה. מתעלם מכל מה שאינו אות עברית. null אם אין אף אות עברית. */
export function nameNumber(name: string): { value: number; steps: number[]; letters: number } | null {
  const letters = [...name].filter((ch) => ch in GEMATRIA);
  if (!letters.length) return null;
  const sum = letters.reduce((a, ch) => a + GEMATRIA[ch], 0);
  const r = reduce(sum);
  return { value: r.value, steps: r.steps, letters: letters.length };
}
