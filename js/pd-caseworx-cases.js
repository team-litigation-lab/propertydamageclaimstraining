/* ============================================================
   🗂 YOUR CASEWORX CASE: the Practice Lab on a real LSH CaseWorX file.
   Every trainee is assigned one of the existing Property Damage case files in the LSH CaseWorX Training Library
   (mock-cases.js in the CaseWorX repository: the files tagged for the pd program). The Practice Lab's activities are
   still built on Angela Carter's claim documents; each day also ends with the same day's work on the assigned file,
   done in LSH CaseWorX:
     · 🧪 Practice: the page's header names the assigned file (its case number and client) with 🗂 Open my case;
     · each day's lab (js/pd-lab-layout.js): under DAY n'S ACTIVITIES, "🗂 Today in CaseWorX" names the file and the
       day's update to it, with Open my case ◧ (LSH CaseWorX side by side, already on that file);
     · LSH CaseWorX opened on the file shows, in the strip above the frame (in place of Angela's facts), the file's
       facts to copy and the day's steps on it.
   CaseWorX opens the file with ?mock=<MC id> (its own deep link, after sign-in, with program=pd so the PD tab and
   the trainee's edit rights follow). Save Case there keeps the trainee's work as their own case for that file.
   To trainees a library case is known by its case number, never its MC id or the word "Training Library"
   (CaseWorX's rule); admins see the MC id.
   Assignment: the trainer's choice (Admin → 🧰 Training Tools → CaseWorX case assignments, kept in the shared
   key settings:cms under .cwcases, which trainees may read), otherwise a fixed pick from the trainee's ID, so it
   never changes between visits.
   Adds; changes no route, key, score or existing link. window.pdCaseworx.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof document === "undefined") return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const S = () => (typeof state !== "undefined" ? state : {});

/* The PD files in the CaseWorX Training Library (keep in step with CaseWorX's mock-cases.js). */
const CASES = [
  {id: "MC-12", no: "LSH-2026-MVA-902051", level: "Starter", client: "William Harris", dol: "09/14/2026",
   vehicle: "2017 Buick LaCrosse", other: "Stacy Owens · 2023 Kia Sorento", carrier: "Keystone Mutual Insurance", claim: "KM-26-133002-PD",
   adjuster: "Not assigned yet (claims line (555) 010-7700)", stage: "Open · liability pending",
   focus: "A brand-new claim: no PD adjuster yet, the Buick sits at Parkway Collision with storage at $45 a day from 09/21, and the client wants a rental."},
  {id: "MC-01", no: "LSH-2026-MVA-901379", level: "Starter", client: "Maria Santos", dol: "06/09/2026",
   vehicle: "2021 Honda Civic", other: "Kyle Brandt · 2019 Ford Escape", carrier: "Keystone Mutual Insurance", claim: "KM-26-118834-PD",
   adjuster: "Renee Castellano, (555) 010-7401", stage: "Repairable · repaired and paid",
   focus: "A clean repairable claim: liability accepted, the shop and the rental paid directly. The file has to show every PD fact and date."},
  {id: "MC-04", no: "LSH-2025-MVA-900909", level: "Intermediate", client: "Robert Chen", dol: "11/18/2025",
   vehicle: "2020 Toyota Tacoma (titled to Chen & Sons Hardware)", other: "Tanya Mills · 2016 Nissan Altima", carrier: "Liberty Crest Insurance", claim: "LC-25-99812-PD",
   adjuster: "Owen Pryor, (555) 010-7403", stage: "Repairable · repaired and paid",
   focus: "The owner isn't the client: the truck is titled to his business, so the repair payment goes to the business and the shop."},
  {id: "MC-08", no: "LSH-2026-MOTO-901579", level: "Intermediate", client: "Tomás Rivera", dol: "07/19/2026",
   vehicle: "2018 Harley-Davidson Street Glide", other: "Brian Keller · 2022 Chevrolet Tahoe", carrier: "Keystone Mutual Insurance", claim: "KM-26-121150-PD",
   adjuster: "Owen Pruett, (555) 010-7438", stage: "Repairable · in repair · loss of use open",
   focus: "A motorcycle: there is no rental bike, so loss of use is the open item. The client prefers Spanish; his daughter Daniela is authorized."},
  {id: "MC-25", no: "LSH-2026-MVA-901845", level: "Advanced", client: "Jose Hernandez (DOB 03/14/1962)", dol: "08/30/2026",
   vehicle: "2015 Toyota Camry", other: "Dwayne Pratt · Swift Parcel Co. 2022 Ford Transit", carrier: "TransAmerica Freight Insurance", claim: "TFI-26-40219-PD",
   adjuster: "Lorena Quintero, (555) 010-7415", stage: "Total loss · ACV $9,850.00",
   focus: "A total loss on a commercial carrier. His son has the same name, address and date of loss on another file: match the DOB and the case number every time."},
  {id: "MC-53", no: "LSH-2026-MVA-902573", level: "Advanced", client: "John Doe", dol: "02/06/2026",
   vehicle: "2019 Honda Civic LX (parked, unoccupied)", other: "Robert Smith · 2017 Chevrolet Silverado 1500", carrier: "Keystone Mutual Insurance", claim: "KMI-26-018842-PD",
   adjuster: "Renee Castellano, (555) 010-7401", stage: "Open · liability pending · $25,000 PD limit",
   focus: "Three units and one $25,000 property damage limit shared by two damaged cars. The Civic is in Riverton Towing's storage yard, and the client's own collision ($500 deductible) is the faster route if the attorney agrees."},
  {id: "MC-56", no: "LSH-2026-MVA-902606", level: "Advanced", client: "Victor Salazar", dol: "06/09/2026",
   vehicle: "2019 Ford F-150 (his nephew Mateo was driving, with permission)", other: "Courtney Hale (ran the red light)", carrier: "Liberty Shield Insurance", claim: "No PD claim opened yet (BI claim LSI-26-77310)",
   adjuster: "Gregory Nunn (BI), (555) 010-7920", stage: "No PD claim on the file yet",
   focus: "The client owns the truck but wasn't driving; his nephew, the driver, is a client on his own file. Nobody has opened the property damage claim."}
];
const byId = id => CASES.find(c => c.id === id) || null;

