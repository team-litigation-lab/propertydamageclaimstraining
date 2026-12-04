/* ============================================================
   ⚡ AUTO-GRADE: every score fills in by itself, no one has to press anything twice (the LSH standard, as the Case
   Management course runs it: js/cm-auto-grade.js; EA / PA gives a lost try back: js/eapa-lost-grade.js).

   What used to wait on a person:
   1. ✍️ A Practice Lab written part (the Claim Setup Note, the Coverage Memo, the email to the adjuster, the counter
      letter, the Closing Note: js/pd-skillbuilders.js aiTask) whose AI review didn't come back (the AI busy, the shared
      AI budget, no connection) showed "Couldn't review this yet": no score, the KC held, and pressing it again spent one
      of the trainee's 3 repeat attempts. Work handed in while the page was closed before the AI answered was lost too.
   2. 🎲 A Random Task resolution handed in on time whose grade didn't come back stayed open, and when its live window
      ran out it was marked Missed and scored 0.
   Now a hand-in is kept as handed in (the text, and for a lab part the trainee's earlier selections), and graded:
     • at once, as before; if the grader doesn't answer, the trainee reads "⏳ Handed in — it will be graded
       automatically", and no attempt is used;
     • then again by itself on the trainee's own page: a while after the course loads, on coming back to the tab and on a
       minute's tick while it is open, with backoff counted from the last failure (1 minute, 10 minutes, 1 hour, then
       every 6 hours: DELAYS), at most MAX_FAILS_DAY failed tries and MAX_CALLS_DAY calls a day, a round stopping at its
       first failure (a service that is down is asked a few times a day, not hammered), one tab at a time;
     • work handed in and never graded (the page closed while the AI was answering) is sent the same way, at once.
   The grade that comes back is the hand-in's: the score, the review (shown under the part when the trainee returns,
   marked 🤖 Autograded), the work log the trainer's Day-by-Day and 🏅 Scorecard read. A Random Task handed in inside its
   window is never marked Missed while it waits. A handed-in lab part counts toward today's Practice Lab (⏳ in the
   checkpoint), so the Knowledge Check is never held by a grader that is down.
   Never run for a trainer, 👁 Trainee view, while the trainee is typing, or while the tab is hidden.
   Saved in the trainee's own record: "pd-ai-grades" {v, who, parts:{<key>:{draft, extra, handedAt, failed, score,
   report, gradedAt, auto}}, sched:{n, last, day, fails, calls}} (a personal key: it syncs with their progress).
   window.pdAutoGrade: {handIn, handed, pending, run, due, store, DELAYS, MAX_FAILS_DAY, MAX_CALLS_DAY}.
   Test: .github/scripts/auto-grade.cjs.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof document === "undefined" || typeof state === "undefined") return;
const KEY = "pd-ai-grades";
if(typeof PERSONAL_KEYS !== "undefined" && PERSONAL_KEYS.indexOf(KEY) < 0){ PERSONAL_KEYS.push(KEY); PERSONAL_KEY_SET.add(KEY); }
const MIN = 60000, DELAYS = [MIN, 10 * MIN, 60 * MIN, 360 * MIN];
const MAX_FAILS_DAY = 6, MAX_CALLS_DAY = 40, AFTER_LOAD = 8000, TICK = MIN, LOCK = "lsh_pd-auto-grade-lock", LOCK_MS = 3 * MIN;
const E = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]));
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const T = s => Date.parse(s || "") || 0;
const kit = () => window.__pdKit || {};
const isTrainee = () => !!state.traineeId && !state.isAdmin && !state.adminPreview;
const typing = () => typeof isTyping === "function" && isTyping();
const why = e => (typeof friendlyAiError === "function" ? friendlyAiError(e) : String((e && e.message) || e || "the grader didn't answer"));

/* ---------- the store ---------- */
const fresh = () => ({v: 1, who: state.traineeId || "", parts: {}, sched: {n: 0, last: "", day: today(), fails: 0, calls: 0}});
let S = null;
function store(){
  const m = typeof mem !== "undefined" ? mem[KEY] : null;   // (a sign-in that restores the record puts a new copy here)
  if(!S || S.who !== (state.traineeId || "") || (m && m !== S)){
    let v = null; try{ v = (typeof mem !== "undefined" && mem[KEY]) || JSON.parse(localStorage.getItem("lsh_" + KEY) || "null"); }catch(e){}
    S = v && typeof v === "object" && v.who === (state.traineeId || "") ? Object.assign(fresh(), v) : fresh();
    S.parts = S.parts || {}; S.sched = Object.assign(fresh().sched, S.sched || {});
  }
  if(S.sched.day !== today()) Object.assign(S.sched, {day: today(), fails: 0, calls: 0});
  return S;
}
const save = () => { try{ return typeof storeSet === "function" ? storeSet(KEY, S) : null; }catch(e){ return null; } };

