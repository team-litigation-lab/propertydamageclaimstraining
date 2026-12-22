// The Practice Lab's live roleplay (js/pd-skillbuilders.js crSendChat, index.html crEndDebrief), QA 2026-12:
// 1. chatting never spends one of the trainee's 3 repeat attempts (each message after the first spent one; the 5th was blocked);
// 2. "End & Get Debrief" is practice: it never sets the Skill Builder's best, never counts as a run (a run unlocks the next
//    day), never becomes its legacyBest floor; the first debrief is free, a repeated one spends one attempt, given back
//    when no debrief comes back;
// 3. a reply that doesn't come back is said outside the transcript, never as a CALLER line (that was graded), and the
//    trainee's text goes back in the box so Send retries it.
// Usage: node .github/scripts/roleplay-attempts.cjs http://localhost:8787/
const { open, finish } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
    const { browser, page, ai, failures, fail } = await open(BASE, { last: 'Attempts' });
    const wait = (fn, what, ms) => page.waitForFunction(fn, null, { timeout: ms || 15000 }).catch(() => fail(`timed out waiting: ${what}`));
    const toRoleplay = async () => {
        await page.evaluate(() => { toolState.wizardIndex = 0; goto('tool', 'pdSetup1'); }); await page.waitForTimeout(400);
        for (let i = 0; i < 8 && !(await page.isVisible('#crChatInput')); i++) { await page.evaluate((i) => wizardGoTo(i), i); await page.waitForTimeout(250); }
        if (!(await page.isVisible('#crChatInput'))) throw new Error('the Day 1 Practice Lab has no roleplay chat');
    };
    const send = async (text) => {
        await page.fill('#crChatInput', text);
        await page.evaluate(() => crSendChat());
        await page.waitForFunction(() => !(toolState.cr.chatHistory || []).some((m) => m.pending), null, { timeout: 15000 });
    };
    await toRoleplay();
    const day2Before = await page.evaluate(() => dayUnlocked(2));

    // 1. six messages: all sent, no attempt spent
    const LINES = ['I hear you, Angela. Your car is at A-1 Towing and I am moving it to Riverside Collision today.',
        'Crestline has the claim under number CMI-26-0918-4471; I asked Derek Lawson for a liability decision by Wednesday.',
        'Your own policy with Harbor Point covers a rental while we wait, so you can pick one up this afternoon.',
        'Please text me photos of the damage and the tow receipt, and keep any rideshare receipts for the school runs.',
        'I cannot promise what the car is worth yet, but I will call you Thursday morning with the appraisal date.',
        'Storage fees stop once the car moves; I will confirm the A-1 release with the yard before noon.'];
    const CALLER = ['Okay, but who pays the tow yard?', 'Wednesday is too long, I need a car now.', 'Fine. Which rental place do I go to?', 'I can send the photos tonight after work.', 'So you really have no idea about the value?', 'All right, call me when it moves.'];
    let n = 0; ai.reply = (p) => (/roleplaying/.test(p) ? CALLER[n++ % CALLER.length] : null);
    for (const line of LINES) await send(line);
    const a = await page.evaluate(() => ({ mine: toolState.cr.chatHistory.filter((m) => m.role === 'ea').length, used: state.labAttemptsGlobal || 0, left: labAttemptsRemaining() }));
    if (a.mine !== 6) fail(`every roleplay message is sent (6 typed, ${a.mine} in the chat)`);
    if (a.used !== 0 || a.left !== 3) fail(`chatting spends no repeat attempts: ${a.used} used, ${a.left} left`);

    // 2. the debrief: a report, but no Skill Builder score, no run, no unlock
    await page.evaluate(() => crEndDebrief());
    await wait(() => /Evaluation Report|Couldn't|Not graded/i.test(document.getElementById('crDebrief').innerText), 'the first debrief');
    const d = await page.evaluate(() => ({ text: document.getElementById('crDebrief').innerText.slice(0, 60), pp: (state.practiceProgress || {}).pdSetup1 || null, day2: dayUnlocked(2),
        log: (state.workLog || []).filter((e) => /roleplay/i.test(e.label || '')).map((e) => ({ kind: e.kind, toolId: e.toolId || null })) }));
    if (!/Evaluation Report/.test(d.text)) fail(`the debrief shows its report: ${d.text}`);
    if (d.pp && ((d.pp.runs || 0) > 0 || (d.pp.bestScore || 0) > 0 || d.pp.legacyBest)) fail(`the roleplay debrief never writes a Skill Builder score or run: ${JSON.stringify(d.pp)}`);
    if (!day2Before && d.day2) fail('the roleplay debrief alone unlocked Day 2');
    if (d.log.some((e) => e.kind === 'lab' || e.toolId)) fail(`the debrief is logged as a roleplay, not as a Skill Builder run: ${JSON.stringify(d.log)}`);
    if (!d.log.some((e) => e.kind === 'roleplay')) fail('the trainer still sees the lab roleplay (a roleplay entry in the work log)');

    // a repeated debrief spends one attempt; one that fails gives it back
    await page.evaluate(() => { document.getElementById('crDebrief').innerHTML = ''; });
    await page.evaluate(() => crEndDebrief());
    await wait(() => /Evaluation Report/.test(document.getElementById('crDebrief').innerText), 'a repeated debrief');
    const used2 = await page.evaluate(() => state.labAttemptsGlobal || 0);
    if (used2 !== 1) fail(`a repeated debrief spends one repeat attempt (used: ${used2})`);
    ai.mode = 'abort';
    await page.evaluate(() => { document.getElementById('crDebrief').innerHTML = ''; });
    await page.evaluate(() => crEndDebrief());
    await wait(() => /Couldn't/.test(document.getElementById('crDebrief').innerText), 'a debrief that fails', 30000);
    const used3 = await page.evaluate(() => state.labAttemptsGlobal || 0);
    if (used3 !== 1) fail(`a debrief that didn't come back gives its attempt back (used: ${used3})`);

    // 3. a reply that doesn't come back
    const typed = 'Angela, your car is at Riverside and the rental is authorized through Friday.';
    const before = await page.evaluate(() => toolState.cr.chatHistory.length);
    await send(typed);
    const f = await page.evaluate(() => ({ hist: toolState.cr.chatHistory.map((m) => m.role + ':' + m.text), win: document.getElementById('crChatWindow').innerText,
        input: document.getElementById('crChatInput').value, err: (document.getElementById('crChatInputErr') || {}).innerText || '' }));
    if (f.hist.some((h) => /Connection issue/.test(h)) || /Connection issue/.test(f.win)) fail('a failed reply is not put in the transcript as a caller line');
    if (f.hist.length !== before) fail(`the unsent line leaves the transcript (${before} lines before, ${f.hist.length} after)`);
    if (f.input !== typed) fail(`the trainee's text is back in the box: "${f.input}"`);
    if (!/Not sent/i.test(f.err)) fail(`the failure is said outside the transcript: "${f.err}"`);
    ai.mode = 'ok';
    await page.evaluate(() => crSendChat());
    await page.waitForFunction(() => !(toolState.cr.chatHistory || []).some((m) => m.pending), null, { timeout: 15000 });
    const r = await page.evaluate((t) => ({ sent: toolState.cr.chatHistory.some((m) => m.role === 'ea' && m.text === t), err: !!document.getElementById('crChatInputErr'), used: state.labAttemptsGlobal || 0 }), typed);
    if (!r.sent || r.err) fail(`Send retries the unsent line and clears the notice: ${JSON.stringify(r)}`);
    if (r.used !== 1) fail(`retrying a message spends no attempt (used: ${r.used})`);
    await finish(browser, failures, 'Practice Lab roleplay test passed (chatting is free, the debrief is practice, a failed reply is retried from the box).');
})().catch((e) => { console.error(e); process.exit(1); });
