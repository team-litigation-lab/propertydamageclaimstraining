// ✍️ The Knowledge Check's fail line matches the score. It was one of three lines picked at random, so 0 correct could read
// "So close!". Now it's chosen by how far below the pass mark the score is: "So close!" only within 2 questions of a pass.
// Checked, as a trainee, on Day 1: each failing score, taken several times, always gets the same line; "So close!" shows
// only within 2 questions of the pass mark, and 0 correct never reads "So close" or "Close".
// Usage: node .github/scripts/kc-fail-message.cjs [baseUrl]   (with .github/scripts/server.mjs running; needs Playwright)
const { chromium } = require('playwright');
const signIn = require('./sign-in.cjs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const failures = []; const fail = (m) => failures.push(m);
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => fail(`page error: ${e.message}`));
    await page.route(/canva\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(800);
    await signIn(page, 'Kim', 'Fail' + String(Date.now()).slice(-6).replace(/\d/g, (d) => 'abcdefghij'[d]), 'B120326');
    const out = await page.evaluate(async () => {
        const d = DAYS[0], total = d.quiz.length, res = {};
        // Day 1's lab done, so the check isn't held
        const parts = {}; pdPracticeLab.LABS.pdSetup1.forEach(([, ks]) => ks.forEach((k) => { parts['pdSetup1:' + k] = 80; }));
        state.practiceProgress.pdSetup1 = { runs: 1, bestScore: 80, history: [{ score: 80 }], parts };
        let need = 0; while (Math.round(need / total * 100) < 70) need++;
        for (let c = 0; c < need; c++) {
            res[c] = [];
            for (let t = 0; t < 6; t++) {
                goto('day', 1); state.dayViewMode = 'knowledgeCheck'; state.quizSubmitted = false; state.quizAnswers = {}; render();
                d.quiz.forEach((q, i) => { state.quizAnswers[i] = i < c ? q.a : (q.a + 1) % 4; });
                await submitQuiz(1);
                const sub = document.querySelector('#quizWrap .quiz-result .sub');
                res[c].push(sub ? sub.textContent.trim() : '(no line)');
            }
        }
        return { total, need, res };
    });
    const { total, need, res } = out;
    Object.entries(res).forEach(([c, lines]) => {
        c = +c;
        const uniq = [...new Set(lines)];
        if (uniq.length > 1) fail(`${c}/${total} correct got ${uniq.length} different lines on retakes: ${uniq.map((u) => `"${u.slice(0, 40)}…"`).join(', ')}`);
        const close = uniq.some((u) => /So close/i.test(u));
        if (close && need - c > 2) fail(`${c}/${total} correct (${need - c} short of a pass) reads "So close!"`);
        if (!close && need - c <= 2) fail(`${c}/${total} correct (${need - c} short of a pass) doesn't read "So close!": "${uniq[0]}"`);
        if (c === 0 && uniq.some((u) => /\bclose\b/i.test(u))) fail(`0/${total} correct reads "${uniq[0]}"`);
    });
    await browser.close();
    if (failures.length) { console.error('Knowledge Check fail line check FAILED:\n - ' + failures.join('\n - ')); process.exit(1); }
    console.log(`✍️ Knowledge Check fail line: chosen by the score, the same every time ("So close!" only within 2 of the ${need}/${total} pass; 0 correct never "close").`);
})().catch((e) => { console.error(e); process.exit(1); });