/* Each day's update to the assigned file, in the CaseWorX tabs a PD trainee can edit (Parties, Police, Insurance,
   Property Damage, Doc Hub, Notes, Tasks). */
const DAY_WORK = {
  pdSetup1: {t: "Set up the PD file", search: true, do: c => [
    `Search LSH CaseWorX for <b>${E(c.client)}</b> (case <b>${E(c.no)}</b>) and open the file. It is already on file: there is nothing to key in or upload.`,
    `On the <b>Property Damage</b> tab, check the client's vehicle (${E(c.vehicle)}: year, make, model, plate, owner, driver) and the other vehicle against the file. Fix or fill anything missing.`,
    `Check the PD claim line: carrier, claim number, adjuster and phone (${E(c.claim)}).`,
    "Add a <b>Task</b> for every follow-up still open and a <b>Note</b> with your claim setup summary. <b>Save Case</b>."]},
  pdCoverage2: {t: "Confirm the coverage", do: c => [
    `On the <b>Insurance</b> and <b>Property Damage</b> tabs: whose policy pays, the PD limit, and where liability stands (${E(c.carrier)}).`,
    "If the file is missing the dec page, the limit or the liability decision, add a <b>Task</b> to get it in writing.",
    "Add a <b>Note</b>: the coverage summary (carrier, claim, limit, liability, the client's own coverage if it matters). <b>Save Case</b>."]},
  pdRental3: {t: "Rental, tow and shop", do: c => [
    "On the <b>Property Damage</b> tab, bring the rental line, the shop and the storage up to date (who pays, the daily rate, the dates).",
    "Add a <b>Task</b> for every charge that is still running (storage, the rental's end date, the inspection).",
    `Add a <b>Note</b> that a teammate could act on tomorrow. <b>Save Case</b>.`]},
  pdTotal4: {t: "The estimate or the total loss", do: c => [
    `On the <b>Property Damage</b> tab, check the estimate and the outcome (${E(c.stage)}).`,
    "For a total loss: list what the valuation has to be checked against (trim, mileage, comparables, tax and fees). For a repair: the estimate, supplements and who is paid.",
    "Add a <b>Note</b> with your review and next step, and a <b>Task</b> for it. <b>Save Case</b>."]},
  pdClose5: {t: "Close out the PD", do: c => [
    "On the <b>Property Damage</b> tab, set the status to where the claim really stands, and file what came in (release, payments) in the <b>Doc Hub</b>.",
    "Add a <b>Task</b> for anything still open: subrogation, loss of use, a deductible, a payoff.",
    "Add a closing <b>Note</b> with the BI handoff. <b>Save Case</b> and log the Case ID with your trainer."]}
};

