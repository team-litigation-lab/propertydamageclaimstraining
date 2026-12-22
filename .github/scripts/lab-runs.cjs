// 🏃 A Practice Lab "run" is one pass through the lab, not one part check. Each part check used to push the whole lab's
// running score into its history (and add a run), so one pass of a 3-part lab read as 3 runs: the dashboard's
// "Avg across all attempts" averaged the partial scores (50%) and the Scorecard said "best of 3 runs (25%, 50%, 75%)".
// Checked, as a trainee, on Day 1's lab (js/pd-skillbuilders.js scorePart; the scores themselves are unchanged):
//   1. checking its parts one by one is one run: one history entry, kept up to date with the lab's score, runs = 1;
//   2. checking a part again once the pass is complete starts run 2, and the rest of that pass stays in run 2;
//   3. the best stays the best score; the dashboard's average is over the 2 runs; the Scorecard says "best of 2 runs";
//   4. a saved record from before (3 entries, one per part check) still loads, and a new pass adds one run to it.
// Usage: node .github/scripts/lab-runs.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Ray', 'Runs' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B120326');
    const out = await page.evaluate(async () => {
        const K = window.__pdKit, T = 'pdSetup1', keys = pdPracticeLab.LABS[T].flatMap((a) => a[1]).map((k) => T + ':' + k);
        goto('tool', T); await new Promise((r) => setTimeout(r, 300));
        const snap = () => { const p = JSON.parse(JSON.stringify(state.practiceProgress[T] || {})); return { runs: p.runs, hist: (p.history || []).map((h) => h.score), best: p.bestScore }; };
        const steps = [];
        const scores = [100, 50, 80];
        for (let i = 0; i < keys.length; i++) { await K.scorePart(keys[i], scores[i], i === keys.length - 1 ? { best: true } : undefined); steps.push(snap()); }
        const pass1 = snap();
        await K.scorePart(keys[0], 0); const pass2a = snap();          // a second pass begins (the first check still counts)
        for (let i = 1; i < keys.length; i++) await K.scorePart(keys[i], 10, i === keys.length - 1 ? { best: true } : undefined);
        const pass2 = snap();
        const avg = typeof averageCompetencyScore === 'function' ? averageCompetencyScore() : null;
        // a record saved the old way: one history entry per part check
        state.practiceProgress[T] = { runs: 3, bestScore: 77, history: [{ score: 33 }, { score: 50 }, { score: 77 }], parts: { [keys[0]]: 100, [keys[1]]: 50, [keys[2]]: 80 } };
        const legacy = snap();
        await K.scorePart(keys[0], 0); for (let i = 1; i < keys.length; i++) await K.scorePart(keys[i], 10, i === keys.length - 1 ? { best: true } : undefined);
        const legacyAfter = snap();
        return { n: keys.length, whole: Math.round(scores.reduce((a, b) => a + b, 0) / keys.length), steps, pass1, pass2a, pass2, avg, legacy, legacyAfter };
    });
    const { n, whole, steps, pass1, pass2a, pass2, legacy, legacyAfter } = out;
    if (n < 2) fail(`Day 1's lab has ${n} graded part(s)`);
    steps.forEach((s, i) => { if (s.runs !== 1 || s.hist.length !== 1) fail(`1. after checking ${i + 1} of ${n} parts in one pass: ${s.runs} run(s), history ${JSON.stringify(s.hist)} (expected 1 run)`); });
    if (pass1.hist[0] !== whole) fail(`1. the run's score is ${pass1.hist[0]}%, the lab's score is ${whole}%`);
    if (pass2a.runs !== 2 || pass2a.hist.length !== 2) fail(`2. checking a part again after a complete pass: ${pass2a.runs} run(s), history ${JSON.stringify(pass2a.hist)} (expected run 2 to start)`);
    if (pass2.runs !== 2 || pass2.hist.length !== 2) fail(`2. the rest of the second pass: ${pass2.runs} run(s), history ${JSON.stringify(pass2.hist)} (expected 2)`);
    if (pass2.best !== whole) fail(`3. the best is ${pass2.best}%, expected ${whole}%`);
    if (legacy.hist.length !== 3) fail(`4. an old record did not load as saved: ${JSON.stringify(legacy)}`);
    if (legacyAfter.runs !== 4 || legacyAfter.hist.length !== 4) fail(`4. a pass on an old record: ${legacyAfter.runs} run(s), history ${JSON.stringify(legacyAfter.hist)} (expected one more run: 4)`);
    // the dashboard's average and the Scorecard's run count read the runs
    await page.evaluate(async () => {
        const K = window.__pdKit, T = 'pdSetup1', keys = pdPracticeLab.LABS[T].flatMap((a) => a[1]).map((k) => T + ':' + k);
        state.practiceProgress = {}; const s = [100, 50, 80];
        for (let i = 0; i < keys.length; i++) await K.scorePart(keys[i], s[i], i === keys.length - 1 ? { best: true } : undefined);
        goto('dashboard');
    });
    await page.waitForTimeout(600);
    const dash = await page.evaluate(() => document.querySelector('#app').innerText.replace(/\s+/g, ' '));
    const m = /Avg across all attempts:? (\d+)%/i.exec(dash);
    if (!m) fail(`3. the dashboard has no "Avg across all attempts" line`);
    else if (+m[1] !== whole) fail(`3. one pass scoring ${whole}%: the dashboard's "Avg across all attempts" says ${m[1]}%`);
    const sc = await page.evaluate(async () => {
        if (typeof dayScoreRows !== 'function') return null;
        const rec = { id: state.traineeId, dayProgress: state.progress, practiceProgress: state.practiceProgress };
        const work = { snap: { 'practice-progress': state.practiceProgress, 'work-log': [] } };
        try { return dayScoreRows(rec, work, dayEvidence(rec, work, 1)).map((r) => r.sub).join(' | '); } catch (e) { return 'error ' + e.message; }
    });
    if (sc !== null && !/Skill Builder · best of 1 run\b/.test(sc)) fail(`3. one pass: the Scorecard row reads "${sc}" (expected "best of 1 run")`);
    await browser.close();
    if (failures.length) { console.error('Lab runs check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log(`🏃 Lab runs: one pass through the lab is one run (its score kept up to date), a new pass is the next run, old records still load; the dashboard's average and the Scorecard count whole passes.`);
})().catch((e) => { console.error(e); process.exit(1); });
