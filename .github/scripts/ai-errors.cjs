// AI errors (index.html callAIText, friendlyAiError), QA 2026-12. The AI runs on Claude
// (ANTHROPIC_API_KEY on the Worker) with Gemini as the backup:
// 1. a setup error (no key: 500, a bad key: 401, no credit: 400) and a refusal (502 "Claude declined this request.") are
//    asked once, never retried (a missing key was retried 3 times, ~21 s, a refusal 4 times);
// 2. a trainee reads a plain message ("The AI coach is unavailable right now — your work is saved…"), a trainer the fix
//    (ANTHROPIC_API_KEY on the Worker; credit under Billing in the Anthropic Console); no stale Gemini setup wording;
// Usage: node .github/scripts/ai-errors.cjs http://localhost:8787/
const { open, finish } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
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

    await finish(browser, failures, 'AI error test passed (setup errors and refusals are not retried, each reader gets the right words).');
})().catch((e) => { console.error(e); process.exit(1); });
