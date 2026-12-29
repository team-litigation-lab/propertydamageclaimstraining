/* ============================================================
   🏛 THE CASE MANAGEMENT WAY, on the Property Damage track (with js/lsh-academy-ui.js, the CM course's own file)
   ------------------------------------------------------------
   What CM's top bar, dashboard and Practice page do, on this course. Presentation only: no route, hash, storage key,
   API call, grade or score is touched, and every page is still reached (each button keeps its own onclick).
     • Top bar, CM's order (lsh-academy-ui.js): Dashboard · Claim File · Practice · Tools ▾ · Guides ▾ · Scorecard ·
       Switch View · LSH Academy Index. A trainer's 👁 Trainee view and 🛡 Back to Admin view are ONE 👁 Switch View (as
       in CM); in the Trainee view the trainer-only pages (🧭 Orientation, the Facilitator Guide) are not in Guides;
       a trainee is never offered the 🛡 Admin sign-in (trainers come in from the Portal, /?admin=1, as in CM);
       📋 Activities moves from the bar to the 🧪 Practice page's "Any day" row (CM keeps it off the bar too).
     • Dashboard: the hero never shrinks under the bar of day cards (it was cut off at 1366 × 768); CM's 🧰 Know Your
       Tools card beside the scores (it opens 🧰 Tools); and CM's 🧪 Next activity under the day cards: the first
       Practice Lab activity not checked yet, on a day the trainee may open (pdPracticeLab.open, as its ▶ Start).
   window.pdCmAlign
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof state === "undefined") return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);

/* ---------- the top bar ---------- */
function bar(){
  const nav = document.querySelector(".topbar .nav"); if(!nav) return;
  const sw = [...nav.querySelectorAll(":scope > .nav-viewswitch")];
  if(state.adminPreview){
    // one 👁 Switch View, back to the trainer's view
    sw.forEach(b => { if(/setAdminViewMode\('trainee'\)/.test(b.getAttribute("onclick") || "")) b.remove(); });
    const back = nav.querySelector(":scope > .nav-viewswitch");
    if(back && back.textContent !== "👁 Switch View"){ back.textContent = "👁 Switch View"; back.title = "Switch back to the trainer (admin) view"; }
    // the trainer's own pages are not part of what a trainee sees
    nav.querySelectorAll("[onclick=\"goto('orientation')\"], [onclick=\"goto('facilitatorguide')\"]").forEach(b => { b.hidden = true; b.classList.add("pdca-off"); });
  }else if(state.isAdmin){
    sw.forEach(b => { if(b.textContent !== "👁 Switch View"){ b.textContent = "👁 Switch View"; } });
  }else{
    // a trainee: no admin sign-in on the bar
    nav.querySelectorAll(":scope > [onclick=\"openAdmin()\"]").forEach(b => b.remove());
  }
  // 👁 Trainee view's bar is a trainee's plus 👁 Switch View: ten pills, a little tighter, so they stay on one row
  const tb = nav.closest(".topbar"), many = [...nav.children].filter(b => !b.hidden && !b.classList.contains("pdca-off")).length >= 10;
  if(tb && tb.classList.contains("pdca-many") !== many) tb.classList.toggle("pdca-many", many);
  // 📋 Activities lives on the 🧪 Practice page (its "Any day" row)
  nav.querySelectorAll(":scope > [onclick=\"goto('activities')\"]").forEach(b => { b.hidden = true; b.classList.add("pdca-off"); });
  // a Guides menu whose every item is hidden is not shown
  nav.querySelectorAll(":scope > .lsh-grp").forEach(g => { const items = [...g.querySelectorAll("button")].slice(1); const any = items.some(b => !b.hidden);
    if(items.length && g.hidden === any) g.hidden = !any; });
}

