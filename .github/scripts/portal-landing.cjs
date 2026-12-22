// Arriving from the LSH Training Portal lands on the dashboard, the first time and every time after, with its
// "▶ Resume where you left off" button (js/portal-gate.js). A returning trainee whose last place was a lesson used to land on the Claim File instead, which
// has no Resume button, so their place in the course was one they had to find again by hand.
// The test runs its own copy of the Worker with single sign-on on (an admin password and a Portal secret), so it signs
// the trainee in with a real Portal ticket, twice.
// Usage: node .github/scripts/portal-landing.cjs   (needs playwright; no other server)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const SECRET = 'ci-portal-secret';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const ticket = (o) => {
    const p = Buffer.from(JSON.stringify(Object.assign({ p: 'PROPERTY DAMAGE', exp: Date.now() + 4 * 60000 }, o))).toString('base64url');
    return p + '.' + crypto.createHmac('sha256', 'portal-sso:' + SECRET).update(p).digest('base64url');
};

(async () => {
    const worker = (await import(pathToFileURL(path.join(ROOT, 'worker.js')).href)).default;
    const store = new Map();
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_SSO_SECRET: SECRET,
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); },
            list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) },
        ASSETS: { fetch: async (req) => {
            let p = decodeURIComponent(new URL(req.url).pathname); if (p.endsWith('/')) p += 'index.html';
            const f = path.join(ROOT, p);
            if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('Not found', { status: 404 });
            return new Response(fs.readFileSync(f), { headers: { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' } });
        } }
    };
    const server = http.createServer(async (req, res) => {
        const chunks = []; for await (const c of req) chunks.push(c);
        const r = new Request(`http://localhost${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
        try { const out = await worker.fetch(r, env, { waitUntil() {} }); res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer())); }
        catch (e) { res.writeHead(500); res.end(String(e && e.stack || e)); }
    });
    await new Promise((r) => server.listen(0, r));
    const BASE = `http://localhost:${server.address().port}/`;
    const failures = [];
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    try {
        const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
        const who = { first: 'Landing', last: 'Check', b: 'B100926', u: 'ci-landing' };
        await page.goto(BASE + '?ticket=' + ticket(who), { waitUntil: 'load' });
        await page.waitForFunction(() => typeof state !== 'undefined' && !!state.traineeId && state.view !== 'login', null, { timeout: 15000 });
        // a trainee's first arrival lands on the dashboard too (it used to be the Claim File: the engine's sign-in step
        // opened there and only a returning trainee was sent to the dashboard)
        await page.waitForTimeout(500);
        const first = await page.evaluate(() => state.view);
        if (first !== 'dashboard') failures.push(`a trainee's first arrival from the Portal lands on "${first}", not the dashboard`);
        // the trainee works in Day 2's lesson, then closes the tab
        await page.evaluate(() => goto('day', 2));
        await page.waitForFunction(() => state.lastView && state.lastView.view === 'day' && state.lastView.dayId === 2, null, { timeout: 10000 });
        await page.waitForTimeout(1500);   // (the place is saved to the server)
        // ... and opens the program from the Portal again
        await page.goto(BASE + '?ticket=' + ticket(who), { waitUntil: 'load' });
        await page.waitForFunction(() => typeof state !== 'undefined' && !!state.traineeId && state.view !== 'login', null, { timeout: 15000 });
        await page.waitForTimeout(1500);
        const view = await page.evaluate(() => state.view);
        if (view !== 'dashboard') failures.push(`a returning trainee from the Portal lands on "${view}", not the dashboard`);
        const resume = await page.locator('.resume-btn').count();
        if (!resume) failures.push('the dashboard has no "Resume where you left off" button for a trainee who was in Day 2');
        else {
            await page.locator('.resume-btn').first().click();
            await page.waitForTimeout(500);
            const at = await page.evaluate(() => [state.view, state.dayId]);
            if (at[0] !== 'day' || at[1] !== 2) failures.push(`"Resume where you left off" opened ${at.join(' ')}, not Day 2`);
        }
    } finally { await browser.close(); server.close(); }
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('Portal landing test passed (a new and a returning trainee from the Portal lands on the dashboard, and Resume takes them back to Day 2).');
})().catch((e) => { console.error(e); process.exit(1); });
