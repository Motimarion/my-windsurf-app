import { describe, expect, it } from 'vitest';
import { demoAnswers, demoCommAnswers } from '../demo/synthetic';
import { scoreScales } from '../engine/scoring';
import { BIG_FIVE_ORDER, MINI_IPIP, RIASEC_ITEMS, RIASEC_ORDER } from '../data/questionnaires';
import { communicationStyle } from '../engine/communication';
import { communicationReading, interestsReading, personalityReading } from '../engine/questionnaireReadings';
import type { HwSection } from '../engine/graphologyReading';

const text = (ss: HwSection[]) => JSON.stringify(ss);
const { ipip, riasec } = demoAnswers();

describe('questionnaire readings in the accepted style', () => {
  it('personality: details, profile table, per-dimension reading, summary', () => {
    const r = personalityReading(scoreScales(MINI_IPIP, ipip, BIG_FIVE_ORDER));
    expect(r.sections.map((s) => s.title)).toEqual(['פרטי השאלון', 'פרופיל הציונים', 'פירוש לפי ממד', 'סיכום']);
    expect(r.sections[1].tables![0].rows).toHaveLength(5);
    expect(r.sections[2].subsections).toHaveLength(5);
    expect(r.summary.length).toBeGreaterThan(10);
    expect(text(r.sections)).not.toMatch(/מקורות:|הסתייגויות/);
  });

  it('interests: Holland code heading, ranked table, top three, occupations', () => {
    const r = interestsReading(scoreScales(RIASEC_ITEMS, riasec, RIASEC_ORDER));
    expect(r.sections[1].title).toMatch(/^קוד הולנד: [RIASEC]{3} /);
    expect(r.sections[1].tables![0].rows).toHaveLength(6);
    expect(r.sections[2].subsections).toHaveLength(4);
    expect(r.sections.map((s) => s.title)).toContain('איך להשתמש בדוח');
    expect(text(r.sections)).toMatch(/עקביות במשושה/);
  });

  it('communication: headline style, axes table, sections and answers table', () => {
    const answers = demoCommAnswers();
    const r = communicationReading(communicationStyle(answers), answers);
    expect(r.sections[1].title).toMatch(/^הסגנון הבולט: /);
    expect(r.sections[1].tables![0].rows).toHaveLength(2);
    const titles = r.sections.map((s) => s.title);
    for (const t of ['מה עוזר בתקשורת', 'נקודות לתשומת לב', 'מול סגנונות אחרים', 'פירוט התשובות']) expect(titles).toContain(t);
    expect(r.sections[r.sections.length - 1].tables![0].rows).toHaveLength(16);
  });

  it('returns nothing for incomplete questionnaires', () => {
    expect(personalityReading(scoreScales(MINI_IPIP, {}, BIG_FIVE_ORDER)).used).toBe(0);
    expect(interestsReading(scoreScales(RIASEC_ITEMS, {}, RIASEC_ORDER)).used).toBe(0);
    expect(communicationReading(null).used).toBe(0);
  });
});
