// 🧭 Standard routing (js/pd-routing.js): a day runs lesson → Skill Builder → Knowledge Check, and the Knowledge Check
// waits for the day's Skill Builder. Checked, as a trainee:
//   1. before the Skill Builder is handed in, Day 1's Knowledge Check shows "Finish Day 1's Skill Builder first" with
//      ▶ Open Skill Builder (no question), and that button opens the Skill Builder;
//   2. once it is handed in (graded once), the check shows its first question;
//   3. a day whose Knowledge Check was already taken is never held, nor is a trainer (👁 Trainee view is held).
// Usage: node .github/scripts/routing.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Rita', 'Route', 'B120326');
    const kc = (day) => page.evaluate((day) => { goto('day', day); state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; render();
        const w = document.getElementById('quizWrap'); return { gate: !!(w && w.querySelector('.pdr-gate')), q: !!(w && w.querySelector('.quiz-q')), text: w ? w.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) : '' }; }, day);

    let r = await kc(1);
    if (!r.gate || r.q) fail(`1. Day 1's Knowledge Check before the Skill Builder: expected the checkpoint, got "${r.text}"`);
    else if (!/Finish Day 1's Skill Builder first/.test(r.text)) fail(`1. the checkpoint's heading is wrong: "${r.text}"`);
    await page.click('.pdr-gate .btn'); await page.waitForTimeout(400);
    const view = await page.evaluate(() => state.view + ':' + (state.toolId || state.activeTool || ''));
    if (!/^tool/.test(view)) fail(`1. ▶ Open Skill Builder did not open the Skill Builder (view ${view})`);

    await page.evaluate(() => { state.practiceProgress = state.practiceProgress || {}; state.practiceProgress.pdSetup1 = { runs: 1, bestScore: 60, history: [{ score: 60 }], parts: { 'pdSetup1:a': 60 } }; });
    r = await kc(1);
    if (r.gate || !r.q) fail(`2. Day 1's Knowledge Check after the Skill Builder: expected the first question, got "${r.text}"`);

    await page.evaluate(() => { delete state.practiceProgress.pdSetup2; delete state.practiceProgress.pdCoverage2; state.progress[2] = { score: 60, done: false }; });
    r = await kc(2);
    if (r.gate) fail('3. a day whose Knowledge Check was already taken was held');
    await page.evaluate(() => { delete state.progress[2]; state.isAdmin = true; state.adminPreview = false; });
    r = await kc(2);
    if (r.gate) fail('3. a trainer was held');
    await page.evaluate(() => { state.adminPreview = true; });
    r = await kc(2);
    if (!r.gate) fail('3. 👁 Trainee view was not held');

    await browser.close();
    if (failures.length) { console.error('Routing check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('🧭 Routing: the Knowledge Check waits for the day\'s Skill Builder (checkpoint, ▶ Open Skill Builder, opens once handed in), never for a check already taken or a trainer; Trainee view is held.');
})().catch(e => { console.error(e); process.exit(1); });
