// נומרולוגיה: חישוב, פרטיות (רק מספרים נשמרים) והפרדה מוחלטת מהציונים.
import { describe, expect, it } from 'vitest';
import { lifePathNumber, nameNumber, reduce } from '../engine/numerology';
import { GEMATRIA, NUMBER_MEANINGS } from '../data/numerology';
import { buildReport } from '../engine/report';
import { CHANNELS } from '../data/channels';
import { claimById } from '../data/evidence';
import { DEMO_OBSERVATIONS, demoAnswers } from '../demo/synthetic';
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

describe('בדוח: מסורת בלבד', () => {
  const withNum = (over: Partial<Session> = {}) => session({ numerology: { lifePath: 7, nameNumber: 11, at: 1 }, ...over });

  it('המספרים מופיעים עם טקסט המסורת, וטענת הראיות ברמה D', () => {
    const r = buildReport(withNum(), images, 1);
    expect(r.numerology.map((n) => `${n.kind}:${n.number}`)).toEqual(['lifePath:7', 'name:11']);
    expect(r.claimsUsed).toContain('numerology');
    expect(claimById('numerology')!.level).toBe('D');
  });

  it('לא משנה ציונים, סגנון תקשורת, שילוב או מסורות של התמונות', () => {
    const a = buildReport(withNum(), images, 1);
    const b = buildReport(session(), images, 1);
    expect(a.bigFive).toEqual(b.bigFive);
    expect(a.riasec).toEqual(b.riasec);
    expect(a.communication).toEqual(b.communication);
    expect(a.synthesis).toEqual(b.synthesis);
    expect(a.channels).toEqual(b.channels);
    expect(a.qa.filter((q) => q.status === 'fail')).toEqual([]);
  });

  it('בלי נומרולוגיה: אין סעיף ואין טענה', () => {
    const r = buildReport(session(), images, 1);
    expect(r.numerology).toEqual([]);
    expect(r.claimsUsed).not.toContain('numerology');
  });

  it('מבנה הנתונים שנשמר כולל רק מספרים — אין בו שדה לתאריך או לשם', () => {
    const s = withNum();
    expect(Object.keys(s.numerology!).sort()).toEqual(['at', 'lifePath', 'nameNumber']);
    expect(Object.values(s.numerology!).every((v) => typeof v === 'number')).toBe(true);
  });
});
