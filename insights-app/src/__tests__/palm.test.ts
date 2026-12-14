import { describe, expect, it } from 'vitest';
import { CHANNELS, TRADITIONS, channelById } from '../data/channels';
import { PALM_FEATURE_DEFS, PALM_READINGS, palmId, palmLabel } from '../data/palm';
import { fromMeasure, geometry, measuredObservations } from '../engine/handGeometry';
import { palmReading, palmReadingText } from '../engine/palmReading';
import { adoptAi, buildUserMessage } from '../engine/bridge';
import type { Observation, Session } from '../types';

const obs = (pairs: [string, string][]): Observation[] => pairs.map(([k, v]) => ({ featureId: palmId(k), value: palmLabel(k, v), source: 'manual' }));

describe('ערוץ כף היד לפי אפליקציית כף היד', () => {
  it('28 מאפיינים בשתי הידיים, וכל ערך מסורתי קיים ברשימה הסגורה', () => {
    expect(PALM_FEATURE_DEFS).toHaveLength(28);
    for (const id of ['palmRight', 'palmLeft'] as const) expect(channelById(id).features).toHaveLength(28);
    for (const [k, v] of PALM_READINGS) expect(palmLabel(k, v), `${k}=${v}`).toBeTruthy();
    expect(TRADITIONS.filter((t) => t.channel === 'palm')).toHaveLength(PALM_READINGS.length);
    expect(CHANNELS.filter((c) => c.kind === 'palm').every((c) => c.features.every((f) => !f.computed))).toBe(true);
  });

  it('הבקשה למנוע כוללת את כל המאפיינים ואת ההגדרות, ולא מבקשת פרשנות', () => {
    const m = buildUserMessage('palmRight');
    expect(m).toContain('palm.fate');
    expect(m).toContain('קו הלב הוא הקו הרוחבי העליון');
    expect(m).not.toContain('מבטא');
  });

  it('מדידה: כף מלבנית ואצבעות ארוכות, ורק כשהיד שטוחה', () => {
    const g = { palmRatio: 1.8, fingerRatio: 0.9, d2d4: 0.95, thumbRatio: 0.6, tiltDeg: 10, reliability: 'high' as const };
    expect(fromMeasure(g).values).toEqual({ shape: 'rect', fingers: 'long', indexRing: 'ring' });
    expect(measuredObservations(g).map((o) => o.source)).toEqual(['computed', 'computed', 'computed']);
    expect(measuredObservations({ ...g, reliability: 'low' })).toEqual([]);
    expect(geometry(null)).toBeNull();
  });

  it('תחנת ה־AI לא דורסת מדידה אמינה', () => {
    const s = {
      observations: { palmRight: [{ featureId: 'palm.shape', value: palmLabel('shape', 'rect'), source: 'computed' }] },
      aiRuns: [],
    } as unknown as Session;
    const out = adoptAi(s, 'palmRight', [
      { featureId: 'palm.shape', value: palmLabel('shape', 'square'), source: 'ai' },
      { featureId: 'palm.fate', value: palmLabel('fate', 'clear'), source: 'ai' },
    ], 'ok');
    const o = out.observations.palmRight!;
    expect(o.find((x) => x.featureId === 'palm.shape')!.value).toBe(palmLabel('shape', 'rect'));
    expect(o.find((x) => x.featureId === 'palm.fate')!.source).toBe('ai');
  });

  it('אפיון קצר לפי המסורת: טיפוס יד ועד שני מאפיינים בכל תחום, בלי בריאות או עבודה', () => {
    const r = palmReading(
      obs([['shape', 'rect'], ['fingers', 'long'], ['heartEnd', 'index'], ['heartShape', 'curved'], ['venus', 'full'], ['headShape', 'sloping'], ['thumb', 'long'], ['fate', 'clear']]),
    );
    expect(r.element!.name).toBe('יד מים');
    expect(r.lines.length).toBeLessThanOrEqual(4);
    for (const l of r.lines) expect((l.text.match(/, וגם /g) ?? []).length).toBeLessThanOrEqual(1);
    const t = palmReadingText(r);
    for (const w of ['בריאות', 'מחלה', 'עבודה', 'קריירה', 'דיכאון', 'חרדה']) expect(t).not.toContain(w);
    expect(palmReading([]).used).toBe(0);
  });
});
