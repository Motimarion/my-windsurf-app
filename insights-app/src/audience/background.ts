// אפליקציית הסטודנטים: כל מה שקורה אחרי העלאה רץ ברקע ולא מוצג.
// בדיקת איכות ומדידה במכשיר (ingestImage), ואם הוגדר שרת (VITE_PROXY_URL): תיאור במודל ואימוץ אוטומטי של הערכים שעברו בשער.
import { useEffect, useState } from 'react';
import type { ChannelId, ImageRecord, Session } from '../types';
import { PROXY_URL } from '../edition';
import { callProxy, consumerEligibility } from '../engine/autoAi';
import { adoptAi, clearAi, compareWithHuman, parseResponse, recordRun } from '../engine/bridge';
import { ingestImage, mergeComputed, validateFile } from '../engine/ingest';
import { deleteImage } from '../storage/db';

type Update = (fn: (s: Session) => Session) => void;

// ---------- מעקב אחרי עבודות שעוד רצות (כדי שהפקת הדוח תחכה להן) ----------
const pending = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function track<T>(key: string, job: Promise<T>): Promise<T> {
  pending.add(key);
  notify();
  return job.finally(() => {
    pending.delete(key);
    notify();
  });
}

/** האם יש עבודה ברקע לערוץ (או לכל ערוץ, בלי פרמטר). */
export function usePending(channel?: ChannelId): boolean {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return channel ? pending.has(channel) : pending.size > 0;
}

/** מחכה שכל העבודות ברקע יסתיימו, עד מגבלת זמן. */
export function waitForIdle(maxMs = 30000): Promise<void> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const check = () => {
      if (pending.size === 0 || Date.now() - t0 > maxMs) {
        listeners.delete(check);
        resolve();
      }
    };
    listeners.add(check);
    check();
  });
}

// הרצה אחרונה לכל ערוץ: תמונה שהוחלפה בינתיים לא מקבלת את תוצאת המודל של הקודמת.
const latestImage = new Map<ChannelId, string>();

/** תיאור התמונה במודל דרך השרת, ואימוץ אוטומטי. כשאין שרת או שהתמונה נכשלה באיכות, לא קורה דבר. */
async function describe(channel: ChannelId, img: ImageRecord, update: Update) {
  if (!consumerEligibility(img.quality.overall, PROXY_URL).ok) return;
  try {
    const r = await callProxy({ url: PROXY_URL, channel, blob: img.blob });
    if (latestImage.get(channel) !== img.id) return;
    const model = `Gemini · ${r.model}`;
    const gate = parseResponse(r.text, channel, model);
    if (gate.error) return;
    update((s) => {
      const withRun = recordRun(s, {
        channel,
        model,
        at: Date.now(),
        accepted: gate.accepted.length,
        rejected: gate.rejected.length,
        extraText: gate.extraText,
        agreement: compareWithHuman(channel, s.observations[channel] ?? [], gate.accepted).agreement,
        adopted: false,
        mode: 'auto',
        imageId: img.id,
        values: gate.accepted,
        imageUsable: gate.imageUsable,
      });
      return adoptAi(withRun, channel, gate.accepted, img.quality.overall);
    });
  } catch {
    // שגיאת רשת או מכסה: הסטודנט ממשיך, והדוח נבנה ממה שנמדד במכשיר.
  }
}

/** קלט תמונה מלא: אימות, ניתוח במכשיר, שמירה, ואז תיאור במודל. מחזיר הודעת שגיאה קצרה או null. */
export async function addImage(
  session: Session,
  channel: ChannelId,
  blob: Blob,
  update: Update,
  reloadImages: () => Promise<unknown>,
  note?: string,
): Promise<string | null> {
  if (validateFile(blob)) return 'אי אפשר לקרוא את הקובץ הזה. נסו צילום אחר.';
  let error: string | null = null;
  await track(
    channel,
    (async () => {
      try {
        const { rec, obs } = await ingestImage(session.id, channel, blob, note);
        latestImage.set(channel, rec.id);
        await reloadImages();
        update((s) => clearAi(mergeComputed(s, channel, obs), channel));
        await describe(channel, rec, update);
      } catch {
        error = 'אי אפשר לקרוא את התמונה. נסו צילום אחר.';
      }
    })(),
  );
  return error;
}

export async function removeImage(sessionId: string, channel: ChannelId, update: Update, reloadImages: () => Promise<unknown>) {
  latestImage.delete(channel);
  await deleteImage(sessionId, channel);
  await reloadImages();
  update((s) => {
    const { [channel]: _removed, ...rest } = s.observations;
    void _removed;
    return clearAi({ ...s, observations: rest }, channel);
  });
}
