/* ============================================================
   🛡 The Admin screen in sections, the EA / PA way (EA-PA-TRAINING's js/eapa-admin-shell.js, adapted to this course).

   Two section pills: 🏅 Scorecard and 🛡 Admin Master Control. Every admin tab keeps its own render function; this
   file wraps renderAdmin and puts the tabs in their sections.
     🏅 Scorecard            the default: sub-tabs 🏅 Scorecards (the standard LSH Scorecard, js/lsh-scorecard.js with
                             js/pd-scorecard-setup.js; its own hero and batch picker) · 🏆 Rankings · 👥 Trainees & Actions
                             (a navy batch banner with every batch button in it, the trainees table with every row's buttons
                             in view, then 📈 Activities) · 💬 Trainee Feedback. The old Rankings, Trainee Feedback and
                             🏅 Scorecards tabs open this page.
     🛡 Admin Master Control Trainee Audit & Settings (audit), 📁 Batch Folders, 📋 SOP Reference, 🧑‍🏫 Trainer Cues,
                             ✏️ Content Studio, 📋 Activities, 🗣 Feedback Style, and any tab another script adds — each
                             with its heading as the same navy banner and its content on one solid white panel.
   Loaded after js/pd-scorecard-setup.js. Remove its <script> tag to go back to the one row of tabs.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof renderAdmin !== "function") return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const Q = s => E(String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/'/g, "\\'"));
const KICKER = "Legal Support Help · Property Damage Claims Track";
const MERGED = ["rankings", "tfeedback", "scorecard", "scorecards"];   // (tabs that open the 🏅 Scorecard page)
const ADMIN_TABS = [["audit", "⚙ Trainee Audit & Settings"], ["batches", "📁 Batch Folders"], ["sop", "📋 SOP Reference"], ["cues", "🧑‍🏫 Trainer Cues"], ["studio", "✏️ Content Studio"], ["activities", "📋 Activities"], ["fbstyle", "🗣 Feedback Style"]];

const keysAll = () => typeof bfKeys === "function" ? bfKeys()
  : Array.from(new Set((state.adminData || []).map(batchKey))).sort();
const isArch = k => typeof bfIsArchived === "function" ? bfIsArchived(k) : false;
// (a Batch ID is B + MMDDYY: the newest batch with trainees still in it is the one a trainer opens on)
const dateOf = k => { const m = /^B?(\d{2})(\d{2})(\d{2})$/i.exec(String(k || "")); return m ? `20${m[3]}${m[1]}${m[2]}` : ""; };
function pickBatch(){
  const keys = keysAll().filter(k => k !== (typeof NO_BATCH !== "undefined" ? NO_BATCH : "__none__") || keysAll().length === 1);
  if(state.scBatch && keysAll().includes(state.scBatch)) return state.scBatch;
  const live = keys.filter(k => !isArch(k));
  const by = (live.length ? live : keys).slice().sort((a, b) => dateOf(b).localeCompare(dateOf(a)) || String(b).localeCompare(String(a)));
  return by[0] || null;
}
const askedOf = r => !!(r && r.labResetRequestedAt && (!r.labAttemptsResetAt || r.labResetRequestedAt > r.labAttemptsResetAt));
// a page's own heading (eyebrow + h1 + its intro line) taken off, for a part shown under the Scorecard's own headings
const bare = html => String(html || "").replace(/^\s*<p class="eyebrow">[^<]*<\/p>\s*<h1[^>]*>[\s\S]*?<\/h1>\s*(<p style="color:var\(--ink-soft\)[^>]*>[\s\S]*?<\/p>)?/, "");

function pills(sec){
  return `<div class="eash-pills" role="tablist">
    <button type="button" class="eash-pill ${sec === "scorecard" ? "on" : ""}" onclick="PDShell.go('scorecard')">🏅 Scorecard</button>
    <button type="button" class="eash-pill ${sec === "admin" ? "on" : ""}" onclick="PDShell.go('audit')">🛡 Admin Master Control</button></div>`;
}
function adminTabs(tab){
  return `<div class="admin-tabs eash-tabs eash-subs">${ADMIN_TABS.map(([id, l]) => `<button class="admin-tab-btn eash-sub-b ${tab === id ? "active on" : ""}" onclick="PDShell.go('${id}')">${l}</button>`).join("")}</div>`;
}

// 🏅 Scorecards: the standard LSH Scorecard (js/lsh-scorecard.js, js/pd-scorecard-setup.js). It reads every trainee by
// itself, with its own batch picker, so it is drawn without waiting for the admin ledger
const SUBS = [["cards", "🏅 Scorecards"], ["ranks", "🏆 Rankings"], ["people", "👥 Trainees & Actions"], ["fb", "💬 Trainee Feedback"]];
const hasStd = () => !!(window.LSHScorecard && LSHScorecard.adminHtml);
const subOf = () => SUBS.some(x => x[0] === state.scSub) && (state.scSub !== "cards" || hasStd()) ? state.scSub : (hasStd() ? "cards" : "people");
const subTabs = sub => `<nav class="eash-subs" role="tablist">${SUBS.filter(x => x[0] !== "cards" || hasStd()).map(([id, l]) => `<button type="button" role="tab" class="eash-sub-b ${sub === id ? "on" : ""}" onclick="PDShell.sub('${id}')">${l}</button>`).join("")}</nav>`;
const part = (id, title, note, html) => `<section class="eash-part" id="eash-${id}">${title ? `<h3 class="eash-h">${title}</h3>` : ""}${note ? `<p class="eash-note">${note}</p>` : ""}${html}</section>`;
/* 👥 Trainees & Actions: the batch's trainee rows, then 📈 Activities — each part drawn by its own function, as on the
   batch folder page */
