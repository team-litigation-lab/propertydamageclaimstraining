// 💾 The Practice Lab's auto-save keeps every pick, not only typed fields. It kept fields with an id (labFieldKey), and the
// drop-downs of a flag table / sorter and the boxes of a checklist (js/pd-skillbuilders.js flagTable, sorter, checklist)
// had none, so after a reload every pick was blank. Checked, as a trainee: picks in Day 1's flag table and its checklist and
// Day 2's sorter come back after a reload, and they count (the part's check grades them, it doesn't ask for them again).
// Usage: node .github/scripts/lab-autosave.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
const api = (p, body) => fetch(new URL(p, BASE), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const PARTS = [['pdSetup1', 0, 'pdSetup1:flags'], ['pdSetup1', 1, 'pdSetup1:actions'], ['pdCoverage2', 0, 'pdCoverage2:sort']];
const k_ = (key) => key.replace(/\W/g, '_');
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Sam', 'Save' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B120326');
    // approved, and Day 2 open (its Knowledge Check taken)
    const id = await page.evaluate(() => state.traineeId);
    const rec = JSON.parse((await api('/api/storage/get', { key: 'trainee:' + id })).value || '{}'); rec.approved = true;
    await api('/api/storage/set', { key: 'trainee:' + id, value: JSON.stringify(rec) });
    await page.evaluate(async () => { state.progress[2] = { done: false, score: 50, date: new Date().toISOString(), history: [] }; await storeSet('day-progress', state.progress); });
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);

    const open = (tool, i) => page.evaluate(([tool, i]) => pdPracticeLab.open(tool, i), [tool, i]).then(() => page.waitForTimeout(700));
    const picked = {};
    for (const [tool, i, key] of PARTS) {
        await open(tool, i);
        const rows = page.locator(`[id^="row_${k_(key)}_"]`);
        const n = await rows.count();
        if (!n) { fail(`setup: ${key} has no rows on screen`); continue; }
        picked[key] = [];
        for (let r = 0; r < n; r++) {
            const sel = rows.nth(r).locator('select');
            if (await sel.count()) { const opts = await sel.locator('option').allTextContents(); const v = opts[1 + (r % (opts.length - 1))]; await sel.selectOption({ label: v }); picked[key].push(v); }
            else { const want = r % 2 === 0; const cb = rows.nth(r).locator('input[type=checkbox]'); if ((await cb.isChecked()) !== want) await cb.click(); picked[key].push(want); }
        }
        await page.waitForTimeout(1000);   // (the auto-save writes 0.7 s after the last change)
    }
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1500);
    for (const [tool, i, key] of PARTS) {
        if (!picked[key]) continue;
        await open(tool, i);
        const got = await page.evaluate((k) => [...document.querySelectorAll(`[id^="row_${k}_"]`)].map((tr) => { const s = tr.querySelector('select'); if (s) return s.value; const c = tr.querySelector('input[type=checkbox]'); return c ? c.checked : null; }), k_(key));
        if (JSON.stringify(got) !== JSON.stringify(picked[key])) { fail(`${key}: after a reload the picks are ${JSON.stringify(got)}, expected ${JSON.stringify(picked[key])}`); continue; }
        // the restored picks count: the part's check grades them (no "make a call on every row first")
        const before = await page.evaluate((key) => (((state.practiceProgress || {})[key.split(':')[0]] || {}).parts || {})[key], key);
        await page.locator(`#res_${k_(key)}`).locator('xpath=preceding-sibling::button[1]').click(); await page.waitForTimeout(900);
        const after = await page.evaluate((key) => (((state.practiceProgress || {})[key.split(':')[0]] || {}).parts || {})[key], key);
        if (before === undefined && typeof after !== 'number') fail(`${key}: the restored picks are on screen but its check didn't grade them`);
    }
    await browser.close();
    if (failures.length) { console.error('Lab auto-save check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('💾 Lab auto-save: flag-table and sorter picks and checklist boxes come back after a reload, and their check grades them.');
})().catch((e) => { console.error(e); process.exit(1); });
