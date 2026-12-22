// This course talks about itself, not the EA/PA course it was copied from. The shared engine came from EA-PA-TRAINING with its
// words: "Executive & Personal Assistant", the client Elias Thorne, ten days. A run through every screen (2026-12-22) found
// them where a trainer or trainee reads them: the SOP Reference's day buttons ran Day 1 to Day 10 ("Day 6 (soon)" …
// "Day 10 (soon)") in this five-day course, the Activities form suggested "e.g. Draft Elias's Monday briefing email", and
// the AI grader was told to score "Executive Presence & Judgment" (the trainee's report calls it Professional Judgment &
// Advocacy, and the grader's comments echo the words it was given).
// This reads every screen a trainee or trainer can open (each day's objectives, every slide, the Knowledge Checks, every
// Skill Builder and its parts, the pages, the Claim File, the admin sections, the SOP for each day, the Activities form)
// and the prompts the Skill Builder grader and the crisis roleplay send to the AI, and fails on the EA/PA course's words.
// (Code names such as role "ea" and comments are left alone: no one reads them.) orientation-words.cjs checks the Orientation deck.
// Usage: node .github/scripts/course-words.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = [];
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await signIn(page, 'Words', 'Check', 'B100926');
    await page.evaluate(() => { state.isAdmin = true; });   // every day, tool and admin section
    const report = await page.evaluate(async () => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        // a day past this course's last (Day 6 … Day 10 in a five-day course) is the EA/PA course's ten days
        const WRONG = new RegExp(`Executive|Personal Assistant|\\bEAs?\\b|EA ?/ ?PA|EA-PA|Elias|Thorne|\\bTen days\\b|\\b10 days\\b|10-day roadmap|\\bDays? (${Array.from({ length: 10 - DAYS.length }, (_, i) => DAYS.length + 1 + i).join('|') || 'none'})\\b`);
        const hits = [], seen = new Set();
        let screens = 0;
        const scan = (where, text) => {
            screens++;
            const m = WRONG.exec(text); if (!m) return;
            const ctx = text.slice(Math.max(0, m.index - 60), m.index + 70).replace(/\s+/g, ' ');
            if (!seen.has(ctx)) { seen.add(ctx); hits.push(`${where} says "${m[0]}": …${ctx}…`); }
        };
        const screenText = () => document.body.innerText + ' ' + [...document.querySelectorAll('[placeholder],[title],[aria-label]')]
            .map((e) => [e.getAttribute('placeholder'), e.getAttribute('title'), e.getAttribute('aria-label')].filter(Boolean).join(' ')).join(' ');
        const visit = async (where, fn, wait = 40) => { try { fn(); await sleep(wait); document.querySelectorAll('details').forEach((x) => { x.open = true; }); scan(where, screenText()); } catch (e) { hits.push(`${where}: ${e.message}`); } };
        await visit('Dashboard', () => goto('dashboard'));
        const pages = typeof routeViews === 'function' ? routeViews().filter((v) => !['day', 'tool', 'login', 'pendingApproval', 'registrationDenied'].includes(v)) : [];
        for (const v of new Set([...pages, 'practice', 'casedocs', 'clientprofile', 'handouts', 'tasks', 'crisisroleplay', 'notes', 'activities', 'tools', 'calls', 'facilitatorguide'])) await visit(`page ${v}`, () => goto(v), 80);
        if (window.pdCaseProfile) for (const [id, , label] of pdCaseProfile.TABS) await visit(`Claim File › ${label}`, () => { goto('clientprofile'); pdCaseProfile.tab(id); });
        for (const d of DAYS) {
            await visit(`Day ${d.id} objectives`, () => { goto('day', d.id); state.dayViewMode = 'objectives'; render(); });
            const n = buildDaySlides(d).length;
            for (let i = 0; i < n; i++) await visit(`Day ${d.id} slide ${i + 1}`, () => { goto('day', d.id); state.dayViewMode = 'slides'; state.lessonSlide = i; state.slidePage = 0; render(); }, 10);
            await visit(`Day ${d.id} Knowledge Check`, () => { goto('day', d.id); state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; render(); });
        }
        for (const t of PRACTICE_TOOLS) {
            await visit(`Skill Builder ${t.id}`, () => goto('tool', t.id), 120);
            const parts = (toolState.wizardLabels || []).length;
            for (let i = 1; i < parts; i++) await visit(`Skill Builder ${t.id} part ${i + 1}`, () => { goto('tool', t.id); wizardGoTo(i); }, 60);
        }
        for (const t of ['audit', 'batches', 'sop', 'cues', 'studio', 'activities', 'fbstyle']) await visit(`Admin › ${t}`, () => { goto('admin'); setAdminTab(t); render(); }, 300);
        await visit('Admin › Activities › New activity', () => { goto('admin'); setAdminTab('activities'); render(); daEdit(null); }, 300);
        for (const d of DAYS) await visit(`SOP Reference Day ${d.id}`, () => { goto('admin'); setAdminTab('sop'); setSopDay(d.id); }, 120);
        // what the AI is told: the Skill Builder grader, and the crisis roleplay's next line (no AI is called)
        const prompts = [];
        const realGrade = window.gradeRubricJson, realText = window.callAIText;
        window.gradeRubricJson = async (p) => { prompts.push(['the Skill Builder grader', p]); return { accuracyScore: 20, presenceScore: 20, riskScore: 10, efficiencyScore: 10 }; };
        window.callAIText = async (p) => { prompts.push(['the crisis roleplay', p]); return 'Fine.'; };
        try {
            await runRubricEvaluation('Words check', 'Angela Carter property damage claim.', 'I called Crestline Mutual and asked the adjuster for the rental extension in writing, with the repair estimate and photos attached, and logged the call in the claim file.', '');
        } catch (e) { hits.push(`the Skill Builder grader: ${e.message}`); }
        const crTool = PRACTICE_TOOLS.find((t) => { try { goto('tool', t.id); (toolState.wizardLabels || []).forEach((_, i) => { if (!document.getElementById('crChatInput')) wizardGoTo(i); }); return !!document.getElementById('crChatInput'); } catch (e) { return false; } });
        if (crTool) { document.getElementById('crChatInput').value = 'I will get you the documents today.'; await crSendChat(); }
        window.gradeRubricJson = realGrade; window.callAIText = realText;
        prompts.forEach(([where, p]) => scan(`what ${where} tells the AI`, p));
        return { hits, screens, prompts: prompts.length, crisis: !!crTool };
    });
    await browser.close();
    report.hits.forEach((h) => failures.push(h));
    if (report.prompts < 2) failures.push(`expected the grader's and the crisis roleplay's prompts, read ${report.prompts} (crisis roleplay found: ${report.crisis})`);
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`Course wording test passed (${report.screens} screens and AI prompts name this course, none the EA/PA course).`);
})().catch((e) => { console.error(e); process.exit(1); });