function peopleHtml(k){
  state.batchFolder = k;
  const members = typeof batchMembers === "function" ? batchMembers(k) : [];
  const sub0 = state.batchSub;
  state.batchSub = "registry"; const people = renderBatchFolderBody();
  state.batchSub = "activities"; const acts = members.length ? renderBatchFolderBody() : `<div class="empty-note">No activity yet.</div>`;
  state.batchSub = sub0 === "activities" || sub0 === "rankings" || sub0 === "feedback" ? "registry" : (sub0 || "registry");
  return part("people", "👥 Trainees & Actions", "Every trainee in the batch: where they are, their scores, the feedback to write, and every action — ✍ Feedback, 🎓 Certificate, ↺ Reset Attempts, ♻ Restore, Revoke — on their row.", people) + part("acts", "📈 Activities", "Where each trainee is, and when they were last active.", acts);
}
function scorecardHtml(){
  if(subOf() === "cards") return `<div class="eash-page">${subTabs("cards")}${LSHScorecard.adminHtml()}</div>`;
  if(state.adminLoading || !state.adminData){
    return `<div class="card" style="padding:40px;text-align:center;color:var(--ink-soft);">Loading trainee ledger…</div>`;
  }
  if(!state.tfbAdmin && typeof loadTraineeFeedbackAdmin === "function") setTimeout(() => loadTraineeFeedbackAdmin(), 0);
  const k = pickBatch();
  if(!k) return `<div class="eash-banner"><p class="eash-k">${KICKER}</p><h2>🏅 Scorecard</h2></div><div class="empty-note">No trainees yet — a batch appears here as trainees register.</div>`;
  state.batchFolder = k; state.scFolder = k;
  const members = typeof batchMembers === "function" ? batchMembers(k) : [];
  const all = (state.adminData || []).filter(r => batchKey(r) === k), arch = isArch(k);
  const asked = members.filter(askedOf);
  const kq = Q(k);
  const opts = keysAll().map(x => `<option value="${E(x)}" ${x === k ? "selected" : ""}>${E(folderLabel(x))}${isArch(x) ? " (archived)" : ""}</option>`).join("");
  const banner = `<div class="eash-banner">
      <div class="eash-banner-t"><p class="eash-k">${KICKER}</p><h2>🏅 Scorecard · ${E(folderLabel(k))}</h2>
        <p class="eash-sub">${members.length} trainee${members.length === 1 ? "" : "s"}${all.length > members.length ? ` · ${all.length - members.length} archived hidden` : ""}${arch ? " · 🗄 archived batch" : ""}</p></div>
      <div class="eash-acts">
        <label class="eash-f">Batch <select onchange="PDShell.batch(this.value)">${opts}</select></label>
        ${arch ? "" : `<label class="eash-chk"><input type="checkbox" ${state.batchShowArchived ? "checked" : ""} onchange="state.batchShowArchived=this.checked;render()"> Include archived</label>`}
        <button class="btn btn-sm eash-b" onclick="refreshAdminData();if(typeof loadTraineeFeedbackAdmin==='function')loadTraineeFeedbackAdmin()">🔄 Refresh</button>
        ${typeof bfExportCsv === "function" ? `<button class="btn btn-sm eash-b" onclick="bfExportCsv('${kq}')" title="Spreadsheet of every trainee's progress and scores">⬇ Records (CSV)</button>` : ""}
        ${typeof bfExportJson === "function" ? `<button class="btn btn-sm eash-b" onclick="bfExportJson('${kq}')" title="Complete backup of this batch's records and feedback">⬇ Full backup (JSON)</button>` : ""}
        ${typeof downloadCohortPdf === "function" ? `<button class="btn btn-sm eash-b" onclick="downloadCohortPdf()">⬇ Cohort Report</button>` : ""}
        ${arch ? (typeof confirmUnarchiveBatch === "function" ? `<button class="btn btn-sm eash-o" onclick="confirmUnarchiveBatch('${kq}')">↩ Restore batch</button>` : "")
          : k !== NO_BATCH && members.some(r => !r.archived) ? `<button class="btn btn-sm eash-b eash-danger" onclick="confirmArchiveBatch('${kq}')">📦 Archive This Batch</button>` : ""}
        ${asked.length ? `<button class="btn btn-sm eash-o" onclick="PDShell.asked()" title="${E(asked.map(r => cleanName(r.name) || r.id).join(", "))}">🙋 ${asked.length} asked for more attempts</button>` : ""}
      </div></div>`;
  const fb = typeof renderAdminTraineeFeedback === "function" ? bare(renderAdminTraineeFeedback()) : "";
  // sub-tabs, the Case Management way: 🏅 Scorecards (the standard Scorecard, drawn above) first
  const sub = subOf(), tabs = subTabs(sub);
  let html;
  if(sub === "ranks") html = part("ranks", "🏆 Rankings", "Every trainee ranked on their scores.", typeof renderAdminRankings === "function" ? bare(renderAdminRankings()) : "");
  else if(sub === "fb") html = part("fb", "💬 Trainee Feedback", "What trainees think of the platform, lessons, facilitator, Practice Lab and assessments.", fb);
  // (in #adminRowsWrap, the box every row action redraws — View Detail, the audit strips once loaded: QA crawl 3, they
  // did nothing on this tab)
  else html = `<div id="adminRowsWrap" data-pd-shell="people">${peopleHtml(k)}</div>`;
  return `<div class="eash-page">${banner}${tabs}${html}</div>`;
}

