/* ============================================================
   🏛 LSH Academy UI architecture (the owner's "exact UI & lesson architecture"): the Case Management course's file
   (Case-Management-Training js/lsh-academy-ui.js), applied to the Property Damage track as it is, so the two read alike
   ------------------------------------------------------------
   Presentation and layout only. No route, hash, link target, onclick, tab state, saved key, API call, grade or
   score formula is touched: every rule is CSS on what the pages already draw, and the few DOM moves below
   re-arrange elements the course already renders (their own onclick goes with them). Loaded right after
   js/lsh-nexus-design.js, so its tokens win over the Nexus palette.

     • Tokens   navy #0F172A / #1E293B (top bar, hero, utility cards, action bars, the KPI strip, the lab's left
                column), amber #F59E0B / #D97706 (the active pill, Start → / Next → CTAs, the 3px card top edge,
                progress bars, badges; CTA text stays navy), white cards with a 1px #CBD5E1 border and 12px
                radius, status emerald #10B981 / amber / coral #EF4444.
     • Type     Plus Jakarta Sans in the interface, League Spartan in the lesson content (slides, deck header
                and dock, Practice Lab pages), JetBrains Mono on case figures (dates, dollar amounts, claim and
                case numbers) in the Practice Lab, the case facts and the KPI tiles.
     • Top bar  Variant B: Dashboard · Case Profile · Practice · Tools ▾ · Guides ▾ · (a trainee's Tasks,
                Scorecard, Progress Log, Focus) · (a trainer's Open Lessons · Switch View · Admin) · LSH Academy
                Index, by CSS order (the buttons stay where they are drawn, with their own onclick).
     • Dashboard  hero; a 50/50 strip (🧰 Know Your Tools as a navy utility card | five KPI
                tiles from the stats band, its other tiles in a compact row under them); the day cards, then
                📚 LSH Atlas as a last card; the Drive card, competency profile, Progress Log and scores below.
     • Day overview  35/65: the day's parts as numbered navy rows with CLASSROOM / READ & DO / ASSESSMENT
                badges | Today's focus, the objective and the day's goals in two columns.
     • Slides   the deck's banner and dock in the new tokens; a text-only slide's own numbered points become a
                connected step flow (chevrons between the steps, the active step pulsing) drawn in the gaps
                the slide already has, so no slide grows or shrinks (fit.cjs).
   ============================================================ */
