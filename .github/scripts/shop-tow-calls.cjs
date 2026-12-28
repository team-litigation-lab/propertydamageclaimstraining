// 🔧 Body shop and 🚛 tow yard calls (index.html ROLEPLAY_CATEGORIES / ROLEPLAY_PERSONAS, js/pd-practice.js PLAN):
//   1. the five caller categories exist (client, adjusters, body shops, tow yards, rentals & lenders), each with its
//      persona, and every topic is played by the persona that fits it (no shop topic played by the adjuster);
//   2. every topic id that saved progress or a trainer's assignment may name still resolves (old ones in their old
//      category id too: storagedispute was in "vendors", now in "towyard");
//   3. a body shop call and a tow yard call: the hub offers the fitting caller, and the AI request carries the role
//      (the shop / the dispatcher), the case facts (Riverside Collision, A-1 Metro, the claim number, $65 a day) and,
//      at the debrief, what this kind of call must get right (authorization, direction to pay, storage);
//   4. every day's Practice Lab lists its calls, and over the week a trainee practices client, adjuster, body shop and
//      tow yard calls; the roleplays are practice, never a graded part of the lab (they don't hold the next day);
//   5. 🎲 Quick Practice gives every topic in its pool the persona that fits it.
// SHOTS=<dir> also saves screenshots (the hub, each new category, a live call with each new persona, each day's
// Practice Lab) at 1366×768 and 1920×1080.
// Usage: node .github/scripts/shop-tow-calls.cjs http://localhost:8787/
const { open, finish, openDays } = require('./ai-stub.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const SHOTS = process.env.SHOTS || '';
(async () => {
    const { browser, page, ai, failures, fail } = await open(BASE, { last: 'Shoptow', w: 1366, h: 768 });
    await openDays(page);   // (its calls run on every day: a Day 1 trainee's 🔥 hub keeps Days 2–5 locked)

    // 1 + 2. categories, personas, ids
    const cat = await page.evaluate(() => ({
        cats: ROLEPLAY_CATEGORIES.map((c) => ({ id: c.id, label: c.label, persona: c.persona, focus: !!c.focus, topics: c.topics.map((t) => ({ id: t.id, who: (rpPersonaFor(c, t) || {}).id })) })),
        personas: ROLEPLAY_PERSONAS.map((p) => p.id),
        old: [['vendors', 'storagedispute'], ['vendors', 'shopsteering'], ['vendors', 'rentalcounter'], ['vendors', 'lienholder'], ['client', 'wheresmycar'], ['client', 'rentalends'], ['client', 'shouldtakeit'], ['client', 'upsidedown'], ['client', 'deductible'],
            ['adjuster', 'liabilitystall'], ['adjuster', 'recordedstatement'], ['adjuster', 'takeitorleaveit'], ['adjuster', 'supplementdelay'], ['adjuster', 'releaseallclaims']]
            .map(([c, t]) => { const f = rpFindTopic(t, c); return { t, ok: !!(f && f.topic.id === t) }; })
    }));
    const want = { client: 'client', adjuster: 'adjuster', bodyshop: 'bodyshop', towyard: 'towyard', vendors: 'vendor' };
    Object.keys(want).forEach((id) => { if (!cat.cats.some((c) => c.id === id)) fail(`1. no "${id}" category`); });
    ['adjuster', 'client', 'bodyshop', 'towyard', 'vendor'].forEach((p) => { if (!cat.personas.includes(p)) fail(`1. no "${p}" persona`); });
    const ids = new Set();
    cat.cats.forEach((c) => {
        if (!c.focus) fail(`1. ${c.id} has no debrief focus`);
        c.topics.forEach((t) => { if (ids.has(t.id)) fail(`1. topic id ${t.id} twice`); ids.add(t.id); if (t.who !== want[c.id]) fail(`1. ${c.id}/${t.id} is played by ${t.who}, not ${want[c.id]}`); });
    });
    const shop = cat.cats.find((c) => c.id === 'bodyshop'), tow = cat.cats.find((c) => c.id === 'towyard');
    if (shop && shop.topics.length < 4) fail(`1. Body Shops has ${shop.topics.length} situations`);
    if (tow && tow.topics.length < 4) fail(`1. Tow Yards has ${tow.topics.length} situations`);
    if (tow && !tow.topics.some((t) => t.id === 'storagedispute')) fail('1. storagedispute is not under Tow Yards');
    cat.old.forEach((o) => { if (!o.ok) fail(`2. the saved topic id ${o.t} no longer resolves`); });
    // an assignment saved with the old category still opens its topic
    const asg = await page.evaluate(async () => {
        state.assignedRoleplay = { categoryId: 'vendors', topicId: 'storagedispute', topicLabel: 'x' }; state.rpHub = { step: 'category' }; goto('crisisroleplay'); rpStartAssigned(); await new Promise((r) => setTimeout(r, 150));
        const r = { cat: state.rpHub.categoryId, h: (document.querySelector('#app > main h2') || {}).textContent || '' }; state.assignedRoleplay = null; return r;
    });
    if (asg.cat !== 'towyard' || !/Tow Yard Won't Release/.test(asg.h)) fail(`2. an old assignment (vendors/storagedispute) opens ${asg.cat}: "${asg.h}"`);

    const shot = async (name) => { if (!SHOTS) return; await page.waitForTimeout(350); await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize().width}.png` }); };
    const fits = async (name) => {
        const o = await page.evaluate(() => { const m = document.querySelector('#app > main'), se = document.scrollingElement; return { win: se.scrollHeight - innerHeight, main: m ? m.scrollHeight - m.clientHeight : 0, pager: !!(window.pdPager && window.pdPager.state && window.pdPager.state.on && window.pdPager.state.starts.length > 1) }; });
        if (o.win > 2) fail(`5. ${name} at ${page.viewportSize().width}px: the window scrolls ${o.win}px`);
        if (o.pager) fail(`5. ${name} at ${page.viewportSize().width}px: turns into pages, not one screen`);
        else if (o.main > 2) fail(`5. ${name} at ${page.viewportSize().width}px: ${o.main}px below the fold`);
    };

    // 3. a body shop call and a tow yard call reach the AI in character, with the case's facts
    const call = async (c, t, persona, facts) => {
        await page.evaluate(([c, t]) => { pxRoleplay(c, t); rpSelectMode('guided'); }, [c, t]); await page.waitForTimeout(250);
        const offered = await page.evaluate(() => [...document.querySelectorAll('#app [onclick*="rpLaunchRoleplay("]')].map((b) => b.getAttribute('onclick').match(/'(\w+)'/)[1]));
        if (offered.join() !== persona) fail(`3. ${t}: the hub offers ${offered.join(', ')} as the caller, not ${persona}`);
        ai.calls.length = 0;
        await page.click(`#app [onclick*="rpLaunchRoleplay('${persona}')"]`);
        await page.waitForFunction(() => state.rpSession && state.rpSession.chatHistory.length && !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
        await page.fill('#rpChatInput', 'This is the PD Specialist at LSH on Angela Carter, Crestline claim CMI-26-0918-4471. What do you need from us, and by when?');
        await page.press('#rpChatInput', 'Enter');
        await page.waitForFunction(() => !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
        const sys = ai.calls.join('\n');
        facts.forEach((f) => { if (!f.test(sys)) fail(`3. ${t}: the caller's prompt lacks ${f}`); });
        await shot(`call-${persona}`);   // (a live call fits one screen: call-fixes.cjs checks it)
        let graded = '';
        ai.reply = (p) => { if (/automated evaluator/.test(p)) graded = p; return null; };
        await page.evaluate(() => rpEndDebrief());
        await page.waitForFunction(() => /\d/.test((document.getElementById('rpDebrief') || {}).innerText || ''), null, { timeout: 15000 });
        ai.reply = null;
        return graded;
    };
    let g = await call('bodyshop', 'teardownsupplement', 'bodyshop', [/BODY SHOP/, /Body Shop Estimator/, /Riverside Collision/, /15,379\.65/, /CMI-26-0918-4471/]);
    if (!/direction to pay/i.test(g) || !/never authorizes repairs or payment/i.test(g)) fail('3. the body shop debrief does not grade authorization / direction to pay');
    // (storagedispute is a different client's car, Keisha Grant's: the caller is told it is NOT about Angela — call-fixes.cjs)
    g = await call('vendors', 'storagedispute', 'towyard', [/TOW YARD DISPATCHER/, /A-1 Metro Towing/, /\$65 a day/, /Keisha Grant/, /NOT about Angela/]);
    if (!/storage clock stopped/i.test(g) || !/release requirements/i.test(g)) fail('3. the tow yard debrief does not grade the storage clock / release requirements');

    // 5. Quick Practice: every topic in its pool gets its own caller
    const qp = await page.evaluate(() => {
        const bad = [], n = QUICK_PRACTICE_TOPIC_IDS.length;
        for (let t = 0; t < n; t++) for (const p of [0, 0.99]) {
            const real = Math.random, seq = [(t + 0.5) / n, p]; let i = 0;
            Math.random = () => (i < seq.length ? seq[i++] : real());
            try { rpLaunchQuickPractice(); } finally { Math.random = real; }
            const s = state.rpSession, own = rpPersonaFor(s.category, s.topic);
            if (!own || s.persona.id !== own.id) bad.push(`${s.topic.id} played by ${s.persona.id}`);
        }
        VoiceCall.hangup(true);
        return { bad, pool: QUICK_PRACTICE_TOPIC_IDS.map((id) => (rpFindTopic(id) || { category: {} }).category.id) };
    });
    if (qp.bad.length) fail(`5. Quick Practice callers: ${[...new Set(qp.bad)].join('; ')}`);
    ['bodyshop', 'towyard'].forEach((c) => { if (!qp.pool.includes(c)) fail(`5. Quick Practice never lands on a ${c} call`); });
    await page.waitForTimeout(600);

    // 4. each day's Practice Lab: its calls, across the week every caller; roleplays aren't graded lab parts
    const plan = await page.evaluate(() => {
        const out = {};
        Object.keys(pdPracticePlan).forEach((n) => {
            out[n] = (pdPracticePlan[n].talk || []).filter((x) => x.kind === 'rp').map((x) => { const f = rpFindTopic(x.topicId, x.categoryId); return f ? f.category.id + '/' + x.topicId : 'MISSING ' + x.topicId; });
        });
        const labs = Object.values(pdPracticeLab.LABS).flat().map(([l]) => l);
        return { out, labs };
    });
    const expected = {
        // (QA 2026-12: each call on the day that teaches it — the direction to pay and the right to choose the shop are
        // Day 3's lessons, the rental end date Day 4's; the yard's release paperwork is Day 1's storage lesson)
        1: ['towyard/findthecar', 'client/wheresmycar', 'adjuster/recordedstatement', 'towyard/personalproperty', 'towyard/releasepaperwork'],
        2: ['adjuster/liabilitystall', 'towyard/stopstorage', 'client/deductible'],
        3: ['bodyshop/directiontopay', 'adjuster/shopsteering', 'bodyshop/laborrate', 'bodyshop/teardownsupplement', 'adjuster/supplementdelay', 'vendors/rentalcounter', 'towyard/storagedispute', 'bodyshop/partsbackorder'],
        4: ['adjuster/takeitorleaveit', 'client/rentalends', 'client/shouldtakeit', 'client/upsidedown', 'bodyshop/totallossmove', 'towyard/liensale'],
        5: ['bodyshop/finalbill', 'adjuster/releaseallclaims', 'vendors/lienholder', 'client/notsatisfied']
    };
    Object.keys(expected).forEach((n) => { if ((plan.out[n] || []).join() !== expected[n].join()) fail(`4. Day ${n}'s calls: ${(plan.out[n] || []).join(', ')}`); });
    const week = new Set(Object.values(plan.out).flat().map((x) => x.split('/')[0]));
    ['client', 'adjuster', 'bodyshop', 'towyard'].forEach((c) => { if (!week.has(c)) fail(`4. no ${c} call in the week's Practice Labs`); });
    if (plan.labs.some((l) => /roleplay/i.test(l))) fail('4. a roleplay became a graded lab activity');
    for (const [W, H] of [[1366, 768], [1920, 1080]]) {
        await page.setViewportSize({ width: W, height: H });
        await page.evaluate(() => { state.rpHub = { step: 'category' }; goto('crisisroleplay'); }); await page.waitForTimeout(300);
        const cards = await page.evaluate(() => [...document.querySelectorAll('.rp-category-card b')].map((b) => b.textContent));
        if (cards.length !== 5) fail(`5. the hub shows ${cards.length} categories at ${W}px`);
        await fits('the Live Roleplay hub'); await shot('hub');
        for (const c of ['bodyshop', 'towyard', 'client', 'adjuster', 'vendors']) {
            await page.evaluate((c) => rpSelectCategory(c), c); await page.waitForTimeout(200);
            await fits(`the ${c} situations`); if (c === 'bodyshop' || c === 'towyard') await shot(`cat-${c}`);
        }
        for (let n = 1; n <= 5; n++) {
            await page.evaluate((n) => { goto('practice'); pdPracticeLab.day(n); }, n); await page.waitForTimeout(250);
            const pills = await page.evaluate(() => [...document.querySelectorAll('.pxl-panel .pxl-tool')].map((b) => b.textContent.trim()));
            const rp = expected[n].length;
            if (pills.length < rp + 2) fail(`4. Day ${n}'s Practice Lab shows ${pills.length} tools for ${rp} calls`);
            await fits(`Day ${n}'s Practice Lab`); await shot(`practice-day${n}`);
        }
    }
    await finish(browser, failures, '🔧🚛 Body shop and tow yard calls test passed (5 caller categories, fitting personas, old ids resolve, prompts carry the role and the case, every day lists its calls).');
})().catch((e) => { console.error(e); process.exit(1); });