/* ---------- the dashboard ---------- */
function knowTools(){
  const dm = document.querySelector("main.main-dash .dash-main"); if(!dm || dm.querySelector(".kt-card")) return;
  const c = document.createElement("div"); c.className = "kt-card pdca-kt";
  c.innerHTML = `<span class="kt-card-ic" aria-hidden="true">🧰</span><div><b>Know Your Tools</b><small>Every tool the course uses: LSH CaseWorX, the Call Sim, the Email Workspace and the claim's documents.</small></div>`
    + `<button type="button" class="btn" onclick="goto('tools')">Start</button>`;
  dm.insertBefore(c, dm.firstChild);
}
function next(){
  const PL = window.pdPracticeLab; if(!PL || typeof PL.labLeft !== "function" || typeof DAYS === "undefined") return null;
  for(const d of DAYS){
    if(!(state.isAdmin || typeof dayUnlocked !== "function" || dayUnlocked(d.id))) continue;
    const L = PL.labLeft(d.id); if(!L.t || !L.left.length) continue;
    const x = L.left[0]; return {dayId: d.id, tool: L.t.id, i: x.i, title: x.label};
  }
  return null;
}
function go(){ const n = next(); if(n) window.pdPracticeLab.open(n.tool, n.i); }
function nextFoot(){
  if(state.view !== "dashboard") return;
  const main = document.querySelector("#app main.main-dash"), grid = main && main.querySelector(".dash-main .module-grid"); if(!grid) return;
  const n = next();
  let r = main.querySelector(".cm-next-foot");
  if(!r){ r = document.createElement("div"); r.className = "cm-next-foot"; grid.after(r); }
  // 🧑‍🏫 a trainer's assigned call: its own line over the row, so its name reads whole (QA crawl 4 flow; index.html
  // rpAssignedFlag, gone once it's done)
  const fl = typeof rpAssignedFlag === "function" ? rpAssignedFlag("cm-assigned") : "";
  let ar = main.querySelector(".cm-assigned-row");
  if(!fl){ if(ar) ar.remove(); }
  else{
    if(!ar){ ar = document.createElement("div"); ar.className = "cm-assigned-row"; r.before(ar); }
    if(ar.innerHTML !== fl) ar.innerHTML = fl;
  }
  const old = r.querySelector(".cm-next-btn");
  if(!n){ if(old) old.remove(); }
  else{
    const html = `🧪 Next activity<span>Day ${n.dayId}: ${E(n.title)}</span>`;
    if(old){ if(old.innerHTML !== html) old.innerHTML = html; }
    else{
      const b = document.createElement("button"); b.type = "button"; b.className = "dash-resume-btn cm-next-btn"; b.title = "Open your next unfinished Practice Lab activity";
      b.innerHTML = html; b.onclick = go; r.insertBefore(b, r.firstChild);
    }
    const b = r.querySelector(".cm-next-btn"), t = `Open your next unfinished Practice Lab activity: Day ${n.dayId}, ${n.title}`; if(b.title !== t) b.title = t;
  }
  // the 🎓 Certificate line and the 💬 feedback card join the row (the same elements, moved: their own buttons go with
  // them), so the day cards keep their room and the dashboard stays one screen
  const cert = main.querySelector(".dash-main > .bottom-actions");
  if(cert && cert.parentNode !== r) r.appendChild(cert);
  const res = r.querySelector(".resume-btn"); if(res){ const t = res.textContent.replace(/\s+/g, " ").trim(); if(res.title !== t) res.title = t; }
  const below = main.querySelector(".dash-main > .lsha-below");
  if(below){ [...below.querySelectorAll(":scope > .tfb-dash")].forEach(x => { r.appendChild(x); const sub = x.querySelector(":scope > .sub"); if(sub && !x.title) x.title = sub.textContent.trim(); });
    if(!below.children.length) below.remove(); }
  if(!r.children.length) r.remove();
}
/* a trainee's dashboard (the ranking, 💬 Your feedback, the Competency Profile) fits one screen at 1366 × 768 too: the
   Competency Profile goes beside 🧰 Know Your Tools (a row) in the strip's left column, the ranking's formula moves to
   its tooltip, and the graded-calls / simulators tiles are one slim row under the scores */
