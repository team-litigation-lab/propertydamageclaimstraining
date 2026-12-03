/* ============================================================
   🧭 STANDARD ROUTING: lesson → practice → Knowledge Check, the EA / PA way (EA-PA-TRAINING js/eapa-deck-lab.js:
   "The Practice Lab comes before the Knowledge Check").

   A day runs in one order: 🎨 the day's slides (with its Quick Checks) → 🧠 the day's Skill Builder → 🧑‍🏫 Trainer
   Checkpoint → ✍️ the Knowledge Check, last. The slideshow already steps through them in that order; this holds the
   Knowledge Check until the day's Skill Builder is handed in, so nobody skips the practice to go straight to the graded
   check. Until then the check shows "Finish Day N's Skill Builder first": the Skill Builder, how many of its activities
   are checked, and ▶ Open Skill Builder.

   Handed in is the rule this course already uses to open the next day (dayLabDone in index.html: the Skill Builder
   graded at least once). Never held: a trainer (👁 Trainee view is), a day whose Knowledge Check is already taken or
   passed, a check already submitted on this page, a day with no Skill Builder. Nothing is saved or scored here.
   Loaded after js/pd-practice.js; remove its <script> tag to go back.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderQuiz !== "function" || typeof dayLabDone !== "function" || typeof relatedTools !== "function") return;
const E = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]));

function kcTaken(dayId){
  const p = (state.progress || {})[dayId];
  return !!(p && (p.done || typeof p.score === "number"));
}
function kcHeld(dayId){
  if(state.isAdmin && !state.adminPreview) return false;
  if(state.quizSubmitted || kcTaken(dayId)) return false;
  if(!relatedTools(dayId).length) return false;
  return !dayLabDone(dayId);
}
function gateHtml(d){
  const tools = relatedTools(d.id), pp = state.practiceProgress || {};
  return `<div class="card pdr-gate" role="status">
    <div class="pdr-kick">🛠 Before the Knowledge Check</div>
    <h3 class="pdr-h">Finish Day ${d.id}'s Skill Builder first</h3>
    <p class="pdr-p">Each day runs lesson → practice → Knowledge Check. The Knowledge Check opens once today's Skill Builder is handed in (any score).</p>
    <ol class="pdr-list">${tools.map(t => { const p = pp[t.id] || {}, checked = Object.keys(p.parts || {}).length, done = (p.runs || 0) >= 1;
      return `<li class="${done ? "done" : ""}"><span class="pdr-n">${done ? "✓" : E(t.icon || "🧠")}</span><b>${E(t.title)}</b>
        <em>${done ? `Handed in · best ${Math.round(p.bestScore || 0)}%` : checked ? `${checked} activit${checked === 1 ? "y" : "ies"} checked` : "Not started"}</em>
        ${done ? "" : `<button type="button" class="btn btn-primary btn-sm" onclick="goto('tool','${E(t.id)}')">▶ Open Skill Builder</button>`}</li>`; }).join("")}</ol>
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
