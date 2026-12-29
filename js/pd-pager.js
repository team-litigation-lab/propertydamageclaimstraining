/* ============================================================
   📄 ONE SCREEN FOR LONG PAGES: "PAGE X OF Y", never a scroll bar (the LSH Nexus reading-slide pattern).
   A page longer than the window (📁 Documents, 🧰 Tools, Handouts, the Facilitator Guide, Activities, Notes, 🎲 Tasks,
   Orientation, the Admin tabs: Trainee Audit, Scorecards, SOP, Cues, Studio…) is shown one screen at a time:
     · it is cut between blocks, never through one: between cards, rows of a table, list items, paragraphs (a block
       taller than the screen is opened up into its own rows; a table keeps its header on every screen);
     · a bar under it reads ‹ Previous · PAGE 2 OF 5 · Next ›; the wheel, Page Up / Page Down and the arrow keys (when
       not typing) turn the page; tabbing to a field on another screen turns to that screen;
     · nothing moves in the page: the same elements, links, fields and buttons, only the part on screen shows, so
       every handler, link and saved field works as before. A phone (no one-screen) scrolls as it always did.
   The dashboard, the deck, the Knowledge Check, the Practice Lab, the 🧪 Practice Lab page and the 📂 Case Profile are
   built to fit on their own and are never paged (the 🧪 Practice page's "☰ Every practice item" list is, a filter at a time). Presentation only. Checked by .github/scripts/fit.cjs.
   window.pdPager: {run, go, state}.
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof document === "undefined") return;
const SKIP = new Set(["day", "tool", "dashboard", "practice", "clientprofile", "login", "pendingApproval"]);
const BAR_H = 52, GAP = 10;
let P = {view: "", key: "", starts: [], ends: [], i: 0, on: false};
let bar = null, spacer = null, busy = false;

const main = () => document.querySelector("#app > main");
// (the 🧪 Practice page's "☰ Every practice item" list is a long page: it is paged, per filter)
const keyOf = () => [state.view, state.adminTab || "", state.scSub || "", state.dayId || "", state.view === "practice" && state.pxAll ? "all:" + JSON.stringify(state.pxFilter || {}) : ""].join("|");
const skip = () => SKIP.has(state.view) && !(state.view === "practice" && state.pxAll);
const off = m => { m.classList.remove("pg-paged"); m.style.clipPath = ""; m.style.paddingBottom = ""; if(spacer && spacer.parentNode) spacer.remove(); if(bar) bar.hidden = true; P.on = false; };

function units(el, avail, depth, out, lead){
  for(const c of el.children){
    if(c === spacer) continue;
    const cs = getComputedStyle(c);
    if(cs.display === "none" || cs.position === "fixed" || cs.position === "absolute") continue;
    const h = c.offsetHeight; if(!h) continue;
    // (a wrapper with one child, such as a table's scroll box, is opened up too, and a table always is: a table is cut
    // between its rows, so a screen that has room for some of them starts the table)
    if(depth < 7 && ((h > Math.min(avail, 220) && c.children.length >= 1 && !/^(IMG|VIDEO|IFRAME|CANVAS|SVG|TEXTAREA|SELECT)$/i.test(c.tagName))
      || (/^(TABLE|TBODY|TFOOT)$/.test(c.tagName) && c.children.length > 1) || (c.children.length === 1 && c.firstElementChild.tagName === "TABLE"))) units(c, avail, depth + 1, out, lead || c);
    else out.push({el: c, lead});
    lead = null;   // (the first piece of an opened box starts where the box does, so its border and padding show with it)
  }
  return out;
}
function build(m){
  const avail = m.clientHeight - BAR_H - GAP;
  if(avail < 160) return null;
  const top0 = m.getBoundingClientRect().top - m.scrollTop;
  const measure = list => list.map(({el: u, lead}) => { const r = u.getBoundingClientRect(), t = lead ? Math.min(r.top, lead.getBoundingClientRect().top) : r.top; return {el: u, t: t - top0, b: r.bottom - top0, head: u.tagName === "THEAD"}; })
    .filter(u => u.b > u.t).sort((a, b) => a.t - b.t);
  const U = measure(units(m, avail, 0, []));
  if(!U.length) return null;
  const end = Math.max(...U.map(u => u.b));
  const starts = [0]; let s = 0;
  for(let i = 0; i < U.length; i++){
    const u = U[i];
    if(u.b - s <= avail) continue;
    // a block that would leave a good part of this screen empty (QA crawl 5 flow: 📁 Documents, Trainees & Actions and
    // Trainee Audit showed only their heading on page 1) is opened up into its own rows, so the screen fills before it is cut
    if(s + avail - u.t >= 110 && u.b - u.t <= avail && u.el && u.el.children.length > 1 && !/^(IMG|VIDEO|IFRAME|CANVAS|SVG|TEXTAREA|SELECT)$/i.test(u.el.tagName)){
      const inner = measure([...u.el.children].filter(c => c !== spacer && c.offsetHeight).map((c, k) => ({el: c, lead: k === 0 ? u.el : null})));
      if(inner.length > 1){ U.splice(i, 1, ...inner); i--; continue; }
    }
    // a block that fits a screen starts the next one; a block taller than a screen is cut anyway, so it starts where
    // the page is (a page is never left with only its heading)
    if(u.t > s + 1 && u.b - u.t <= avail){ s = Math.max(s + 1, u.t - 6); starts.push(s); }
    while(u.b - s > avail){ s += avail; starts.push(s); }   // a block taller than the screen: cut at the screen's height
  }
  const ends = starts.map((st, k) => Math.min(st + avail, k + 1 < starts.length ? starts[k + 1] : end + 8));
  return {starts, ends, avail};
}
function show(m){
  const k = Math.max(0, Math.min(P.i, P.starts.length - 1)); P.i = k;
  const st = P.starts[k], en = P.ends[k];
  busy = true; m.scrollTop = st; setTimeout(() => { busy = false; }, 30);
  const visible = Math.max(0, en - st);
  m.style.clipPath = `inset(0 0 ${Math.max(0, m.clientHeight - visible)}px 0)`;
  placeBar(m);
}
function placeBar(m){
  if(!bar){
    bar = document.createElement("div"); bar.className = "pg-bar"; bar.setAttribute("role", "navigation"); bar.setAttribute("aria-label", "Pages");
    bar.innerHTML = `<button type="button" class="pg-prev">‹ Previous</button><span class="pg-count"></span><button type="button" class="pg-next">Next ›</button>`;
    bar.querySelector(".pg-prev").onclick = () => go(-1); bar.querySelector(".pg-next").onclick = () => go(1);
    document.body.appendChild(bar);
  }
  const r = m.getBoundingClientRect(), cs = getComputedStyle(m);
  const L = r.left + parseFloat(cs.paddingLeft), R = r.right - parseFloat(cs.paddingRight);
  bar.hidden = false;
  bar.style.left = Math.round(L) + "px"; bar.style.width = Math.round(R - L) + "px";
  bar.style.top = Math.round(r.bottom - BAR_H - 4) + "px";
  bar.querySelector(".pg-count").textContent = `Page ${P.i + 1} of ${P.starts.length}`;
  bar.querySelector(".pg-prev").disabled = P.i === 0; bar.querySelector(".pg-next").disabled = P.i >= P.starts.length - 1;
}
function run(keep){
  const m = main(); if(!m) return;
  const oneScreen = document.body.classList.contains("one-screen");
  const k = keyOf();
  if(!oneScreen || skip() || document.body.classList.contains("ws-fit")){ off(m); P.key = k; return; }
  const was = P.on && P.key === k ? P.i : 0;
  off(m); m.scrollTop = 0;
  if(m.scrollHeight - m.clientHeight <= 2){ P.key = k; return; }
  m.classList.add("pg-paged"); m.style.paddingBottom = (BAR_H + GAP) + "px";
  const B = build(m); if(!B){ off(m); return; }
  if(B.starts.length < 2){ off(m); return; }
  spacer = spacer || Object.assign(document.createElement("div"), {className: "pg-spacer"});
  spacer.style.height = m.clientHeight + "px"; m.appendChild(spacer);
  Object.assign(P, {view: state.view, key: k, starts: B.starts, ends: B.ends, i: keep === false ? 0 : was, on: true});
  show(m);
}
function go(d){ const m = main(); if(!m || !P.on) return; P.i = Math.max(0, Math.min(P.starts.length - 1, P.i + d)); show(m); }
let t = null; const later = (ms, keep) => { clearTimeout(t); t = setTimeout(() => run(keep), ms); };

if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ const v = __after.apply(this, arguments); try{ run(); later(350); }catch(e){} return v; };
}
window.addEventListener("resize", () => later(120));
document.addEventListener("toggle", () => later(80), true);          // a <details> opened or closed
document.addEventListener("load", e => { if(P.on && e.target && e.target.tagName === "IMG") later(150); }, true);
document.addEventListener("click", e => { if(P.on && !(bar && bar.contains(e.target))) later(250); }, true);
document.addEventListener("wheel", e => {
  const m = main(); if(!P.on || !m || !m.contains(e.target)) return;
  // a box that scrolls on its own (a long text box, a code block) keeps its own wheel
  for(let n = e.target; n && n !== m; n = n.parentElement){ if(n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return; }
  e.preventDefault(); if(!go.__lock){ go.__lock = true; go(e.deltaY > 0 ? 1 : -1); setTimeout(() => { go.__lock = false; }, 350); }
}, {passive: false});
document.addEventListener("keydown", e => {
  if(!P.on || (typeof isTyping === "function" && isTyping())) return;
  if(e.key === "PageDown" || (e.key === "ArrowRight" && e.altKey)) { e.preventDefault(); go(1); }
  else if(e.key === "PageUp" || (e.key === "ArrowLeft" && e.altKey)) { e.preventDefault(); go(-1); }
});
// focus (Tab, a link) or anything else that scrolls the page area turns to the screen it landed on
document.addEventListener("scroll", e => {
  const m = main(); if(busy || !P.on || e.target !== m) return;
  const y = m.scrollTop; let k = 0; P.starts.forEach((s, i) => { if(s <= y + 4) k = i; });
  if(k !== P.i || Math.abs(y - P.starts[k]) > 4){ P.i = k; show(m); }
}, true);

const st = document.createElement("style"); st.id = "pd-pager"; st.textContent = `
body.one-screen #app > main.pg-paged{overflow:hidden !important;scrollbar-width:none;}
body.one-screen #app > main.pg-paged::-webkit-scrollbar{display:none;}
.pg-bar{position:fixed;z-index:60;display:flex;align-items:center;justify-content:space-between;gap:12px;height:48px;padding:6px 8px;box-sizing:border-box;
  background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;box-shadow:0 6px 20px -10px rgba(26,34,56,.35);}
.pg-bar[hidden]{display:none;}
.pg-bar button{height:36px;padding:0 18px;border-radius:9999px;font:700 14px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;cursor:pointer;}
.pg-bar .pg-prev{background:#fff;color:#1A2238;border:1px solid #CBD5E1;}
.pg-bar .pg-next{background:linear-gradient(135deg,#E8B84B 0%,#D49A2A 100%);color:#1A2238;border:1px solid #D49A2A;}
.pg-bar button:disabled{opacity:.45;cursor:default;}
.pg-count{padding:5px 14px;border-radius:9999px;border:1.5px solid #1A2238;color:#1A2238;font:800 12px 'Plus Jakarta Sans','Inter',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;font-variant-numeric:tabular-nums;}
.pg-spacer{pointer-events:none;}
@media print{ .pg-bar{display:none !important;} #app > main.pg-paged{clip-path:none !important;overflow:visible !important;} .pg-spacer{display:none;} }
`; document.head.appendChild(st);

window.pdPager = {run, go, get state(){ return Object.assign({}, P); }};
})();
