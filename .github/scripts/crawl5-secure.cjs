// 🧭 QA crawl 5 flow, with the Portal's real sign-in (tickets signed with PORTAL_SSO_SECRET, secure mode on):
//   F1. a trainer signed in from the Portal stays signed in on a reload, and so does 👁 Trainee view — the boot reads
//       (settings:cms, settings:tools) go out before the session is restored, without the admin token, and their 401
//       came back after it: authFetch took that as the session expiring and signed the trainer out. Only a 401 for a
//       request that carried the current admin token signs out (a session that really ran out still does);
//   F2. the trainer's assignment, once its call is debriefed, stays cleared after a reload — on the trainee's page and on
//       the trainer's copy of the record (in secure mode the Worker keeps a trainee's write of assignedRoleplay, the
//       trainer's field, as it was: the trainee's assignedRoleplayDone marks it finished, activeAssignment() reads both).
// Usage: node .github/scripts/crawl5-secure.cjs                 (starts its own test server with the sign-in secrets on)
//        node .github/scripts/crawl5-secure.cjs http://localhost:PORT/   (a server started with MASTER_ADMIN_PASSWORD=ci-admin PORTAL_SSO_SECRET=ci-portal)
const { chromium } = require('playwright'), crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const { defaultReply } = require('./ai-stub.cjs');
const ROOT = path.join(__dirname, '..', '..');
const TOPIC = /PORTAL_TOPIC = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, 'worker.js'), 'utf8'))[1];
let BASE = process.argv[2], srv = null;
if (!BASE) {
    const PORT = 9650 + (process.pid % 120); BASE = `http://localhost:${PORT}/`;
    srv = spawn(process.execPath, ['.github/scripts/server.mjs', String(PORT)], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, MASTER_ADMIN_PASSWORD: 'ci-admin', PORTAL_SSO_SECRET: 'ci-portal' } });
    process.on('exit', () => srv.kill());
}
const ticket = (t) => { const p = Buffer.from(JSON.stringify({ p: TOPIC, exp: Date.now() + 3e5, j: 'j' + Math.random(), ...t })).toString('base64url'); return `${p}.${crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest('base64url')}`; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const bad = []; const fail = (m) => bad.push(m);
async function arrive(browser, who) {
    const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await c.route(/^https?:\/\/(?!localhost)/, (r) => r.fulfill({ status: 200, body: '' }));
    await c.route(/\/api\/(claude|ai)$/, async (r) => {
        let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
        const prompt = (body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n');
        r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: defaultReply(prompt) }], stop_reason: 'end_turn', provider: 'anthropic' }) });
    });
    const page = await c.newPage();
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.goto(BASE + '?ticket=' + encodeURIComponent(ticket(who)));
    await page.waitForFunction(() => typeof state !== 'undefined' && (state.isAdmin || state.traineeId), null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(2500);
    return { c, page };
}
(async () => {
    for (let i = 0; i < 80; i++) { try { await fetch(BASE); break; } catch (e) { await wait(200); } }
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    // ---------- F1 ----------
    const A = await arrive(browser, { r: 'a', n: 'Coach Ana' });
    if (!(await A.page.evaluate(() => !!state.isAdmin))) fail('F1. the trainer was never signed in from the Portal');
    for (let n = 1; n <= 2; n++) {
        await A.page.reload({ waitUntil: 'load' }); await A.page.waitForTimeout(4000);
        const s = await A.page.evaluate(() => ({ admin: !!state.isAdmin, token: !!state.adminToken }));
        if (!s.admin || !s.token) fail(`F1. reload ${n}: the trainer was signed out (${JSON.stringify(s)})`);
    }
    await A.page.evaluate(() => setAdminViewMode('trainee')); await A.page.waitForTimeout(800);
    await A.page.reload({ waitUntil: 'load' }); await A.page.waitForTimeout(4000);
    const pv = await A.page.evaluate(() => ({ prev: !!state.adminPreview, token: !!state.adminToken }));
    if (!pv.prev || !pv.token) fail(`F1. a reload in 👁 Trainee view signed the trainer out (${JSON.stringify(pv)})`);
    await A.page.evaluate(() => setAdminViewMode('admin')); await A.page.waitForTimeout(800);
    // a session that really ran out still signs out
    await A.page.evaluate(async () => { setAdminToken('a.admin.1.bad'); await authFetch('/api/storage/get', { key: 'content:x' }); });
    if (await A.page.evaluate(() => state.isAdmin)) fail('F1. an admin session the server refuses no longer signs out');
    await A.c.close();
    // ---------- F2 ----------
    const T = await arrive(browser, { first: 'Tess', last: 'Assignee' + String(Date.now()).slice(-5).replace(/\d/g, (d) => 'abcdefghij'[d]), b: 'B122826' });
    const id = await T.page.evaluate(() => state.traineeId);
    const B = await arrive(browser, { r: 'a', n: 'Coach Bo' });
    const rec = () => B.page.evaluate(async (id) => (await sharedGet('trainee:' + id)) || {}, id);
    await B.page.evaluate(async (id) => { const r = (await sharedGet('trainee:' + id)) || {}; r.approved = true;
        r.assignedRoleplay = { categoryId: 'adjuster', topicId: 'liabilitystall', categoryLabel: 'Adjusters & Coverage', topicLabel: 'Liability Still “Under Investigation”', assignedAt: new Date().toISOString() };
        await sharedSet('trainee:' + id, r); }, id);
    await T.page.reload({ waitUntil: 'load' }); await T.page.waitForTimeout(4000);
    if (!(await T.page.evaluate(() => state.assignedRoleplay && state.assignedRoleplay.topicId))) fail('F2. the trainee never got the assignment');
    else {
        await T.page.evaluate(() => { goto('dashboard'); }); await T.page.waitForTimeout(500);
        await T.page.click('#app .rp-assigned-flag'); await T.page.waitForTimeout(600);
        await T.page.evaluate(() => rpSelectMode('guided')); await T.page.waitForTimeout(400);
        await T.page.click('#app [onclick*="rpLaunchRoleplay("]');
        await T.page.waitForFunction(() => state.rpSession && state.rpSession.chatHistory.length && !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
        await T.page.fill('#rpChatInput', 'Derek, PD Specialist at LSH for Angela Carter on CMI-26-0918-4471: what do you still need to decide liability, and by when?'); await T.page.press('#rpChatInput', 'Enter');
        await T.page.waitForFunction(() => !state.rpSession.chatHistory.some((m) => m.pending), null, { timeout: 15000 });
        await T.page.evaluate(() => rpEndDebrief());
        await T.page.waitForFunction(() => state.rpSession && state.rpSession.report && !state.rpSession.grading, null, { timeout: 20000 }).catch(() => fail('F2. no debrief'));
        await T.page.waitForTimeout(3000);
        await T.page.reload({ waitUntil: 'load' }); await T.page.waitForTimeout(4000);
        await T.page.evaluate(() => goto('dashboard')); await T.page.waitForTimeout(600);
        const flag = await T.page.evaluate(() => ({ a: state.assignedRoleplay, flag: !!document.querySelector('#app .rp-assigned-flag') }));
        if (flag.a || flag.flag) fail(`F2. the finished assignment came back after a reload: ${JSON.stringify(flag.a)}`);
        const r = await rec();
        if (await B.page.evaluate((r) => !!(typeof activeAssignment === 'function' ? activeAssignment(r) : r.assignedRoleplay), r)) fail('F2. the trainer\'s copy of the record still shows the assignment open');
        if (!r.assignedRoleplayDone || r.assignedRoleplayDone.topicId !== 'liabilitystall') fail('F2. the record doesn\'t say the assignment was finished');
        // a new assignment of the same topic from the trainer is open again
        await B.page.evaluate(async (id) => { const r = await sharedGet('trainee:' + id); r.assignedRoleplay = Object.assign({}, r.assignedRoleplay || { categoryId: 'adjuster', topicId: 'liabilitystall', topicLabel: 'x' }, { assignedAt: new Date(Date.now() + 1000).toISOString() }); await sharedSet('trainee:' + id, r); }, id);
        await T.page.reload({ waitUntil: 'load' }); await T.page.waitForTimeout(4000);
        if (!(await T.page.evaluate(() => state.assignedRoleplay && state.assignedRoleplay.topicId))) fail('F2. a new assignment of the same call after the finished one doesn\'t show');
        if (!(r.roleplayHistory || []).some((h) => h.topicId === 'liabilitystall')) fail('F2. the call itself wasn\'t saved to the record');
    }
    await browser.close();
    if (bad.length) { console.error(`${bad.length} failure(s):\n` + bad.map((b, i) => `${i + 1}. ${b}`).join('\n')); process.exit(1); }
    console.log('OK: a trainer from the Portal stays signed in on a reload (and in 👁 Trainee view), a refused session still signs out, and a finished assignment stays cleared.'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
