// 🔓 Day N+1 opens once EVERY graded activity of Day N's Practice Lab is done (any score), the same rule the Knowledge
// Check's checkpoint uses (js/pd-practice-lab.js labLeft: checked, or ⏳ handed in to the AI grader). It used to open after
// any one activity (dayLabDone only asked for runs >= 1). Checked, as a trainee, for every day with a lab:
//   1. nothing checked: the next day is locked;
//   2. one activity checked: still locked (the lock says "Complete the Day N Skill Builders");
//   3. every activity but the last checked and the last ⏳ handed in: open (as the Knowledge Check is);
//   4. every activity checked: open; and at each step the lock matches the Knowledge Check's checkpoint.
// Usage: node .github/scripts/day-unlock.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Una', 'Lock' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B120326');
    const out = await page.evaluate(() => {
        const res = [];
        const L = window.pdPracticeLab, AG = window.pdAutoGrade;
        Object.entries(L.LABS).forEach(([tool, acts]) => {
            const day = parseInt(String(PRACTICE_TOOLS.find((t) => t.id === tool).relates).replace(/\D/g, ''), 10);
            if (day >= DAYS.length) return;
            const keys = acts.map((a) => a[1].map((k) => tool + ':' + k)).filter((ks) => ks.length);
            // this day is open (started), its lab and the next day untouched
            state.progress = {}; state.practiceProgress = {}; state.slideProgress = { [day]: 1 };
            const AGs = AG && AG.store ? AG.store() : null; if (AGs) AGs.parts = {};
            const look = (step) => res.push({ day, step, open: dayUnlocked(day + 1), kcLeft: L.labLeft(day).left.length, reason: dayLockReason(day + 1) });
            const pp = (parts) => { state.practiceProgress[tool] = { runs: 1, bestScore: 50, history: [{ score: 50 }], parts }; };
            look('nothing');
            const one = {}; keys[0].forEach((k) => { one[k] = 60; }); pp(one); look('one');
            const most = {}; keys.slice(0, -1).flat().forEach((k) => { most[k] = 60; }); pp(most);
            if (AGs) { keys[keys.length - 1].forEach((k) => { AGs.parts[k] = { draft: 'x', handedAt: new Date().toISOString() }; }); look('handed'); AGs.parts = {}; }
            const all = {}; keys.flat().forEach((k) => { all[k] = 60; }); pp(all); look('all');
        });
        return res;
    });
    if (!out.length) fail('no Practice Lab found to check');
    for (const r of out) {
        const want = r.step === 'handed' || r.step === 'all';
        if (r.open !== want) fail(`Day ${r.day} → Day ${r.day + 1} with ${r.step} of Day ${r.day}'s lab done: ${r.open ? 'open' : 'locked'}, expected ${want ? 'open' : 'locked'}`);
        if (r.open !== (r.kcLeft === 0)) fail(`Day ${r.day} (${r.step}): the next day is ${r.open ? 'open' : 'locked'} but the Knowledge Check's checkpoint has ${r.kcLeft} activit${r.kcLeft === 1 ? 'y' : 'ies'} left`);
        if (!r.open && !new RegExp(`Complete the Day ${r.day} Skill Builders`).test(r.reason)) fail(`Day ${r.day + 1}'s lock reads "${r.reason}"`);
    }
    await browser.close();
    if (failures.length) { console.error('Day unlock check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log(`🔓 Day unlock: each next day opens only once every graded activity of the day's Practice Lab is checked or ⏳ handed in, as the Knowledge Check's checkpoint (${out.length} states over ${new Set(out.map(r => r.day)).size} days).`);
})().catch((e) => { console.error(e); process.exit(1); });
