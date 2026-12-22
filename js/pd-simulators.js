/* ============================================================
   🖥 HANDS-ON SIMULATORS: the Practice Lab is worked in the apps, not read about.
     · 📄 the DOCUMENT VIEWER: a claim document (any "Open" on a document: the Practice Lab packets, the deck's
       Meet the Claim packet, 📁 Documents, the Case Profile) opens in a Document Viewer window docked beside the
       work, the way a PD Specialist reads Crestline's letter next to the claim file. The same file and the same URL;
       ↗ New tab still opens it in its own tab, and Ctrl / ⌘-click or a middle click opens a tab as before.
     · 🗂 LSH CaseWorX SIDE BY SIDE: opened from a Practice Lab activity (or from "Key this case into LSH CaseWorX"
       under a document packet), LSH CaseWorX opens on the right half of the screen with the activity still on the
       left, and a 📋 "Case to key" strip above it (the claim's facts from the Claim File, each with a copy button),
       so the trainee keys Angela's PD file into the CMS from the documents. ◧ / ⬜ switches between side by side and
       full screen; ✕ Close works as before.
   Presentation only: the same openTool / openCms, the same links, routes, saved work and grades.
   Loaded after js/pd-skillbuilders.js and js/pd-workstation.js. Remove its <script> tag to go back.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof document === "undefined") return;
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const wide = () => innerWidth >= 1100 && innerHeight >= 480;
const topOf = () => { const tb = document.querySelector(".topbar"); return tb ? Math.max(0, Math.round(tb.getBoundingClientRect().bottom)) : 0; };

/* ---------- 📄 the Document Viewer ---------- */
let dv = null;
function viewer(){
  if(dv) return dv;
  dv = document.createElement("div"); dv.id = "pd-docviewer"; dv.hidden = true;
  dv.setAttribute("role", "dialog"); dv.setAttribute("aria-label", "Document Viewer");
  dv.innerHTML = `<div class="sim-bar"><span class="sim-dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="sim-app">📄 Document Viewer</span><span class="sim-ttl"></span>
      <button type="button" class="sim-btn sim-max" title="Full screen / beside the work">⛶ Full screen</button>
      <a class="sim-btn sim-tab" target="_blank" rel="noopener" title="Open in a new tab">↗ New tab</a>
      <button type="button" class="sim-btn sim-x" title="Close (Esc)">✕ Close</button></div>
    <div class="sim-body"><iframe title="Claim document"></iframe></div>`;
  dv.querySelector(".sim-x").onclick = closeDoc;
  dv.querySelector(".sim-max").onclick = () => { dv.classList.toggle("max"); paintMax(); place(); };
  document.body.appendChild(dv);
  return dv;
}
function paintMax(){ if(dv) dv.querySelector(".sim-max").textContent = dv.classList.contains("max") ? "◧ Beside the work" : "⛶ Full screen"; }
function place(){
  if(dv && !dv.hidden) dv.style.top = (topOf() + 8) + "px";
  const sh = document.getElementById("pd-toolframe");
  if(sh && !sh.hidden && document.body.classList.contains("pd-split")) sh.style.top = topOf() + "px";
}
function openDoc(href, title){
  const v = viewer();
  v.querySelector(".sim-ttl").textContent = title || decodeURIComponent(href.split("/").pop());
  v.querySelector(".sim-tab").href = href;
  const f = v.querySelector("iframe"); if(f.getAttribute("src") !== href) f.setAttribute("src", href);
  v.classList.toggle("max", !wide()); paintMax();
  v.hidden = false; place();
}
function closeDoc(){ if(dv){ dv.hidden = true; } }
function titleOf(a){
  const row = a.closest(".pd-doc-row, .cfp-doc, tr, li, .doc-card, .card");
  const t = row && row.querySelector(".t, .cfp-doc-t, b, strong, h3, h4");
  const s = (t && t.textContent || "").trim();
  return s && s.length < 140 ? s : "";
}
document.addEventListener("click", e => {
  if(e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href^="documents/"]');
  if(!a || (dv && dv.contains(a))) return;
  if(!document.getElementById("app") || !document.getElementById("app").contains(a)) return;
  e.preventDefault();
  openDoc(a.getAttribute("href"), titleOf(a));
}, true);
document.addEventListener("keydown", e => { if(e.key === "Escape" && dv && !dv.hidden){ e.stopPropagation(); closeDoc(); } }, true);

