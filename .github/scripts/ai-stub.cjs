// A signed-in, approved trainee whose AI calls are answered by the test, not by Claude: /api/claude is stubbed with the
// Worker's own reply shape ({content:[{type:"text",text}], model, stop_reason, provider}), or with one of its errors.
// Used by roleplay-attempts.cjs, roleplay-session.cjs and ai-errors.cjs.
// Usage: const { open } = require('./ai-stub.cjs'); const { browser, page, ai, failures, fail } = await open(BASE, {last: 'Name'});
//   ai.mode: 'ok' | 'nokey' (500, no key) | 'badkey' (401) | 'credit' (400) | 'refusal' (502, declined) | 'abort' (no answer)
//   ai.reply(prompt) → text (or null for the default); ai.calls: every request's prompt.
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');

// the default answer: a caller's line, or the rubric JSON the prompt asks for (80% of each part)
function defaultReply(prompt) {
    if (/JSON array of 4 strings/.test(prompt)) return JSON.stringify(['A-1 Towing wants to know who pays storage.', 'Angela is at the rental counter.', 'The attorney needs the total-loss numbers.', 'Riverside left a voicemail about the supplement.']);
    const shape = prompt.match(/Return ONLY a JSON object[^\n]*\n(\{[\s\S]*?\n\})/);
    if (shape) {
        const obj = {};
        for (const m of shape[1].matchAll(/"(\w+)"\s*:\s*(<integer (\d+)-(\d+)>|\[[^\]]*\]|"[^"]*"|<[^>]*>)/g)) obj[m[1]] = m[4] ? Math.round(+m[4] * 0.8) : m[2][0] === '[' ? ['Stub point about ' + m[1] + '.'] : 'Stub text for ' + m[1] + '.';
        return JSON.stringify(obj);
    }
    return 'I hear you. My rental runs out Thursday and nobody from Crestline has called me back.';
}

async function open(BASE, opts = {}) {
    const failures = []; const fail = (m) => failures.push(m);
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: opts.w || 1366, height: opts.h || 900 } });
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.route(/fonts\.(googleapis|gstatic)\.com|canva\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const ai = { mode: 'ok', reply: null, calls: [] };
    await page.route(/\/api\/(claude|ai)$/, async (r) => {
        let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
        const prompt = (body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n');
        ai.calls.push(prompt);
        const j = (status, obj) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(obj) });
        if (ai.mode === 'nokey') return j(500, { error: 'No AI key is configured on this Worker. Add ANTHROPIC_API_KEY as a Secret in Cloudflare.' });
        if (ai.mode === 'badkey') return j(401, { error: { message: 'invalid x-api-key' } });
        if (ai.mode === 'credit') return j(400, { error: { message: 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.' } });
        if (ai.mode === 'refusal') return j(502, { error: { message: 'Claude declined this request.' } });
        if (ai.mode === 'abort') return r.abort();
        const text = (ai.reply && ai.reply(prompt)) || defaultReply(prompt);
        return j(200, { content: [{ type: 'text', text }], model: 'claude-opus-5-6', stop_reason: 'end_turn', provider: 'anthropic' });
    });
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, opts.first || 'Rory', (opts.last || 'Stub') + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B100926');
    // approved, as a trainer would (an unapproved trainee waits on the approval page)
    const id = await page.evaluate(() => state.traineeId);
    await page.evaluate(async (key) => {
        const rec = JSON.parse((await fetch('/api/storage/get', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ key }) }).then((r) => r.json())).value || '{}');
        rec.approved = true;
        await fetch('/api/storage/set', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ key, value: JSON.stringify(rec) }) });
    }, 'trainee:' + id);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2500);
    await page.waitForFunction(() => window.__pdKit && window.__pdKit.TOOLS && window.__pdKit.TOOLS.pdSetup1, null, { timeout: 15000 });
    return { browser, page, ai, failures, fail };
}
async function finish(browser, failures, okLine) {
    await browser.close();
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(okLine);
}
// every day open for this trainee, as one who has started Days 2–5 (the 🔥 hub keeps a locked day's calls locked)
async function openDays(page) {
    await page.evaluate(async () => { state.slideProgress = Object.assign({}, state.slideProgress, { 2: 1, 3: 1, 4: 1, 5: 1 }); await storeSet('slide-progress', state.slideProgress); });
}
module.exports = { open, finish, defaultReply, openDays };
