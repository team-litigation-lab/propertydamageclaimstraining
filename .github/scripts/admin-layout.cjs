// 🛡 The trainer's Admin page lays out on one screen (js/pd-pager.js, js/pd-admin-shell.js), at 1366 × 768 and 1920 × 1080:
//   · 🏅 Scorecard → 🏅 Scorecards: page 1 starts the scores table (its header and first rows), not just the page's
//     heading and hint with the table pushed to page 2; no page of a paged admin tab is left with only a heading;
//   · 🛡 Admin Master Control: its sub-tabs (Trainee Audit & Settings … 🗣 Feedback Style) sit on one row, not six and
//     "Feedback Style" alone under them;
//   · the top bar lights one of 🏅 Scorecards / 🛡 Admin, the one whose section is open.
// Usage: node .github/scripts/admin-layout.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    for (const [W, H] of [[1366, 768], [1920, 1080]]) {
        const page = await browser.newPage({ viewport: { width: W, height: H } });
        page.on('pageerror', e => fail(`${W}×${H} page error: ${e.message}`));
        await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
        await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
        await signIn(page, 'Ada', W === 1366 ? 'Admlap' : 'Admbig', 'B120326');
        await page.evaluate(() => { state.isAdmin = true; state.adminPreview = false; goto('dashboard'); }); await page.waitForTimeout(300);
        const lit = () => page.evaluate(() => [...document.querySelectorAll('.topbar .nav > button.active')].map(b => b.textContent.trim()).filter(t => /Admin|Scorecard/.test(t)));
        // 🏅 Scorecards with a short table, then with a batch big enough for it to run past one screen at 1366 × 768
        // (approved trainees; the test server has no admin password: the page is a trainer's)
        for (const many of [false, true]) {
            const add = many ? ['Ed', 'Flo', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kit', 'Lou', 'Max', 'Ned'] : ['Ben', 'Cy', 'Di'];
            await page.evaluate(async ([tag, add]) => { for (const f of add) { const id = `${f.toLowerCase()}-${tag}--b120326`;
                await sharedSet('trainee:' + id, { id, name: `${f} ${tag}`, firstName: f, lastName: tag, fullName: `${f} ${tag}`, batch: 'B120326', approved: true, registeredAt: new Date().toISOString() }); } }, [W === 1366 ? 'Admlap' : 'Admbig', add]);
            await page.evaluate(() => { goto('dashboard'); openScorecards(); }); await page.waitForTimeout(2500);
            const r = await page.evaluate(() => {
                const m = document.querySelector('#app > main'), P = pdPager.state, t = m.querySelector('.lsc-sec table'), mt = m.getBoundingClientRect().top;
                if (!t) return { err: 'no scores table' };
                const rows = [...t.querySelectorAll('tbody tr')].map(tr => { const q = tr.getBoundingClientRect(); return q.bottom - mt + m.scrollTop; });
                return { on: P.on, end0: P.on ? P.ends[0] : m.clientHeight, rows, thead: t.querySelector('thead').getBoundingClientRect().bottom - mt + m.scrollTop };
            });
            const tag = `${W}×${H} 🏅 Scorecards (${many ? 'a long' : 'a short'} table)`;
            if (r.err) fail(`${tag}: ${r.err}`);
            else if (r.thead > r.end0 || !r.rows.length || r.rows[0] > r.end0) fail(`${tag}: page 1 (to ${Math.round(r.end0)}px) does not start the scores table (its header ends at ${Math.round(r.thead)}px, its first row at ${Math.round(r.rows[0])}px)`);
        }
        let l = await lit(); if (l.length !== 1 || !/Scorecard/.test(l[0])) fail(`${W}×${H} 🏅 Scorecards: the top bar lights ${JSON.stringify(l)}`);
        for (const tab of ['audit', 'batches', 'sop', 'cues', 'studio', 'activities', 'fbstyle']) {
            await page.evaluate((tab) => PDShell.go(tab), tab); await page.waitForTimeout(500);
            const s = await page.evaluate(() => { const b = [...document.querySelectorAll('.eash-amc .admin-tabs > button')].filter(x => x.offsetParent);
                return { n: b.length, rows: new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size, names: b.map(x => x.textContent.trim()) }; });
            if (s.n < 7) fail(`${W}×${H} Admin Master Control · ${tab}: ${s.n} sub-tabs shown`);
            if (s.rows !== 1) fail(`${W}×${H} Admin Master Control · ${tab}: its sub-tabs wrap onto ${s.rows} rows`);
            l = await lit(); if (l.length !== 1 || !/Admin/.test(l[0])) fail(`${W}×${H} Admin Master Control · ${tab}: the top bar lights ${JSON.stringify(l)}`);
        }
        await page.close();
    }
    await browser.close();
    if (failures.length) { console.error('Admin layout check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('🛡 Admin layout: 🏅 Scorecards\' page 1 starts the scores table, Admin Master Control\'s sub-tabs sit on one row, one top-bar button lit (1366×768 and 1920×1080).');
})().catch(e => { console.error(e); process.exit(1); });
