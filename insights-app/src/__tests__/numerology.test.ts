// נומרולוגיה: חישוב, פרטיות (רק מספרים נשמרים) והפרדה מוחלטת מהציונים.
import { describe, expect, it } from 'vitest';
import { lifePathNumber, nameNumber, reduce } from '../engine/numerology';
import { GEMATRIA, NUMBER_MEANINGS } from '../data/numerology';
import { buildReport } from '../engine/report';
import { CHANNELS } from '../data/channels';
import { claimById } from '../data/evidence';
import { DEMO_OBSERVATIONS, demoAnswers } from '../demo/synthetic';
import { EXERCISES, NUMEROLOGY_SAMPLE, feedback, numerologyExample } from '../engine/learning';
import type { Session } from '../types';

const okQ = { width: 1000, height: 1000, brightness: 200, contrast: 50, sharpness: 100, checks: [], overall: 'ok' as const };
const images = CHANNELS.map((c) => ({ channel: c.id, quality: okQ }));
const session = (over: Partial<Session> = {}): Session => ({
  id: 'num-test', label: 't', isDemo: true, createdAt: 0, updatedAt: 0, consent: null,
  ...demoAnswers(), observations: structuredClone(DEMO_OBSERVATIONS), ...over,
});

describe('חישוב', () => {
  it('צמצום לספרה אחת, ומספרי מאסטר נשארים', () => {
    expect(reduce(32)).toEqual({ value: 5, steps: [32, 5] });
    expect(reduce(29).value).toBe(11);
    expect(reduce(11).value).toBe(11);
    expect(reduce(22).value).toBe(22);
    expect(reduce(38)).toEqual({ value: 11, steps: [38, 11] });
  });
  it('שביל חיים מתאריך: 15.3.1985 → 1+9+8+5+0+3+1+5 = 32 → 5', () => {
    expect(lifePathNumber('1985-03-15')!.value).toBe(5);
  });
  it('תאריך לא תקין או עתידי → null', () => {
    expect(lifePathNumber('1985-02-30')).toBeNull();
    expect(lifePathNumber('15/03/1985')).toBeNull();
    expect(lifePathNumber('2999-01-01', new Date('2026-11-29'))).toBeNull();
  });
  it('מספר שם בגימטריה, סופיות כמו רגילות, מתעלם מכל מה שאינו עברית', () => {
    // דנה = 4+50+5 = 59 → 14 → 5
    expect(nameNumber('דנה')!.value).toBe(5);
    expect(nameNumber('דנה Smith 12')!.value).toBe(5);
    expect(GEMATRIA['ם']).toBe(GEMATRIA['מ']);
    expect(nameNumber('Dana')).toBeNull();
  });
  it('לכל מספר אפשרי יש טקסט מסורת בניסוח "נטען"', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) expect(NUMBER_MEANINGS[n]).toContain('נטען');
  });
});

describe('בלי פרטים אישיים: רק דוגמה סינתטית במצב הלמידה', () => {
  it('לתהליך אין שדה נומרולוגיה, ולדוח אין סעיף נומרולוגיה', () => {
    const s = session();
    expect('numerology' in s).toBe(false);
    const r = buildReport(s, images, 1);
    expect('numerology' in r).toBe(false);
    expect(r.claimsUsed).not.toContain('numerology');
  });

  it('טענת הראיות קיימת ברמה D ומזכירה את אפקט בארנום', () => {
    expect(claimById('numerology')!.level).toBe('D');
    expect(claimById('numerology')!.statement).toContain('בארנום');
  });

  it('הדוגמה במצב הלמידה מחושבת מהפונקציות האמיתיות על פרטים מומצאים', () => {
    const ex = numerologyExample();
    expect(NUMEROLOGY_SAMPLE).toEqual({ date: '1985-03-15', dateText: '15.3.1985', name: 'דנה' });
    expect(ex.lifePath.value).toBe(5);
    expect(ex.lifePath.calc).toBe('1+9+8+5+0+3+1+5 = 32 → 5');
    expect(ex.nameNumber.value).toBe(5);
    expect(ex.nameNumber.calc).toContain('ד=4 + נ=50 + ה=5 = 59 → 14 → 5');
    expect(ex.lifePath.text).toBe(NUMBER_MEANINGS[5]);
  });

  it('תרגיל הנומרולוגיה: משוב מנומק לכל אפשרות, והתשובה הנכונה היא "לכל מי שנולד באותו יום"', () => {
    const ex = EXERCISES.find((e) => e.id === 'numerology')!;
    expect(ex.correct).toBe('everyone');
    for (const o of ex.options) {
      const f = feedback(ex, o.id);
      expect(f.correct).toBe(o.id === 'everyone');
      expect(f.text.length).toBeGreaterThan(60);
    }
    expect(feedback(ex, 'everyone').text).toContain('בארנום');
  });
});
