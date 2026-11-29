// פרטים אישיים (רשות): שם מלא, תאריך לידה, מגדר ועיסוק או תחום לימודים.
// נשמרים במכשיר בלבד (IndexedDB, כמו התשובות לשאלונים), מופיעים בראש הדוח, ונמחקים עם התהליך.
// הם לא נשלחים למודל AI, לא נקראים באף חישוב ציון, ולא משנים פרשנות.
import type { Personal } from '../types';

export const GENDERS = ['זכר', 'נקבה', 'אחר / מעדיף/ה לא לציין'] as const;

/** גיל בשנים שלמות ביום מסוים. null לתאריך לא תקין או עתידי. */
export function ageAt(birthDate: string | undefined, at: Date): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || y < 1900) return null;
  if (dt.getTime() > at.getTime()) return null;
  let age = at.getUTCFullYear() - y;
  if (at.getUTCMonth() + 1 < mo || (at.getUTCMonth() + 1 === mo && at.getUTCDate() < d)) age--;
  return age;
}

/** איך הדוח מתייחס לאדם: לפי המגדר שנבחר, ובלי מגדר — בלשון כפולה. */
export function subjectWord(gender: Personal['gender']): string {
  return gender === 'זכר' ? 'הנבדק' : gender === 'נקבה' ? 'הנבדקת' : 'הנבדק/ת';
}

export const fmtBirthDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}` : iso;
};

/** שורות לטבלת הפרטים בראש הדוח — רק מה שמולא. */
export function personalRows(p: Personal | undefined, at: Date): { label: string; value: string }[] {
  if (!p) return [];
  const rows: { label: string; value: string }[] = [];
  if (p.fullName?.trim()) rows.push({ label: 'שם מלא', value: p.fullName.trim() });
  if (p.birthDate) {
    const age = ageAt(p.birthDate, at);
    rows.push({ label: 'תאריך לידה', value: age === null ? fmtBirthDate(p.birthDate) : `${fmtBirthDate(p.birthDate)} (גיל ${age})` });
  }
  if (p.gender) rows.push({ label: 'מגדר', value: p.gender });
  if (p.occupation?.trim()) rows.push({ label: 'עיסוק או תחום לימודים', value: p.occupation.trim() });
  return rows;
}