function compact(){
  if(state.view !== "dashboard") return;
  const dm = document.querySelector("#app main.main-dash .dash-main"), util = dm && dm.querySelector(".lsha-strip > .lsha-util");
  if(!util) return;
  const comp = dm.querySelector(":scope > .comp-strip");
  if(comp && comp.parentNode !== util) util.appendChild(comp);
  const empty = util.querySelector(".comp-strip-empty");
  if(empty && empty.title !== empty.textContent.trim()) empty.title = empty.textContent.trim();
  const rank = dm.querySelector(".rank-card"), f = rank && rank.querySelector(":scope > .sub");
  if(f){ const t = "My Scorecard · " + f.textContent.trim(); if(rank.title !== t) rank.title = t; }
  const ex = [...dm.querySelectorAll(".lsha-strip .dash-side .lsha-extra:not(.tfb-dash)")].sort((a, b) => (+a.style.order || 0) - (+b.style.order || 0));
  ex.forEach((c, i) => { const l = c.querySelector(".lbl"); if(l && !c.title) c.title = l.textContent.trim();
    const rest = ex.length === 2 && i === 0; if(c.classList.contains("pdca-rest") !== rest) c.classList.toggle("pdca-rest", rest); });
}

/* ---------- the day's first page: CM's 📋 Training Agenda (one screen) ----------
   What the page says is the same (the day, its objective, its topics, its Practice Lab and its Knowledge Check, the
   ungraded warm-up), laid out as CM's agenda: Part 1 · the lessons as numbered rows, Part 2 · the daily loop
   (🧪 Practice Lab → ✍️ Knowledge Check). Start Day N → and ← Dashboard are the same buttons. */
if(typeof window.renderDayIntro === "function"){
  const __intro = window.renderDayIntro;
  window.renderDayIntro = function(d){
    if(!d || !Array.isArray(d.lessons)) return __intro.apply(this, arguments);
    const PL = window.pdPracticeLab, L = PL && PL.labLeft ? PL.labLeft(d.id) : {t: null, all: []}, t = L.t || (typeof relatedTools === "function" ? relatedTools(d.id)[0] : null);
    const nActs = t && PL && PL.LABS && PL.LABS[t.id] ? PL.LABS[t.id].length : 0;
    // (how many of them are graded, as the Knowledge Check's checkpoint counts them — QA crawl 4 flow: "4 activities" here,
    // "0 of 3 done" there)
    const nGraded = (L.all || []).length, actsTxt = nActs ? `${nActs} activities${nGraded && nGraded < nActs ? ` (${nGraded} graded)` : ""}` : "";
    const warm = (d.quickChecks || []).slice(0, 2);
    const rows = d.lessons.map((l, i) => `<li><span class="pda-n">${String(i + 1).padStart(2, "0")}</span><span class="pda-t">${E(l.h)}</span></li>`).join("");
    const k = d.lessons.length + 1;
    return `<div class="lesson-stage day-intro pda-agenda">
      <div class="lesson-slide"><div class="card lesson-card">
        <div class="pda-h"><h2>📋 Training Agenda</h2><div class="pda-band">Property Damage Claims Training · Day ${d.id} of ${DAYS.length}</div></div>
        <div class="pda-theme"><b>${E(d.title)}</b><p>${E(d.objective || d.theme || "")}</p></div>
        <div class="pda-part"><b>Part 1 · 📚 Lessons</b><span>${d.lessons.length} topics, then the deck's Quick Checks</span></div>
        <ol class="pda-rows">${rows}</ol>
        <div class="pda-part"><b>Part 2 · 🔁 The daily loop</b><span>then the day is done</span></div>
        <ol class="pda-loop"><li><span class="pda-n">${String(k).padStart(2, "0")}</span><span class="pda-t">🧪 Practice Lab${t ? `: ${E(t.title)}` : ""}${actsTxt ? ` <small>· ${actsTxt}</small>` : ""}</span></li>
          <li><span class="pda-n">${String(k + 1).padStart(2, "0")}</span><span class="pda-t">✍️ Knowledge Check <small>· ${(d.quiz || []).length} questions · 70% to pass</small></span></li>
          ${warm.length && typeof warmupQuestionHtml === "function" ? `<li class="pda-wli"><details class="di-warm pda-warm"><summary>🧠 Warm-up <small>· ${warm.length} ungraded questions</small></summary>
          <div class="pda-wpop">${warm.map((q, i) => warmupQuestionHtml(d.id, q, i)).join("")}</div></details></li>` : ""}</ol>
      </div></div>
      <div class="slide-nav"><button class="btn btn-ghost" onclick="goto('dashboard')">← Dashboard</button><span class="slide-counter">Training Agenda</span><button class="btn btn-primary" onclick="startDayFromIntro(${d.id})">Start Day ${d.id} →</button></div>
    </div>`;
  };
  try{ renderDayIntro = window.renderDayIntro; }catch(e){}
}