/* a lab part is waiting when it was handed in and no grade came back for that hand-in */
const waiting = r => !!(r && r.handedAt && !(T(r.gradedAt) >= T(r.handedAt)));
const handed = key => waiting(store().parts[key]);
function pending(){
  const P = store().parts, out = [];
  Object.entries(P).forEach(([k, r]) => { if(waiting(r)) out.push({kind: "part", id: k, failed: !!r.failed, at: (r.failed && r.failed.at) || ""}); });
  (state.taskLog || []).forEach(e => { if(e && e.handedAt && e.status !== "resolved") out.push({kind: "task", id: e.id, failed: !!e.gradeFailed, at: (e.gradeFailed && e.gradeFailed.at) || ""}); });
  return out;
}
/* when the next try may go: never-graded work at once (while nothing is failing), else DELAYS after the last failure */
function due(list){
  list = list || pending(); if(!list.length) return null;
  const s = store().sched;
  if(s.fails >= MAX_FAILS_DAY || s.calls >= MAX_CALLS_DAY) return Infinity;
  const last = Math.max(T(s.last), ...list.filter(x => x.failed).map(x => T(x.at)));
  return last ? last + DELAYS[Math.min(s.n, DELAYS.length - 1)] : 0;
}
const nextAt = () => { const d = due(); return d && isFinite(d) ? new Date(Math.max(d, Date.now() + MIN)).toLocaleTimeString([], {hour: "numeric", minute: "2-digit"}) : ""; };

