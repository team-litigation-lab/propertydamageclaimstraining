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