/* ---------- 🗂 LSH CaseWorX side by side ---------- */
const sec = name => (typeof CLIENT_PROFILE_DOC !== "undefined" && (CLIENT_PROFILE_DOC.find(s => s.section.indexOf(name) === 0) || {}).items) || [];
function facts(){
  const all = sec("Claim Snapshot").concat(sec("Angela's Vehicle"));
  const find = re => { for(const line of all){ const m = line.match(re); if(m) return m[1].trim(); } return ""; };
  return [
    ["Client", find(/Client:\s*([^·]+)/)],
    ["DOB", find(/DOB\s*([\d/]+)/)],
    ["Phone", find(/(\(\d{3}\)\s*\d{3}-\d{4})/)],
    ["LSH PD File #", find(/LSH PD File #\s*([\w-]+)/)],
    ["BI File", find(/bodily injury file\s*([\w-]+)/)],
    ["Date of loss", find(/Date of loss:\s*([^·]+·[^·]+)/)],
    ["Vehicle", find(/^(\d{4} [^·]+)/)],
    ["VIN", find(/VIN\s*(TRNG\w+)/)],
    ["Plate", find(/plate\s*(\w+)/)],
    ["Lienholder", find(/Lienholder:\s*([^·]+·[^·]+)/)]
  ].filter(f => f[1]);
}
function keyStrip(){
  const F = facts(); if(!F.length) return "";
  return `<div class="sim-key"><span class="sim-key-h">📋 Case to key</span>${F.map(([k, v]) =>
    `<button type="button" class="sim-chip" data-copy="${E(v)}" title="Copy ${E(k)}: ${E(v)}"><small>${E(k)}</small><span class="sim-chip-v">${E(v)}</span></button>`).join("")}
    <button type="button" class="sim-chip sim-chip-file" onclick="goto('clientprofile')" title="The whole Claim File"><small>More</small>📂 Claim File</button></div>`;
}
function dress(){
  const sh = document.getElementById("pd-toolframe"); if(!sh) return;
  const barEl = sh.querySelector(".pd-tf-bar");
  if(barEl && !barEl.querySelector(".sim-split")){
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-ghost btn-sm sim-split";
    b.onclick = () => split(!document.body.classList.contains("pd-split"));
    barEl.insertBefore(b, barEl.querySelector(".pd-tf-newtab"));
  }
  const btn = sh.querySelector(".sim-split");
  if(btn) btn.textContent = document.body.classList.contains("pd-split") ? "⛶ Full screen" : "◧ Side by side";
  let k = sh.querySelector(".sim-keywrap");
  if(!k){ k = document.createElement("div"); k.className = "sim-keywrap"; sh.insertBefore(k, sh.querySelector(".pd-tf-body")); k.innerHTML = keyStrip();
    k.addEventListener("click", e => { const c = e.target.closest("[data-copy]"); if(!c) return;
      const v = c.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toastIt(`Copied: ${v}`), () => toastIt(v)); }); }
  k.hidden = !/caseworx|cms/i.test((sh.querySelector(".pd-tf-name") || {}).textContent || "");
}
function toastIt(m){ if(typeof toast === "function") toast(m); }
function split(on){
  document.body.classList.toggle("pd-split", !!on);
  dress(); place();
  if(window.pdWorkstation) setTimeout(() => { try{ pdWorkstation.fit(); }catch(e){} }, 30);
  if(window.pdPager) setTimeout(() => { try{ pdPager.run(); }catch(e){} }, 60);
}
if(typeof window.openTool === "function"){
  const __open = window.openTool;
  window.openTool = function(id, mode){
    const r = __open.apply(this, arguments);
    if(mode !== "tab" && id !== "calls"){
      const sh = document.getElementById("pd-toolframe");
      if(sh && !sh.hidden){
        const want = window.__simSplit === true || (window.__simSplit !== false && typeof state !== "undefined" && state.view === "tool" && wide());
        window.__simSplit = undefined;
        split(want);
      }
    }
    return r;
  };
  window.openCms = function(mode){ window.openTool("cms", mode); };
}
if(typeof window.closeToolFrame === "function"){
  const __close = window.closeToolFrame;
  window.closeToolFrame = function(){ const r = __close.apply(this, arguments); split(false); return r; };
}
window.pdKeyInCms = function(){ window.__simSplit = wide(); if(window.pdCaseworx) window.pdCaseworx.open(null, "split"); else window.openTool("cms"); };

/* "Key this case into LSH CaseWorX" under every document packet (the deck's Meet the Claim, the Practice Lab) */
function packets(){
  document.querySelectorAll("#app .pd-docs").forEach(p => {
    if(p.querySelector(".sim-cms")) return;
    p.insertAdjacentHTML("beforeend", `<div class="sim-cms"><span>🗂 Work your case in <b>LSH CaseWorX</b> beside these documents: it is already on file.</span>
      <button type="button" class="btn btn-navy btn-sm" onclick="pdKeyInCms()">Open LSH CaseWorX ◧</button></div>`);
  });
}
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ const v = __after.apply(this, arguments); try{ packets(); }catch(e){} return v; };
}
window.addEventListener("resize", () => { place(); if(document.body.classList.contains("pd-split") && !wide()) split(false); });

