/* ============================================================
   🧪 THE PRACTICE LAB, the Case Management / EA-PA way: its own step and its own page, not a slide in the deck.

   Each day runs in two parts, then the check (as the CM course's "ALL of the day's Lessons → ONE 🧪 Practice Lab
   that holds all of its activities → Knowledge Check"):
     🎨 the day's deck (its pages and Quick Checks) → 🧪 Day N Practice Lab (the day's four activities, worked on the
     PD Specialist workstation, js/pd-workstation.js) → ✍️ Knowledge Check.
   · The deck no longer carries a "Skill Builders" slide: its last slide's button is **Next: 🧪 Day N Practice Lab →**
     (until the lab is done, then **Continue to Knowledge Check →**), and the lab's last activity's button is
     **Next: ✍️ Knowledge Check →**. A place saved on the old lab slide moves to the deck's last slide.
   · The Knowledge Check waits for every graded activity of the day's lab (EA/PA's rule; js/pd-routing.js draws the
     checkpoint), each listed with ✓ its score or ▶ Start, which opens the lab on that activity.
   · 🧪 Practice (the top bar) is the Practice Lab page, EA/PA's layout: one card per day, the same height, on one
     screen — the lab, its four activities with their status, its progress, ▶ Open / Continue (🔒 until the day
     opens), and the day's 🛠 Tools for this session once (Call Sim, 🔥 Live Roleplays, LSH CaseWorX, the Email
     Workspace), as CM's Practice page offers them.
   Scores, answers and saved work are untouched: an activity is done when every graded part in it has its first check
   (practiceProgress[<lab>].parts, as js/pd-skillbuilders.js scores them). Loaded after js/pd-practice.js and
   js/pd-canva.js.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof PRACTICE_TOOLS === "undefined") return;
const E = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]));
/* each lab's activities, in order, and the graded parts in each (the keys js/pd-skillbuilders.js scores under;
   .github/scripts/practice-lab.cjs checks them against the labs as drawn). An activity with none is worked in
   another platform (LSH CaseWorX, the Call Sim) and logged there. */
const LABS = {
  pdSetup1: [["Intake Packet Audit", ["flags"]], ["Claims & Actions Today", ["actions"]], ["First Call & Claim Setup Note", ["note"]], ["Client Call & LSH CaseWorX", []]],
  pdCoverage2: [["Which Coverage Pays?", ["sort"]], ["Verify the Coverage", ["verify"]], ["What If?", ["whatif"]], ["Coverage Memo", ["memo"]]],
  pdRental3: [["Rental Math", ["rental"]], ["Who Pays Which Charge?", ["who"]], ["Storage & the Estimate", ["storage", "estimate"]], ["Email the Adjuster", ["email"]]],
  pdTotal4: [["Audit the Valuation", ["audit"]], ["Pick the Comparables", ["comps"]], ["Build the Counter", ["math"]], ["Counter & Negotiate", ["letter"]]],
  pdClose5: [["Mark Up the Release", ["release"]], ["Route the Payment", ["pay"]], ["Close-Out Checklist", ["close"]], ["Closing Note & BI Handoff", ["note"]]]
};
const labOf = dayId => (typeof relatedTools === "function" ? relatedTools(dayId) : []).find(t => LABS[t.id]) || null;
const dayOfLab = id => { const t = PRACTICE_TOOLS.find(x => x.id === id); return t ? parseInt(String(t.relates).replace(/\D/g, ""), 10) : null; };
const fin = v => typeof v === "number" && isFinite(v);
function acts(toolId){
  const p = (state.practiceProgress || {})[toolId] || {}, parts = p.parts || {};
  return (LABS[toolId] || []).map(([label, keys], i) => {
    const ks = keys.map(k => `${toolId}:${k}`), got = ks.filter(k => fin(parts[k]));
    // (⚡ handed in, waiting for its grade: js/pd-auto-grade.js; it counts, so a grader that is down never holds the check)
    const wait = ks.filter(k => !fin(parts[k]) && window.pdAutoGrade && window.pdAutoGrade.handed(k));
    const v = got.length ? Math.round(got.reduce((n, k) => n + parts[k], 0) / got.length) : null;
    return {i, label, graded: ks.length > 0, done: ks.length > 0 && got.length + wait.length === ks.length, wait: wait.length > 0, v};
  });
}
function labLeft(dayId){
  const t = labOf(dayId); if(!t) return {t: null, all: [], left: []};
  const all = acts(t.id).filter(a => a.graded);
  return {t, all, left: all.filter(a => !a.done)};
}
const kcTaken = dayId => { const p = (state.progress || {})[dayId]; return !!(p && (p.done || fin(p.score))); };
function kcHeld(dayId){
  if(state.isAdmin && !state.adminPreview) return false;
  if(state.quizSubmitted || kcTaken(dayId)) return false;
  return labLeft(dayId).left.length > 0;
}
function openLab(toolId, i){
  if(typeof toolState !== "undefined"){ toolState.wizardIndex = i || 0; }
  state.labWizard = {toolId, idx: i || 0};
  try{ sessionStorage.setItem("pd_lab_wizard", JSON.stringify(state.labWizard)); }catch(e){}
  // opened from the Knowledge Check's checkpoint: browser Back returns there (index.html openRouteFromHash)
  try{ if(state.view === "day" && state.dayViewMode === "knowledgeCheck") sessionStorage.setItem("pd_kc_return", JSON.stringify({dayId: state.dayId, toolId}));
    else sessionStorage.removeItem("pd_kc_return"); }catch(e){}
  goto("tool", toolId);
  if(typeof wizardGoTo === "function" && i) setTimeout(() => wizardGoTo(i), 0);
}
function toKC(dayId){
  state.view = "day"; state.dayId = dayId; state.dayViewMode = "knowledgeCheck"; state.quizSubmitted = false;
  if(typeof render === "function") render();
  window.scrollTo({top: 0});
}

