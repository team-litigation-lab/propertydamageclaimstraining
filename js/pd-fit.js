/* ============================================================
   🖥 ONE SCREEN, NO SCROLLING: every step of the course ends inside the window (the LSH rule, as the CM, EA / PA and
   Foundational courses check it with fit.cjs): on a laptop (1366 × 768) and a large screen (1920 × 1080), the
   dashboard, each day's Objectives, every deck page and Quick Check with its Previous / Next bar, the Knowledge Check
   (each question with its Back / Next, the checkpoint before it), every Practice Lab activity with its activity bar
   (js/pd-workstation.js) and the 🧪 Practice Lab page (js/pd-practice-lab.js) fit with nothing below the fold.
   js/lsh-one-screen.js keeps the window itself from scrolling; this takes the room back where a page ran over:
     · the back links (← Back to …, ← Back to roadmap) share one row instead of two;
     · the Knowledge Check's banner, card, question and answers are tighter on a short screen (the type stays big:
       js/pd-bold.js), and its ← Back to lessons / 📑 Review lessons sit on the question's own bar;
     · the checkpoint before the Knowledge Check (js/pd-routing.js) lists the activities in slimmer rows;
     · a Quick Check's card loses a little padding.
   Design only. Checked by .github/scripts/fit.cjs. Loaded last.
   ============================================================ */