function apply(){ try{ bar(); knowTools(); nextFoot(); compact(); }catch(e){ if(window.console) console.warn("pd-cm-align:", e); } }
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = function(){ const r = __after.apply(this, arguments); apply(); return r; };
}
// the bar is also repainted by other files after a render (the Guides menu, 🎓 LSH Academy Index): once more when they settle
const mo = new MutationObserver(() => { mo.disconnect(); apply(); watch(); });
function watch(){ const tb = document.querySelector(".topbar"); if(tb) mo.observe(tb, {childList: true, subtree: true}); else setTimeout(watch, 300); }
// the dashboard's own blocks (the scores, 💬 feedback, the Competency Profile) are put in place by other files after a
// render, some a moment later (the cohort ranking): the dashboard's rows are laid out again once they settle
let dashPending = 0;
const dashMo = new MutationObserver(() => { if(state.view === "dashboard" && !dashPending) dashPending = requestAnimationFrame(() => { dashPending = 0; try{ nextFoot(); compact(); }catch(e){} }); });
function watchDash(){ const app = document.getElementById("app"); if(app) dashMo.observe(app, {childList: true, subtree: true}); else setTimeout(watchDash, 300); }
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { apply(); watch(); watchDash(); }); else { apply(); watch(); watchDash(); }

