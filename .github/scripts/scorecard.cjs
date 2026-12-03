// 🏅 Scorecards (Admin → 🏅 Scorecards; the standard js/lsh-scorecard.js with this course's js/pd-scorecard-setup.js) takes
// in every new trainee and every new batch by itself. Nothing is registered by hand: a trainee the LSH Training Portal
// signs in gets an approved trainee:<id> record (worker.js /api/auth/portal), and from then on they are on the Scorecard.
// Checked, as a trainer:
//   1. trainees registered in an existing batch and in a brand-new batch (its Batch ID typed in lower case with spaces
//      and dashes, and day-first) are each listed once, under B112826, and the new batch is in the picker once;
//   2. a trainee not yet approved, a rejected one and an archived one are not listed;
//   3. with the page open, a trainee who registers next is listed after LSHScorecard.reload() (the once-a-minute read),
//      with no refresh, and so is the Knowledge Check they then pass (their Day 1 score in 🏅 Scores);
//   4. a key the store lists with no record behind it (KV's list lags behind a delete) and an unreadable record never
//      stop a new trainee being taken in, on a background read or a first one;
//   5. a trainee's own 🏅 My Scorecard shows their row and their card, from the top bar;
//   6. Case Management's card features: 📐 the rubric profile, 📚 each day's progress, 💬 the trainer's feedback on a piece (scfb:<id>), which the trainee reads.
// Usage: node .github/scripts/scorecard.cjs [baseUrl] [admin.png] [mine.png]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const [SHOT_ADMIN, SHOT_MINE] = [process.argv[3] || '', process.argv[4] || ''];
const failures = []; const fail = (m) => failures.push(m);
const OLD = 'B092526', NEW = 'b 11-28-26', SHOW = 'B112826';   // an existing batch, and a new one (28 November 2026) as a trainee might type it
const T = (id, name, batch, extra) => Object.assign({ id, name, firstName: name.split(' ')[0], lastName: name.split(' ')[1], batch, registeredAt: new Date().toISOString(), approved: true }, extra || {});
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Nia', 'Seed', OLD);
    const now = new Date().toISOString();
    const seed = [
        T('ana-old--b092526', 'Ana Old', OLD, { dayProgress: { 1: { score: 80, done: true, history: [{ score: 60 }, { score: 80 }] } } }), T('bo-old--b092526', 'Bo Old', OLD),
        T('cal-new--b112826', 'Cal New', 'B281126'), T('dia-new--b112826', 'Dia New', NEW),
        T('eli-wait--b112826', 'Eli Wait', NEW, { approved: false }), T('fay-no--b112826', 'Fay No', NEW, { approved: false, rejected: true }),
        T('gus-gone--b112826', 'Gus Gone', NEW, { archived: true })
    ];
    await page.evaluate(async ([seed, now]) => {
        for (const r of seed) await sharedSet('trainee:' + r.id, r);
        // Ana's saved work: a Quick Check and a Skill Builder run with the grader's notes, and the Portal's grades
        const tool = relatedTools(1)[0];
        await sharedSet('progress:ana-old--b092526', { savedAt: now, data: {
            'quick-check-answers': { '1_0': { checked: true, correct: true }, '1_1': { checked: true, correct: false } },
            'practice-progress': tool ? { [tool.id]: { runs: 2, bestScore: 88, history: [{ score: 70 }, { score: 88 }] } } : {},
            'work-log': tool ? [{ kind: 'lab', dayId: 1, toolId: tool.id, label: tool.title, score: 88, tier: 'Executive Lead', at: now,
                strengths: ['Logged the date, time and place of loss exactly.'], gaps: ['Did not ask whether anyone was hurt.'], growth: ['Open with the injury question.'] }] : [] } });
        await sharedSet('simresults:ana-old--b092526', { best: { 'Email Workspace': { score: 84, count: 1 } } });
        await sharedSet('callsim:ana-old--b092526', { best: { 'line:Claim Setup': { score: 76, calls: 2, line: 'Claim Setup' } } });
    }, [seed, now]);
    const shown = async () => page.evaluate(() => LSHScorecard.rows().map(r => ({ id: r.id, name: r.name, batch: r.batch })));
    const want = (s, name, batch, L) => { const m = s.filter(r => r.name === name);
        if (m.length !== 1) return fail(`${L}: ${name} should be listed once on 🏅 Scorecards: ${m.length} time(s)`);
        if (batch && m[0].batch !== batch) fail(`${L}: ${name} should be under batch ${batch}: "${m[0].batch}"`); };

    // 1–2. the first read, as a trainer opens the page from the top bar
    await page.evaluate(() => { state.isAdmin = true; state.adminData = null; state.view = 'dashboard'; LSHScorecard.refresh(); render(); });
    if (!(await page.$('.topbar .nav-scorecard'))) fail('an admin should have 🏅 Scorecards in the top bar'); else await page.click('.topbar .nav-scorecard');
    // (Admin in the EA/PA layout, js/pd-admin-shell.js: the 🏅 Scorecard section, on its 🏅 Scorecards sub-tab)
    if (!(await page.evaluate(() => state.view === 'admin' && state.adminTab === 'scorecard' && state.scSub === 'cards'))) fail('🏅 Scorecards in the top bar should open Admin → 🏅 Scorecard → 🏅 Scorecards');
    if (!(await page.$('.eash-pill.on')) || !(await page.$('.eash-sub-b.on'))) fail('Admin → 🏅 Scorecard → 🏅 Scorecards should be shown as the section and sub-tab open');
    await page.waitForFunction(() => LSHScorecard.rows().some(r => r.name === 'Dia New'), null, { timeout: 30000 }).catch(() => fail('🏅 Scorecards never listed the trainees'));
    let s = await shown();
    want(s, 'Ana Old', OLD, 'first read'); want(s, 'Bo Old', OLD, 'first read'); want(s, 'Cal New', SHOW, 'first read'); want(s, 'Dia New', SHOW, 'first read');
    ['Eli Wait', 'Fay No', 'Gus Gone'].forEach(n => { if (s.some(r => r.name === n)) fail(`${n} (not approved, rejected or archived) should not be on 🏅 Scorecards`); });
    if (s.some(r => r.name === 'Nia Seed')) fail('Nia Seed (registered, not approved) should not be on 🏅 Scorecards');
    const picker = await page.evaluate(() => [...(document.querySelector('.lsc-admin .lsc-pick select') || { options: [] }).options].map(o => o.value));
    if (picker.filter(v => v === SHOW).length !== 1) fail(`the batch picker should offer the new batch ${SHOW} once (its spellings are one batch): ${JSON.stringify(picker)}`);
    // Ana's Day 1: the Knowledge Check, Quick Checks, the Skill Builder, the Call Sim line; Day 4: the Email Workspace
    const ana = await page.evaluate(() => { const r = LSHScorecard.rows().find(x => x.name === 'Ana Old'); return r && r.c; });
    const d1 = ana && ana.days.find(d => d.n === 1), d4 = ana && ana.days.find(d => d.n === 4);
    const piece = (d, n) => d && d.pieces.find(p => p.name.startsWith(n));
    if (!d1 || (piece(d1, 'Knowledge Check') || {}).score !== 80) fail(`Ana's Day 1 Knowledge Check should be 80%: ${JSON.stringify(d1 && d1.pieces.map(p => [p.name, p.score]))}`);
    if ((piece(d1, 'Quick Checks') || {}).score !== 50) fail("Ana's Day 1 Quick Checks should be 50%");
    if ((piece(d1, 'Call Sim') || {}).score !== 76) fail("Ana's Day 1 graded call on the Claim Setup line should be 76%");
    const sb = d1 && d1.pieces.find(p => p.score === 88);
    if (!sb || !/anyone was hurt/.test((sb.wrong || []).join(' '))) fail(`Ana's Skill Builder (88%) should carry the grader's notes: ${JSON.stringify(sb)}`);
    if (d1) { const sc = d1.pieces.filter(p => typeof p.score === 'number').map(p => p.score), a = Math.round(sc.reduce((x, y) => x + y, 0) / sc.length);
        if (d1.score !== a) fail(`Day 1's score should be the average of its graded pieces (${a}%): ${d1.score}`); }
    if ((piece(d4, 'Email Workspace') || {}).score !== 84) fail("Ana's Day 4 should carry the Email Workspace's 84%");
    if (!ana || ana.overall == null) fail("Ana's Overall should be the average of her days with a score");
    if (SHOT_ADMIN) { await page.evaluate(() => LSHScorecard.pick('ana-old--b092526')); await page.waitForTimeout(1500); await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: SHOT_ADMIN }); }

    // 3. with the page open: a new trainee registers, then passes Day 1's Knowledge Check
    await page.evaluate(async (r) => { await sharedSet('trainee:' + r.id, r); }, T('hal-late--b112826', 'Hal Late', NEW));
    await page.evaluate(() => LSHScorecard.reload());
    s = await shown(); want(s, 'Hal Late', SHOW, 'a trainee who registered with the page open');
    await page.evaluate(async () => { const k = 'trainee:hal-late--b112826', r = await sharedGet(k);
        r.dayProgress = { 1: { score: 90, done: true, date: new Date().toISOString(), history: [{ score: 90, passed: true }] } }; await sharedSet(k, r); });
    await page.evaluate(() => { LSHScorecard.batch(''); return LSHScorecard.reload(); });
    const cell = await page.evaluate(() => { const sec = document.querySelector('#lsc-scores'); if (!sec) return null;
        const hs = [...sec.querySelectorAll('thead tr.lsc-head th')].map(t => t.textContent.trim()), i = hs.indexOf('Day 1 %');
        const tr = [...sec.querySelectorAll('tbody tr')].find(x => /Hal Late/.test(x.cells[0].textContent)); return tr && i >= 0 ? tr.cells[i].innerText.trim() : null; });
    if (cell == null) fail("Hal Late's row should be in 🏅 Scores once they registered");
    else if (cell !== '90%') fail(`Hal Late's passed Knowledge Check should reach their Day 1 cell without a refresh: "${cell}"`);

    // 4. a key the store lists but can't give back, and an unreadable record: the rest are still taken in
    await page.evaluate(async () => {
        await sharedSet('trainee:zed-ghost--b112826', 'not a record');
        if (!window.__listLag) { window.__listLag = true; const __l = window.sharedList;
            window.sharedList = async (p) => { const k = await __l(p); return p === 'trainee:' ? k.concat(['trainee:gone-merged--b112826']) : k; }; }
        await sharedSet('trainee:ivy-next--b112826', { id: 'ivy-next--b112826', name: 'Ivy Next', firstName: 'Ivy', lastName: 'Next', batch: 'B112826', registeredAt: new Date().toISOString(), approved: true });
    });
    await page.evaluate(() => LSHScorecard.reload());   // one background read, awaited: no second chance
    s = await shown(); want(s, 'Ivy Next', SHOW, 'a background read with a listed key that has no record, and an unreadable one');
    if (s.some(r => /ghost|gone-merged/.test(r.id))) fail('an unreadable or missing record should not become a row');
    await page.evaluate(() => { LSHScorecard.refresh(); render(); });
    await page.waitForFunction(() => LSHScorecard.rows().some(r => r.name === 'Ivy Next'), null, { timeout: 30000 }).catch(() => {});
    s = await shown(); want(s, 'Ivy Next', SHOW, 'a first read with a listed key that has no record'); want(s, 'Ana Old', OLD, 'a first read with a listed key that has no record');
    // (the unreadable record goes again: the checks after this one share the test server's store)
    await page.evaluate(() => sharedDelete('trainee:zed-ghost--b112826'));

    // 5. a trainee's own page (Ana, signed in on her own device)
    // 6. Case Management's card features (the standard): 📐 the rubric profile, 📚 each day's progress line and 💬 the trainer's
    //    feedback on a graded piece, saved to scfb:<id> and shown to the trainee on their own 🏅 My Scorecard
    await page.evaluate(() => { state.isAdmin = true; LSHScorecard.pick('ana-old--b092526'); });
    await page.waitForFunction(() => document.querySelector('.lsc-admin .lsc-card .lsc-fb textarea'), null, { timeout: 15000 }).catch(() => fail("💬 a trainee's card should have a feedback box under each graded piece"));
    const card = await page.evaluate(() => ({ rub: [...document.querySelectorAll('.lsc-admin .lsc-card .lsc-rubric tbody tr')].map(t => t.innerText.replace(/\s+/g, ' ').trim()),
        line: (document.querySelector('.lsc-admin .lsc-card .lsc-dayline') || {}).innerText || '' }));
    if (card.rub.length !== 4 || !card.rub.some(t => /\d+%/.test(t))) fail(`📐 the card should show the rubric profile, its four dimensions with an average: ${JSON.stringify(card.rub)}`);
    if (!/Slides \d+ \/ \d+/.test(card.line) || !/graded piece/.test(card.line)) fail(`📚 each day should show its slides and its graded pieces done: "${card.line}"`);
    await page.evaluate(() => { const t = document.querySelector('.lsc-admin .lsc-card .lsc-fb textarea'); t.value = 'Great start: keep the notes tight.'; });
    await page.click('.lsc-admin .lsc-card .lsc-fb button');
    await page.waitForFunction(() => /Saved/.test((document.querySelector('.lsc-admin .lsc-card .lsc-fb-st') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => fail('💬 Save feedback never said Saved'));
    const savedFb = await page.evaluate(async () => (await sharedGetMany(['scfb:ana-old--b092526']))[0]);
    if (!savedFb || !Object.values(savedFb.pieces || {}).some(x => /keep the notes tight/.test(x.text))) fail(`💬 the feedback should be kept in scfb:<id>: ${JSON.stringify(savedFb)}`);
    const tp = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    tp.on('pageerror', e => fail(`trainee page error: ${e.message}`));
    await tp.goto(BASE, { waitUntil: 'load' }); await tp.waitForTimeout(800);
    await signIn(tp, 'Ana', 'Old', OLD);
    await tp.evaluate(async () => { const id = state.traineeId, r = (await sharedGet('trainee:' + id)) || {}; r.approved = true; await sharedSet('trainee:' + id, r);
        state.progress = Object.assign({}, state.progress, { 1: { score: 80, done: true, history: [{ score: 60 }, { score: 80 }] } }); state.view = 'dashboard'; render(); });
    await tp.waitForTimeout(1500);
    if (!(await tp.$('.topbar .nav-scorecard'))) fail('a trainee should have 🏅 My Scorecard in the top bar'); else await tp.click('.topbar .nav-scorecard');
    await tp.waitForFunction(() => document.querySelector('.lsc-mine #lsc-scores'), null, { timeout: 15000 }).catch(() => fail('🏅 My Scorecard never showed the trainee their scores'));
    const mine = await tp.evaluate(() => { const tr = document.querySelector('.lsc-mine #lsc-scores tbody tr'); return { row: tr ? tr.innerText : '', card: !!document.querySelector('.lsc-mine .lsc-card'), h: location.hash }; });
    // (signed in on her device, her saved work comes back: the same scores her trainer sees)
    if (d1 && !mine.row.includes(`\t${d1.score}%\t`)) fail(`🏅 My Scorecard should show the trainee's Day 1 score (${d1.score}%, as on the trainer's page): ${JSON.stringify(mine)}`);
    if (ana && !mine.row.includes(`\t${ana.overall}%\t`)) fail(`🏅 My Scorecard should show the trainee's Overall (${ana.overall}%): ${JSON.stringify(mine)}`);
    if (!mine.card) fail("🏅 My Scorecard should show the trainee's card");
    await tp.waitForFunction(() => /keep the notes tight/.test((document.querySelector('.lsc-mine .lsc-fb-read') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
    const mineFb = await tp.evaluate(() => ({ fb: (document.querySelector('.lsc-mine .lsc-fb-read') || {}).innerText || '', box: !!document.querySelector('.lsc-mine .lsc-fb textarea'), rub: !!document.querySelector('.lsc-mine .lsc-rubric') }));
    if (!/From your trainer/.test(mineFb.fb) || !/keep the notes tight/.test(mineFb.fb)) fail(`💬 the trainee should read their trainer's feedback under the piece: ${JSON.stringify(mineFb)}`);
    if (mineFb.box) fail('💬 a trainee should have no feedback box to write in');
    if (!mineFb.rub) fail("📐 the trainee's own card should show their rubric profile");
    if (SHOT_MINE) { await tp.waitForTimeout(1500); await tp.evaluate(() => window.scrollTo(0, 0)); await tp.screenshot({ path: SHOT_MINE }); }

    await browser.close();
    if (failures.length) { console.log(failures.length + ' problem(s):'); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`🏅 Scorecards took in every new trainee by itself: an existing batch and a new one (typed "${NEW}" and day-first B281126, shown ${SHOW}, in the picker once), nobody unapproved, rejected or archived, a trainee who registered with the page open and the Knowledge Check they then passed, and the rest of the store past a missing and an unreadable record; a trainee sees their own on 🏅 My Scorecard.`);
})().catch(e => { console.error(e); process.exit(1); });