/* ---------- a lab part: graded once ---------- */
function cfgOf(key){
  const K = kit(), tool = K.toolOfKey ? K.toolOfKey(key) : key.split(":")[0];
  // every part of the tool must be known before it is scored (the whole-exercise score averages them all)
  if(K.PD_UI && K.TOOLS && K.TOOLS[tool] && !(key in K.PD_UI)){ try{ K.TOOLS[tool](); }catch(e){} }
  return K.PD_UI ? K.PD_UI[key] : null;
}
async function gradePart(key, auto){
  const K = kit(), r = store().parts[key], cfg = cfgOf(key);
  if(!r || !cfg) return {ok: false, err: new Error("unknown part")};
  state.lastLabAttempt = auto ? null : state.lastLabAttempt;
  try{
    const report = await runRubricEvaluation(cfg.exercise || cfg.label,
      `PD CLAIM FILE (Angela Carter · PD-AC-2026-014):\n${typeof CLIENT_DOSSIER_MD !== "undefined" ? CLIENT_DOSSIER_MD : ""}\n\nEXERCISE CONTEXT:\n${cfg.context}${r.extra ? `\n\nTRAINEE'S EARLIER SELECTIONS:\n${r.extra}` : ""}`,
      r.draft, cfg.criteria);
    Object.assign(r, {score: report.totalScore, report, gradedAt: now(), failed: null, auto: !!auto});
    if(auto && state.completedLabActions && !state.completedLabActions[key]){ state.completedLabActions[key] = true; try{ await storeSet("completed-lab-actions", state.completedLabActions); }catch(e){} }
    await save();
    await K.scorePart(key, report.totalScore, {best: true});
    return {ok: true, report};
  }catch(e){
    if(e && e.invalidInput){ r.handedAt = ""; r.failed = null; }
    else r.failed = {at: now(), why: why(e)};
    await save();
    return {ok: false, err: e};
  }
}
const sel = k => k.replace(/\W/g, "_");
function pendingHtml(r){
  const at = nextAt();
  return `<div class="ai-result pdag-wait"><b>⏳ Handed in — it will be graded automatically</b><div class="ai-result-body">${r && r.failed ? `The grader didn't answer (${E(r.failed.why)}). ` : ""}Your work is saved as handed in and is sent again by itself while the course is open${at ? ` (next try about ${E(at)})` : ""}. No attempt was used, and it counts toward today's Practice Lab.</div></div>`;
}
const autoTag = r => r && r.auto ? `<div class="pdag-tag">🤖 Autograded ${r.gradedAt ? new Date(r.gradedAt).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) : ""} · from the work you handed in</div>` : "";

/* the Get AI review button (js/pd-skillbuilders.js pdGrade hands in here) */
async function handIn(key, btn){
  const K = kit(), cfg = K.PD_UI && K.PD_UI[key], k = sel(key);
  const ta = document.getElementById("ta_" + k), text = (ta && ta.value || "").trim(), out = document.getElementById("ai_" + k);
  if(!cfg) return;
  if(text.length < 40){ toast("Write out your full answer first."); return; }
  const day = K.dayOfTool(K.toolOfKey(key));
  if(!(await useLabAttempt(day, key))) return;
  const la = state.lastLabAttempt ? Object.assign({}, state.lastLabAttempt) : null;
  const P = store().parts, prev = P[key] || {};
  P[key] = Object.assign({}, prev, {draft: text, extra: typeof cfg.extra === "function" ? cfg.extra() : "", handedAt: now(), failed: null});
  await save();
  if(btn){ btn.disabled = true; btn.textContent = "Reviewing…"; }
  if(out) out.innerHTML = `<div class="ai-loading">Reviewing your work against the claim file…</div>`;
  const res = await gradePart(key, false);
  if(res.ok){ if(out) out.innerHTML = renderEvaluationReport(res.report, day); }
  else if(res.err && res.err.invalidInput){ if(out) out.innerHTML = renderAiErrorBlock(res.err, "Couldn't review this yet"); }
  else {
    // the grader didn't answer: no attempt is used (a first hand-in stays free, a repeat is given back)
    if(la && typeof refundLastLabAttempt === "function"){ state.lastLabAttempt = Object.assign(la, {at: Date.now()}); refundLastLabAttempt(); }
    if(out) out.innerHTML = pendingHtml(P[key]);
    try{ window.dispatchEvent(new Event("pd-auto-grade")); }catch(e){}
  }
  if(btn){ btn.disabled = false; btn.textContent = "Get AI review"; }
}

/* ---------- a Random Task: handed in, graded later ---------- */
let lastErr = null;
if(typeof runRubricEvaluation === "function"){
  const __rre = runRubricEvaluation;
  runRubricEvaluation = window.runRubricEvaluation = async function(){
    try{ return await __rre.apply(this, arguments); }catch(e){ lastErr = e; throw e; }
  };
}
if(typeof window.submitTask === "function"){
  const __submit = window.submitTask;
  window.submitTask = submitTask = async function(id, auto){
    const e = (state.taskLog || []).find(x => x.id === id);
    if(!e) return __submit.apply(this, arguments);
    const live = e.status === "new" || e.status === "progress";
    if(!auto && (!live || (e.response || "").trim().length < 25)) return __submit.apply(this, arguments);
    if(!e.handedAt){ e.handedAt = now(); await saveTaskLog(); }
    lastErr = null;
    if(auto) store().sched.calls++;
    await __submit.call(this, id);
    if(e.status === "resolved"){ e.gradeFailed = null; if(auto) e.autoGraded = true; await saveTaskLog(); return true; }
    if(lastErr && lastErr.invalidInput){ e.handedAt = ""; await saveTaskLog(); return false; }
    e.gradeFailed = {at: now(), why: why(lastErr)}; await saveTaskLog();
    const out = document.getElementById("tkRes_" + (typeof cssId === "function" ? cssId(id) : id));
    if(out) out.innerHTML = pendingHtml({failed: e.gradeFailed});
    return false;
  };
}

/* ---------- the round: everything waiting, one tab at a time ---------- */
let running = false;
function lock(){
  try{ const v = +localStorage.getItem(LOCK) || 0; if(v && Date.now() - v < LOCK_MS) return false; localStorage.setItem(LOCK, String(Date.now())); }catch(e){}
  return true;
}
const unlock = () => { try{ localStorage.removeItem(LOCK); }catch(e){} };
async function run(force){
  if(running || !isTrainee()) return {ran: 0};
  if(!force && (typing() || document.visibilityState === "hidden")) return {ran: 0};
  const list = pending(), d = due(list);
  if(d === null || (!force && (d === Infinity || Date.now() < d))) return {ran: 0};
  if(!lock()) return {ran: 0};
  running = true; let ran = 0, okN = 0;
  const s = store().sched;
  try{
    for(const x of list){
      if(s.calls >= MAX_CALLS_DAY) break;
      ran++;
      let ok;
      if(x.kind === "part"){ s.calls++; ok = (await gradePart(x.id, true)).ok; }
      else ok = await window.submitTask(x.id, true);
      if(ok){ okN++; s.n = 0; continue; }
      if(x.kind === "part" && !handed(x.id)) continue;   // it asked for more detail: not sent again
      s.fails++; s.n++; s.last = now(); break;          // a round stops at its first failure
    }
  }finally{ running = false; unlock(); await save(); }
  if(okN){
    try{ toast(`🤖 ${okN === 1 ? "Your handed-in work was" : okN + " handed-in pieces of work were"} graded automatically.`); }catch(e){}
    if(!typing() && typeof render === "function") render();
  }
  return {ran, ok: okN};
}

/* ---------- on the page: the handed-in work and the autograded reviews, shown where they belong ---------- */
function paint(){
  if(state.view !== "tool") return;
  const K = kit(); if(!K.PD_UI) return;
  Object.keys(K.PD_UI).forEach(key => {
    if(K.PD_UI[key].type !== "ai") return;
    const out = document.getElementById("ai_" + sel(key)); if(!out || out.childElementCount) return;
    const r = store().parts[key]; if(!r) return;
    if(waiting(r)) out.innerHTML = pendingHtml(r);
    else if(r.report && typeof renderEvaluationReport === "function"){ try{ out.innerHTML = autoTag(r) + renderEvaluationReport(r.report, K.dayOfTool(K.toolOfKey(key))); }catch(e){} }
  });
}
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ const v = __after.apply(this, arguments); try{ paint(); setTimeout(paint, 300); }catch(e){} return v; };
}

const st = document.createElement("style"); st.id = "pd-auto-grade"; st.textContent = `
.pdag-wait{border-color:#E8C27A !important;background:#FFF8E8 !important;}
.pdag-wait > b{color:#8A5A00;}
.pdag-tag{display:inline-block;margin:0 0 8px;padding:4px 10px;border-radius:999px;background:#E8F0FE;color:#1A4BA8;font:800 13px 'Inter',system-ui,sans-serif;}
.tk-chip.handed{background:#FFF1D6;color:#8A5A00;}
`; document.head.appendChild(st);

/* ---------- when it runs ---------- */
setTimeout(() => run(), AFTER_LOAD);
setInterval(() => run(), TICK);
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") setTimeout(() => run(), 1500); });

window.pdAutoGrade = {handIn, handed, pending, run, due, store, gradePart, DELAYS, MAX_FAILS_DAY, MAX_CALLS_DAY, reset(){ S = null; }};
})();
