// AI errors (index.html callAIText, friendlyAiError, runRubricEvaluation), QA 2026-12. The AI runs on Claude
// (ANTHROPIC_API_KEY on the Worker) with Gemini as the backup:
// 1. a setup error (no key: 500, a bad key: 401, no credit: 400) and a refusal (502 "Claude declined this request.") are
//    asked once, never retried (a missing key was retried 3 times, ~21 s, a refusal 4 times);
// 2. a trainee reads a plain message ("The AI coach is unavailable right now — your work is saved…"), a trainer the fix
//    (ANTHROPIC_API_KEY on the Worker; credit under Billing in the Anthropic Console); no stale Gemini setup wording;
// 3. a Practice Lab AI review whose JSON is in the wrong shape is read the way it was meant ([{...}] unwrapped, "30/35" read as
//    30; a part above its max is asked again, never clamped to full marks — QA crawl 3); one still missing its scores is asked again once, then kept as "⏳ Handed in" with no attempt
//    used, never saved as 0 or NaN.
// Usage: node .github/scripts/ai-errors.cjs http://localhost:8787/
const { open, finish } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const NOTE = '09/21/2026 Claim setup note, Angela Carter PD file. Opened the third-party PD claim with Crestline (CMI-26-0918-4471, Derek Lawson) and the Harbor Point first-party claim. VIN corrected to TRNG4RAV4XLE22014. Liability pending; no recorded statement. Follow up 09/23.';
(async () => {
    const { browser, page, ai, failures, fail } = await open(BASE, { last: 'Errors' });

    // 1 + 2. setup errors and a refusal: one request each, and the right words for each reader
    for (const mode of ['nokey', 'badkey', 'credit', 'refusal']) {
        ai.mode = mode; const n0 = ai.calls.length, t0 = Date.now();
        const msg = await page.evaluate(async () => {
            let err = null; try { await callAIText('Say hello.', 50); } catch (e) { err = e; }
            if (!err) return { ok: true };
            const trainee = friendlyAiError(err); const was = state.isAdmin; state.isAdmin = true;
            const trainer = friendlyAiError(err); state.isAdmin = was;
            return { trainee, trainer };
        });
        const n = ai.calls.length - n0, secs = (Date.now() - t0) / 1000;
        if (msg.ok) { fail(`${mode}: the call should fail`); continue; }
        if (n !== 1 || secs > 2) fail(`${mode}: asked once and never retried (${n} requests, ${secs.toFixed(1)} s)`);
        if (mode === 'refusal') {
            if (!/couldn't answer that one/i.test(msg.trainee) || msg.trainee.length > 90) fail(`refusal: a short plain message: "${msg.trainee}"`);
        } else {
            if (!/The AI coach is unavailable right now — your work is saved/.test(msg.trainee)) fail(`${mode}: a trainee reads the plain message, not the setup: "${msg.trainee}"`);
            const want = mode === 'credit' ? /Anthropic Console/ : /ANTHROPIC_API_KEY/;
            if (!want.test(msg.trainer) || /GEMINI_API_KEY10|Google AI Studio/.test(msg.trainer)) fail(`${mode}: a trainer reads the Claude fix: "${msg.trainer}"`);
        }
    }
    ai.mode = 'ok';
    // the trainer-facing setup wording reads Claude (the /version check, the AI-failure tips)
    const words = await page.evaluate(async () => ({ updates: await fetch('/js/pd-updates.js').then((r) => r.text()), index: await fetch('/').then((r) => r.text()) }));
    if (/AI provider: Google Gemini/.test(words.updates)) fail('the SOP still says /version should read "AI provider: Google Gemini"');
    if (/GEMINI_API_KEY10 \(free|The Gemini account has hit|ea-pa-training → Settings/.test(words.index)) fail('index.html still gives the Gemini setup as the fix');

    // 3. Practice Lab AI reviews in the wrong shape
    await page.evaluate(() => { const box = document.createElement('div'); box.id = 'ae-test'; box.style.cssText = 'position:absolute;left:-9999px;top:0';
        box.innerHTML = ['pdSetup1', 'pdCoverage2', 'pdClose5'].map((t) => window.__pdKit.TOOLS[t]().map((p) => p.html).join('')).join(''); document.body.appendChild(box); });
    const review = async (key, reply) => {
        let asked = 0;
        ai.reply = (p) => (/automated competency evaluator/.test(p) ? (asked++, reply) : null);
        const k = key.replace(/\W/g, '_');
        await page.fill(`#ta_${k}`, NOTE);
        await page.evaluate((key) => pdGrade(key, null), key);
        await page.waitForFunction((k) => !/Reviewing/.test(document.getElementById('ai_' + k).innerText), k, { timeout: 30000 });
        ai.reply = null;
        return page.evaluate(([key, k, tool]) => ({ out: document.getElementById('ai_' + k).textContent.replace(/\s+/g, ' ').slice(0, 120),
            part: ((state.practiceProgress || {})[tool] || {}).parts ? state.practiceProgress[tool].parts[key] : undefined, used: state.labAttemptsGlobal || 0 }), [key, k, key.split(':')[0]])
            .then((r) => Object.assign(r, { asked }));
    };
    const full = { accuracyScore: 30, presenceScore: 25, riskScore: 17, efficiencyScore: 12, strengths: ['a'], blindspots: ['b'], growthSuggestions: ['c'] };
    const w = await review('pdSetup1:note', JSON.stringify([full]));
    if (w.part !== 84) fail(`a review wrapped in an array is read (84): part saved ${w.part}, "${w.out}"`);
    const f = await review('pdClose5:note', JSON.stringify(Object.assign({}, full, { accuracyScore: '30/35', presenceScore: '25/30', riskScore: '17/20', efficiencyScore: '12/15' })));
    if (f.part !== 84) fail(`scores written "30/35" are read (84): part saved ${f.part}, "${f.out}"`);
    // a part above its maximum is a wrong scale, never full marks (QA crawl 3): asked again, then kept as handed in
    await page.evaluate(() => { const p = pdAutoGrade.store().parts['pdClose5:note']; if (p) p.handedAt = ''; state.practiceProgress.pdClose5.parts['pdClose5:note'] = undefined; });
    const o = await review('pdClose5:note', JSON.stringify(Object.assign({}, full, { efficiencyScore: '40/15' })));
    if (o.part !== undefined || o.asked !== 2) fail(`a part above its maximum ("40/15") is asked again and never saved: part saved ${o.part}, asked ${o.asked} time(s)`);
    const usedBefore = await page.evaluate(() => state.labAttemptsGlobal || 0);
    const b = await review('pdCoverage2:memo', JSON.stringify({ verdict: 'good memo', score: 'high' }));
    if (b.part !== undefined) fail(`a review with no readable scores is never saved as a score: part saved ${b.part}`);
    if (b.asked !== 2) fail(`a review with no readable scores is asked again once (asked ${b.asked} time(s))`);
    if (!/Handed in/i.test(b.out)) fail(`a review with no readable scores is kept as handed in: "${b.out}"`);
    if (b.used !== usedBefore) fail(`a review with no readable scores uses no attempt (${usedBefore} → ${b.used})`);
    await finish(browser, failures, 'AI error test passed (setup errors and refusals are not retried, each reader gets the right words, reviews in the wrong shape are read or held, never saved as 0).');
})().catch((e) => { console.error(e); process.exit(1); });
