// 🛡 A trainee can't reproduce the course (js/lsh-no-copy.js, told who is signed in by js/lsh-no-copy-wire.js): signed in
// from the Portal, the page carries a watermark with the trainee's name, and copying or right-clicking lesson text is
// refused, while typing and pasting into an answer box still work. A trainer (the admin password), and a trainer in
// 👁 Trainee view, have no watermark and can copy; signing out lifts it.
// The test runs its own copy of the Worker with single sign-on on (an admin password and a Portal secret), so the
// trainee signs in with a real Portal ticket, as in portal-landing.cjs.
// Usage: node .github/scripts/no-copy.cjs [port]   (needs playwright; no other server)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const SECRET = 'ci-portal-secret';
const TOPIC = 'PROPERTY DAMAGE';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const ticket = (o) => {
    const p = Buffer.from(JSON.stringify(Object.assign({ p: TOPIC, exp: Date.now() + 4 * 60000 }, o))).toString('base64url');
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
    await new Promise((r) => server.listen(Number(process.argv[2] || 0), r));
    const BASE = `http://localhost:${server.address().port}/`;
    const failures = [];
    const fail = (m) => failures.push(m);
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    // what the page does with a copy / right-click on an element (true: the page refused it)
    const refused = (page, sel, type) => page.evaluate(([sel, type]) => {
        const el = document.querySelector(sel); if (!el) return null;
        const e = type === 'copy' ? new ClipboardEvent('copy', { bubbles: true, cancelable: true }) : new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        el.dispatchEvent(e); return e.defaultPrevented;
    }, [sel, type]);
    const mark = (page) => page.evaluate(() => {
        const m = document.getElementById('lsh-no-copy-mark');
        if (!m || !m.isConnected || getComputedStyle(m).display === 'none') return null;
        const bg = getComputedStyle(m).backgroundImage;
        return { text: decodeURIComponent(bg), clicks: getComputedStyle(m).pointerEvents };
    });
    try {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
        await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
        const page = await ctx.newPage();
        page.on('pageerror', (e) => fail(`page error: ${e.message}`));
        // signed out: the sign-in screen is not restricted
        await page.goto(BASE, { waitUntil: 'load' });
        await page.waitForTimeout(1500);
        if (await mark(page)) fail('the sign-in screen (nobody signed in) carries the trainee watermark');

        // 🎓 a trainee from the Portal
        const who = { first: 'Marisol', last: 'Quintero', b: 'B100926', u: 'ci-nocopy' };
        await page.goto(BASE + '?ticket=' + ticket(who), { waitUntil: 'load' });
        await page.waitForFunction(() => typeof state !== 'undefined' && !!state.traineeId && state.view !== 'login', null, { timeout: 15000 });
        await page.waitForTimeout(800);
        let m = await mark(page);
        if (!m) fail('a signed-in trainee has no watermark on the page');
        else {
            if (!/Marisol/.test(m.text) || !/Quintero/.test(m.text)) fail(`the trainee's watermark doesn't carry their name (it reads: ${m.text.slice(0, 200)})`);
            if (m.clicks !== 'none') fail('the watermark takes the clicks meant for the page under it');
        }
        // a lesson: its text can't be copied or right-clicked
        await page.evaluate(() => goto('day', 1));
        await page.waitForTimeout(800);
        const lesson = '#app h1, #app h2, #app h3, #app p';
        if (await refused(page, lesson, 'copy') !== true) fail("copying a lesson's text isn't refused for a trainee");
        if (await refused(page, lesson, 'contextmenu') !== true) fail("right-clicking a lesson's text isn't refused for a trainee");
        if (!(await mark(page))) fail('the watermark is gone after the trainee opens a lesson');
        // a printed page shows none of the course
        await page.emulateMedia({ media: 'print' });
        const plainPrint = await page.evaluate(() => getComputedStyle(document.getElementById('app')).display);
        // 🖨 a trainee's own scorecard (🏅 My Scorecard) prints: its Print button calls lshNoCopy.printOwn (watermark and all);
        // printing anything else stays blank, and is blank again once that print is over
        await page.emulateMedia({ media: 'screen' });
        await page.waitForFunction(() => window.LSHScorecard && /🖨 Print/.test(LSHScorecard.mineHtml()), null, { timeout: 15000 }).catch(() => {});
        await page.emulateMedia({ media: 'print' });
        const own = await page.evaluate(() => {
          const host = document.getElementById('app'), box = document.createElement('div');
          box.innerHTML = window.LSHScorecard ? LSHScorecard.mineHtml() : ''; host.appendChild(box);
          const btn = [...box.querySelectorAll('button')].find((b) => /Print/.test(b.textContent));
          const out = { btn: !!btn }, print0 = window.print;
          window.print = () => { const m = document.getElementById('lsh-no-copy-mark'); out.shown = getComputedStyle(host).display; out.mark = m ? getComputedStyle(m).display : 'none'; };
          if (btn) btn.click();
          window.print = print0; window.dispatchEvent(new Event('afterprint'));
          out.after = getComputedStyle(host).display; box.remove();
          return out;
        });
        await page.emulateMedia({ media: 'screen' });
        if (plainPrint !== 'none') fail('a trainee printing the course gets it on paper');
        if (!own.btn) fail("a trainee's My Scorecard has no 🖨 Print button");
        else {
          if (!own.shown || own.shown === 'none') fail('a trainee printing their own scorecard gets a blank page');
          if (own.mark === 'none') fail("a trainee's printed scorecard has no watermark");
          if (own.after !== 'none') fail('after printing their scorecard, printing the course is no longer blank for a trainee');
        }
        // the README says what the 🖨 Print above does (a trainee's own record prints; it doesn't print blank)
        if (/(scorecard|My Performance)[^.;]{0,40}prints (a )?blank/i.test(require('fs').readFileSync(require('path').join(__dirname, '../../README.md'), 'utf8'))) fail("README.md still says a trainee's own record prints blank");
        // the course's own drag-and-drop (draggable="true": the calendar's events, the inbox's mail rows) still drags; text doesn't
        const drags = await page.evaluate(() => {
            const d = document.createElement('div'); d.setAttribute('draggable', 'true'); d.innerHTML = '<span>event</span>'; document.getElementById('app').appendChild(d);
            const e = new DragEvent('dragstart', { bubbles: true, cancelable: true }); d.firstChild.dispatchEvent(e); d.remove(); return !e.defaultPrevented;
        });
        if (!drags) fail('the course\'s own drag-and-drop (draggable="true") is blocked for a trainee');
        const textDrag = await page.evaluate((sel) => { const e = new DragEvent('dragstart', { bubbles: true, cancelable: true }); document.querySelector(sel).dispatchEvent(e); return e.defaultPrevented; }, lesson);
        if (!textDrag) fail("dragging a lesson's text out isn't refused for a trainee");
        // an answer box: typing, selecting, copying and pasting inside it still work
        await page.evaluate(() => goto('notes'));
        await page.waitForTimeout(800);
        const BOX = '#app textarea:not([disabled]):not([readonly]), #app [contenteditable="true"]';
        const box = await page.$(BOX);
        if (!box) fail('no answer box (a textarea or the note editor) to type in on the trainee\'s My Notes page');
        else {
            await box.click();
            await box.fill('');
            await page.keyboard.type('Tow yard storage fee');
            await page.keyboard.press('Control+A');
            await page.keyboard.press('Control+C');
            await page.keyboard.press('End');
            await page.keyboard.press('Control+V');
            const v = (await box.evaluate((el) => 'value' in el ? el.value : el.innerText)).trim();
            if (!/^Tow yard storage fee/.test(v)) fail(`typing into an answer box doesn't work for a trainee (it holds "${v}")`);
            else if (v !== 'Tow yard storage feeTow yard storage fee') fail(`copy and paste inside an answer box doesn't work for a trainee (it holds "${v}")`);
            if (await refused(page, BOX, 'copy') !== false) fail('copying inside an answer box is refused for a trainee');
        }
        // signing out lifts it
        await page.evaluate(async () => { await logout(); });
        await page.waitForTimeout(800);
        if (await mark(page)) fail('the watermark stays after the trainee signs out');
        if (await refused(page, 'body', 'copy') !== false) fail('copying is still refused after the trainee signs out');

        // 🛡 a trainer: no watermark, copying works
        const page2 = await ctx.newPage();
        page2.on('pageerror', (e) => fail(`page error (trainer): ${e.message}`));
        await page2.goto(BASE, { waitUntil: 'load' });
        await page2.waitForFunction(() => typeof setAdminToken === 'function' && typeof goto === 'function', null, { timeout: 15000 });
        await page2.evaluate(async () => {
            const r = await fetch('/api/auth/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: 'ci-pass' }) });
            const j = await r.json(); setAdminToken(j.token); state.isAdmin = true; goto('dashboard');
        });
        await page2.waitForTimeout(800);
        await page2.evaluate(() => goto('day', 1));
        await page2.waitForTimeout(800);
        if (await mark(page2)) fail('a trainer has the trainee watermark');
        if (await refused(page2, lesson, 'copy') !== false) fail("a trainer can't copy a lesson's text");
        if (await refused(page2, lesson, 'contextmenu') !== false) fail("a trainer can't right-click a lesson's text");
        // ... and in 👁 Trainee view they stay unrestricted
        if (await page2.evaluate(() => typeof setAdminViewMode === 'function')) {
            await page2.evaluate(() => setAdminViewMode('trainee'));
            await page2.waitForTimeout(800);
            if (!(await page2.evaluate(() => !!state.adminPreview))) fail('👁 Trainee view did not open for the trainer');
            if (await mark(page2)) fail('a trainer in 👁 Trainee view has the trainee watermark');
            if (await refused(page2, lesson, 'copy') !== false) fail("a trainer in 👁 Trainee view can't copy a lesson's text");
        }
    } finally { await browser.close(); server.close(); }
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('No-copy test passed (a trainee has their watermark and can\'t copy or right-click the lesson, but types and pastes in an answer box; signed out, a trainer and 👁 Trainee view are unrestricted).');
})().catch((e) => { console.error(e); process.exit(1); });
