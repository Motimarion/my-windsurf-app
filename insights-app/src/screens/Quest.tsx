import { useState } from 'react';
import type { ImageRecord, Session } from '../types';
import { IPIP_SCALE_LABELS, MINI_IPIP, RIASEC_ITEMS, RIASEC_SCALE_LABELS } from '../data/questionnaires';

import { COMM_ITEMS, COMM_SCALE_LABELS } from '../data/communication';
import type { EvidenceLevel } from '../types';
import type { Route } from '../router';
import { progress, scoreScales } from '../engine/scoring';
import { BIG_FIVE_ORDER, RIASEC_ORDER } from '../data/questionnaires';
import { communicationStyle } from '../engine/communication';
import { communicationReading, interestsReading, personalityReading } from '../engine/questionnaireReadings';
import SectionsReadingView from '../components/SectionsReadingView';
import StepNav from '../components/StepNav';
import { LevelBadge, Progress, radioKeys, rovingIndex } from '../components/ui';
import { go } from '../router';
import { IS_AUDIENCE } from '../edition';

const PAGE = 10;

export type QuestId = 'ipip' | 'riasec' | 'comm';

/** הגדרת כל שאלון: פריטים, תוויות, הסבר, רמת ראיות ולאן ממשיכים. */
const QUESTS: Record<
  QuestId,
  { items: { id: string; text: string }[]; labels: string[]; title: string; intro: string; level: EvidenceLevel; note: string; next: QuestId | null; nextText: string }
> = {
  ipip: {
    items: MINI_IPIP,
    labels: IPIP_SCALE_LABELS,
    title: 'שאלון אישיות — Mini-IPIP',
    intro: 'עד כמה כל משפט מתאר אותך באופן כללי — כפי שאת/ה היום, לא כפי שהיית רוצה להיות.',
    level: 'A',
    note: 'כלי מתוקף באנגלית; הנוסח העברי הוא תרגום עבודה שטרם תוקף.',
    next: 'riasec',
    nextText: 'לשאלון התעסוקתי ←',
  },
  riasec: {
    items: RIASEC_ITEMS,
    labels: RIASEC_SCALE_LABELS,
    title: 'נטיות תעסוקתיות — RIASEC',
    intro: 'עד כמה היית נהנה/ית לעסוק בכל פעילות — בלי להתחשב בהכשרה, בשכר או ביכולת.',
    level: 'D',
    note: 'מודל RIASEC מבוסס; פריטי שאלון זה הם פריטי הדגמה שטרם תוקפו.',
    next: 'comm',
    nextText: 'לשאלון התקשורת ←',
  },
  comm: {
    items: COMM_ITEMS,
    labels: COMM_SCALE_LABELS,
    title: 'סגנון תקשורת — תומך, מקדם, מנתח, משימתי',
    intro: 'עד כמה כל משפט מתאר איך את/ה מתקשר/ת בדרך כלל בעבודה או בלימודים. אין סגנון טוב או רע.',
    level: 'D',
    note: 'מודל מעשי מתחום ההדרכה (Merrill & Reid, 1981) שלא אומת כאן מחקרית; הפריטים הם פריטי הדגמה. הסגנון הוא שפה לשיחה, לא מדידה.',
    next: null,
    nextText: 'לניתוח ←',
  },
};

interface Props {
  session: Session;
  images: ImageRecord[];
  which: QuestId;
  update: (fn: (s: Session) => Session) => void;
}

export default function Quest({ session, images, which, update }: Props) {
  const cfg = QUESTS[which];
  const items = cfg.items;
  const labels = cfg.labels;
  const answers = session[which] ?? {};
  const firstOpen = items.findIndex((i) => answers[i.id] === undefined);
  const [page, setPage] = useState(() => (firstOpen < 0 ? 0 : Math.floor(firstOpen / PAGE)));
  const pages = Math.ceil(items.length / PAGE);
  const p = progress(items, answers);
  const slice = items.slice(page * PAGE, page * PAGE + PAGE);

  // כשהשאלון הושלם: הדוח שלו בנוסח המקובל, מתחת לשאלון
  const reading =
    p.done < p.total
      ? null
      : which === 'ipip'
        ? { title: 'דוח אישיות', ...personalityReading(scoreScales(MINI_IPIP, answers, BIG_FIVE_ORDER)) }
        : which === 'riasec'
          ? { title: 'דוח תחומי עניין', ...interestsReading(scoreScales(RIASEC_ITEMS, answers, RIASEC_ORDER)) }
          : { title: 'דוח סגנון תקשורת', ...communicationReading(communicationStyle(answers), answers) };

  function answer(id: string, v: number) {
    update((s) => ({ ...s, [which]: { ...(s[which] ?? {}), [id]: v } }));
  }

  return (
    <>
      {!IS_AUDIENCE && <StepNav session={session} images={images} active={which} />}
      <div className="card">
        <h1>{cfg.title}</h1>
        {!IS_AUDIENCE && (
          <>
            <p className="muted small">{cfg.intro}</p>
            <div className="row small" style={{ marginBottom: 6 }}>
              <LevelBadge level={cfg.level} />
              <span className="muted">{cfg.note}</span>
            </div>
          </>
        )}
        <div className="row spread small" style={{ margin: '12px 0 6px' }}>
          <span>
            {p.done} מתוך {p.total} נענו
          </span>
          <span className="muted">
            עמוד {page + 1} מתוך {pages}
          </span>
        </div>
        <Progress ratio={p.ratio} label="התקדמות בשאלון" />

        <div style={{ marginTop: 10 }}>
          {slice.map((it, k) => (
            <div className="likert-item" key={it.id}>
              <div id={`q-${it.id}`}>
                <span className="muted small">{page * PAGE + k + 1}. </span>
                {it.text}
              </div>
              <div className="likert" role="radiogroup" aria-labelledby={`q-${it.id}`} onKeyDown={radioKeys}>
                {labels.map((l, i) => (
                  <button
                    key={l}
                    role="radio"
                    aria-checked={answers[it.id] === i + 1}
                    tabIndex={rovingIndex(i, (answers[it.id] ?? 0) - 1)}
                    className={answers[it.id] === i + 1 ? 'on' : ''}
                    onClick={() => answer(it.id, i + 1)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="row spread" style={{ marginTop: 14 }}>
          <button className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
            → הקודם
          </button>
          {page < pages - 1 ? (
            <button className="btn primary" onClick={() => setPage(page + 1)}>
              הבא ←
            </button>
          ) : (
            <button
              className="btn primary"
              onClick={() =>
                go(
                  (IS_AUDIENCE
                    ? { name: 'hub', id: session.id }
                    : cfg.next
                      ? { name: 'quest', id: session.id, which: cfg.next }
                      : { name: 'analyze', id: session.id }) as Route,
                )
              }
            >
              {IS_AUDIENCE ? 'סיום ←' : cfg.nextText}
            </button>
          )}
        </div>
      </div>
      {!IS_AUDIENCE && reading && reading.used > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>{reading.title}</h3>
          <SectionsReadingView sections={reading.sections} />
        </div>
      )}
    </>
  );
}
