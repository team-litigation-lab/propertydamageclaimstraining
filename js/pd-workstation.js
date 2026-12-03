/* ============================================================
   🖥 THE PD SPECIALIST WORKSTATION: every Skill Builder activity, worked the way the job is.

   A PD Specialist's day is an inbox, a phone, the carrier's documents and the firm's case-management system. Each
   Skill Builder activity now opens on that desk, filling one screen:
     · the WORKSTATION BAR: whose desk it is (the trainee, PD Specialist, Legal Support Help), the file open (Angela
       Carter · Crestline claim CMI-26-0918-4471), and the date and time the task lands in the story (Day 1 is Monday
       09/21/2026, the valuation Monday 10/05, the payment Tuesday 10/20), with what just came in (🔔);
     · LEFT, where the task comes from, in the app it arrives in: the email from Rachel Owens or Michael Grant (From,
       To, Date, Subject, the message and its 📎 attachments: the activity's documents), Crestline's letter in the
       document viewer, the call with Derek Lawson or Angela on the phone;
     · RIGHT, where the work is done: LSH CaseWorX (the intake audit, today's tasks, claim notes, the close-out),
       a spreadsheet (the coverage worksheet, the rental ledger, the counter calculator), the estimate and valuation
       reviews, Outlook's New message (the email to Derek, the coverage memo), Word (the counter letter), a redline
       of Crestline's release;
     · under it, the activity bar (← Back · n / 4 · Next: …), always on the screen.
   Each window scrolls inside itself like the real app; the page never scrolls (the One Screen rule).

   Only the frame is new: every field, button, id, handler, answer key and grade is the activity's own, moved as is
   into its window (nothing is re-drawn), so saved work, scoring and the AI review are untouched. A screen the tool
   draws again is framed again. Phones and small windows (under 1001 × 480) get the same windows stacked, on the
   ordinary scrolling page. The mapping is APPS ("<tool id>:<activity number>"). Loaded after js/pd-skillbuilders.js.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof document === "undefined") return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const FILE = "Carter, Angela · PD · Crestline CMI-26-0918-4471";
const ME = "PD Specialist";
// apps: icon, name, accent
const APP = {
  mail:   {i: "📧", n: "Outlook", c: "#1F5FAD"},
  phone:  {i: "☎️", n: "LSH CommX · Phone", c: "#137333"},
  docs:   {i: "📄", n: "Document Viewer", c: "#B3261E"},
  cms:    {i: "🗂", n: "LSH CaseWorX", c: "#1E2340"},
  sheet:  {i: "📊", n: "Excel", c: "#107C41"},
  word:   {i: "📝", n: "Word", c: "#2B579A"},
  web:    {i: "🌐", n: "Browser", c: "#5F6368"},
  est:    {i: "🔧", n: "Estimate Review", c: "#A34E14"}
};
const RACHEL = "Rachel Owens <rowens@lsh-firm.example> (BI Case Manager)";
const MICHAEL = "Michael Grant <mgrant@lsh-firm.example> (Handling Attorney)";
const DEREK = "Derek Lawson <dlawson@crestlinemutual.example> (Crestline PD Adjuster)";
const PRIYA = "Priya Shah <pshah@crestlinemutual.example> (Crestline Total Loss)";
/* each activity: when it lands, where it comes from (src) and where it is worked (work) */
const APPS = {
  "pdSetup1:1": {when: "Mon 09/21/2026 · 11:20 AM", ping: "New file assigned: Carter, Angela (PD)",
    src: {a: "mail", t: "Inbox · New PD file", from: RACHEL, to: ME, subj: "New PD file — Angela Carter (RAV4, rear-ended 09/18). Intake packet attached", att: "Intake packet"},
    work: {a: "cms", t: "Carter, Angela › PD Intake › Audit the packet", menu: ["File", "Intake", "Documents", "Claims", "Notes"]}},
  "pdSetup1:2": {when: "Mon 09/21/2026 · 11:45 AM", ping: "Michael Grant: “What are we opening today?”",
    src: {a: "mail", t: "Inbox", from: MICHAEL, to: ME, cc: RACHEL, subj: "Carter PD — today's plan?"},
    work: {a: "cms", t: "Tasks › Today, 09/21 › Carter, Angela (PD)", menu: ["Tasks", "Claims", "Calendar", "Notes"]}},
  "pdSetup1:3": {when: "Mon 09/21/2026 · 1:10 PM", ping: "Call ended · Crestline Mutual Claims · 14:32",
    src: {a: "phone", t: "Call log · Crestline Mutual Claims", from: "Crestline Mutual Claims · (555) 640-2280", to: ME, subj: "Outbound call · Open the third-party PD claim"},
    work: {a: "cms", t: "Carter, Angela › Claim Notes › New note", menu: ["Notes", "Claims", "Contacts", "Documents"]}},
  "pdSetup1:4": {when: "Mon 09/21/2026 · 3:30 PM", ping: "Calling Angela Carter (client)…",
    src: {a: "phone", t: "Outbound call · Angela Carter (client)", from: "Angela Carter (client) · mobile", to: ME, subj: "Day-one client call: the plan"},
    work: {a: "cms", t: "Carter, Angela › PD File Setup", menu: ["Client", "Vehicle", "Claims", "Contacts", "Tasks"]}},
  "pdCoverage2:1": {when: "Thu 09/24/2026 · 9:05 AM", ping: "Scanned mail: Crestline Mutual letter (09/24)",
    src: {a: "docs", t: "Dec pages + Crestline letter 09/24", from: "Crestline Mutual · Harbor Point Insurance", to: ME, subj: "Both declarations pages and Crestline's 09/24 letter", att: "Documents"},
    work: {a: "sheet", t: "Carter PD — Coverage Worksheet.xlsx", menu: ["Home", "Insert", "Data", "Review"]}},
  "pdCoverage2:2": {when: "Thu 09/24/2026 · 10:40 AM", ping: "Michael Grant: “Verify before we rely on it”",
    src: {a: "mail", t: "Inbox", from: MICHAEL, to: ME, subj: "Verify both policies before we rely on them"},
    work: {a: "sheet", t: "Carter PD — Coverage Verification.xlsx", menu: ["Home", "Insert", "Data", "Review"]}},
  "pdCoverage2:3": {when: "Thu 09/24/2026 · 1:15 PM", ping: "Rachel Owens: 5 files need a coverage path",
    src: {a: "mail", t: "Inbox", from: RACHEL, to: ME, subj: "Five files from the team — how would you route each?"},
    work: {a: "cms", t: "Coverage Triage › 5 files", menu: ["Files", "Coverage", "Assign", "Notes"]}},
  "pdCoverage2:4": {when: "Thu 09/24/2026 · 4:20 PM", ping: "Michael Grant: “Coverage memo by end of day”",
    src: {a: "mail", t: "Inbox", from: MICHAEL, to: ME, cc: RACHEL, subj: "Coverage memo on Carter, please — by EOD"},
    work: {a: "mail", t: "New message — Coverage memo", to: "Michael Grant", cc: "Rachel Owens", subj: "Carter, Angela — PD coverage memo", menu: ["Send", "Attach", "Format", "Review"]}},
  "pdRental3:1": {when: "Wed 09/30/2026 · 9:00 AM", ping: "Metro Car Rental: rental agreement RA attached",
    src: {a: "docs", t: "Metro Car Rental agreement + Crestline letters", from: "Metro Car Rental · Crestline Mutual", to: ME, subj: "Rental agreement and Crestline's rental letters", att: "Documents"},
    work: {a: "sheet", t: "Carter PD — Rental Ledger.xlsx", menu: ["Home", "Formulas", "Data", "Review"]}},
  "pdRental3:2": {when: "Wed 09/30/2026 · 10:15 AM", ping: "3 invoices received: rental, tow yard, carrier",
    src: {a: "mail", t: "Inbox · Billing", from: "Metro Car Rental · Metro Towing · Crestline Mutual", to: ME, subj: "Charges on the Carter file — who pays what?"},
    work: {a: "cms", t: "Carter, Angela › Charges & Payors", menu: ["Charges", "Payors", "Ledger", "Notes"]}},
  "pdRental3:3": {when: "Wed 09/30/2026 · 11:30 AM", ping: "Riverside Collision Center: teardown findings",
    src: {a: "docs", t: "Metro Towing storage invoice + Crestline field estimate", from: "Metro Towing · Crestline Mutual · Riverside Collision Center", to: ME, subj: "Storage bill and the estimate vs. the shop's findings", att: "Documents"},
    work: {a: "est", t: "Estimate Review — Crestline field estimate vs. Riverside", menu: ["Lines", "Parts", "Labor", "Notes"]}},
  "pdRental3:4": {when: "Wed 09/30/2026 · 2:05 PM", ping: "Riverside: Supplement S1 ($15,379.65) — no reply from Crestline",
    src: {a: "mail", t: "Inbox", from: "Riverside Collision Center <estimates@riverside-collision.example>", to: ME, subj: "Carter RAV4 — Supplement S1 ($15,379.65) sent to Crestline 09/29"},
    work: {a: "mail", t: "New message — to the adjuster", to: "Derek Lawson (Crestline)", subj: "Carter / CMI-26-0918-4471 — Supplement S1 and next steps", menu: ["Send", "Attach", "Format", "Review"]}},
  "pdTotal4:1": {when: "Mon 10/05/2026 · 9:20 AM", ping: "Priya Shah: total loss offer $27,221.63",
    src: {a: "mail", t: "Inbox", from: PRIYA, to: ME, subj: "Total loss settlement offer — valuation report VR-26-18840 attached", att: "Valuation report"},
    work: {a: "sheet", t: "Carter PD — Valuation Audit.xlsx", menu: ["Home", "Formulas", "Data", "Review"]}},
  "pdTotal4:2": {when: "Mon 10/05/2026 · 11:00 AM", ping: "PD team: 5 local listings pulled",
    src: {a: "web", t: "Local listings · 2022 Toyota RAV4 XLE Premium", from: "PD team (shared search)", to: ME, subj: "Five local listings for comparables", att: "Listings"},
    work: {a: "cms", t: "Carter, Angela › Total Loss › Comparables", menu: ["Valuation", "Comparables", "Counter", "Notes"]}},
  "pdTotal4:3": {when: "Mon 10/05/2026 · 1:30 PM", ping: "Michael Grant: “Build the counter from the comps”",
    src: {a: "mail", t: "Inbox", from: MICHAEL, to: ME, subj: "Carter total loss — build the counter from your three comps"},
    work: {a: "sheet", t: "Carter PD — Counter Calculator.xlsx", menu: ["Home", "Formulas", "Data", "Review"]}},
  "pdTotal4:4": {when: "Tue 10/06/2026 · 10:00 AM", ping: "Reminder: rental ends Thu 10/08",
    src: {a: "phone", t: "Scheduled call · Priya Shah (Crestline Total Loss)", from: "Priya Shah · Crestline Total Loss desk", to: ME, subj: "Counter in writing, then the negotiation call"},
    work: {a: "word", t: "Carter — Counter-offer letter.docx", menu: ["Home", "Insert", "Layout", "Review"]}},
  "pdClose5:1": {when: "Mon 10/12/2026 · 9:10 AM", ping: "Priya Shah: “Release attached — please have her sign”",
    src: {a: "mail", t: "Inbox", from: PRIYA, to: ME, subj: "Release of All Claims — Carter / CMI-26-0918-4471", att: "Release"},
    work: {a: "word", t: "Release of All Claims (Crestline).docx — Track Changes", menu: ["Review", "Track Changes", "Comments", "Compare"]}},
  "pdClose5:2": {when: "Tue 10/20/2026 · 9:30 AM", ping: "Crestline: payment issues today",
    src: {a: "mail", t: "Inbox", from: "Riverbank Auto Finance <payoffs@riverbank-auto.example>", to: ME, subj: "Payoff letter — good through 10/15/2026", att: "Payoff letter"},
    work: {a: "sheet", t: "Carter PD — Settlement & Payment Routing.xlsx", menu: ["Home", "Formulas", "Data", "Review"]}},
  "pdClose5:3": {when: "Tue 10/20/2026 · 1:00 PM", ping: "Michael Grant: “Ready to close PD?”",
    src: {a: "mail", t: "Inbox", from: MICHAEL, to: ME, cc: RACHEL, subj: "Can we close the Carter PD file?"},
    work: {a: "cms", t: "Carter, Angela › PD › Close-out checklist", menu: ["Close-out", "Documents", "Ledger", "Notes"]}},
  "pdClose5:4": {when: "Tue 10/20/2026 · 3:45 PM", ping: "Call ended · Angela Carter · 11:08",
    src: {a: "phone", t: "Call log · Angela Carter (client)", from: "Angela Carter (client) · mobile", to: ME, subj: "The release call"},
    work: {a: "cms", t: "Carter, Angela › Closing note & BI handoff → Rachel Owens", menu: ["Notes", "Handoff", "Documents", "Close"]}}
};
const SRC_KEEP = ".pd-intro, .pd-scn, .pd-docs";   // what goes in the left window (the rest is the work)

