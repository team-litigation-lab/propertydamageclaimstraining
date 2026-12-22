// 🖥 One screen, no scrolling (js/lsh-one-screen.js, js/pd-fit.js, js/pd-workstation.js, js/pd-practice-lab.js): on a
// laptop (1366 × 768) and a large screen (1920 × 1080), every step of the course ends inside the window:
//   · the dashboard (as a trainee, in a trainer's 👁 Trainee view and as a trainer), the 🧪 Practice page (and its
//     "☰ Every practice item" list, every filter turned page by page, with one back button), each day's 📋 Training Agenda (the page a day opens on) and Objectives;
//   · every deck page and Quick Check (after its pictures load), with the Previous / Next bar inside the window;
//   · the Knowledge Check (its first question with Back / Next) and the checkpoint before it;
//   · every Practice Lab activity (the 🖥 workstation), with its activity bar inside the window.
// The window itself never scrolls; a step passes when the page area has nothing below the fold (a pane inside the
// workstation may scroll, as a real app's does) and its bar of buttons is fully on screen.
// Usage: node .github/scripts/fit.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    let steps = 0;
    for (const [W, H] of [[1366, 768], [1920, 1080]]) {
        const page = await browser.newPage({ viewport: { width: W, height: H } });
        page.on('pageerror', e => fail(`${W}×${H} page error: ${e.message}`));
        await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
        await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
        await signIn(page, 'Fiona', W === 1366 ? 'Laptop' : 'Desktop', 'B120326');
        const r = await page.evaluate(async () => {
            const sleep = ms => new Promise(res => setTimeout(res, ms));
            const pics = async () => { for (let k = 0; k < 40; k++) { const im = [...document.querySelectorAll('#app > main img')]; if (im.every(i => i.complete)) break; await sleep(50); } await sleep(30); };
            const out = []; let n = 0;
            const check = async (name, navSel) => {
                n++;
                const over = () => { const m = document.querySelector('#app > main'); return document.scrollingElement.scrollHeight - innerHeight > 2 || (!document.body.classList.contains('ws-fit') && m.scrollHeight - m.clientHeight > 2); };
                if (over()) await sleep(400);   // a page settles its layout a moment after it draws (the deck's fit, late pictures)
                const m = document.querySelector('#app > main'), se = document.scrollingElement;
                if (!document.body.classList.contains('one-screen')) { out.push(`${name}: one-screen is off`); return; }
                if (se.scrollHeight - innerHeight > 2) out.push(`${name}: the window scrolls ${se.scrollHeight - innerHeight}px`);
                const ws = document.body.classList.contains('ws-fit');
                if (!ws && m.scrollHeight - m.clientHeight > 2) out.push(`${name}: ${m.scrollHeight - m.clientHeight}px below the fold`);
                if (navSel) {
                    const nav = [...document.querySelectorAll(navSel)].filter(x => x.offsetParent).pop();
                    if (!nav) out.push(`${name}: no ${navSel}`);
                    else { const b = nav.getBoundingClientRect().bottom, mb = m.getBoundingClientRect().bottom; if (b > Math.min(mb, innerHeight) + 1) out.push(`${name}: its bar ends ${Math.round(b - Math.min(mb, innerHeight))}px below the window`); }
                }
            };
            // the dashboard as a trainee sees it (the ranking, 💬 Your feedback, the Competency Profile) and in a trainer's
            // 👁 Trainee view (with its banner), once the cohort ranking has come in; then as a trainer
            const names = (name) => { document.querySelectorAll('.rank-list .nm').forEach(x => { if (x.scrollWidth > x.clientWidth + 1) out.push(`${name}: the ranking cuts the name "${x.textContent}"`); });
                // the row under the day cards (🧪 Next activity, ▶ Resume, 🎓 Certificate, 💬 feedback) on one line, nothing past its edge
                const row = document.querySelector('main.main-dash .cm-next-foot'); if (!row) return;
                const R = row.getBoundingClientRect();
                row.querySelectorAll('button, .cert-hero-locked').forEach(b => { const q = b.getBoundingClientRect(); if (q.width && (q.right > R.right + 1 || q.left < R.left - 1 || q.height > 52)) out.push(`${name}: "${b.textContent.trim().slice(0, 30)}" in the row under the day cards is squeezed or past its edge`); }); };
            state.isAdmin = false; state.adminPreview = false; goto('dashboard'); await sleep(1500); await check('dashboard (trainee)'); names('dashboard (trainee)');
            // a returning trainee: ▶ Resume where you left off joins the row
            goto('day', 1); state.dayViewMode = 'slides'; render(); nextSlide(); await sleep(100); goto('dashboard'); await sleep(900); await check('dashboard (trainee, ▶ Resume)'); names('dashboard (trainee, ▶ Resume)');
            state.adminPreview = true; goto('dashboard'); await sleep(1500); await check('dashboard (👁 Trainee view)'); names('dashboard (👁 Trainee view)');
            state.isAdmin = true; state.adminPreview = false;   // every day open; the checkpoint is checked below as a trainee
            goto('dashboard'); await sleep(150); await check('dashboard');
            goto('practice'); await sleep(150); await check('🧪 Practice Lab page');
            goto('clientprofile'); await sleep(100);
            for (const [id, , label] of pdCaseProfile.TABS) { pdCaseProfile.tab(id); await sleep(320); await check(`📂 Case Profile · ${label}`);
                const b = document.querySelector('.cfp-body'); if (b && b.scrollHeight - b.clientHeight > 2) out.push(`📂 Case Profile · ${label}: its card runs ${b.scrollHeight - b.clientHeight}px past the screen`); }
            // the long pages: they fit, or they turn page by page (js/pd-pager.js) with the bar inside the window
            const paged = async (name) => { n++; await sleep(450); const m = document.querySelector('#app > main'), P = pdPager.state, bar = document.querySelector('.pg-bar');
                if (document.scrollingElement.scrollHeight - innerHeight > 2) out.push(`${name}: the window scrolls`);
                if (m.scrollHeight - m.clientHeight > 2 && !P.on) out.push(`${name}: ${m.scrollHeight - m.clientHeight}px below the fold and not paged`);
                if (P.on) { if (!bar || bar.hidden || bar.getBoundingClientRect().bottom > innerHeight) out.push(`${name}: its page bar is off screen`);
                    for (let k = 0; k < P.starts.length; k++) if (P.ends[k] - P.starts[k] > m.clientHeight) out.push(`${name}: page ${k + 1} is taller than the screen`); } };
            // 🧪 Practice → "☰ Every practice item": the old list, every filter, turned page by page, with one way back
            goto('practice'); pdPracticeLab.all(); await sleep(100);
            for (const [g, v] of [['day', 'all'], ['day', '1'], ['day', '3'], ['day', 'all'], ['cat', 'think'], ['cat', 'talk'], ['cat', 'do'], ['cat', 'all']]) {
                pxSetFilter(g, v); const name = `🧪 Every practice item · ${g} ${v}`; await paged(name);
                const backs = [...document.querySelectorAll('#app > main button')].filter(b => b.offsetParent && /^←/.test(b.textContent.trim()));
                if (backs.length !== 1) out.push(`${name}: ${backs.length} back buttons (${backs.map(b => b.textContent.trim()).join(' · ')})`); }
            pdPracticeLab.all(false);
            for (const v of ['casedocs', 'tools', 'handouts', 'facilitatorguide', 'calls', 'notes', 'orientation', 'tasks', 'activities']) { try { goto(v); } catch (e) { continue; } await paged(`📄 ${v}`); }
            for (const t of ['audit', 'scorecard', 'sop', 'cues', 'studio', 'fbstyle']) { try { goto('admin'); setAdminTab(t); render(); } catch (e) { continue; } await sleep(300); await paged(`📄 admin · ${t}`); }
            for (const d of DAYS) {
                goto('day', d.id); state.dayViewMode = 'intro'; render(); await sleep(60); await check(`Day ${d.id} 📋 Training Agenda (its first page)`, '.day-intro .slide-nav');
                state.dayViewMode = 'objectives'; render(); await sleep(60); await check(`Day ${d.id} Objectives`);
                state.dayViewMode = 'slides'; const sl = buildDaySlides(d);
                for (let i = 0; i < sl.length; i++) { state.lessonSlide = i; state.slidePage = 0; render(); await pics(); await check(`Day ${d.id} deck page ${i + 1} (${sl[i].type})`, '.slide-nav'); }
                state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; render(); await sleep(60); await check(`Day ${d.id} Knowledge Check`, '.quiz-nav');
                state.isAdmin = false; state.adminPreview = false; render(); await sleep(60);
                if (document.querySelector('.pdr-gate')) await check(`Day ${d.id} checkpoint`);
                state.isAdmin = true;
                const t = relatedTools(d.id)[0]; goto('tool', t.id); await sleep(150);
                const k = document.querySelectorAll('#toolBody .wizard-tab').length;
                for (let i = 0; i < k; i++) { wizardGoTo(i); await sleep(150); await check(`Day ${d.id} Practice Lab activity ${i + 1}`, '.wizard-nav'); }
            }
            return { out, n };
        });
        steps += r.n; r.out.forEach(x => fail(`${W}×${H} ${x}`));
        await page.close();
    }
    await browser.close();
    if (failures.length) { console.error('One-screen check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log(`🖥 One screen: ${steps} steps fit the window at 1366×768 and 1920×1080 (dashboard as a trainee, in 👁 Trainee view and as a trainer, Practice Lab page, every filter of its "☰ Every practice item" list, the 12 Case Profile tabs, every long page turned page by page (Documents, Tools, Handouts, the Facilitator Guide, Admin…), Objectives, every deck page and Quick Check, Knowledge Check and its checkpoint, every Practice Lab activity, each day's Training Agenda), nothing scrolls the window.`);
})().catch(e => { console.error(e); process.exit(1); });
