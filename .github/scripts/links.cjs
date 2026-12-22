// 🔗 Every link and button resolves (as in the Case Management course's links.cjs). Read at 1366×768, as a trainer sees
// the course (every day open), on: the top bar, the dashboard, every top-bar page, the 📂 Case Profile's tabs, every
// day's Objectives, deck pages and Knowledge Check, the 🧪 Practice Lab page and every Practice Lab activity:
//   • <a href>: "#/view/id" must be a route the page opens (index.html parseRouteHash: a day, a practice tool or a route
//     view); "#id" an element on the page; a same-site address (/decks/, /documents/, /js/ …) is fetched and must answer
//     200; an external one must be a well-formed http(s) URL (CI cannot reach Canva or Google, so it is not fetched);
//     "#", "" or "javascript:" with nothing to do is a dead end;
//   • a button's or link's onclick: every function it calls (goto, openTool, pdCaseworx.open …) must exist, and a
//     same-site address it opens (window.open('/documents/…')) must be served.
// Usage: node .github/scripts/links.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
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
  await signIn(page, 'Link', 'Walker', 'B120326');
  await page.evaluate(() => { window.open = () => null; });
  const r = await page.evaluate(async () => {
    const sleep = ms => new Promise(f => setTimeout(f, ms));
    state.isAdmin = true; state.adminPreview = false;
    const items = [], seen = new Set();
    const collect = (root, where) => {
      if (!root) return;
      root.querySelectorAll('a, button, [onclick]').forEach(el => {
        const href = el.tagName === 'A' ? el.getAttribute('href') : null, oc = el.getAttribute('onclick') || '';
        const label = (el.textContent || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' ').slice(0, 50);
        const key = `${href}|${oc}`; if (seen.has(key)) return; seen.add(key);
        items.push({ where, tag: el.tagName.toLowerCase(), href, oc, label });
      });
    };
    const whole = (where) => collect(document.body, where);
    let pages = 0;
    goto('dashboard'); await sleep(150); whole('Dashboard'); pages++;
    for (const v of routeViews()) { if (['day', 'tool', 'login', 'pendingApproval', 'registrationDenied'].includes(v)) continue;
      try { goto(v); } catch (e) { continue; } await sleep(120); whole(`page ${v}`); pages++; }
    if (window.pdCaseProfile) { goto('clientprofile'); await sleep(100); for (const [id, , label] of pdCaseProfile.TABS) { pdCaseProfile.tab(id); await sleep(120); whole(`📂 Case Profile · ${label}`); pages++; } }
    for (const t of ['audit', 'scorecard', 'sop', 'cues', 'studio', 'fbstyle', 'trainees', 'tools']) { try { goto('admin'); setAdminTab(t); render(); } catch (e) { continue; } await sleep(150); whole(`Admin · ${t}`); pages++; }
    for (const d of DAYS) {
      goto('day', d.id); state.dayViewMode = 'objectives'; render(); await sleep(60); whole(`Day ${d.id} Objectives`); pages++;
      state.dayViewMode = 'slides'; state.maxSlideReached = 9999; const sl = buildDaySlides(d);
      for (let i = 0; i < sl.length; i++) { state.lessonSlide = i; state.slidePage = 0; render(); await sleep(15); whole(`Day ${d.id} deck page ${i + 1} (${sl[i].type})`); pages++; }
      state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; render(); await sleep(60); whole(`Day ${d.id} Knowledge Check`); pages++;
      state.isAdmin = false; render(); await sleep(60); whole(`Day ${d.id} checkpoint`); state.isAdmin = true;
    }
    for (const t of PRACTICE_TOOLS) { try { goto('tool', t.id); } catch (e) { continue; } await sleep(150);
      const k = document.querySelectorAll('#toolBody .wizard-tab').length || 1;
      for (let i = 0; i < k; i++) { if (typeof wizardGoTo === 'function' && k > 1) wizardGoTo(i); await sleep(80); whole(`Practice Lab ${t.id} activity ${i + 1}`); pages++; } }
    const evalG = (0, eval);
    const fnOk = path => { try { return evalG(`typeof ${path}`) === 'function'; } catch (e) { return false; } };
    const defined = root => { try { return evalG(`typeof ${root}`) !== 'undefined'; } catch (e) { return false; } };
    const SKIP = new Set(['if', 'for', 'while', 'switch', 'return', 'function', 'typeof', 'new', 'catch', 'this', 'event', 'Math', 'JSON', 'String', 'Number', 'Object', 'Array', 'Boolean', 'Date', 'parseInt', 'parseFloat', 'isNaN', 'encodeURIComponent', 'decodeURIComponent', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'alert', 'confirm', 'prompt']);
    // the pages render() draws (a trainer-only page such as 🧭 Orientation has no address, as in CM, but is drawn)
    const src = await (await fetch(location.pathname)).text();
    const drawn = new Set([...src.matchAll(/state\.view\s*===\s*["'](\w+)["']/g)].map(m => m[1]));
    const out = { bad: [], fetch: [], ext: 0, routes: 0, calls: 0, targets: 0, items: items.length, pages };
    for (const it of items) {
      const at = `${it.where}: ${it.tag} "${it.label}"`;
      if (it.tag === 'a' && it.href != null) {
        const h = it.href.trim();
        if (h === '' || h === '#' || /^javascript:/i.test(h)) { if (!it.oc) out.bad.push(`${at}: href="${h}" is a dead end`); else if (h === '#' && !/preventDefault|return false/.test(it.oc)) out.bad.push(`${at}: href="#" jumps to the top of the page (its onclick does not stop it)`); }
        else if (/^#\//.test(h)) { out.routes++; const save = location.hash; history.replaceState(null, '', h); const ok = !!parseRouteHash(); history.replaceState(null, '', save || location.pathname); if (!ok) out.bad.push(`${at}: the route ${h} does not exist`); }
        else if (/^#/.test(h)) { if (!document.getElementById(h.slice(1))) out.bad.push(`${at}: ${h} is not on the page`); }
        else if (/^(mailto|tel):/i.test(h)) {}
        else { let u = null; try { u = new URL(h, location.href); } catch (e) {}
          if (!u || !/^https?:$/.test(u.protocol)) out.bad.push(`${at}: "${h}" is not a well-formed address`);
          else if (u.origin === location.origin) out.fetch.push({ at, url: u.pathname + u.search });
          else { out.ext++; if (!/\./.test(u.hostname)) out.bad.push(`${at}: "${h}" is not a well-formed address`); } }
      } else if (it.tag === 'a' && !it.oc) out.bad.push(`${at}: a link with no href and nothing to do`);
      if (it.oc) {
        // text inside quotes (a trainee's name passed to a button, say) is data, not a call
        const code = it.oc.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, "''");
        const calls = [...code.matchAll(/(^|[^\w$.'"`])([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/g)].map(m => m[2]);
        for (const c of calls) { const root = c.split('.')[0]; if (SKIP.has(root) || /^(this|event|document|window\.event)\b/.test(c)) continue;
          if (c.split('.').length > 1 && ['document', 'window', 'location', 'history', 'navigator', 'console', 'localStorage', 'sessionStorage', 'state'].includes(root)) continue;
          out.calls++;
          if (!defined(root)) out.bad.push(`${at}: its onclick calls ${c}(), and ${root} does not exist`);
          else if (!fnOk(c)) out.bad.push(`${at}: its onclick calls ${c}(), which is not a function`); }
        // where it goes: goto('view', id) a page that exists, openTool('id') a tool that exists (openTool drops an unknown id silently)
        for (const m of it.oc.matchAll(/\bgoto\(\s*['"](\w*)['"]\s*(?:,\s*['"]?([\w-]+)['"]?)?/g)) { out.targets++; const v = m[1], id = m[2];
          if (v === 'day') { if (id && !/^[a-z_$]/i.test(id) && !DAYS.some(d => String(d.id) === id)) out.bad.push(`${at}: goto('day', ${id}): there is no Day ${id}`); }
          else if (v === 'tool') { if (id && /^[a-z]/i.test(id) && !['id', 't', 'tid', 'toolId'].includes(id) && !PRACTICE_TOOLS.some(t => t.id === id)) out.bad.push(`${at}: goto('tool', '${id}'): no such Practice Lab tool`); }
          else if (!routeViews().includes(v) && !drawn.has(v)) out.bad.push(`${at}: goto('${v}'): no such page`); }
        for (const m of it.oc.matchAll(/\bopenTool\(\s*['"]([\w-]+)['"]/g)) { out.targets++; const t = window.pdTool ? pdTool(m[1]) : null;
          if (window.pdTool && !t) out.bad.push(`${at}: openTool('${m[1]}'): no such tool`); else if (t && !t.live) out.bad.push(`${at}: openTool('${m[1]}'): the tool is not live (it only says "coming soon")`); }
        [...it.oc.matchAll(/['"`]((?:https?:\/\/|\/)[^'"`\s]+)['"`]/g)].forEach(m => { let u = null; try { u = new URL(m[1], location.href); } catch (e) {}
          if (!u) out.bad.push(`${at}: its onclick opens "${m[1]}", not a well-formed address`); else if (u.origin === location.origin) out.fetch.push({ at, url: u.pathname + u.search }); else out.ext++; });
      }
    }
    const urls = [...new Set(out.fetch.map(f => f.url))], status = {};
    await Promise.all(urls.map(async u => { try { const res = await fetch(u, { method: 'GET', headers: { Range: 'bytes=0-0' } }); status[u] = res.status; } catch (e) { status[u] = 0; } }));
    out.fetch.forEach(f => { const s = status[f.url]; if (![200, 206, 304].includes(s)) out.bad.push(`${f.at}: ${f.url} answers ${s}`); });
    out.files = urls.length;
    return out;
  });
  [...new Set(r.bad)].forEach(fail);
  await browser.close();
  if (failures.length) { console.log(`✗ Links and buttons (${failures.length}):\n  ` + failures.slice(0, 120).join('\n  ')); process.exit(1); }
  console.log(`🔗 Links and buttons: ${r.items} on ${r.pages} pages (top bar, dashboard, every page, Case Profile, Objectives, every deck page, Knowledge Check, Practice Lab); ${r.routes} in-app routes exist, ${r.files} same-site files answer 200, ${r.calls} onclick calls name a function that exists, ${r.targets} goto()/openTool() targets exist, ${r.ext} external links are well-formed, and no "#" is a dead end.`);
})().catch(e => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
