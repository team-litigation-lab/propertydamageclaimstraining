// 🖥 Hands-on simulators (js/pd-simulators.js): in a Practice Lab activity at 1366 × 768,
//   · a claim document's "Open" opens the 📄 Document Viewer in the page (same URL, no new tab), Esc closes it,
//     and its ↗ New tab link is the same file;
//   · LSH CaseWorX opens side by side with the activity (the activity still on screen, the 📋 Case to key strip
//     with the Claim File's facts), ⛶ Full screen / ◧ Side by side switches, ✕ Close ends the split;
//   · a Case to key value too long for its chip ends in "…" and its tooltip holds the whole value (the Lienholder's payoff);
//   · every document packet offers "Open LSH CaseWorX"; the window never scrolls.
// Usage: node .github/scripts/simulators.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = m => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    await page.route(/fonts\.(googleapis|gstatic)\.com|canva\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Sim', 'Tester', 'B120326');
    await page.evaluate(() => { state.isAdmin = true; goto('tool', relatedTools(1)[0].id); }); await page.waitForTimeout(700);
    const pre = await page.evaluate(() => ({ docs: document.querySelectorAll('#app a[href^="documents/"]').length, packs: document.querySelectorAll('#app .pd-docs').length, keys: document.querySelectorAll('#app .pd-docs .sim-cms').length }));
    if (!pre.docs) fail('no claim document links in the Practice Lab activity');
    if (pre.packs !== pre.keys) fail(`${pre.packs - pre.keys} document packet(s) without "Open LSH CaseWorX"`);
    // 📄 the Document Viewer
    const link = await page.$('#app a[href^="documents/"]:visible');
    if (link) {
        const href = await link.getAttribute('href');
        const tabs = ctx.pages().length;
        await link.click(); await page.waitForTimeout(400);
        const v = await page.evaluate(() => { const d = document.getElementById('pd-docviewer'); return d && { open: !d.hidden, src: d.querySelector('iframe').getAttribute('src'), tab: d.querySelector('.sim-tab').getAttribute('href'), ttl: d.querySelector('.sim-ttl').textContent }; });
        if (!v || !v.open) fail('the Document Viewer did not open');
        else { if (v.src !== href || v.tab !== href) fail(`the Document Viewer shows ${v.src} / ${v.tab}, not ${href}`); if (!v.ttl) fail('the Document Viewer has no title'); }
        if (ctx.pages().length !== tabs) fail('a new tab opened instead of the Document Viewer');
        await page.keyboard.press('Escape'); await page.waitForTimeout(100);
        if (await page.evaluate(() => !document.getElementById('pd-docviewer').hidden)) fail('Esc did not close the Document Viewer');
        if (await page.evaluate(() => state.view) !== 'tool') fail('Esc in the Document Viewer left the activity');
    }
    // 🗂 LSH CaseWorX side by side
    await page.route(/pages\.dev|workers\.dev/, r => r.request().resourceType() === 'document' ? r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>CMS</h1>' }) : r.continue());
    await page.evaluate(() => openCms()); await page.waitForTimeout(600);
    const s = await page.evaluate(() => {
        const sh = document.getElementById('pd-toolframe'), m = document.querySelector('#app > main'), r = sh.getBoundingClientRect(), mr = m.getBoundingClientRect();
        return { split: document.body.classList.contains('pd-split'), shown: !sh.hidden, left: r.left, mainRight: mr.right, mainVis: getComputedStyle(m).visibility,
            key: !sh.querySelector('.sim-keywrap').hidden, chips: sh.querySelectorAll('.sim-chip[data-copy]').length, vin: [...sh.querySelectorAll('.sim-chip')].some(c => /TRNG4RAV4XLE22014/.test(c.textContent)),
            nav: (() => { const n = document.querySelector('#toolBody .wizard-nav'); return n ? n.getBoundingClientRect().bottom <= innerHeight : false; })(),
            winScroll: document.scrollingElement.scrollHeight - innerHeight, btn: (sh.querySelector('.sim-split') || {}).textContent };
    });
    if (!s.shown || !s.split) fail('LSH CaseWorX did not open side by side from the activity');
    if (s.mainVis !== 'visible' || s.mainRight > s.left + 2) fail('the activity is hidden or under LSH CaseWorX');
    if (!s.key || s.chips < 6 || !s.vin) fail(`the Case to key strip is missing or short (${s.chips} facts, VIN ${s.vin})`);
    if (!s.nav) fail("the activity's bar is off screen beside LSH CaseWorX");
    if (s.winScroll > 2) fail(`the window scrolls ${s.winScroll}px`);
    await page.click('#pd-toolframe .sim-split'); await page.waitForTimeout(150);
    if (await page.evaluate(() => document.body.classList.contains('pd-split'))) fail('⛶ Full screen did not switch');
    await page.click('#pd-toolframe .sim-split'); await page.waitForTimeout(150);
    if (!await page.evaluate(() => document.body.classList.contains('pd-split'))) fail('◧ Side by side did not switch back');
    await page.evaluate(() => closeToolFrame()); await page.waitForTimeout(150);
    if (await page.evaluate(() => document.body.classList.contains('pd-split') || !document.getElementById('pd-toolframe').hidden)) fail('✕ Close left the split open');
    // from the Tools page (not an activity) CaseWorX still opens full screen, as before
    await page.evaluate(() => { goto('tools'); openCms(); }); await page.waitForTimeout(300);
    if (await page.evaluate(() => document.body.classList.contains('pd-split'))) fail('LSH CaseWorX opened side by side outside an activity');
    // the 📋 Case to key strip: a value too long for its chip (the Lienholder, with its payoff and per diem) ends in "…",
    // never cut mid-word, and the chip's tooltip holds the whole value
    const chips = await page.evaluate(() => [...document.querySelectorAll('#pd-toolframe .sim-keywrap .sim-chip[data-copy]')].filter(c => c.offsetParent).map(c => {
        const v = [...c.children].find(x => x.tagName !== 'SMALL'), cs = v && getComputedStyle(v);
        return { label: (c.querySelector('small') || {}).textContent, full: c.dataset.copy, title: c.title, cut: c.scrollWidth > c.clientWidth + 1 || !!(v && v.scrollWidth > v.clientWidth + 1),
            ellipsis: !!(v && cs.textOverflow === 'ellipsis' && cs.overflow === 'hidden'), own: !v }; }));
    if (!chips.length) fail('LSH CaseWorX: no Case to key chips');
    for (const c of chips) {
        if (c.own) fail(`Case to key · ${c.label}: its value is not in its own element (it can't end in "…")`);
        else if (c.cut && !c.ellipsis) fail(`Case to key · ${c.label}: its value is cut without "…"`);
        if (!c.title.includes(c.full)) fail(`Case to key · ${c.label}: the tooltip "${c.title}" does not hold the whole value "${c.full}"`);
    }
    if (!chips.some(c => /Lienholder/i.test(c.label) && /per day/.test(c.title))) fail('Case to key · Lienholder: the payoff and per diem are not in its tooltip');
    await page.evaluate(() => closeToolFrame());
    await browser.close();
    if (failures.length) { console.error('Simulators check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log(`🖥 Simulators: ${pre.docs} claim documents open in the Document Viewer (same URL, Esc closes), LSH CaseWorX opens beside the activity with the Case to key strip, Full screen / Side by side / Close work, ${pre.keys} packet(s) offer "Open LSH CaseWorX".`);
})().catch(e => { console.error(e); process.exit(1); });
