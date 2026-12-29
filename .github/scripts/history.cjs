// ⬅ Back / Forward (index.html syncRouteHash): a page with no address of its own (🧰 All tools & my work log — #/tools since QA crawl 4 flow, 📞 the Call
// Sim, 🛡 Admin, 🏅 Scorecards) gets its own browser history entry, so the browser's Back returns to the page before it
// (it used to overwrite that page's entry, so Back skipped a page) and Forward comes back to it (it used to land on a
// bare address that showed 🧪 Practice). No new address is made up: the entry keeps the page's own URL. Checked for a
// trainee and a trainer: 🧪 Practice → 📝 Notes → <page> → Back (Notes) → Forward (<page>) → Back → Back (Practice), and,
// as a trainer, Notes → 🛡 Admin → 🏅 Scorecards → Back (Admin) → Back (Notes); one top-bar button lit on each.
// Usage: node .github/scripts/history.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
const SC = ['scorecard', 'scorecards', 'rankings', 'tfeedback', 'rankreport'];
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const open = async (role, last) => {
        const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        page.on('pageerror', e => fail(`${role} page error: ${e.message}`));
        await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
        await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
        await signIn(page, 'Hester', last, 'B120326');
        await page.evaluate((admin) => { state.isAdmin = admin; state.adminPreview = false; goto('dashboard'); }, role === 'trainer'); await page.waitForTimeout(400);
        return page;
    };
    // where the page is: its view (and, on 🛡 Admin, which section), and the address
    const at = (page) => page.evaluate((SC) => (state.view === 'admin' ? 'admin:' + (SC.includes(state.adminTab || 'scorecard') ? 'scorecards' : 'control') : state.view) + ' ' + location.hash, SC).catch(() => 'off the site (' + page.url() + ')');
    const step = async (page, js) => { await page.evaluate(js); await page.waitForTimeout(500); return at(page); };
    const back = async (page) => { await page.goBack(); await page.waitForTimeout(700); return at(page); };
    const fwd = async (page) => { await page.goForward(); await page.waitForTimeout(700); return at(page); };
    const cases = [['trainee', 'pdPickTool(null)', 'tools'], ['trainee', "goto('calls')", 'calls'], ['trainer', "goto('admin')", 'admin:scorecards'], ['trainer', 'openScorecards()', 'admin:scorecards']];
    for (const [role, js, want] of cases) {
        const page = await open(role, 'Hist' + 'abcd'[cases.findIndex(c => c[1] === js && c[0] === role)]);
        const p = await step(page, "goto('practice')"), n = await step(page, "goto('notes')"), m = await step(page, js);
        const tag = `${role}: Practice → Notes → ${js}`;
        if (!m.startsWith(want)) fail(`${tag}: opened ${m}, expected ${want}`);
        let r = await back(page); if (r !== n) fail(`${tag} → Back: expected Notes (${n}), got ${r}`);
        r = await fwd(page); if (!r.startsWith(want)) fail(`${tag} → Back → Forward: expected ${want}, got ${r}`);
        r = await back(page); r = await back(page); if (r !== p) fail(`${tag} → Back ×3: expected Practice (${p}), got ${r}`);
        await page.close();
    }
    // a trainer: Notes → 🛡 Admin (the top bar's button) → 🏅 Scorecards (the top bar's button), each lit alone
    const page = await open('trainer', 'Histe');
    const n = await step(page, "goto('notes')");
    const lit = () => page.evaluate(() => [...document.querySelectorAll('.topbar .nav button.active, .topbar .nav button.on')].filter(b => b.offsetParent).map(b => b.textContent.trim()).filter(t => /Admin|Scorecard/.test(t)));
    await page.click('.topbar .nav > button[onclick="openAdmin()"]'); await page.waitForTimeout(600);
    const a = await at(page); let l = await lit();
    if (!a.startsWith('admin:control')) fail(`trainer: the top bar's 🛡 Admin opened ${a}, expected 🛡 Admin Master Control`);
    if (l.length !== 1 || !/Admin/.test(l[0])) fail(`trainer on 🛡 Admin: the top bar lights ${JSON.stringify(l)}, expected 🛡 Admin alone`);
    await page.click('.topbar .nav > .nav-scorecard'); await page.waitForTimeout(600);
    const s = await at(page); l = await lit();
    if (!s.startsWith('admin:scorecards')) fail(`trainer: the top bar's 🏅 Scorecards opened ${s}`);
    if (l.length !== 1 || !/Scorecard/.test(l[0])) fail(`trainer on 🏅 Scorecards: the top bar lights ${JSON.stringify(l)}, expected 🏅 Scorecards alone`);
    let r = await back(page); if (r !== a) fail(`trainer: 🛡 Admin → 🏅 Scorecards → Back: expected ${a}, got ${r}`);
    r = await back(page); if (r !== n) fail(`trainer: … → Back → Back: expected Notes (${n}), got ${r}`);
    await browser.close();
    if (failures.length) { console.error('Back / Forward check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('⬅ Back / Forward: pages with no address of their own (All tools, the Call Sim, 🛡 Admin, 🏅 Scorecards) get their own history entry; Back returns to the page before, Forward comes back, one top-bar button lit.');
})().catch(e => { console.error(e); process.exit(1); });
