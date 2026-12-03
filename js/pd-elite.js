/* ============================================================
   ✨ THE ELITE LOOK, the standard LSH design (the Training Portal's LSH Academy Index, LSH Elev8 and LSH Atlas; the
   EA / PA deck's js/eapa-deck-elite.js and the linear courses' cs-elite.css), on everything around the deck.
   js/pd-deck-style.js already dresses the slideshow (the blue-gold frame, mono tags, pill badges, navy buttons); this
   carries the same language onto the rest of a day's work (a Quick Check already sits on the deck's sheet): ✍️ the Knowledge Check, 🧠 the Skill
   Builders, 🧪 the Practice page and the dashboard's buttons.
     · solid white panels with a thin border and soft elevation in place of frosted glass over the photo, so text reads;
     · the blue-gold keel along the top of each panel;
     · one primary button: dark navy with the gold keel underneath (the Portal's Launch button);
     · the Knowledge Check's heading as a navy banner with the orange rule.
   Design only: no text, order, answer, score or saved place changes. Text stays at WCAG AA; motion stops under
   prefers-reduced-motion. The Admin banners (js/pd-admin-shell.js) and the Scorecard (js/lsh-scorecard.js) keep their own
   buttons. Loaded after js/pd-deck-style.js; remove its <script> tag to go back.
   ============================================================ */
(function(){
"use strict";
if(typeof document === "undefined") return;
const KEEL = "linear-gradient(90deg,#1E2340 0%,#2c3360 35%,#a8692f 80%,#DB8437 100%)";
const MONO = "'IBM Plex Mono',ui-monospace,monospace";
const PANEL = `background:#fff !important;-webkit-backdrop-filter:none !important;backdrop-filter:none !important;border:1px solid #DCE0EA !important;border-radius:16px !important;
  box-shadow:0 1px 2px rgba(30,35,64,.06),0 18px 36px -24px rgba(30,35,64,.6) !important;position:relative;`;
const KEELBAR = `content:"";position:absolute;left:0;right:0;top:0;height:4px;border-radius:16px 16px 0 0;background:${KEEL};pointer-events:none;`;
const st = document.createElement("style"); st.id = "pd-elite"; st.textContent = `
/* ---------- the panels: solid white, the blue-gold keel on top ---------- */
#quizWrap .quiz-card,.lab-shell.tool-shell,.px-day,.day-intro .lesson-card,#quizWrap .quiz-result{${PANEL}}
#quizWrap .quiz-card::before,.lab-shell.tool-shell::before,.px-day::before,.day-intro .lesson-card::before{${KEELBAR}}
.lab-shell.tool-shell{overflow:visible;}
#quizWrap .quiz-card{padding:26px 28px !important;}

/* ---------- tags: mono, uppercase, a navy pill with the orange rule ---------- */
#knowledgeCheckAnchor{font-family:'Inter',system-ui,sans-serif !important;color:#fff !important;background:linear-gradient(135deg,#1E2340,#2B3157);
  border-radius:14px;padding:14px 20px;border-bottom:4px solid #DB8437;display:flex;align-items:center;gap:12px;flex-wrap:wrap;}
#knowledgeCheckAnchor .tag{font-family:${MONO};background:#DB8437 !important;color:#1B1E2E !important;border-radius:999px;padding:4px 12px;}

/* ---------- the Skill Builder: its step tabs as pills, each activity on white ---------- */
#toolBody .wizard-tabs{background:#F3F4F9 !important;border:1px solid #DCE0EA;border-radius:999px !important;}
#toolBody .wizard-tab.active{background:linear-gradient(180deg,#2a3058 0%,#1E2340 100%) !important;color:#fff !important;box-shadow:inset 0 -3px 0 #DB8437;}
#toolBody .pd-scn{background:#FFF8F0 !important;border-left:5px solid #DB8437 !important;border-radius:10px;color:#1E2340 !important;}
#toolBody table.pd-table thead th{background:#262B45 !important;color:#fff !important;border-bottom:2px solid #DB8437 !important;}

/* ---------- one primary button: the Portal's dark-navy Launch button with its gold keel ---------- */
#app .btn-primary:not(.eash-banner *):not(.lsc-page *),#app .btn-navy:not(.eash-banner *):not(.lsc-page *),#toolBody .lab-cta{border:0 !important;border-radius:12px !important;color:#fff !important;
  background:linear-gradient(180deg,#2a3058 0%,#1E2340 100%) !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 -3px 0 #DB8437,0 10px 18px -10px rgba(30,35,64,.85) !important;
  transition:transform .12s cubic-bezier(.2,.7,.2,1),background .18s cubic-bezier(.2,.7,.2,1);}
#app .btn-primary:not(.eash-banner *):not(.lsc-page *):not([disabled]):hover,#app .btn-navy:not(.eash-banner *):not(.lsc-page *):not([disabled]):hover,#toolBody .lab-cta:not([disabled]):hover{background:linear-gradient(180deg,#343b6b 0%,#262c52 100%) !important;}
#app .btn-primary:not(.eash-banner *):not(.lsc-page *):active,#app .btn-navy:not(.eash-banner *):not(.lsc-page *):active,#toolBody .lab-cta:active{transform:translateY(1px);}
#app .btn-primary:not(.eash-banner *):not(.lsc-page *)[disabled],#app .btn-navy:not(.eash-banner *):not(.lsc-page *)[disabled]{opacity:.5;}
#app .btn:focus-visible,#toolBody .wizard-tab:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(219,132,55,.55) !important;}
#app .btn-ghost:not(.eash-banner *):not(.lsc-page *){background:#fff !important;border:1.5px solid #C9CFE0 !important;color:#1E2340 !important;font-weight:800;border-radius:12px !important;}
#app .btn-ghost:not(.eash-banner *):not(.lsc-page *):hover{border-color:#1E2340 !important;}

/* ---------- the routing checkpoint (js/pd-routing.js) ---------- */
.pdr-gate{${PANEL}padding:24px 26px !important;}
.pdr-gate::before{${KEELBAR}}

@media (prefers-reduced-motion:reduce){ #app .btn-primary:not(.eash-banner *):not(.lsc-page *),#app .btn-navy:not(.eash-banner *):not(.lsc-page *),#toolBody .lab-cta{transition:none;} }
`;
const put = () => document.head.appendChild(st);
put(); if(document.readyState !== "complete") window.addEventListener("load", put, {once: true});
})();