/* ---------- 1. the deck no longer carries the lab: lessons → (Trainer Checkpoint) ---------- */
if(typeof window.buildDaySlides === "function"){
  const __build = window.buildDaySlides;
  window.buildDaySlides = function(d){ return __build.apply(this, arguments).filter(s => s && s.type !== "practiceLab"); };
  try{ buildDaySlides = window.buildDaySlides; }catch(e){}
}
// a place saved on the old lab slide (or past it) lands on the deck's last slide
if(typeof window.resumeSlideFor === "function"){
  const __resume = window.resumeSlideFor;
  window.resumeSlideFor = function(dayId){
    const r = __resume.apply(this, arguments), d = DAYS.find(x => x.id === dayId);
    const n = d ? buildDaySlides(d).length : 0;
    return n && typeof r === "number" ? Math.max(0, Math.min(r, n - 1)) : r;
  };
  try{ resumeSlideFor = window.resumeSlideFor; }catch(e){}
}

/* ---------- 2. the deck's last slide → the day's Practice Lab; the lab's last activity → the Knowledge Check ---------- */
const labPending = dayId => { const L = labLeft(dayId); return !!L.t && L.left.length > 0; };
if(typeof window.goToKnowledgeCheckWithInterstitial === "function"){
  const __kc = window.goToKnowledgeCheckWithInterstitial;
  window.goToKnowledgeCheckWithInterstitial = function(){
    if((state.slidePages || 1) > 1 && (state.slidePage || 0) < state.slidePages - 1) return __kc.apply(this, arguments);   // (a slide's next page first)
    const dayId = state.dayId;
    if(state.dayViewMode !== "knowledgeCheck" && labPending(dayId)){ const L = labLeft(dayId); return openLab(L.t.id, L.left[0].i); }
    return __kc.apply(this, arguments);
  };
  try{ goToKnowledgeCheckWithInterstitial = window.goToKnowledgeCheckWithInterstitial; }catch(e){}
}
if(typeof window.renderDaySlideshow === "function"){
  const __show = window.renderDaySlideshow;
  window.renderDaySlideshow = function(d){
    let html = __show.apply(this, arguments);
    if(d && labPending(d.id) && typeof html === "string"){
      html = html.replace(/Continue to Knowledge Check &rarr;|Continue to Knowledge Check →/, `Next: 🧪 Day ${d.id} Practice Lab &rarr;`)
        .replace(/🎉 That's everything for Day (\d+) — the Knowledge Check is the last step to mark this day complete\./,
          `🎉 That's the lessons for Day $1. Next: the 🧪 Day $1 Practice Lab, then the ✍️ Knowledge Check.`);
    }
    return html;
  };
  try{ renderDaySlideshow = window.renderDaySlideshow; }catch(e){}
}
if(typeof window.wizardNavHtml === "function"){
  const __nav = window.wizardNavHtml;
  window.wizardNavHtml = function(i){
    let html = __nav.apply(this, arguments);
    const dayId = typeof toolState !== "undefined" ? toolState.wizardDayId : 0;
    const last = /<button class="btn btn-primary" onclick="returnToLessonCard\(\d+\)">[^<]*<\/button>/;
    if(dayId && LABS[state.toolId] && last.test(html))
      html = `<button class="btn btn-ghost nav-progress" onclick="returnToLessonCard(${dayId})">&larr; Back to Day ${dayId} lessons</button>` +   // the one way back stays on the last activity too
        html.replace(last, `<button class="btn btn-primary" onclick="pdPracticeLab.toKC(${dayId})">Next: ✍️ Day ${dayId} Knowledge Check &rarr;</button>`);
    return html;
  };
  try{ wizardNavHtml = window.wizardNavHtml; }catch(e){}
}
// the lab's own heading names it the way the course does: Day N · 🧪 Practice Lab
const __after = window.afterRender;
if(typeof __after === "function"){
  window.afterRender = function(){
    const r = __after.apply(this, arguments);
    if(state.view === "tool" && LABS[state.toolId]){
      const eb = document.querySelector(".lab-hero .eyebrow");
      if(eb && /Skill Builder/.test(eb.textContent)) eb.textContent = `Day ${dayOfLab(state.toolId)} · 🧪 Practice Lab`;
    }
    document.body.classList.toggle("pxl-on", state.view === "practice");
    return r;
  };
}

