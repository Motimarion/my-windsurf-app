import { describe, expect, it } from 'vitest';
import { DEMO_OBSERVATIONS } from '../demo/synthetic';
import { drawingReading, drawingReadingText } from '../engine/drawingReading';

describe('דוח הציורים בנוסח המקובל (עץ ואדם)', () => {
  it('לכל ציור הוראה, רושם כללי, פרטי הציור ופרשנות, ובסוף סיכום', () => {
    const r = drawingReading({ tree: DEMO_OBSERVATIONS.drawingTree, person: DEMO_OBSERVATIONS.drawingPerson });
    expect(r.sections.map((s) => s.title)).toEqual(['ציור עץ', 'ציור אדם', 'סיכום']);
    expect(r.sections[0].details?.map((d) => d.label)).toEqual(['הוראה', 'רושם כללי']);
    expect(r.sections[0].blocks?.map((b) => b.label)).toEqual(['פרטי הציור', 'פרשנות (השערות)']);
    const text = drawingReadingText(r);
    expect(text).toMatch(/עשוי|עשויה|עשויים|עשויות/);
    expect(text).not.toMatch(/תוקף|מקורות:/);
    expect(r.summary).toMatch(/השערות/);
  });
  it('בלי תצפיות אין דוח', () => {
    expect(drawingReading({}).used).toBe(0);
  });
});
