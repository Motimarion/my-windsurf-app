// בדיקות קצה־לקצה: npm run build && npm run e2e
// מריץ vite preview, ומבצע תרחיש הדגמה, תרחיש משתמש אמיתי (עם העלאת קובץ), ובדיקות נייד.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const OUT = process.env.E2E_OUT || 'e2e/out';
mkdirSync(OUT, { recursive: true });
const PORT = 4179;
const BASE = `http://localhost:${PORT}/`;
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe', detached: true });
const stopServer = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already stopped */ } };
await new Promise((res, rej) => {
  const t = setTimeout(() => (stopServer(), rej(new Error('preview timeout'))), 20000);
  server.stdout.on('data', (d) => d.toString().includes(String(PORT)) && (clearTimeout(t), res()));
});

const browser = await chromium.launch();
try {
  // ---------- 1. תרחיש הדגמה (מחשב) ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, locale: 'he-IL' });
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  // בקשות ל־Gemini מותרות רק אחרי שהמשתמש הפעיל שליחה אוטומטית (ובבדיקה הן מוחלפות בתשובה מדומה).
  let autoEnabled = false;
  const geminiCalls = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.hostname === 'generativelanguage.googleapis.com' && autoEnabled) return r.method() === 'POST' && geminiCalls.push(r);
    if (!['localhost', ''].includes(u.hostname) && !u.protocol.startsWith('blob') && !u.protocol.startsWith('data')) external.push(u.hostname);
  });
  const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  await page.route('https://generativelanguage.googleapis.com/**', (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: CORS })
      : route.fulfill({
          status: 200,
          headers: { ...CORS, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidates: [{ content: { parts: [{ text: JSON.stringify({ observations: [
              { featureId: 'palm.lineClarity', value: 'ברורים' },
              { featureId: 'palm.headLineShape', value: 'מעוקל' },
              { featureId: 'palm.lifeLineArc', value: 'ארוכה מאוד' },
            ], imageUsable: true }) }] } }],
          }),
        }),
  );
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(BASE);
  check('html dir=rtl lang=he', (await page.getAttribute('html', 'dir')) === 'rtl' && (await page.getAttribute('html', 'lang')) === 'he');
  await page.screenshot({ path: `${OUT}/desktop-home.png` });

  await page.getByRole('button', { name: 'הדגמה עם נתונים סינתטיים' }).click();
  await page.waitForURL(/#\/s\/[a-z0-9]+$/);
  check('demo session created → hub', true, page.url());
  await page.getByText('נתוני הדגמה סינתטיים').waitFor();
  check('demo flagged as synthetic', true);
  await page.screenshot({ path: `${OUT}/desktop-hub.png`, fullPage: true });

  await page.getByRole('button', { name: 'יד ימין' }).first().click();
  await page.getByText('בדיקת איכות').waitFor();
  await page.locator('.analysis-list').first().waitFor();
  const qn = await page.locator('.analysis-list li').count();
  check('channel screen shows 4 quality checks', qn === 4, `found ${qn}`);
  await page.screenshot({ path: `${OUT}/desktop-channel-palm.png`, fullPage: true });

  await page.getByRole('button', { name: 'עץ', exact: true }).click();
  await page.getByText('גודל הציור ביחס לדף (מחושב)').waitFor();
  const treeSize = await page.locator('text=משטח הדף').first().textContent();
  check('tree drawing size computed', /% משטח הדף/.test(treeSize || ''), treeSize?.trim());

  await page.getByRole('button', { name: 'ניתוח', exact: true }).click();
  await page.getByRole('button', { name: 'לצפייה בדוח ←' }).waitFor({ timeout: 10000 });
  const qaText = await page.locator('.notice').first().textContent();
  check('analysis: zero QA failures', /0 כשלים/.test(qaText || ''), qaText?.trim());
  await page.screenshot({ path: `${OUT}/desktop-analyze.png`, fullPage: true });

  await page.getByRole('button', { name: 'לצפייה בדוח ←' }).click();
  await page.getByText('קוד Holland').waitFor();
  const code = (await page.locator('text=קוד Holland').locator('xpath=following-sibling::div[1]').textContent())?.trim();
  check('Holland code shown', /^[RIASEC]{3}$/.test(code || ''), code);
  check('traditions box labelled as not a finding', (await page.getByText('מה נטען במסורת — לא ממצא על האדם').count()) >= 4);
  check('evidence level badges present', (await page.locator('.badge.lvC, .badge.lvD').count()) > 3);
  check('no failed quality/QA badges in demo report', (await page.locator('.badge.fail').count()) === 0, String(await page.locator('.badge.fail').allTextContents()));
  // ניסוי בארנום: שתי קריאות, דירוג של שתיהן, ואז חשיפה. מחוץ לגיליון הדוח.
  const barnum = page.locator('.barnum');
  check('Barnum check shows two readings outside the report sheet', (await barnum.locator('.barnum-reading').count()) === 2 && (await page.locator('.report-sheet .barnum').count()) === 0);
  check('Barnum check hides the answer before rating', (await barnum.getByRole('status').count()) === 0);
  await barnum.getByRole('radiogroup').nth(0).getByRole('radio', { name: '4' }).click();
  await barnum.getByRole('radiogroup').nth(1).getByRole('radio', { name: '4' }).click();
  const reveal = (await barnum.getByRole('status').innerText()) || '';
  check('Barnum check reveals which reading was yours, with the Barnum explanation', /קריאה [אב] נבנתה מהתוצרים שלך/.test(reveal) && reveal.includes('אפקט בארנום'), reveal.slice(0, 60));
  // שאלה לחשיבה ליד כל פרשנות מסורתית; התשובה והדירוג נשמרים גם אחרי טעינה מחדש
  const tradBoxes = await page.getByText('מה נטען במסורת — לא ממצא על האדם').count();
  const reflectCount = await page.locator('.reflect textarea').count();
  check('reflection question next to every traditions box', reflectCount === tradBoxes && tradBoxes > 0, `${reflectCount}/${tradBoxes}`);
  await page.locator('.reflect textarea').first().fill('אולי התאורה בצילום');
  await page.locator('.reflect textarea').first().blur();
  await page.waitForTimeout(300);
  await page.reload();
  await page.locator('.reflect textarea').first().waitFor();
  check('reflection answer and Barnum ratings persist after reload',
    (await page.locator('.reflect textarea').first().inputValue()) === 'אולי התאורה בצילום' && (await page.locator('.barnum').getByRole('status').count()) === 1);
  // שלב השילוב: כל המקורות לפי נושאים
  check('integration stage shown in report', await page.getByText('סיכום ואינטגרציה: כל המקורות יחד').isVisible());
  check('assessment-format report: tools, process, findings, recommendations, not-assessed, signature', (await page.getByText('כלים שהועברו').isVisible()) && (await page.getByText('מהלך התהליך').isVisible()) && (await page.getByText('ממצאים: אישיות (Big Five, שאלון Mini-IPIP)').isVisible()) && (await page.getByText('תחומים שלא נבדקו', { exact: true }).isVisible()) && (await page.getByText('לא נבדק ולא נחתם על ידי פסיכולוג').isVisible()));
  check('report still states it is not a diagnosis', await page.getByText('זהו אינו אבחון.').isVisible());
  check('course report has no consumer-only plain-language reading', (await page.getByText('פרשנות משולבת: הכול יחד').count()) === 0);
  const synthSummary = (await page.locator('.card', { hasText: 'סיכום השילוב' }).textContent()) || '';
  check('integration summary compares traditions to questionnaire with chance baseline', /הושוו לשאלון/.test(synthSummary) && /בניחוש/.test(synthSummary), synthSummary.slice(0, 120));
  check('integration combines palm, handwriting and drawing claims', (await page.locator('.synth-entry').count()) >= 3);
  await page.locator('.section-title', { hasText: 'סיכום ואינטגרציה' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/desktop-synthesis.png`, fullPage: false });
  await page.screenshot({ path: `${OUT}/desktop-report.png`, fullPage: true });

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 60000 }),
    page.getByRole('button', { name: 'הורדת PDF' }).click(),
  ]);
  const pdfPath = `${OUT}/report.pdf`;
  await download.saveAs(pdfPath);
  const { readFileSync } = await import('node:fs');
  const pdfBuf = readFileSync(pdfPath);
  const pages = (pdfBuf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  check('PDF downloaded', pdfBuf.slice(0, 5).toString() === '%PDF-' && pdfBuf.length > 50000, `${(pdfBuf.length / 1024).toFixed(0)}KB, ${pages} pages`);

  // ---------- 2. תרחיש משתמש אמיתי ----------
  await page.goto(BASE + '#/');
  await page.getByRole('button', { name: 'התחלת תהליך חדש' }).click();
  const startBtn = page.getByRole('button', { name: 'אני מסכים/ה — התחלה' });
  check('consent required before start', await startBtn.isDisabled());
  for (const cb of await page.locator('input[type=checkbox]').all()) await cb.check();
  await page.getByPlaceholder('למשל: משתתף 07').fill('משתתף בדיקה');
  await startBtn.click();
  await page.waitForURL(/#\/s\/[a-z0-9]+$/);
  const sid = page.url().split('/s/')[1];

  // יצירת "צילום כתב יד": צילום מסך של טקסט עברי על רקע לבן
  const imgPage = await ctx.newPage();
  await imgPage.setViewportSize({ width: 900, height: 1100 });
  await imgPage.setContent(`<body style="margin:0;background:#fff;direction:rtl;font:40px serif;padding:120px 80px;color:#123">
    ${['שלום לכולם וברוכים הבאים', 'זוהי דוגמת כתב לבדיקה', 'השורה השלישית כאן', 'ועוד שורה רביעית', 'וזו החמישית'].map((t) => `<p style="margin:0 0 70px">${t}</p>`).join('')}</body>`);
  const pngBuf = await imgPage.screenshot();
  await imgPage.close();

  await page.goto(`${BASE}#/s/${sid}/c/handwriting`);
  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'hw.png', mimeType: 'image/png', buffer: pngBuf });
  await page.getByText('בדיקת איכות').waitFor();
  const lines = await page.locator('text=זוהו').textContent();
  check('handwriting upload → lines detected', /זוהו 5 שורות/.test(lines || ''), lines?.trim());
  await page.getByRole('radio', { name: 'גדול' }).click();
  check('manual observation selectable', (await page.getByRole('radio', { name: 'גדול' }).getAttribute('aria-checked')) === 'true');

  // החלפת תמונה מאפסת סימונים ידניים
  await page.locator('input[type=file]').first().setInputFiles({ name: 'hw2.png', mimeType: 'image/png', buffer: pngBuf });
  await page.getByText(/הסימונים הידניים.*אופסו/).waitFor();
  check('replacing image resets manual observations', (await page.getByRole('radio', { name: 'גדול' }).getAttribute('aria-checked')) === 'false');
  await page.getByRole('radio', { name: 'גדול' }).click();
  // ניווט מקלדת ברדיו: חץ שמאלה (ב־RTL = הבא)
  await page.getByRole('radio', { name: 'גדול' }).focus();
  await page.keyboard.press('ArrowRight');
  check('arrow keys move selection in radiogroup', (await page.getByRole('radio', { name: 'בינוני' }).first().getAttribute('aria-checked')) === 'true');
  await page.getByRole('radio', { name: 'גדול' }).click();

  // תחנת המנוע דרך גשר ידני: בקשה ← תשובה מודבקת ← שער רשימה סגורה ← השוואה לאדם ← אימוץ
  check('AI bridge: request hidden until separate consent', (await page.getByRole('button', { name: 'העתקת הבקשה' }).count()) === 0);
  await page.locator('input[type=checkbox]').check();
  const req = await page.getByLabel('הבקשה למודל: הנחיה סמויה ורשימת הערכים המותרים').inputValue();
  check('AI bridge: request = hidden prompt + closed list, no computed features', req.includes('תפקידך לתאר בלבד') && req.includes('hw.slant') && !req.includes('hw.lines'));
  await page.getByRole('radio', { name: 'ChatGPT' }).click();
  await page.getByLabel('התשובה של המודל').fill(
    'זה התיאור:\n```json\n{"observations":[{"featureId":"hw.size","value":"גדול"},{"featureId":"hw.slant","value":"זקופה"},{"featureId":"hw.spacing","value":"רחב מאוד"},{"featureId":"hw.lines","value":"4–8"}],"imageUsable":true}\n```\nהכתב מעיד על ביטחון עצמי.',
  );
  await page.getByRole('button', { name: 'בדיקה בשער הרשימה הסגורה' }).click();
  await page.locator('.badge', { hasText: 'התקבלו 2' }).waitFor();
  check('AI bridge: gate rejects out-of-list and computed values', await page.getByText('נדחו 2').isVisible());
  check('AI bridge: text outside JSON ignored', await page.getByText('השער התעלם ממנו').isVisible());
  check('AI bridge: agreement with human marking shown', await page.getByText('הסכמה עם הסימון שלכם: 1 מתוך 1').isVisible());
  await page.screenshot({ path: `${OUT}/desktop-ai-bridge.png`, fullPage: true });
  await page.getByRole('button', { name: 'אימוץ ערכי המודל לתצפיות' }).click();
  check('AI bridge: adopted values badged with model', await page.getByText('מודל AI · ChatGPT').first().isVisible());

  const stored = await page.evaluate(
    (id) =>
      new Promise((res) => {
        const r = indexedDB.open('insights-report-db');
        r.onsuccess = () => {
          const q = r.result.transaction('images').objectStore('images').index('sessionId').getAll(id);
          q.onsuccess = async () => {
            const rec = q.result[0];
            const head = new Uint8Array(await rec.blob.slice(0, 4096).arrayBuffer());
            const hasExif = Array.from(head).some((v, i) => v === 0x45 && head[i + 1] === 0x78 && head[i + 2] === 0x69 && head[i + 3] === 0x66);
            res({ count: q.result.length, mime: rec.blob.type, hasExif });
          };
        };
      }),
    sid,
  );
  check('stored image is re-encoded JPEG without EXIF, one per channel', stored.count === 1 && stored.mime === 'image/jpeg' && !stored.hasExif, JSON.stringify(stored));

  // קובץ לא חוקי
  await page.locator('input[type=file]').first().setInputFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1') });
  check('invalid file type rejected', await page.getByRole('alert').isVisible());

  // ---------- שליחה אוטומטית של כף יד ל־Gemini: קודם בדיקת איכות ----------
  const shot = async (html, w = 900, h = 1200) => {
    const p2 = await ctx.newPage();
    await p2.setViewportSize({ width: w, height: h });
    await p2.setContent(html);
    const b = await p2.screenshot();
    await p2.close();
    return b;
  };
  const palmPng = await shot(`<body style="margin:0;background:#3f454e"><svg width="900" height="1200" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="450" cy="760" rx="250" ry="300" fill="#e2b38f"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${250 + i * 110}" y="${190 + Math.abs(1.5 - i) * 50}" width="85" height="380" rx="40" fill="#e2b38f"/>`).join('')}
    <rect x="650" y="640" width="80" height="260" rx="40" fill="#e2b38f" transform="rotate(-35 690 770)"/>
    <path d="M250 640 Q450 600 650 660" stroke="#6b3f2a" stroke-width="7" fill="none"/>
    <path d="M240 730 Q430 720 600 790" stroke="#6b3f2a" stroke-width="7" fill="none"/>
    <path d="M330 640 Q270 820 380 1010" stroke="#6b3f2a" stroke-width="7" fill="none"/></svg></body>`);
  const darkPng = await shot('<body style="margin:0;background:#050505;color:#0b0b0b;font:20px serif;padding:40px">x</body>');

  await page.goto(`${BASE}#/s/${sid}/c/palmRight`);
  await page.getByRole('radio', { name: 'אוטומטי (Gemini API)' }).click();
  autoEnabled = true;
  // שקיפות: במצב אוטומטי אפשר לראות מה נשלח למודל — תקציר, והבקשה המלאה בלחיצה
  await page.getByText('מה בדיוק נשלח למודל?').click();
  await page.getByText('הבקשה המלאה', { exact: true }).click();
  const shownReq = await page.getByLabel('הבקשה המלאה שנשלחת למודל').inputValue();
  check('auto: the request sent to the model can be shown (hidden prompt + closed list, no questionnaire data)',
    shownReq.includes('תפקידך לתאר בלבד') && shownReq.includes('מאפיינים וערכים מותרים') && !/Mini-IPIP|RIASEC/.test(shownReq));
  await page.getByLabel('מפתח Gemini API').fill('test-key');
  await page.getByText('שליחה אוטומטית פעילה').click();
  await page.getByText('אני מסכים/ה שכל תמונה שאעלה').click();
  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'palm.png', mimeType: 'image/png', buffer: palmPng });
  await page.getByText('בדיקת איכות').first().waitFor();
  await page.getByText('צילום כף יד הוא מידע אישי. לפי תנאי Gemini API').waitFor();
  check('auto: palm is not sent without a paid-tier key', geminiCalls.length === 0);
  const palmQuality = (await page.locator('.badge', { hasText: /איכות (טובה|סבירה)|מומלץ לצלם מחדש/ }).first().textContent())?.trim();
  check('auto: palm quality checked before any sending', /איכות (טובה|סבירה)/.test(palmQuality || ''), palmQuality);
  await page.getByText('המפתח שלי בפרויקט עם חיוב פעיל').click();
  await page.locator('.badge', { hasText: 'התקבלו 2' }).waitFor({ timeout: 10000 });
  check('auto: palm sent once after quality check, gate accepted 2 and rejected 1', geminiCalls.length === 1 && (await page.locator('.badge', { hasText: 'נדחו 1' }).isVisible()));
  const call = geminiCalls[0];
  const body = JSON.parse(call.postData() || '{}');
  check(
    'auto: request has key header, hidden prompt, closed list and the clean JPEG',
    call.headers()['x-goog-api-key'] === 'test-key' &&
      body.systemInstruction?.parts?.[0]?.text?.includes('תפקידך לתאר בלבד') &&
      body.contents?.[0]?.parts?.[0]?.text?.includes('palm.lineClarity') &&
      body.contents?.[0]?.parts?.[1]?.inlineData?.mimeType === 'image/jpeg',
  );
  await page.screenshot({ path: `${OUT}/desktop-auto-palm.png`, fullPage: true });
  await page.reload();
  await page.locator('.badge', { hasText: 'התקבלו 2' }).waitFor();
  check('auto: result persists after reload and is not sent again', geminiCalls.length === 1);

  // תמונה כהה מדי: בדיקת האיכות נכשלת, ולכן היא לא נשלחת
  await page.locator('input[type=file]').first().setInputFiles({ name: 'dark.png', mimeType: 'image/png', buffer: darkPng });
  await page.getByText('איכות התמונה נמוכה, ולכן היא לא נשלחה למודל').waitFor();
  check('auto: low-quality image is blocked before sending', geminiCalls.length === 1);

  // שאלון: עונים על חצי, טוענים מחדש, ההתקדמות נשמרה
  await page.goto(`${BASE}#/s/${sid}/q/ipip`);
  for (const g of (await page.locator('.likert').all()).slice(0, 10)) await g.locator('button').nth(3).click();
  await page.waitForTimeout(300);
  await page.reload();
  await page.getByText(/מתוך 20 נענו/).waitFor();
  const prog = await page.getByText(/מתוך 20 נענו/).textContent();
  check('questionnaire progress persisted across reload', /^10 מתוך 20/.test(prog.trim()), prog.trim());
  await page.screenshot({ path: `${OUT}/desktop-quest.png`, fullPage: true });
  for (const g of await page.locator('.likert').all()) await g.locator('button').nth(1).click();
  check('ipip page 2 completed', await page.getByText('20 מתוך 20 נענו').isVisible());

  await page.goto(`${BASE}#/s/${sid}/q/riasec`);
  for (let p = 0; p < 3; p++) {
    for (const [k, g] of (await page.locator('.likert').all()).entries()) await g.locator('button').nth((k + p) % 5).click();
    const nextBtn = page.getByRole('button', { name: 'הבא ←' });
    if (await nextBtn.count()) await nextBtn.click();
  }
  check('riasec completed', await page.getByText('30 מתוך 30 נענו').isVisible());
  // שאלון התקשורת: 16 פריטים בשני עמודים. עונים "מתאר אותי מאוד" על פריטי ההובלה וההבעה → מקדם
  await page.getByRole('button', { name: 'לשאלון התקשורת ←' }).click();
  await page.getByRole('heading', { name: /סגנון תקשורת/ }).waitFor();
  check('communication questionnaire shows its evidence note', await page.getByText(/Merrill & Reid, 1981/).isVisible());
  for (let pg = 0; pg < 2; pg++) {
    for (const g of await page.locator('.likert').all()) await g.locator('button').nth(4).click();
    const nextBtn = page.getByRole('button', { name: 'הבא ←' });
    if (await nextBtn.count()) await nextBtn.click();
  }
  check('communication questionnaire completed', await page.getByText('16 מתוך 16 נענו').isVisible());
  // פרטים אישיים (רשות): נשמרים במכשיר ומופיעים בדוח, אבל לא בבקשה למודל
  await page.goto(`${BASE}#/s/${sid}`);
  await page.getByRole('heading', { name: 'פרטים אישיים (רשות)' }).waitFor();
  await page.getByLabel('שם מלא').fill('נועה בדיקה');
  await page.locator('input[type=date]').fill('1990-05-20');
  await page.getByLabel('עיסוק או תחום לימודים').fill('מורה למדעים');
  await page.getByRole('radio', { name: 'נקבה' }).click();
  await page.waitForTimeout(300);
  await page.reload();
  await page.getByRole('heading', { name: 'פרטים אישיים (רשות)' }).waitFor();
  check('personal details persist after reload', (await page.getByLabel('שם מלא').inputValue()) === 'נועה בדיקה' &&
    (await page.getByRole('radio', { name: 'נקבה' }).getAttribute('aria-checked')) === 'true');
  await page.goto(`${BASE}#/s/${sid}/analyze`);
  await page.getByRole('button', { name: 'לצפייה בדוח ←' }).waitFor({ timeout: 10000 });
  const qa2 = await page.locator('.notice').first().textContent();
  check('real flow with adopted AI values: zero QA failures', /0 כשלים/.test(qa2 || ''), qa2?.trim());
  await page.getByRole('button', { name: 'לצפייה בדוח ←' }).click();
  await page.getByText('משתתף בדיקה').first().waitFor();
  check('report marks AI values and the engine run', (await page.getByText('מודל AI (ChatGPT) · עבר בשער').count()) >= 1 && (await page.getByText(/תחנת המנוע: ChatGPT תיאר/).count()) === 1);
  check('real report has traditions for handwriting (channel + integration)', (await page.getByText('בגרפולוגיה נטען שכתב גדול').count()) === 2);
  check('report shows communication style from the questionnaire', await page.getByText('ממצאים: סגנון תקשורת (תומך, מקדם, מנתח, משימתי)').isVisible() &&
    (await page.getByRole('img', { name: /תרשים סגנון תקשורת/ }).count()) === 1);
  check('report header shows the personal details and age', await page.getByRole('cell', { name: 'נועה בדיקה' }).isVisible() &&
    await page.getByText(/20\.5\.1990 \(גיל \d+\)/).isVisible() && await page.getByRole('cell', { name: 'מורה למדעים' }).isVisible());
  check('report wording follows the chosen gender (הנבדקת)', await page.getByText('אף בודק לא פגש את הנבדקת', { exact: false }).first().isVisible());
  check('report has no numerology section (learning mode only)', (await page.getByText('נומרולוגיה: מה נטען במסורת').count()) === 0);
  check('communication style marked as not for hiring', await page.getByText(/אינו מתאים לגיוס, להשמה או להערכת עובדים/).isVisible());
  check('real report not flagged as demo', (await page.getByText('נתונים סינתטיים').count()) === 0);

  // מחיקה
  await page.getByRole('button', { name: 'מחיקת התהליך' }).click();
  await page.getByRole('button', { name: 'מחיקה לצמיתות' }).click();
  await page.waitForURL(BASE + '#/');
  await page.getByText('תהליכים שמורים').waitFor();
  check('deleted session removed from list', (await page.getByText('משתתף בדיקה').count()) === 0);
  const leftovers = await page.evaluate(
    (id) =>
      new Promise((res) => {
        const r = indexedDB.open('insights-report-db');
        r.onsuccess = () => {
          const q = r.result.transaction('images').objectStore('images').index('sessionId').count(id);
          q.onsuccess = () => res(q.result);
        };
      }),
    sid,
  );
  check('images of deleted session removed from IndexedDB', leftovers === 0, `remaining=${leftovers}`);
  check('no JS errors (desktop)', errors.length === 0, errors.join(' | '));
  check('no requests to external hosts', external.length === 0, [...new Set(external)].join(', '));
  await ctx.close();

  // ---------- 2ב. שדרוג 25.11: מצב למידה, "לא ניתן לקבוע", שאלות רקע, לחץ כתיבה שהוסר ----------
  {
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'he-IL' });
    const p2 = await c2.newPage();
    const err2 = [];
    p2.on('pageerror', (e) => err2.push(e.message));
    await p2.goto(BASE);
    await p2.getByRole('button', { name: 'מצב למידה: מה קורה בפנים' }).click();
    await p2.waitForURL(/#\/learn$/);
    const lamma = p2.getByRole('link', { name: /פתיחת הלומדה ב־LAMMA/ });
    check('learn: LAMMA link opens the course in a new tab',
      (await lamma.getAttribute('href')) === 'https://lamma.com/studio/course/c91dbff4-a672-4454-98d6-14e6ca3b5262' &&
      (await lamma.getAttribute('target')) === '_blank' && (await lamma.getAttribute('rel')).includes('noopener'));
    check('learn: draft / access notice next to the link', await p2.getByText(/היא טיוטה|טיוטה\. היא נפתחת רק/).first().isVisible());
    check('learn: title avoids "diagnosis" as a heading', (await p2.title()).includes('הדגמה, לא אבחון'));
    await p2.getByRole('button', { name: 'לפתוח הכול' }).click();
    check('learn: every station shows who performs it', (await p2.getByText(/^מבצע: /).count()) >= 9);
    check('learn: AI, code and human actors all present', (await p2.getByText('מבצע: AI').count()) === 1 && (await p2.getByText('מבצע: אדם').count()) === 2);
    check('learn: report observations come from the selection station (human marking), not from rejected model values',
      await p2.getByText('hw.spacing = מרווח · מקור: סימון אנושי').isVisible());
    check('learn: only the model answer is marked hand-written', (await p2.getByText('נכתב ביד לדוגמה — לא הופעל מודל').count()) === 1);
    check('learn: gate output (computed) rejects pressure', await p2.getByText(/נדחה: hw\.pressure = חזק/).isVisible());
    const ex1 = p2.locator('.card', { hasText: 'תרגיל 1:' });
    await ex1.getByRole('radio', { name: 'תשובה ב' }).click();
    await ex1.getByRole('button', { name: 'בדיקה' }).click();
    check('learn: wrong JSON answer gets explained feedback from the gate', (await ex1.getByRole('status').textContent()).includes('השער החזיר שגיאה'));
    await ex1.getByRole('radio', { name: 'תשובה א' }).click();
    await ex1.getByRole('button', { name: 'בדיקה' }).click();
    check('learn: correct JSON answer confirmed', (await ex1.getByRole('status').textContent()).startsWith('✓'));
    const ex2 = p2.locator('.card', { hasText: 'תרגיל 2:' });
    await ex2.getByRole('radio', { name: 'תחנת קוד, מתשובות השאלון' }).click();
    await ex2.getByRole('button', { name: 'בדיקה' }).click();
    check('learn: "who computes the score" feedback', (await ex2.getByRole('status').textContent()).includes('בתחנת קוד'));
    check('learn: numerology demo on made-up details (life path 1+9+8+5+0+3+1+5 = 32 → 5)',
      await p2.getByText('נומרולוגיה: דוגמה סינתטית').isVisible() && await p2.getByText('1+9+8+5+0+3+1+5 = 32 → 5').isVisible());
    const exN = p2.locator('.card', { hasText: 'נומרולוגיה ואפקט בארנום' });
    await exN.getByRole('radio', { name: /לכל מי שנולד באותו יום/ }).click();
    await exN.getByRole('button', { name: 'בדיקה' }).click();
    check('learn: numerology exercise explains the Barnum effect', (await exN.getByRole('status').textContent()).includes('בארנום'));
    await p2.screenshot({ path: `${OUT}/desktop-learn.png`, fullPage: true });
    await p2.getByRole('button', { name: '→ על המערכת' }).click();
    await p2.getByRole('button', { name: 'למצב למידה ←' }).click();
    check('about ↔ learn linked both ways', p2.url().endsWith('#/learn'));

    await p2.goto(BASE + '#/');
    await p2.getByRole('button', { name: 'הדגמה עם נתונים סינתטיים' }).click();
    await p2.waitForURL(/#\/s\/[a-z0-9]+$/);
    const did = p2.url().split('/s/')[1];
    await p2.goto(`${BASE}#/s/${did}/c/handwriting`);
    await p2.getByText('שאלות רקע (רשות)').waitFor();
    // פתיחה חוזרת מהקישור הראשי (בלי כתובת מסך) → חוזרים אוטומטית למסך שבו עצרנו
    await p2.waitForTimeout(200);
    await p2.goto(BASE);
    await p2.waitForURL(new RegExp(`#/s/${did}/c/handwriting$`), { timeout: 5000 });
    check('reopening the main link returns to where you stopped', true);
    await p2.getByText('שאלות רקע (רשות)').waitFor();
    await p2.goto(BASE + '#/');
    await p2.getByRole('button', { name: 'התחלת תהליך חדש' }).waitFor();
    check('the home screen is still reachable on purpose (#/ does not redirect)', p2.url().endsWith('#/'));
    await p2.goto(`${BASE}#/s/${did}/c/handwriting`);
    await p2.getByText('שאלות רקע (רשות)').waitFor();
    check('handwriting: no pressure feature in the form', (await p2.getByText('לחץ העט').count()) === 0);
    const size = p2.getByRole('radiogroup', { name: 'גודל האותיות' });
    await size.getByRole('radio', { name: 'לא ניתן לקבוע' }).click();
    await p2.getByRole('radiogroup', { name: 'מה חסם?' }).getByRole('radio', { name: 'טשטוש' }).click();
    await p2.getByRole('radio', { name: 'כתיבה חופשית' }).click();
    await p2.waitForTimeout(300);
    await p2.reload();
    await p2.getByText('שאלות רקע (רשות)').waitFor();
    check('per-feature "cannot determine" + reason persists after reload',
      (await p2.getByRole('radiogroup', { name: 'מה חסם?' }).getByRole('radio', { name: 'טשטוש' }).getAttribute('aria-checked')) === 'true');
    check('background answer persists after reload', (await p2.getByRole('radio', { name: 'כתיבה חופשית' }).getAttribute('aria-checked')) === 'true');

    // תהליך ישן: מוסיפים ישירות לאחסון תצפית לחץ, כמו שהייתה נשמרת לפני השדרוג
    await p2.evaluate(
      (id) =>
        new Promise((res) => {
          const r = indexedDB.open('insights-report-db');
          r.onsuccess = () => {
            const st = r.result.transaction('sessions', 'readwrite').objectStore('sessions');
            const g = st.get(id);
            g.onsuccess = () => {
              const s = g.result;
              s.observations.handwriting.push({ featureId: 'hw.pressure', value: 'חזק', source: 'manual' });
              st.put(s).onsuccess = () => res(true);
            };
          };
        }),
      did,
    );
    await p2.reload();
    await p2.getByText('שאלות רקע (רשות)').waitFor();
    check('legacy pressure: kept in storage, notice shown, not in the form', await p2.getByText('תצפית ישנה על מאפיין שהוסר').isVisible());
    await p2.goto(`${BASE}#/s/${did}/c/drawingTree`);
    await p2.getByRole('button', { name: 'דוגמה סינתטית: עץ' }).click();
    check('tree channel shows its own synthetic sample', await p2.getByRole('img', { name: /דוגמה סינתטית שנוצרה בקוד לערוץ ציור עץ/ }).isVisible());
    await p2.goto(`${BASE}#/s/${did}/analyze`);
    await p2.getByRole('button', { name: /לצפייה בדוח/ }).click();
    await p2.getByText('קוד Holland').first().waitFor();
    check('report: legacy pressure never returns as a claim', (await p2.getByText(/לחץ חזק מבטא/).count()) === 0);
    check('report: retired observation explained in limitations', await p2.getByText(/תצפיות ישנות של מאפיין שהוסר/).isVisible());
    check('report: three layers labelled', (await p2.getByText('נתוני שאלון', { exact: true }).count()) >= 2 &&
      (await p2.getByText('תצפית חזותית', { exact: true }).count()) >= 1 && (await p2.getByText('פרשנות מסורתית, לא מדעית', { exact: true }).count()) >= 1);
    check('report: blocking reason shown per feature', await p2.getByText('· חסם: טשטוש').first().isVisible());
    check('report: background shown as context only', await p2.getByText('הקשר שדווח:').first().isVisible());
    check('report: no failed QA after upgrade', (await p2.locator('.badge.fail').count()) === 0, String(await p2.locator('.badge.fail').allTextContents()));
    check('upgrade flow: no JS errors', err2.length === 0, err2.join(' | '));
    await c2.close();
  }

  // ---------- 3. נייד ----------
  for (const dev of ['iPhone 13', 'Pixel 7']) {
    const m = await browser.newContext({ ...devices[dev], locale: 'he-IL' });
    const mp = await m.newPage();
    const merr = [];
    mp.on('pageerror', (e) => merr.push(e.message));
    await mp.goto(BASE);
    const slug = dev.replace(/\s/g, '').toLowerCase();
    await mp.screenshot({ path: `${OUT}/${slug}-home.png`, fullPage: true });
    await mp.getByRole('button', { name: 'הדגמה עם נתונים סינתטיים' }).click();
    await mp.waitForURL(/#\/s\//);
    const id = mp.url().split('/s/')[1];
    // מול clientWidth ולא innerWidth: בנייד הדפדפן מרחיב את innerWidth כשתוכן חורג, ואז החריגה לא נתפסת
    const noHScroll = async () => mp.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    const views = [['hub', ''], ['quest', '/q/ipip'], ['channel', '/c/handwriting'], ['analyze', '/analyze'], ['report', '/report']];
    for (const [name, path] of views) {
      await mp.goto(`${BASE}#/s/${id}${path}`);
      await mp.waitForTimeout(name === 'analyze' ? 2000 : 400);
      check(`${dev}: no horizontal scroll on ${name}`, await noHScroll());
      await mp.screenshot({ path: `${OUT}/${slug}-${name}.png`, fullPage: name !== 'report' });
    }
    await mp.goto(`${BASE}#/learn`);
    await mp.getByRole('button', { name: 'לפתוח הכול' }).click();
    await mp.waitForTimeout(300);
    check(`${dev}: no horizontal scroll on learn`, await noHScroll());
    await mp.screenshot({ path: `${OUT}/${slug}-learn.png`, fullPage: true });
    const btn = await mp.locator('.likert button').first().boundingBox().catch(() => null);
    await mp.goto(`${BASE}#/s/${id}/q/ipip`);
    const b2 = await mp.locator('.likert button').first().boundingBox();
    check(`${dev}: likert tap target ≥ 44px tall`, b2 && b2.height >= 44, b2 ? `${b2.height}px` : String(btn));
    check(`${dev}: no JS errors`, merr.length === 0, merr.join(' | '));
    await m.close();
  }
} catch (e) {
  check('e2e run completed without exception', false, String(e?.stack || e));
} finally {
  await browser.close();
  stopServer();
}
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