const X = ":not(#pdca):not(.pdca1):not(.pdca2):not(.pdca3):not(.pdca4)", XXX = X + X + X;
const st = document.createElement("style"); st.id = "pd-cm-align"; st.textContent = `
html body .topbar .nav .pdca-off{display:none !important;}
/* CM's order (lsh-academy-ui.js) for this course's own Scorecard button (it opens through openScorecards()) */
html body .topbar .nav > .nav-scorecard{order:7;}
/* the hero keeps its height (the dashboard's column used to squeeze it to a sliver), as CM's: the mark, the eyebrow and the title */
html body main.main-dash > .dash-top${XXX}{flex:0 0 auto !important;}
@media(min-width:1001px){
  html body main.main-dash .dash-top .step-timeline${XXX}{display:none !important;}
  html body main.main-dash .dash-top .dash-hero-text > p:not(.eyebrow)${XXX}{display:none !important;}
}
/* the deck's dock is white in CM's layout (lsh-academy-ui.js): its step counter reads in navy on it */
html body .lesson-stage .slide-nav .slide-counter${XXX}, html body .lesson-stage .slide-nav .step-pick${XXX}{color:#1E293B !important;background:#F1F5F9 !important;border-color:#CBD5E1 !important;}
/* 📋 the Training Agenda (CM's first slide of a day) */
html body .pda-agenda .lesson-card${XXX}{display:flex;flex-direction:column;gap:8px;padding:14px 20px !important;text-align:left;}
html body .pda-agenda .pda-h{display:flex;align-items:center;gap:14px;}
html body .pda-agenda .pda-h h2${XXX}{flex:0 0 auto;margin:0;font:800 26px/1.2 'Plus Jakarta Sans','Inter',sans-serif !important;color:#0F172A !important;text-align:left;border-left:5px solid #F59E0B;padding-left:12px;}
html body .pda-agenda .pda-band{flex:1 1 auto;background:#1E293B;color:#fff;border-bottom:3px solid #F59E0B;border-radius:10px;padding:7px 14px;text-align:center;font:800 15px 'Plus Jakarta Sans','Inter',sans-serif;letter-spacing:.06em;text-transform:uppercase;}
html body .pda-agenda .pda-theme{background:#FFFBF2;border:2px solid #F2C46B;border-radius:12px;padding:8px 16px;}
html body .pda-agenda .pda-theme b{display:block;text-align:center;font:800 15px 'Plus Jakarta Sans','Inter',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#B45309;}
html body .pda-agenda .pda-theme p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:4px 0 0;font:700 16px/1.45 'League Spartan','Inter',sans-serif;color:#0F172A;}
html body .pda-agenda .pda-part{display:flex;align-items:baseline;justify-content:center;gap:12px;border-bottom:1px solid #CBD5E1;padding:2px 0 4px;}
html body .pda-agenda .pda-part b{font:800 17px 'Plus Jakarta Sans','Inter',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#0F172A;}
html body .pda-agenda .pda-part span{font:700 14px 'Plus Jakarta Sans','Inter',sans-serif;color:#475569;}
html body .pda-agenda ol{list-style:none;margin:0;padding:0;display:grid;gap:8px;}
html body .pda-agenda .pda-rows{grid-template-columns:repeat(4,minmax(0,1fr));}
html body .pda-agenda .pda-loop{grid-template-columns:repeat(var(--pda-k,3),minmax(0,1fr));max-width:none;margin:0 auto;width:100%;}
html body .pda-agenda ol li::before, html body .pda-agenda ol li::after{content:none !important;display:none !important;}
html body .pda-agenda .pda-rows .pda-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
html body .pda-agenda ol li${XXX}{margin:0 !important;}
html body .pda-agenda ol li{display:flex;align-items:center;gap:10px;min-width:0;padding:6px 10px;border-radius:12px;background:#1E293B;border:1px solid #334155;color:#fff;}
html body .pda-agenda .pda-n{flex:0 0 auto;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#F59E0B;color:#0F172A;font:800 13px 'JetBrains Mono',ui-monospace,monospace;}
html body .pda-agenda .pda-t{font:800 15px/1.25 'League Spartan','Inter',sans-serif;color:#fff;min-width:0;}
html body .pda-agenda .pda-t small{font-weight:600;color:#CBD5E1;}
html body .pda-agenda .pda-loop li.pda-wli{background:#FFFBF2;border:1px dashed #F2C46B;position:relative;}
html body .pda-agenda .pda-warm{margin:0;border:0;padding:0;background:none;width:100%;}
html body .pda-agenda .pda-warm summary{cursor:pointer;font:800 15px 'League Spartan','Inter',sans-serif;color:#0F172A;list-style:none;}
html body .pda-agenda .pda-warm summary small{font-weight:600;color:#475569;}
html body .pda-agenda .pda-wpop{position:absolute;right:0;bottom:calc(100% + 8px);width:min(620px,90vw);max-height:60vh;overflow:auto;z-index:5;background:#fff;border:1px solid #CBD5E1;border-top:3px solid #F59E0B;border-radius:12px;padding:10px 14px;box-shadow:0 18px 40px -16px rgba(15,23,42,.45);}
@media(max-height:820px){ html body .pda-agenda .lesson-card${XXX}{gap:6px;padding:10px 18px !important;} html body .pda-agenda .pda-h h2${XXX}{font-size:22px !important;}
  html body .pda-agenda ol li{padding:3px 10px;} html body .pda-agenda ol{gap:6px;} html body .pda-agenda .pda-n{width:26px;height:26px;} html body .pda-agenda .pda-t{font-size:14px;}
  html body .pda-agenda .pda-theme{padding:6px 14px;} html body .pda-agenda .pda-theme p{font-size:15px;margin-top:2px;} html body .pda-agenda .pda-part{padding:0 0 2px;} html body .pda-agenda .pda-band{padding:5px 12px;} }
@media(max-width:1100px){ html body .pda-agenda .pda-rows{grid-template-columns:repeat(2,minmax(0,1fr));} }
@media(max-width:640px){ html body .pda-agenda .pda-rows, html body .pda-agenda .pda-loop{grid-template-columns:minmax(0,1fr);} }
/* the hero's title in white, its sparkles gold (CM's) */
html body .dash-hero h1 .hl${XXX}, html body .dash-hero h1${XXX}{color:#FFFFFF !important;-webkit-text-fill-color:#FFFFFF !important;background:none !important;}
/* 🧪 Next activity: under the day cards, centred (CM's row) */
html body .dash-main > .cm-next-foot${XXX}{display:flex;justify-content:center;padding:8px 0 0;flex:0 0 auto;order:2 !important;}
html body main.main-dash .dash-main:has(> .cm-next-foot) > .module-grid${XXX}{grid-auto-rows:minmax(max(230px, calc(var(--lsha-cardh,280px) - 52px)),auto) !important;}
html body .dash-main > .cm-next-foot${XXX}{align-items:center;gap:12px;flex-wrap:wrap;}
html body .dash-main > .cm-next-foot > .bottom-actions${XXX}{margin:0 !important;padding:0 !important;}
/* on a computer the day cards take the height that is left (the strip above, the rows under them), never less than 220px */
@media(min-width:1001px){
  html body main.main-dash .dash-main${XXX}{display:flex !important;flex-direction:column !important;min-height:0;}
  html body main.main-dash .dash-main > .module-grid${XXX}${X}{flex:1 1 0 !important;min-height:220px !important;max-height:460px;grid-auto-rows:minmax(0,1fr) !important;}
  html body main.main-dash .dash-main > .module-grid > .module-card.mc-clean${XXX}${X}{min-height:0 !important;height:auto !important;}
}
/* ten pills on the bar (👁 Trainee view): tighter, on one row */
@media(min-width:1001px) and (max-width:1599px){
  html body .topbar.pdca-many .nav${XXX}{gap:3px !important;flex-wrap:nowrap !important;}
  html body .topbar.pdca-many .nav > button${XXX}, html body .topbar.pdca-many .nav > .nav-tools > button${XXX}, html body .topbar.pdca-many .nav > .lsh-grp > button${XXX}{padding-left:8px !important;padding-right:8px !important;font-size:12.5px !important;}
}
/* the theme under a day's icon drops a line at a time as its card gets shorter, so a line is never cut in half */
@container (max-height:170px){ html body .dash-main .module-card.mc-clean .module-theme${XXX}${X}{-webkit-line-clamp:2 !important;} }
@container (max-height:136px){ html body .dash-main .module-card.mc-clean .module-theme${XXX}${X}{-webkit-line-clamp:1 !important;} }
/* (a day with a three-line title keeps its topic line: the icon shrinks, then goes, before the line does — QA crawl 3,
   Day 2 and Day 5 showed no topics) */
@container (max-height:100px){ html body .dash-main .module-card.mc-clean .module-icon${XXX}${X}{font-size:22px !important;} html body .dash-main .module-card.mc-clean .module-theme${XXX}${X}{display:-webkit-box !important;-webkit-box-orient:vertical;overflow:hidden;-webkit-line-clamp:1 !important;} }
@container (max-height:64px){ html body .dash-main .module-card.mc-clean .module-icon${XXX}${X}{display:none !important;} }
@container (max-height:30px){ html body .dash-main .module-card.mc-clean .module-theme${XXX}${X}{display:none !important;} }
/* the row under the day cards: 🧪 Next activity · 🎓 Certificate · 💬 feedback, one line on a computer */
html body .dash-main > .cm-assigned-row${XXX}{display:flex;justify-content:center;padding:8px 0 0;flex:0 0 auto;order:2 !important;min-width:0;}
html body .dash-main > .cm-next-foot > .tfb-dash${XXX}{margin:0 !important;display:flex !important;flex-direction:row !important;align-items:center !important;gap:10px !important;flex:0 1 auto;min-width:0;
  padding:6px 12px !important;background:#FFFFFF !important;border:1px solid #E2E8F0 !important;border-top:3px solid #F59E0B !important;border-radius:14px !important;box-shadow:0 6px 16px -10px rgba(15,23,42,.35) !important;}
html body .dash-main > .cm-next-foot > .tfb-dash .lbl${XXX}{margin:0 !important;white-space:nowrap;font-size:12px !important;font-weight:800 !important;letter-spacing:.08em !important;text-transform:uppercase;color:#0F172A !important;}
html body .dash-main > .cm-next-foot > .tfb-dash > .sub${XXX}{display:none !important;}
html body .dash-main > .cm-next-foot > .tfb-dash .tfb-dash-stars${XXX}{margin:0 !important;white-space:nowrap;}
html body .dash-main > .cm-next-foot > .tfb-dash .tfb-dash-stars button{color:#D97706 !important;font-size:17px !important;}
html body .dash-main > .cm-next-foot > .tfb-dash .tfb-dash-actions${XXX}{display:flex;gap:6px;margin:0 !important;}
html body .dash-main > .cm-next-foot > .tfb-dash .btn${XXX}{white-space:nowrap;padding:5px 12px !important;font-size:13px !important;margin:0 !important;}
@media(min-width:1001px){
  html body .dash-main > .cm-next-foot${XXX}{flex-wrap:nowrap !important;}
  /* each button keeps its name whole; what it points at (the activity, the page to resume) ends in "…" when the row is full */
  html body .dash-main > .cm-next-foot > .cm-next-btn${XXX}, html body .dash-main > .cm-next-foot .resume-btn${XXX}{flex:0 1 auto;min-width:0;white-space:nowrap !important;display:inline-flex !important;align-items:center;gap:6px;}
  html body .dash-main > .cm-next-foot > .cm-next-btn span${XXX}, html body .dash-main > .cm-next-foot .resume-btn span${XXX}{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
  html body .dash-main > .cm-next-foot > .bottom-actions${XXX}{flex:0 1 auto;min-width:0;display:flex !important;flex-wrap:nowrap !important;align-items:center;gap:10px;}
  html body .dash-main > .cm-next-foot > .bottom-actions > *${XXX}{margin:0 !important;}
  html body .dash-main > .cm-next-foot > .bottom-actions > .cert-hero-locked${XXX}{flex:0 0 auto;}
  html body .dash-main > .cm-next-foot > .tfb-dash${XXX}{flex:0 0 auto;}
}
/* a phone: 💬 Your feedback wraps inside its card (QA crawl 4 flow: at 390 px "Write feedback" ran 15px past it) */
@media(max-width:700px){
  html body .dash-main > .cm-next-foot > .tfb-dash${XXX}{flex-wrap:wrap !important;max-width:100%;box-sizing:border-box;}
  html body .dash-main > .cm-next-foot > .tfb-dash .tfb-dash-actions${XXX}{flex-wrap:wrap;min-width:0;max-width:100%;}
  html body .dash-main > .cm-next-foot > .tfb-dash .tfb-dash-actions .btn${XXX}{white-space:normal;}
}
/* with ▶ Resume in the row too, the stars wait inside ✍ Write feedback (a narrower screen) */
@media(max-width:1600px){ html body .dash-main > .cm-next-foot:has(.resume-btn) > .tfb-dash .tfb-dash-stars${XXX}{display:none !important;} }
/* a trainee's strip: 🧰 Know Your Tools as a row, the Competency Profile under it (4 × 2), beside the scores */
html body .lsha-strip > .lsha-util:has(> .comp-strip)${XXX}{display:flex !important;flex-direction:column;gap:8px;}
@media(min-width:1001px){
html body .lsha-util:has(> .comp-strip) > .kt-card.lsha-ucard${XXX}${X}{flex:0 0 auto;flex-direction:row !important;align-items:center !important;gap:12px !important;padding:8px 12px !important;}
html body .lsha-util:has(> .comp-strip) > .kt-card.lsha-ucard > div${XXX}{flex:1 1 auto;flex-direction:row !important;align-items:center !important;gap:10px !important;}
html body .lsha-util:has(> .comp-strip) > .kt-card.lsha-ucard > div > b${XXX}{flex:0 0 auto;white-space:nowrap;}
html body .lsha-util:has(> .comp-strip) > .kt-card.lsha-ucard > div > small${XXX}{font-size:12.5px !important;line-height:1.35 !important;}
html body .lsha-util:has(> .comp-strip) > .kt-card.lsha-ucard > .btn${XXX}${X}{flex:0 0 auto;width:auto !important;padding:7px 18px !important;}
}
html body .lsha-util > .comp-strip${XXX}{flex:1 1 auto;margin:0 !important;padding:8px 12px !important;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;row-gap:6px;align-content:start;
  background:#0F172A !important;border:1px solid rgba(245,158,11,.30) !important;border-radius:16px !important;box-shadow:none !important;}
html body .lsha-util > .comp-strip > .comp-strip-head${XXX}{grid-column:1 / -1;margin:0 !important;flex-wrap:nowrap;align-items:baseline;}
html body .lsha-util > .comp-strip:has(> .comp-strip-empty) > .comp-strip-head${XXX}{grid-column:1;}
html body .lsha-util > .comp-strip:has(> .comp-strip-empty) > .comp-strip-head > span${XXX}{display:none;}
html body .lsha-util > .comp-strip > .comp-strip-head h3${XXX}{white-space:nowrap;font-size:12px !important;}
html body .lsha-util > .comp-strip > .comp-strip-head > span${XXX}{font-size:11px !important;white-space:nowrap;}
html body .lsha-util > .comp-strip > .comp-strip-empty${XXX}{grid-column:2;margin:0 !important;font-size:11.5px !important;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
html body .lsha-util > .comp-strip > .comp-strip-grid${XXX}{grid-column:1 / -1;grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:6px 12px !important;}
html body .lsha-util > .comp-strip .comp-cell-top${XXX}{font-size:11px !important;line-height:1.25 !important;min-height:0 !important;}
html body .lsha-util > .comp-strip .comp-track${XXX}{height:5px !important;margin-top:3px !important;}
@media(max-width:760px){ html body .lsha-util > .comp-strip > .comp-strip-grid${XXX}{grid-template-columns:repeat(2,minmax(0,1fr)) !important;} }
/* the ranking tile: its formula in the tooltip, the names on one line each, a little wider than the other scores */
@media(min-width:1001px){
  html body .lsha-strip .dash-side:has(> .dash-side-inner > .rank-card.lsha-kpi):not(.lsha-few)${XXX}${X}{grid-template-columns:repeat(4,minmax(0,1fr)) minmax(0,1.55fr) !important;}
}
html body .lsha-strip .dash-side .rank-card.lsha-kpi > .sub${XXX}${X}{display:none !important;}
html body .lsha-strip .dash-side .rank-card.lsha-kpi .lbl${XXX}${X}{white-space:normal !important;overflow:hidden !important;display:-webkit-box !important;-webkit-line-clamp:2;-webkit-box-orient:vertical;letter-spacing:.03em !important;}
html body .lsha-strip .dash-side .rank-card .rank-list${XXX}{margin:4px 0 0 !important;}
html body .lsha-strip .dash-side .rank-card .rank-list li${XXX}{padding:1px 4px !important;font-size:11.5px !important;gap:5px !important;line-height:1.35;}
html body .lsha-strip .dash-side .rank-card .rank-list li .rk${XXX}{width:18px !important;font-size:12px !important;flex:0 0 auto;}
/* the graded calls / simulators tiles: one slim line each under the scores (the first, the longer, a little wider) */
html body .lsha-strip .dash-side .lsha-extra:not(.tfb-dash):not(.lsha-wide)${XXX}${X}{grid-column:span 2 !important;}
html body .lsha-strip .dash-side .lsha-extra.pdca-rest:not(.tfb-dash):not(.lsha-wide)${XXX}${X}{grid-column:span 3 !important;}
html body .lsha-strip .dash-side .lsha-extra:not(.tfb-dash)${XXX}${X}{align-items:center !important;padding:5px 10px !important;min-width:0;}
html body .lsha-strip .dash-side .lsha-extra:not(.tfb-dash) .lbl${XXX}${X}{white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;}
html body .cm-next-btn${X}{display:inline-flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:8px 20px;font:800 15px 'Plus Jakarta Sans','Inter',sans-serif;cursor:pointer;
  background:linear-gradient(135deg,#F6CD6A,#E9A93A) !important;color:#0F172A !important;box-shadow:0 6px 16px -8px rgba(245,158,11,.7);}
html body .cm-next-btn span{font-weight:600;font-size:14px;color:#1E293B;}
html body .cm-next-btn span::before{content:"· ";}
`;
document.head.appendChild(st);
window.pdCmAlign = {apply, next, go};
})();