/* ---------- 3. 🧪 Practice: the Practice Lab page (EA/PA's layout, one card per day, one screen) ---------- */
function toolsRow(n, locked){
  const plan = (window.pdPracticePlan || {})[n] || {}, view = window.__pdPracticeItem;
  if(!view) return "";
  const items = [].concat(plan.talk || [], plan.do || []).map(it => view(it)).filter(Boolean);
  const seen = new Set(), pills = [];
  items.forEach(v => { const k = v.act; if(seen.has(k)) return; seen.add(k);
    const short = /openTool\('calls'/.test(k) ? "Call Sim" : /openTool\('cms'/.test(k) ? "CaseWorX" : /openTool\('email'/.test(k) ? "Email Workspace" : v.title;   // (a live roleplay's icon is its caller: 🤝 client, 🛡 adjuster, 🔧 body shop, 🚛 tow yard, 🚙 rental / lender)
    // a call's best debrief score shows on its button ("✓ 83%"), not just a tick (QA 2026-12)
    const best = v.doneLabel && (v.doneLabel.match(/(\d+)%/) || [])[1];
    const tip = v.title + (/pxRoleplay/.test(k) ? " · " + v.where : "") + (v.done && v.doneLabel ? " · " + v.doneLabel.replace(/^✓\s*/, "") : "") + (v.desc ? " — " + v.desc : "");
    pills.push(`<button type="button" class="pxl-tool${v.done ? " done" : ""}" ${locked ? "disabled" : `onclick="${E(v.act)}"`} title="${E(tip)}">${E(v.icon)} ${E(short)}${v.done ? (best ? ` ✓ ${E(best)}%` : " ✓") : ""}</button>`); });
  return pills.length ? `<div class="pxl-tools"><b>🛠 Tools for this session</b><div>${pills.join("")}</div></div>` : "";
}
const __hub = window.renderPracticeHub;
/* the Case Management course's Practice page (its 🧪 Practice): a hero with the "Any day" links, Day 1–5 tabs, then the
   picked day: its 🛠 Tools once, and one card per activity, each with its OPEN → (pdPracticeLab.open, as before) */
const PICK = "pd-pxl-day";
function pickDay(){
  const ok = n => (typeof DAYS !== "undefined" ? DAYS : []).some(d => d.id === n);
  if(ok(state.pxlDay)) return state.pxlDay;
  try{ const v = parseInt(localStorage.getItem(PICK), 10); if(ok(v)) return v; }catch(e){}
  const open = d => state.isAdmin || state.adminPreview || typeof dayUnlocked !== "function" || dayUnlocked(d.id);
  const d = (typeof DAYS !== "undefined" ? DAYS : []).find(d => open(d) && labOf(d.id) && labLeft(d.id).left.length) || (DAYS || [])[0];
  return d ? d.id : 1;
}
function setDay(n){ state.pxlDay = n; try{ localStorage.setItem(PICK, String(n)); }catch(e){} render(); }
function panel(d){
  const t = labOf(d.id); if(!t) return "";
  const unlocked = state.isAdmin || state.adminPreview || typeof dayUnlocked !== "function" || dayUnlocked(d.id);
  const a = acts(t.id), graded = a.filter(x => x.graded), done = graded.filter(x => x.done).length;
  const p = (state.practiceProgress || {})[t.id] || {}, started = done > 0 || (p.runs || 0) > 0;
  const pct = graded.length ? Math.round(done / graded.length * 100) : 0;
  const status = !unlocked ? "🔒 Opens with Day " + d.id : done === graded.length && graded.length ? `✓ Completed · ${Math.round(p.bestScore || 0)}%` : started ? `${done} of ${graded.length} done` : "Not started";
  const next = a.find(x => x.graded && !x.done) || a[0];
  const kind = x => x.graded ? "🎯 Graded" : "🗂 CaseWorX · ☎ Call Sim";
  return `<article class="pxl-card pxl-panel${unlocked ? "" : " locked"}" id="pxl-day-${d.id}">
    <header class="pxl-head"><h2><span class="pxl-day">Day ${d.id} ·</span> <span class="pxl-ic">${E(t.icon)}</span>${E(t.title)}</h2>
      <div class="pxl-legend"><span class="pxl-lg g">🎯 Graded</span><span class="pxl-lg w">🗂 Worked in CaseWorX</span><span class="pxl-st">${E(status)}</span></div></header>
    ${toolsRow(d.id, !unlocked)}
    <ol class="pxl-acts">${a.map(x => `<li class="${x.done ? "done" : ""}${x.graded ? " g" : " w"}"><span class="pxl-ak">${d.id}.${x.i + 1} · ${kind(x)}</span><span class="pxl-l">${E(x.label)}</span>
      <em>${x.wait ? "⏳ Grading" : x.done ? "✓ " + x.v + "%" : x.graded ? "Not checked yet" : "Log it in CaseWorX"}</em>
      ${unlocked ? `<button type="button" class="pxl-go" onclick="pdPracticeLab.open('${E(t.id)}',${x.i})" aria-label="Open ${E(x.label)}">Open →</button>` : `<span class="pxl-lock">🔒</span>`}</li>`).join("")}</ol>
    <div class="pxl-foot"><div class="pxl-prog" aria-label="${pct}% done"><i style="width:${pct}%"></i></div>
      ${unlocked ? `<button type="button" class="btn btn-primary pxl-open" onclick="pdPracticeLab.open('${E(t.id)}',${next ? next.i : 0})">${done === graded.length && graded.length ? "↺ Review lab" : started ? "▶ Continue the lab" : "▶ Open the lab"}</button>` : ""}</div>
  </article>`;
}
window.renderPracticeHub = function(){
  const sel = pickDay(), days = (typeof DAYS !== "undefined" ? DAYS : []).filter(d => labOf(d.id));
  const any = `<div class="pxl-any"><b>Any day</b>
    <button type="button" onclick="goto('casedocs')">📁 Claim Documents</button><button type="button" onclick="rpLaunchQuickPractice()">🎲 Quick roleplay call</button>
    <button type="button" onclick="openTool('cms')">🗂 LSH CaseWorX</button><button type="button" onclick="goto('activities')">📋 Activities</button>${typeof __hub === "function" ? `<button type="button" onclick="pdPracticeLab.all()">☰ Every practice item</button>` : ""}</div>`;
  // (its "← 🧪 Practice" is the one way back: the page's "← Back to …" row is not drawn on it, see the style below)
  if(state.pxAll && typeof __hub === "function") return `<div class="pxl-back"><button type="button" class="btn btn-ghost btn-sm" onclick="pdPracticeLab.all(false)">← 🧪 Practice</button></div>` + __hub.apply(this, arguments);
  const tabs = days.map(d => { const L = labLeft(d.id), un = state.isAdmin || state.adminPreview || typeof dayUnlocked !== "function" || dayUnlocked(d.id);
    const fin = L.all.length && !L.left.length;
    return `<button type="button" class="pxl-tab${d.id === sel ? " on" : ""}" onclick="pdPracticeLab.day(${d.id})" aria-pressed="${d.id === sel}"><b>Day ${d.id}${un ? (fin ? " ✓" : "") : " 🔒"}</b><span>${E(d.title)}</span></button>`; }).join("");
  const d = days.find(x => x.id === sel) || days[0];
  const flag = typeof rpAssignedFlag === "function" ? rpAssignedFlag("pxl-assigned") : "";   // 🧑‍🏫 a trainer's assigned call (QA crawl 4 flow)
  return `<section class="pxl-page pxl-cm"><div class="pxl-hero"><div class="pxl-ht"><h1>🧪 Practice</h1>${flag}
      <p class="pxl-sub">The day's Practice Lab on Angela Carter's claim: each activity opens on the PD Specialist workstation.</p></div>${any}</div>
    <nav class="pxl-tabs" aria-label="Day">${tabs}</nav>
    ${d ? panel(d) : ""}</section>`;
};

window.pdPracticeLab = {LABS, acts, labLeft, kcHeld, open: openLab, toKC, day: setDay, pickDay,
  all(on){ state.pxAll = on !== false; render(); }};

const st = document.createElement("style"); st.id = "pd-practice-lab"; st.textContent = `
/* "☰ Every practice item": one way back (its own "← 🧪 Practice"), not a second "← Back to …" above it */
#app > main:has(> .pxl-back) > #navBackSlot{display:none !important;}
.pxl-page{display:flex;flex-direction:column;gap:12px;height:100%;}
body.one-screen #app > main:has(> .pxl-page){display:flex;flex-direction:column;}
body.one-screen #app > main > .pxl-page{height:auto;flex:1 1 auto;min-height:0;}
body.one-screen #app > main:has(> .pxl-page) > :not(.pxl-page){flex:0 0 auto;align-self:flex-start;}
.pxl-hero{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px 20px;padding:14px 20px;border-radius:16px;
  background:linear-gradient(135deg,#1E2340,#2B3157);border-bottom:4px solid #DB8437;color:#fff;}
.pxl-k{margin:0;font:800 13px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#F2A65E;}
.pxl-hero h1{margin:2px 0;font:900 28px/1.15 'Inter',system-ui,sans-serif;color:#fff;}
.pxl-sub{margin:0;font:600 15px/1.45 'Inter',system-ui,sans-serif;color:#E6E8F2;max-width:80ch;}
.pxl-any{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font:800 14px 'Inter',system-ui,sans-serif;color:#E6E8F2;}
.pxl-any button{font:800 13.5px 'Inter',system-ui,sans-serif;padding:6px 12px;border-radius:999px;border:1px solid #5A6080;background:#262B45;color:#fff;cursor:pointer;}
.pxl-any button:hover{background:#343A5C;}
.pxl-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:stretch;flex:1 1 auto;min-height:0;}
.pxl-card{display:flex;flex-direction:column;min-height:0;background:#fff;border:1px solid #DCE0EA;border-radius:16px;overflow:hidden;position:relative;
  box-shadow:0 1px 2px rgba(30,35,64,.06),0 18px 36px -24px rgba(30,35,64,.6);}
.pxl-card::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,#1E2340 0%,#2c3360 35%,#a8692f 80%,#DB8437 100%);}
.pxl-card.locked .pxl-head{background:#EEF0F5;} .pxl-card.locked .pxl-acts li{background:#F4F5F8;color:#3B4160;}
.pxl-head{padding:14px 14px 10px;background:#F6F7FB;border-bottom:1px solid #E3E6EE;min-height:96px;box-sizing:border-box;}
.pxl-day{font:800 12.5px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#A34E14;}
.pxl-head h2{margin:4px 0 2px;display:flex;gap:8px;align-items:flex-start;font:900 18px/1.25 'Inter',system-ui,sans-serif;color:#1E2340;}
.pxl-ic{flex:0 0 auto;} .pxl-dt{margin:0;font:700 13.5px/1.35 'Inter',system-ui,sans-serif;color:#3B4160;}
.pxl-body{display:flex;flex-direction:column;gap:8px;padding:10px 14px 12px;flex:1 1 auto;min-height:0;}
.pxl-desc{margin:0;font:600 14px/1.45 'Inter',system-ui,sans-serif;color:#1E2340;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
.pxl-acts{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;}
.pxl-acts li{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #E3E6EE;border-radius:10px;background:#FBFCFE;font:700 14px/1.3 'Inter',system-ui,sans-serif;color:#1E2340;}
.pxl-acts li.done{background:#EEF8F1;border-color:#C6E6CF;}
.pxl-n{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#1E2340;color:#fff;font-size:13px;font-weight:800;}
.pxl-acts li.done .pxl-n{background:#137333;}
.pxl-l{flex:1 1 auto;min-width:0;} .pxl-acts em{font-style:normal;font-weight:800;color:#137333;white-space:nowrap;font-size:13.5px;}
.pxl-go{flex:0 0 auto;border:0;background:#E8ECF6;color:#1E2340;border-radius:8px;width:28px;height:26px;cursor:pointer;font-size:12px;}
.pxl-go:hover{background:#1E2340;color:#fff;}
.pxl-prog{height:8px;border-radius:999px;background:#E3E6EE;overflow:hidden;} .pxl-prog i{display:block;height:100%;background:linear-gradient(90deg,#1E2340,#DB8437);}
.pxl-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:auto;}
.pxl-st{font:800 13.5px 'Inter',system-ui,sans-serif;color:#2B3147;}
.pxl-open{font-size:15px !important;padding:8px 14px !important;}
.pxl-tools{border-top:1px dashed #D5DAE6;padding-top:8px;}
.pxl-tools b{display:block;font:800 13px 'Inter',system-ui,sans-serif;color:#1E2340;margin:0 0 5px;}
.pxl-tools div{display:flex;flex-wrap:wrap;gap:4px;}
.pxl-tool{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 12.5px/1.25 'Inter',system-ui,sans-serif;padding:4px 9px;border-radius:999px;border:1px solid #C9CFE0;background:#fff;color:#1E2340;cursor:pointer;text-align:left;}
.pxl-tool:hover:not([disabled]){border-color:#1E2340;} .pxl-tool.done{border-color:#B7DFC2;background:#EEF8F1;} .pxl-tool[disabled]{cursor:default;color:#5F6368;}
.pxl-back{margin:0 0 8px;}
/* One Screen: the five labs side by side, whole, on a laptop (1366 × 768) and up; tighter on a short screen */
.pxl-dt{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;}
.pxl-acts li .pxl-l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
@media (max-height:900px){
  .pxl-hero{padding:10px 18px;} .pxl-hero h1{font-size:24px;} .pxl-sub{display:none;}
  .pxl-head{min-height:0;padding:12px 12px 8px;} .pxl-head h2{font-size:16.5px;}
  .pxl-desc{display:none;} .pxl-body{padding:8px 12px 10px;gap:7px;}
  .pxl-acts li{padding:4px 7px;font-size:13.5px;} .pxl-n{width:22px;height:22px;font-size:12px;}
}
@media (max-width:1250px){ .pxl-grid{grid-template-columns:repeat(auto-fill,minmax(240px,1fr));} }

/* ---------- the Case Management layout (.pxl-cm): hero · Day tabs · the picked day's Tools and activity cards ---------- */
.pxl-cm .pxl-hero{align-items:center;padding:12px 20px;}
.pxl-cm .pxl-ht{min-width:0;flex:1 1 360px;}
.pxl-cm .pxl-hero h1{font-size:28px;margin:0;}
.pxl-cm .pxl-any{flex:1 1 100%;justify-content:flex-start;}
.pxl-cm .pxl-any button{font-size:14.5px;padding:8px 14px;}
.pxl-tabs{display:grid;grid-template-columns:repeat(var(--pxl-n,5),minmax(0,1fr));gap:10px;flex:0 0 auto;}
.pxl-tab{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;padding:9px 14px;border-radius:12px;border:1px solid #CBD5E1;background:#fff;color:#1E2340;cursor:pointer;text-align:left;
  box-shadow:0 1px 2px rgba(15,23,42,.06);font-family:'Inter',system-ui,sans-serif;}
.pxl-tab b{font-size:16.5px;font-weight:800;}
.pxl-tab span{font-size:13.5px;font-weight:600;color:#3B4160;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.pxl-tab:hover{border-color:#1E2340;}
.pxl-tab.on{background:#1E2340;border-color:#1E2340;color:#fff;} .pxl-tab.on span{color:#E2E8F0;}
.pxl-cm .pxl-panel{flex:0 1 auto;padding:16px 18px 14px;gap:12px;overflow:visible;}
.pxl-cm .pxl-panel .pxl-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:0;background:none;border:0;min-height:0;}
.pxl-cm .pxl-panel .pxl-head h2{margin:0;font-size:24px;align-items:center;}
.pxl-cm .pxl-panel .pxl-day{font:inherit;letter-spacing:0;text-transform:none;color:#1E2340;}
.pxl-legend{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
.pxl-lg{font:800 13px 'Inter',system-ui,sans-serif;padding:4px 12px;border-radius:999px;border:1px solid;}
.pxl-lg.g{background:#FFF7E6;border-color:#F2C46B;color:#7A4A00;} .pxl-lg.w{background:#EAF6F0;border-color:#9ED3B5;color:#145A32;}
.pxl-cm .pxl-st{font-size:15px;color:#A34E14;margin-left:6px;}
.pxl-cm .pxl-tools{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;border:0;padding:8px 14px;border-radius:12px;background:#1E2340;}
.pxl-cm .pxl-tools b{margin:0;color:#fff;font-size:14px;letter-spacing:.1em;text-transform:uppercase;}
.pxl-cm .pxl-tools div{gap:6px;}
.pxl-cm .pxl-tool{font-size:13.5px;padding:5px 12px;background:#FFF8EE;border-color:#F2C46B;}
.pxl-cm .pxl-acts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
.pxl-cm .pxl-acts li{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;padding:14px 12px 0;border:1px solid #DCE0EA;border-radius:12px;background:#fff;
  overflow:hidden;text-align:center;min-height:150px;box-shadow:0 1px 2px rgba(15,23,42,.06);}
.pxl-cm .pxl-acts li::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:#F59E0B;}
.pxl-cm .pxl-acts li.w::before{background:#10B981;} .pxl-cm .pxl-acts li.done::before{background:#137333;}
.pxl-ak{font:800 12.5px 'Inter',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#A34E14;}
.pxl-acts li.w .pxl-ak{color:#145A32;}
.pxl-cm .pxl-acts li .pxl-l{white-space:normal;overflow:visible;font:800 17.5px/1.3 'Inter',system-ui,sans-serif;color:#1E2340;flex:1 1 auto;}
.pxl-cm .pxl-acts em{font-size:14px;color:#3B4160;} .pxl-cm .pxl-acts li.done em{color:#137333;}
.pxl-cm .pxl-go{align-self:stretch;width:auto;height:auto;margin:6px -12px 0;border-radius:0;padding:10px;font:900 15px 'Inter',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;
  background:linear-gradient(135deg,#F59E0B,#D97706);color:#0F172A;}
.pxl-cm .pxl-go:hover{background:#1E2340;color:#fff;}
.pxl-lock{margin:6px 0 10px;}
.pxl-cm .pxl-foot{display:flex;align-items:center;gap:14px;margin:0;}
.pxl-cm .pxl-prog{flex:1 1 auto;}
@media (max-height:900px){ .pxl-cm .pxl-sub{display:none;} .pxl-cm .pxl-acts li{min-height:128px;} .pxl-cm .pxl-panel{padding:12px 16px;gap:10px;} }
@media (max-width:1100px){ .pxl-cm .pxl-acts{grid-template-columns:repeat(2,minmax(0,1fr));} .pxl-tab span{display:none;} }
@media (max-width:640px){ .pxl-cm .pxl-acts{grid-template-columns:minmax(0,1fr);} .pxl-tabs{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;} .pxl-tab{padding:8px 6px;align-items:center;} .pxl-tab b{font-size:14px;} }
`;
document.head.appendChild(st);
})();