/* a row action redraws #adminRowsWrap with renderAdminRows(): on this tab that box holds 👥 Trainees & Actions */
if(typeof renderAdminRows === "function"){
  const __rows = renderAdminRows;
  renderAdminRows = window.renderAdminRows = function(){
    const w = document.getElementById("adminRowsWrap");
    if(state.isAdmin && state.view === "admin" && w && w.dataset.pdShell === "people" && state.adminData){ const k = pickBatch(); if(k) return peopleHtml(k); }
    return __rows.apply(this, arguments);
  };
}
const __admin = renderAdmin;
renderAdmin = function(){
  if(!state.isAdmin) return __admin.apply(this, arguments);
  // (the old Rankings tab opens the 🏆 Rankings & Progress Report sub-tab)
  if(state.adminTab === "rankings" || state.adminTab === "rankreport"){ state.adminTab = "scorecard"; state.scSub = "ranks"; }
  if(state.adminTab === "scorecards"){ state.adminTab = "scorecard"; state.scSub = "cards"; }
  if(!state.adminTab || MERGED.includes(state.adminTab)) state.adminTab = "scorecard";
  if(state.adminTab === "scorecard") return pills("scorecard") + scorecardHtml();
  // 🛡 Admin Master Control: the base page, its tab strip swapped for this section's tabs (a tab another script added stays)
  const out = __admin.apply(this, arguments);
  const m = /<div class="admin-tabs"[^>]*>[\s\S]*?<\/div>/.exec(out);
  if(!m) return pills("admin") + out;
  const extra = [...m[0].matchAll(/<button[^>]*setAdminTab\('([^']+)'\)[^>]*>[\s\S]*?<\/button>/g)].filter(x => !ADMIN_TABS.some(t => t[0] === x[1]) && !MERGED.includes(x[1])).map(x => x[0]).join("");
  const strip = adminTabs(state.adminTab).replace(/<\/div>$/, extra.replace(/class="admin-tab-btn( active)?"/g, (x, on) => `class="admin-tab-btn eash-sub-b${on ? " active on" : ""}"`) + "</div>");
  return pills("admin") + out.slice(0, m.index) + strip + out.slice(m.index + m[0].length);
};

/* 🛡 Admin Master Control in the Scorecard's look: whichever tab is open, its own heading (a page hero, the Settings
   heading with its buttons, a batch's title, or none) becomes the same navy banner as the Scorecard's, with its buttons
   in the banner; then the tab strip; then the tab's content in one solid white panel. Each tab keeps its own render
   function: this only moves its heading and wraps the rest. */
function elite(after, strip){
  const T = document.createElement("template"); T.innerHTML = after;
  const root = T.content;
  const label = ((/class="admin-tab-btn eash-sub-b active on"[^>]*>([\s\S]*?)<\/button>/.exec(strip) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
  let title = "", sub = "", acts = "", head = null, introEl = null;
  const txt = n => n ? n.textContent.replace(/\s+/g, " ").trim() : "";
  const hero = root.querySelector(".page-hero");
  const ap = hero ? null : root.querySelector(".audit-page-head");
  const nh = hero || ap ? null : root.querySelector("h1.no-hero"), noHero = nh ? nh.parentElement : null;
  if(hero){ head = hero; const h = hero.querySelector("h1, h2"); title = txt(h); if(h) h.remove(); const eb = hero.querySelector(".eyebrow"); if(eb) eb.remove();
    const ps = [...hero.querySelectorAll(":scope > p")]; sub = ps.map(x => x.innerHTML).join(" "); ps.forEach(x => x.remove()); acts = hero.innerHTML.trim(); }
  else if(ap){ head = ap; const h = ap.querySelector("h1"); title = txt(h); const box = h && h.parentElement; if(box && box !== ap) box.remove(); else { if(h) h.remove(); const eb = ap.querySelector(".eyebrow"); if(eb) eb.remove(); }
    acts = ap.innerHTML.trim(); const nx = ap.nextElementSibling; if(nx && nx.tagName === "P"){ sub = nx.innerHTML; introEl = nx; } }
  else if(noHero){ head = noHero; title = txt(nh); nh.remove(); acts = noHero.innerHTML.trim(); }
  // (a heading drawn loose at the top: an eyebrow, a title and its intro line, which a later step wraps into a hero)
  const loose = !head && [...root.children].find(n => n.tagName === "H1" || n.tagName === "H2");
  if(loose && [...root.children].indexOf(loose) <= 2){
    title = txt(loose); const pv = loose.previousElementSibling, nx = loose.nextElementSibling;
    if(pv && pv.matches(".eyebrow")) pv.remove();
    if(nx && nx.tagName === "P"){ sub = nx.innerHTML; nx.remove(); }
    loose.remove();
  }
  if(head) head.remove(); if(introEl) introEl.remove();
  if(!title) title = label;
  if(!/^\p{Extended_Pictographic}/u.test(title)) { const ic = (/^(\S+)\s/.exec(label) || [])[1]; if(ic && /\p{Extended_Pictographic}/u.test(ic)) title = ic + " " + title; }
  const box = document.createElement("div"); box.appendChild(root.cloneNode(true));
  const banner = `<div class="eash-banner eash-amc-banner"><div class="eash-banner-t"><p class="eash-k">${KICKER} · Admin Master Control</p><h2>${E(title)}</h2>${sub ? `<p class="eash-sub">${sub}</p>` : ""}</div>${acts ? `<div class="eash-acts">${acts}</div>` : ""}</div>`;
  return `<div class="eash-page eash-amc">${banner}${strip}<section class="eash-part eash-amc-body">${box.innerHTML}</section></div>`;
}
// the outermost wrap, put on once every script has loaded (🎬 Videos and any other tab add themselves after this file):
// the strip's underline follows the tab that is open, then the page is laid out as above
function eliteWrap(){
  if(typeof renderAdmin !== "function" || renderAdmin.__elite) return;
  const inner = renderAdmin;
  renderAdmin = window.renderAdmin = function(){
    const out = inner.apply(this, arguments);
    if(!state.isAdmin || state.adminTab === "scorecard") return out;
    const m = /<div class="admin-tabs eash-tabs eash-subs">[\s\S]*?<\/div>/.exec(out);
    if(!m) return out;
    const tab = state.adminTab;
    const strip = m[0].replace(/<button class="admin-tab-btn[^"]*"([^>]*)>/g, (x, rest) => {
      const id = (/(?:PDShell\.go|setAdminTab)\('([^']+)'\)/.exec(rest) || [])[1];
      return `<button class="admin-tab-btn eash-sub-b${id === tab ? " active on" : ""}"${rest}>`; });
    return out.slice(0, m.index) + elite(out.slice(m.index + m[0].length), strip);
  };
  renderAdmin.__elite = true;
  if(state.view === "admin" && typeof render === "function") render();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", eliteWrap); else setTimeout(eliteWrap, 0);

// every row's buttons in view: no "More ▾" menu (its 🎓 Certificate, ↺ Reset Attempts, ♻ Restore and Revoke sit beside the rest)
if(typeof renderAdminRow === "function" && !renderAdminRow.__eash){
  const __row = renderAdminRow;
  renderAdminRow = function(){
    return String(__row.apply(this, arguments))
      .replace(/<details class="at-more"[^>]*>\s*<summary[^>]*>More ▾<\/summary>\s*<div class="at-menu">/, "")
      .replace(/<\/div><\/details>/, "");
  };
  renderAdminRow.__eash = true;
}

// the rows' live refreshers (a search keystroke, the 30 s poll, a row action) redraw without a batch: on the Scorecard, its batch
if(typeof renderAdminRows === "function" && !renderAdminRows.__eash){
  const __rows = renderAdminRows;
  renderAdminRows = function(onlyBatch){
    if(!onlyBatch && state.adminTab === "scorecard" && state.scFolder) onlyBatch = state.scFolder;
    return __rows.call(this, onlyBatch);
  };
  renderAdminRows.__eash = true;
}

window.PDShell = {
  go(tab){ if(tab === "batches") state.batchFolder = null;   /* (📁 Batch Folders always opens on the list of folders) */ state.adminTab = tab; render(); },
  batch(k){ state.scBatch = k; state.adminSearch = ""; render(); },
  sub(id){ state.scSub = id; render(); },
  jump(id){ const el = document.getElementById("eash-" + id); if(el) el.scrollIntoView({behavior: "smooth", block: "start"}); },
  asked(){ const row = [...document.querySelectorAll(".audit-table .at-asked")][0]; const tr = row && row.closest("tr");
    if(!tr && state.scSub !== "people"){ state.scSub = "people"; render(); return setTimeout(() => PDShell.asked(), 60); }
    if(tr){ tr.scrollIntoView({behavior: "smooth", block: "center"}); tr.classList.add("eash-flash"); setTimeout(() => tr.classList.remove("eash-flash"), 2200); } else PDShell.jump("people"); }
};

const st = document.createElement("style"); st.id = "pd-admin-shell"; st.textContent = `
.eash-pills{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px;}
.eash-pill{font:800 15px 'Inter',system-ui,sans-serif;padding:10px 18px;border-radius:999px;border:2px solid #1E2340;background:#fff;color:#1E2340;cursor:pointer;}
.eash-pill.on{background:#1E2340;color:#fff;box-shadow:inset 0 -3px 0 #DB8437;}
.eash-tabs{background:#fff;border-radius:12px;padding:4px 8px;}
.eash-page{display:flex;flex-direction:column;gap:18px;}
.eash-banner{display:flex;flex-wrap:wrap;gap:14px 20px;align-items:flex-end;justify-content:space-between;background:linear-gradient(135deg,#1E2340,#2B3157);color:#fff;border-radius:16px;padding:20px 22px;border-bottom:4px solid #DB8437;}
.eash-k{margin:0;font-size:14px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#F2A65E;}
.eash-banner h2{margin:4px 0 2px;font-size:28px;color:#fff;font-weight:800;}
.eash-sub{margin:0;font-size:15px;font-weight:700;color:#E6E8F2;}
.eash-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
.eash-f{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14px;color:#E6E8F2;}
.eash-f select{font:700 14px 'Inter',system-ui,sans-serif;padding:7px 10px;border-radius:8px;border:1px solid #4A5070;background:#fff;color:#1E2340;}
.eash-chk{display:flex;align-items:center;gap:6px;font-weight:700;font-size:14px;color:#E6E8F2;cursor:pointer;}
.eash-banner .btn.eash-b{background:#262B45;border:1px solid #5A6080;color:#fff;font-weight:800;}
.eash-banner .btn.eash-b:hover{background:#343A5C;}
.eash-banner .btn.eash-danger{color:#FFD2CC;}
.eash-banner .btn.eash-o{background:var(--gold);border:1px solid #e0a43a;color:var(--gold-ink);font-weight:800;}
.eash-banner .btn.eash-o:hover{background:var(--gold-hover);}
.eash-subs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:2px solid #DCE0EA;}
.eash-sub-b{font:800 15px 'Inter',system-ui,sans-serif;color:#3B4160;background:transparent;border:0;border-bottom:3px solid transparent;margin-bottom:-2px;padding:10px 16px;cursor:pointer;}
.eash-sub-b:hover{color:#1E2340;}
.eash-sub-b.on{color:#1E2340;border-bottom-color:#DB8437;}
/* the Scorecard page takes the window's full width */
@media (min-width:1100px){ body:has(.eash-page) main:not(.main-dash){max-width:none;padding-left:24px;padding-right:24px;} }
/* 📊 the Weekly Progress Report table: the standard look */
.eash-tw{overflow-x:auto;border:1px solid #DCE0EA;border-radius:10px;}
.eash-t{width:100%;min-width:980px;border-collapse:collapse;font:600 14px/1.35 'Inter',system-ui,sans-serif;color:#141A2E;background:#fff;}
.eash-t thead th{background:#262B45;color:#fff;font-weight:800;font-size:13px;text-align:left;padding:8px 10px;border-left:1px solid rgba(255,255,255,.14);}
.eash-t thead tr:last-child th{border-bottom:2px solid #DB8437;}
.eash-t thead th.eash-wk{text-align:center;background:#1E2340;} .eash-t thead th small{font-weight:600;color:#C9CEDD;}
.eash-t td,.eash-t tbody th{padding:8px 10px;border-top:1px solid #E4E7EF;text-align:left;}
.eash-t tbody th{font-weight:800;color:#1E2340;white-space:nowrap;}
.eash-t td.eash-n{text-align:center;white-space:nowrap;} .eash-t td small{color:#5F6368;font-weight:700;}
.eash-rep td.eash-txt{min-width:260px;max-width:380px;line-height:1.45;color:#2E3450;vertical-align:top;}
.eash-rep td,.eash-rep tbody th{vertical-align:top;}
.eash-rep td.eash-attr{min-width:210px;} .eash-rep td.eash-attr span{display:block;font-size:13px;color:#46508A;font-weight:700;} .eash-rep td.eash-attr b{display:block;color:#C77A1D;font-size:16px;letter-spacing:1px;margin-bottom:6px;}
.eash-rep td.eash-prog{white-space:nowrap;font-size:13.5px;}
.eash-rep td.eash-attr b.eash-na{font-size:13px;letter-spacing:0;color:#5F6368;}
.eash-rep thead th{white-space:nowrap;} .eash-rep thead th:nth-child(4),.eash-rep thead th:nth-child(5){white-space:normal;}
.eash-t .eash-hi{background:#E6F4EA;color:#0B5D1E;} .eash-t .eash-mid{background:#FFF4E0;color:#7A4B00;} .eash-t .eash-lo{background:#FCE8E6;color:#A50E0E;}
.eash-jump{display:flex;flex-wrap:wrap;gap:8px;}
.eash-jump a{font:800 14px 'Inter',system-ui,sans-serif;color:#1E2340;background:#fff;border:1px solid #DCE0EA;border-radius:999px;padding:6px 14px;text-decoration:none;}
.eash-jump a:hover{border-color:#DB8437;}
.eash-part{background:#fff;border:1px solid #DCE0EA;border-radius:14px;padding:16px 18px;box-shadow:0 2px 10px rgba(30,35,64,.06);scroll-margin-top:90px;}
.eash-h{margin:0 0 4px;font-size:19px;font-weight:800;color:#1E2340;}
.eash-note{margin:0 0 12px;font-size:14px;font-weight:600;color:#3B4160;max-width:90ch;}
/* the Foundational / Case Management table look: solid white, navy header with the orange rule, 14px bold-ish type */
.eash-page .card,.eash-page .audit-table-card,.eash-page .bf-audit-controls{background:#fff !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;}
.eash-page .audit-table{font-size:14px;color:#141A2E;}
.eash-page .audit-table thead th{background:#262B45;color:#fff;font-size:13px;border-bottom:2px solid #DB8437;padding:10px 12px;}
.eash-page .audit-table td{background:#fff;padding:10px 12px;border-top:1px solid #E4E7EF;font-weight:600;}
.eash-page .audit-table tbody tr:hover td{background:#F8F9FC;}
.eash-page .audit-table small{font-size:12.5px;color:#3B4160;}
.eash-page .audit-table thead th{white-space:normal;word-break:normal;overflow-wrap:normal;hyphens:none;font-size:12px;letter-spacing:.03em;}
.eash-page .audit-table .at-days .ad-cells{flex-wrap:wrap;max-width:128px;}
.eash-page .audit-table .at-act{width:auto;min-width:262px;}
.eash-page .audit-table .at-btns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;min-width:250px;}
.eash-page .audit-table .at-btns .btn{width:100%;font-size:13px;font-weight:700;padding:6px 8px;white-space:normal;line-height:1.2;text-align:center;}
.eash-page .bf-act-row{background:#fff;font-size:14px;}
.eash-page .bf-act-head{background:#262B45 !important;color:#fff !important;border-bottom:2px solid #DB8437;}
.eash-page .tfb-summary .card,.eash-page .tfb-days{background:#fff !important;}
/* 🛡 Admin Master Control: the tab strip as the Scorecard's sub-tabs, every card solid white with a thin border (no
   frosted glass over the photo), stat tiles and tables in the same navy-and-white look */
.eash-amc .eash-tabs{background:transparent;border-radius:0;padding:0;margin:0;}
.eash-amc .eash-sub-b.admin-tab-btn{border-radius:0;box-shadow:none;}
/* its seven sub-tabs on one row (they wrapped, leaving 🗣 Feedback Style alone on a second line); on a narrower window
   they share the rows evenly */
.eash-amc .admin-tabs.eash-subs{flex-wrap:nowrap;gap:2px;}
.eash-amc .admin-tabs.eash-subs > .eash-sub-b.admin-tab-btn{flex:0 1 auto;margin:0 0 -2px !important;padding:10px 14px;white-space:nowrap;}
@media(max-width:1300px){ .eash-amc .admin-tabs.eash-subs{flex-wrap:wrap;} .eash-amc .admin-tabs.eash-subs > .eash-sub-b.admin-tab-btn{flex:1 1 auto;padding:8px 10px;font-size:14px;} }
.eash-amc-banner .eash-sub{max-width:90ch;font-size:14px;line-height:1.5;color:#D9DDEA;margin:4px 0 0;} .eash-amc-banner .eash-sub b{color:#fff;}
.eash-amc-banner .eash-acts .btn{background:#262B45 !important;border:1px solid #5A6080 !important;color:#fff !important;font-weight:800;box-shadow:none !important;}
.eash-amc-banner .eash-acts .btn:hover{background:#343A5C !important;}
.eash-amc-banner .eash-acts .btn-primary,.eash-amc-banner .eash-acts .btn-orange{background:#DB8437 !important;border-color:#DB8437 !important;color:#241304 !important;}
.eash-amc-banner .eash-acts > div{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
.eash-amc-banner .eash-acts a,.eash-amc-banner .eash-acts span,.eash-amc-banner .eash-acts label{color:#fff !important;font-weight:700;}
.eash-amc-body{display:flex;flex-direction:column;gap:14px;}
.eash-amc-body > *{margin-top:0 !important;margin-bottom:0 !important;}
.eash-amc-body .card:not(#eash-x1):not(#eash-x2),.eash-amc-body .stat:not(#eash-x1):not(#eash-x2){background:#fff !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;border:1px solid #DCE0EA !important;border-radius:12px !important;box-shadow:0 1px 4px rgba(30,35,64,.06) !important;}
.eash-amc-body .card[style*="danger"]:not(#eash-x1):not(#eash-x2):not(#eash-x3){background:#FDECEA !important;border-left:4px solid #C0392B !important;}
.eash-amc-body .card[style*="orange"]:not(#eash-x1):not(#eash-x2):not(#eash-x3),.eash-amc-body .card[style*="255,244,232"]:not(#eash-x1):not(#eash-x2):not(#eash-x3){background:#FFF8F0 !important;border-color:#F0D2B0 !important;}
.eash-amc-body table thead th{background:#262B45 !important;color:#fff !important;border-bottom:2px solid #DB8437 !important;font-weight:800;}
.eash-amc-body .sopf-grid,.eash-amc-body .studio-stats{gap:12px;}
.eash-amc-body h3{color:#1E2340;}
.eash-flash td{background:#FFF1E2 !important;transition:background .4s;}
`;
(document.head || document.documentElement).appendChild(st);
})();
