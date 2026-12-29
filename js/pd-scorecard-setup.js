/* ============================================================
   🏅 PD SCORECARD: this course's plug-in to the standard LSH Scorecard (js/lsh-scorecard.js, the same file in every
   linear LSH course: never edit it here, change it in all of them).
   Every approved trainee:<id> is on Admin → 🏅 Scorecards by themselves (a new trainee, a new batch, a new score), and
   a trainee sees their own on 🏅 My Scorecard (top bar). Nothing is graded again here: each day's graded pieces are the
   rows of Day-by-Day Feedback's "Their work this day" table (index.html dayEvidence + dayScoreRows: the Knowledge
   Check, the Quick Checks, the day's Skill Builder, other graded work and Live Roleplays, the random task), from the
   trainee's record and progress:<id>, plus the Training Portal's grades this course already shows:
     · Day 4's Email Workspace, from simresults:<id> (js/sim-results.js);
     · a graded call on the day's PD Call Sim line (js/pd-practice.js PLAN), from callsim:<id> (js/graded-calls.js).
   A day's score is the average of its scored pieces; it is Passed at the pass mark (70%, the Knowledge Check's) once
   every piece is scored, Needs work below it, In progress while a piece is still to do, Not started with nothing scored.
   The Overall is the average of the days with a score.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || !window.LSHScorecard || typeof dayScoreRows !== "function" || typeof dayEvidence !== "function") return;
const PASS = typeof PD_PASS === "number" ? PD_PASS : 70;
const num = v => typeof v === "number" && isFinite(v);
const avg = xs => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
const passLine = v => v >= PASS ? `${PASS}% passes: this passes.` : `Below the ${PASS}% pass mark.`;
// each day's PD Call Sim line (js/pd-practice.js PLAN)
const CALL_LINES = {1: "Claim Setup", 2: "Coverage & Liability", 3: "Rental, Tow & Shop", 4: "Negotiation & Total Loss", 5: "Settlement & Close"};
const norm = s => String(s || "").trim().toLowerCase();

function portalPieces(n, extra, id){
  const out = [];
  const sims = (extra["simresults:" + id] || {}).best || {};
  const ews = sims["Email Workspace"];
  if(n === 4 && ews && num(ews.score)) out.push({name: "Email Workspace", sub: "Training Portal simulator · best run", score: ews.score,
    why: [`Best of ${ews.count || 1} graded run${(ews.count || 1) === 1 ? "" : "s"} on the Portal's Email Workspace.`, passLine(ews.score)],
    great: ews.score >= PASS ? ["Cleared the Property Damage inbox to the pass mark."] : [],
    wrong: ews.score < 100 ? [`${100 - Math.round(ews.score)}% of the points were lost. The item-by-item grading stays on the Training Portal; it isn't saved here.`] : [],
    better: ews.score < 100 ? ["Generate a new Property Damage inbox and clear it again."] : []});
  const line = CALL_LINES[n], calls = (extra["callsim:" + id] || {}).best || {};
  const hit = Object.entries(calls).filter(([k, b]) => b && num(b.score) && norm(b.line || k.replace(/^line:/, "")) === norm(line));
  if(hit.length){
    const b = hit.map(x => x[1]).sort((x, y) => y.score - x.score)[0];
    out.push({name: `Call Sim — ${line}`, sub: `graded calls · best of ${b.calls || 1}`, score: b.score,
      why: [`Best graded call on the ${line} line${b.calls ? ` (${b.calls} call${b.calls === 1 ? "" : "s"} taken)` : ""}.`, passLine(b.score)],
      great: b.score >= PASS ? ["Handled the call to the line's Mock Calls Metrics."] : [],
      wrong: b.score < 100 ? [`${100 - Math.round(b.score)}% of the points were lost. The call's debrief stays on the Call Sim; it isn't saved here.`] : [],
      better: b.score < 100 ? ["Read the call's debrief on the Call Sim, then take another graded call on this line."] : []});
  }
  return out;
}

// 📚 the day's slides seen (slide-progress: the furthest slide reached; a day passed counts as seen through)
const slidesLine = (data, d, rec) => { try{
  const tot = typeof buildDaySlides === "function" ? buildDaySlides(d).length : 0; if(!tot) return "";
  const sp = (((data || {})["slide-progress"]) || {})[d.id], done = !!((((rec || {}).dayProgress) || {})[d.id] || {}).done;
  return `📚 Slides ${done ? tot : typeof sp === "number" ? Math.min(tot, sp + 1) : 0} / ${tot}`; }catch(e){ return ""; } };
function compute(rec, extra){
  extra = extra || {};
  const snap = (extra["progress:" + rec.id] || {}).data || {};
  const work = {snap};
  const days = DAYS.map(d => {
    let pieces = [];
    try{ pieces = dayScoreRows(rec, work, dayEvidence(rec, work, d.id)) || []; }catch(e){ pieces = []; }
    // (a Skill Builder's practice call isn't a graded part of the day: left out — QA crawl 4; 🔥 Live Roleplay calls count)
    pieces = pieces.filter(p => !p.practice).map(p => ({name: p.name, sub: p.sub, score: num(p.score) ? p.score : null,
      why: (p.why || []).filter(Boolean), great: (p.great || []).filter(Boolean), wrong: (p.wrong || []).filter(Boolean), better: (p.better || []).filter(Boolean)}))
      .concat(portalPieces(d.id, extra, rec.id));
    const scored = pieces.filter(p => num(p.score)), open = pieces.filter(p => !num(p.score));
    const score = avg(scored.map(p => p.score));
    const result = !scored.length ? "Not started" : open.length ? "In progress" : score >= PASS ? "Passed" : "Needs work";
    const low = scored.filter(p => p.score < PASS).map(p => p.name);
    const remark = !scored.length ? "Nothing graded yet."
      : `Average of ${scored.length} graded piece${scored.length === 1 ? "" : "s"}.`
        + (open.length ? ` Still to do: ${open.map(p => p.name).join(", ")}.` : "")
        + (low.length ? ` Below ${PASS}%: ${low.join(", ")}.` : open.length ? "" : score >= PASS ? " Every piece done." : "");
    return {n: d.id, score, result, remark, pieces, progress: slidesLine(snap, d, rec)};
  });
  const withScore = days.filter(d => num(d.score));
  const overall = avg(withScore.map(d => d.score));
  const result = !withScore.length ? "Not started" : days.every(d => d.result === "Passed") ? "Passed"
    : days.every(d => d.result === "Passed" || d.result === "Needs work") ? "Needs work" : "In progress";
  return {days, overall, result};
}

// the signed-in trainee's own records: their record, this device's progress (newer than the cloud copy), the Portal's grades
async function me(){
  const id = state.traineeId; if(!id || state.isAdmin) return null;
  let rec = null, portal = [null, null];
  try{ [rec, portal] = await Promise.all([sharedGet("trainee:" + id), sharedGetMany(["simresults:" + id, "callsim:" + id])]); }catch(e){}
  rec = Object.assign({id, name: state.traineeName || id, batch: state.traineeBatch || ""}, rec || {}, {id, dayProgress: state.progress || {}, practiceProgress: state.practiceProgress || {}});
  const data = {};
  if(typeof PERSONAL_KEYS !== "undefined") for(const k of PERSONAL_KEYS){ try{ const v = await storeGet(k); if(v !== null && v !== undefined) data[k] = v; }catch(e){} }
  return {rec, extra: {["progress:" + id]: {data}, ["simresults:" + id]: (portal || [])[0] || state.simResults || null, ["callsim:" + id]: (portal || [])[1] || state.gradedCalls || null}};
}

LSHScorecard.setup({
  course: "Property Damage Claims Track",
  pass: PASS,
  days: () => DAYS.map(d => ({n: d.id, title: d.title})),
  keys: id => ["progress:" + id, "simresults:" + id, "callsim:" + id],
  compute,
  list: prefix => sharedList(prefix),
  getMany: keys => sharedGetMany(keys),
  me,
  redraw: () => { if(!(typeof isTyping === "function" && isTyping())) render(); }
});

/* the key under the scores says how THIS course scores a day: the average of the day's scored pieces (above), not
   "every activity, one not done counts as 0" (QA crawl 3). js/lsh-scorecard.js is shared by every LSH course and is
   not edited here: its wording is swapped in its output. */
