/* ============================================================
   🔠 BIG AND BOLD: the LSH type standard ("bigger, bolder, prominent fonts in every skill-building activity, that is
   the standard"), as EA / PA sets it: its Practice Lab type (EA-PA-TRAINING js/eapa-lab-type.js), its Knowledge Check
   (js/eapa-kc-standard.js) and the Objectives page every linear course uses. Here that is:
     · the top bar's buttons, the dashboard's Day cards and stat tiles;
     · 📋 the day's Objectives ("Before you start");
     · the Quick Checks and ✍️ the Knowledge Check: a large, high-contrast question and answers, the chosen answer orange;
     · 🧠 every Skill Builder activity (#toolBody .wizard-screen): its title, briefing, lists, labels, fields and buttons,
       the step tabs; the tables and the document rows too (they were 12.8–13px);
     · 🧪 the Practice page's day columns.
   The top bar (js/lsh-topbar.js, shared by every course) keeps its own sizes so the course name stays whole.
   Design only: no text, order, answer, score or saved place changes. Text stays at WCAG AA. Phones keep a smaller step.
   Loaded last (after js/pd-elite.js); remove its <script> tag to go back.
   ============================================================ */
(function(){
"use strict";
if(typeof document === "undefined") return;
const W = "#toolBody .wizard-screen";
const notGrid = ":not(table *):not(.pd-calc *)";
const st = document.createElement("style"); st.id = "pd-bold"; st.textContent = `
/* ---------- 📚 the dashboard: the Day cards and the stat tiles ---------- */
.module-card .module-title,.module-card h3{font-size:clamp(17px, .9vw + 5px, 22px) !important;font-weight:900 !important;line-height:1.22 !important;}
.module-card .module-day,.module-card .module-kicker{font-weight:800 !important;font-size:14px !important;}
.module-card .module-theme,.module-card .module-body p{font-weight:700 !important;font-size:clamp(14px, .35vw + 9.5px, 16px) !important;color:#1E2340 !important;}
.module-card .module-start-btn,.module-card .module-finish-btn,.module-card .module-topics-btn{font-weight:800 !important;}
.module-card .module-start-btn{font-size:19px !important;}

/* ---------- 📋 the day's Objectives: the card fills the page, bigger and bolder ---------- */
.day-intro .lesson-card .di-kicker{font-size:15px !important;font-weight:800 !important;}
.day-intro .lesson-card h2{font-size:clamp(26px, 1.6vw + 10px, 38px) !important;font-weight:900 !important;line-height:1.2 !important;text-align:center;}
.day-intro .lesson-card .di-theme{font-size:18px !important;font-weight:700 !important;text-align:center;color:#2B3147 !important;}
.day-intro .di-box > b{font-size:19px !important;font-weight:900 !important;}
.day-intro .di-box li{font-size:clamp(16px, .5vw + 11px, 19px) !important;font-weight:700 !important;line-height:1.5 !important;color:#1E2340 !important;}
.day-intro .di-strip b{font-size:17px !important;font-weight:900 !important;} .day-intro .di-strip em{font-size:15px !important;font-weight:700 !important;}

/* ---------- 🧠 the Quick Checks ---------- */
.qcheck-card .qc-tag{font-size:14px !important;font-weight:800 !important;}
.qcheck-card .quiz-q{font-size:clamp(19px, .5vw + 13px, 21px) !important;font-weight:800 !important;line-height:1.38 !important;color:#141A2E !important;}
.qcheck-card .quiz-opt,.qcheck-card .quiz-opts label{font-size:16.5px !important;font-weight:700 !important;line-height:1.45 !important;color:#141A2E;}
.qcheck-card .qc-verdict,.qcheck-card .qc-hint,.qcheck-card .quiz-rationale{font-size:16px !important;font-weight:600 !important;line-height:1.5 !important;}
.qcheck-card .qc-mark{font-size:14px !important;font-weight:800 !important;}
.qcheck-card .qc-actions .btn{font-size:15.5px !important;font-weight:800 !important;}

/* ---------- ✍️ the Knowledge Check, the Standard way: large, high-contrast, the chosen answer orange ---------- */
#knowledgeCheckAnchor{font-size:30px !important;font-weight:800 !important;}
#knowledgeCheckAnchor .tag{font-size:14px !important;font-weight:800 !important;}
#quizWrap .quiz-dots{gap:8px;margin:6px 0 10px;}
#quizWrap .quiz-dot{width:14px;height:14px;background:#C9CEDD;}
#quizWrap .quiz-dot.done{background:#1E2340;} #quizWrap .quiz-dot.active{background:#DB8437;width:30px;}
#quizWrap .quiz-progress-label{font:800 15px 'Inter',system-ui,sans-serif;letter-spacing:.08em;color:#1E2340;}
#quizWrap .quiz-q{font-family:'Inter',system-ui,sans-serif !important;font-size:clamp(21px, 1vw + 11px, 26px) !important;line-height:1.35 !important;font-weight:800 !important;color:#141A2E !important;margin:0 0 20px !important;}
#quizWrap .quiz-grid{gap:14px;}
#quizWrap .quiz-grid-opt{background:#F7F8FC !important;border:2px solid #D3D8E6 !important;border-radius:12px !important;padding:16px 18px !important;min-height:64px;}
#quizWrap .quiz-grid-opt:hover{border-color:#1E2340 !important;background:#fff !important;}
#quizWrap .quiz-grid-opt.selected{border-color:#DB8437 !important;background:#FFF4E8 !important;box-shadow:0 0 0 3px rgba(219,132,55,.22);}
#quizWrap .quiz-grid-letter{width:34px;height:34px;font-size:16px;background:#1E2340;color:#fff;}
#quizWrap .quiz-grid-opt.selected .quiz-grid-letter{background:#DB8437;color:#1B1E2E;}
#quizWrap .quiz-grid-text{font-size:18px !important;line-height:1.45 !important;font-weight:700 !important;color:#141A2E !important;}
#quizWrap .quiz-nav .btn{font-size:16px !important;font-weight:800 !important;padding:11px 22px !important;}
#quizWrap .quiz-result,#quizWrap .quiz-result p,#quizWrap .quiz-result li{font-size:16.5px;font-weight:600;}
#quizWrap .quiz-result h2,#quizWrap .quiz-result h3{font-weight:900;}

/* ---------- 🧠 every Skill Builder activity ---------- */
${W} .lab-kicker{font-size:14px !important;font-weight:800 !important;letter-spacing:.12em;}
${W} h3.lab-sub,${W} .pd-part > h3{font-size:23px !important;font-weight:800 !important;line-height:1.25 !important;}
${W} h4${notGrid}{font-size:15px !important;font-weight:800 !important;letter-spacing:.04em;}
${W} p${notGrid},${W} li${notGrid},${W} .pd-intro,${W} .pd-scn,${W} .pd-scn *,${W} .pd-res,${W} .pd-res *{font-size:16.5px !important;font-weight:600 !important;line-height:1.55 !important;}
${W} p${notGrid},${W} li${notGrid},${W} .pd-intro,${W} .pd-scn{color:#1E2340;}
${W} p b,${W} li b,${W} p strong,${W} li strong,${W} .pd-scn b,${W} .pd-res b{font-weight:800 !important;}
${W} label${notGrid},${W} .pd-check{font-size:16px !important;font-weight:700 !important;line-height:1.45 !important;}
${W} .pd-docs-h{font-size:14px !important;font-weight:800 !important;}
${W} .pd-doc-row{font-size:15.5px !important;font-weight:600 !important;}
${W} .pd-doc-row b{font-weight:800 !important;}
${W} table.pd-table{font-size:15px !important;} ${W} table.pd-table th{font-weight:800 !important;} ${W} table.pd-table td{font-weight:600;}
${W} textarea,${W} input[type="text"],${W} input:not([type]),${W} input[type="number"],${W} select{font-size:16px !important;font-weight:600 !important;line-height:1.5;}
${W} .btn,${W} .lab-cta{font-size:15.5px !important;font-weight:800 !important;}
#toolBody .wizard-tab .wt-l{font-size:15px !important;font-weight:800 !important;}
#toolBody .wizard-tab .wt-n{font-size:13.5px !important;font-weight:800 !important;}
#toolBody .wizard-part-label{font-size:14px !important;font-weight:700 !important;}
.lab-hero .eyebrow{font-size:13.5px !important;font-weight:800 !important;}
.lab-hero > p,.lab-hero .lab-chips span,.lab-hero .lab-chips > *{font-weight:700 !important;}
.lab-hero > p{font-size:17px !important;}

/* ---------- 🧪 the Practice page ---------- */
.px-day h2{font-size:24px !important;font-weight:900 !important;} .px-day .sub{font-size:16px !important;font-weight:700 !important;}
.px-item{font-size:15.5px !important;font-weight:700 !important;}
.px-item b,.px-item strong{font-weight:800 !important;}

@media (max-width:760px){
  #quizWrap .quiz-q{font-size:20px !important;} #quizWrap .quiz-grid-text{font-size:16px !important;}
  .qcheck-card .quiz-q{font-size:19px !important;} ${W} p${notGrid},${W} li${notGrid},${W} .pd-intro,${W} .pd-scn{font-size:15.5px !important;}
}
`;
const put = () => document.head.appendChild(st);   // last in <head>, after the styles the other scripts add
put(); if(document.readyState !== "complete") window.addEventListener("load", put, {once: true});
})();