/* ---------- the assignment ---------- */
function key(){ const s = S(); return String(s.traineeId || s.traineeName || "").trim().toLowerCase(); }
function pick(k){ let h = 2166136261; for(const ch of String(k)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return CASES[h % CASES.length]; }
function assigned(forKey){
  const k = forKey != null ? String(forKey).trim().toLowerCase() : key(), set = (S().cwAssign || {}).by || {};
  return byId(set[k]) || (k ? pick(k) : CASES[0]);
}
const isAdminView = () => S().isAdmin && !S().adminPreview;
const label = c => `${c.no} · ${c.client}` + (isAdminView() ? ` (${c.id})` : "");

// kept in settings:cms (the LSH CaseWorX settings, which every trainee may read), under .cwcases
const KEY = "settings:cms";
let loaded = false;
async function load(){
  if(loaded || typeof sharedGet !== "function") return; loaded = true;
  try{ const v = await sharedGet(KEY), a = v && typeof v === "object" ? v.cwcases : null; if(a && typeof a === "object"){ S().cwAssign = a; if(typeof render === "function" && ["practice", "tool", "tools", "cms"].includes(S().view)) render(); } }catch(e){}
}

/* ---------- open the file in LSH CaseWorX ---------- */
let current = null, searching = false;
// Day 1's lab (DAY_WORK .search): CaseWorX opens on its search, not on the file, so the trainee finds the case first
const searchDay = () => { const w = S().view === "tool" && DAY_WORK[S().toolId]; return !!(w && w.search); };
function open(id, mode, opts){
  const c = byId(id) || assigned();
  if(typeof window.openTool !== "function") return;
  const find = opts && opts.search != null ? !!opts.search : (id == null && searchDay());
  if(mode !== "tab") window.__simSplit = mode === "split" || (mode == null && S().view === "tool" && innerWidth >= 1100);
  current = c;
  window.openTool("cms", mode === "tab" ? "tab" : null, find ? "" : "mock=" + encodeURIComponent(c.id));
  current = c; searching = find;   // (a plain opening clears current: put it back, the strip names the file to find)
  strip();
}
if(typeof window.openTool === "function"){
  const __open = window.openTool;
  window.openTool = function(id, mode, extra){
    // New tab ↗ from the frame's bar keeps the file open there
    if(!id && mode === "tab" && current && !extra) return __open.call(this, id, mode, "mock=" + encodeURIComponent(current.id));
    if((id || "cms") === "cms" && mode !== "tab" && !/(^|&)mock=/.test(extra || "")){ current = null; searching = false; }   // a plain CaseWorX opening: Angela's strip again
    const r = __open.apply(this, arguments);
    try{ strip(); }catch(e){}
    return r;
  };
  window.openCms = function(mode){ window.openTool("cms", mode); };
}
// the strip above the frame: the assigned file's facts while CaseWorX is on it
let saved = null;
function strip(){
  const k = document.querySelector("#pd-toolframe .sim-keywrap"); if(!k) return;
  if(current){
    if(saved == null && !k.dataset.cw) saved = k.innerHTML;
    const c = current, F = [["Case", c.no], ["Client", c.client], ["Date of loss", c.dol], ["Vehicle", c.vehicle], ["Carrier", c.carrier], ["PD claim", c.claim], ["Adjuster", c.adjuster]];
    const html = `<div class="sim-key"><span class="sim-key-h">${searching ? "🔎 Find your case" : "🗂 Your CaseWorX case"}</span>${F.map(([a, v]) =>
      `<button type="button" class="sim-chip" data-copy="${E(v)}" title="Copy ${E(a)}: ${E(v)}"><small>${E(a)}</small><span class="sim-chip-v">${E(v)}</span></button>`).join("")}</div>${stepsHtml()}`;
    if(k.innerHTML !== html) k.innerHTML = html;
    k.dataset.cw = c.id;
  } else if(k.dataset.cw){
    if(saved != null) k.innerHTML = saved;
    delete k.dataset.cw;
  }
}

/* ---------- what the pages show ---------- */
function chip(){
  const c = assigned();
  return `<div class="cw-chip" title="${E(c.vehicle + " · " + c.stage + " — " + c.focus)}"><span class="cw-k">🗂 Your CaseWorX case</span>
    <b>${E(label(c))}</b><button type="button" onclick="pdCaseworx.open()">Open my case</button></div>`;
}
// the day's lab, under DAY n'S ACTIVITIES: compact (the steps show above LSH CaseWorX once it's open on the file)
function sideHtml(toolId){
  const w = DAY_WORK[toolId]; if(!w) return "";
  const c = assigned();
  return `<section class="cw-side" aria-label="Today in LSH CaseWorX" title="${E(c.focus)}"><h4>🗂 Today in CaseWorX</h4>
    <p class="cw-case"><b>${E(c.no)}</b> · ${E(c.client)}</p>
    <p class="cw-what">${E(w.t)}</p>
    <button type="button" class="cw-open" onclick="pdCaseworx.open()">${w.search ? "🔎 Find my case in CaseWorX ◧" : "Open my case ◧"}</button></section>`;
}
// the day's steps on the file (shown above LSH CaseWorX)
function stepsHtml(){
  const id = S().view === "tool" ? S().toolId : null, w = id && DAY_WORK[id]; if(!w || !current) return "";
  return `<div class="cw-steps"><span class="sim-key-h">Today: ${E(w.t)}</span><ol>${w.do(current).map(x => `<li>${x}</li>`).join("")}</ol></div>`;
}
// the Practice Lab page: the assigned file in its header
function onPractice(){
  if(S().view !== "practice" || S().pxAll) return;
  const hero = document.querySelector(".pxl-hero"); if(!hero) return;
  const html = chip();
  const h1 = hero.querySelector("h1"); if(!h1) return;
  let el = hero.querySelector(".cw-chip-wrap");
  if(!el){ el = document.createElement("div"); el.className = "cw-chip-wrap"; h1.after(el); h1.parentNode.classList.add("cw-hrow"); }
  if(el.innerHTML !== html) el.innerHTML = html;
}
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ const v = __after.apply(this, arguments); try{ onPractice(); load(); }catch(e){} return v; };
}

