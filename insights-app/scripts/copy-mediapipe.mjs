// מעתיק את קובצי MediaPipe Hands מ־node_modules אל public/mediapipe, כדי שהאפליקציה תטען אותם מהאתר עצמו
// ולא מ־CDN חיצוני (בלי בקשות לשרתים אחרים). רץ לפני dev ו־build.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
const SRC = 'node_modules/@mediapipe/hands/';
const OUT = 'public/mediapipe/';
const FILES = [
  'hands.js',
  'hands.binarypb',
  'hand_landmark_full.tflite',
  'hands_solution_packed_assets.data',
  'hands_solution_packed_assets_loader.js',
  'hands_solution_simd_wasm_bin.js',
  'hands_solution_simd_wasm_bin.wasm',
  'hands_solution_wasm_bin.js',
  'hands_solution_wasm_bin.wasm',
];
mkdirSync(OUT, { recursive: true });
for (const f of FILES) {
  if (!existsSync(SRC + f)) throw new Error(`missing ${SRC + f} (npm install)`);
  copyFileSync(SRC + f, OUT + f);
}
console.log(`mediapipe: ${FILES.length} files → ${OUT}`);
