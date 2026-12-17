import { useMemo, useRef, useState } from "react";
import { useObjectUrls } from "../useObjectUrls";
import type { ImageRecord, Report, Session } from "../types";
import { buildReport } from "../engine/report";
import {
  BIG_FIVE_DESCRIPTIONS,
  BIG_FIVE_NAMES,
  RIASEC_NAMES,
} from "../data/questionnaires";
import { channelById } from "../data/channels";
import { handOf, palmReading } from "../engine/palmReading";
import PalmReadingView from "../components/PalmReadingView";
import SectionsReadingView from "../components/SectionsReadingView";
import { graphologyReading } from "../engine/graphologyReading";
import { drawingReading } from "../engine/drawingReading";
import {
  communicationReading,
  interestsReading,
  personalityReading,
} from "../engine/questionnaireReadings";
import PortraitCard from "../components/PortraitCard";
import { combinedSummary } from "../engine/combinedSummary";
import CommStyleCard from "../components/CommStyleCard";
import { BACKGROUND_NOTE, backgroundFor } from "../data/background";
import { CLAIMS, claimById, sourceById } from "../data/evidence";
import { RiasecRadar, ScoreBars } from "../components/charts";
import {
  ConfirmDelete,
  fmtDate,
  LevelBadge,
  SectionTitle,
  StatusBadge,
} from "../components/ui";
import StepNav from "../components/StepNav";
import SynthesisView from "../components/SynthesisView";
import ReadingCard from "../components/ReadingCard";
import LevelLegend from "../components/LevelLegend";
import BarnumCheck from "../components/BarnumCheck";
import Reflection from "../components/Reflection";
import { IS_AUDIENCE, IS_CONSUMER, PAGE_DISCLAIMER } from "../edition";
import {
  NotAssessedCard,
  ProcessCard,
  ProductsCard,
  RecommendationsCard,
  ReportHeader,
  SignatureCard,
  StrengthsCard,
  SummaryCard,
  ToolsCard,
} from "../components/AssessmentParts";
import { exportPdf } from "../report/pdf";
import { deleteSession } from "../storage/db";
import { go } from "../router";

const SOURCE_TEXT = {
  manual: "סימון ידני",
  computed: "חישוב אוטומטי",
  demo: "ערך הדגמה",
  ai: "מודל AI",
} as const;
const BAND = { low: "נמוך", mid: "בינוני", high: "גבוה" } as const;

function ClaimLine({ id }: { id: string }) {
  const c = claimById(id);
  if (!c) return null;
  return (
    <div className="small" style={{ marginTop: 8 }}>
      <LevelBadge level={c.level} />{" "}
      <span className="muted">{c.statement}</span>
    </div>
  );
}

