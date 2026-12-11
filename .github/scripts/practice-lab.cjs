// 🧪 The Practice Lab, the CM / EA-PA way (js/pd-practice-lab.js): its own step after the deck, not a slide on it.
// Checked, as a trainee with every day open:
//   1. each lab's activities in pdPracticeLab.LABS match the activity tabs as drawn (same count, same order);
//   2. no day's deck carries a Practice Lab slide; its last page's button reads "Next: 🧪 Day N Practice Lab" and opens
//      the lab on its first activity;
//   3. the lab's last activity's button reads "Next: ✍️ Day N Knowledge Check" and opens the Knowledge Check;
//   4. the 🧪 Practice Lab page shows a card per day (5), each with ▶ Open lab and its 🛠 Tools for this session;
//      "☰ Every practice item, by type" still reaches every practice item;
//   5. nothing is mislinked: every button on the Practice Lab page and in each activity calls a function that exists,
//      and every page it goes to draws something;
//   6. on a laptop, each activity shows the breadcrumb row and DAY n'S ACTIVITIES (js/pd-lab-layout.js) in LABS order,
//      and a click on an activity in the list opens it.
// Usage: node .github/scripts/practice-lab.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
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
    await signIn(page, 'Pat', 'Lab', 'B120326');
    const out = await page.evaluate(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms)); const f = [];
        state.isAdmin = true; state.adminPreview = false;
        for (const d of DAYS) {
            const t = relatedTools(d.id)[0];
            const labs = pdPracticeLab.LABS[t.id];
            if (!labs) { f.push(`1. Day ${d.id} (${t.id}) has no lab in LABS`); continue; }
            goto('tool', t.id); await sleep(150);
            const tabs = [...document.querySelectorAll('#toolBody .wizard-tab')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
            if (tabs.length !== labs.length) f.push(`1. Day ${d.id}: ${labs.length} activities in LABS, ${tabs.length} drawn`);
            labs.forEach(([label], i) => { if (tabs[i] && !tabs[i].includes(label)) f.push(`1. Day ${d.id} activity ${i + 1}: "${label}" vs "${tabs[i]}"`); });

            const sl = buildDaySlides(d);
            if (sl.some(s => s.type === 'practiceLab')) f.push(`2. Day ${d.id}'s deck still has a Practice Lab slide`);
            goto('day', d.id); state.dayViewMode = 'slides'; state.lessonSlide = sl.length - 1; state.slidePage = 0; render(); await sleep(80);
            const next = [...document.querySelectorAll('#app > main button')].find(b => /Practice Lab/.test(b.textContent) && /Next/.test(b.textContent));
            if (!next) f.push(`2. Day ${d.id}'s last deck page has no "Next: 🧪 Day ${d.id} Practice Lab" button`);
            else { next.click(); await sleep(200); if (state.view !== 'tool' || (state.toolId || state.activeTool) !== t.id) f.push(`2. Day ${d.id}'s deck button opened ${state.view}:${state.toolId || state.activeTool}, not the lab`); }

            goto('tool', t.id); await sleep(150); wizardGoTo(labs.length - 1); await sleep(150);
            const kc = [...document.querySelectorAll('.wizard-nav button')].find(b => /Knowledge Check/.test(b.textContent));
            if (!kc) f.push(`3. Day ${d.id}'s last lab activity has no "Next: ✍️ Day ${d.id} Knowledge Check" button`);
            else { kc.click(); await sleep(150); if (state.view !== 'day' || state.dayId !== d.id || state.dayViewMode !== 'knowledgeCheck') f.push(`3. Day ${d.id}'s lab button opened ${state.view}/${state.dayViewMode}`); }
        }
        goto('practice'); await sleep(150);
        const cards = [...document.querySelectorAll('.pxl-card')];
        if (cards.length !== DAYS.length) f.push(`4. the Practice Lab page shows ${cards.length} cards, not ${DAYS.length}`);
        cards.forEach((c, i) => { if (!c.querySelector('button')) f.push(`4. card ${i + 1} has no button`); if (!/Tools for this session/.test(c.textContent)) f.push(`4. card ${i + 1} has no 🛠 Tools for this session`); });
        pdPracticeLab.all(true); await sleep(150);
        if (document.querySelector('.pxl-grid')) f.push('4. "☰ Every practice item, by type" did not open the full list');
        pdPracticeLab.all(false);

        // 5. nothing mislinked: every button on the Practice Lab page and in every lab activity calls a function that
        //    exists, and every page it goes to is a real page (it draws something)
        const calls = new Set(), grab = () => document.querySelectorAll('#app [onclick]').forEach(x => calls.add(x.getAttribute('onclick')));
        goto('practice'); await sleep(120); grab();
        for (const id of Object.keys(pdPracticeLab.LABS)) { goto('tool', id); await sleep(120); for (let i = 0; i < pdPracticeLab.LABS[id].length; i++) { wizardGoTo(i); await sleep(60); grab(); } }
        const pages = new Set();
        for (const c of calls) {
            for (const m of c.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/g)) {
                const fn = m[1]; if (/^(if|return|String|Number)$/.test(fn) || /^(event|this|Math|JSON|document|window)\./.test(fn)) continue;
                if (typeof fn.split('.').reduce((o, k) => o == null ? undefined : o[k], window) !== 'function') f.push(`5. a button calls ${fn}(), which does not exist: ${c.slice(0, 80)}`);
            }
            for (const m of c.matchAll(/goto\(\s*'([\w-]+)'/g)) pages.add(m[1]);
        }
        for (const v of pages) { goto(v, v === 'day' ? 1 : undefined); await sleep(100); const txt = (document.querySelector('#app > main') || {innerText: ''}).innerText.trim();
            if (state.view !== v || txt.length < 40) f.push(`5. a button goes to "${v}", which is not a page (${txt.length} characters drawn)`); }

        // 6. on a laptop, the activity in the LSH Academy layout (js/pd-lab-layout.js): the breadcrumb row and DAY n'S
        //    ACTIVITIES list the lab's activities in order, and a click on one opens it
        if (innerWidth >= 1001) for (const id of Object.keys(pdPracticeLab.LABS)) {
            goto('tool', id); await sleep(200); wizardGoTo(0); await sleep(150);
            const items = [...document.querySelectorAll('.pdl-item b')].map(x => x.textContent.trim()), labels = pdPracticeLab.LABS[id].map(x => x[0]);
            if (items.join('|') !== labels.join('|')) { f.push(`6. ${id}: the activity list reads ${items.join(' / ') || 'nothing'}`); continue; }
            document.querySelectorAll('.pdl-item')[2].click(); await sleep(200);
            const crumb = (document.querySelector('.pdl-crumb') || {textContent: ''}).textContent;
            if (!/Activity 3 of 4/i.test(crumb) || !crumb.includes(labels[2])) f.push(`6. ${id}: a click on activity 3 shows "${crumb}"`);
            if (!document.querySelector('.pdl-item.on') || !document.querySelector('.pdl-item.on').textContent.includes(labels[2])) f.push(`6. ${id}: activity 3 is not lit in the list`);
        }
        return f;
    });
    out.forEach(fail);
    await browser.close();
    if (failures.length) { console.error('Practice Lab check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('🧪 Practice Lab: its own step (no deck slide), deck → lab → Knowledge Check buttons work for every day, LABS match the activities drawn, the Practice Lab page has a card per day with its tools, no button is mislinked, and each activity shows the breadcrumb row and the day\'s activity list.');
})().catch(e => { console.error(e); process.exit(1); });