/* ---------- Admin → 🧰 Training Tools: who works which file ---------- */
function adminHtml(){
  if(!S().adminData && !S().cwLedgerAsked && typeof loadAdminLedgerQuiet === "function"){
    S().cwLedgerAsked = true; Promise.resolve(loadAdminLedgerQuiet()).then(() => { if(S().adminData && typeof render === "function" && ["tools", "cms"].includes(S().view)) render(); }, () => {});
  }
  const rows = (S().adminData || []).filter(r => r && r.id && !r.rejected && !r.archived).slice(0, 300);
  const set = (S().cwAssign || {}).by || {};
  const opts = (sel, auto) => `<option value="">Automatic: ${E(auto.no)} · ${E(auto.client)} (${E(auto.id)})</option>` +
    CASES.map(c => `<option value="${c.id}"${sel === c.id ? " selected" : ""}>${E(c.no)} · ${E(c.client)} (${c.id}, ${c.level})</option>`).join("");
  return `<div class="card cw-admin" style="padding:16px 20px;margin-top:16px;border-left:4px solid var(--orange)"><b style="color:var(--navy)">Admin: CaseWorX case assignments</b>
    <p style="font-size:12.8px;color:var(--ink-soft);margin:4px 0 10px">Each trainee works one existing Property Damage file from the LSH CaseWorX Training Library in every day's Practice Lab. Leave it on <b>Automatic</b> for a fixed pick, or choose the file. Trainees see the case number, not the MC id.</p>
    <ul class="cw-lib">${CASES.map(c => `<li><b>${c.id}</b> ${E(c.no)} · ${E(c.client)} · ${E(c.level)}<small>${E(c.focus)}</small></li>`).join("")}</ul>
    ${rows.length ? `<table class="pd-table cw-tbl"><thead><tr><th>Trainee</th><th>Batch</th><th>CaseWorX case</th></tr></thead><tbody>${rows.map(r => {
      const k = String(r.id).trim().toLowerCase(), nm = [r.firstName, r.lastName].filter(Boolean).join(" ") || r.name || r.id;
      return `<tr><td>${E(nm)}</td><td>${E(r.batch || "")}</td><td><select data-cw="${E(k)}">${opts(set[k] || "", pick(k))}</select></td></tr>`; }).join("")}</tbody></table>
      <button class="btn btn-navy btn-sm" style="margin-top:8px" onclick="pdCaseworx.saveAssignments()">Save case assignments</button>`
      : `<p style="font-size:13px;color:var(--ink-soft);margin:0">Loading the trainees…</p>`}</div>`;
}
async function saveAssignments(){
  const by = Object.assign({}, (S().cwAssign || {}).by || {});
  document.querySelectorAll("select[data-cw]").forEach(s => { if(s.value) by[s.dataset.cw] = s.value; else delete by[s.dataset.cw]; });
  S().cwAssign = {by, at: new Date().toISOString()};
  let ok = false;
  if(typeof sharedSet === "function"){
    let prev = null; try{ prev = typeof sharedGet === "function" ? await sharedGet(KEY) : null; }catch(e){}
    ok = await sharedSet(KEY, Object.assign({}, prev && typeof prev === "object" && !Array.isArray(prev) ? prev : {}, {cwcases: S().cwAssign}));
  }
  if(typeof toast === "function") toast(ok ? "Case assignments saved for every trainee." : "Couldn't save the assignments. Try again.");
}
if(typeof window.renderTrainingTools === "function"){
  const __tools = window.renderTrainingTools;
  window.renderTrainingTools = function(){ const h = __tools.apply(this, arguments); return S().isAdmin && typeof h === "string" ? h + adminHtml() : h; };
  if(window.renderCmsSimulator === __tools) window.renderCmsSimulator = window.renderTrainingTools;
}

