// "איפה עצרתי": שמירת המסך האחרון והחזרה אליו בפתיחה מהקישור הראשי.
import { describe, expect, it } from 'vitest';
import { clearLastLocation, isFreshOpen, isResumable, loadLastLocation, saveLastLocation, type KeyValueStore } from '../storage/progress';

const memory = (): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
};

describe('איפה עצרתי', () => {
  it('שומר מסכי תהליך ואת מצב הלמידה, עם מזהה התהליך', () => {
    const s = memory();
    saveLastLocation('#/s/abc123/q/riasec', s, 5);
    expect(loadLastLocation(s)).toEqual({ hash: '#/s/abc123/q/riasec', sessionId: 'abc123', at: 5 });
    saveLastLocation('#/learn', s, 6);
    expect(loadLastLocation(s)).toEqual({ hash: '#/learn', at: 6 });
  });

  it('לא שומר מסכים שאין טעם לחזור אליהם (בית, הסכמה, על המערכת), ולא דורס את המקום האחרון', () => {
    const s = memory();
    saveLastLocation('#/s/abc123/report', s, 1);
    for (const h of ['#/', '#/consent', '#/about', '', '#/s/../x']) saveLastLocation(h, s, 2);
    expect(loadLastLocation(s)!.hash).toBe('#/s/abc123/report');
    expect(isResumable('#/about')).toBe(false);
  });

  it('חוזרים אוטומטית רק בפתיחה מהקישור הראשי, לא כשמגיעים למסך הבית בכוונה', () => {
    expect(isFreshOpen('')).toBe(true);
    expect(isFreshOpen('#')).toBe(true);
    expect(isFreshOpen('#/')).toBe(false);
    expect(isFreshOpen('#/learn')).toBe(false);
  });

  it('ניקוי, ועמידות לאחסון חסום או לנתון פגום', () => {
    const s = memory();
    saveLastLocation('#/learn', s);
    clearLastLocation(s);
    expect(loadLastLocation(s)).toBeNull();
    s.data.set('insights.lastLocation.v1', '{not json');
    expect(loadLastLocation(s)).toBeNull();
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => saveLastLocation('#/learn', broken)).not.toThrow();
    expect(loadLastLocation(broken)).toBeNull();
    expect(() => clearLastLocation(broken)).not.toThrow();
    expect(loadLastLocation(null)).toBeNull();
  });
});
