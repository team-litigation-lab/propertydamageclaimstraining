// 💬 The fixed pills never cover the page (js/pd-fit.js): on a computer (1366 × 768 and 1920 × 1080) a trainee's
// "💬 Feedback" pill and the "Return to LSH CaseWorX / Email Workspace" pill (shown once the tool's frame is closed) sit
// in the footer line, the footer's text kept clear of them (the "© 2026 Legal Support Help…" line was under the Feedback
// pill), and nothing of the page body (a day card, the Competency Profile, a page's last row) is under either one.
// Usage: node .github/scripts/pills.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    let n = 0;
    for (const [W, H] of [[1366, 768], [1920, 1080]]) {
        const page = await browser.newPage({ viewport: { width: W, height: H } });
        page.on('pageerror', e => fail(`${W}×${H} page error: ${e.message}`));
        await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
        await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
        await signIn(page, 'Pia', W === 1366 ? 'Pilllap' : 'Pillbig', 'B120326');
        await page.evaluate(() => { state.isAdmin = false; state.adminPreview = false; goto('dashboard'); }); await page.waitForTimeout(300);
        // the Return pill: open LSH CaseWorX in its frame, then close the frame
        await page.evaluate(() => { openTool('cms'); }); await page.waitForTimeout(300);
        await page.evaluate(() => closeToolFrame()); await page.waitForTimeout(200);
        for (const v of ['dashboard', 'notes', 'practice', 'casedocs', 'tasks', 'clientprofile', 'handouts']) {
            await page.evaluate((v) => goto(v), v); await page.waitForTimeout(500);
            const r = await page.evaluate(() => {
                const out = [], foot = document.querySelector('#app > .footer-note'), main = document.querySelector('#app > main');
                if (!foot) return { out: ['no footer'], pills: 0 };
                const f = foot.getBoundingClientRect(), cs = getComputedStyle(foot);
                const textL = f.left + parseFloat(cs.paddingLeft), textR = f.right - parseFloat(cs.paddingRight);
                const pills = [...document.querySelectorAll('.tfb-fab, #pd-toolpill')].filter(p => !p.hidden && p.getClientRects().length && getComputedStyle(p).display !== 'none');
                for (const p of pills) {
                    const r = p.getBoundingClientRect(), name = p.textContent.trim();
                    if (r.top < f.top - 1 || r.bottom > f.bottom + 1) out.push(`"${name}" is not in the footer line (its top ${Math.round(r.top)}, the footer's ${Math.round(f.top)})`);
                    if (r.right > textL && r.left < textR) out.push(`"${name}" covers the footer's text (${Math.round(r.left)}–${Math.round(r.right)} over ${Math.round(textL)}–${Math.round(textR)})`);
                    // nothing of the page body under it
                    const under = [...main.querySelectorAll('*')].filter(e => e.offsetParent && !e.children.length && e.textContent.trim()).find(e => {
                        const q = e.getBoundingClientRect(); return q.width && q.height && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top && q.bottom <= main.getBoundingClientRect().bottom; });
                    if (under) out.push(`"${name}" covers "${under.textContent.trim().slice(0, 40)}" in the page`);
                }
                return { out, pills: pills.length, names: pills.map(p => p.textContent.trim()) };
            });
            n++;
            r.out.forEach(x => fail(`${W}×${H} ${v}: ${x}`));
            const want = v === 'dashboard' ? 1 : 2;   // (the dashboard has its own 💬 feedback card, so no Feedback pill there)
            if (r.pills !== want) fail(`${W}×${H} ${v}: expected ${want === 2 ? '💬 Feedback and Return to…' : 'Return to…'}, saw ${JSON.stringify(r.names)}`);
        }
        await page.close();
    }
    await browser.close();
    if (failures.length) { console.error('Fixed pills check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log(`💬 Fixed pills: on ${n} pages at 1366×768 and 1920×1080 the 💬 Feedback and Return to LSH CaseWorX pills sit in the footer line, clear of its text and of the page.`);
})().catch(e => { console.error(e); process.exit(1); });
