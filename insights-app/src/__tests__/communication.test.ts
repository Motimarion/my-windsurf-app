// סגנונות תקשורת: תומך, מקדם, מנתח, משימתי — חישוב מהשאלון בלבד.
import { describe, expect, it } from 'vitest';
import { COMM_ITEMS, COMM_STYLES } from '../data/communication';
import { communicationStyle } from '../engine/communication';
import { buildReport } from '../engine/report';
import { CHANNELS } from '../data/channels';
import { CLAIMS, claimById } from '../data/evidence';
import { DEMO_OBSERVATIONS, demoAnswers, demoCommAnswers, demoSession } from '../demo/synthetic';
import { href, parse } from '../router';
import type { LikertAnswers, Session } from '../types';

/** תשובות שנותנות ממוצע מבוקש לכל ציר (1..5), אחרי ניקוד הפוך. */
const answersFor = (as: number, rs: number): LikertAnswers =>
  Object.fromEntries(
    COMM_ITEMS.map((i) => {
      const v = i.scale === 'AS' ? as : rs;
      return [i.id, i.reverse ? 6 - v : v];
    }),
  );

const okQ = { width: 1000, height: 1000, brightness: 200, contrast: 50, sharpness: 100, checks: [], overall: 'ok' as const };
const images = CHANNELS.map((c) => ({ channel: c.id, quality: okQ }));
const session = (over: Partial<Session> = {}): Session => ({
  id: 'comm-test',
  label: 't',
  isDemo: true,
  createdAt: 0,
  updatedAt: 0,
  consent: null,
  ...demoAnswers(),
  observations: structuredClone(DEMO_OBSERVATIONS),
  ...over,
});

describe('שאלון התקשורת: מבנה', () => {
  it('16 פריטים, 8 לכל ציר, בכל ציר גם פריטים הפוכים, מזהים ייחודיים', () => {
    expect(COMM_ITEMS).toHaveLength(16);
    for (const ax of ['AS', 'RS'] as const) {
      const items = COMM_ITEMS.filter((i) => i.scale === ax);
      expect(items).toHaveLength(8);
      expect(items.filter((i) => i.reverse).length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(COMM_ITEMS.map((i) => i.id)).size).toBe(16);
  });
  it('ארבעת הסגנונות בשמות שביקשו: תומך, מקדם, מנתח, משימתי', () => {
    expect(Object.values(COMM_STYLES).map((s) => s.name).sort()).toEqual(['מנתח', 'מקדם', 'משימתי', 'תומך'].sort());
  });
});

describe('חישוב הסגנון לפי הרבעים', () => {
  it.each([
    [5, 5, 'promoter', 'מקדם'],
    [5, 1, 'driver', 'משימתי'],
    [1, 5, 'supporter', 'תומך'],
    [1, 1, 'analyzer', 'מנתח'],
  ] as const)('אסרטיביות %i והיענות %i → %s', (as, rs, id, name) => {
    const r = communicationStyle(answersFor(as, rs))!;
    expect(r.style).toBe(id);
    expect(COMM_STYLES[r.style].name).toBe(name);
    expect(r.nearMidpoint).toBe(false);
    expect(r.blend).toEqual([]);
  });

  it('ניקוד הפוך: עונים 5 על הכול → כל ציר באמצע, ולכן שילוב של כל הסגנונות השכנים', () => {
    const all5 = Object.fromEntries(COMM_ITEMS.map((i) => [i.id, 5]));
    const r = communicationStyle(all5)!;
    // 5 פריטים רגילים (5) ו־3 הפוכים (1) בכל ציר → (25+3)/8 = 3.5
    expect(r.axes.map((a) => a.mean)).toEqual([3.5, 3.5]);
    expect(r.style).toBe('promoter');
  });

  it('קרוב לאמצע → שילוב, לא סגנון חד', () => {
    const r = communicationStyle(answersFor(3, 5))!;
    expect(r.nearMidpoint).toBe(true);
    expect(r.style).toBe('promoter'); // 3 נספר כ"גבוה"
    expect(r.blend).toEqual(['supporter']);
  });

  it('שאלון חסר → אין סגנון (לא משלימים ולא מנחשים)', () => {
    expect(communicationStyle(undefined)).toBeNull();
    expect(communicationStyle({ c1: 5, c2: 5 })).toBeNull();
  });
});

describe('בדוח: מהשאלון בלבד', () => {
  it('הסגנון זהה עם תמונות ותצפיות ובלעדיהן', () => {
    const comm = answersFor(5, 1);
    const a = buildReport(session({ comm }), images, 1);
    const b = buildReport(session({ comm, observations: {} }), [], 1);
    expect(a.communication).toEqual(b.communication);
    expect(a.communication!.style).toBe('driver');
  });

  it('שאלון התקשורת לא משנה את ציוני האישיות והתעסוקה', () => {
    const a = buildReport(session({ comm: answersFor(1, 1) }), images, 1);
    const b = buildReport(session({ comm: undefined }), images, 1);
    expect(a.bigFive).toEqual(b.bigFive);
    expect(a.riasec).toEqual(b.riasec);
    expect(a.synthesis).toEqual(b.synthesis);
  });

  it('טענות הראיות נכנסות לדוח רק כשענו על השאלון, ושתיהן ברמה D', () => {
    expect(buildReport(session({ comm: undefined }), images).claimsUsed).not.toContain('comm_model');
    const r = buildReport(session({ comm: answersFor(4, 4) }), images);
    expect(r.claimsUsed).toEqual(expect.arrayContaining(['comm_model', 'comm_items']));
    expect(claimById('comm_model')!.level).toBe('D');
    expect(claimById('comm_items')!.level).toBe('D');
    expect(CLAIMS.find((c) => c.id === 'comm_model')!.statement).toContain('לא בסיס להחלטות');
  });

  it('בקרת האיכות כוללת את שאלון התקשורת בחישוב החוזר, ואין כשלים', () => {
    const r = buildReport(session({ comm: answersFor(2, 4) }), images, 1);
    expect(r.qa.find((q) => q.id === 'scores-from-questionnaires')!.status).toBe('ok');
    expect(r.qa.filter((q) => q.status === 'fail')).toEqual([]);
  });

  it('תהליך ישן בלי שאלון תקשורת עדיין נבנה בלי שגיאה', () => {
    const r = buildReport(session(), images, 1);
    expect(r.communication).toBeNull();
    expect(r.qa.filter((q) => q.status === 'fail')).toEqual([]);
  });
});

describe('הדגמה וניתוב', () => {
  it('תהליך ההדגמה כולל תשובות תקשורת דטרמיניסטיות, והתשובות לשאלונים הקיימים לא השתנו', () => {
    expect(demoCommAnswers()).toEqual(demoCommAnswers());
    const s = demoSession('x');
    expect(Object.keys(s.comm!)).toHaveLength(16);
    expect(s.ipip).toEqual(demoAnswers().ipip);
    expect(communicationStyle(s.comm)).not.toBeNull();
  });
  it('נתיב השאלון השלישי', () => {
    expect(parse(href({ name: 'quest', id: 'abc', which: 'comm' }))).toEqual({ name: 'quest', id: 'abc', which: 'comm' });
  });
});
