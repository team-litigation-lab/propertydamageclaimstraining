// @check browser-noarg — The staff edition: every day, page and tool as staff and as an admin has nothing a trainer runs, and a Knowledge Check can be retaken
// (js/lsh-staff.js and worker.js's staff edition, on the course's own site.) Starts its own test server, with the sign-in secrets on.
// Usage: node .github/scripts/staff-walk.cjs   (from the repository root)
const { chromium } = require('playwright'), crypto = require('node:crypto'), assert = require('node:assert/strict'), { spawn } = require('node:child_process'), fs = require('node:fs');
const PORT = 8900 + (process.pid % 900), BASE = `http://localhost:${PORT}/`, TOPIC = /STAFF_TOPIC = "([^"]+)"/.exec(fs.readFileSync('worker.js', 'utf8'))[1];
const srv = spawn(process.execPath, ['.github/scripts/server.mjs', String(PORT)], { stdio: 'ignore', env: { ...process.env, MASTER_ADMIN_PASSWORD: 'ci-admin', PORTAL_SSO_SECRET: 'ci-portal' } });
process.on('exit', () => srv.kill());
const ticket = (t) => { const p = Buffer.from(JSON.stringify({ p: TOPIC, exp: Date.now() + 3e5, j: 'j' + Math.random(), ...t })).toString('base64url'); return `${p}.${crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest('base64url')}`; };
const BAD = /\btrainers?\b|\btrainees?\b|\bbatch(es)?\b|\branking|\bpresenter view\b|\bfacilitator|\bmock call\b|\bcohort|\blive demo\b|\bis locked\b|🔒 (locked|video)|one attempt only|one try\b/i;
// the lessons' own words: grouping work ("batch"), a channel ranked, a webinar's presenter
const LESSON = /batch processing|something to batch|communication channel ranking/i;
(async () => {
  for (let i = 0; i < 80; i++) { try { await fetch(BASE); break; } catch (e) { await new Promise((r) => setTimeout(r, 200)); } }
  const b = await chromium.launch(), errs = [], bad = new Set(); let n = 0;
  const visit = async (who) => {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 } }), admin = who.r === 'a';
    await c.route(/^https?:\/\/(?!localhost)/, (r) => r.fulfill({ status: 200, body: '' }));
    const p = await c.newPage(); p.on('pageerror', (e) => /is not defined|undefined/.test(e.message) && /jspdf|google/i.test(e.message) ? 0 : errs.push(e.message));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket(who))); await p.waitForFunction(() => typeof state !== 'undefined' && (state.traineeId || state.isAdmin), null, { timeout: 20000 }); await p.waitForTimeout(2000);
    assert.equal(await p.evaluate(() => window.lshStaff.on()), true, 'the staff edition is not on');
    const look = async (w) => { await p.waitForTimeout(30);
      const t = await p.evaluate(() => { const a = [document.body.innerText]; document.querySelectorAll('[title],[aria-label],[placeholder]').forEach((e) => e.offsetParent && a.push(e.title || '', e.getAttribute('aria-label') || '', e.getAttribute('placeholder') || '')); return a.join('\n'); });
      assert.ok(t.length > 80, w + ' is blank'); for (const l of t.split('\n')) if (BAD.test(l) && !LESSON.test(l)) bad.add(`${admin ? 'admin' : 'staff'} ${w}: ${l.trim().slice(0, 170)}`); };
    await look('dashboard');
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('.rank-list')].some((e) => e.offsetParent)), false, 'the dashboard shows a ranking');
    const days = await p.evaluate(() => (window.CM_CASE_FLOW_DAYS || DAYS).map((d) => d.id));
    for (const d of days) {
      assert.equal(await p.evaluate((d) => dayUnlocked(d), d), true, `day ${d} is closed`);
      const k = await p.evaluate((d) => { goto('day', d); state.dayViewMode = 'slides'; render(); return buildDaySlides(DAYS.find((x) => x.id === d)).length; }, d);
      for (let i = 0; i < k; i++) { await p.evaluate((i) => { state.lessonSlide = i; render(); }, i); await look(`day ${d} slide ${i + 1}`); n++; }
      await p.evaluate(() => { state.dayViewMode = 'knowledgeCheck'; render(); }); await look(`day ${d} Knowledge Check`);
    }
    for (const v of ['dashboard', 'practice', 'casedocs', 'clientprofile', 'handouts', 'crisisroleplay', 'notes', 'tools', 'calls', 'orientation', 'scorecard', ...(admin ? ['admin'] : [])]) { await p.evaluate((v) => goto(v), v); await p.waitForTimeout(150); await look(v); }
    for (const v of ['tasks', 'activities', 'facilitatorguide']) assert.equal(await p.evaluate((v) => { goto(v); return state.view; }, v), 'dashboard', `${v} opens`);
    for (const t of await p.evaluate(() => PRACTICE_TOOLS.map((t) => t.id))) { await p.evaluate((t) => goto('tool', t), t); await look('tool ' + t); }
    return { p, c, days };
  };
  const [{ p, days }] = await Promise.all([visit({ first: 'Sam', last: 'Staff', b: 'B100926', u: '7' }), visit({ r: 'a', n: 'Ana Admin' })]);
  // ✍️ a Knowledge Check, right then wrong: two attempts kept, the best score stands
  const take = (right) => p.evaluate(async ([id, right]) => { const d = DAYS.find((x) => x.id === id); goto('day', id); state.dayViewMode = 'knowledgeCheck'; if (state.quizSubmitted) retakeQuiz(id);
    state.quizSubmitted = false; state.quizAnswers = {}; render(); (d.quiz || []).forEach((q, i) => { const a = typeof q.a === 'number' ? q.a : q.answer; state.quizAnswers[i] = right ? a : (a + 1) % (q.o || q.options || q.opts || [0, 0]).length; }); await submitQuiz(id); return state.progress[id]; }, [days[0], right]);
  const one = await take(true); await p.waitForTimeout(1500); const two = await take(false); await p.waitForTimeout(2500);
  assert.ok(one && one.score === 100, 'all right answers score ' + (one && one.score)); assert.equal((two.history || []).length, 2, 'a Knowledge Check cannot be taken again'); assert.equal(two.score, 100, 'the best score does not stand');
  await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined' && state.traineeId); await p.waitForTimeout(2500);
  const kept = await p.evaluate(async (id) => { const r = await fetch('/api/storage/get', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.authToken }, body: JSON.stringify({ key: 'trainee:' + state.traineeId }) }).then((r) => r.json()); return JSON.parse(r.value).dayProgress[id]; }, days[0]);
  assert.equal(kept.score, 100, 'the record lost the best score'); assert.equal(kept.history.length, 2, 'the record lost an attempt');
  await b.close();
  if (errs.length || bad.size) { console.error([...new Set(errs.map((e) => 'page error: ' + e)), ...bad].slice(0, 60).join('\n')); process.exit(1); }
  console.log(`OK: ${n} slides, every page and tool, as staff and as an admin: nothing a trainer runs, and the Knowledge Check retakes.`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
