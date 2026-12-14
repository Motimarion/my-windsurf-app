import { describe, expect, it } from 'vitest';
import { buildReport } from '../engine/report';
import { demoSession } from '../demo/synthetic';
import { CHANNELS } from '../data/channels';

const okQuality = { width: 1000, height: 1000, brightness: 200, contrast: 50, sharpness: 100, checks: [], overall: 'ok' as const };
const images = CHANNELS.map((c) => ({ channel: c.id, quality: okQuality }));
import { personPortrait, portraitText, traitFromTradition } from '../engine/portrait';

describe('portrait', () => {
  it('extracts and softens tradition traits', () => {
    expect(traitFromTradition('בגרפולוגיה נטען שכתב גדול מבטא ביטחון עצמי וצורך בנראות.')).toBe('ביטחון עצמי וצורך בנראות');
    expect(traitFromTradition('במסורת הציורים ההשלכתיים נטען שציור קטן מבטא חוסר ביטחון.')).toBe('צניעות ונטייה לתפוס מעט מקום');
    expect(traitFromTradition('בגרפולוגיה נטען שקו בסיס יורד מבטא עייפות. (בפועל — זווית)')).toBe('צורך בהאטה ובמנוחה');
  });

  it('builds a short, readable portrait with no disclaimers and no health or job claims', () => {
    const report = buildReport(demoSession('p1'), images);
    const p = personPortrait(report);
    expect(p.headline.length).toBeGreaterThan(10);
    expect(p.parts.length).toBeGreaterThan(1);
    const text = portraitText(p);
    expect(p.parts.map((x) => x.id)).toEqual(expect.arrayContaining(['self', 'palm', 'handwriting', 'drawings']));
    expect(text).not.toMatch(/מדעי|תוקף|לא אבחון|חרדה|דיכאון|הפרעה|בריאות|התאמה לעבודה|מתאים לתפקיד/);
    expect(text.length).toBeLessThan(1600);
  });
});
