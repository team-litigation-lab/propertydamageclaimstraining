/* ============================================================
   🧭 THE PRACTICE LAB ACTIVITY, THE LSH ACADEMY LAYOUT (as the Settlement & Liens track draws it).
   On a laptop or larger, a day's Practice Lab (view "tool" for a lab in js/pd-practice-lab.js) reads:
     · a breadcrumb row: ← Back to the Practice Lab · PRACTICE LAB · DAY n · ACTIVITY i OF 4 · its name · Return to Day n;
     · DAY n'S ACTIVITIES on the left: the day's four activities, each with its status (✓ its score, ⏳ handed in,
       In progress, Not started, or "Logged in LSH CaseWorX" for one worked there), the open one lit, and 🧪 Every
       activity (the Practice Lab page), then 🗂 Today in CaseWorX: the day's update to the trainee's assigned
       LSH CaseWorX case file (js/pd-caseworx-cases.js);
     · the activity on the right: the lab's title bar (with 💾 Save and Return to Progress), the 🖥 workstation and
       its activity bar, as before.
   The left list takes the place of the row of activity tabs; a click on it is the tab's own wizardGoTo(i). Phones and
   small windows keep the tabs and the scrolling page. Presentation only: no route, handler, key or score changes.
   Loaded after js/pd-practice-lab.js, js/pd-workstation.js and js/pd-pager.js. window.pdLabLayout: {paint}.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof document === "undefined") return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const big = () => innerWidth >= 1001 && innerHeight >= 480;
const lab = () => window.pdPracticeLab && typeof state !== "undefined" && state.view === "tool" && pdPracticeLab.LABS[state.toolId] ? state.toolId : null;
const dayOf = id => { const t = (typeof PRACTICE_TOOLS !== "undefined" ? PRACTICE_TOOLS : []).find(x => x.id === id); return t ? parseInt(String(t.relates).replace(/\D/g, ""), 10) : null; };
const cur = () => { const tabs = [...document.querySelectorAll("#toolBody .wizard-tab")]; const i = tabs.findIndex(t => t.classList.contains("active")); return i >= 0 ? i : ((typeof toolState !== "undefined" && toolState.wizardIndex) || 0); };
function status(a, open){
  if(a.done && a.v != null) return {t: `✓ Scored ${a.v}`, c: "done"};
  if(a.wait) return {t: "⏳ Handed in · grading", c: "wait"};
  if(!a.graded) return {t: "Work it in LSH CaseWorX, then log it", c: "tool"};
  return open ? {t: "In progress", c: "on"} : {t: "Not started", c: ""};
}
function off(){
  document.body.classList.remove("pdl-on");
  const w = document.querySelector("#app > main > .pdl-body");
  if(w){ const col = w.querySelector(".pdl-main"); if(col) w.before(...col.childNodes); w.remove(); }   // the activity back in place
  document.querySelectorAll(".pdl-top").forEach(n => n.remove());
}
let busy = false;
function paint(){
  if(busy) return;
  const id = lab(), m = document.querySelector("#app > main");
  if(!id || !m || !big() || !document.querySelector("#toolBody .wizard-tab")){ off(); return; }
  busy = true;
  try{
    const d = dayOf(id), acts = pdPracticeLab.acts(id), i = Math.min(cur(), acts.length - 1), a = acts[i] || {label: ""};
    document.body.classList.add("pdl-on");
    const top = `<button type="button" class="pdl-pill" onclick="goto('practice')">← Back to the Practice Lab</button>
      <nav class="pdl-crumb" aria-label="Breadcrumb"><span>Practice Lab</span><span>Day ${d}</span><span>Activity ${i + 1} of ${acts.length}</span><b>${E(a.label)}</b></nav>
      <button type="button" class="pdl-pill" onclick="goto('day',${d})">Return to Day ${d}</button>`;
    const side = `<h3>Day ${d}'s Activities</h3><ol class="pdl-list">${acts.map((x, j) => { const on = j === i, s = status(x, on);
        return `<li><button type="button" class="pdl-item${on ? " on" : ""}${s.c === "done" && !on ? " done" : ""}"${on ? ' aria-current="step"' : ` onclick="wizardGoTo(${j})"`}>
          <span class="pdl-n">${s.c === "done" && !on ? "✓" : j + 1}</span><span class="pdl-t"><b>${E(x.label)}</b><small class="pdl-s ${s.c}">${E(s.t)}</small></span></button></li>`; }).join("")}</ol>
      <button type="button" class="pdl-all" onclick="goto('practice')">🧪 Every activity</button>${window.pdCaseworx ? pdCaseworx.sideHtml(id) : ""}`;
    let t = m.querySelector(":scope > .pdl-top"); if(!t){ t = document.createElement("div"); t.className = "pdl-top"; m.prepend(t); }
    if(t.innerHTML !== top) t.innerHTML = top;
    // the day's list beside the activity: the page's own blocks (title bar, workstation) move, as they are, into the right column
    let w = m.querySelector(":scope > .pdl-body");
    if(!w){ w = document.createElement("div"); w.className = "pdl-body";
      w.innerHTML = `<aside class="pdl-side"></aside><div class="pdl-main"></div>`; t.after(w); }
    const col = w.querySelector(".pdl-main");
    [...m.children].filter(n => n !== t && n !== w && !n.classList.contains("pg-spacer")).forEach(n => col.appendChild(n));
    const s = w.querySelector(".pdl-side"); s.setAttribute("aria-label", `Day ${d}'s activities`);
    if(s.innerHTML !== side) s.innerHTML = side;
  } finally { busy = false; }
  if(window.pdWorkstation) try{ pdWorkstation.fit(); }catch(e){}
}
const later = () => { paint(); setTimeout(paint, 0); setTimeout(paint, 260); };
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ const v = __after.apply(this, arguments); try{ later(); }catch(e){} return v; };
}
if(typeof window.wizardGoTo === "function"){
  const __go = window.wizardGoTo;
  window.wizardGoTo = function(){ const v = __go.apply(this, arguments); try{ later(); }catch(e){} return v; };
}
window.addEventListener("resize", () => setTimeout(paint, 60));
document.addEventListener("click", e => { if(e.target.closest && e.target.closest("#toolBody")) setTimeout(paint, 120); }, true);   // a check or a save changes a status

const st = document.createElement("style"); st.id = "pd-lab-layout"; st.textContent = `
body.pdl-on #app > main{display:flex !important;flex-direction:column;max-width:none !important;padding-left:18px !important;padding-right:18px !important;}
body.pdl-on #app > main > .pdl-top{flex:none;}
.pdl-body{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:clamp(240px,19vw,320px) minmax(0,1fr);gap:14px;}
.pdl-main{min-width:0;min-height:0;display:flex;flex-direction:column;}
.pdl-main > *{flex:none;min-width:0;}
.pdl-main > .tool-shell{flex:1 1 auto;min-height:0;}
.pdl-main > :is(.back-link, :has(> .nav-back-row)){display:none !important;}
body.pdl-on #toolBody .wizard-tabs{display:none !important;}
/* the breadcrumb row */
.pdl-top{display:flex;align-items:center;gap:12px;margin:0 0 10px;min-width:0;background:rgba(255,255,255,.94);border:1px solid #E2E8F0;border-radius:999px;padding:4px 5px 4px 5px;box-shadow:0 6px 18px -14px rgba(15,23,42,.5);}
.pdl-pill{flex:none;border:1.5px solid #1A2238;border-radius:999px;padding:6px 14px;background:#fff;color:#1A2238;font:800 14px/1.2 'Plus Jakarta Sans','Inter',system-ui,sans-serif;white-space:nowrap;cursor:pointer;}
.pdl-pill:hover{background:#1A2238;color:#fff;}
.pdl-top .pdl-pill:last-child{margin-left:auto;}
.pdl-crumb{flex:1 1 auto;min-width:0;display:flex;align-items:center;white-space:nowrap;overflow:hidden;font:800 12px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#64748B;}
.pdl-crumb > *{overflow:hidden;text-overflow:ellipsis;flex:none;}
.pdl-crumb > b{flex:0 1 auto;min-width:0;color:#1A2238;text-transform:none;letter-spacing:.01em;font-size:14px;}
.pdl-crumb > * + *::before{content:"·";margin:0 8px;color:#B45309;}
/* DAY n'S ACTIVITIES */
.pdl-side{background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:12px;overflow:auto;box-sizing:border-box;min-height:0;}
.pdl-side h3{margin:0 0 10px !important;font:800 13px 'Plus Jakarta Sans','Inter',system-ui,sans-serif !important;letter-spacing:.14em;text-transform:uppercase;color:#1A2238;}
.pdl-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;}
.pdl-item{width:100%;display:flex;gap:10px;align-items:flex-start;text-align:left;border:1px solid #E2E8F0;background:#fff;border-radius:10px;padding:8px 10px;cursor:pointer;font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;}
.pdl-item:hover{border-color:#E8B84B;}
.pdl-n{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#E2E8F0;color:#475569;font:800 13px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;}
.pdl-t{min-width:0;display:flex;flex-direction:column;gap:2px;}
.pdl-t b{font:700 15px/1.25 'Plus Jakarta Sans','Inter',system-ui,sans-serif;color:#1A2238;}
.pdl-s{font:600 12px/1.25 'Plus Jakarta Sans','Inter',system-ui,sans-serif;color:#64748B;}
.pdl-s.done{color:#15803D;} .pdl-s.wait{color:#B45309;} .pdl-s.tool{color:#1F5FAD;}
.pdl-item.done .pdl-n{background:#15803D;color:#fff;}
.pdl-item.on{background:#1A2238;border-color:#1A2238;cursor:default;}
.pdl-item.on .pdl-n{background:#E8B84B;color:#1A2238;}
.pdl-item.on b{color:#fff;} .pdl-item.on .pdl-s{color:#CBD5E1;}
.pdl-all{margin-top:10px;width:100%;display:flex;align-items:center;justify-content:center;gap:6px;border:1.5px dashed #E2E8F0;border-radius:10px;background:#F8FAFC;color:#1A2238;font:800 14px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;padding:8px;cursor:pointer;}
.pdl-all:hover{border-color:#E8B84B;background:#FFFBEB;}
/* side by side with LSH CaseWorX (js/pd-simulators.js): the half screen is the activity's, the list steps aside */
body.pd-split.pdl-on .pdl-body{grid-template-columns:minmax(0,1fr);}
body.pd-split.pdl-on .pdl-side{display:none;}
body.pd-split.pdl-on #toolBody .wizard-tabs{display:flex !important;}
body.pd-split .pdl-crumb > span{display:none;}
@media print{ .pdl-top, .pdl-side{display:none !important;} }
`; document.head.appendChild(st);

window.pdLabLayout = {paint};
})();
