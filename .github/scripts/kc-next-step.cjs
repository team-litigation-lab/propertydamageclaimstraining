// The Knowledge Check's "what do I do now?" line counts the course's own Knowledge Checks. Passing the last day's check with
// another day's still to pass said "pass the remaining Knowledge Checks (4/10 so far)" in this 5-day course: the count was
// written as /10 (and the 🎓 Certificate button under it said "4/10 passed"). Both now read the course's total (certData().total, one check a day).
// Usage: node .github/scripts/kc-next-step.cjs http://localhost:8787/
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = [];
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Kc', 'Count' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B100926');
    const out = await page.evaluate(async () => {
        const last = DAYS[DAYS.length - 1];
        state.isAdmin = true;   // (no Practice Lab checkpoint in front of the check: the line under test is the same for everyone)
        // Days 1-3 passed, Day 4 not yet; the trainee passes the last day's Knowledge Check
        DAYS.slice(0, 3).forEach((d) => { state.progress[d.id] = { done: true, score: 90, date: new Date().toISOString(), history: [] }; });
        goto('day', last.id); state.dayViewMode = 'knowledgeCheck'; render();
        await new Promise((r) => setTimeout(r, 300));
        last.quiz.forEach((q, i) => { state.quizAnswers[i] = q.a; });
        await submitQuiz(last.id);
        return { text: (document.getElementById('quizWrap') || document.body).innerText, total: certData().total, passed: certData().passed };
    });
    const m = /pass the remaining Knowledge Checks \((\d+)\/(\d+) so far\)/.exec(out.text);
    if (!m) failures.push(`no "pass the remaining Knowledge Checks" line after passing the last day with Day 4 still to pass: ${out.text.slice(0, 300)}`);
    else if (+m[2] !== out.total || +m[1] !== out.passed) failures.push(`the line says ${m[1]}/${m[2]}; the course has ${out.passed} of ${out.total} passed`);
    const b = /🎓 Certificate \((\d+)\/(\d+) passed\)/.exec(out.text);
    if (!b) failures.push(`no "🎓 Certificate (n/N passed)" button after passing the last day with Day 4 still to pass`);
    else if (+b[2] !== out.total) failures.push(`the certificate button says ${b[1]}/${b[2]} passed; the course has ${out.total} Knowledge Checks`);
    await browser.close();
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`Knowledge Check next step test passed ("${m[0]}").`);
})().catch((e) => { console.error(e); process.exit(1); });
