// ☁ A pass is never lost when the tab dies right after it. The cloud snapshot (progress:<id>) used to be saved 4 s after the
// last change, so a tab killed within those seconds (no beforeunload) left a snapshot from before the pass; on the next
// sign-in cloudRestore loaded it and syncToLedger wrote it over the newer trainee:<id> record, and the pass vanished.
// Checked, as a trainee:
//   1. right after a Knowledge Check result (well inside the old 4 s wait) the cloud snapshot already has it;
//   2. signing in again on another device with a snapshot OLDER than the ledger (the pass only in the ledger) keeps the
//      pass: the day stays done, its best score and its longer history are kept, on the page and in the ledger;
//   3. the same for a Practice Lab: a snapshot with fewer checked parts / a lower best never takes them away.
// Usage: node .github/scripts/progress-restore.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
const api = (p, body) => fetch(new URL(p, BASE), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const get = (key) => api('/api/storage/get', { key }).then(j => JSON.parse(j.value || 'null'));
const set = (key, value) => api('/api/storage/set', { key, value: JSON.stringify(value) });
const LAST = 'Crash' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]);
async function open(browser) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Pat', LAST, 'B120326');
    return page;
}
(async () => {
    let browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    let page = await open(browser);
    const id = await page.evaluate(() => state.traineeId);
    // Day 1's lab done (every graded part checked), then the Knowledge Check failed once and passed on the retake
    await page.evaluate(async () => {
        const parts = {}; pdPracticeLab.LABS.pdSetup1.forEach(([, ks]) => ks.forEach((k) => { parts['pdSetup1:' + k] = 80; }));
        state.practiceProgress.pdSetup1 = { runs: 1, bestScore: 80, history: [{ score: 80, date: new Date().toISOString() }], parts };
        await storeSet('practice-progress', state.practiceProgress);
        const d = DAYS.find((x) => x.id === 1);
        const take = async (right) => { goto('day', 1); state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; state.quizAnswers = {}; render();
            d.quiz.forEach((q, i) => { state.quizAnswers[i] = right ? q.a : (q.a + 1) % 4; }); await submitQuiz(1); };
        await take(false);
        await cloudSaveNow();   // (the fail is fully saved, as if the trainee had waited)
        await take(true);
    });
    await page.waitForTimeout(1200);   // well inside the old 4 s wait
    const led = await get('trainee:' + id), snap = await get('progress:' + id);
    const ld = ((led || {}).dayProgress || {})[1] || {}, sd = (((snap || {}).data || {})['day-progress'] || {})[1] || {};
    if (!ld.done) fail('setup: the ledger does not have the Day 1 pass');
    if (!sd.done) fail(`1. 1.2 s after passing the Knowledge Check the cloud snapshot still has Day 1 not done (history ${(sd.history || []).length}): the pass waits for the 4 s save`);
    await browser.close();   // the tab dies: no beforeunload

    // 2-3. a snapshot older than the ledger: Day 1 only failed, the lab with one part checked
    const stale = snap || { traineeId: id, data: {} };
    stale.savedAt = new Date(Date.now() - 60000).toISOString(); stale.data = stale.data || {};
    stale.data['day-progress'] = { 1: { done: false, score: 0, date: stale.savedAt, history: [{ score: 0, passed: false, date: stale.savedAt }] } };
    const k0 = Object.keys(led.practiceProgress.pdSetup1.parts)[0];
    stale.data['practice-progress'] = { pdSetup1: { runs: 1, bestScore: 20, history: [{ score: 20, date: stale.savedAt }], parts: { [k0]: 80 } } };
    await set('progress:' + id, stale);

    browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    page = await open(browser);   // a fresh device
    await page.waitForTimeout(1500);
    const now = await page.evaluate(() => ({ d1: state.progress[1] || null, pp: (state.practiceProgress || {}).pdSetup1 || null }));
    const led2 = await get('trainee:' + id);
    const d1 = now.d1 || {}, l1 = ((led2 || {}).dayProgress || {})[1] || {};
    if (!d1.done) fail(`2. signing in again with an older snapshot lost the Day 1 pass on the page (done=${d1.done}, history ${(d1.history || []).length})`);
    if ((d1.history || []).length < 2) fail(`2. the Day 1 history shrank to ${(d1.history || []).length} attempt(s)`);
    if (!(d1.score >= 100)) fail(`2. the Day 1 best score dropped to ${d1.score}`);
    if (!l1.done) fail(`2. signing in again wrote the older snapshot over the ledger: Day 1 is no longer done there (history ${(l1.history || []).length})`);
    const pp = now.pp || {};
    if (Object.keys(pp.parts || {}).length !== Object.keys(led.practiceProgress.pdSetup1.parts).length) fail(`3. the Practice Lab lost checked parts: ${Object.keys(pp.parts || {}).length} of ${Object.keys(led.practiceProgress.pdSetup1.parts).length}`);
    if (!(pp.bestScore >= 80)) fail(`3. the Practice Lab best dropped to ${pp.bestScore}`);
    await browser.close();
    if (failures.length) { console.error('Progress restore check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('☁ Progress restore: a Knowledge Check result reaches the cloud snapshot at once, and an older snapshot never takes a pass, a best score, history or checked lab parts away on the next sign-in.');
})().catch((e) => { console.error(e); process.exit(1); });