(function(){
"use strict";
if(typeof document === "undefined") return;
const st = document.createElement("style"); st.id = "pd-fit"; st.textContent = `
/* the fixed pills sit in the footer line on a computer, never over the page: 💬 Feedback (a trainee's, every page but the
   dashboard and a day) at its left, "Return to LSH CaseWorX / Email Workspace" (once the tool's frame is closed) at its
   right; the footer's text keeps clear of them (one line, "…" if it must) */
body.one-screen .tfb-fab, body.one-screen #pd-toolpill:not([hidden]){position:fixed !important;top:auto !important;bottom:4px !important;height:28px !important;min-height:0 !important;
  display:inline-flex !important;align-items:center !important;gap:4px;padding:0 14px !important;font-size:12.5px !important;line-height:1 !important;border-radius:999px !important;
  box-shadow:0 0 0 1px rgba(255,255,255,.22) !important;white-space:nowrap;z-index:8999;}
body.one-screen .tfb-fab{left:10px !important;right:auto !important;width:auto !important;}
body.one-screen .tfb-fab .fab-label{display:inline !important;}
body.one-screen #pd-toolpill:not([hidden]){right:10px !important;left:auto !important;}
body.one-screen #app > .footer-note{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
body.one-screen:has(#app > .tfb-fab) #app > .footer-note{padding-left:136px !important;}
body.one-screen:has(#pd-toolpill:not([hidden])) #app > .footer-note{padding-right:var(--pdfit-pill,260px) !important;}
/* no flicker: the page area used to replay a fade from transparent on every redraw (each Next / Previous, each answer),
   so the deck frame and the Knowledge Check flashed the photo behind them. A redraw now just shows the new page. */
#app > main{animation:none !important;}
.lesson-stage #lessonSlideWrap.pg-anim > *{animation:none !important;}

/* the course name in the top bar is never cut off ("PROPERTY DAMAGE CLAIMS T…"): it wraps to two lines when the bar is tight */
@media(min-width:761px){ .topbar .brand{flex:0 1 330px;min-width:250px;} }   /* (js/pd-skillbuilders.js gives it container-type: inline-size, so its width is set here, not by the name) */
@media(min-width:761px){
.topbar .brand-text{overflow:visible !important;}
.topbar .brand-text b{white-space:normal !important;overflow:visible !important;text-overflow:clip !important;display:-webkit-box !important;
  -webkit-line-clamp:2;-webkit-box-orient:vertical;max-width:260px;font-size:13px !important;line-height:1.2 !important;letter-spacing:.08em !important;}
}
@media(min-width:1301px){ .topbar .brand-text{display:flex !important;} }
@media(min-width:761px) and (max-width:1300px){ .topbar .brand{flex:0 0 auto;min-width:0;} }
@media(min-width:1301px) and (max-width:1500px){ .topbar .brand-text b{max-width:170px;font-size:12px !important;letter-spacing:.06em !important;} }
@media(min-width:1501px){ .topbar .brand-text, .topbar .brand-text b{max-width:none !important;width:auto !important;} .topbar .brand-text b{display:block !important;white-space:nowrap !important;font-size:13.5px !important;} .topbar .brand{flex:0 0 400px !important;} .topbar .topbar-right{flex:1 1 auto;min-width:0;justify-content:flex-end;} }

/* ✍️ the Knowledge Check reads solid, not washed out: a white card, and Back / Next look like buttons until pressed */
#quizWrap .quiz-card{background:#FFFFFF !important;backdrop-filter:none !important;opacity:1 !important;border:1px solid #E2E8F0;border-top:3px solid #E8B84B;border-radius:14px;box-shadow:0 4px 20px rgba(26,34,56,.08);}
#quizWrap .quiz-q{color:#1A2238 !important;}
#quizWrap .quiz-grid-opt{background:#fff !important;opacity:1 !important;border:1.5px solid #CBD5E1 !important;}
#quizWrap .quiz-nav .btn:disabled{opacity:.55;}
main:has(#quizWrap) > .card, main:has(#quizWrap) .day-head-compact{background:#fff !important;opacity:1 !important;}
/* the back links: one row */
body.one-screen #app > main > :has(> .nav-back-row){display:inline-flex !important;vertical-align:middle;margin:0 10px 6px 0 !important;}
body.one-screen #app > main > :has(> .nav-back-row) .nav-back-row{margin:0 !important;}
body.one-screen #app > main > .back-link{display:inline-flex;vertical-align:middle;}

/* ✍️ the Knowledge Check */
body.one-screen main:has(#quizWrap) .day-head-compact{margin-bottom:8px !important;}
body.one-screen #knowledgeCheckAnchor{padding:8px 18px !important;margin:0 0 8px !important;font-size:24px !important;}
body.one-screen #quizWrap .quiz-dots{margin:2px 0 4px !important;}
body.one-screen #quizWrap .quiz-progress-label{margin:0 0 8px !important;}
body.one-screen #quizWrap .quiz-card{padding:18px 22px !important;margin-bottom:10px !important;}
body.one-screen #quizWrap .quiz-nav{margin-top:6px !important;}
body.one-screen main:has(#quizWrap) > .btn{margin-top:6px !important;}
body.one-screen main:has(#quizWrap) > .card{padding:10px 16px !important;margin-bottom:8px !important;}
@media (max-height:860px){
  body.one-screen #quizWrap .quiz-q{font-size:20px !important;margin:0 0 12px !important;}
  body.one-screen #quizWrap .quiz-grid{gap:10px !important;}
  body.one-screen #quizWrap .quiz-grid-opt{padding:10px 14px !important;min-height:50px !important;}
  body.one-screen #quizWrap .quiz-grid-text{font-size:17px !important;}
  body.one-screen #quizWrap .quiz-grid-letter{width:30px;height:30px;}
}

/* 🛠 the checkpoint before it */
body.one-screen .pdr-gate{padding:16px 20px !important;}
body.one-screen .pdr-h{font-size:22px;margin:4px 0 6px;} body.one-screen .pdr-p{margin:0 0 10px;font-size:16px;}
body.one-screen .pdr-list{gap:6px;} body.one-screen .pdr-list li{padding:7px 12px;font-size:16px;}
body.one-screen .pdr-n{width:30px;height:30px;font-size:15px;}

/* 🧠 a Quick Check on the deck */
@media (max-height:860px){ body.one-screen .qcheck-card{padding-top:10px !important;padding-bottom:10px !important;} }
`;
const put = () => document.head.appendChild(st);
put(); if(document.readyState !== "complete") window.addEventListener("load", put, {once: true});
})();
