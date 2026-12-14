import { describe, expect, it } from 'vitest';
import { DEMO_OBSERVATIONS } from '../demo/synthetic';
import { graphologyReading, graphologyReadingText } from '../engine/graphologyReading';

describe('חוות דעת גרפולוגית בנוסח המקובל', () => {
  it('פרקים לפי הדוגמה, בלי פרק הסתייגויות', () => {
    const r = graphologyReading(DEMO_OBSERVATIONS.handwriting!, { writingHand: 'ימין' }, 6);
    const titles = r.sections.map((s) => s.title.replace(/^\d+\. /, ''));
    expect(titles[0]).toBe('פרטי הדגימה');
    expect(titles).toContain('התרשמות כללית');
    expect(titles).toContain('החתימה מול גוף הכתב');
    expect(titles).toContain('נקודות חוזק');
    expect(titles[titles.length - 1]).toBe('סיכום');
    expect(titles).not.toContain('הסתייגויות');
    const text = graphologyReadingText(r);
    expect(text).toMatch(/מלמד|מעיד/);
    expect(r.summary).toMatch(/^מכתב היד עולה תמונה/);
  });
  it('בלי תצפיות אין דוח', () => {
    expect(graphologyReading([]).used).toBe(0);
  });
});