const KEY_STD = "the day's score, every activity of the day (one not done counts as 0)";
const KEY_PD = "the day's score, the average of the day's scored pieces (a piece not done yet isn't counted; the day is In progress until every piece is scored; Skill Builder practice calls don't count, graded 🔥 Live Roleplay calls count toward their day)";
["adminHtml", "mineHtml"].forEach(f => {
  const orig = LSHScorecard[f]; if(typeof orig !== "function") return;
  LSHScorecard[f] = function(){ return String(orig.apply(this, arguments)).split(KEY_STD).join(KEY_PD); };
});
/* 🏅 My Scorecard with no trainee signed in (#/scorecard as a trainer or in 👁 Trainee view): there are no grades to
   collect, so it says so (QA crawl 5 flow: me() found no trainee, the shared page asked again on every redraw, and
   redraw → render → ask again looped until the tab crashed) */
{
  const mine = LSHScorecard.mineHtml;
  if(typeof mine === "function") LSHScorecard.mineHtml = function(){
    if(!state.traineeId || state.isAdmin) return `<div class="lsc-page lsc-mine"><div class="card" style="padding:20px 24px;max-width:760px"><h1 style="color:var(--navy);font-size:24px;margin:0 0 8px">🏅 My Scorecard</h1>
      <p style="color:var(--ink-soft);font-size:14px;margin:0">My Scorecard shows a signed-in trainee's own grades. ${state.isAdmin || state.adminPreview ? "As a trainer, open 🛡 Admin → 🏅 Scorecards to see every trainee's." : "Sign in from the LSH Training Portal to see yours."}</p></div></div>`;
    return mine.apply(this, arguments);
  };
}

