// 🧪 The Practice Lab, the CM / EA-PA way (js/pd-practice-lab.js): its own step after the deck, not a slide on it.
// Checked, as a trainee with every day open:
//   1. each lab's activities in pdPracticeLab.LABS match the activity tabs as drawn (same count, same order);
//   2. no day's deck carries a Practice Lab slide; its last page's button reads "Next: 🧪 Day N Practice Lab" and opens
//      the lab on its first activity;
//   3. the lab's last activity's button reads "Next: ✍️ Day N Knowledge Check" and opens the Knowledge Check;
//   4. the 🧪 Practice page, the Case Management way: a Day tab per day (5); each day's panel has ▶ Open the lab, its 🛠 Tools
//      for this session (each tool once) and an OPEN → per activity; 📋 Activities is on its "Any day" row;
//      "☰ Every practice item, by type" still reaches every practice item;
//   5. nothing is mislinked: every button on the Practice Lab page and in each activity calls a function that exists,
//      and every page it goes to draws something;
//   6. on a laptop, each activity shows the breadcrumb row and DAY n'S ACTIVITIES (js/pd-lab-layout.js) in LABS order,
//      and a click on an activity in the list opens it;
//   7. the trainee's assigned LSH CaseWorX case (js/pd-caseworx-cases.js): the Practice Lab page names it (its case
//      number, never the MC id), each day's activity shows 🗂 Today in CaseWorX for it, and Open my case opens LSH
//      CaseWorX on that Training Library file (?mock=<MC id>&program=pd), with the file's facts and the day's steps above it.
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
        // CM's Practice page: a Day tab per day; the picked day's panel has its 🛠 Tools once and an OPEN → per activity
        const tabs = [...document.querySelectorAll('.pxl-tab')];
        if (tabs.length !== DAYS.length) f.push(`4. the Practice page shows ${tabs.length} Day tabs, not ${DAYS.length}`);
        for (const d of DAYS) {
            pdPracticeLab.day(d.id); await sleep(80);
            const c = document.querySelector('.pxl-panel'), t = (relatedTools(d.id) || []).find(x => pdPracticeLab.LABS[x.id]);
            if (!c || c.id !== `pxl-day-${d.id}`) { f.push(`4. the Day ${d.id} tab did not show Day ${d.id}'s lab`); continue; }
            if (!c.querySelector('.pxl-open')) f.push(`4. Day ${d.id}'s panel has no ▶ Open the lab`);
            if (!/Tools for this session/.test(c.textContent)) f.push(`4. Day ${d.id}'s panel has no 🛠 Tools for this session`);
            const go = c.querySelectorAll('.pxl-acts .pxl-go');
            if (t && go.length !== pdPracticeLab.LABS[t.id].length) f.push(`4. Day ${d.id}'s panel has ${go.length} OPEN buttons for ${pdPracticeLab.LABS[t.id].length} activities`);
            const seen = new Set(); c.querySelectorAll('.pxl-tool').forEach(b => { const k = b.getAttribute('onclick'); if (seen.has(k)) f.push(`4. Day ${d.id}'s Tools row offers ${b.textContent.trim()} twice`); seen.add(k); });
        }
        if (!document.querySelector(".pxl-any [onclick=\"goto('activities')\"]")) f.push('4. 📋 Activities is not on the Practice page');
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

        // 7. the assigned LSH CaseWorX case
        const cw = window.pdCaseworx && pdCaseworx.assigned();
        if (!cw) f.push('7. no assigned LSH CaseWorX case (window.pdCaseworx)');
        else {
            state.isAdmin = false; goto('practice'); await sleep(200);   // as the trainee sees it
            const chip = (document.querySelector('.pxl-hero .cw-chip') || {textContent: ''}).textContent;
            if (!chip.includes(cw.no)) f.push(`7. the Practice Lab page doesn't name the assigned case ${cw.no}: "${chip.trim().slice(0, 80)}"`);
            if (/MC-\d/.test(chip)) f.push('7. a trainee sees the Training Library id on the Practice Lab page');
            state.isAdmin = true;
            if (innerWidth >= 1001) for (const id of Object.keys(pdPracticeLab.LABS)) {
                goto('tool', id); await sleep(200);
                const side = document.querySelector('.pdl-side .cw-side');
                if (!side || !side.textContent.includes(cw.no) || !side.querySelector('.cw-open')) f.push(`7. ${id}: no 🗂 Today in CaseWorX for ${cw.no}`);
            }
            const was = window.openTool; let got = null;
            window.openTool = function (id, mode, extra) { got = [id, mode, extra]; };
            try { pdCaseworx.open(); } finally { window.openTool = was; }
            if (!got || got[0] !== 'cms' || got[2] !== 'mock=' + cw.id) f.push(`7. Open my case calls openTool(${JSON.stringify(got)})`);
            pdCaseworx.open(); await sleep(150);
            const fr = [...document.querySelectorAll('#pd-toolframe iframe')].find(x => x.style.display !== 'none');
            const src = fr ? fr.getAttribute('src') : '';
            if (!/[?&]program=pd(&|$)/.test(src) || !src.includes('mock=' + cw.id)) f.push(`7. LSH CaseWorX doesn't open on the file: ${src || 'no frame'}`);
            const strip = (document.querySelector('#pd-toolframe .sim-keywrap') || {textContent: ''}).textContent;
            if (!strip.includes(cw.no)) f.push(`7. the strip above LSH CaseWorX doesn't show ${cw.no}`);
            if (document.querySelectorAll('#pd-toolframe .sim-keywrap .cw-steps li').length < 2) f.push("7. the strip above LSH CaseWorX doesn't list the day's steps on the file");
            // Day 1: the file is already on file, so CaseWorX opens on its search and the strip names the case to find
            closeToolFrame(); goto('tool', 'pdSetup1'); await sleep(200);
            const d1 = document.querySelector('.pdl-side .cw-open');
            if (!d1 || !/Find my case/.test(d1.textContent)) f.push(`7. Day 1's button doesn't say Find my case: "${d1 ? d1.textContent : ''}"`);
            got = null; window.openTool = function (id, mode, extra) { got = [id, mode, extra]; };
            try { pdCaseworx.open(); } finally { window.openTool = was; }
            if (!got || got[0] !== 'cms' || got[2]) f.push(`7. Day 1 doesn't open LSH CaseWorX on its search: openTool(${JSON.stringify(got)})`);
            pdCaseworx.open(); await sleep(150);
            const s1 = (document.querySelector('#pd-toolframe .sim-keywrap') || {textContent: ''}).textContent;
            if (!/Find your case/.test(s1) || !s1.includes(cw.no) || !/Search LSH CaseWorX for/.test(s1)) f.push(`7. Day 1's strip doesn't say to search for ${cw.no}: "${s1.slice(0, 120)}"`);
            if (/Create Angela|Start a New Case/.test(document.getElementById('app').textContent)) f.push('7. Day 1 still asks the trainee to create a case in LSH CaseWorX');
            const step = [...document.querySelectorAll('#app .pd-cms')].map(x => x.textContent).join(' ');
            if (step && !step.includes(cw.no)) f.push(`7. Day 1's LSH CaseWorX step doesn't name the trainee's case ${cw.no}`);
            closeToolFrame();
            openTool('cms'); await sleep(150);
            if ((document.querySelector('#pd-toolframe .sim-keywrap') || {textContent: ''}).textContent.includes(cw.no)) f.push('7. a plain LSH CaseWorX opening still shows the assigned case strip');
            closeToolFrame();
        }
        return f;
    });
    out.forEach(fail);
    await browser.close();
    if (failures.length) { console.error('Practice Lab check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log('🧪 Practice Lab: its own step (no deck slide), deck → lab → Knowledge Check buttons work for every day, LABS match the activities drawn, the Practice page has a Day tab per day, each day with its tools once and an OPEN per activity, no button is mislinked, each activity shows the breadcrumb row and the day\'s activity list, and the trainee\'s assigned LSH CaseWorX case is named and opens on its file.');
})().catch(e => { console.error(e); process.exit(1); });
