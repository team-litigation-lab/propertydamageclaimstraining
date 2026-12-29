// 🧭 QA crawl 3 (flow / UX), approved "Fix all the crawler findings":
//   P1  Admin → 🏅 Scorecards → 👥 Trainees & Actions: View Detail opens the trainee, the audit strips load;
//   P2  a graded Live Roleplay counts toward its Practice plan day (not the day the trainee is on);
//   P3  the Scorecard key says how the day's score is worked out (the average of the scored pieces);
//   P4  a Practice Lab reloaded on activity 3 comes back on activity 3;
//   P5  the 2-Part Challenge debrief scrolls in its box at 1366×768 (no PAGE 1 OF 2);
//   P6  the 🔥 hub and its deep links keep a locked day's situations locked for a trainee (🔒 + the day); a trainer's
//       assignment, a trainer and 👁 Trainee view open them;
//   P7  below the 70 pass mark the debrief tier reads not-yet-passing, "Specialist" not "Assistant", the trainer's
//       category averages are coloured on 85 / 70;
//   P9  the mode step from a Practice day has one back button and the "You place the call / They call you" line;
//   P10 🎲 Quick Practice has its own address and a reload comes back to Quick Practice;
//   P11 a typed hub address, then a call: one back button (← All Roleplays), not "← Back to Dashboard" too;
//   P12 👁 Trainee view's top bar is a trainee's (🏅 My Scorecard; Claim File before Tasks);
//   P13 the 2-Part screen has Restart, a call left while it is graded is saved once, "🔥 Live Roleplay" (no "Dashboard");
//   P14 every day card on the dashboard shows its topic line (Day 2 and Day 5 too);
//   P15 a locked day's address is replaced by the page shown (#/dashboard);
//   P16 Knowledge Check gate → ▶ Start (lab) → browser Back returns to the gate.
// SHOTS=<dir> saves screenshots of the changed screens at 1366×768 (and 1920×1080 where the layout changed).
// Usage: node .github/scripts/crawl3-flow.cjs http://localhost:8787/
const fs = require('fs');
const path = require('path');
const { open, finish } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const SHOTS = process.env.SHOTS || '';
const ROOT = path.join(__dirname, '..', '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
(async () => {
    const { browser, page, ai, failures, fail } = await open(BASE, { last: 'Crawlflow', w: 1366, h: 768 });
    const sleep = (ms) => page.waitForTimeout(ms);
    const shot = async (name) => { if (!SHOTS) return; await sleep(350); await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize().width}.png` }); };
    const both = async (name, again) => {   // 1366×768, then 1920×1080 (again() redraws the screen), back to 1366×768
        if (!SHOTS) return;
        await shot(name); await page.setViewportSize({ width: 1920, height: 1080 }); await sleep(300); if (again) await again(); await shot(name);
        await page.setViewportSize({ width: 1366, height: 768 }); await sleep(300); if (again) await again();
    };
    const visibleText = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent.trim().replace(/\s+/g, ' ')), sel);
    const settled = () => page.waitForFunction(() => state.rpSession && !state.rpSession.chatHistory.some((m) => m.pending) && state.rpSession.chatHistory.length, null, { timeout: 15000 }).catch(() => {});
    const debriefed = () => page.waitForFunction(() => { const d = document.getElementById('rpDebrief'); return d && /\d|Couldn't|couldn't/.test(d.innerText) && !/Reviewing/.test(d.innerText); }, null, { timeout: 20000 }).catch(() => fail('timed out waiting for the debrief'));
    const say = async (t) => { await page.fill('#rpChatInput', t); await page.press('#rpChatInput', 'Enter'); await settled(); await sleep(100); };

    // ---------- P15: a locked day's address ----------
    await page.goto(BASE.replace(/\/?$/, '/') + '#/day/2', { waitUntil: 'load' }); await sleep(2500);
    const p15 = await page.evaluate(() => ({ v: state.view, h: location.hash }));
    if (p15.v === 'day') fail('P15: a Day 1 trainee opened locked Day 2 from its address');
    if (p15.h === '#/day/2') fail(`P15: the ${p15.v} page shows under the locked day's address #/day/2`);

    // ---------- P14: every day card's topic line ----------
    await page.evaluate(() => goto('dashboard')); await sleep(900);
    const themes = async () => page.evaluate(() => [...document.querySelectorAll('main.main-dash .module-card')].map((c) => { const t = c.querySelector('.module-theme'); return !!(t && t.offsetParent && getComputedStyle(t).display !== 'none' && t.getBoundingClientRect().height > 8); }));
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
        await page.setViewportSize({ width: w, height: h }); await sleep(500);
        const th = await themes();
        if (th.length !== 5) fail(`P14: ${th.length} day cards at ${w}×${h}`);
        th.forEach((ok, i) => { if (!ok) fail(`P14: Day ${i + 1}'s card shows no topic line at ${w}×${h}`); });
    }
    await page.setViewportSize({ width: 1366, height: 768 }); await sleep(300);
    await both('dashboard');

    // ---------- P6: the hub and deep links respect day locks ----------
    await page.evaluate(() => { state.rpFrom = null; goto('crisisroleplay'); rpSelectCategory('adjuster'); }); await sleep(400);
    const cards = await page.evaluate(() => [...document.querySelectorAll('#app .rp-topic-card')].map((c) => ({ t: c.innerText.replace(/\s+/g, ' '), locked: c.classList.contains('rp-locked'), on: c.getAttribute('onclick') })));
    const stall = cards.find((c) => /rpSelectTopic\('liabilitystall'\)/.test(c.on || '')), rs = cards.find((c) => /rpSelectTopic\('recordedstatement'\)/.test(c.on || ''));
    if (!stall || !stall.locked || !/🔒/.test(stall.t) || !/Opens on Day 2/.test(stall.t)) fail(`P6: a Day 2 situation is not shown locked with its day on the hub (${stall && stall.t})`);
    if (!rs || rs.locked) fail('P6: a Day 1 situation is shown locked');
    await shot('hub-locked');
    await page.evaluate(() => rpSelectTopic('liabilitystall')); await sleep(300);
    if (await page.evaluate(() => state.rpHub.step !== 'topic' || !!document.querySelector('#app [onclick*="rpSelectMode("]'))) fail('P6: a locked situation can be picked on the hub');
    // a deep link to a locked call: the hub, with a note
    await page.evaluate(() => { location.hash = '#/crisisroleplay/adjuster/liabilitystall/guided/call'; }); await sleep(700);
    const dl = await page.evaluate(() => ({ v: state.view, step: state.rpHub && state.rpHub.step, launch: !!document.querySelector('#app [onclick*="rpLaunchRoleplay("]'), note: (document.querySelector('#app .rp-lock-note') || {}).textContent || '' }));
    if (dl.v !== 'crisisroleplay' || dl.launch || dl.step === 'persona') fail(`P6: a deep link opens a locked situation's call (${JSON.stringify(dl)})`);
    if (!/opens on Day 2/.test(dl.note)) fail(`P6: a deep link to a locked situation gives no note (${dl.note})`);
    await shot('hub-deeplink-locked');
    if (await page.evaluate(() => { state.rpHub = { step: 'persona', categoryId: 'adjuster', topicId: 'liabilitystall', modeId: 'guided' }; rpLaunchRoleplay(null); return !!state.rpSession && state.view === 'openroleplay'; })) fail('P6: rpLaunchRoleplay starts a locked situation');
    await page.evaluate(() => { if (state.view === 'openroleplay') rpExitToHub(); });
    // a trainer's assignment opens even on a locked day
    await page.evaluate(() => { state.assignedRoleplay = { categoryId: 'adjuster', topicId: 'liabilitystall', categoryLabel: 'Adjuster', topicLabel: 'Liability stall', assignedAt: new Date().toISOString() }; goto('crisisroleplay'); rpSelectCategory('adjuster'); }); await sleep(300);
    if (await page.evaluate(() => !!document.querySelector('#app .rp-topic-card.rp-locked[onclick*="liabilitystall"]'))) fail('P6: the trainer\'s assignment is shown locked');

    // ---------- P2: a graded call counts toward its plan day ----------
    await page.evaluate(() => { state.rpHub = { step: 'persona', categoryId: 'adjuster', topicId: 'liabilitystall', modeId: 'guided' }; goto('crisisroleplay'); }); await sleep(300);
    await page.click('#app [onclick*="rpLaunchRoleplay("]'); await settled();
    await say('Hi Derek, this is the PD Specialist at LSH calling about Angela Carter\'s claim.');
    const wl0 = await page.evaluate(() => (state.workLog || []).length);
    await page.evaluate(() => rpEndDebrief()); await debriefed(); await sleep(400);
    const w2 = await page.evaluate((n) => (state.workLog || []).slice(n).filter((e) => e.kind === 'roleplay'), wl0);
    if (w2.length !== 1) fail(`P2: ${w2.length} roleplay work-log entries for one call`);
    else if (w2[0].dayId !== 2) fail(`P2: a Day 2 call was logged to Day ${w2[0].dayId} (the day the trainee is on), not its plan day 2`);
    await page.evaluate(() => { state.assignedRoleplay = null; rpExitToHub(); }); await sleep(300);

    // ---------- P9: the mode step from a Practice day ----------
    await page.evaluate(() => goto('practice')); await sleep(500);
    await page.evaluate(() => pxRoleplay('adjuster', 'recordedstatement')); await sleep(500);
    // (every back button counts, not only "Back to Practice" — QA crawl 4 flow: "← Tow Yards" stood beside it)
    const backs = (await visibleText('#app button, #app a')).filter((t) => /^←|\bBack\b/.test(t.trim()));
    if (backs.length !== 1 || !/Back to Practice/.test(backs[0] || '')) fail(`P9: the mode step from a Practice day shows ${backs.length} back buttons (${backs.join(' / ')})`);
    if (!(await visibleText('#app .rp-topic-who')).some((t) => /You place the call|They call you/.test(t))) fail('P9: the mode step has no "You place the call / They call you" line');
    await both('mode-from-practice', () => page.evaluate(() => render()));

    // ---------- P11: a typed hub address, then a call ----------
    await page.evaluate(() => { state.rpFrom = null; goto('dashboard'); }); await sleep(400);
    await page.evaluate(() => { location.hash = '#/crisisroleplay/client/wheresmycar/guided'; }); await sleep(800);
    await page.click('#app [onclick*="rpLaunchRoleplay("]'); await settled(); await sleep(300);
    const cb = (await visibleText('#app button, #app a, #navBackSlot button, #navBackSlot a')).filter((t) => /^←|&larr;/.test(t));
    if (cb.some((t) => /Back to Dashboard/.test(t))) fail(`P11: the call shows "← Back to Dashboard" as well (${cb.join(' / ')})`);
    if (cb.filter((t) => /All Roleplays/.test(t)).length !== 1) fail(`P11: the call doesn't show one "← All Roleplays" (${cb.join(' / ')})`);
    await page.evaluate(() => rpExitToHub()); await sleep(300);

    // ---------- P10: Quick Practice's own address ----------
    await page.evaluate(() => rpLaunchQuickPractice()); await settled(); await sleep(300);
    const qh = await page.evaluate(() => location.hash);
    if (!/^#\/crisisroleplay\/quick/.test(qh)) fail(`P10: a Quick Practice call's address is ${qh}, a graded call's`);
    await page.reload({ waitUntil: 'load' }); await sleep(2500);
    const qr = await page.evaluate(() => ({ v: state.view, step: state.rpHub && state.rpHub.step, hi: !!document.querySelector('#app .rp-quick-back'), persona: !!document.querySelector('#app [onclick*="rpLaunchRoleplay("]') }));
    if (qr.v !== 'crisisroleplay' || qr.persona || !qr.hi) fail(`P10: a reload of a Quick Practice call doesn't come back to Quick Practice (${JSON.stringify(qr)})`);
    await shot('quick-after-reload');

    // ---------- P13 + P5: the 2-Part Challenge ----------
    await page.evaluate(() => { state.rpFrom = null; state.rpHub = { step: 'persona', categoryId: 'client', topicId: 'wheresmycar', modeId: 'twopart' }; goto('crisisroleplay'); }); await sleep(400);
    await page.click('#app [onclick*="rpLaunchRoleplay("]'); await settled();
    await say('Hi Angela, this is the PD Specialist at LSH. Your car is at A-1 Metro Towing.');
    await page.click('#app button:has-text("Part 2")'); await sleep(1200);
    if (!(await visibleText('#app button')).some((t) => /Restart/.test(t))) fail('P13: the 2-Part screen (Part 2) has no Restart');
    await both('twopart-part2');
    for (let i = 0; i < 4; i++) {
        await page.fill('#app textarea >> nth=0', `Task ${i + 1}: I'll log it in CaseWorX and call back by 3 PM.`).catch(() => {});
        const nx = page.locator('#app button:has-text("Next Task"), #app button:has-text("Finish")').first();
        if (await nx.count()) await nx.click().catch(() => {}); await sleep(500);
    }
    if (!(await visibleText('#app button')).some((t) => /Restart/.test(t))) fail('P13: the 2-Part screen (all tasks done) has no Restart');
    const h0 = await page.evaluate(() => (state.roleplayHistory || []).length), wl1 = await page.evaluate(() => (state.workLog || []).length);
    await page.click('#app button:has-text("Full-Session Debrief")'); await debriefed(); await sleep(600);
    const pg = await page.evaluate(() => { const p = window.pdPager && window.pdPager.state; return { pages: p && p.on ? p.starts.length : 1, txt: /PAGE \d+ OF \d+/i.test(document.body.innerText) }; });
    if (pg.pages > 1 || pg.txt) fail(`P5: the 2-Part debrief is split into pages at 1366×768 (${JSON.stringify(pg)})`);
    const sc = await page.evaluate(() => { const c = document.querySelector('#app .rp-rapid .rp-call-card, #app .rp-rapid-card'); const m = document.querySelector('#app > main'); return { box: !!c && c.scrollHeight > c.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(c).overflowY), win: document.documentElement.scrollHeight - innerHeight, main: m ? m.scrollHeight - m.clientHeight : 0 }; });
    if (sc.win > 2 || (!sc.box && sc.main > 2)) fail(`P5: the 2-Part debrief doesn't scroll inside its box (${JSON.stringify(sc)})`);
    await both('twopart-debrief');
    if ((await page.evaluate(() => (state.roleplayHistory || []).length)) - h0 !== 1) fail('P13: the 2-Part debrief didn\'t save one score');
    // a call left while it is being graded: saved once
    await page.evaluate(() => rpRestart()); await settled();
    await say('Hi Angela, this is the PD Specialist at LSH again.');
    const h1 = await page.evaluate(() => (state.roleplayHistory || []).length), wl2 = await page.evaluate(() => (state.workLog || []).filter((e) => e.kind === 'roleplay').length);
    await page.evaluate(() => { rpEndDebrief(); rpEndDebrief(); goto('dashboard'); }); await sleep(2500);
    const h2 = await page.evaluate(() => (state.roleplayHistory || []).length), wl3 = await page.evaluate(() => (state.workLog || []).filter((e) => e.kind === 'roleplay').length);
    if (h2 - h1 !== 1 || wl3 - wl2 !== 1) fail(`P13: a call left while it was graded saved ${h2 - h1} score(s) and ${wl3 - wl2} work-log entries (expected one each)`);
    if (/Live Roleplay Dashboard/.test(src('index.html'))) fail('P13: the trainer\'s note still says "Live Roleplay Dashboard"');

    // ---------- P7: tiers on the 70 pass mark ----------
    const tiers = await page.evaluate(() => [55, 62, 67, 69, 70, 84, 85].map((n) => [n, gradeTierFor(n), GRADE_TIER_COLOR[gradeTierFor(n)]]));
    for (const [n, t, c] of tiers) {
        if (/Assistant/.test(t)) fail(`P7: the tier for ${n}% says "Assistant" (${t})`);
        if (n < 70 && (/Proficient|Executive/.test(t) || c !== 'var(--danger)')) fail(`P7: ${n}% (below the 70 pass mark) reads "${t}" in ${c}`);
        if (n >= 70 && n < 85 && (!/Specialist/.test(t) || c === 'var(--danger)')) fail(`P7: ${n}% (a pass) reads "${t}" in ${c}`);
    }
    const col = await page.evaluate(() => {
        const rec = { id: 'x', roleplayHistory: [{ categoryId: 'client', categoryLabel: 'Client', topicId: 'wheresmycar', score: 90 }, { categoryId: 'adjuster', categoryLabel: 'Adjuster', topicId: 'recordedstatement', score: 75 }, { categoryId: 'towyard', categoryLabel: 'Tow', topicId: 'findthecar', score: 60 }] };
        const d = document.createElement('div'); d.innerHTML = renderAdminRoleplayPanel(rec);
        const out = {}; d.querySelectorAll('div[style*="font-size:15px"]').forEach((e) => { out[e.textContent.trim()] = e.style.color || e.getAttribute('style'); }); return out;
    });
    if (!/success/.test(col['90%'] || '')) fail(`P7: a trainer's 90% category average is not green (${col['90%']})`);
    if (!/orange|amber/.test(col['75%'] || '')) fail(`P7: a trainer's 75% category average is not amber (${col['75%']})`);
    if (!/danger/.test(col['60%'] || '')) fail(`P7: a trainer's 60% category average is not red (${col['60%']})`);

    // ---------- P3: the Scorecard key ----------
    await page.evaluate(() => goto('scorecard')); await sleep(2500);
    const key = await page.evaluate(() => (document.querySelector('#app > main') || document.body).innerText);
    if (/one not done counts as 0/.test(key)) fail('P3: the Scorecard key says a piece not done counts as 0 (the day averages its scored pieces)');
    if (!/average of the day's scored pieces/.test(key)) fail('P3: the Scorecard key doesn\'t say the day averages its scored pieces');

    // ---------- P4: a Practice Lab reloaded on activity 3 ----------
    const lab = await page.evaluate(() => { const L = pdPracticeLab.labLeft(1); return L.t ? L.t.id : null; });
    if (!lab) fail('P4: no Day 1 Practice Lab');
    else {
        await page.evaluate((t) => pdPracticeLab.open(t, 2), lab); await sleep(800);
        await page.reload({ waitUntil: 'load' }); await sleep(2500);
        const wi = await page.evaluate(() => ({ v: state.view, i: typeof toolState !== 'undefined' ? toolState.wizardIndex : null }));
        if (wi.v !== 'tool' || wi.i !== 2) fail(`P4: a Practice Lab reloaded on activity 3 came back on ${JSON.stringify(wi)}`);
    }

    // ---------- P16: KC gate → ▶ Start → Back ----------
    await page.evaluate(() => goto('dashboard')); await sleep(400);
    await page.evaluate(() => pdPracticeLab.toKC(1)); await sleep(600);
    if (!(await page.locator('#app .pdr-gate').count())) fail('P16: no Knowledge Check gate for Day 1');
    else {
        await page.click('#app .pdr-list button >> nth=0'); await sleep(1000);
        await page.goBack(); await sleep(900);
        const g = await page.evaluate(() => ({ v: state.view, mode: state.dayViewMode, gate: !!document.querySelector('#app .pdr-gate') }));
        if (g.v !== 'day' || g.mode !== 'knowledgeCheck' || !g.gate) fail(`P16: Back from the lab opened at the gate lands on ${JSON.stringify(g)}, not the gate`);
    }

    // ---------- P1 + P12: the trainer ----------
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; state.adminTab = 'scorecards'; goto('admin'); }); await sleep(2500);
    const tab = page.locator('#app button:has-text("Trainees & Actions")').first();
    if (!(await tab.count())) fail('P1: no 👥 Trainees & Actions tab under 🏅 Scorecards');
    else {
        await tab.click(); await sleep(3000);
        const loading = await page.evaluate(() => [...document.querySelectorAll('#app .audit-strip.loading')].filter((e) => e.offsetParent).length);
        if (loading) fail(`P1: ${loading} audit strip(s) still read "Loading exact progress…"`);
        await shot('admin-people');
        const vd = await page.evaluate(() => { const b = [...document.querySelectorAll('#app .audit-row button')].find((x) => /View Detail/.test(x.textContent)); if (!b) return false; b.click(); return true; });
        if (!vd) fail('P1: no View Detail button on 👥 Trainees & Actions');
        else {
            await sleep(2500);
            if (!(await page.locator('select[id^="assignCategorySelect-"]').count())) fail('P1: View Detail on 👥 Trainees & Actions does nothing (no trainee detail)');
            await shot('admin-people-detail');
        }
    }
    await page.evaluate(() => { state.isAdmin = false; state.adminPreview = true; goto('dashboard'); }); await sleep(1200);
    const bar = await page.evaluate(() => [...document.querySelectorAll('.topbar .nav > *')].filter((b) => !b.hidden && b.offsetParent).map((b) => ({ t: b.textContent.trim().replace(/\s+/g, ' '), x: b.getBoundingClientRect().left })).sort((a, b) => a.x - b.x).map((b) => b.t));
    if (!bar.some((t) => /My Scorecard/.test(t))) fail(`P12: 👁 Trainee view's top bar has no 🏅 My Scorecard (${bar.join(' | ')})`);
    const ci = bar.findIndex((t) => /Claim File/.test(t)), ti = bar.findIndex((t) => /Tasks/.test(t));
    if (ci < 0 || ti < 0 || ci > ti) fail(`P12: 👁 Trainee view's top bar doesn't put Claim File before Tasks (${bar.join(' | ')})`);
    const rows = await page.evaluate(() => new Set([...document.querySelectorAll('.topbar .nav > *')].filter((c) => !c.hidden && c.offsetParent).map((c) => Math.round(c.getBoundingClientRect().top))).size);
    if (rows !== 1) fail(`P12: 👁 Trainee view's top bar wraps onto ${rows} rows at 1366×768`);
    await both('trainee-view-topbar');
    // a trainer (and 👁 Trainee view) opens every situation
    await page.evaluate(() => { goto('crisisroleplay'); rpSelectCategory('adjuster'); }); await sleep(300);
    if (await page.evaluate(() => document.querySelectorAll('#app .rp-topic-card.rp-locked').length)) fail('P6: 👁 Trainee view shows locked situations');
    await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; goto('crisisroleplay'); rpSelectCategory('adjuster'); }); await sleep(300);
    if (await page.evaluate(() => document.querySelectorAll('#app .rp-topic-card.rp-locked').length)) fail('P6: a trainer sees locked situations');

    await finish(browser, failures, 'crawl3-flow: P1–P16 (except P8, in crawl3-fixes) hold');
})();
