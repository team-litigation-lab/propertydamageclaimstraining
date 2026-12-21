// A trainee named O'Brien (or D'Angelo, N'Diaye…) gets working buttons on every trainer page. A name put inside an inline
// handler (onclick="confirmRevokeTrainee('…', 'Shane O'Brien')") has to be escaped for JavaScript before it is escaped for
// HTML: esc() turns ' into &#39;, which the browser reads back as ' before the handler runs. The Revoke button on 👥
// Trainees & Actions was dead for such a name (SyntaxError: missing ) after argument list).
// This registers trainees with an apostrophe in their name, opens every trainer page they appear on and compiles every
// inline handler there; then clicks that trainee's Revoke and checks its confirmation names them (nothing is deleted).
// Usage: node .github/scripts/apostrophe-names.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = [];
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    let dialog = null;
    page.on('dialog', (d) => { dialog = d.message(); d.dismiss().catch(() => {}); });
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof sharedSet === 'function' && typeof PDShell !== 'undefined', null, { timeout: 15000 });
    const tag = String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]);
    const name = `Shane O'Brien${tag}`, id = `shane-o-brien${tag}--b100926`;
    await page.evaluate(async ([id, name]) => {
        // (the test server has no admin password: the page is a trainer's)
        await sharedSet('trainee:' + id, { id, name, firstName: 'Shane', lastName: name.slice(6), fullName: name, batch: 'B100926', approved: true, registeredAt: new Date().toISOString(), dayProgress: { 1: { done: true, score: 80, date: new Date().toISOString() } } });
        state.isAdmin = true;
    }, [id, name]);
    const pages = [["scorecard", "cards"], ["scorecard", "ranks"], ["scorecard", "people"], ["scorecard", "fb"], ["audit"], ["batches"]];
    for (const [tab, sub] of pages) {
        await page.evaluate(([tab, sub]) => { goto('admin'); if (typeof refreshAdminData === 'function') refreshAdminData(); PDShell.go(tab); if (sub) PDShell.sub(sub); if (tab === 'scorecard' && PDShell.batch) PDShell.batch('B100926'); }, [tab, sub]);
        await page.waitForTimeout(1800);
        const bad = await page.evaluate(() => {
            const out = [];
            document.querySelectorAll('*').forEach((el) => [...el.attributes].forEach((a) => {
                if (!/^on/.test(a.name)) return;
                try { new Function('event', a.value); } catch (e) { out.push(`${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 40)}" ${a.name}="${a.value.slice(0, 140)}": ${e.message}`); }
            }));
            return out;
        });
        bad.forEach((b) => failures.push(`Admin ${tab}${sub ? ' · ' + sub : ''}: a handler doesn't compile: ${b}`));
    }
    // 👥 Trainees & Actions: their Revoke asks to confirm, naming them (dismissed: nothing is deleted)
    await page.evaluate(() => { goto('admin'); PDShell.go('scorecard'); PDShell.sub('people'); if (PDShell.batch) PDShell.batch('B100926'); });
    await page.waitForTimeout(1500);
    const clicked = await page.evaluate((id) => { const b = [...document.querySelectorAll('button')].find((x) => /^Revoke$/.test(x.textContent.trim()) && (x.getAttribute('onclick') || '').includes(id)); if (b) b.click(); return !!b; }, id);
    await page.waitForTimeout(500);
    if (!clicked) failures.push(`no Revoke button for ${name} on 👥 Trainees & Actions`);
    else if (!dialog || !dialog.includes(name)) failures.push(`Revoke for ${name} asked nothing (${dialog || 'no confirmation'})`);
    const still = await page.evaluate((id) => sharedGet('trainee:' + id), id);
    if (!still) failures.push('the trainee was deleted although Revoke was cancelled');
    await browser.close();
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`Apostrophe names test passed (${name}: every trainer page's handlers compile; Revoke asks to confirm, naming them).`);
})().catch((e) => { console.error(e); process.exit(1); });
