// 🧭 The Orientation deck (orientSlides: the deck a trainer shares with trainees on day one, and its PDF) describes this
// course. The shared engine's copy said "Ten days to work like a strategic, trusted Executive & Personal Assistant …
// from Day 1 to Day 10", "short topics across 10 days", "Your 10-day roadmap" and "Days 1–10": js/blueprint-content.js
// rewrote that wording on the Handouts card only; and its last slide told trainees to sign in with their name and batch
// code, a form this program no longer has (they sign in on the LSH Training Portal). This reads every Orientation slide and fails on the EA/PA course's words.
// Usage: node .github/scripts/orientation-words.cjs http://localhost:8787/
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const WRONG = /Executive|Personal Assistant|Elias|Thorne|\bTen days\b|\b10 days\b|10-day roadmap|Days 1–10|Day 10\b|your batch code/i;
(async () => {
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const failures = [];
    const page = await browser.newPage();
    page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof orientSlides === 'function' && typeof DAYS !== 'undefined', null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const slides = await page.evaluate(() => orientSlides().map((s) => { const d = document.createElement('div'); d.innerHTML = `<h2>${s.h}</h2>${s.body}`; return { k: s.k, text: d.textContent.replace(/\s+/g, ' ') }; }));
    if (!slides.length) failures.push('the Orientation deck has no slides');
    slides.forEach((s) => { const m = WRONG.exec(s.text); if (m) failures.push(`Orientation "${s.k}" says "${m[0]}": ${s.text.slice(Math.max(0, m.index - 60), m.index + 80)}`); });
    const days = await page.evaluate(() => DAYS.length);
    const roadmap = slides.find((s) => s.k === 'Roadmap');
    if (roadmap && !roadmap.text.includes(`Your ${days}-day roadmap`)) failures.push(`the Roadmap slide doesn't say "Your ${days}-day roadmap"`);
    await browser.close();
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log(`Orientation wording test passed (${slides.length} slides describe this ${days}-day course, none the EA/PA course).`);
})().catch((e) => { console.error(e); process.exit(1); });
