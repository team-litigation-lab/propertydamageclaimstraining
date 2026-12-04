/* ============================================================
   🎨 LSH NEXUS: the master design standard (brand tokens, type, the shell, radii), presentation only.
   Nothing here changes a route, a link, a key, a handler or a score: it restyles what is already drawn.
     · colours: Deep Midnight Navy #1A2238 / #1E2742, Slate Navy #253052 / #2B3654, white cards, canvas #F4F6F9,
       the LSH emblem burnt orange #D97724, the gold gradient (135deg, #E8B84B → #D49A2A) on CTAs and the active tab,
       solid gold #E8B84B for eyebrows, underlines and active borders;
     · callouts: coaching / grading #FFFBEB on #FDE68A, system reference #EFF6FF on #BFDBFE; status pills
       (available #DCFCE7 / #15803D, coming soon #F1F5F9 / #64748B, free upskill #FEF3C7 / #B45309);
     · type: League Spartan for the lesson content (Objectives, deck pages, Quick Checks, the Knowledge Check);
       Plus Jakarta Sans for every control, title and reading line elsewhere (tabular numbers everywhere); Merriweather
       only for the flagship headers (the dashboard hero, ✍️ the Knowledge Check, the Claim File / Case Profile hero
       and section heading, the Batch Sheet); eyebrows 11–12px, 700, UPPERCASE, .08em, gold;
     · the shell: a #1A2238 top bar with the track name in gold, a translucent pill dock, the active tab in gold;
     · radii: 14px outer cards, 12px inner cards, 8px bars and text boxes, full pills for tags and nav.
   Loaded after js/pd-bold.js and before js/pd-fit.js. Remove its <script> tag to go back.
   ============================================================ */
