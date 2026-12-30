/* 🧑‍💼 lsh-staff.js — the self-paced staff edition of a course, on the course's own site (the Foundational-style courses).
   LSH staff open the course from its Staff card on the LSH Training Portal. The Worker signs them in to the course's staff
   records (worker.js, "staff edition") with a token whose signature starts "staff-"; this file sees that and takes out
   everything a trainer runs, because nobody runs this edition:
     • every day and every recorded video is open; a Knowledge Check and a lab exercise can be repeated, the best score stands;
     • no rankings, Random Tasks, trainer Activities, Facilitator Guide, trainer cues, trainer feedback or attendance;
     • the wording says staff / admin / group instead of trainee / trainer / batch.
   Slides, handouts, simulators, AI practice and their scores are the course's own, unchanged.
   For a trainee or a trainer it does nothing at all. The same file is in Property Damage, MedSum, EA / PA and Case Management. */
(function(){
"use strict";
if(typeof state === "undefined") return;
var tok = function(t){ var p = String(t || "").split("."); return p.length === 4 && p[3].indexOf("staff-") === 0; };
function on(){ return tok(state.isAdmin && state.adminToken ? state.adminToken : state.authToken || state.adminToken); }

var OUT = ["tasks", "activities", "facilitatorguide"];
var css = document.createElement("style");
css.textContent = OUT.map(function(v){ return "[onclick*=\"goto('" + v + "')\"]"; }).concat([".rank-card", ".rank-card:has(.rank-list)" + new Array(16).join(":not(#x)"), ".sc-weeks", "[onclick*='presenterStart']", ".nav-openlessons", ".cm-ol-chip",
  "[onclick=\"setAdminTab('cues')\"]", "[onclick=\"setAdminTab('activities')\"]", "[onclick=\"setAdminTab('rtasks')\"]", "[onclick=\"setAdminTab('fbstyle')\"]", "[onclick=\"setAdminTab('openlessons')\"]", ".lsc-fb", "[data-drv-off]", ".lsh-staff-off"])
  .map(function(s){ return "html.lsh-staff " + s; }).join(",") + "{display:none !important}";   // (Property Damage's own sheet names the ranking card with ids)
document.head.appendChild(css);

/* ---------- every day open; practice repeats; no trainer pages ---------- */
function wrap(name, fn){ var was = window[name]; if(typeof was === "function") window[name] = function(){ return on() ? fn.call(this, was, arguments) : was.apply(this, arguments); }; }
wrap("dayUnlocked", function(){ return true; });
wrap("labAttemptsRemaining", function(){ return 99; });
wrap("goto", function(was, a){ return was.apply(this, OUT.indexOf(a[0]) >= 0 ? ["dashboard"] : a); });

var WORDS = [
  [/((?:Case Flow )?Day \d+) opens on a pass\./g, "$1 is open already."],
  [/^(\s*)(?:[^.]*\b)?(?:No AI key is set on the server|The (?:Anthropic \(Claude\)|Gemini)? ?(?:AI|API) key)[\s\S]*$/, "$1The AI review isn't available right now. Your work is kept: try again later, and tell a training administrator if it stays this way."],
  [/your trainer is going to step into the role of Elias Thorne for a few minutes — live, in character/g, "meet Elias Thorne in 🔥 Live Roleplay, where the AI plays him in character"],
  [/🔁 \d+ of \d+ repeat(?: attempt)?s left(?: for this day)?/g, "🔁 Repeat as often as you like"],
  [/One try · Pass or Fail/g, "Pass or Fail · repeat any time"], [/🎯 One try · /g, "🎯 "],
  [/Scores · Weekly progress · Ranking · Trainer feedback/g, "Scores and progress"], [/scores, weekly progress, ranking (?:and trainer|&) feedback/gi, "scores and progress"], [/trainer feedback and what to work on next/g, "what to work on next"],
  [/, practice with an 🤖 AI caller, or answer a trainer-led mock call on the same phone/g, ", or practice with an 🤖 AI caller"], [/^(\s*)Batch(\s*)$/g, "$1Group$2"], [/scores, by batch/g, "scores, by group"], [/carrying your name and batch/g, "carrying your name"], [/Loading your cohort…/g, "Loading…"], [/\bCohort Report\b/g, "Progress Report"],
  [/Your trainer unlocked the corrected copy\. It is/g, "The corrected copy is open. It is"], [/🔒 (\d+ corrected cop(?:y|ies)) opens? once your trainer unlocks (?:it|them) \(send your Amendment Request first/g, "🔒 $1 opens once the provider answers (send your Amendment Request first"],
  [/Rankings & Progress Report/g, "Progress Report"], [/\bTrainee Audit\b/g, "Staff records"], [/Every trainee ranked on their scores/g, "Everyone's scores"], [/\bRankings\b/g, "Progress Report"], [/the same ones your trainer sees/g, "the same ones an administrator sees"],
  [/how the platform, lessons and your facilitator are working for you/g, "how the platform and lessons are working for you"],
  [/\bFacilitators?\b/g, "Admin"], [/\bfacilitators?\b/g, "admin"], [/← Back to Admin Guide/g, "← Back"],
  [/\b(?:tell|contact|ask) your trainer\b/gi, "ask a training administrator"], [/\byour trainer(?:'|’)s\b/g, "the"], [/\byour trainer\b/g, "a training administrator"], [/\bYour trainer\b/g, "A training administrator"],
  [/\btrainee\(s\)/g, "staff"], [/\bTrainees\b/g, "Staff"], [/\btrainees\b/g, "staff"], [/\bTRAINEES\b/g, "STAFF"], [/\bTrainee\b/g, "Staff member"], [/\btrainee\b/g, "staff member"],
  [/\bTrainers\b/g, "Admins"], [/\btrainers\b/g, "admins"], [/\ba trainer\b/g, "an admin"], [/\bTrainer\b/g, "Admin"], [/\btrainer\b/g, "admin"]
];
// "batch" and "ranking" are also ordinary words in the lessons (batch similar tasks), so they change only outside a day's slides
var GROUP = [[/\bBatch Sheet\b/g, "Scorecards"], [/\bBatches\b/g, "Groups"], [/\bbatches\b/g, "groups"], [/\bBatch\b/g, "Group"], [/\bbatch\b/g, "group"], [/\bBATCH\b/g, "GROUP"], [/\bRanking\b/g, "Progress"], [/\branking\b/g, "progress"]];
var MAYBE = /AI key|API key|opens on a pass|train|batch|rank|facilitat|repeat|one try|cohort/i;
function say(t){
  var i, r = t; for(i = 0; i < WORDS.length; i++) r = r.replace(WORDS[i][0], WORDS[i][1]);
  if(state.view === "admin" || state.view === "scorecard" || state.view === "dashboard") for(i = 0; i < GROUP.length; i++) r = r.replace(GROUP[i][0], GROUP[i][1]);
  return r;
}
function words(root){
  var n, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while((n = w.nextNode())){ var p = n.parentElement;
    if(!p || !MAYBE.test(n.data) || p.closest("script,style,textarea,[contenteditable]")) continue;
    var t = say(n.data); if(t !== n.data) n.data = t; }
  [].forEach.call(root.querySelectorAll("[title],[aria-label],[placeholder]"), function(el){
    ["title", "aria-label", "placeholder"].forEach(function(a){ var v = el.getAttribute(a); if(v && MAYBE.test(v)){ var t = say(v); if(t !== v) el.setAttribute(a, t); } }); });
}
// whole cards and buttons that only make sense with a batch and a trainer, found by their own heading
var GONE = /^(🏆 )?(Ranking|Progress) · (Batch|Group)|^📊 My (Batch|Group)'s Progress|^(🎲 )?(Random|Live|Surprise) Tasks?$|^📂 (My )?Backup Drive|^👁 (Presenter|Trainee|Staff member) slides/i;
function gone(root){
  [].forEach.call(root.querySelectorAll("h2,h3,h4,summary,button,.sidebar-section-lbl"), function(h){
    if(!GONE.test(h.textContent.trim())) return;
    var box = h.tagName === "BUTTON" ? h : h.closest(".rks-card,.sc-card,.card,details,section") || h;
    if(box.textContent.length < 6000) box.classList.add("lsh-staff-off"); });
}
function apply(){
  var yes = on(), root = document.documentElement;
  if(root.classList.contains("lsh-staff") !== yes) root.classList.toggle("lsh-staff", yes);
  if(yes && document.body){ gone(document.body); words(document.body); }
}
window.lshStaff = {on: on, apply: apply};
var watch = new MutationObserver(function(){ watch.disconnect(); try{ apply(); }finally{ look(); } });
function look(){ watch.observe(document.documentElement, {childList: true, subtree: true, characterData: true}); }
look(); apply();
})();
