// @check browser-noarg — An admin coming in from the Portal stays signed in when an earlier request is refused late; a session that really ran out still signs out
// A request sent while the page starts, before the Portal's sign-in is done, carries no token and is refused (401). When that answer
// came after the sign-in, the page took it as the new admin session expiring and signed the admin straight out (authFetch).
// Starts its own test server, with the sign-in secrets on. Usage: node .github/scripts/admin-arrival.cjs   (from the repository root)
const { chromium } = require('playwright'), crypto = require('node:crypto'), fs = require('node:fs'), { spawn } = require('node:child_process');
const PORT = 9800 + (process.pid % 150), BASE = `http://localhost:${PORT}/`, TOPIC = /PORTAL_TOPIC = "([^"]+)"/.exec(fs.readFileSync('worker.js', 'utf8'))[1];
const srv = spawn(process.execPath, ['.github/scripts/server.mjs', String(PORT)], { stdio: 'ignore', env: { ...process.env, MASTER_ADMIN_PASSWORD: 'ci-admin', PORTAL_SSO_SECRET: 'ci-portal' } });
process.on('exit', () => srv.kill());
const ticket = (t) => { const p = Buffer.from(JSON.stringify({ p: TOPIC, exp: Date.now() + 3e5, j: 'j' + Math.random(), ...t })).toString('base64url'); return `${p}.${crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest('base64url')}`; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (let i = 0; i < 80; i++) { try { await fetch(BASE); break; } catch (e) { await wait(200); } }
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), bad = [];
  for (let n = 1; n <= 3; n++) {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 } });
    await c.route(/^https?:\/\/(?!localhost)/, (r) => r.fulfill({ status: 200, body: '' }));
    await c.route(/\/api\/auth\/portal/, async (r) => { await wait(400); r.continue().catch(() => {}); });
    let late = 0;   // the early request's refusal is held back until the admin is signed in
    await c.route(/\/api\/storage\/get$/, async (r) => { const res = await r.fetch().catch(() => null); if (!res) return r.abort().catch(() => {}); if (res.status() === 401) { late++; await wait(1500); } r.fulfill({ response: res }).catch(() => {}); });
    await c.addInitScript(() => { const t = setInterval(() => { try { if (typeof authFetch === 'function' && typeof state !== 'undefined') { clearInterval(t); authFetch('/api/storage/get', { key: 'content:early' }).catch(() => {}); } } catch (e) {} }, 1); });
    const p = await c.newPage();
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ r: 'a', n: 'Ana Admin' })));
    await p.waitForFunction(() => typeof state !== 'undefined' && state.isAdmin, null, { timeout: 20000 }).catch(() => bad.push(`try ${n}: the admin was never signed in`));
    await p.waitForTimeout(2500);
    if (!late) bad.push(`try ${n}: no request was refused before the sign-in, so nothing was tested`);
    if (!(await p.evaluate(() => !!state.isAdmin && !!state.adminToken))) bad.push(`try ${n}: the admin was signed out by the refusal of an earlier request`);
    else if (n === 3) {
      await p.evaluate(async () => { setAdminToken('a.admin.1.bad'); await authFetch('/api/storage/get', { key: 'content:x' }); });
      if (await p.evaluate(() => state.isAdmin)) bad.push('an admin session the server refuses no longer signs out');
    }
    await c.close();
  }
  await b.close();
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log('OK: an admin arriving from the Portal stays signed in, and a session that ran out still signs out.'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
