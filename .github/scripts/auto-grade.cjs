// ⚡ Auto-grade (js/pd-auto-grade.js): every score fills in by itself. With the AI made to fail, then to answer:
//   1. a Practice Lab written part handed in while the grader doesn't answer reads "⏳ Handed in — it will be graded
//      automatically", uses no attempt, and counts toward the day's Practice Lab (the Knowledge Check isn't held by it);
//   2. a round before its backoff (1 minute after the failure) sends nothing; a round once the grader answers grades it by
//      itself: the score in practiceProgress, the work log entry, the review under the part marked 🤖 Autograded;
//   3. a repeat hand-in the grader doesn't answer gives its attempt back;
//   4. a 🎲 Random Task handed in on time whose grade doesn't come back is not marked Missed when its window ends, and is
//      graded by itself (Resolved, with its score);
//   5. a trainer's page never sends anything.
// Usage: node .github/scripts/auto-grade.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
const NOTE = `09/21/2026 Claim setup note, Angela Carter PD file. Opened the third-party PD claim with Crestline Mutual (claim CMI-26-0918-4471, adjuster Derek Lawson) and the first-party collision claim with Harbor Point. VIN corrected to TRNG4RAV4XLE22014 from the registration; asked A-1 Towing to correct its invoice. Liability under investigation; declined the recorded statement until the attorney approves. Rental requested from Crestline; storage accruing at A-1 at $45/day, move the car to Riverside Collision Center this week. Next: follow up with Lawson on 09/23 for the liability decision and rental authorization; calendar the storage check.`;
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    let mode = 'down', calls = 0;
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.route('**/api/claude', r => {
        calls++;
        if (mode === 'down') return r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { message: 'the grader is down (test)' } }) });
        const text = JSON.stringify({ accuracyScore: 30, presenceScore: 25, riskScore: 17, efficiencyScore: 12, strengths: ['Corrected the VIN from the registration.'], blindspots: ['Name the storage rate cut-off date.'], growthSuggestions: ['Calendar the follow-up in CaseWorX.'] });
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text }], stop_reason: 'end_turn' }) });
    });
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Gina', 'Grade', 'B120326');
    const handIn = async () => {
        await page.evaluate(async (note) => {
            goto('tool', 'pdSetup1'); await new Promise(r => setTimeout(r, 150)); wizardGoTo(2); await new Promise(r => setTimeout(r, 150));
            const ta = document.getElementById('ta_pdSetup1_note'); ta.value = note;
            await pdGrade('pdSetup1:note', null);
        }, NOTE);
    };

    // 1. handed in while the grader is down
    await handIn();
    let r = await page.evaluate(() => ({
        out: (document.getElementById('ai_pdSetup1_note') || {}).textContent || '',
        handed: pdAutoGrade.handed('pdSetup1:note'),
        used: !!(state.completedLabActions || {})['pdSetup1:note'], attempts: state.labAttemptsGlobal || 0,
        lab: pdPracticeLab.acts('pdSetup1')[2],
        score: ((state.practiceProgress.pdSetup1 || {}).parts || {})['pdSetup1:note']
    }));
    if (!/Handed in — it will be graded automatically/.test(r.out)) fail(`1. the part did not say it was handed in: "${r.out.slice(0, 120)}"`);
    if (!r.handed) fail('1. the part is not kept as handed in');
    if (r.used || r.attempts) fail('1. a hand-in the grader did not answer used an attempt');
    if (!r.lab.done || !r.lab.wait) fail(`1. the handed-in part does not count toward the Practice Lab: ${JSON.stringify(r.lab)}`);
    if (r.score != null) fail('1. a score was saved without a grade');

    // 2. backoff, then graded by itself
    mode = 'up'; const before = calls;
    r = await page.evaluate(() => pdAutoGrade.run());
    if (calls !== before || r.ran) fail(`2. a round before the backoff sent ${calls - before} request(s)`);
    r = await page.evaluate(async () => { const s = pdAutoGrade.store().sched; s.last = new Date(Date.now() - 120000).toISOString();
        Object.values(pdAutoGrade.store().parts).forEach(p => { if (p.failed) p.failed.at = s.last; });
        const res = await pdAutoGrade.run(); goto('tool', 'pdSetup1'); await new Promise(r => setTimeout(r, 150)); wizardGoTo(2); await new Promise(r => setTimeout(r, 500));
        return { res, handed: pdAutoGrade.handed('pdSetup1:note'), score: state.practiceProgress.pdSetup1.parts['pdSetup1:note'],
            log: (state.workLog || []).filter(w => w.kind === 'lab').length, out: (document.getElementById('ai_pdSetup1_note') || {}).textContent || '',
            used: !!(state.completedLabActions || {})['pdSetup1:note'] }; });
    if (!r.res.ok) fail(`2. the round once the grader answered graded nothing: ${JSON.stringify(r.res)}`);
    if (r.handed) fail('2. the part is still waiting after its grade came back');
    if (r.score !== 84) fail(`2. the score saved is ${r.score}, not 84`);
    if (!r.log) fail('2. no work log entry for the trainer');
    if (!/🤖 Autograded/.test(r.out)) fail(`2. the review under the part is not marked 🤖 Autograded: "${r.out.slice(0, 100)}"`);
    if (!r.used) fail('2. the graded hand-in was not counted as the part\'s first hand-in');

    // 3. a repeat hand-in the grader doesn't answer gives its attempt back
    mode = 'down';
    const a0 = await page.evaluate(() => state.labAttemptsGlobal || 0);
    await handIn();
    const a1 = await page.evaluate(() => state.labAttemptsGlobal || 0);
    if (a1 !== a0) fail(`3. a repeat hand-in the grader did not answer used an attempt (${a0} → ${a1})`);
    await page.evaluate(() => { const p = pdAutoGrade.store().parts['pdSetup1:note']; p.handedAt = ''; });

    // 4. a Random Task handed in on time
    r = await page.evaluate(async (note) => {
        const id = new Date(Date.now() - 60000).toISOString();
        state.taskLog = state.taskLog || []; state.taskLog.unshift({ id, dayId: 1, task: 'Crestline says the rental ends today. Handle it.', receivedAt: id, expiresAt: new Date(Date.now() + 60000).toISOString(), status: 'progress', notes: '', response: note });
        await submitTask(id);
        const e = state.taskLog.find(x => x.id === id), a = { handed: !!e.handedAt, status: e.status };
        e.expiresAt = new Date(Date.now() - 1000).toISOString(); refreshTaskStatuses(); a.after = e.status;
        return { id, a };
    }, NOTE);
    if (!r.a.handed || r.a.status === 'resolved') fail(`4. the Random Task was not kept as handed in: ${JSON.stringify(r.a)}`);
    if (r.a.after === 'missed') fail('4. a Random Task handed in on time was marked Missed while it waited');
    mode = 'up';
    r = await page.evaluate(async (id) => { const s = pdAutoGrade.store().sched; s.last = new Date(Date.now() - 3600000 * 7).toISOString();
        const e = state.taskLog.find(x => x.id === id); if (e.gradeFailed) e.gradeFailed.at = s.last;
        const res = await pdAutoGrade.run(); return { res, status: e.status, score: e.score }; }, r.id);
    if (r.status !== 'resolved' || typeof r.score !== 'number') fail(`4. the Random Task was not graded by itself: ${JSON.stringify(r)}`);

    // 5. a trainer's page never sends anything
    mode = 'down'; const c0 = calls;
    await page.evaluate(async () => { pdAutoGrade.store().parts['x:y'] = { draft: 'x', handedAt: new Date().toISOString() }; state.isAdmin = true; state.adminPreview = false; await pdAutoGrade.run(true); state.adminPreview = true; await pdAutoGrade.run(true); delete pdAutoGrade.store().parts['x:y']; });
    if (calls !== c0) fail('5. a trainer\'s page sent work to the grader');

    await browser.close();
    if (failures.length) { console.error('Auto-grade check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('⚡ Auto-grade: work the grader did not answer is kept as handed in (no attempt used, counts toward the lab), graded by itself after its backoff (score, work log, 🤖 Autograded), Random Tasks handed in on time are never marked Missed; a trainer\'s page sends nothing.');
})().catch(e => { console.error(e); process.exit(1); });