/* ---------- where it shows: Admin → 🏅 Scorecards, 🏅 My Scorecard, and a top-bar button for each ---------- */
window.EXTRA_ROUTE_VIEWS = (window.EXTRA_ROUTE_VIEWS || []).concat(["scorecard"]);   // #/scorecard
window.openScorecards = function(){
  if(state.isAdmin){ state.adminTab = "scorecards"; goto("admin"); } else goto("scorecard");
};
const __renderAdmin = window.renderAdmin;
window.renderAdmin = function(){
  if(!state.isAdmin) return __renderAdmin.apply(this, arguments);
  const on = state.adminTab === "scorecards";
  let html;
  if(on){
    // the tab bar alone: the admin page with its ledger "loading" (nothing is read, nothing else drawn)
    const keep = state.adminLoading; state.adminLoading = true;
    try{ html = __renderAdmin.apply(this, arguments); }finally{ state.adminLoading = keep; }
    const cut = html.indexOf("</div>", html.indexOf('class="admin-tabs"'));
    html = (cut > 0 ? html.slice(0, cut + 6) : "") + LSHScorecard.adminHtml();
  } else html = __renderAdmin.apply(this, arguments);
  // 🏅 Scorecards, right after Trainee Audit
  return html.replace(/(<button class="admin-tab-btn[^"]*" onclick="setAdminTab\('audit'\)">[^<]*<\/button>)/,
    `$1\n      <button class="admin-tab-btn ${on ? "active" : ""}" onclick="setAdminTab('scorecards')">🏅 Scorecards</button>`);
};
const __renderTopbar = window.renderTopbar;
window.renderTopbar = function(){
  const html = __renderTopbar.apply(this, arguments);
  // (👁 Trainee view gets a trainee's top bar too: 🏅 My Scorecard — QA crawl 3)
  const mine = state.traineeId && !state.isAdmin;
  if(!state.isAdmin && !mine) return html;
  const active = (state.isAdmin ? state.view === "admin" && (state.adminTab === "scorecards" || state.adminTab === "scorecard") : state.view === "scorecard") ? "active" : "";
  const btn = `<button type="button" class="nav-scorecard ${active}" onclick="openScorecards()" title="${state.isAdmin ? "Every trainee's scores, by batch" : "Your scores, day by day"}">🏅 ${state.isAdmin ? "Scorecards" : "My Scorecard"}</button>`;
  return html.replace(/(<div class="nav">[\s\S]*?)(\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*$)/, `$1${btn}$2`);
};
const __render = window.render;
window.render = function(){
  const r = __render.apply(this, arguments);
  if(state.view === "scorecard"){
    const main = document.querySelector("#app > main");
    if(main && !main.querySelector(".lsc-page")) main.insertAdjacentHTML("beforeend", state.isAdmin ? LSHScorecard.adminHtml() : LSHScorecard.mineHtml());
  }
  return r;
};
})();
