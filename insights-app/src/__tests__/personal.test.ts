// פרטים אישיים (רשות): נשמרים במכשיר ומופיעים בדוח, לא נשלחים למודל ולא משפיעים על שום חישוב.
import { describe, expect, it } from 'vitest';
import { ageAt, personalRows, subjectWord } from '../data/personal';
import { buildReport } from '../engine/report';
import { processLines } from '../engine/narrative';
import { buildGeminiBody } from '../engine/autoAi';
import { buildRequest } from '../engine/bridge';
import { CHANNELS } from '../data/channels';
import { CONSENT_ITEMS, CONSENT_VERSION } from '../data/consent';
import { DEMO_OBSERVATIONS, demoAnswers } from '../demo/synthetic';
import type { Personal, Session } from '../types';

const okQ = { width: 1000, height: 1000, brightness: 200, contrast: 50, sharpness: 100, checks: [], overall: 'ok' as const };
const images = CHANNELS.map((c) => ({ channel: c.id, quality: okQ }));
const P: Personal = { fullName: 'נועה בדיקה', birthDate: '1990-05-20', gender: 'נקבה', occupation: 'מורה למדעים' };
const session = (over: Partial<Session> = {}): Session => ({
  id: 'p-test', label: 't', isDemo: false, createdAt: 0, updatedAt: 0, consent: null,
  ...demoAnswers(), observations: structuredClone(DEMO_OBSERVATIONS), ...over,
});

describe('חישובי עזר', () => {
  it('גיל בשנים שלמות, כולל לפני ואחרי יום ההולדת', () => {
    expect(ageAt('1990-05-20', new Date('2026-05-19T12:00:00Z'))).toBe(35);
    expect(ageAt('1990-05-20', new Date('2026-05-20T12:00:00Z'))).toBe(36);
    expect(ageAt('2030-01-01', new Date('2026-11-29'))).toBeNull();
    expect(ageAt('1990-02-30', new Date('2026-11-29'))).toBeNull();
    expect(ageAt(undefined, new Date())).toBeNull();
  });
  it('ניסוח לפי מגדר, ובלי מגדר — לשון כפולה', () => {
    expect(subjectWord('זכר')).toBe('הנבדק');
    expect(subjectWord('נקבה')).toBe('הנבדקת');
    expect(subjectWord(undefined)).toBe('הנבדק/ת');
    expect(subjectWord('אחר / מעדיף/ה לא לציין')).toBe('הנבדק/ת');
  });
  it('שורות לראש הדוח: רק מה שמולא, תאריך בפורמט ישראלי עם גיל', () => {
    const rows = personalRows(P, new Date('2026-11-29'));
    expect(rows.map((r) => r.label)).toEqual(['שם מלא', 'תאריך לידה', 'מגדר', 'עיסוק או תחום לימודים']);
    expect(rows[1].value).toBe('20.5.1990 (גיל 36)');
    expect(personalRows({ occupation: '  ' }, new Date())).toEqual([]);
    expect(personalRows(undefined, new Date())).toEqual([]);
  });
});

describe('הפרדה: הפרטים לא משפיעים על שום חישוב', () => {
  it('ציונים, סגנון תקשורת, שילוב, מסורות ובקרת איכות זהים עם הפרטים ובלעדיהם', () => {
    const a = buildReport(session({ personal: P }), images, 1);
    const b = buildReport(session(), images, 1);
    expect(a.bigFive).toEqual(b.bigFive);
    expect(a.riasec).toEqual(b.riasec);
    expect(a.communication).toEqual(b.communication);
    expect(a.synthesis).toEqual(b.synthesis);
    expect(a.channels).toEqual(b.channels);
    expect(a.qa).toEqual(b.qa);
  });
  it('בתיאור המהלך: "הנבדקת" כשהמגדר נקבה', () => {
    const s = session({ personal: P });
    expect(processLines(buildReport(s, images, 1), s).join(' ')).toContain('אף בודק לא פגש את הנבדקת');
  });
});

describe('הפרטים לא נשלחים למודל', () => {
  it('הבקשה בגשר הידני ובשליחה האוטומטית לא תלויה בתהליך ולא כוללת שם או תאריך', () => {
    for (const c of CHANNELS) {
      const manual = buildRequest(c.id);
      const auto = JSON.stringify(buildGeminiBody(c.id, 'AAAA', 'image/jpeg'));
      for (const txt of [manual, auto]) {
        // מחפשים את הערכים המלאים (לא תת־מחרוזת כמו "נועה" שמופיעה בתוך "תנועה" בהנחיה)
        expect(txt).not.toContain(P.fullName);
        expect(txt).not.toContain(P.birthDate);
        expect(txt).not.toContain('20.5.1990');
        expect(txt).not.toContain(P.occupation);
      }
    }
  });
});

describe('הסכמה', () => {
  it('סעיף הסכמה לפרטים אישיים, וגרסת הטופס עודכנה', () => {
    expect(CONSENT_VERSION).toBe('2026-11-v4');
    const item = CONSENT_ITEMS.find((c) => c.id === 'personal-details')!;
    expect(item.text).toContain('לא יישלחו למודל AI');
    expect(item.text).toContain('רשות');
  });
});