(function(){
"use strict";
if(typeof document === "undefined") return;
if(!document.querySelector('link[data-nexus-fonts]')){
  const l = document.createElement("link"); l.rel = "stylesheet"; l.setAttribute("data-nexus-fonts", "");
  l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=League+Spartan:wght@400;500;600;700;800&family=Merriweather:wght@700;900&display=swap";
  document.head.appendChild(l);
}
const UI = `'Plus Jakarta Sans','Inter',system-ui,-apple-system,'Segoe UI',sans-serif,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'`;
const LESSON = `'League Spartan','Plus Jakarta Sans','Inter',system-ui,sans-serif,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'`;
const SERIF = `'Merriweather',Georgia,'Times New Roman',serif`;
const st = document.createElement("style"); st.id = "pd-nexus"; st.textContent = `
:root{
  --nx-navy:#1A2238; --nx-navy-2:#1E2742; --nx-slate:#253052; --nx-slate-2:#2B3654;
  --nx-orange:#D97724; --nx-gold:#E8B84B; --nx-gold-2:#E5A93B; --nx-g-gold:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);
  --nx-canvas:#F4F6F9; --nx-line:#E2E8F0; --nx-ink:#1E293B; --nx-body:#334155; --nx-muted:#64748B;
  --navy:#1A2238; --navy-deep:#141B2D; --navy-soft:#2B3654;
  --orange:#D97724; --orange-deep:#B45309;
  --gold:#E8B84B; --g-gold:var(--nx-g-gold); --g-gold-hover:linear-gradient(135deg,#EEC463 0%,#DCA437 100%);
  --bg:#F4F6F9; --line:#E2E8F0; --ink:#1E293B;
  --font-ui:${UI};
}
/* type: Plus Jakarta Sans everywhere but code; numbers line up */
body{font-family:${UI};font-variant-numeric:tabular-nums;}
body :not(code):not(pre):not(kbd):not(samp){font-family:${UI} !important;}
body #app :is(h1,h2,h3,h4,h5,.display){font-family:${UI} !important;}   /* (over the older serif headings, #toolBody h3 included) */
body .tabular, body .tag, body [class*="pct"], body [class*="score"]{font-variant-numeric:tabular-nums;}

/* lesson content: League Spartan (a day's Objectives, every deck page and Quick Check, Meet the Claim, the Knowledge
   Check's questions and answers, the day's headings); buttons, fields and the Previous / Next bars stay in the UI font */
body.nx-lesson #app > main :not(code):not(pre):not(kbd):not(samp):not(button):not(.btn):not(select):not(option):not(input):not(textarea){font-family:${LESSON} !important;}
body.nx-lesson #app > main :is(.day-head-compact,.slide-nav,.quiz-nav,.back-link,.nav-back-row) *,
body.nx-lesson #app > main :is(.day-head-compact,.slide-nav,.quiz-nav,.back-link,.nav-back-row){font-family:${UI} !important;}
body.nx-lesson #app > main :is(h1,h2,h3,h4){letter-spacing:-.005em;}

/* flagship headers: Merriweather */
body #app .dash-hero h1, body #app #knowledgeCheckAnchor, body #app .client-header-text h2,
body #app .nx-serif, body #app .nx-serif *, body #app .cfp-name, body #app .cfp-sec-h, body #app .lsc-banner h1, body #app .lsc-banner h2{font-family:${SERIF} !important;font-weight:700 !important;letter-spacing:-.005em;}

/* eyebrows */
body .eyebrow, body .pdr-kick, body .pxl-kick, body .lab-kick{font-size:12px !important;font-weight:700 !important;text-transform:uppercase;letter-spacing:.08em !important;color:var(--nx-gold-2);}

/* the shell: the top bar */
.topbar{background:var(--nx-navy) !important;border-bottom:1px solid rgba(255,255,255,.08);}
.topbar .brand-text b{color:var(--nx-gold) !important;-webkit-text-fill-color:var(--nx-gold) !important;background:none !important;filter:none !important;font-weight:700 !important;letter-spacing:.08em !important;}
.topbar .nav{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:4px;}
.topbar .nav button, .topbar .nav a{border-radius:9999px !important;font-weight:700 !important;}
.topbar .nav button.active{background:var(--nx-g-gold) !important;color:var(--nx-navy) !important;box-shadow:0 4px 14px -6px rgba(212,154,42,.7);}

/* CTAs: gold gradient, navy words; navy buttons stay navy */
.btn-primary, .btn-gold{background:var(--nx-g-gold) !important;color:var(--nx-navy) !important;border-color:#D49A2A !important;}
.btn-navy{background:var(--nx-navy) !important;color:#fff !important;}

/* the dashboard hero: a navy banner with a warm amber glow on the right */
.dash-hero{background:radial-gradient(120% 140% at 100% 50%, rgba(232,184,75,.20) 0%, rgba(232,184,75,0) 45%), var(--nx-navy) !important;
  border-radius:14px !important;padding:20px 28px !important;color:#fff;border:1px solid rgba(255,255,255,.08);}
.dash-hero h1{color:#fff !important;font-size:28px !important;line-height:1.25 !important;}
.dash-hero h1 span.hl{background:none !important;color:var(--nx-gold) !important;padding:0 !important;}
.dash-hero p{color:#E2E8F0 !important;font-size:14px !important;font-weight:600 !important;}

/* ✍️ the Knowledge Check header */
#knowledgeCheckAnchor{background:var(--nx-navy) !important;color:#fff !important;border-radius:14px !important;font-size:24px !important;border-bottom:3px solid var(--nx-gold) !important;}
#knowledgeCheckAnchor::before{content:"✍️ ";}
#knowledgeCheckAnchor .tag{font-family:${UI} !important;background:var(--nx-g-gold) !important;color:var(--nx-navy) !important;border-radius:9999px !important;font-size:12px !important;letter-spacing:.06em;}

/* cards and radii */
#app .card{border-radius:14px;}
#app .card .card, .pxl-card, .tool-card, .vpc, .lesson-card{border-radius:12px;}
textarea, .pd-ta, input[type=text], input[type=number], select{border-radius:8px;}
.tag, .chip, .pill, .tk-chip, .pdr-n, .status-pill{border-radius:9999px;}

/* callouts */
.mindset-note, .pd-coach, .coach-note, .trainer-cue{background:#FFFBEB !important;border:1px solid #FDE68A !important;color:var(--nx-ink) !important;border-radius:12px;}
.pd-scn, .sys-note, .info-banner{background:#EFF6FF !important;border-color:#BFDBFE !important;color:var(--nx-ink) !important;}
.pdag-wait{background:#FFFBEB !important;border-color:#FDE68A !important;}

/* reading copy */
.pd-intro, .lesson-body p, .profile-section p{color:var(--nx-ink);line-height:1.65;}

/* status pills */
.nx-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:9999px;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;}
.nx-pill.available{background:#DCFCE7;color:#15803D;} .nx-pill.soon{background:#F1F5F9;color:#64748B;} .nx-pill.free{background:#FEF3C7;color:#B45309;}
`;
const put = () => document.head.appendChild(st);
// a lesson page (the day view: Objectives, the deck, the Knowledge Check) gets body.nx-lesson
const mark = () => { try{ document.body.classList.toggle("nx-lesson", typeof state !== "undefined" && state.view === "day"); }catch(e){} };
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ mark(); const v = __after.apply(this, arguments); mark(); return v; };
}
put(); if(document.readyState !== "complete") window.addEventListener("load", put, {once: true});
})();
