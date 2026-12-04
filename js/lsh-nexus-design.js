/* ============================================================
   🎨 LSH Nexus design standard: the look, and only the look (every LSH course)
   ------------------------------------------------------------
   The brand tokens, type and frames of the LSH Nexus portal, laid over whatever the course's engine draws.
   Presentation only: no route, link, onclick, tab state, saved key, API call or score is touched; every rule is
   CSS on classes the pages already render, so a page this file has never heard of keeps its own look.

     • Colors   Deep Midnight Navy #1A2238 / #1E2742 (bars, heroes, active tabs), Slate Navy #253052 / #2B3654
                (sub-banners, hovers), white cards, canvas #F4F6F9; LSH burnt orange #D97724; gold #E8B84B and the
                gold gradient (active nav tab, Start / Next CTAs).
     • Type     League Spartan in the lesson content (the slides, their header and dock, the Practice Lab pages);
                Plus Jakarta Sans for the rest of the interface and its reading copy; Merriweather 700 for the flagship headers
                only (the module hero title, the Case / Client Profile name, a dossier section heading, the
                Knowledge Check title, the Batch Sheet and Scorecard headers). Tabular numbers on counters.
     • Radii    14px outer cards, 12px lesson / directory cards, 10px dossier tabs and portrait frames, 8px inner
                bars and text boxes, full pills for tags and navigation.
     • Brand    the LSH mark top-left in the bar on every page, and at 64px in the module hero.

   A course's own font file (js/cm-font.js and the like) forces its family with an id-level rule, so the rules
   that set a family here carry the same weight (X below) and come later.
   The same file in every LSH course repo; change it in all of them.
   ============================================================ */
/* This copy is adapted to the linear-course engine shared by the Property Damage and Medsum & Demand tracks: the
   dashboard (.dash-hero, .module-card), the day view (.day-head-compact, #lessonStage .lesson-stage, .slide-nav,
   #knowledgeCheckAnchor, .quiz-nav), PD's Claim File (.cfp-*, js/pd-case-profile.js), Medsum & Demand's Case File
   (.page-hero, .client-intro-banner, .profile-grid .profile-section) and the 🏅 Scorecard hero (.lsc-hero). */