const st = document.createElement("style"); st.id = "pd-simulators"; st.textContent = `
#pd-docviewer{position:fixed;right:14px;bottom:14px;width:min(58vw,980px);z-index:9100;display:flex;flex-direction:column;background:#fff;
  border:1px solid #CBD5E1;border-radius:12px;box-shadow:0 24px 60px -18px rgba(26,34,56,.55);overflow:hidden;}
#pd-docviewer[hidden]{display:none;}
#pd-docviewer.max{left:14px;width:auto;}
.sim-bar{display:flex;align-items:center;gap:10px;padding:7px 10px;background:#F1F5F9;border-bottom:1px solid #E2E8F0;flex:0 0 auto;}
.sim-dots{display:inline-flex;gap:5px}.sim-dots i{width:10px;height:10px;border-radius:50%;background:#F87171}.sim-dots i+i{background:#FBBF24}.sim-dots i+i+i{background:#34D399}
.sim-app{font-weight:900;color:#B3261E;white-space:nowrap;font-size:13px;}
.sim-ttl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:800;color:#1A2238;font-size:13px;}
.sim-btn{height:30px;padding:0 12px;border-radius:9999px;border:1px solid #CBD5E1;background:#fff;color:#1A2238;font:700 12.5px 'Plus Jakarta Sans',system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none;}
.sim-tab{background:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);border-color:#D49A2A;}
.sim-body{flex:1;position:relative;background:#525659;}
.sim-body iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff;}
/* a tool open full screen: the page layer (lifted over the frame so the top bar shows) lets clicks through to the
   frame's own bar (✕ Close, New tab); only the top bar takes them */
body.pd-tf-open #app{pointer-events:none;}
body.pd-tf-open #app > .topbar, body.pd-tf-open #app > .view-mode-strip{pointer-events:auto;}
body.pd-tf-open.pd-split #app{pointer-events:auto;}
/* 🗂 side by side: CaseWorX on the right half, the activity on the left */
body.pd-split #pd-toolframe{left:50%;border-left:3px solid #E8B84B;box-shadow:-10px 0 30px -18px rgba(26,34,56,.5);}
body.pd-tf-open.pd-split #app > :not(.topbar):not(.view-mode-strip){visibility:visible;}
body.pd-tf-open.pd-split #app{z-index:auto;}
body.pd-tf-open.pd-split .topbar{position:relative;z-index:9001;}
body.pd-split #app > main{max-width:none;width:50vw;margin:0;padding-left:16px !important;padding-right:16px !important;box-sizing:border-box;}
body.pd-split .ws-desk{grid-template-columns:1fr;grid-template-rows:minmax(0,40fr) minmax(0,60fr);}
body.pd-split .pd-tf-hint, body.pd-split .pd-tf-long{display:none;}
body.pd-split .lab-hero .eyebrow, body.pd-split .lab-hero .lab-save-status, body.pd-split .ws-strip :is(.ws-me,.ws-file,.ws-ping){display:none !important;}
body.pd-split .lab-hero h1{font-size:19px !important;min-width:0;overflow:hidden;text-overflow:ellipsis;}
body.pd-split .lab-hero .lab-hero-actions, body.pd-split .lab-hero .lab-hero-actions *{white-space:nowrap;}
body.pd-split .ws-strip .ws-clock{margin-left:auto;}
body.pd-split #pd-docviewer:not(.max){left:14px;right:auto;width:calc(50vw - 28px);}
.sim-keywrap{flex:0 0 auto;background:#1A2238;border-bottom:2px solid #E8B84B;padding:6px 10px;}
.sim-keywrap[hidden]{display:none;}
.sim-key{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}
.sim-key-h{color:#E8B84B;font:800 11.5px 'Plus Jakarta Sans',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;padding-right:4px;}
.sim-chip{flex:0 0 auto;display:inline-flex;flex-direction:column;align-items:flex-start;gap:1px;padding:3px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);
  background:rgba(255,255,255,.07);color:#fff;font:700 12px 'Plus Jakarta Sans',system-ui,sans-serif;cursor:copy;white-space:nowrap;max-width:300px;overflow:hidden;text-overflow:ellipsis;}
/* a value too long for its chip (the Lienholder, with its payoff and per diem) ends in "…"; the tooltip has it whole */
.sim-chip > .sim-chip-v{display:block;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sim-chip small{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#E8B84B;}
.sim-chip:hover{background:rgba(232,184,75,.18);}
.sim-chip-file{cursor:pointer;}
.sim-cms{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:8px;padding:8px 12px;border-radius:12px;background:#EFF6FF;border:1px solid #BFDBFE;font-size:13px;color:#1E293B;}
@media (max-width:760px){ #pd-docviewer{left:8px;right:8px;width:auto;bottom:8px;} }
@media print{ #pd-docviewer{display:none !important;} }
`; document.head.appendChild(st);

window.pdSimulators = {openDoc, closeDoc, split, facts};
})();