window.pdCaseworx = {CASES, DAY_WORK, assigned, open, searching: () => searching, sideHtml, chip, saveAssignments, load, strip};

const st = document.createElement("style"); st.id = "pd-caseworx-cases"; st.textContent = `
.cw-hrow{display:flex;flex-wrap:wrap;align-items:center;column-gap:16px;}
.cw-hrow > :not(h1):not(.cw-chip-wrap){flex:1 1 100%;}
.cw-chip-wrap{flex:0 1 auto;min-width:0;}
.cw-chip{display:flex;align-items:center;gap:10px;padding:4px 4px 4px 12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(232,184,75,.55);color:#fff;min-width:0;}
.cw-chip .cw-k{flex:none;font:800 11px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#F2A65E;}
.cw-chip b{font:800 14.5px/1.25 'Inter',system-ui,sans-serif;color:#fff;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cw-chip button{flex:none;font:800 13.5px 'Inter',system-ui,sans-serif;padding:6px 14px;border-radius:999px;border:0;background:linear-gradient(135deg,#E8B84B,#D49A2A);color:#1A2238;cursor:pointer;white-space:nowrap;}
.cw-chip button:hover{filter:brightness(1.06);}
.cw-side{margin-top:10px;padding:8px 10px;border-radius:12px;background:#EFF6FF;border:1px solid #BFDBFE;font:600 13px/1.35 'Plus Jakarta Sans','Inter',system-ui,sans-serif;color:#1E293B;}
.cw-side h4{margin:0 0 3px;font:800 12px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#1F5FAD;}
.cw-side p{margin:0 0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cw-case b{color:#1A2238;}
.cw-what{font-weight:800;color:#1A2238;}
.cw-open{margin-top:4px;width:100%;border:0;border-radius:10px;padding:7px;background:#1A2238;color:#fff;font:800 14px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;cursor:pointer;}
.cw-open:hover{background:#2B3157;}
.cw-steps{margin-top:6px;display:flex;gap:10px;align-items:flex-start;color:#E2E8F0;font:600 12.5px/1.4 'Plus Jakarta Sans',system-ui,sans-serif;}
.cw-steps ol{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:1px;}
.cw-steps b{color:#fff;}
.cw-lib{list-style:none;margin:0 0 10px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px;font-size:12.8px;}
.cw-lib li{border:1px solid #E2E8F0;border-radius:10px;padding:6px 10px;background:#F8FAFC;}
.cw-lib small{display:block;color:var(--ink-soft,#475569);margin-top:2px;}
.cw-tbl select{max-width:100%;font-size:12.8px;}
@media print{ .cw-side, .cw-chip-wrap{display:none !important;} }
`; document.head.appendChild(st);
})();
