/* ============================================================
   🧭 STANDARD ROUTING: lesson → practice → Knowledge Check, the EA / PA way (EA-PA-TRAINING js/eapa-deck-lab.js:
   "The Practice Lab comes before the Knowledge Check").

   A day runs in one order: 🎨 the day's deck (with its Quick Checks) → 🧪 the day's Practice Lab (js/pd-practice-lab.js,
   its own step, not a slide) → ✍️ the Knowledge Check, last. This holds the Knowledge Check until every graded activity
   of the day's Practice Lab has its first check, so nobody skips the practice to go straight to the graded check. Until
   then the check shows "Finish Day N's Practice Lab first": each activity, ✓ with its score or ▶ Start, which opens
   the lab on that activity.

   Never held: a trainer (👁 Trainee view is), a day whose Knowledge Check is already taken or passed, a check already
   submitted on this page, a day with no lab. Nothing is saved or scored here. Loaded after js/pd-practice-lab.js;
   remove its <script> tag to go back.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderQuiz !== "function" || typeof dayLabDone !== "function" || typeof relatedTools !== "function") return;
const E = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]));

// the rule and the activity list live with the Practice Lab (js/pd-practice-lab.js): every graded activity of the day's lab
const PL = () => window.pdPracticeLab;
function kcHeld(dayId){
  if(PL()) return PL().kcHeld(dayId);
  if(state.isAdmin && !state.adminPreview) return false;
  const p = (state.progress || {})[dayId];
  if(state.quizSubmitted || (p && (p.done || typeof p.score === "number"))) return false;
  return relatedTools(dayId).length > 0 && !dayLabDone(dayId);
}
function gateHtml(d){
  const L = PL() ? PL().labLeft(d.id) : {t: relatedTools(d.id)[0], all: [], left: []}, t = L.t, done = L.all.length - L.left.length;
  // (the lab's other activities aren't graded, so they don't hold the check: said here, as the agenda's "N activities (M graded)")
  const nAll = PL() && t && PL().acts ? PL().acts(t.id).length : L.all.length, extra = nAll - L.all.length;
  return `<div class="card pdr-gate" role="status">
    <div class="pdr-kick">🛠 Before the Knowledge Check</div>
    <h3 class="pdr-h">Finish Day ${d.id}'s Practice Lab first</h3>
    <p class="pdr-p">Each day runs lessons → 🧪 Practice Lab → ✍️ Knowledge Check. The Knowledge Check opens once every graded activity of today's Practice Lab${t ? ` (${E(t.icon)} ${E(t.title)})` : ""} is checked${extra > 0 ? ` — ${L.all.length} of its ${nAll} are graded; the other${extra === 1 ? " isn't" : "s aren't"} needed for the check` : ""}. <b>${done} of ${L.all.length} graded done.</b></p>
    <ol class="pdr-list">${L.all.map(x => `<li class="${x.done ? "done" : ""}"><span class="pdr-n">${x.wait ? "⏳" : x.done ? "✓" : x.i + 1}</span><b>${E(x.label)}</b>
        <em>${x.wait ? "⏳ Handed in · grading automatically" : x.done ? `${x.v}%` : "Not checked yet"}</em>
        ${x.done ? "" : `<button type="button" class="btn btn-primary btn-sm" onclick="pdPracticeLab.open('${E(t.id)}',${x.i})">▶ Start</button>`}</li>`).join("")}</ol>
  </div>`;
}
const __quiz = renderQuiz;
renderQuiz = window.renderQuiz = function(d){
  if(d && kcHeld(d.id)) return gateHtml(d);
  return __quiz.apply(this, arguments);
};

const st = document.createElement("style"); st.id = "pd-routing"; st.textContent = `
.pdr-kick{font:800 13px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#A34E14;}
.pdr-h{margin:6px 0 8px;font:900 26px/1.25 'Inter',system-ui,sans-serif;color:#1E2340;}
.pdr-p{margin:0 0 16px;font:600 17px/1.5 'Inter',system-ui,sans-serif;color:#2B3147;max-width:72ch;}
.pdr-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;}
.pdr-list li{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:14px 16px;border:2px solid #D3D8E6;border-radius:12px;background:#F7F8FC;font:700 17px 'Inter',system-ui,sans-serif;color:#1E2340;}
.pdr-list li.done{border-color:#B7DFC2;background:#E6F4EA;}
.pdr-n{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#1E2340;color:#fff;font-size:17px;}
.pdr-list li.done .pdr-n{background:#137333;}
.pdr-list li b{font-weight:900;} .pdr-list li em{font-style:normal;font-weight:700;color:#3B4160;flex:1 1 auto;}
.pdr-list li .btn{margin-left:auto;font-size:15.5px;font-weight:800;}
`; document.head.appendChild(st);

window.pdRouting = {kcHeld, gateHtml};
})();