(function(){
"use strict";
if(document.getElementById("lshNexusDesign")) return;
var link = document.createElement("link");
link.rel = "stylesheet"; link.id = "lshNexusFonts";
link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Merriweather:wght@700;900&family=League+Spartan:wght@400;500;600;700;800;900&display=swap";
document.head.appendChild(link);

// id-level weight, more than a course's own "everything in one family" rule, without !important wars on specificity
var X = ":not(#lshNx):not(.lshNx1):not(.lshNx2):not(.lshNx3):not(.lshNx4)";
var SANS = "'Plus Jakarta Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'";
var LESSON = "'League Spartan',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'";
var SERIF = "'Merriweather',Georgia,'Times New Roman',serif";
// the lesson content: a day's page (its header, Objectives, the deck and its dock, the Quick Checks and the Knowledge Check's questions)
var LESSON_SEL = ["main:has(> .day-head-compact)", ".lesson-stage"];
// the flagship headers that take the serif
var SERIF_SEL = [
  ".dash-hero h1", ".dash-hero h1 *",                         // module hero title
  ".cfp-name", ".cfp-name *",                                 // PD's Claim File name
  "main:has(> .profile-grid) > .page-hero h1",                 // Medsum & Demand's Case File name
  ".cfp-sec-h", ".client-intro-banner > h2", ".profile-grid .profile-section > h3", ".lshx-serif", // dossier section headings
  "#knowledgeCheckAnchor",                                     // Knowledge Check title
  ".lsc-hero h2", ".eash-banner h2", ".eash-banner h1"         // Scorecard / Admin header
];
// twice the weight: above the "everything in Plus Jakarta Sans" rule below, which carries X once
function scoped(list){ return list.map(function(s){ return "html body " + s + X + X + X; }).join(",\n"); }
function lesson(list){ return list.map(function(s){ return "html body " + s + X + X + ", html body " + s + " :not(code):not(pre):not(kbd):not(samp)" + X + X; }).join(",\n"); }

var css = `
:root{
  --lshx-navy:#1A2238; --lshx-navy2:#1E2742; --lshx-slate:#253052; --lshx-slate2:#2B3654;
  --lshx-white:#FFFFFF; --lshx-canvas:#F4F6F9;
  --lshx-orange:#D97724; --lshx-gold:#E8B84B; --lshx-gold2:#E5A93B;
  --lshx-gold-grad:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);
  --lshx-ink:#1A2238; --lshx-copy:#1E293B; --lshx-muted:#64748B; --lshx-on-dark:#CBD5E1; --lshx-amber:#B45309;
  --lshx-line:#E2E8F0; --lshx-line2:#CBD5E1;
  --lshx-shadow:0 4px 20px rgba(26,34,56,.06);
  --lshx-r-outer:14px; --lshx-r-card:12px; --lshx-r-tab:10px; --lshx-r-bar:8px; --lshx-r-pill:9999px;
  --font-ui:${SANS};
}

/* ---------- type: Plus Jakarta Sans everywhere a course had its own family; Merriweather on the flagship headers */
html body${X}, html body :not(code):not(pre):not(kbd):not(samp):not(.cert-sig):not(.wd-page):not(.wd-page *)${X}{font-family:${SANS} !important;}
/* the lesson content keeps the course's standard lesson face, League Spartan: the day's page, its header, the deck and its dock */
${lesson(LESSON_SEL)}{font-family:${LESSON} !important;}
${scoped(SERIF_SEL)}{font-family:${SERIF} !important;letter-spacing:0 !important;}
html body{background-color:var(--lshx-canvas);}
html body .slide-counter, html body .quiz-progress-label, html body .step-circle, html body .dhc-eyebrow,
html body [class*="pct"], html body [class*="score"], html body .stat-value, html body .lsc-chips, html body .kpi b{font-variant-numeric:tabular-nums;}

/* ---------- the top bar: Deep Midnight Navy, 56px, the mark top-left on every page, gold track title */
html body .topbar{background:var(--lshx-navy) !important;border-bottom:1px solid rgba(232,184,75,.22) !important;}
html body .topbar-inner{min-height:56px !important;padding-top:6px !important;padding-bottom:6px !important;}
html body.lsh-logo-in-hero .topbar .brand-mark{display:block !important;}
html body .topbar .brand{gap:14px !important;align-items:center;}
html body .topbar .brand .brand-mark, html body .topbar .brand .brand-mark.brand-logo{height:36px !important;width:auto !important;}
html body .topbar .brand-text b{color:var(--lshx-gold) !important;-webkit-text-fill-color:var(--lshx-gold) !important;background:none !important;
  font-weight:800 !important;font-size:12px !important;letter-spacing:.08em !important;text-transform:uppercase;}
html body .topbar .nav{background:rgba(255,255,255,.04);border-radius:var(--lshx-r-pill);}
html body .topbar .nav > button, html body .topbar .nav .lsh-grp > button{border-radius:var(--lshx-r-pill) !important;}
html body .topbar .nav > button.active, html body .topbar .nav .lsh-grp.active > button{background:var(--lshx-gold-grad) !important;
  color:var(--lshx-navy) !important;border-color:transparent !important;font-weight:800 !important;}

/* ---------- the module hero: navy, 14px, a warm amber glow on the right edge, the mark at 64px */
html body .dash-hero{background:radial-gradient(120% 140% at 100% 50%, rgba(217,119,36,.28) 0%, rgba(217,119,36,0) 45%), var(--lshx-navy) !important;
  border-radius:var(--lshx-r-outer) !important;}
html body .dash-hero.has-lsh-logo{padding-left:140px !important;}
html body .dash-hero.has-lsh-logo > .lsh-hero-logo{height:64px !important;left:48px !important;}
html body .dash-hero h1${X}{color:#FFFFFF !important;font-weight:700 !important;font-size:clamp(22px,2.1vw,30px) !important;line-height:1.25 !important;}
html body .dash-hero h1 .hl{background:none !important;color:var(--lshx-gold) !important;-webkit-text-fill-color:var(--lshx-gold) !important;}
html body .dash-hero p, html body .dash-hero .dash-hero-sub{color:#E2E8F0;}
html body .dash-hero .eyebrow{color:var(--lshx-gold) !important;border-color:rgba(232,184,75,.45) !important;}
@media(max-width:1000px){ html body .dash-hero.has-lsh-logo{padding-left:120px !important;} html body .dash-hero.has-lsh-logo > .lsh-hero-logo{left:32px !important;} }
@media(max-width:560px){ html body .dash-hero.has-lsh-logo{padding-left:96px !important;} html body .dash-hero.has-lsh-logo > .lsh-hero-logo{height:48px !important;left:16px !important;} }
/* the day cards: 12px directory cards */
html body .module-card${X}{border-radius:var(--lshx-r-card) !important;}

/* ---------- gold CTAs: Start, Next, Open */
html body .slide-nav .btn-primary${X}, html body .quiz-nav .btn-primary${X}, html body .module-card .module-start-btn${X}, html body .lshx-cta${X}{
  background:var(--lshx-gold-grad) !important;color:var(--lshx-navy) !important;border-color:transparent !important;font-weight:800 !important;}
html body .quiz-nav .btn-primary:disabled{opacity:.55;}

/* ---------- PD's Claim File (js/pd-case-profile.js): the hero, the 12 tabs and the open card in one solid panel, an 88px emblem */
html body .cfp{background:var(--lshx-canvas);border:1px solid var(--lshx-line);border-radius:18px;padding:6px;box-shadow:0 10px 30px rgba(26,34,56,.12);}
html body .cfp-hero{background:radial-gradient(120% 140% at 100% 50%, rgba(217,119,36,.22) 0%, rgba(217,119,36,0) 45%), var(--lshx-navy) !important;border-radius:var(--lshx-r-outer) !important;}
@media(min-height:861px){ html body .cfp:not(.cfp-tight) .cfp-emblem{width:88px;height:88px;font-size:44px;} }
html body .cfp-emblem{border-radius:var(--lshx-r-tab) !important;border:1.5px solid var(--lshx-gold) !important;background:var(--lshx-navy2) !important;}
html body .cfp-name${X}{color:#FFFFFF !important;font-weight:700 !important;}
html body .cfp-sub{color:#E2E8F0 !important;}
html body .cfp-epi{color:var(--lshx-gold) !important;font-style:italic;}
html body .cfp-tab{border-radius:var(--lshx-r-tab) !important;}
html body .cfp-tab.on{background:var(--lshx-navy) !important;color:#FFFFFF !important;border-color:var(--lshx-navy) !important;}
html body .cfp-card{background:#FFFFFF !important;border-radius:var(--lshx-r-outer) !important;border-top:3px solid var(--lshx-gold) !important;box-shadow:var(--lshx-shadow) !important;}
html body .cfp-kicker{color:var(--lshx-orange) !important;}
html body .cfp-sec-h${X}{color:var(--lshx-navy) !important;font-weight:700 !important;}

/* ---------- Medsum & Demand's Case File: a navy hero with the 88px emblem in its gold frame, solid white dossier cards */
html body main:has(> .profile-grid) > .page-hero{background:radial-gradient(120% 140% at 100% 50%, rgba(217,119,36,.28) 0%, rgba(217,119,36,0) 45%), var(--lshx-navy) !important;
  border-radius:var(--lshx-r-outer) !important;border:1px solid rgba(232,184,75,.22) !important;padding:22px 28px 22px 140px !important;min-height:132px;}
html body main:has(> .profile-grid) > .page-hero::before{content:"⚖️";position:absolute;left:28px;top:50%;transform:translateY(-50%);width:88px;height:88px;
  border-radius:var(--lshx-r-tab);border:1.5px solid var(--lshx-gold);background:radial-gradient(circle at 70% 30%, rgba(217,119,36,.35), rgba(217,119,36,0) 60%), var(--lshx-navy2);
  display:flex;align-items:center;justify-content:center;font-size:42px;line-height:1;z-index:1;}
html body main:has(> .profile-grid) > .page-hero h1${X}{color:#FFFFFF !important;font-weight:700 !important;font-size:clamp(22px,2vw,28px) !important;}
html body main:has(> .profile-grid) > .page-hero p:not(.eyebrow){color:#E2E8F0 !important;font-weight:600;}
html body main:has(> .profile-grid) > .page-hero .eyebrow{color:var(--lshx-gold) !important;border-color:rgba(232,184,75,.45) !important;background:transparent !important;}
@media(max-width:700px){ html body main:has(> .profile-grid) > .page-hero{padding-left:92px !important;} html body main:has(> .profile-grid) > .page-hero::before{width:56px;height:56px;font-size:28px;left:20px;} }
html body .client-intro-banner${X}${X}, html body .profile-grid .profile-section${X}${X}{background:#FFFFFF !important;border:1px solid var(--lshx-line) !important;
  border-top:3px solid var(--lshx-gold) !important;border-radius:var(--lshx-r-outer) !important;box-shadow:var(--lshx-shadow) !important;backdrop-filter:none !important;}
html body .client-intro-banner .cib-tag{color:var(--lshx-orange) !important;font-size:12px !important;font-weight:700 !important;}
html body .client-intro-banner > h2${X}, html body .profile-grid .profile-section > h3${X}{color:var(--lshx-navy) !important;font-weight:700 !important;}
html body .client-intro-banner > h2${X}{font-size:20px !important;}
html body .client-intro-banner p, html body .profile-section li{color:var(--lshx-copy) !important;line-height:1.65;}
html body .client-intro-banner b{color:var(--lshx-amber) !important;}
html body .lsh-subtabs button.on{background:var(--lshx-navy) !important;color:#FFFFFF !important;}
html body .lshx-hl{color:var(--lshx-amber);font-weight:700;}

/* ---------- the day's header and the lesson deck: a white bar with the day in a navy pill, the light dock, gold Next */
html body .day-head-compact{background:#FFFFFF !important;border:1px solid var(--lshx-line) !important;border-radius:var(--lshx-r-card) !important;
  padding:8px 14px !important;display:flex;align-items:center;gap:12px;}
html body .day-head-compact .dhc-eyebrow{background:var(--lshx-navy) !important;color:var(--lshx-gold) !important;border-radius:var(--lshx-r-pill) !important;
  padding:4px 12px !important;font-size:12px !important;font-weight:800 !important;letter-spacing:.08em !important;text-transform:uppercase;white-space:nowrap;}
html body .day-head-compact .dhc-title{color:var(--lshx-navy) !important;font-weight:700 !important;}
html body .lesson-stage .slide-nav .btn-ghost{border-radius:var(--lshx-r-pill) !important;}
html body .lesson-stage .slide-nav .btn-primary{border-radius:var(--lshx-r-pill) !important;}
html body .lesson-stage .slide-counter{border-radius:var(--lshx-r-pill) !important;}

/* ---------- Knowledge Check: a navy bar, the serif title with its writing hand, the count in a gold pill */
html body #knowledgeCheckAnchor${X}{background:var(--lshx-navy) !important;color:#FFFFFF !important;border-radius:var(--lshx-r-outer) !important;
  border-bottom:3px solid var(--lshx-gold) !important;font-size:24px !important;font-weight:700 !important;padding:12px 20px !important;}
html body #knowledgeCheckAnchor::before{content:"✍️ ";}
html body #knowledgeCheckAnchor .tag{background:var(--lshx-gold-grad) !important;color:var(--lshx-navy) !important;border-radius:var(--lshx-r-pill) !important;
  font-size:12px !important;font-weight:800 !important;letter-spacing:.06em;}
html body .quiz-card{border-radius:var(--lshx-r-outer) !important;}
/* the question and its answers read at the lesson size (a course's own bigger, bolder rule still wins) */
html body #quizWrap .quiz-card .quiz-q{font-size:19px;font-weight:800;line-height:1.38;color:var(--lshx-navy);}
html body #quizWrap .quiz-card .quiz-grid-text{font-size:16px;font-weight:700;color:var(--lshx-copy);}
html body textarea{border-radius:var(--lshx-r-bar);}

/* ---------- Scorecard / Admin header: navy banner, serif title, gold kicker */
html body .lsc-hero, html body .eash-banner{background:radial-gradient(120% 140% at 100% 50%, rgba(217,119,36,.22) 0%, rgba(217,119,36,0) 45%), var(--lshx-navy) !important;
  border-radius:var(--lshx-r-outer) !important;}
html body .lsc-hero h2${X}, html body .eash-banner h2${X}{color:#FFFFFF !important;font-size:24px !important;font-weight:700 !important;}
html body .lsc-hero .lsc-k, html body .eash-banner .eash-k{color:var(--lshx-gold) !important;letter-spacing:.08em;text-transform:uppercase;font-weight:700;}

/* ---------- status pills, ready for any page that tags a module or a lesson */
.lshx-pill{display:inline-flex;align-items:center;gap:6px;border-radius:var(--lshx-r-pill);padding:3px 10px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;}
.lshx-pill.available{background:#DCFCE7;color:#15803D;}
.lshx-pill.soon{background:#F1F5F9;color:#64748B;}
.lshx-pill.free{background:#FEF3C7;color:#B45309;}
.lshx-pill.online{background:#064E3B;color:#FFFFFF;text-transform:none;letter-spacing:0;}
.lshx-pill.online::before{content:"";width:7px;height:7px;border-radius:50%;background:#34D399;box-shadow:0 0 6px #34D399;}
.lshx-callout-coach{background:#FFFBEB;border:1px solid #FDE68A;border-radius:var(--lshx-r-bar);}
.lshx-callout-ref{background:#EFF6FF;border:1px solid #BFDBFE;border-radius:var(--lshx-r-bar);}
`;
var st = document.createElement("style"); st.id = "lshNexusDesign"; st.textContent = css;
// last in <head>, after the course styles other scripts add as the page starts (moved again once it has loaded)
document.head.appendChild(st);
var last = function(){ document.head.appendChild(st); };
document.addEventListener("DOMContentLoaded", last);
window.addEventListener("load", last);
})();