const on = () => typeof state !== "undefined" && state.view === "tool" && /^pd[A-Z]/.test(String(state.toolId || "")) && !!document.querySelector("#toolBody .wizard-screen");
const big = () => innerWidth >= 1001 && innerHeight >= 480;
function who(){ const n = (typeof cleanName === "function" ? cleanName(state.traineeName) : state.traineeName) || ""; return n || (state.isAdmin ? "Trainer" : "Trainee"); }

function bar(a, title){
  const A = APP[a] || APP.cms;
  return `<div class="ws-bar" style="--ws-c:${A.c}"><span class="ws-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ws-app">${A.i} ${E(A.n)}</span><span class="ws-ttl">${E(title)}</span></div>`;
}
function srcHead(s){
  if(s.a === "phone") return `<div class="ws-call"><span class="ws-call-ic" aria-hidden="true">📞</span><div><b>${E(s.from)}</b><small>${E(s.subj)}</small></div><span class="ws-call-st">● Recorded for training</span></div>`;
  return `<div class="ws-hdr"><div class="ws-subj">${E(s.subj)}</div>
    <dl><dt>From</dt><dd>${E(s.from)}</dd><dt>To</dt><dd>${E(s.to)}</dd>${s.cc ? `<dt>Cc</dt><dd>${E(s.cc)}</dd>` : ""}</dl></div>`;
}
function workHead(w){
  const menu = `<div class="ws-menu">${(w.menu || []).map((m, i) => `<span class="${i === 0 ? "on" : ""}">${E(m)}</span>`).join("")}</div>`;
  if(w.a === "mail") return menu + `<div class="ws-compose"><span>To</span><b>${E(w.to)}</b>${w.cc ? `<span>Cc</span><b>${E(w.cc)}</b>` : ""}<span>Subject</span><b>${E(w.subj)}</b></div>`;
  return menu;
}
function frameScreen(scr, key){
  if(scr.querySelector(".ws-desk")) return;   // framed already (the frame is never framed again)
  const cfg = APPS[key]; if(!cfg) return;
  const part = scr.querySelector(".pd-part"); if(!part) return;
  const desk = document.createElement("div"); desk.className = "ws-desk";
  desk.innerHTML = `<section class="ws-win ws-src">${bar(cfg.src.a, cfg.src.t)}<div class="ws-body"><div class="ws-time">${E(cfg.when)}</div>${srcHead(cfg.src)}<div class="ws-msg"></div></div></section>
    <section class="ws-win ws-work">${bar(cfg.work.a, cfg.work.t)}${workHead(cfg.work)}<div class="ws-body"></div></section>`;
  const msg = desk.querySelector(".ws-msg"), work = desk.querySelector(".ws-work .ws-body");
  [...part.children].filter(ch => !ch.classList.contains("ws-desk")).forEach(ch => {
    if(ch.matches(SRC_KEEP)){
      if(ch.matches(".pd-docs") && cfg.src.att){ const h = document.createElement("div"); h.className = "ws-att"; h.textContent = `📎 ${cfg.src.att}`; msg.appendChild(h); }
      msg.appendChild(ch);
    } else work.appendChild(ch);
  });
  if(!msg.children.length) msg.innerHTML = `<p class="ws-none">Open the activity on the right.</p>`;
  else if(cfg.src.a === "mail"){   // a message reads like one: a greeting and the sender's sign-off
    const first = String(who()).split(/\s+/)[0];
    msg.insertAdjacentHTML("afterbegin", `<p class="ws-hi">Hi ${E(first)},</p>`);
    const sig = (/^([A-Z][a-z]+) [A-Z][a-z]+ </.exec(cfg.src.from) || [])[1] || String(cfg.src.from).split(/[<·(]/)[0].trim();
    const docs = msg.querySelector(".ws-att");
    (docs || msg.lastChild).insertAdjacentHTML(docs ? "beforebegin" : "afterend", `<p class="ws-sig">Thanks,<br><b>${E(sig)}</b></p>`);
  }
  part.appendChild(desk);
  scr.dataset.ws = key;
  scr.classList.add("ws-screen");
}
function strip(){
  const shell = document.querySelector("#toolBody") ; if(!shell) return;
  const i = (typeof toolState !== "undefined" && toolState.wizardIndex) || 0;
  const cfg = APPS[`${state.toolId}:${i + 1}`]; if(!cfg) return;
  let s = document.getElementById("wsStrip");
  const html = `<span class="ws-os">🖥 PD Specialist Workstation</span><span class="ws-me">👤 ${E(who())} · ${ME}</span>
    <span class="ws-file">📂 ${E(FILE)}</span><span class="ws-ping" title="Just came in">🔔 ${E(cfg.ping)}</span><span class="ws-clock">🗓 ${E(cfg.when)}</span>`;
  if(!s){ s = document.createElement("div"); s.id = "wsStrip"; s.className = "ws-strip"; s.setAttribute("role", "status"); shell.parentNode.insertBefore(s, shell); }
  if(s.innerHTML !== html) s.innerHTML = html;
}
/* one screen: the desk takes the room the page has left, above the activity bar */
function fit(){
  const main = document.querySelector("#app > main");
  document.body.classList.toggle("ws-fit", on() && big());
  if(!on()) return;
  document.querySelectorAll("#toolBody .ws-desk").forEach(d => d.style.height = "");
  if(!big()) return;
  const scr = [...document.querySelectorAll("#toolBody .wizard-screen")].find(x => x.style.display !== "none");
  const desk = scr && scr.querySelector(".ws-desk"); if(!desk || !main) return;
  const nav = document.querySelector("#toolBody .wizard-nav");
  const navH = nav ? nav.getBoundingClientRect().height + 12 : 0;
  const top = desk.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
  const room = main.clientHeight - top - navH - 14;
  desk.style.height = Math.max(260, Math.floor(room)) + "px";
  if(main.scrollTop) main.scrollTop = 0;
}
function skin(){
  if(!on()){ document.body.classList.remove("ws-fit"); const s = document.getElementById("wsStrip"); if(s && !(typeof state !== "undefined" && state.view === "tool")) s.remove(); return; }
  document.querySelectorAll("#toolBody .wizard-screen").forEach(s => frameScreen(s, `${state.toolId}:${(+s.dataset.wizardIdx) + 1}`));
  strip(); fit();
}
window.pdWorkstation = {APPS, skin, fit};

const __after = window.afterRender;
if(typeof __after === "function"){
  window.afterRender = function(){ const r = __after.apply(this, arguments); skin(); setTimeout(skin, 0); setTimeout(fit, 250); return r; };
}
if(typeof window.wizardGoTo === "function"){
  const __go = window.wizardGoTo;
  window.wizardGoTo = function(){ const r = __go.apply(this, arguments); skin(); return r; };
}
let queued = false;
new MutationObserver(() => {
  if(queued || !on()) return;
  queued = true; requestAnimationFrame(() => { queued = false; skin(); });
}).observe(document.documentElement, {childList: true, subtree: true});
window.addEventListener("resize", () => { if(on()) fit(); });

const st = document.createElement("style"); st.id = "pd-workstation"; st.textContent = `
/* ---------- the workstation bar ---------- */
.ws-strip{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;margin:0 0 10px;padding:8px 16px;border-radius:12px;
  background:linear-gradient(90deg,#0F1226 0%,#1E2340 60%,#2B3157 100%);color:#E6E8F2;font:700 14px/1.3 'Inter',system-ui,sans-serif;box-shadow:inset 0 -2px 0 #DB8437;}
.ws-strip .ws-os{font:800 12.5px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#F2A65E;}
.ws-strip .ws-file{color:#fff;}
.ws-strip .ws-ping{flex:1 1 220px;min-width:0;color:#FFE2BF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ws-strip .ws-clock{margin-left:auto;padding:3px 12px;border-radius:999px;background:#fff;color:#1E2340;font-weight:800;white-space:nowrap;}
/* ---------- the desk: two app windows side by side ---------- */
#toolBody .wizard-screen.ws-screen > .lab-kicker,#toolBody .wizard-screen.ws-screen > h3{display:none;}
#toolBody .ws-screen .pd-part{padding:0 !important;border:0 !important;background:none !important;box-shadow:none !important;}
.ws-desk{display:grid;grid-template-columns:minmax(0,40fr) minmax(0,60fr);gap:14px;min-height:320px;}
.ws-win{display:flex;flex-direction:column;min-height:0;border:1px solid #C9CFE0;border-radius:12px;background:#fff;overflow:hidden;
  box-shadow:0 18px 40px -26px rgba(22,24,41,.55),0 2px 6px rgba(22,24,41,.06);}
.ws-bar{flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:8px 12px;background:linear-gradient(180deg,#F7F8FB,#E9ECF4);border-bottom:1px solid #D5DAE6;border-top:4px solid var(--ws-c);
  font:700 14px/1.2 'Inter',system-ui,sans-serif;color:#2B3147;}
.ws-dots{display:flex;gap:6px;} .ws-dots i{width:11px;height:11px;border-radius:50%;background:#E5675B;display:block;} .ws-dots i:nth-child(2){background:#E9B949;} .ws-dots i:nth-child(3){background:#5DBB63;}
.ws-app{font-weight:900;color:var(--ws-c);white-space:nowrap;} .ws-ttl{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1E2340;font-weight:800;}
.ws-menu{flex:0 0 auto;display:flex;gap:2px;padding:4px 10px;background:#FBFCFE;border-bottom:1px solid #E3E6EE;font:700 13.5px 'Inter',system-ui,sans-serif;color:#3B4160;}
.ws-menu span{padding:4px 10px;border-radius:6px;} .ws-menu span.on{background:#E8ECF6;color:#1E2340;}
.ws-compose{flex:0 0 auto;display:grid;grid-template-columns:auto 1fr;gap:4px 12px;padding:8px 14px;border-bottom:1px solid #E3E6EE;font:600 15px 'Inter',system-ui,sans-serif;color:#3B4160;}
.ws-compose b{color:#1E2340;font-weight:800;}
.ws-body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:14px 16px 18px;}
.ws-src .ws-body{background:#FCFCFE;}
.ws-time{font:800 12.5px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;color:#5F6368;margin:0 0 6px;}
.ws-hdr{border-bottom:1px solid #E3E6EE;padding:0 0 10px;margin:0 0 12px;}
.ws-subj{font:900 19px/1.3 'Inter',system-ui,sans-serif;color:#141A2E;margin:0 0 8px;}
.ws-hdr dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:0;font:600 14.5px/1.4 'Inter',system-ui,sans-serif;}
.ws-hdr dt{color:#5F6368;font-weight:800;} .ws-hdr dd{margin:0;color:#1E2340;}
.ws-call{display:flex;align-items:center;gap:12px;padding:12px 14px;margin:0 0 12px;border-radius:12px;background:linear-gradient(135deg,#0F3D24,#137333);color:#fff;}
.ws-call-ic{font-size:26px;} .ws-call b{display:block;font:900 16.5px 'Inter',system-ui,sans-serif;} .ws-call small{display:block;font:700 14px 'Inter',system-ui,sans-serif;color:#D7F0DF;}
.ws-call-st{margin-left:auto;font:800 12.5px 'Inter',system-ui,sans-serif;color:#FFD9D6;white-space:nowrap;}
.ws-att{font:800 14px 'Inter',system-ui,sans-serif;color:#1E2340;margin:14px 0 6px;padding-top:10px;border-top:1px dashed #D5DAE6;}
.ws-none{color:#5F6368;font-weight:700;}
.ws-work .ws-body > h3.lab-sub{margin-top:0 !important;font-size:21px !important;}
.ws-hi{margin:0 0 8px !important;font-weight:700 !important;} .ws-sig{margin:12px 0 0 !important;font-weight:600 !important;color:#2B3147 !important;} .ws-sig b{font-weight:800;}
body.ws-fit #app > main > :has(> .nav-back-row){display:inline-flex !important;vertical-align:middle;margin:0 10px 6px 0 !important;}
body.ws-fit #app > main > .back-link{vertical-align:middle;}
/* ---------- One Screen: the page itself never scrolls on a desk ---------- */
body.ws-fit #app > main{overflow:hidden !important;}
body.ws-fit #app > main .nav-back-row,body.ws-fit #app > main > .back-link{display:inline-flex;margin:0 10px 6px 0 !important;}
body.ws-fit .lab-hero{display:flex !important;flex-wrap:nowrap;align-items:center;gap:8px 14px;padding:8px 16px !important;margin:0 0 8px !important;border-radius:14px !important;min-height:0 !important;}
body.ws-fit .lab-hero > p,body.ws-fit .lab-hero .lab-chips{display:none !important;}
body.ws-fit .lab-hero .lab-hero-top{display:contents !important;}
body.ws-fit .lab-hero .eyebrow{order:2;margin:0 !important;white-space:nowrap;}
body.ws-fit .lab-hero h1{order:1;font-size:23px !important;margin:0 !important;display:flex;align-items:center;gap:10px;white-space:nowrap;}
body.ws-fit .lab-hero .lab-hero-actions{order:3;margin-left:auto !important;flex-wrap:nowrap;}
body.ws-fit .lab-hero .lab-ic{width:32px !important;height:32px !important;font-size:17px !important;}
body.ws-fit #app > main{padding-top:10px !important;}
body.ws-fit .ws-strip{flex-wrap:nowrap;padding:6px 14px;margin:0 0 8px;font-size:13.5px;}
body.ws-fit .ws-strip > span{white-space:nowrap;}
body.ws-fit .ws-strip .ws-file{min-width:0;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;}
body.ws-fit .ws-strip .ws-me{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;}
body.ws-fit #toolBody .wizard-tab{padding-top:5px !important;padding-bottom:5px !important;}
body.ws-fit .lab-shell.tool-shell{padding:8px 12px 8px !important;margin:0 !important;}
body.ws-fit #toolBody .wizard-tabs{margin:0 0 8px !important;padding:3px !important;}
body.ws-fit #toolBody .wizard-part-label{display:none !important;}
body.ws-fit #toolBody .wizard-nav{margin:8px 0 0 !important;padding:6px 0 0 !important;}
body.ws-fit #toolBody .wizard-nav .btn{padding-top:8px !important;padding-bottom:8px !important;}
body.ws-fit .lab-attempt-banner{margin:0 0 8px !important;padding:6px 12px !important;font-size:14px !important;}
@media (max-width:1000px),(max-height:479px){ .ws-desk{grid-template-columns:1fr;} .ws-strip .ws-clock{margin-left:0;} }
`;
document.head.appendChild(st);
})();