(function(){
"use strict";
if(window.__lshAcademyUI) return;
window.__lshAcademyUI = true;

var mono = document.createElement("link");
mono.rel = "stylesheet"; mono.id = "lshAcademyMono";
mono.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700;800&display=swap";
document.head.appendChild(mono);

// id-level weight (as in js/lsh-nexus-design.js), so these rules beat the course's own and the Nexus file's
var X = ":not(#lshAc):not(.lshAc1):not(.lshAc2):not(.lshAc3):not(.lshAc4)";
var XX = X + X, XXX = X + X + X;
var MONO = "'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
var SANS = "'Plus Jakarta Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";

var css = `
:root{
  --lsha-navy:#0F172A; --lsha-navy2:#1E293B; --lsha-navy3:#334155;
  --lsha-amber:#F59E0B; --lsha-amber2:#D97706; --lsha-amber-ink:#B45309;
  --lsha-grad:linear-gradient(135deg,#F59E0B 0%,#D97706 100%);
  --lsha-card:#FFFFFF; --lsha-line:#CBD5E1; --lsha-r:12px;
  --lsha-shadow:0 1px 2px rgba(15,23,42,.06),0 6px 18px -10px rgba(15,23,42,.22);
  --lsha-ok:#10B981; --lsha-warn:#F59E0B; --lsha-bad:#EF4444;
  /* the Nexus palette and the course's own, moved onto the owner's tokens */
  --lshx-navy:#0F172A; --lshx-navy2:#1E293B; --lshx-slate:#1E293B; --lshx-slate2:#334155;
  --lshx-gold:#F59E0B; --lshx-gold2:#D97706; --lshx-gold-grad:linear-gradient(135deg,#F59E0B 0%,#D97706 100%);
  --lshx-orange:#D97706; --lshx-ink:#0F172A; --lshx-line:#CBD5E1; --lshx-line2:#CBD5E1; --lshx-r-outer:12px;
  --navy:#1E293B; --navy-deep:#0F172A; --navy-soft:#334155;
  --orange:#D97706; --orange-deep:#B45309; --orange-soft:#FCD34D;
  --g-accent:linear-gradient(135deg,#F59E0B 0%,#D97706 100%);
  --surface-glass:#FFFFFF; --radius:12px;
}

/* ================= the top bar: the mark, the gold track title, 1px pills; the active one solid amber ================= */
html body .topbar${X}{background:var(--lsha-navy) !important;border-bottom:1px solid rgba(245,158,11,.28) !important;}
html body .topbar .brand-text b${X}{color:var(--lsha-amber) !important;font-size:12px !important;font-weight:800 !important;letter-spacing:.08em !important;text-transform:uppercase;}
@media(min-width:1001px){
  html body .topbar:not(.lsha-tight) .brand-text${X}{display:block !important;}
  html body .topbar.lsha-tight .brand-text${X}{display:none !important;}
}
html body .topbar .nav${X}{background:transparent !important;gap:6px !important;}
html body .topbar .nav > button${X}, html body .topbar .nav > .nav-tools > button${X}, html body .topbar .nav > .lsh-grp > button${X}{
  border:1px solid rgba(203,213,225,.38) !important;background:rgba(255,255,255,.03) !important;color:#E2E8F0 !important;
  border-radius:9999px !important;box-shadow:none !important;font-weight:700 !important;}
html body .topbar .nav > button${X}:hover, html body .topbar .nav > .nav-tools > button${X}:hover, html body .topbar .nav > .lsh-grp > button${X}:hover{
  border-color:var(--lsha-amber) !important;background:rgba(245,158,11,.10) !important;color:#FFFFFF !important;}
html body .topbar .nav > button.active${X}, html body .topbar .nav > .lsh-grp.active > button${X}, html body .topbar .nav > .nav-tools.active > button${X}{
  background:var(--lsha-amber) !important;border-color:var(--lsha-amber) !important;color:var(--lsha-navy) !important;font-weight:800 !important;}
/* a laptop narrower than 1366px keeps the pills on one row */
@media(min-width:1001px) and (max-width:1365px){
  html body .topbar .nav${X}{gap:4px !important;}
  html body .topbar .nav > button${X}, html body .topbar .nav > .nav-tools > button${X}, html body .topbar .nav > .lsh-grp > button${X}{padding-left:9px !important;padding-right:9px !important;font-size:12.5px !important;}
}
/* 👁 Switch View: a gold-bordered, see-through pill */
html body .topbar .nav > button.nav-viewswitch${X}{background:transparent !important;border:1px solid var(--lsha-amber) !important;color:#FCD34D !important;}
html body .topbar .nav > button.nav-viewswitch${X}:hover{background:rgba(245,158,11,.14) !important;}
/* Variant B's order: Dashboard · Case Profile · Practice · Tools ▾ · Guides ▾ · (Tasks · Scorecard · Progress Log · Focus)
   · Open Lessons · Switch View · Admin · LSH Academy Index. Order only: the buttons stay in the page as drawn. */
html body .topbar .nav > *{order:20;}
html body .topbar .nav > [onclick="goto('dashboard')"]{order:1;}
html body .topbar .nav > [onclick="goto('clientprofile')"], html body .topbar .nav > [onclick="goto('casedocs')"]{order:2;}
html body .topbar .nav > [onclick="goto('practice')"]{order:3;}
html body .topbar .nav > .nav-tools{order:4;}
html body .topbar .nav > .lsh-grp{order:5;}
html body .topbar .nav > [onclick="goto('tasks')"]{order:6;}
html body .topbar .nav > [onclick="goto('scorecard')"]{order:7;}
html body .topbar .nav > .plog-jump{order:8;}
html body .topbar .nav > .nav-focus{order:9;}
html body .topbar .nav > .nav-openlessons{order:30;}
html body .topbar .nav > .nav-viewswitch{order:31;}
html body .topbar .nav > [onclick="openAdmin()"]{order:32;}
html body .topbar .nav > .nav-portal{order:40;}
html body .view-mode-strip{background:var(--lsha-navy2) !important;color:#FFFFFF !important;border-bottom:1px solid var(--lsha-amber) !important;}

/* ================= gold CTAs (navy text): Start →, Next →, the day's Start ================= */
html body .slide-nav .btn-next${XX}, html body .slide-nav button.btn-primary${XX}, html body .lshx-cta${XX}, html body .lsha-cta${XX}{
  background:var(--lsha-grad) !important;color:var(--lsha-navy) !important;border:0 !important;font-weight:800 !important;}

/* ================= View 1 · the Dashboard ================= */
/* 1. the hero: navy, the mark on the left, the title in bold white with its gold sparkles, the eyebrow as its subtitle line */
html body .dash-top${X}{background:var(--lsha-navy) !important;border:1px solid rgba(245,158,11,.25) !important;border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;}
html body .dash-top .dash-hero${X}{background:radial-gradient(110% 160% at 100% 50%, rgba(245,158,11,.20) 0%, rgba(245,158,11,0) 46%), var(--lsha-navy) !important;
  border-radius:10px !important;box-shadow:none !important;border:0 !important;}
@media(min-width:1001px){
  html body main.main-dash .dash-top${XX}{padding:8px 14px 8px !important;margin-bottom:12px !important;}
  html body main.main-dash .dash-top .dash-hero.has-lsh-logo${XX}{padding:4px 12px 4px 118px !important;min-height:0 !important;margin:0 !important;gap:14px !important;}
  html body main.main-dash .dash-top .dash-hero.has-lsh-logo > .lsh-hero-logo${XX}{height:52px !important;left:22px !important;}
  html body main.main-dash .dash-top .dash-hero-ribbon svg{max-width:44px !important;}
  html body main.main-dash .dash-top .dash-hero-row${XX}{padding:6px 0 0 !important;margin-top:6px !important;}
  html body main.main-dash .dash-top .dash-resume-btn${XX}{padding:5px 16px !important;}
}
html body .dash-top .dash-resume-btn${XX}{background:var(--lsha-grad) !important;color:var(--lsha-navy) !important;box-shadow:0 6px 16px -8px rgba(245,158,11,.7) !important;}
html body .dash-hero h1${XXX}, html body .dash-hero h1 *${XXX}{font-family:${SANS} !important;font-weight:800 !important;color:#FFFFFF !important;letter-spacing:-.01em !important;}
html body .dash-hero .hero-spark path:first-child{fill:var(--lsha-amber);}
html body .dash-hero-text${X}{display:flex !important;flex-direction:column;}
html body .dash-hero-text > h1{order:1;}
html body .dash-hero-text > .eyebrow${X}{order:0;align-self:flex-start;margin:0 0 6px !important;background:transparent !important;border:1px solid rgba(245,158,11,.55) !important;
  color:#FCD34D !important;font-size:12px !important;font-weight:700 !important;letter-spacing:.08em !important;text-transform:uppercase;}

/* 2. the utility and KPI strip, 50/50 */
html body .dash-main > .lsha-strip{order:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin:0 0 12px;flex:0 0 auto;}
html body .lsha-util{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0;}
html body .lsha-util > .lsha-ucard${X}{display:flex !important;flex-direction:column !important;align-items:stretch !important;justify-content:space-between;gap:8px !important;
  margin:0 !important;padding:12px 14px !important;min-width:0;background:var(--lsha-navy) !important;border:1px solid rgba(245,158,11,.30) !important;
  border-left:1px solid rgba(245,158,11,.30) !important;border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;color:#FFFFFF !important;}
html body .lsha-util > .lsha-ucard::before{display:none !important;}
html body .lsha-util > .lsha-ucard > .kt-card-ic{display:none !important;}
html body .lsha-util > .lsha-ucard > div{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;}
html body .lsha-util > .lsha-ucard > div > b${X}{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(203,213,225,.55);border-radius:9999px;padding:3px 12px;
  color:#FFFFFF !important;font-size:15px !important;font-weight:800 !important;line-height:1.3;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}
html body .lsha-util > .lsha-ucard > div > b::before{content:attr(data-ic);}
html body .lsha-util > .lsha-ucard > div > small${X}{color:#CBD5E1 !important;font-size:14px !important;font-weight:600 !important;line-height:1.45;}
html body .lsha-util > .lsha-ucard > .btn${XX}{width:100% !important;margin:0 !important;border-radius:9999px !important;padding:8px 12px !important;font-size:15px !important;
  background:var(--lsha-grad) !important;color:var(--lsha-navy) !important;border:0 !important;font-weight:800 !important;box-shadow:0 6px 16px -8px rgba(245,158,11,.7) !important;}
html body .lsha-util > .lsha-ucard > .btn::after{content:" →";}
/* the stats band: one navy container, five equal KPI tiles, its other tiles in a compact row under them */
html body .lsha-strip > .dash-side${XX}{margin:0 !important;padding:10px !important;background:var(--lsha-navy) !important;border:1px solid rgba(245,158,11,.30) !important;
  border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;display:grid !important;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-content:start;position:static !important;}
html body .lsha-strip > .dash-side > .dash-side-inner${XX}{display:contents !important;}
html body .lsha-strip .dash-side .card.stat${XX}{margin:0 !important;background:var(--lsha-navy2) !important;border:1px solid rgba(203,213,225,.16) !important;border-radius:10px !important;
  box-shadow:none !important;padding:8px 9px !important;min-width:0;display:flex !important;flex-direction:column;justify-content:center;align-items:flex-start;}
html body .lsha-strip .dash-side .lsha-kpi{grid-row:1;}
html body .lsha-strip .dash-side .lsha-kpi .num${XXX}{font-family:${MONO} !important;font-size:22px !important;font-weight:800 !important;line-height:1.1 !important;color:#FFFFFF !important;}
html body .lsha-strip .dash-side .lsha-kpi .lbl${XX}{font-size:12px !important;font-weight:700 !important;letter-spacing:.06em !important;text-transform:uppercase;color:#CBD5E1 !important;
  line-height:1.25 !important;margin-top:4px !important;white-space:normal;max-width:100%;overflow-wrap:normal !important;word-break:normal !important;hyphens:manual;}
@media(max-width:1365px){ html body .lsha-strip .dash-side .lsha-kpi .lbl${XXX}{letter-spacing:.02em !important;} }
html body .lsha-strip .dash-side .lsha-kpi .sub${XX}{font-size:11px !important;line-height:1.3 !important;color:#94A3B8 !important;margin:2px 0 0 !important;white-space:normal !important;overflow:visible !important;text-transform:none !important;letter-spacing:0 !important;}
html body .lsha-strip .dash-side .rank-card.lsha-kpi{cursor:pointer;}
html body .lsha-strip .dash-side .lsha-kpi:first-child .num${XXX}{color:var(--lsha-amber) !important;}
/* the compact row: best competency, your feedback, the certificate */
html body .lsha-strip .dash-side .lsha-extra${XX}{grid-row:2;flex-direction:row !important;align-items:center !important;justify-content:flex-start !important;gap:8px !important;padding:5px 10px !important;}
html body .lsha-strip .dash-side .lsha-extra .num${XX}{font-family:${MONO} !important;font-size:15px !important;color:#FFFFFF !important;}
html body .lsha-strip .dash-side .lsha-extra .lbl${XX}{font-size:11px !important;color:#CBD5E1 !important;margin:0 !important;letter-spacing:.06em !important;text-transform:uppercase;white-space:normal;min-width:0;line-height:1.3 !important;}
html body .lsha-strip .dash-side .lsha-extra .lbl span${XX}{display:none !important;}
html body .lsha-strip .dash-side .lsha-extra:not(.tfb-dash)${XXX}{grid-column:span var(--lsha-span,1);flex-direction:row !important;align-items:baseline !important;justify-content:flex-start !important;gap:10px !important;}
html body .lsha-strip .dash-side .lsha-extra.lsha-wide${XXX}{grid-column:1 / -1 !important;}
html body .lsha-strip .dash-side .tfb-dash.lsha-extra{grid-column:span 2;flex-wrap:wrap !important;row-gap:4px !important;}
html body .lsha-strip .dash-side .tfb-dash .sub${XX}{flex:1 1 100%;min-width:0;margin:0 !important;color:#CBD5E1 !important;font-size:11.5px !important;line-height:1.35 !important;white-space:normal !important;overflow:visible !important;}
html body .lsha-strip .dash-side .tfb-dash .tfb-dash-stars${XX}{margin:0 !important;flex:0 0 auto;white-space:nowrap;}
html body .lsha-strip .dash-side .tfb-dash .tfb-dash-stars button{color:var(--lsha-amber) !important;}
html body .lsha-strip .dash-side .tfb-dash .tfb-dash-actions${XX}{display:flex;gap:6px;flex:0 0 auto;margin:0 !important;}
html body .lsha-strip .dash-side .tfb-dash .tfb-dash-actions .btn${XX}{padding:2px 10px !important;font-size:11px !important;border-radius:9999px !important;white-space:nowrap;}
html body .lsha-strip .dash-side > :not(.dash-side-inner):not(.card)${XX}{order:30;grid-row:2;grid-column:span 2;align-self:stretch;justify-self:stretch;display:flex !important;align-items:center;justify-content:center;
  margin:0 !important;font-size:12px !important;line-height:1.3 !important;border-radius:10px !important;padding:5px 10px !important;white-space:normal;text-align:center;
  background:var(--lsha-navy2) !important;color:#FCD34D !important;border:1px dashed rgba(245,158,11,.55) !important;}
html body .lsha-strip .dash-side.lsha-few{grid-template-columns:repeat(var(--lsha-n,5),minmax(0,1fr));}

html body .dash-main > .lsha-below{order:3;display:flex;flex-wrap:wrap;gap:10px;align-items:stretch;margin:12px 0 0;}
html body .dash-main > .lsha-below > *${XX}{margin:0 !important;flex:1 1 280px;background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;border-top:3px solid var(--lsha-amber) !important;
  border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;padding:10px 14px !important;display:flex !important;flex-wrap:wrap;align-items:center;gap:6px 12px !important;color:var(--lsha-navy) !important;}
html body .dash-main > .lsha-below > .tfb-dash${XX}{flex:2 1 420px;}
html body .dash-main > .lsha-below > .tfb-dash .lbl${XX}{font-size:13px !important;font-weight:800 !important;letter-spacing:.08em !important;text-transform:uppercase;color:var(--lsha-navy) !important;}
html body .dash-main > .lsha-below > .tfb-dash .sub${XX}{white-space:normal !important;overflow:visible !important;font-size:14px !important;color:#334155 !important;margin:0 !important;}
html body .dash-main > .lsha-below > .tfb-dash .tfb-dash-stars button{color:var(--lsha-amber2) !important;font-size:18px !important;}
html body .dash-main > .lsha-below > .tfb-dash .tfb-dash-actions${XX}{display:flex;gap:8px;margin:0 !important;}
html body .dash-main > .lsha-below > .cert-hero-locked${XX}{justify-content:center;font-size:14px !important;font-weight:700 !important;border-style:dashed !important;}
/* 3. the module grid: one white card per day (a thin amber top bar, a bordered header box, the day's icon, a navy
   action bar, a white footer with the day's own buttons), then 📚 LSH Atlas */
html body .dash-main > .module-grid{order:2;}
html body .dash-main > #drvCardSlot{order:3;}
html body .dash-main > .lsha-below + #drvCardSlot{order:3;}
html body .dash-main > .comp-strip{order:4;}
html body .dash-main > #myProgressLog{order:5;}
html body .dash-main > :not(.lsha-strip):not(.module-grid):not(#drvCardSlot):not(.comp-strip):not(#myProgressLog):not(.lsha-below){order:6;}
@media(min-width:1200px){ html body .dash-main .module-grid${XX}{grid-template-columns:repeat(var(--lsha-cols,6),minmax(0,1fr)) !important;gap:12px !important;} }
@media(min-width:761px) and (max-width:1199px){ html body .dash-main .module-grid${XX}{grid-template-columns:repeat(3,minmax(0,1fr)) !important;} }
html body .dash-main .module-card.mc-clean${XXX}, html body .dash-main .lsha-atlas{background:var(--lsha-card) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;
  border:1px solid var(--lsha-line) !important;border-top:3px solid var(--lsha-amber) !important;border-radius:var(--lsha-r) !important;outline:0 !important;
  box-shadow:var(--lsha-shadow) !important;background-image:none !important;overflow:hidden !important;display:flex !important;flex-direction:column !important;padding:0 !important;min-width:0;}
html body .dash-main .module-card.mc-clean${XXX}::before, html body .dash-main .module-card.mc-clean${XXX}::after{display:none !important;}
html body .dash-main .module-card.mc-clean .module-head${XXX}, html body .dash-main .lsha-atlas .lsha-at-head{margin:10px 10px 0 !important;padding:7px 8px !important;min-height:0 !important;
  background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;border-radius:10px !important;text-align:center !important;display:flex !important;flex-direction:column;align-items:center;justify-content:center;gap:1px;}
html body .dash-main .module-card.mc-clean .mh-day${XXX}{font-size:12px !important;font-weight:700 !important;letter-spacing:.08em !important;text-transform:uppercase;color:var(--lsha-amber-ink) !important;margin:0 !important;}
html body .dash-main .module-card.mc-clean .mh-title${XXX}, html body .dash-main .lsha-atlas .lsha-at-head b{font-size:18px !important;font-weight:800 !important;line-height:1.2 !important;color:var(--lsha-navy) !important;text-transform:none !important;letter-spacing:0 !important;}
html body .dash-main .module-card.mc-clean .module-body${XXX}{flex:1 1 0 !important;min-height:0 !important;display:flex !important;flex-direction:column !important;align-items:center !important;justify-content:center !important;gap:6px !important;
  padding:6px 10px !important;text-align:center !important;background:transparent !important;}
html body .dash-main .module-card.mc-clean .module-icon${XXX}{font-size:40px !important;line-height:1 !important;margin:0 !important;}
html body .dash-main .module-card.mc-clean .module-theme${XXX}{font-size:14px !important;font-weight:700 !important;line-height:1.35 !important;color:var(--lsha-navy2) !important;background:transparent !important;
  border:0 !important;box-shadow:none !important;padding:0 !important;margin:0 !important;max-width:100% !important;-webkit-line-clamp:3 !important;}
@container (min-height:200px){ html body .dash-main .module-card.mc-clean .module-icon${XXX}{font-size:56px !important;} html body .dash-main .module-card.mc-clean .module-theme${XXX}{font-size:16px !important;} }
@container (max-height:104px){ html body .dash-main .module-card.mc-clean .module-icon${XXX}{font-size:26px !important;} }
@container (max-height:72px){ html body .dash-main .module-card.mc-clean .module-icon${XXX}{display:none !important;} }
html body .dash-main .module-card.mc-clean .module-theme::after, html body .dash-main .module-card.mc-clean .module-theme::before{display:none !important;}
html body .dash-main .module-card.mc-clean .mc-progress${XX}{margin:0 10px 6px !important;height:4px !important;border-radius:9999px !important;background:#E2E8F0 !important;overflow:hidden;}
html body .dash-main .module-card.mc-clean .mc-progress > span${XX}{background:var(--lsha-grad) !important;height:100% !important;display:block;font-size:0 !important;}
html body .dash-main .module-card.mc-clean .mc-grid${XXX}{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:0 !important;margin:0 !important;padding:0 !important;border:0 !important;background:#FFFFFF !important;}
html body .dash-main .module-card.mc-clean .mc-grid > .module-start-btn${XXX}, html body .dash-main .lsha-atlas .lsha-at-bar{grid-column:1 / -1 !important;width:100% !important;margin:0 !important;border-radius:0 !important;
  background:var(--lsha-navy) !important;color:#FFFFFF !important;border:0 !important;padding:10px !important;font-size:15px !important;font-weight:800 !important;letter-spacing:.08em !important;text-transform:uppercase;box-shadow:none !important;}
html body .dash-main .module-card.mc-clean .mc-grid > .module-start-btn${XXX}:hover{background:var(--lsha-navy2) !important;color:var(--lsha-amber) !important;}
html body .dash-main .module-card.mc-clean .mc-grid > .module-start-btn.cm-ol-locked${XXX}{background:var(--lsha-navy3) !important;color:#CBD5E1 !important;}
html body .dash-main .module-card.mc-clean .mc-grid > .btn:not(.module-start-btn)${XXX}{width:auto !important;margin:0 !important;border-radius:0 !important;background:#FFFFFF !important;color:var(--lsha-navy2) !important;
  border:0 !important;border-top:1px solid #E2E8F0 !important;box-shadow:none !important;padding:7px 2px !important;font-size:12px !important;font-weight:700 !important;white-space:normal !important;line-height:1.2 !important;overflow:visible !important;min-width:0;}
/* the day's ▶ Video (and 🎬 Case Debrief beside it) stays the bigger button of the footer */
html body .dash-main .module-card.mc-clean .mc-grid > .btn.cm-dcf-video${XXX}{font-size:13.5px !important;padding:9px 4px !important;}
html body .dash-main .module-card.mc-clean .mc-grid > .btn:not(.module-start-btn):nth-child(odd)${XXX}{border-left:1px solid #E2E8F0 !important;}
html body .dash-main .module-card.mc-clean .mc-grid > .btn:not(.module-start-btn):last-child:nth-child(even){grid-column:1 / -1;}
html body .dash-main .module-card.mc-clean .mc-grid > .btn:not(.module-start-btn)${XXX}:hover{background:#FFFBEB !important;color:var(--lsha-amber-ink) !important;}
/* 📚 LSH Atlas: the guides hub as the last card, its categories as pills and a navy Open ↗ pill */
html body .lsha-atlas .lsha-at-body{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:6px 10px;text-align:center;overflow:hidden;}
html body .lsha-atlas .lsha-at-ic{font-size:40px;line-height:1;}
html body .lsha-atlas .lsha-at-pills{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;}
html body .lsha-atlas .lsha-at-pills span{border:1px solid var(--lsha-line);border-radius:9999px;padding:2px 9px;font-size:12px;font-weight:700;color:var(--lsha-navy2);background:#F8FAFC;white-space:nowrap;}
html body .lsha-atlas .lsha-at-foot{display:flex;justify-content:center;padding:8px 10px 10px;}
html body .lsha-atlas .lsha-at-open{display:inline-flex;align-items:center;gap:6px;background:var(--lsha-navy);color:#FFFFFF !important;border-radius:9999px;padding:7px 18px;font-size:14px;font-weight:800;text-decoration:none !important;}
html body .lsha-atlas .lsha-at-open:hover{background:var(--lsha-navy2);color:var(--lsha-amber) !important;}
html body .lsha-atlas .lsha-at-head{margin:10px 10px 0;}
/* below the grid: the Drive card, the competency profile, the Progress Log, the scores: white, solid */
html body .dash-main > #drvCardSlot > .drv-card${XX}, html body main.main-dash .my-sc${XX}, html body .dash-main > #myProgressLog${XX}{background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;
  border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;backdrop-filter:none !important;}
html body .dash-main > #drvCardSlot{margin-top:12px;}
html body .dash-main > .comp-strip${XX}{background:var(--lsha-navy) !important;border-radius:var(--lsha-r) !important;}
@media(min-width:1001px){
  html body main.main-dash .dash-main .module-grid${XX}{flex:0 0 auto !important;min-height:0 !important;grid-auto-rows:minmax(var(--lsha-cardh,280px),auto) !important;}
}
html body .lsha-strip > .lsha-util{order:1;}
html body .lsha-strip > .dash-side${XX}{order:2 !important;}
@media(max-width:760px){
  html body .dash-main > .lsha-strip{grid-template-columns:minmax(0,1fr);}
  html body .lsha-util{grid-template-columns:minmax(0,1fr);}
  html body .lsha-strip > .dash-side${XX}{grid-template-columns:repeat(2,minmax(0,1fr));}
  html body .lsha-strip .dash-side .lsha-kpi, html body .lsha-strip .dash-side .lsha-extra${XX}{grid-row:auto;}
  html body .lsha-strip .dash-side .tfb-dash.lsha-extra{grid-column:1 / -1;flex-wrap:wrap !important;}
  html body .lsha-strip .dash-side > :not(.dash-side-inner):not(.card){grid-row:auto;grid-column:1 / -1;}
  html body .dash-main .module-grid${XX}{grid-template-columns:minmax(0,1fr) !important;}
}
@media(min-width:761px) and (max-width:1100px){
  html body .dash-main > .lsha-strip{grid-template-columns:minmax(0,1fr);}
}

/* ================= View 2 · the day's overview: banner, 35/65 ================= */
html body main .day-head-compact${X}{position:relative;background:var(--lsha-navy) !important;border-radius:var(--lsha-r) !important;padding:10px 18px 14px !important;margin:0 0 10px !important;border:1px solid rgba(245,158,11,.3) !important;}
html body main .day-head-compact .dhc-eyebrow${X}{color:var(--lsha-amber) !important;font-weight:800 !important;letter-spacing:.08em;text-transform:uppercase;font-size:13px !important;}
html body main .day-head-compact .dhc-title${X}{color:#FFFFFF !important;font-weight:800 !important;}
html body main .day-head-compact .lsha-dbar{position:absolute;left:18px;right:18px;bottom:6px;height:3px;border-radius:9999px;background:rgba(255,255,255,.14);overflow:hidden;}
html body main .day-head-compact .lsha-dbar > i{display:block;height:100%;background:var(--lsha-grad);border-radius:inherit;}
@media(min-width:901px){
  html body .cf-intro .lesson-card${XX}{display:grid !important;grid-template-columns:minmax(0,35fr) minmax(0,65fr) !important;gap:14px !important;align-items:stretch;}
  html body .cf-intro .lesson-card > .cf-intro-phases${XX}{grid-column:1;grid-row:1 / span 2;display:flex !important;flex-direction:column !important;gap:10px !important;margin:0 !important;}
  html body .cf-intro .lesson-card > .cf-intro-obj${XX}{grid-column:2;grid-row:1 / span 2;margin:0 !important;}
}
html body .cf-intro .cf-intro-phases > .di-box${XXX}{background:var(--lsha-navy) !important;border:1px solid rgba(245,158,11,.30) !important;border-top:3px solid var(--lsha-amber) !important;border-radius:var(--lsha-r) !important;
  box-shadow:var(--lsha-shadow) !important;color:#FFFFFF !important;counter-reset:none !important;padding:10px 12px !important;margin:0 !important;width:100% !important;max-width:none !important;box-sizing:border-box;}
html body .cf-intro .cf-intro-phases${XX}{counter-reset:lshaRow !important;}
html body .cf-intro .cf-intro-phases ul${XX}{counter-reset:none !important;}
html body .cf-intro .cf-intro-phases > .di-box > b${XX}{color:var(--lsha-amber) !important;font-size:13px !important;font-weight:800 !important;letter-spacing:.08em;text-transform:uppercase;}
html body .cf-intro .cf-intro-phases .cf-intro-sub${XX}{color:#CBD5E1 !important;font-weight:700 !important;letter-spacing:.06em;text-transform:uppercase;font-size:12px !important;}
html body .cf-intro .cf-intro-phases li${XX}{counter-increment:lshaRow;display:flex !important;align-items:center;gap:8px;color:#FFFFFF !important;padding:3px 0 !important;margin:0 !important;
  border-bottom:1px solid rgba(203,213,225,.12);font-size:14.5px !important;line-height:1.3 !important;}
html body .cf-intro .cf-intro-phases ul${XX}{margin:4px 0 0 !important;padding:0 !important;list-style:none !important;}
@media(min-width:901px){
  html body .cf-intro .lesson-card > .cf-intro-phases${XX}{max-height:var(--lsha-introh,none);overflow:auto;scrollbar-width:thin;}
}
html body .cf-intro .cf-intro-phases li${XX}::before{content:counter(lshaRow,decimal-leading-zero) !important;display:inline-block !important;flex:0 0 auto;color:var(--lsha-amber) !important;font-weight:800 !important;font-size:14px;font-family:${MONO};
  background:none !important;width:auto !important;height:auto !important;position:static !important;border:0 !important;box-shadow:none !important;margin:0 !important;}
html body .cf-intro .cf-intro-phases li > span[aria-hidden]{display:none;}
html body .cf-intro .cf-intro-phases li strong${XX}, html body .cf-intro .cf-intro-phases li${XX}{color:#FFFFFF !important;font-weight:700 !important;}
html body .cf-intro .cf-intro-phases li strong${XX}{font-size:14.5px !important;}
html body .cf-intro .cf-intro-phases li small${XX}{color:#CBD5E1 !important;white-space:nowrap;}
html body .cf-intro .cf-intro-phases li${XX}::after{margin-left:auto;flex:0 0 auto;font-size:10.5px;font-weight:800;letter-spacing:.08em;line-height:1;padding:4px 8px;border-radius:9999px;background:var(--lsha-amber);color:var(--lsha-navy);white-space:nowrap;}
html body .cf-intro .cf-intro-phases > .di-box:first-child li::after{content:"CLASSROOM";}
html body .cf-intro .cf-intro-phases > .di-box:not(:first-child) ul li::after{content:"READ & DO";}
html body .cf-intro .cf-intro-phases > .di-box:not(:first-child) ul:last-of-type li::after{content:"ASSESSMENT";}
html body .cf-intro .cf-intro-obj${XXX}{background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;border-top:3px solid var(--lsha-amber) !important;border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;padding:14px 18px !important;}
html body .cf-intro .cf-intro-obj .lsha-focus{display:flex;flex-direction:column;gap:4px;margin:0 0 12px;padding:0 0 12px;border-bottom:1px solid #E2E8F0;}
html body .cf-intro .cf-intro-obj .lsha-focus small{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--lsha-navy2);}
html body .cf-intro .cf-intro-obj .lsha-focus small::before{content:"";width:10px;height:10px;background:#2563EB;border-radius:2px;}
html body .cf-intro .cf-intro-obj .lsha-focus strong{font-size:24px;font-weight:800;line-height:1.25;color:var(--lsha-navy);}
html body .cf-intro .cf-intro-obj > b${XX}{font-size:19px !important;font-weight:800 !important;color:var(--lsha-navy) !important;}
html body .cf-intro .cf-intro-obj > b::before{content:"OBJECTIVE · ";color:var(--lsha-amber-ink);font-size:12px;letter-spacing:.08em;vertical-align:2px;}
html body .cf-intro .cf-intro-obj ul${XX}{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;column-gap:18px !important;row-gap:4px !important;}
@media(max-width:700px){ html body .cf-intro .cf-intro-obj ul${XX}{grid-template-columns:minmax(0,1fr) !important;} }
html body .cf-intro .cf-intro-obj li${XX}{font-size:16px !important;font-weight:600 !important;line-height:1.45 !important;color:var(--lsha-navy2) !important;}
html body .cf-intro .slide-nav${XX}{background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;border-radius:9999px !important;}
html body .cf-intro .slide-nav .slide-counter${XX}{color:var(--lsha-navy2) !important;font-weight:800 !important;letter-spacing:.08em;text-transform:uppercase;font-size:12px !important;}

/* ================= View 3 · the lesson slide: the deck's banner and dock in the tokens ================= */
html body .lesson-stage .cf-stage-card${X}{border-color:var(--lsha-amber) !important;}
html body .lesson-stage .cfx-deck-head${X}{color:#FFFFFF !important;}
html body .lesson-stage .cf-dots-fill${X}{background:var(--lsha-grad) !important;}
html body .lesson-stage .cfx-ribbon${XX}{background:var(--lsha-navy2) !important;border-bottom:2px solid var(--lsha-amber) !important;}
html body .lesson-stage .cfx-ribbon .cfx-what-k${XX}{color:var(--lsha-amber) !important;border-color:rgba(245,158,11,.6) !important;}
html body .lesson-stage .cfx-ref-open${XX}{background:var(--lsha-grad) !important;color:var(--lsha-navy) !important;border:0 !important;}
html body .lesson-stage .slide-nav${XX}{background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;}
html body .lesson-stage .slide-nav [class*="next-up"]${XX}{background:var(--lsha-navy) !important;}
html body .lesson-stage .slide-nav [class*="next-up"] b${XX}, html body .lesson-stage .slide-nav [class*="next-up"] small${XX}{color:var(--lsha-amber) !important;}
/* key takeaway, why it matters, in plain English: a gold-bordered callout */
html body .lesson-stage .cfx-whyline${XX}{border:2px solid var(--lsha-amber) !important;border-left-width:2px !important;}
html body .lesson-stage .cfx-whyline .cfx-whyline-k${XX}{color:var(--lsha-amber) !important;border-color:rgba(245,158,11,.6) !important;}
html body .lesson-stage .cfx-plain${XX}{border-color:var(--lsha-amber) !important;}
html body .lesson-stage .cfx-rx-exc .cfx-hl, html body .lesson-stage .cfx-whyline .cfx-hl{color:#FCD34D;}
/* a text-only slide's own numbered points as a step flow: a connector with a chevron from each step to the next and the
   active step pulsing, drawn in the gap between the rows (no new text, no new box: the slide keeps its size) */
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li{position:relative;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li:not(:last-child)::after{content:"";position:absolute;left:var(--lsha-cx,16px);top:var(--lsha-cb,34px);bottom:calc(-1 * var(--lsha-gap,14px));
  width:2px;margin-left:-1px;background:linear-gradient(180deg,rgba(245,158,11,.95),rgba(245,158,11,.25));pointer-events:none;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li:not(:last-child) > :first-child::after{content:"";position:absolute;left:var(--lsha-cx,16px);bottom:calc(-1 * var(--lsha-gap,14px) / 2 - 4px);width:8px;height:8px;
  margin-left:-4px;border-right:2px solid var(--lsha-amber2);border-bottom:2px solid var(--lsha-amber2);transform:rotate(45deg);animation:lshaChev 1.6s ease-in-out infinite;pointer-events:none;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li::before{animation:lshaPulse 6.4s ease-out infinite;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li:nth-child(2)::before{animation-delay:1.6s;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li:nth-child(3)::before{animation-delay:3.2s;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li:nth-child(4)::before{animation-delay:4.8s;}
html body #lessonSlideWrap.lsha-flow ol.cfx-points > li:nth-child(n+5)::before{animation:none;}
@keyframes lshaPulse{0%{box-shadow:0 0 0 0 rgba(245,158,11,.75);}12%{box-shadow:0 0 0 9px rgba(245,158,11,0);}25%,100%{box-shadow:0 0 0 0 rgba(245,158,11,0);}}
@keyframes lshaChev{0%,100%{opacity:.35;translate:0 -3px;}50%{opacity:1;translate:0 1px;}}
@media (prefers-reduced-motion: reduce){
  html body #lessonSlideWrap.lsha-flow ol.cfx-points > li::before, html body #lessonSlideWrap.lsha-flow ol.cfx-points > li > :first-child::after{animation:none !important;}
}

/* ================= View 4 · the Practice Lab: breadcrumb, 25/75 ================= */
html body .ctl-page .ctl-top${XX}{background:var(--lsha-navy) !important;border:1px solid rgba(245,158,11,.30) !important;border-radius:9999px !important;box-shadow:var(--lsha-shadow) !important;}
html body .ctl-page .ctl-top .ctl-back${XX}{background:#FFFFFF !important;color:var(--lsha-navy) !important;border:1px solid var(--lsha-line) !important;border-radius:9999px !important;font-weight:800 !important;}
html body .ctl-page .ctl-top .ctl-h small${XX}{color:var(--lsha-amber) !important;font-weight:800 !important;letter-spacing:.08em !important;text-transform:uppercase;}
html body .ctl-page .ctl-top .ctl-h b${XX}{color:#FFFFFF !important;}
@media(min-width:901px){ html body .ctl-page .ctl-grid${XX}{grid-template-columns:minmax(0,25fr) minmax(0,75fr) !important;} }
html body .ctl-page .ctl-side${XX}{background:#FFFFFF !important;border:1px solid var(--lsha-line) !important;border-radius:var(--lsha-r) !important;box-shadow:var(--lsha-shadow) !important;}
html body .ctl-page .ctl-side > p${XX}{color:var(--lsha-navy) !important;font-size:13px !important;font-weight:800 !important;letter-spacing:.08em !important;}
html body .ctl-page .ctl-side button${XX}{color:var(--lsha-navy2) !important;}
html body .ctl-page .ctl-side button span${XX}{background:#E2E8F0 !important;color:#64748B !important;}
html body .ctl-page .ctl-side button.on${XX}{background:var(--lsha-navy) !important;color:#FFFFFF !important;border-radius:9999px !important;}
html body .ctl-page .ctl-side button.on span${XX}{background:var(--lsha-amber) !important;color:var(--lsha-navy) !important;}
html body .ctl-page .ctl-side button.done span${XX}{background:var(--lsha-ok) !important;color:transparent !important;position:relative;}
html body .ctl-page .ctl-side button.done span::after{content:"✓";position:absolute;inset:0;display:grid;place-items:center;color:#FFFFFF;font-weight:900;}
html body .ctl-page .ctl-stage${XX}{border:2px solid var(--lsha-amber) !important;border-radius:var(--lsha-r) !important;}
html body .ctl-page .cfx-task .cfx-yc${XX}{background:var(--lsha-navy) !important;border-radius:var(--lsha-r) !important;}
html body .ctl-page .cfx-task .cfx-yc .cfx-yc-k${XX}{color:var(--lsha-amber) !important;border-color:rgba(245,158,11,.6) !important;}
html body .ctl-page .cfx-brief-k${XX}{color:var(--lsha-navy) !important;letter-spacing:.08em !important;}
html body .ctl-page .cfx-steps > li::before{background:var(--lsha-navy) !important;color:#FFFFFF !important;}
html body .ctl-page .cfx-launch${XX}{background:var(--lsha-navy) !important;color:#FFFFFF !important;border:1px solid rgba(245,158,11,.45) !important;border-radius:9999px !important;}
html body .ctl-page .cfx-launch${XX}:hover{color:var(--lsha-amber) !important;}

/* ================= JetBrains Mono on the case's figures: Practice Lab, case facts, KPI tiles ================= */
html body .lsha-mono${XXX}, html body .lsha-mono *${XXX}{font-family:${MONO} !important;font-weight:inherit;font-size:inherit;letter-spacing:-.01em;}
html body .cf-file-hero .cpx-facts dd .lsha-mono${XXX}{letter-spacing:-.04em !important;}

/* ================= View 5 · facilitator tracking: navy header, gold primary action, tabs, status pills ================= */
html body .ft-banner.scx-banner${XX}{background:var(--lsha-navy) !important;border:1px solid rgba(245,158,11,.30) !important;}
html body .ft-banner.scx-banner .ft-banner-k${XX}{color:var(--lsha-amber) !important;}
html body .cmrn > summary${XX}{background:var(--lsha-grad) !important;color:var(--lsha-navy) !important;border-color:var(--lsha-amber) !important;font-weight:800 !important;}
html body .admin-sec-pills button.on${XX}, html body .admin-sec-pills button.active${XX}, html body .adm-sec.on${XX}{background:var(--lsha-navy) !important;color:#FFFFFF !important;}
html body .admin-tab-btn.active${XX}{color:var(--lsha-navy) !important;border-bottom-color:var(--lsha-amber) !important;}
html body .lsha-st-ok${XX}{background:#D1FAE5 !important;color:#065F46 !important;border-color:var(--lsha-ok) !important;}
html body .lsha-st-warn${XX}{background:#FEF3C7 !important;color:#92400E !important;border-color:var(--lsha-warn) !important;}
html body .lsha-st-bad${XX}{background:#FEE2E2 !important;color:#991B1B !important;border-color:var(--lsha-bad) !important;}
`;

var st = document.createElement("style"); st.id = "lshAcademyUI"; st.textContent = css;
document.head.appendChild(st);
var last = function(){ document.head.appendChild(st); };
document.addEventListener("DOMContentLoaded", last);
window.addEventListener("load", last);

/* ---------------- the re-arrangements, after every render (idempotent: a second pass changes nothing) ---------------- */
var E = function(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
var S = function(){ return (typeof state !== "undefined" && state) ? state : {}; };

// the top bar: the gold track title shows when the bar has room for it (its width measured off screen: it may be hidden)
var cvs = null;
function textW(t){
  try{ cvs = cvs || document.createElement("canvas"); var g = cvs.getContext("2d"); g.font = "800 12px 'Plus Jakarta Sans', sans-serif"; return Math.ceil(g.measureText(t).width + t.length * 0.96); }
  catch(e){ return t.length * 9; }
}
/* measured only when something that sizes the bar has changed (its words, its tabs, the window, the fonts): measuring
   reads layout, and after every render that would make the browser lay out the page just drawn, mid-render (on a deck,
   most of the time a slide change took) */
var barWas = "";
function topbar(){
  var tb = document.querySelector(".topbar"), inner = tb && tb.querySelector(".topbar-inner"), txt = tb && tb.querySelector(".brand-text");
  if(!tb || !inner || !txt) return;
  if(window.innerWidth <= 1000){ barWas = ""; if(tb.classList.contains("lsha-tight")) tb.classList.remove("lsha-tight"); return; }
  var nav = tb.querySelector(".nav"), brand = tb.querySelector(".brand");
  if(!nav || !brand) return;
  var sig = [window.innerWidth, document.body.className, tb.className.replace(/\blsha-tight\b/, ""), txt.textContent, nav.children.length];
  for(var j = 0; j < nav.children.length; j++){ var ch = nav.children[j]; sig.push(ch.className, ch.getAttribute("style") || "", ch.hidden ? 1 : 0, ch.textContent); }
  sig = sig.join("\u0001");
  if(sig === barWas) return;
  barWas = sig;
  var navW = 0; for(var i = 0; i < nav.children.length; i++){ var c = nav.children[i]; if(c.offsetParent !== null) navW += c.getBoundingClientRect().width + 6; }
  var need = (brand.querySelector(".brand-mark") ? brand.querySelector(".brand-mark").getBoundingClientRect().width : 60) + 14 + textW(txt.textContent.trim()) + 24;
  var tight = need + navW + 60 > inner.clientWidth;
  if(tb.classList.contains("lsha-tight") !== tight) tb.classList.toggle("lsha-tight", tight);
}

// the Dashboard's strip, KPI tiles and the 📚 LSH Atlas card
var KPI = [
  function(c){ return /program complete/i.test(lbl(c)); },
  function(c){ return /days completed/i.test(lbl(c)); },
  function(c){ return /quiz|knowledge check/i.test(lbl(c)); },
  function(c){ return /competency/i.test(lbl(c)); },
  function(c){ return c.classList.contains("rank-card"); }
];
// the feedback tile and the certificate line go under the day cards (they need a wider row than the strip has)
var BELOW = ".tfb-dash, .cert-hero-locked, .cert-dash, .cert-hero";
function lbl(c){ var l = c.querySelector(".lbl"); return l ? l.textContent : ""; }
function navBtn(view){ return document.querySelector(".topbar .nav [onclick=\"goto('" + view + "')\"]"); }
function dashboard(){
  var main = document.querySelector("main.main-dash"), dm = main && main.querySelector(".dash-main");
  if(!dm) return;
  var strip = dm.querySelector(":scope > .lsha-strip");
  if(!strip){ strip = document.createElement("div"); strip.className = "lsha-strip"; dm.insertBefore(strip, dm.firstChild); }
  var util = strip.querySelector(":scope > .lsha-util");
  if(!util){ util = document.createElement("div"); util.className = "lsha-util"; strip.insertBefore(util, strip.firstChild); }
  // 🧰 Know Your Tools (the course's own card and button)
  var kt = dm.querySelector(".kt-card");
  if(kt && kt.parentNode !== util){ util.insertBefore(kt, util.firstChild); }
  if(kt && !kt.classList.contains("lsha-ucard")) kt.classList.add("lsha-ucard");
  if(kt){ var kb = kt.querySelector(":scope > div > b"); if(kb && !kb.hasAttribute("data-ic")){ var ic = kt.querySelector(".kt-card-ic"); kb.setAttribute("data-ic", ic ? ic.textContent.trim() : "🧰"); } }
  // (no 📇 Case Profile card here: the top bar's Case Profile tab is the way in)
  var cp = util.querySelector(".lsha-cp"); if(cp) cp.remove();
  // the stats band joins the strip: five KPI tiles, the rest in a compact row
  var side = dm.querySelector(".dash-side");
  if(side && side.parentNode !== strip) strip.appendChild(side);
  if(side){
    var cards = [].slice.call(side.querySelectorAll(".dash-side-inner > .card"));
    var kpi = [];
    KPI.forEach(function(t){ var c = cards.filter(function(x){ return kpi.indexOf(x) < 0 && !x.classList.contains("tfb-dash") && t(x); })[0]; if(c) kpi.push(c); });
    cards.forEach(function(c){ if(kpi.length < 5 && kpi.indexOf(c) < 0 && c.querySelector(".num") && !c.classList.contains("tfb-dash")) kpi.push(c); });
    cards.forEach(function(c){
      var k = kpi.indexOf(c) >= 0;
      if(c.classList.contains("lsha-kpi") !== k) c.classList.toggle("lsha-kpi", k);
      if(c.classList.contains("lsha-extra") === k) c.classList.toggle("lsha-extra", !k);
      var o = k ? String(kpi.indexOf(c) + 1) : String(10 + cards.indexOf(c));
      if(c.style.order !== o) c.style.order = o;
    });
    var extras = cards.filter(function(c){ return kpi.indexOf(c) < 0 && c.parentNode && c.closest(".dash-side") === side; });
    extras.forEach(function(c){ var w = extras.length === 1; if(c.classList.contains("lsha-wide") !== w) c.classList.toggle("lsha-wide", w); });
    var n = String(Math.max(kpi.length, 1));
    if(side.style.getPropertyValue("--lsha-n") !== n) side.style.setProperty("--lsha-n", n);
    if(side.classList.contains("lsha-few") !== (kpi.length < 5)) side.classList.toggle("lsha-few", kpi.length < 5);
    var rank = side.querySelector(".rank-card.lsha-kpi");
    if(rank && !rank.__lsha){ rank.__lsha = true; rank.title = rank.title || "My Scorecard"; rank.addEventListener("click", function(e){ if(e.target.closest("button,a")) return; var b = navBtn("scorecard"); if(b) b.click(); }); }
  }
  var below = dm.querySelector(":scope > .lsha-below");
  var moving = side ? [].slice.call(side.querySelectorAll(BELOW)).concat([].slice.call(side.querySelectorAll(".dash-side-inner > .card:not(.lsha-kpi)")).filter(function(c){ return c.querySelector("button, .btn, a"); })) : [];
  if(moving.length || below){
    if(!below){ below = document.createElement("div"); below.className = "lsha-below"; }
    var grid0 = dm.querySelector(".module-grid");
    if(below.parentNode !== dm) dm.insertBefore(below, grid0 ? grid0.nextSibling : null);
    moving.forEach(function(x){ below.appendChild(x); });
    if(!below.children.length) below.remove();
  }
  // 📚 LSH Atlas, the guides hub (the Guides menu's LSH Atlas page and its own Open ↗ link), as the last card
  var grid = dm.querySelector(".module-grid");
  if(grid){
    var atlas = grid.querySelector(":scope > .lsha-atlas"), url = window.CM_KB_URL;
    if(!atlas && url && document.querySelector(".topbar [onclick=\"goto('handouts')\"]")){
      atlas = document.createElement("div"); atlas.className = "lsha-atlas";
      atlas.innerHTML = '<div class="lsha-at-head"><b>📚 LSH Atlas</b></div><div class="lsha-at-body"><div class="lsha-at-ic" aria-hidden="true">📚</div>'
        + '<div class="lsha-at-pills"><span>Case Management</span><span>Handouts</span><span>Reference</span></div></div>'
        + '<div class="lsha-at-foot"><a class="lsha-at-open" href="' + E(url) + '" target="_blank" rel="noopener">Open ↗</a></div>';
      grid.appendChild(atlas);
    }else if(atlas && atlas !== grid.lastElementChild){ grid.appendChild(atlas); }
    var cols = String(Math.min(6, grid.children.length));
    if(grid.style.getPropertyValue("--lsha-cols") !== cols) grid.style.setProperty("--lsha-cols", cols);
    sizeCards(main, grid);
  }
}
// the day cards take the height left on a laptop's screen (never below 230px: the page scrolls inside instead)
function sizeCards(main, grid){
  if(window.innerWidth < 1001){ if(grid.style.getPropertyValue("--lsha-cardh")) grid.style.removeProperty("--lsha-cardh"); return; }
  var top = grid.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
  var h = Math.min(460, Math.max(230, Math.floor(main.clientHeight - top - 14)));
  var v = h + "px";
  if(grid.style.getPropertyValue("--lsha-cardh") !== v) grid.style.setProperty("--lsha-cardh", v);
}

var slidesN = {k: null, n: 0};
// the day's overview: Today's focus (the day's theme) and a progress line in the banner
function intro(){
  var obj = document.querySelector(".cf-intro .cf-intro-obj");
  var s = S(), day = (typeof DAYS !== "undefined" && DAYS && s.dayId != null) ? DAYS.find(function(d){ return d.id === s.dayId; }) : null;
  if(obj && day && !obj.querySelector(".lsha-focus") && (day.theme || day.title)){
    var f = document.createElement("div"); f.className = "lsha-focus";
    f.innerHTML = "<small>Today's focus</small><strong>" + E(day.theme || day.title) + "</strong>";
    obj.insertBefore(f, obj.firstChild);
  }
  var ph = document.querySelector(".cf-intro .lesson-card > .cf-intro-phases"), main = document.querySelector("main");
  if(ph && main){
    var nav = document.querySelector(".cf-intro .slide-nav"), room = main.clientHeight - (ph.getBoundingClientRect().top - main.getBoundingClientRect().top) - (nav ? nav.offsetHeight : 56) - 70;
    var hv = window.innerWidth > 900 && window.innerHeight >= 600 ? Math.max(260, Math.floor(room)) + "px" : "none";
    if(ph.style.getPropertyValue("--lsha-introh") !== hv) ph.style.setProperty("--lsha-introh", hv);
  }
  var head = document.querySelector("main .day-head-compact");
  if(head && day){
    var bar = head.querySelector(".lsha-dbar");
    var reached = (s.slideProgress && s.slideProgress[day.id]) || 0;
    // the day's slide count: counted again only when the day, or who is looking, changes (building the slides on every render cost more than all the rest)
    var nk = [day.id, s.isAdmin ? 1 : 0, s.adminPreview ? 1 : 0, s.traineeId || ""].join("|");
    if(slidesN.k !== nk){ var n0 = 0; try{ n0 = typeof buildDaySlides === "function" ? buildDaySlides(day).length : 0; }catch(e){} slidesN = {k: nk, n: n0}; }
    var n = slidesN.n;
    var pct = n > 1 ? Math.max(0, Math.min(100, Math.round(reached / (n - 1) * 100))) : 0;
    if(!bar){ bar = document.createElement("div"); bar.className = "lsha-dbar"; bar.setAttribute("aria-hidden", "true"); bar.innerHTML = "<i></i>"; head.appendChild(bar); }
    var w = pct + "%"; if(bar.firstChild.style.width !== w) bar.firstChild.style.width = w;
  }
}

// a text-only slide: its own numbered points drawn as a step flow
function slide(){
  var w = document.getElementById("lessonSlideWrap");
  if(!w || w.closest(".ctl-page")) return;
  var ol = w.querySelector("ol.cfx-points");
  var on = !!ol && !w.querySelector("img,svg,video,iframe,canvas,picture") && ol.children.length >= 2 && ol.children.length <= 8;
  if(w.classList.contains("lsha-flow") !== on) w.classList.toggle("lsha-flow", on);
  if(!on) return;
  // the connector runs down the centre of the step numbers, from under one number to the next row
  var li = ol.children[0], cs = getComputedStyle(li, "::before"), d = parseFloat(cs.width) || 32;
  var gap = parseFloat(getComputedStyle(ol).rowGap) || 14;
  var vals = { "--lsha-cx": (d / 2) + "px", "--lsha-cb": (d + 4) + "px", "--lsha-gap": gap + "px" };
  Object.keys(vals).forEach(function(k){ if(ol.style.getPropertyValue(k) !== vals[k]) ol.style.setProperty(k, vals[k]); });
}

// JetBrains Mono on the case's figures in the Practice Lab (never in an input or a text box)
var FIG = /\$\d[\d,]*(?:\.\d+)?|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b(?:No\.\s?)?[A-Z]{1,5}(?:-[A-Z0-9]{1,8}){2,}\b|\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b|\b\d+(?:\.\d+)?%/g;
function monoIn(root){
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function(n){
    var p = n.parentNode;
    if(!p || !n.nodeValue || !/\d/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    if(p.closest(".lsha-mono, textarea, input, select, button, [contenteditable], script, style, code, pre")) return NodeFilter.FILTER_REJECT;
    FIG.lastIndex = 0; return FIG.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
  } });
  var list = []; while(walker.nextNode()) list.push(walker.currentNode);
  list.forEach(function(n){
    var t = n.nodeValue, frag = document.createDocumentFragment(), at = 0, m;
    FIG.lastIndex = 0;
    while((m = FIG.exec(t))){
      if(m.index > at) frag.appendChild(document.createTextNode(t.slice(at, m.index)));
      var sp = document.createElement("span"); sp.className = "lsha-mono"; sp.textContent = m[0]; frag.appendChild(sp);
      at = m.index + m[0].length;
    }
    if(at < t.length) frag.appendChild(document.createTextNode(t.slice(at)));
    n.parentNode.replaceChild(frag, n);
  });
}
function lab(){
  var pg = document.querySelector(".ctl-page");
  if(pg) pg.querySelectorAll(".cfx-yc-t, .cfx-steps > li").forEach(monoIn);
}
// …and in the case facts on the Case Profile's header card
function facts(){ document.querySelectorAll(".cf-file-hero .cpx-facts dd").forEach(monoIn); }

// the facilitator's tracking: the summary pills on a Scorecard banner take the status colours (emerald passed,
// amber in progress, coral needs attention), read from the words the pill already shows
function statusOf(t){
  if(/⛔|breach|below|not yet:|missed|overdue|fail/i.test(t)) return "bad";
  var m = /(\d+)\s*\/\s*(\d+)\s*days? passed/i.exec(t);
  if(m) return +m[1] >= +m[2] && +m[2] > 0 ? "ok" : (+m[1] > 0 ? "warn" : "");
  m = /^(\d+)\s+passing/i.exec(t);
  if(m) return +m[1] > 0 ? "ok" : "";
  if(/✓\s*PASS\b/.test(t)) return "ok";
  if(/pending|in progress/i.test(t)) return "warn";
  return "";
}
function tracking(){
  document.querySelectorAll(".scx-banner .ft-banner-right > span").forEach(function(sp){
    var k = statusOf(sp.textContent.trim());
    ["ok", "warn", "bad"].forEach(function(x){ var on = k === x; if(sp.classList.contains("lsha-st-" + x) !== on) sp.classList.toggle("lsha-st-" + x, on); });
  });
}

var busy = false;
function apply(){
  if(busy) return; busy = true;
  try{ topbar(); dashboard(); intro(); slide(); lab(); facts(); tracking(); }
  catch(e){ if(window.console) console.warn("lsh-academy-ui:", e); }
  finally{ busy = false; }
}
var mo = new MutationObserver(function(){ apply(); });
window.lshAcademyUI = { apply: apply };
function start(){
  var root = document.getElementById("app") || document.body;
  mo.observe(root, { childList: true, subtree: true });
  apply();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
window.addEventListener("resize", function(){ barWas = ""; apply(); });
if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ barWas = ""; apply(); });
})();
