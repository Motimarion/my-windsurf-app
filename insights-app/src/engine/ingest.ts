import type { ChannelId, ImageRecord, Observation, Session } from '../types';
import { analyzeBlob, computedObservations } from './imageAnalysis';
import { measureBlob, measuredObservations } from './handGeometry';
import { putImage, uid } from '../storage/db';

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
// HEIC לא נתמך: createImageBitmap אינו מפענח אותו מחוץ ל־Safari.
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

export function validateFile(f: Blob): string | null {
  if (f.type && !ACCEPTED.includes(f.type))
    return 'סוג קובץ לא נתמך. יש להעלות JPG, PNG או WEBP (באייפון: הגדרות ← מצלמה ← תבניות ← ״התאמה מרבית״).';
  if (f.size > MAX_UPLOAD_BYTES) return 'הקובץ גדול מ־15MB. נסו תמונה קטנה יותר.';
  if (f.size === 0) return 'הקובץ ריק.';
  return null;
}

/** ניתוח מקומי + שמירה. מחזיר את הרשומה ואת התצפיות המחושבות לעדכון התהליך. */
export async function ingestImage(sessionId: string, channel: ChannelId, blob: Blob, captureNote?: string) {
  const { quality, computed, clean } = await analyzeBlob(blob, channel);
  // כף היד: מדידת צורת היד מנקודות היד, במכשיר. אם לא זוהתה יד או שהמודל לא נטען, ממשיכים בלי מדידה.
  const hand = channel.startsWith('palm') ? await measureBlob(clean) : undefined;
  // נשמר רק העותק המקודד מחדש (ללא EXIF), לא הקובץ המקורי.
  const rec: ImageRecord = {
    id: uid(),
    sessionId,
    channel,
    blob: clean,
    mime: 'image/jpeg',
    quality,
    computed,
    ...(hand !== undefined ? { hand } : {}),
    ...(captureNote ? { captureNote } : {}),
    createdAt: Date.now(),
  };
  await putImage(rec);
  const obs = computed ? computedObservations(channel, computed) : measuredObservations(hand);
  return { rec, obs };
}

/**
 * מחליף את התצפיות המחושבות של ערוץ.
 * keepManual=false (ברירת מחדל בהחלפת תמונה): גם הסימונים הידניים נמחקים, כי הם תיארו את התמונה הקודמת.
 */
export function mergeComputed(s: Session, channel: ChannelId, computed: Observation[], keepManual = false): Session {
  const kept = keepManual ? (s.observations[channel] ?? []).filter((o) => o.source !== 'computed') : [];
  return { ...s, observations: { ...s.observations, [channel]: [...computed, ...kept] } };
}
