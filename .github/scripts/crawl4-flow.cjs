// 🧭 QA crawl 4 flow (the PD flow crawler on main 2a46df6), approved "Fix all the crawler findings on both tracks":
//   F1  the Knowledge Check (#/day/N/check) and its result (#/day/N/result) have their own addresses and the answers so far
//       are auto-saved: a reload, Back and Forward return to the check with its answers, and to the result with its review;
//   F2  🧰 All tools has its own address (#/tools): a reload stays, Back / Forward return to it;
//   F3  a trainer's assigned call is flagged on the Dashboard and on 🧪 Practice ("🧑‍🏫 Assigned by your trainer: … Start"),
//       Start opens the call's first step, and the flag goes once the assignment is cleared;
//   F4  the debrief note follows the tiers: 70–84 passes ("Passed — now sharpen it"), "not yet" only under 70;
//   F5  🎲 Quick Practice → Back → Forward returns to #/crisisroleplay/quick, and Back again to the page before;
//   F6  the lab's way back says where it goes ("← Back to Day N lessons"), as does the result's;
//   F7  one way back on each Day screen (the agenda, the lessons, the Knowledge Check), and the question's own
//       "← Previous question";
//   F8  a hub step or call opened from a 🧪 Practice day has one back button, "← Back to Practice · Day N";
//   F9  once the 2-Part debrief shows, "Ready for feedback…" and its button go;
//  F10  Admin's "🎓 Certificate signatories" boxes wrap inside their card at 1366;
//  F11  "💬 Your feedback" wraps inside its card at 390 px;
//  F12  the assign toast has one pair of quotes;
//  F13  the agenda and the Knowledge Check's checkpoint count the lab's activities the same way ("4 activities (3 graded)").
// SHOTS=<dir> saves screenshots of the changed screens.
// Usage: node .github/scripts/crawl4-flow.cjs http://localhost:8787/
const { open, finish, openDays } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const SHOTS = process.env.SHOTS || '';
(async () => {
    const { browser, page, ai, failures, fail } = await open(BASE, { last: 'Flowfour', w: 1366, h: 768 });
    const sleep = (ms) => page.waitForTimeout(ms);
    const shot = async (name) => { if (!SHOTS) return; await sleep(400); await page.screenshot({ path: `${SHOTS}/flow-${name}-${page.viewportSize().width}.png` }); };
    const bothSizes = async (fn) => { if (!SHOTS) return; for (const [W, H] of [[1366, 768], [1920, 1080]]) { await page.setViewportSize({ width: W, height: H }); await fn(); } await page.setViewportSize({ width: 1366, height: 768 }); };
    const section = async (label, fn) => { try { await fn(); } catch (e) { fail(`${label}: ${String(e && e.message || e).split('\n')[0]}`); } };
    const at = () => page.evaluate(() => ({ view: state.view, mode: state.dayViewMode, sub: !!state.quizSubmitted, n: Object.keys(state.quizAnswers || {}).length, hash: location.hash }));
    const backs = () => page.evaluate(() => [...document.querySelectorAll('#app button, #app a')].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden')
        .map((e) => e.innerText.trim().replace(/\s+/g, ' ')).filter((t) => /^←|\bBack\b/.test(t) && !/Previous/.test(t)));
    const fits = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight <= 2 && document.documentElement.scrollWidth - innerWidth <= 2);
    const labDone = (day) => page.evaluate(async (day) => {
        const L = pdPracticeLab, tool = Object.keys(L.LABS).find((t) => parseInt(String(PRACTICE_TOOLS.find((x) => x.id === t).relates).replace(/\D/g, ''), 10) === day);
        const parts = {}; L.LABS[tool].forEach((a) => a[1].forEach((k) => { parts[tool + ':' + k] = 80; }));
        state.practiceProgress[tool] = { runs: 1, bestScore: 80, history: [{ score: 80 }], parts }; await storeSet('practice-progress', state.practiceProgress);
    }, day);
    await openDays(page);

    // ---------- F13: the lab's activities, counted the same way ----------
    await section('F13', async () => {
        const r = await page.evaluate(() => { state.progress = {}; return { agenda: renderDayIntro(DAYS[0]), gate: window.pdRouting ? pdRouting.gateHtml(DAYS[0]) : '' }; });
        if (!/4 activities \(3 graded\)/.test(r.agenda)) fail(`F13. Day 1's agenda doesn't say how many of its activities are graded: ${(r.agenda.match(/Practice Lab[^<]*<small>[^<]*/) || [''])[0]}`);
        if (!/3 of its 4 are graded/.test(r.gate) || !/0 of 3 graded done/.test(r.gate)) fail('F13. the Knowledge Check\'s checkpoint doesn\'t say 3 of the lab\'s 4 activities are graded');
    });

    // ---------- F1: the Knowledge Check's addresses and auto-save ----------
    await section('F1', async () => {
        await labDone(1);
        await page.evaluate(() => goto('day', 1)); await sleep(300);
        await page.evaluate(() => pdPracticeLab.toKC(1)); await sleep(400);
        let a = await at();
        if (a.hash !== '#/day/1/check') fail(`F1. the Knowledge Check's address is ${a.hash}, not #/day/1/check`);
        const opts = page.locator('#app label.quiz-grid-opt');
        for (let i = 0; i < 4; i++) { await opts.nth(1).click(); await sleep(80); await page.locator('#app button:has-text("Next →")').click(); await sleep(100); }
        await page.reload(); await sleep(2500);
        a = await at();
        if (a.mode !== 'knowledgeCheck' || a.n !== 4 || a.sub) fail(`F1. a reload mid-check: ${JSON.stringify(a)} (want the check with its 4 answers)`);
        await bothSizes(async () => { await shot('kc-after-reload'); });
        await page.goBack(); await sleep(900);
        a = await at(); if (a.mode === 'knowledgeCheck') fail(`F1. Back from the check stayed on it: ${JSON.stringify(a)}`);
        await page.goForward(); await sleep(900);
        a = await at(); if (a.mode !== 'knowledgeCheck' || a.n !== 4) fail(`F1. Forward to the check: ${JSON.stringify(a)} (want its 4 answers back)`);
        const n = await page.evaluate(() => DAYS[0].quiz.length);
        const prev = await page.evaluate(() => [...document.querySelectorAll('#quizWrap .quiz-nav button')].map((b) => b.innerText.trim()));
        if (!prev.some((t) => /← Previous question/.test(t))) fail(`F7. the question's own back button isn't "← Previous question": ${JSON.stringify(prev)}`);
        for (let i = 4; i < n; i++) { await opts.nth(1).click(); await sleep(80); await page.locator('#app button:has-text("Next →"), #app button:has-text("Submit Knowledge Check")').first().click(); await sleep(120); }
        await sleep(1200);
        a = await at(); if (!a.sub || a.hash !== '#/day/1/result') fail(`F1. the result's address is ${a.hash}`);
        await page.reload(); await sleep(2500);
        a = await at();
        const res = await page.evaluate(() => ({ seal: !!document.querySelector('#app .quiz-result'), review: /Answer Review/.test((document.getElementById('answerFeedback') || {}).innerText || ''), back: [...document.querySelectorAll('#app .quiz-result button')].map((b) => b.innerText.trim()) }));
        if (!a.sub || !res.seal || !res.review) fail(`F1. a reload on the result: ${JSON.stringify(a)}, result ${res.seal}, answer review ${res.review}`);
        if (!res.back.includes('Back to Day 1 lessons') || res.back.some((t) => /Progress/.test(t))) fail(`F6. the result's way back: ${JSON.stringify(res.back)}`);
        await bothSizes(async () => { await shot('result-after-reload'); });
        const draft = await page.evaluate(() => (JSON.parse(localStorage.getItem('lsh_kc-draft') || '{}'))[1]);
        if (draft) fail('F1. the draft outlived the submit');
    });

    // ---------- F7: one way back on each Day screen ----------
    await section('F7', async () => {
        await page.evaluate(() => { state.introSeen = {}; state.slideProgress = { 1: 1, 2: 1 }; state.lastSlide = {}; goto('day', 2); state.dayViewMode = 'intro'; render(); }); await sleep(400);
        const screens = [['the agenda', () => { state.dayViewMode = 'intro'; render(); }], ['the lessons', () => { state.dayViewMode = 'slides'; render(); }],
            ['the Knowledge Check', () => { state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; render(); }]];
        await page.evaluate(() => goto('day', 1)); await sleep(300);
        await page.evaluate(() => goto('day', 2)); await sleep(400);   // (from Day 1: "← Back to Day 1" stood over "← Back to roadmap")
        for (const [label, fn] of screens) {
            await page.evaluate(fn); await sleep(300);
            const b = await backs();
            if (b.length !== 1) fail(`F7. Day 2, ${label}: ${b.length} back buttons ${JSON.stringify(b)}`);
        }
        await page.evaluate(() => goto('tool', 'pdSetup1')); await sleep(400);
        await page.evaluate(() => goto('day', 1)); await sleep(400);
        await page.evaluate(() => { state.dayViewMode = 'slides'; render(); }); await sleep(300);
        const b = await backs(); if (b.length !== 1) fail(`F7. Day 1 from a Skill Builder: ${b.length} back buttons ${JSON.stringify(b)}`);
        await bothSizes(async () => { await page.evaluate(() => { state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; state.quizAnswers = {}; render(); }); await shot('kc-one-back'); });
    });

    // ---------- F6: the lab's way back ----------
    await section('F6', async () => {
        await page.evaluate(() => pdPracticeLab.open('pdSetup1', 0)); await sleep(600);
        const t = await page.evaluate(() => [...document.querySelectorAll('#app .wizard-nav button, #app .nav-progress')].map((b) => b.innerText.trim()));
        if (t.some((x) => /Progress/.test(x)) || !t.some((x) => /← Back to Day 1 lessons/.test(x))) fail(`F6. the lab's way back: ${JSON.stringify(t)}`);
        const last = await page.evaluate(() => { const L = (toolState.wizardLabels || []).length; return wizardNavHtml(L - 1); });
        if (/Progress/.test(last) || !/Back to Day 1 lessons/.test(last)) fail('F6. the lab\'s last part still says "Back to Progress"');
        await bothSizes(async () => { await shot('lab-way-back'); });
    });

    // ---------- F2: 🧰 All tools ----------
    await section('F2', async () => {
        await page.evaluate(() => goto('practice')); await sleep(400);
        await page.evaluate(() => goto('tools')); await sleep(500);
        let a = await at(); if (a.hash !== '#/tools') fail(`F2. 🧰 All tools has the address "${a.hash}"`);
        await page.reload(); await sleep(2500);
        a = await at(); if (a.view !== 'tools') fail(`F2. a reload on 🧰 All tools opened ${a.view}`);
        await page.goBack(); await sleep(900); a = await at(); if (a.view !== 'practice') fail(`F2. Back from 🧰 All tools: ${a.view} ${a.hash}`);
        await page.goForward(); await sleep(900); a = await at(); if (a.view !== 'tools') fail(`F2. Forward to 🧰 All tools: ${a.view} ${a.hash}`);
    });

    // ---------- F5: 🎲 Quick Practice ----------
    await section('F5', async () => {
        await page.evaluate(() => goto('practice')); await sleep(400);
        await page.evaluate(() => rpLaunchQuickPractice()); await sleep(1500);
        await page.goBack(); await sleep(900);
        let a = await at(); if (a.view !== 'practice') fail(`F5. Back from Quick Practice: ${a.view} ${a.hash}`);
        await page.goForward(); await sleep(1200);
        a = await at(); if (a.hash !== '#/crisisroleplay/quick') fail(`F5. Quick Practice → Back → Forward: ${a.hash}, not #/crisisroleplay/quick`);
        await page.goBack(); await sleep(900);
        a = await at(); if (a.view !== 'practice') fail(`F5. … → Back again: ${a.view} ${a.hash}, not 🧪 Practice`);
    });

    // ---------- F3: the trainer's assignment, flagged ----------
    await section('F3', async () => {
        await page.evaluate(() => { state.assignedRoleplay = { categoryId: 'client', topicId: 'wheresmycar', categoryLabel: 'Client', topicLabel: 'What Happens to My Car?', assignedAt: new Date().toISOString() }; goto('dashboard'); });
        await sleep(900);
        const d = await page.evaluate(() => { const f = document.querySelector('#app .rp-assigned-flag'); return f && f.offsetParent ? f.innerText.replace(/\s+/g, ' ') : ''; });
        if (!/Assigned by your trainer/.test(d) || !/What Happens to My Car/.test(d) || !/Start/.test(d)) fail(`F3. the Dashboard has no assignment flag: "${d}"`);
        if (!(await fits())) fail('F3. the Dashboard with the flag doesn\'t fit one screen at 1366×768');
        await bothSizes(async () => { await page.evaluate(() => goto('dashboard')); await sleep(600); await shot('dashboard-assigned'); });
        await page.click('#app .rp-assigned-flag'); await sleep(500);
        const h = await page.evaluate(() => [state.view, (state.rpHub || {}).step, (state.rpHub || {}).topicId, location.hash]);
        if (h[0] !== 'crisisroleplay' || h[1] !== 'mode' || h[2] !== 'wheresmycar') fail(`F3. Start on the flag opened ${JSON.stringify(h)}`);
        await page.evaluate(() => goto('practice')); await sleep(500);
        const p = await page.evaluate(() => { const f = document.querySelector('#app .rp-assigned-flag'); return f && f.offsetParent ? f.innerText.replace(/\s+/g, ' ') : ''; });
        if (!/Assigned by your trainer/.test(p) || !/What Happens to My Car/.test(p)) fail(`F3. 🧪 Practice has no assignment flag: "${p}"`);
        if (!(await fits())) fail('F3. 🧪 Practice with the flag doesn\'t fit one screen at 1366×768');
        await bothSizes(async () => { await page.evaluate(() => goto('practice')); await sleep(500); await shot('practice-assigned'); });
        await page.evaluate(() => { state.assignedRoleplay = null; goto('dashboard'); }); await sleep(700);
        if (await page.evaluate(() => !!document.querySelector('#app .rp-assigned-flag'))) fail('F3. the flag stays once the assignment is done');
        await page.evaluate(() => goto('practice')); await sleep(400);
        if (await page.evaluate(() => !!document.querySelector('#app .rp-assigned-flag'))) fail('F3. 🧪 Practice keeps the flag once the assignment is done');
    });

    // ---------- F8: from a Practice day, one back button ----------
    await section('F8', async () => {
        await openDays(page);   // (F7 left only Days 1–2 open)
        await page.evaluate(() => { goto('practice'); pxRoleplay('towyard', 'storagedispute'); }); await sleep(500);
        let b = await backs(); if (b.length !== 1 || !/Back to Practice · Day/.test(b[0])) fail(`F8. the mode step from Practice: ${JSON.stringify(b)}`);
        await bothSizes(async () => { await shot('mode-from-practice'); });
        await page.evaluate(() => rpSelectMode('guided')); await sleep(300);
        b = await backs(); if (b.length !== 1 || !/Back to Practice · Day/.test(b[0])) fail(`F8. the persona step from Practice: ${JSON.stringify(b)}`);
        await page.evaluate(() => { const b = [...document.querySelectorAll('#app [onclick*="rpLaunchRoleplay("]')].find((e) => e.offsetParent); if (b) b.click(); else throw new Error('no visible Start button on ' + location.hash); });
        await page.waitForFunction(() => state.rpSession && !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 }).catch(() => {}); await sleep(200);
        b = await backs(); if (b.length !== 1 || !/Back to Practice · Day/.test(b[0])) fail(`F8. the call from Practice: ${JSON.stringify(b)}`);
        await page.evaluate(() => rpExitToHub()); await sleep(300);
    });

    // ---------- F9: the 2-Part debrief ----------
    await section('F9', async () => {
        await page.evaluate(() => { state.rpFrom = null; pxRoleplay('adjuster', 'supplementdelay'); state.rpFrom = null; rpSelectMode('twopart'); }); await sleep(250);
        await page.evaluate(() => { const b = [...document.querySelectorAll('#app [onclick*="rpLaunchRoleplay("]')].find((e) => e.offsetParent); if (b) b.click(); else throw new Error('no visible Start button on ' + location.hash); });
        await page.waitForFunction(() => state.rpSession && !state.rpSession.chatHistory.some((m) => m.pending) && state.rpSession.chatHistory.length, null, { timeout: 15000 }).catch(() => {});
        await page.evaluate(() => { document.getElementById('rpChatInput').value = 'Derek, this is the PD Specialist at LSH on Angela Carter. The supplement has sat since 09/29.'; }); await page.press('#rpChatInput', 'Enter');
        await page.waitForFunction(() => !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
        await page.evaluate(() => rpAdvanceToPart2());
        await page.waitForFunction(() => (state.rpSession.rapidTasks || []).length, null, { timeout: 15000 });
        for (let i = 0; i < 4; i++) { await page.fill('#rpRapidInput', 'Call Crestline today, confirm in writing and text Angela the plan.'); await page.click('#app button:has-text("Next Task")'); await sleep(200); }
        await page.evaluate(() => rpEndDebrief());
        await page.waitForFunction(() => state.rpSession && state.rpSession.report && !state.rpSession.grading, null, { timeout: 20000 }).catch(() => fail('F9. no debrief came back'));
        await sleep(300);
        const v = await page.evaluate(() => { const c = document.querySelector('#app .rp-rapid-card'); const p = c && c.querySelector(':scope > p'), b = document.getElementById('rpEndBtn'); return { p: !!(p && p.offsetParent), b: !!(b && b.offsetParent), report: !!document.querySelector('#rpDebrief > *') }; });
        if (!v.report) fail('F9. the debrief isn\'t showing');
        if (v.p || v.b) fail(`F9. with the debrief showing, "Ready for feedback…" (${v.p}) and "Show My Debrief" (${v.b}) are still there`);
        await bothSizes(async () => { await shot('twopart-debrief'); });
        await page.evaluate(() => rpExitToHub()); await sleep(300);
    });

    // ---------- F4: the debrief note's bands ----------
    await section('F4', async () => {
        const n = await page.evaluate(() => [90, 84, 70, 69, 60, 59].map((x) => [x, mindsetNote(x)]));
        for (const [x, h] of n) {
            if (x >= 85 && h) fail(`F4. ${x}: a note over an Exemplary score`);
            if (x >= 70 && x < 85 && (!/Passed/.test(h) || /Not this way|Not yet/.test(h))) fail(`F4. a passing ${x} reads "${h.replace(/<[^>]+>/g, '')}"`);
            if (x < 70 && !/Not this way — yet|Not yet — not no/.test(h)) fail(`F4. ${x} (not passing) reads "${h.replace(/<[^>]+>/g, '')}"`);
        }
    });

    // ---------- F12: the assign toast ----------
    await section('F12', async () => {
        const t = await page.evaluate(async () => {
            const keep = { sg: window.sharedGet, ss: window.sharedSet, toast: window.toast }; let said = '';
            window.sharedGet = async () => ({ id: 'x', name: 'Tess Trainee' }); window.sharedSet = async () => true; window.toast = (m) => { said = m; };
            document.body.insertAdjacentHTML('beforeend', '<div id="c4f12"><select id="assignCategorySelect-x"><option value="client" selected>c</option></select><select id="assignTopicSelect-x"><option value="shouldItake" selected>t</option></select></div>');
            const topic = ROLEPLAY_CATEGORIES.find((c) => c.id === 'client').topics.find((x) => /“/.test(x.label)) || ROLEPLAY_CATEGORIES.find((c) => c.id === 'client').topics[0];
            document.querySelector('#assignTopicSelect-x option').value = topic.id;
            try { await assignRoleplayToTrainee('x'); } finally { Object.assign(window, { sharedGet: keep.sg, sharedSet: keep.ss, toast: keep.toast }); document.getElementById('c4f12').remove(); }
            return { said, label: topic.label };
        });
        if (!t.said) fail('F12. no toast');
        else if (/["“”]["“”]/.test(t.said) || (t.said.match(/["“”]/g) || []).length !== 2) fail(`F12. the toast reads ${t.said} (label ${t.label})`);
    });

    // ---------- F11: 💬 Your feedback at 390 px (a new trainee on a phone: the stars are drawn, as the crawler saw it) ----------
    await section('F11', async () => {
        const ph = await open(BASE, { last: 'Phonefour', w: 390, h: 844 });
        try {
            await ph.page.evaluate(() => goto('dashboard')); await ph.page.waitForTimeout(1200);
            const o = await ph.page.evaluate(() => { const c = document.querySelector('#app .cm-next-foot > .tfb-dash') || document.querySelector('#app .tfb-dash'); if (!c) return null; const r = c.getBoundingClientRect();
                return [...c.querySelectorAll('button')].filter((b) => b.offsetParent && b.innerText.trim().length > 2).map((b) => ({ t: b.innerText.trim(), over: Math.round(b.getBoundingClientRect().right - r.right) })); });
            if (!o) fail('F11. no 💬 Your feedback card');
            else o.forEach((b) => { if (b.over > 1) fail(`F11. at 390 px "${b.t}" runs ${b.over}px past its card`); });
            if (SHOTS) { await ph.page.evaluate(() => { const c = document.querySelector('#app .tfb-dash'); if (c) c.scrollIntoView({ block: 'center' }); }); await ph.page.waitForTimeout(400); await ph.page.screenshot({ path: `${SHOTS}/flow-feedback-390-390.png` }); }
            ph.failures.forEach((f) => fail('F11 (phone page): ' + f));
        } finally { await ph.browser.close(); }
    });

    // ---------- F10: the certificate signatories at 1366 ----------
    await section('F10', async () => {
        await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; openAdmin(); }); await sleep(2000);
        const tab = page.locator('#app main button:has-text("Trainee Audit & Settings")').first();
        if (await tab.count()) { await tab.click(); await sleep(1500); }
        for (let i = 0; i < 12 && !(await page.evaluate(() => { const e = document.getElementById('certGmTitle'); return !!(e && e.offsetParent); })); i++) {
            const nx = page.locator('#app button:has-text("Next ›")'); if (!(await nx.count())) break; await nx.click(); await sleep(400);
        }
        const r = await page.evaluate(() => { const e = document.getElementById('certGmTitle'), c = e && e.closest('.cert-settings'); if (!e || !e.offsetParent || !c) return null;
            return { over: Math.round(e.getBoundingClientRect().right - c.getBoundingClientRect().right), win: Math.round(e.getBoundingClientRect().right - innerWidth) }; });
        if (!r) fail('F10. couldn\'t find 🎓 Certificate signatories');
        else if (r.over > 0 || r.win > 0) fail(`F10. the GM's title box runs ${r.over}px past its card (${r.win}px past the window) at 1366`);
        if (SHOTS) { await page.evaluate(() => document.querySelector('.cert-settings').scrollIntoView({ block: 'start' })); await shot('cert-signatories'); }
        await page.evaluate(() => { state.isAdmin = false; goto('dashboard'); });
    });

    await finish(browser, failures, '🧭 QA crawl 4 flow test passed (the Knowledge Check and its result keep their place and answers, 🧰 All tools has an address, the assignment flagged on the Dashboard and Practice, the debrief note\'s bands, Quick Practice history, one way back on Day screens and Practice calls, the 2-Part debrief, the signatories and feedback wrap, one pair of quotes, the lab counted the same way).');
})().catch((e) => { console.error(e); process.exit(1); });