export default function ReportView({
  session,
  images,
  toast,
  update,
}: {
  session: Session;
  images: ImageRecord[];
  toast: (m: string) => void;
  update: (fn: (s: Session) => Session) => void;
}) {
  const report = useMemo(
    () => buildReport(session, images, session.analyzedAt ?? Date.now()),
    [session, images],
  );
  const sheet = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const urlItems = useMemo(
    () => images.map((i) => ({ key: i.channel, blob: i.blob })),
    [images],
  );
  const urls = useObjectUrls(urlItems);

  async function pdf() {
    if (!sheet.current) return;
    setBusy(true);
    try {
      await exportPdf(
        sheet.current,
        `insights-report-${session.id.slice(0, 6)}.pdf`,
        PAGE_DISCLAIMER,
      );
    } catch (e) {
      toast(`ייצוא ה־PDF נכשל: ${e}`);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    await deleteSession(session.id);
    toast("התהליך וכל נתוניו נמחקו");
    go({ name: "home" });
  }

  const visual = report.channels.filter(
    (c) => c.hasImage || c.observations.length,
  );
  const claimsUsed = CLAIMS.filter((c) => report.claimsUsed.includes(c.id));

  return (
    <>
      {!IS_AUDIENCE && <StepNav session={session} images={images} active="report" />}
      <div className="row no-print" style={{ marginBottom: 12 }}>
        <button className="btn primary" onClick={pdf} disabled={busy}>
          {busy ? "מפיק PDF…" : "הורדת PDF"}
        </button>
        <button className="btn" onClick={() => window.print()}>
          הדפסה
        </button>
        <button className="btn danger" onClick={() => setConfirm(true)}>
          מחיקת התהליך
        </button>
      </div>

      {/* ניסוי בארנום: מחוץ לגיליון הדוח, ולכן לא נכנס ל־PDF (ו־no-print מסתיר אותו בהדפסה) */}
      {!IS_AUDIENCE && (
        <BarnumCheck session={session} report={report} update={update} />
      )}

      {/* בהדפסה: שורת ההבהרה בתחתית כל עמוד (תיבות שוליים של @page; דפדפן שלא תומך פשוט מתעלם) */}
      <style>{`@media print { @page { @bottom-center { content: ${JSON.stringify(PAGE_DISCLAIMER)}; font-family: Heebo, Arial, sans-serif; font-size: 8pt; color: #666; } } }`}</style>

      <div ref={sheet} className="report-sheet" style={{ margin: "0 auto" }}>
        {IS_AUDIENCE ? (
          <div className="card">
            <h1 style={{ margin: 0 }}>הדוח שלך</h1>
            <p className="tiny muted" style={{ margin: '4px 0 0' }}>{fmtDate(report.generatedAt)}</p>
          </div>
        ) : (
          <ReportHeader report={report} session={session} />
        )}
        <PortraitCard report={report} />
        {/* באפליקציית הקהל: הקריאה בכף היד בנוסח המקובל, מיד אחרי הדיוקן (בגרסת הקורס היא בפרק הממצאים) */}
        {IS_AUDIENCE &&
          report.channels
            .filter((c) => c.channel.startsWith("palm") && c.observations.length)
            .map((c) => {
              const r = palmReading(c.observations, handOf(c.channel));
              if (!r.used) return null;
              return (
                <div className="card" key={`palm-${c.channel}`}>
                  <h3 style={{ marginTop: 0 }}>
                    קריאה בכף היד: {channelById(c.channel).short}
                  </h3>
                  <PalmReadingView reading={r} />
                </div>
              );
            })}
        {IS_AUDIENCE &&
          report.channels
            .filter((c) => c.channel === "handwriting" && c.observations.length)
            .map((c) => {
              const g = graphologyReading(c.observations, report.background, c.computed?.textLines);
              if (!g.used) return null;
              return (
                <div className="card" key="hw-reading">
                  <h3 style={{ marginTop: 0 }}>חוות דעת גרפולוגית</h3>
                  <SectionsReadingView sections={g.sections} />
                </div>
              );
            })}
        {IS_AUDIENCE &&
          (() => {
            const obsOf = (id: string) => report.channels.find((c) => c.channel === id)?.observations;
            const d = drawingReading({ tree: obsOf("drawingTree"), person: obsOf("drawingPerson") });
            if (!d.used) return null;
            return (
              <div className="card">
                <h3 style={{ marginTop: 0 }}>דוח הציורים</h3>
                <SectionsReadingView sections={d.sections} />
              </div>
            );
          })()}
        {IS_AUDIENCE &&
          [
            { key: "bf", title: "דוח אישיות", r: personalityReading(report.bigFive) },
            { key: "ri", title: "דוח תחומי עניין", r: interestsReading(report.riasec) },
            {
              key: "cm",
              title: "דוח סגנון תקשורת",
              r: communicationReading(report.communication, session.comm),
            },
          ].map((x) =>
            x.r.used ? (
              <div className="card" key={x.key}>
                <h3 style={{ marginTop: 0 }}>{x.title}</h3>
                <SectionsReadingView sections={x.r.sections} />
              </div>
            ) : null,
          )}
        {IS_AUDIENCE && <CombinedCard report={report} session={session} />}
        {!IS_AUDIENCE && (
          <>
            <LevelLegend claims={claimsUsed} />

            <SectionTitle num="1">כלים שהועברו</SectionTitle>
            <ToolsCard report={report} session={session} />

            <SectionTitle num="2">מהלך התהליך</SectionTitle>
            <ProcessCard report={report} session={session} />

            <SectionTitle num="3">
              ממצאים: אישיות (Big Five, שאלון Mini-IPIP)
            </SectionTitle>
            <div className="card">
              <p className="tiny muted" style={{ marginTop: 0 }}>
                <span className="badge layer-questionnaire">נתוני שאלון</span>{" "}
                מחושב בקוד מתשובות השאלון בלבד. הנוסח העברי הוא תרגום עבודה שלא
                תוקף, ואין נורמות.
              </p>
              <ScoreBars scores={report.bigFive} names={BIG_FIVE_NAMES} />
              <div className="table-wrap" style={{ marginTop: 14 }}>
                <table>
                  <thead>
                    <tr>
                      <th>תכונה</th>
                      <th>ממוצע (1–5)</th>
                      <th>טווח</th>
                      <th>תיאור</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.bigFive.map((s) => (
                      <tr key={s.key}>
                        <td>{BIG_FIVE_NAMES[s.key]}</td>
                        <td>
                          {s.mean?.toFixed(2) ??
                            `חסר (${s.answered}/${s.total})`}
                        </td>
                        <td>{s.band ? BAND[s.band] : "—"}</td>
                        <td className="small muted">
                          {BIG_FIVE_DESCRIPTIONS[s.key]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="tiny muted" style={{ marginTop: 8 }}>
                ״נמוך/בינוני/גבוה״ הם חלוקה תיאורית של הסולם (מתחת ל־2.5 / מעל
                3.5) — לא נורמות. ארבעה פריטים לתכונה מספקים הערכה גסה בלבד.
              </p>
              <h4 style={{ marginBottom: 0 }}>דוח אישיות</h4>
              <SectionsReadingView sections={personalityReading(report.bigFive).sections} />
              <ClaimLine id="bf_instrument" />
              <ClaimLine id="bf_hebrew" />
            </div>

            <SectionTitle num="4">
              ממצאים: תחומי עניין תעסוקתיים (RIASEC)
            </SectionTitle>
            <div className="card">
              <p className="tiny muted" style={{ marginTop: 0 }}>
                <span className="badge layer-questionnaire">נתוני שאלון</span>{" "}
                מחושב בקוד מתשובות השאלון בלבד. הפריטים כאן הם פריטי הדגמה שלא
                תוקפו.
              </p>
              <div className="grid grid-2" style={{ alignItems: "center" }}>
                <RiasecRadar scores={report.riasec} names={RIASEC_NAMES} />
                <div>
                  <div className="small muted">
                    קוד Holland (שלושת התחומים הבולטים)
                  </div>
                  <div
                    style={{
                      fontSize: "2.2rem",
                      fontWeight: 700,
                      letterSpacing: "0.2em",
                      direction: "ltr",
                      textAlign: "right",
                    }}
                  >
                    {report.hollandCode ?? "—"}
                  </div>
                  {report.hollandTie && (
                    <div
                      className="notice warn tiny"
                      style={{ margin: "6px 0" }}
                    >
                      יש שוויון בציונים בין תחומים — הסדר בקוד נקבע לפי הסדר
                      הקנוני R-I-A-S-E-C ואינו משקף הבדל אמיתי.
                    </div>
                  )}
                  <table>
                    <tbody>
                      {report.riasec.map((s) => (
                        <tr key={s.key}>
                          <td>{RIASEC_NAMES[s.key]}</td>
                          <td>{s.mean?.toFixed(2) ?? "חסר"}</td>
                          <td>{s.band ? BAND[s.band] : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <h4 style={{ marginBottom: 0 }}>דוח תחומי עניין</h4>
              <SectionsReadingView sections={interestsReading(report.riasec).sections} />
              <ClaimLine id="riasec_model" />
              <ClaimLine id="riasec_items" />
            </div>

            <SectionTitle num="4א">
              ממצאים: סגנון תקשורת (תומך, מקדם, מנתח, משימתי)
            </SectionTitle>
            <CommStyleCard result={report.communication} />
            {report.communication && (
              <div className="card">
                <h3 style={{ marginTop: 0 }}>דוח סגנון תקשורת</h3>
                <SectionsReadingView
                  sections={communicationReading(report.communication, session.comm).sections}
                />
              </div>
            )}
            {report.communication && (
              <div className="card flat small">
                <ClaimLine id="comm_model" />
                <ClaimLine id="comm_items" />
              </div>
            )}

            <SectionTitle num="5">
              ממצאים: תוצרי כף היד, הכתב והציורים
            </SectionTitle>
            <ProductsCard report={report} />
            {visual.length === 0 && (
              <div className="card muted">לא הועלו תמונות בתהליך זה.</div>
            )}
            {visual.map((ch) => {
              const def = channelById(ch.channel);
              return (
                <div className="card" key={ch.channel}>
                  <div className="row spread">
                    <h3 style={{ margin: 0 }}>
                      <span aria-hidden>{def.icon}</span> {def.title}
                    </h3>
                    {ch.quality && (
                      <StatusBadge
                        status={ch.quality.overall}
                        label={`איכות: ${ch.quality.overall === "ok" ? "טובה" : ch.quality.overall === "warn" ? "סבירה" : "נמוכה"}`}
                      />
                    )}
                  </div>
                  <div
                    className="grid"
                    style={{
                      gridTemplateColumns: "minmax(0,140px) 1fr",
                      marginTop: 10,
                      alignItems: "start",
                    }}
                  >
                    {urls[ch.channel] ? (
                      <img
                        src={urls[ch.channel]}
                        alt=""
                        style={{
                          width: "100%",
                          borderRadius: 8,
                          border: "1px solid var(--line)",
                        }}
                      />
                    ) : (
                      <div />
                    )}
                    <div>
                      <div className="tiny muted" style={{ marginBottom: 4 }}>
                        <span className="badge layer-observed">
                          תצפית חזותית
                        </span>{" "}
                        מה נצפה (תיאור בלבד)
                      </div>
                      {ch.observations.length === 0 ? (
                        <p className="small muted">לא סומנו תצפיות.</p>
                      ) : (
                        <table>
                          <tbody>
                            {ch.observations.map((o) => (
                              <tr key={o.featureId}>
                                <td className="small">
                                  {
                                    def.features.find(
                                      (f) => f.id === o.featureId,
                                    )?.label
                                  }
                                </td>
                                <td className="small">
                                  <strong>{o.value}</strong>
                                  {o.blockedBy && (
                                    <span className="tiny muted">
                                      {" "}
                                      · חסם: {o.blockedBy}
                                    </span>
                                  )}
                                </td>
                                <td className="tiny muted">
                                  {o.source === "ai"
                                    ? `${SOURCE_TEXT.ai}${o.model ? ` (${o.model})` : ""} · עבר בשער`
                                    : SOURCE_TEXT[o.source]}
                                  {o.source === "ai" &&
                                    o.confidence &&
                                    ` · ביטחון שהמודל דיווח: ${o.confidence}`}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                      <p className="tiny muted" style={{ margin: "6px 0 0" }}>
                        איכות התמונה (מדידה בקוד), סיבת חסימה (דיווח למאפיין)
                        וביטחון המודל (דיווח עצמי, לא מכויל) הם שלושה דברים
                        נפרדים, ואף אחד מהם אינו חוזק הראיות של המסורת.
                      </p>
                      {backgroundFor(ch.channel, report.background).length >
                        0 && (
                        <p className="tiny muted" style={{ margin: "6px 0 0" }}>
                          <strong>הקשר שדווח:</strong>{" "}
                          {backgroundFor(ch.channel, report.background)
                            .map((b) => `${b.label}: ${b.value}`)
                            .join(" · ")}
                          . {BACKGROUND_NOTE}
                        </p>
                      )}
                      {(() => {
                        const run = session.aiRuns?.find(
                          (r) => r.channel === ch.channel,
                        );
                        if (!run) return null;
                        return (
                          <p className="tiny muted" style={{ marginTop: 6 }}>
                            תחנת המנוע: {run.model} תיאר את התמונה
                            {run.mode === "auto"
                              ? " (נשלחה אוטומטית אחרי שבדיקת האיכות עברה)"
                              : ""}
                            . התקבלו {run.accepted} ערכים ונדחו {run.rejected}
                            {run.agreement.compared > 0 &&
                              `; הסכמה עם הסימון האנושי ${run.agreement.agree} מתוך ${run.agreement.compared}`}
                            {run.adopted
                              ? "; הערכים אומצו"
                              : "; הערכים לא אומצו"}
                            . זהו מדד לדיוק התיאור בלבד, לא לתוקף פסיכולוגי.
                          </p>
                        );
                      })()}
                    </div>
                  </div>
                  {ch.traditions.length > 0 && (
                    <div className="notice trad" style={{ marginTop: 12 }}>
                      <div className="row spread" style={{ marginBottom: 6 }}>
                        <strong className="small">
                          <span className="badge layer-tradition">
                            פרשנות מסורתית, לא מדעית
                          </span>{" "}
                          מה נטען במסורת — לא ממצא על האדם
                        </strong>
                        <LevelBadge
                          level={claimById(ch.traditions[0].claimId)!.level}
                        />
                      </div>
                      {def.kind === "drawing" &&
                      drawingReading(ch.channel === "drawingTree" ? { tree: ch.observations } : { person: ch.observations }, false).used > 0 ? (
                        <>
                          <SectionsReadingView
                            sections={drawingReading(ch.channel === "drawingTree" ? { tree: ch.observations } : { person: ch.observations }, false).sections}
                            small
                          />
                          <details className="small">
                            <summary>כל הטענות המסורתיות ({ch.traditions.length})</summary>
                            <ul style={{ margin: 0, paddingInlineStart: 18 }}>
                              {ch.traditions.map((t) => (
                                <li key={t.id}>{t.text}</li>
                              ))}
                            </ul>
                          </details>
                        </>
                      ) : ch.channel === "handwriting" &&
                      graphologyReading(ch.observations, report.background, ch.computed?.textLines).used > 0 ? (
                        <>
                          <SectionsReadingView
                            sections={graphologyReading(ch.observations, report.background, ch.computed?.textLines).sections}
                            small
                          />
                          <details className="small">
                            <summary>כל הטענות המסורתיות ({ch.traditions.length})</summary>
                            <ul style={{ margin: 0, paddingInlineStart: 18 }}>
                              {ch.traditions.map((t) => (
                                <li key={t.id}>{t.text}</li>
                              ))}
                            </ul>
                          </details>
                        </>
                      ) : def.kind === "palm" ? (
                        (() => {
                          // כף היד: קריאה בנוסח המקובל, ורשימת הטענות המלאה מקופלת.
                          const r = palmReading(ch.observations, handOf(ch.channel));
                          return (
                            <>
                              <PalmReadingView reading={r} small />
                              <details className="small">
                                <summary>
                                  כל הטענות המסורתיות ({ch.traditions.length})
                                </summary>
                                <ul
                                  style={{ margin: 0, paddingInlineStart: 18 }}
                                >
                                  {ch.traditions.map((t) => (
                                    <li key={t.id}>{t.text}</li>
                                  ))}
                                </ul>
                              </details>
                            </>
                          );
                        })()
                      ) : (
                        <ul
                          className="small"
                          style={{ margin: 0, paddingInlineStart: 18 }}
                        >
                          {ch.traditions.map((t) => (
                            <li key={t.id}>
                              {t.text}{" "}
                              <span className="tiny muted">
                                ({t.tradition})
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <ClaimLine id={ch.traditions[0].claimId} />
                    </div>
                  )}
                  {ch.traditions.length > 0 && (
                    <Reflection
                      channel={ch.channel}
                      kind={def.kind}
                      session={session}
                      update={update}
                    />
                  )}
                </div>
              );
            })}

            <SectionTitle num="6">השוואה בין שני השאלונים</SectionTitle>
            <div className="card">
              {report.integration.length === 0 && (
                <p className="muted small">אין מספיק נתונים מלאים להשוואה.</p>
              )}
              <ul
                style={{ margin: 0, paddingInlineStart: 0, listStyle: "none" }}
              >
                {report.integration.map((n) => (
                  <li
                    key={n.id}
                    style={{
                      padding: "8px 0",
                      borderBottom: "1px solid var(--line)",
                    }}
                    className="small"
                  >
                    <span
                      className={`badge ${n.kind === "consistent" ? "ok" : n.kind === "divergent" ? "warn" : ""}`}
                    >
                      {n.kind === "consistent"
                        ? "עקבי"
                        : n.kind === "divergent"
                          ? "שונה מהממוצע"
                          : "מידע"}
                    </span>{" "}
                    {n.text}
                  </li>
                ))}
              </ul>
              <ClaimLine id="integ_bf_riasec" />
            </div>

            <SectionTitle num="7">
              סיכום ואינטגרציה: כל המקורות יחד
            </SectionTitle>
            <CombinedCard report={report} session={session} />
            <SummaryCard report={report} />
            <SynthesisView synthesis={report.synthesis} />

            <SectionTitle num="8">חוזקות ונקודות להתבוננות</SectionTitle>
            <StrengthsCard report={report} />
            <div className="card">
              <h3 style={{ marginTop: 0 }}>נקודות להתבוננות</h3>
              <ol
                className="small"
                style={{ margin: 0, paddingInlineStart: 18 }}
              >
                {report.reflections.map((r) => (
                  <li key={r.id} style={{ marginBottom: 8 }}>
                    {r.text}
                  </li>
                ))}
              </ol>
            </div>

            <SectionTitle num="9">המלצות</SectionTitle>
            <RecommendationsCard report={report} />

            <SectionTitle num="10">מגבלות ותחומים שלא נבדקו</SectionTitle>
            <div className="card small">
              <ul style={{ margin: 0, paddingInlineStart: 18 }}>
                <li>
                  שאלונים בדיווח עצמי מושפעים ממצב רוח, מהקשר ומרצייה חברתית.
                </li>
                <li>
                  אין נורמות ישראליות לנוסחים בגרסה זו; הציונים אינם מושווים
                  לאוכלוסייה.
                </li>
                <li>
                  קריאה בכף היד, גרפולוגיה ופירוש ציורים לא הוכחו כמנבאים תקפים
                  של אישיות — ולכן לא שולבו בציונים.
                </li>
                <li>
                  תחושה ש״פרשנות מתאימה לי״ אינה ראיה לנכונותה (אפקט בַּרְנוּם,
                  מתאם מדומה).
                </li>
                <li>
                  הסכמה בין כמה מודלי AI על תיאור תמונה אינה ראיה לתוקף
                  פסיכולוגי, וגם לא הוכחה שהתיאור נכון: מודלים יכולים לטעות
                  באותו כיוון, וההסכמה לבדה לא מסבירה מאיפה טעות כזו באה.
                </li>
                <li>
                  המדידות האוטומטיות (גודל, מיקום, מספר שורות) רגישות לזווית
                  הצילום ולחיתוך הדף.
                </li>
                <li>
                  פריטי ה־RIASEC כאן הם פריטי הדגמה שלא תוקפו. הנוסח העברי של
                  Mini-IPIP הוא תרגום עבודה שלא תוקף.
                </li>
                <li>
                  סגנון התקשורת מבוסס על מודל מעשי מתחום ההדרכה (Merrill & Reid,
                  1981) ועל פריטי הדגמה שלא תוקפו. הוא שפה לשיחה על העדפות, לא
                  מדידה של אישיות, ואינו מתאים לגיוס, להשמה או להערכת עובדים.
                </li>
                <li>
                  אין שום מסלול מתמונה לציון אישיות או לתחום עניין תעסוקתי.
                  הציונים מחושבים בקוד מתשובות השאלונים בלבד.
                </li>
                <li>
                  הדוח לא מנבא בריאות, לא מאבחן ולא קובע התאמה לעבודה, ללימודים
                  או לטיפול.
                </li>
                <li>
                  לחץ כתיבה לא מוסק מצילום: תמונה סטטית לא מראה אותו, וכהות הקו
                  תלויה בעט, בנייר, בתאורה ובמצלמה.
                </li>
                {report.excludedObservations.length > 0 && (
                  <li>
                    תצפיות שמורות שלא נכנסו לדוח (אין תמונה, התמונה נכשלה בבדיקת
                    האיכות, או שהמודל סימן את התמונה כלא מתאימה לתיאור):{" "}
                    {report.excludedObservations
                      .map(
                        (e) =>
                          `${channelById(e.channel).title} (${e.count}, ${e.reason})`,
                      )
                      .join(", ")}
                    .
                  </li>
                )}
                {report.retiredObservations > 0 && (
                  <li>
                    בתהליך הזה נשמרו {report.retiredObservations} תצפיות ישנות
                    של מאפיין שהוסר (לחץ כתיבה). הן נשארו במכשיר אבל לא נכנסו
                    לדוח.
                  </li>
                )}
              </ul>
            </div>
            <NotAssessedCard />

            <SectionTitle num="11">נספח: מקורות ורמות ראיות</SectionTitle>
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>טענה</th>
                      <th>רמה</th>
                      <th>מקורות</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claimsUsed.map((c) => (
                      <tr key={c.id}>
                        <td className="small">{c.statement}</td>
                        <td>
                          <LevelBadge level={c.level} />
                        </td>
                        <td
                          className="tiny"
                          style={{ direction: "ltr", textAlign: "left" }}
                        >
                          {c.sourceIds.length === 0 && (
                            <span className="muted">—</span>
                          )}
                          {c.sourceIds.map((sid) => {
                            const s = sourceById(sid)!;
                            return (
                              <div key={sid} style={{ marginBottom: 4 }}>
                                {s.citation}{" "}
                                <span
                                  className={`badge ${s.verification === "verified-db" ? "ok" : "warn"}`}
                                >
                                  {s.verification === "verified-db"
                                    ? "אומת במאגר"
                                    : "ממתין לאימות"}
                                </span>
                              </div>
                            );
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <SectionTitle num="12">בקרת איכות הדוח</SectionTitle>
            <div className="card">
              <ul className="analysis-list small">
                {report.qa.map((q) => (
                  <li key={q.id}>
                    <StatusBadge status={q.status} label={q.label} />
                    <span className="muted">{q.detail}</span>
                  </li>
                ))}
              </ul>
            </div>

            {IS_CONSUMER && (
              <>
                <SectionTitle num="13">
                  פרשנות משולבת: הכול יחד, בשפה פשוטה
                </SectionTitle>
                <ReadingCard report={report} />
              </>
            )}
          </>
        )}
        <SignatureCard report={report} />
      </div>

      {confirm && (
        <ConfirmDelete
          title="מחיקת התהליך"
          body="הדוח, התמונות, התשובות והתצפיות יימחקו מהמכשיר ולא יהיה אפשר לשחזר אותם."
          onConfirm={remove}
          onClose={() => setConfirm(false)}
        />
      )}
    </>
  );
}

/** הסיכום המשולב: נכתב אחרי כל הדוחות, בלי מקורות. */
function CombinedCard({ report, session }: { report: Report; session: Session }) {
  const c = combinedSummary(report, session.personal);
  if (!c.used) return null;
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>סיכום משולב</h3>
      <SectionsReadingView sections={c.sections} />
    </div>
  );
}
