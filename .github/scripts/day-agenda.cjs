// 📋 A day opens on its Training Agenda (js/pd-cm-align.js renderDayIntro, index.html goto): a trainee who presses ▶ Start
// on a day card for the first time sees the day's 📋 Training Agenda, and its "Start Day N →" opens deck page 1. Checked:
//   1. Start on Day 1's card (a fresh trainee) → the Training Agenda, not the deck;
//   2. "Start Day 1 →" → the deck, page 1;
//   3. back on the dashboard, Start again → the deck (the agenda is shown once; 📋 Objectives opens it again);
//   4. a returning trainee mid-deck (page 3) is put back on page 3, not on the agenda.
// Usage: node .github/scripts/day-agenda.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => fail(`page error: ${e.message}`));
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Agnes', 'Agenda', 'B120326');
    await page.evaluate(() => { state.isAdmin = false; state.adminPreview = false; goto('dashboard'); }); await page.waitForTimeout(400);
    const where = () => page.evaluate(() => ({ view: state.view, mode: state.dayViewMode, slide: state.lessonSlide, agenda: !!document.querySelector('#app main .pda-agenda') }));
    const start = async (day) => { await page.click(`#module-${day} .module-start-btn`); await page.waitForTimeout(500); };

    await start(1);
    let w = await where();
    if (w.view !== 'day' || !w.agenda) fail(`1. Start on Day 1 (first time) should open the 📋 Training Agenda; got view ${w.view}, mode ${w.mode}, page ${w.slide + 1}`);
    const btn = page.locator('#app main .pda-agenda .slide-nav .btn-primary');
    if (await btn.count()) { await btn.click(); await page.waitForTimeout(500); w = await where();
        if (w.agenda || w.mode !== 'slides' || w.slide !== 0) fail(`2. "Start Day 1 →" should open deck page 1; got mode ${w.mode}, page ${w.slide + 1}`); }
    else fail('2. the Training Agenda has no "Start Day 1 →" button');

    await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(300);
    await start(1); w = await where();
    if (w.agenda || w.mode !== 'slides') fail(`3. the second Start on Day 1 should open the deck; got mode ${w.mode}${w.agenda ? ' (the agenda again)' : ''}`);
    const obj = page.locator('#app main button', { hasText: '📋 Objectives' });
    if (await obj.count()) { await obj.first().click(); await page.waitForTimeout(300); if (!(await where()).agenda) fail('3. 📋 Objectives should open the Training Agenda'); }

    // a returning trainee, part-way through Day 1's deck (page 3)
    await page.evaluate(() => { goto('day', 1); state.dayViewMode = 'slides'; render(); });
    for (let i = 0; i < 2; i++) { await page.evaluate(() => nextSlide()); await page.waitForTimeout(250); }
    const at = (await where()).slide;
    await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(300);
    await start(1); w = await where();
    if (w.agenda || w.slide !== at) fail(`4. a trainee on deck page ${at + 1} should be put back on page ${at + 1}; got ${w.agenda ? 'the agenda' : 'page ' + (w.slide + 1)}`);

    await browser.close();
    if (failures.length) { console.error('Training Agenda check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('📋 Training Agenda: Start on a day card opens the day\'s agenda the first time, "Start Day 1 →" opens deck page 1, later Starts open the deck (📋 Objectives shows the agenda), a trainee mid-deck resumes on their page.');
})().catch(e => { console.error(e); process.exit(1); });
