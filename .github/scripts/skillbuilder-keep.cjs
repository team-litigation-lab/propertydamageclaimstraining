// A Skill Builder keeps the trainee's answers (crawl 2026-12-22): the calls picked in its dropdowns, the boxes ticked and the
// option chosen are still there, and still count for "Check my …", after the trainee leaves the tool and comes back, and after
// a reload. (renderTool starts the tool's state afresh, so the answers come back through the lab auto-save, which keeps a
// control only if it has an id.)
// Usage: node .github/scripts/skillbuilder-keep.cjs http://localhost:8787/ [toolId]
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.on('pageerror', (e) => fail(`page error: ${e.message}`));
  await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
  await signIn(page, 'Kit', 'Keeper' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B100926');
  const kit = await page.evaluate(() => (window.__pdKit ? { ns: 'pd', ui: '__pdUI' } : { ns: 'md', ui: '__mdUI' }));
  const TOOL = process.argv[3] || (kit.ns === 'pd' ? 'pdSetup1' : 'mdIntake1');
  const open = async () => { await page.evaluate((t) => goto('tool', t), TOOL); await page.waitForTimeout(1500); };
  // what is on the screen, and what the tool's own state holds (what "Check my …" reads)
  const read = () => page.evaluate((ns) => {
    const body = document.getElementById('toolBody');
    return {
      sels: [...body.querySelectorAll('select')].map((s) => s.value),
      chks: [...body.querySelectorAll('input[type=checkbox]')].map((c) => c.checked),
      rads: [...body.querySelectorAll('input[type=radio]')].map((r) => r.checked),
      state: JSON.stringify((toolState[ns] || {})),
    };
  }, kit.ns);
  await open();
  // answer: each dropdown its second-to-last option, every other box ticked, in each choice the first option then the last
  await page.evaluate(() => {
    const body = document.getElementById('toolBody');
    const fire = (el) => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    body.querySelectorAll('select').forEach((s) => { s.selectedIndex = Math.max(1, s.options.length - 2); fire(s); });
    body.querySelectorAll('input[type=checkbox]').forEach((c, i) => { if (i % 2 === 0) { c.checked = true; fire(c); } });
    const groups = {}; body.querySelectorAll('input[type=radio]').forEach((r) => (groups[r.name] = groups[r.name] || []).push(r));
    Object.values(groups).forEach((g) => { g[0].checked = true; fire(g[0]); g[g.length - 1].checked = true; fire(g[g.length - 1]); });
  });
  const want = await read();
  if (!want.sels.length || want.sels.some((v) => !v)) fail(`${TOOL}: the test could not answer the dropdowns: ${JSON.stringify(want.sels)}`);
  await page.waitForTimeout(1200);   // the lab auto-save
  const same = (got, when) => {
    for (const k of ['sels', 'chks', 'rads']) if (JSON.stringify(got[k]) !== JSON.stringify(want[k])) fail(`${TOOL} ${when}: the ${k === 'sels' ? 'calls picked' : k === 'chks' ? 'boxes ticked' : 'option chosen'} are lost: ${JSON.stringify(got[k])}, was ${JSON.stringify(want[k])}`);
    if (got.state !== want.state) fail(`${TOOL} ${when}: "Check my …" would not see the answers (tool state ${got.state.slice(0, 160)}, was ${want.state.slice(0, 160)})`);
  };
  // 1. leave for the dashboard and open the tool again
  await page.evaluate(() => goto('dashboard')); await page.waitForTimeout(600);
  await open(); same(await read(), 'after leaving and coming back');
  // 2. reload the page and open the tool again
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2500);
  await open(); same(await read(), 'after a reload');
  await browser.close();
  if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
  console.log(`Skill Builder answers are kept (${TOOL}: ${want.sels.length} calls, ${want.chks.filter(Boolean).length} ticks, ${want.rads.filter(Boolean).length} choices, after leaving and after a reload).`);
})().catch((e) => { console.error(e); process.exit(1); });
