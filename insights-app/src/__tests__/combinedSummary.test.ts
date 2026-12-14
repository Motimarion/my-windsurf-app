import { describe, expect, it } from 'vitest';
import { buildReport } from '../engine/report';
import { demoSession } from '../demo/synthetic';
import { CHANNELS } from '../data/channels';
import { combinedSummary, gendered } from '../engine/combinedSummary';

const okQuality = { width: 1000, height: 1000, brightness: 200, contrast: 50, sharpness: 100, checks: [], overall: 'ok' as const };
const images = CHANNELS.map((c) => ({ channel: c.id, quality: okQuality }));

describe('combined summary', () => {
  it('follows the sample structure and never names its sources', () => {
    const report = buildReport(demoSession('c1'), images);
    const c = combinedSummary(report, { fullName: 'דנה כהן', birthDate: '1995-03-10', gender: 'נקבה', occupation: 'סטודנטית' }, new Date('2026-12-14'));
    expect(c.used).toBeGreaterThan(5);
    const titles = c.sections.map((s) => s.title);
    expect(titles.slice(0, 2)).toEqual(['פרטים', 'בקווים כלליים']);
    expect(titles).toEqual(expect.arrayContaining(['מי עומד כאן', 'רגש ויחסים', 'חשיבה ודמיון', 'בשיחה ובעבודה עם אחרים', 'מה מושך את העניין', 'חוזקות בולטות', 'נקודות לצמיחה', 'כיוונים שכדאי לבחון']));
    expect(c.sections[0].details).toContainEqual({ label: 'גיל', value: '31' });
    const text = JSON.stringify(c.sections);
    expect(text).not.toMatch(/כף היד|כתב היד|הכתב|שאלון|ציור|מקורות:|נספח מקורות|הסתייגויות|מגבלות|גרפולוג|כירולוג|Holland|\(מוחצנות/);
    expect(c.sections.find((s) => s.title === 'חוזקות בולטות')!.bullets!.length).toBeLessThanOrEqual(6);
    expect(c.sections.find((s) => s.title === 'נקודות לצמיחה')!.bullets!.length).toBeLessThanOrEqual(4);
  });

  it('resolves slash forms by gender', () => {
    expect(gendered('ישיר/ה וממוקד/ת, עצמו/ה', 'זכר')).toBe('ישיר וממוקד, עצמו');
    expect(gendered('ישיר/ה וממוקד/ת, עצמו/ה', 'נקבה')).toBe('ישירה וממוקדת, עצמה');
    expect(gendered('ישיר/ה', undefined)).toBe('ישיר/ה');
    expect(gendered('חם/ה', 'נקבה')).toBe('חמה');
  });
});
