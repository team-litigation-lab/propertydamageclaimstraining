// 🔥 Live Roleplay sessions (index.html rpLaunchQuickPractice, rpSendMessage, rpEndDebrief), QA 2026-12:
// 1. 🎲 Quick Practice picks a caller who fits the situation (a client topic is never played by the Crestline adjuster);
// 2. the 🎯 2-Part Challenge's full-session debrief grades Part 2 too: every rapid task and the trainee's answer is in the
//    grader's transcript;
// 3. a reply that doesn't come back is said outside the transcript, never as a CALLER line (that was graded), and the
//    trainee's text goes back in the box so Send retries it;
// 4. "End & Get Debrief" at 1366×900 shows the debrief (the one-screen pager turns to its page; it rendered below the bar).
// Usage: node .github/scripts/roleplay-session.cjs http://localhost:8787/
const { open, finish } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
    const { browser, page, ai, failures, fail } = await open(BASE, { last: 'Session', w: 1366, h: 900 });
    const start = async (cat, topic, mode, persona) => {
        await page.evaluate(([c, t, m]) => { pxRoleplay(c, t); rpSelectMode(m); }, [cat, topic, mode]); await page.waitForTimeout(300);
        await page.click(`#app [onclick*="rpLaunchRoleplay('${persona}')"]`);
        await page.waitForFunction(() => state.rpSession && state.rpSession.chatHistory.length && !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
    };
    const say = async (text) => {
        await page.fill('#rpChatInput', text); await page.press('#rpChatInput', 'Enter');
        await page.waitForFunction(() => !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
    };

    // 1. Quick Practice: every topic in its pool, with every persona the dice could have picked
    const mismatches = [];
    const pool = await page.evaluate(() => QUICK_PRACTICE_TOPIC_IDS.length);
    for (let t = 0; t < pool; t++) {
        for (const p of [0, 0.5, 0.99]) {
            const got = await page.evaluate(([t, p, n]) => {
                const real = Math.random; const seq = [(t + 0.5) / n, p]; let i = 0;
                Math.random = () => (i < seq.length ? seq[i++] : real());
                try { rpLaunchQuickPractice(); } finally { Math.random = real; }
                const s = state.rpSession; return { cat: s.category.id, topic: s.topic.id, persona: s.persona && s.persona.id };
            }, [t, p, pool]);
            const want = { client: 'client', adjuster: 'adjuster', bodyshop: 'bodyshop', towyard: 'towyard', vendors: 'vendor' }[got.cat];
            if (got.persona !== want) mismatches.push(`${got.topic} (${got.cat}) played by ${got.persona}`);
        }
    }
    if (mismatches.length) fail(`🎲 Quick Practice's caller fits the situation: ${[...new Set(mismatches)].join('; ')}`);
    await page.waitForTimeout(800);

    // 2. 2-Part Challenge: Part 2's tasks and answers reach the grader
    await start('client', 'wheresmycar', 'twopart', 'client');
    await say('Bottom line: your car is at Riverside Collision and the rental is authorized through Friday.');
    await page.evaluate(() => rpAdvanceToPart2());
    await page.waitForFunction(() => state.rpSession.rapidTasks.length > 0, null, { timeout: 15000 });
    const tasks = await page.evaluate(() => state.rpSession.rapidTasks.slice());
    for (let i = 0; i < tasks.length; i++) {
        await page.fill('#rpRapidInput', `RAPIDANSWER${i}: I logged it in CaseWorX and called them back within the hour.`);
        await page.evaluate(() => rpSubmitRapidTask());
    }
    let graded = '';
    ai.reply = (p) => { if (/automated evaluator/.test(p)) graded = p; return null; };
    await page.evaluate(() => rpEndDebrief());
    await page.waitForFunction(() => /\d/.test((document.getElementById('rpDebrief') || {}).innerText || ''), null, { timeout: 15000 });
    ai.reply = null;
    if (!/Riverside Collision/.test(graded)) fail('the full-session debrief still grades Part 1');
    const missing = tasks.map((t, i) => (graded.includes(`RAPIDANSWER${i}`) && graded.includes(t) ? null : i + 1)).filter(Boolean);
    if (missing.length) fail(`the full-session debrief grades Part 2: task(s) ${missing.join(', ')} and the trainee's answers are missing from the grader's transcript`);

    // 3. a reply that doesn't come back
    await start('client', 'wheresmycar', 'guided', 'client');
    const typed = 'Angela, your car is at Riverside and the rental is authorized through Friday.';
    const before = await page.evaluate(() => state.rpSession.chatHistory.length);
    ai.mode = 'abort';
    await say(typed);
    const f = await page.evaluate(() => ({ hist: state.rpSession.chatHistory.map((m) => m.role + ':' + m.text), win: document.getElementById('rpChatWindow').innerText,
        input: document.getElementById('rpChatInput').value, err: (document.getElementById('rpChatInputErr') || {}).textContent || '' }));
    if (f.hist.some((h) => /Connection issue/.test(h)) || /Connection issue/.test(f.win)) fail('a failed reply is not put in the transcript as a caller line');
    if (f.hist.length !== before) fail(`the unsent line leaves the transcript (${before} lines before, ${f.hist.length} after)`);
    if (f.input !== typed) fail(`the trainee's text is back in the box: "${f.input}"`);
    if (!/Not sent/i.test(f.err)) fail(`the failure is said outside the transcript: "${f.err}"`);
    ai.mode = 'ok';
    await page.click('#app button:has-text("Send")');
    await page.waitForFunction(() => !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
    const r = await page.evaluate((t) => ({ sent: state.rpSession.chatHistory.some((m) => m.role === 'ea' && m.text === t), err: !!document.getElementById('rpChatInputErr') }), typed);
    if (!r.sent || r.err) fail(`Send retries the unsent line and clears the notice: ${JSON.stringify(r)}`);

    // 4. the debrief is in view at 1366×900 once End & Get Debrief is clicked
    await page.click('#app button:has-text("End & Get Debrief")');
    await page.waitForFunction(() => /\d/.test(document.getElementById('rpDebrief').innerText), null, { timeout: 15000 });
    await page.waitForTimeout(700);   // (the pager settles after a click)
    const v = await page.evaluate(() => {
        const d = document.getElementById('rpDebrief'), r = d.getBoundingClientRect();
        const y = Math.max(1, Math.min(r.top + 12, innerHeight - 1)), hit = document.elementFromPoint(r.left + 30, y);
        return { top: Math.round(r.top), vh: innerHeight, inView: r.top >= 0 && r.top < innerHeight - 60 && !!(hit && d.contains(hit)), pager: window.pdPager ? window.pdPager.state : null };
    });
    if (!v.inView) fail(`the debrief is in view after End & Get Debrief (its top at ${v.top}px of ${v.vh}; pager ${v.pager ? `page ${v.pager.i + 1} of ${v.pager.starts.length}` : 'off'})`);
    await finish(browser, failures, '🔥 Live Roleplay session test passed (Quick Practice callers fit, Part 2 is graded, a failed reply is retried from the box, the debrief shows).');
})().catch((e) => { console.error(e); process.exit(1); });
