/* ============================================================
   📂 THE CASE PROFILE: the Claim File as the LSH Nexus dossier (presentation and wording only).
   The Claim File (view "clientprofile", the same route, the same top-bar link and the Claim File | Documents tabs)
   reads as one dossier on one screen, no scrolling:
     · a navy hero: the claim's emblem in a gold frame, the caption (Merriweather), the practice area, venue and claim
       numbers, and the claim's posture in gold italics;
     · 12 tabs in two rows of six (the Case Profile standard, adapted to a property damage file): 📌 Read This First,
       Case & Vehicle Snapshot, Non-Negotiables & Deadlines, Why This Claim Is Complex, Parties & Contacts, Standing Claim
       Instructions | Liability & Facts, Claim Timeline, Insurance & Coverage Limits, Damages, Rental & Payoff,
       Key Documents & Evidence, Quick Reference: Do's and Don'ts;
     · one white dossier card for the open tab, its facts in columns, amounts, dates and claim numbers in bold amber.
   Every fact is CLIENT_PROFILE_DOC's (index.html, the single source the graders read as CLIENT_DOSSIER_MD) or a
   document's (js/pd-documents.js); the instructions and deadlines restate them. Nothing is saved: the open tab is
   state.cfTab for this visit. Loaded after js/pd-skillbuilders.js (whose renderClientProfile it replaces).
   ============================================================ */
(function(){
"use strict";
if(typeof window === "undefined" || typeof CLIENT_PROFILE_DOC === "undefined") return;
const E = s => (typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]));
/* who is reading (QA crawl 4): a trainer sees the whole file and its answer key; a trainee (and 👁 Trainee view) the file
   as it stood when their furthest open day's work starts, without "Must Catch" or the valuation's "What's Wrong"
   (index.html caseFileViewer / caseFileAsOf) */
let V = {full: true, on: null};
let DOC = CLIENT_PROFILE_DOC;
function look(){
  V = typeof caseFileViewer === "function" ? caseFileViewer() : {full: true, on: null};
  DOC = typeof caseFileAsOf === "function" ? caseFileAsOf(V.on, V.full) : CLIENT_PROFILE_DOC;
}
const sec = name => (DOC.find(s => s.section.indexOf(name) === 0) || {items: []}).items;
const by = d => V.on == null || V.on >= d;   // is something dated d (MMDD) known yet?
const mmdd = n => String(n).padStart(4, "0").replace(/(\d\d)(\d\d)/, "$1/$2");
// the claim's posture in the hero: only what is known by then
function posture(){
  if(V.full || V.on == null) return "Liability accepted 100% · Total loss · PD-only release";
  if(V.on < 924) return "Liability under investigation · RAV4 in storage at A-1 Metro · Rental on Angela's Harbor Point coverage";
  if(V.on < 1001) return `Liability accepted 100% · Repairable at Riverside Collision Center${V.on >= 929 ? " · Teardown supplement pending" : ""} · Rental on Crestline's direct bill`;
  if(V.on < 1010) return "Liability accepted 100% · Total loss · Crestline's valuation under review";
  return "Liability accepted 100% · Total loss settled 10/09 · Release and payment next";
}
// amounts, dates, claim / policy / file numbers and the people who decide things, in bold amber
const HL = /(\$[\d,]+(?:\.\d\d)?(?:\s*\/\s*\$[\d,]+)?|\b\d{2}\/\d{2}(?:\/\d{4})?\b|\b(?:CMI|HPI|PD|MVA|VR|RAF|RPPD)-[\w-]+|TRNG4RAV4XLE\d+|Michael Grant|Rachel Owens|Derek Lawson|Priya Shah|Nicole Ferris|PD-only|property-damage-only)/g;
const hl = t => E(t).replace(HL, m => `<b class="cfp-hl">${m}</b>`);
const list = items => `<ul class="cfp-list">${items.map(i => `<li>${hl(i)}</li>`).join("")}</ul>`;
const block = (h, items) => `<div class="cfp-block"><h4>${E(h)}</h4>${list(items)}</div>`;

const TABS = [
  ["read", "📌", "Read This First"], ["snap", "🧾", "Case & Vehicle Snapshot"], ["nonneg", "⏰", "Non-Negotiables & Deadlines"],
  ["complex", "⚠️", "Why This Claim Is Complex"], ["parties", "👥", "Parties & Contacts"], ["standing", "📋", "Standing Claim Instructions"],
  ["facts", "🚦", "Liability & Facts"], ["timeline", "🗓", "Claim Timeline"], ["coverage", "🛡", "Insurance & Coverage Limits"],
  ["money", "💵", "Damages, Rental & Payoff"], ["docs", "📎", "Key Documents & Evidence"], ["quick", "✅", "Quick Reference: Do's and Don'ts"]
];

const BODY = {
  read: () => `<p class="cfp-lead">Like a real PD file, it moves fast: claim setup and the rental on Day 1, coverage on Day 2, storage, the estimate and the supplement on Day 3, the total loss and the negotiation on Day 4, and the release, payoff and closing on Day 5. The errors you catch on day one — <b class="cfp-hl">the VIN</b>, <b class="cfp-hl">the expired dec page</b>, <b class="cfp-hl">the mileage</b> — are the ones that decide the money later.</p>
    <div class="cfp-cols2">
      ${block("How to use this file", [
        "This is the working PD claim for all five days, the same file in every lesson, Practice Lab activity, call and email.",
        "Every fact here comes from the documents in 📁 Documents. When an activity asks you to verify something, verify it against the document, not this summary.",
        "The claim lives in LSH CaseWorX: start the PD file there on Day 1, upload each document under its CaseWorX category and log every call as a note the same day."
      ])}
      ${block("Who you are on this file", [
        "You are the PD Specialist on LSH File PD-AC-2026-014. Rachel Owens (BI Case Manager) runs the bodily injury file MVA-AC-2026-014; Michael Grant is the Handling Attorney.",
        "Your job: the vehicle, the rental, towing and storage, personal property, the total loss, the PD-only release and the payment."
      ])}
    </div>
    <div class="cfp-actions"><button class="btn btn-navy btn-sm" onclick="goto('casedocs')">📁 Open the Claim Documents</button><button class="btn btn-ghost btn-sm" onclick="openCms()">🗂 Open LSH CaseWorX</button></div>`,
  snap: () => `<div class="cfp-cols2">${block("The claim", sec("Claim Snapshot"))}${block("Angela's vehicle", sec("Angela's Vehicle"))}</div>`,
  nonneg: () => `<div class="cfp-cols2">${block("Non-negotiables", [
      "All carrier contact goes through the firm. No recorded statement to Crestline without Michael Grant's approval.",
      "Settlement authority, releases and anything over the policy limits are the attorney's call: Michael Grant.",
      // (QA crawl 5: the 10/12 draft release's problem showed from Day 1 — before 10/12, the general rule)
      by(1012) ? "The release must be property-damage-only. Crestline's “Release of All Claims” includes bodily injury: mark it up, never send it to Angela to sign."
        : "Any release on this file must be property-damage-only: no bodily injury language, and nothing goes to Angela to sign before Michael Grant reviews it.",
      "Bodily injury items (urgent care, MedPay, UM/UIM BI) go to Rachel Owens the same day.",
      "Use the VIN from the registration (TRNG4RAV4XLE22014) on every claim and every form."
    ])}${block("Deadlines on this file", [
      by(923) ? "Storage at A-1 runs $65 a day from 09/18: move the car as soon as the release paperwork is in (it moved 09/23: $390 + tow $325 = $715)."
        : "Storage at A-1 runs $65 a day from 09/18: move the car as soon as the release paperwork is in.",
      by(1005) ? "Crestline's rental ends 3 days after its written offer: offer 10/05, rental ends 10/08."
        : by(924) ? "Crestline's rental (from 09/24) runs until the repairs are complete, or 3 days after a written total-loss offer."
        : "Angela's own Harbor Point rental coverage: $40 a day, $1,200 maximum, while Crestline investigates liability.",
      V.full || V.on == null ? "Riverbank's 10-day payoff of $19,850.42 is good through 10/15, then $3.10 a day: payment on 10/20 needs the updated payoff ($19,865.92)."
        : by(1005) ? "Riverbank's 10-day payoff of $19,850.42 is good through 10/15, then $3.10 a day: a payment after 10/15 needs an updated payoff."
        : "Riverbank Auto Finance holds the lien (loan RAF-5530981): request the payoff letter early — any total-loss payment needs it.",
      "Confirm the at-fault coverage on the date of loss (09/18): the dec page from the scene ended 09/01/2026."
    ])}</div>`,
  complex: () => V.full ? list(sec("⚠ What a PD Specialist Must Catch"))
    : `<div class="cfp-note">🔒 This file's answer key is your trainer's. Like a real file, the documents contain real errors — a VIN that doesn't match, a policy term, a figure that's wrong — and catching them is the job: check every document against the others in the Skill Builders.</div>`,
  parties: () => `<div class="cfp-cols2">${block("Client and the other side", [
      "Client: Angela Carter · (555) 214-7730 · angela.carter@email.com · prefers texts before 5 PM (dental hygienist at Bright Smile Dental)",
      "At-fault driver: Kevin Hale (listed driver) · Vehicle owner and named insured: Linda Hale, his mother · 2015 Ford Explorer",
      "Independent witness: Tom Nguyen, pedestrian at the corner, (555) 390-1142",
      "Police: Officer J. Morales #2217, report RPPD-26-091844"
    ])}${block("Contacts", sec("Key Contacts"))}</div>`,
  standing: () => list([
    "Log every call, email and decision as a LSH CaseWorX note the same day: who, what was said, what happens next and by when.",
    "Upload every document under its LSH CaseWorX category (📁 Documents shows it: usually PD, Police, Invoices or Case Files).",
    "Text Angela before 5 PM; tell her what a cost is before it happens (the $13 a day upgrade, fuel, any day after the rental's end date).",
    "Ask for rental extensions before the end date, in writing.",
    "Check every carrier figure against the documents: the trim, the mileage, the comparables, the deductions, tax and fees.",
    "Send every settlement figure and every release to Michael Grant for authority before it goes to Crestline or to Angela.",
    "Copy Rachel Owens on anything that touches the bodily injury claim."
  ]),
  facts: () => `${list(sec("Facts of Loss"))}<div class="cfp-note">Liability: ${hl((sec("At-Fault Coverage").find(i => /^Liability/.test(i)) || "").replace(/^Liability:\s*/, ""))}</div>`,
  timeline: () => list(sec("Claim Timeline")),
  coverage: () => `<div class="cfp-cols2">${block("At-fault: Crestline Mutual Insurance", sec("At-Fault Coverage").filter(i => !/^Liability/.test(i)))}${block("Angela's own: Harbor Point Insurance", sec("Angela's Own Coverage"))}</div>`,
  money: () => {
    const m = sec("Money on the PD File");
    const left = m.length ? block("Money on the PD file", m) : block("Money on the PD file", ["Nothing paid or offered yet."]);
    const right = V.full ? block("Crestline's valuation VR-26-18840: what's wrong with it", sec("Crestline's Valuation Report"))
      : by(1002) ? block("Crestline's valuation VR-26-18840", ["ACV $25,147.00 (10/02). Audit it line by line against the documents in the Day 4 Skill Builder."]) : "";
    return `<div class="cfp-cols2">${left}${right}</div>`;
  },
  docs: () => {
    const D = (window.PD_DOCS || []).filter(d => d.folder !== "templates");
    // (QA crawl 5) a document that arrives on a later day is listed locked, not openable (js/pd-documents.js pdDocLocked)
    return `<div class="cfp-docs">${D.map(d => { const lock = typeof pdDocLocked === "function" ? pdDocLocked(d) : 0;
      return lock ? `<div class="cfp-doc cfp-doc-locked" data-doc="${d.id}"><span class="cfp-doc-t">${E(pdDocLockedTitle(d))}</span><span class="cfp-doc-c">🔒 Arrives on Day ${lock}</span></div>`
        : `<div class="cfp-doc" data-doc="${d.id}"><span class="cfp-doc-t">${E(d.title)}</span><span class="cfp-doc-c" title="LSH CaseWorX upload category">${E(d.cms || "")}</span>${typeof pdDocUrl === "function" ? `<a class="cfp-doc-o" href="${pdDocUrl(d)}" target="_blank" rel="noopener">Open</a>` : ""}</div>`; }).join("")}</div>`;
  },
  quick: () => `<div class="cfp-cols2">${block("✅ Do", [
      "Verify every fact against the document, not the intake sheet's summary.",
      "Move the car out of storage as soon as the release paperwork is in.",
      "Confirm coverage on the date of loss with the carrier, in writing.",
      "Counter a valuation with true comparables: same trim, drivetrain, year, miles and options.",
      "Add sales tax and title, registration and plate fees to a third-party total loss.",
      "Get the updated payoff before the payment is issued."
    ])}${block("❌ Don't", [
      "Don't let Angela give Crestline a recorded statement.",
      "Don't accept a deduction no inspection note or photo supports.",
      "Don't let a “Release of All Claims” or bodily injury language into a PD release.",
      "Don't send a figure to the carrier without the attorney's authority.",
      "Don't use the tow invoice's VIN (…22041).",
      "Don't leave a call or a document out of LSH CaseWorX."
    ])}</div>`
};

window.renderClientProfile = function(){
  look();
  const tab = TABS.some(t => t[0] === state.cfTab) ? state.cfTab : "read";
  const T = TABS.find(t => t[0] === tab);
  return `<div class="cfp">
    <div class="cfp-hero">
      <div class="cfp-emblem" aria-hidden="true">🚗</div>
      <div class="cfp-id">
        <div class="cfp-kick">LSH Nexus · Property Damage Claims Track · Case Profile</div>
        <h1 class="cfp-name">Angela Carter — Property Damage Claim</h1>
        <div class="cfp-sub">Property Damage · Rear-end Motor Vehicle Collision · Riverview Park, ST · LSH File PD-AC-2026-014 · Crestline Claim CMI-26-0918-4471</div>
        <div class="cfp-epi">“${E(posture())}”</div>
      </div>
    </div>
    <div class="cfp-tabs" role="tablist">${TABS.map(([id, ic, lab]) => `<button type="button" role="tab" aria-selected="${id === tab}" class="cfp-tab${id === tab ? " on" : ""}" onclick="pdCaseProfile.tab('${id}')"><span>${ic}</span>${E(lab)}</button>`).join("")}</div>
    <div class="cfp-card" role="tabpanel">
      <div class="cfp-kicker">${T[1]} ${E(T[2])}${V.full ? "" : V.on == null ? ` <span class="cfp-asof">· the whole file (Day ${DAYS.length} complete)</span>` : ` <span class="cfp-asof">· 📅 the file as of ${mmdd(V.on)} (Day ${V.day}) — later facts appear as your days open</span>`}</div>
      <h2 class="cfp-sec-h">${E(tab === "read" ? "One claim, from intake to the final payment" : T[2])}</h2>
      <div class="cfp-body">${BODY[tab]()}</div>
    </div>
  </div>`;
};
/* one screen: a tab whose facts run longer than the card sets its type a little smaller (never under 11px, the lines closer before the last steps), so the
   whole tab reads without scrolling */
function fit(){
  const b = document.querySelector(".cfp-body"); if(!b) return;
  b.style.fontSize = ""; b.style.lineHeight = ""; let fs = parseFloat(getComputedStyle(b).fontSize) || 14.5;
  while(b.scrollHeight > b.clientHeight + 1 && fs > 12){ fs -= 0.5; b.style.fontSize = fs + "px"; }
  if(b.scrollHeight > b.clientHeight + 1) b.style.lineHeight = "1.38";   // then the lines a little closer
  while(b.scrollHeight > b.clientHeight + 1 && fs > 11){ fs -= 0.5; b.style.fontSize = fs + "px"; }
  // still long (a screen with other fonts): a slimmer hero and closer rows give the card more room
  const c = b.closest(".cfp"); if(!c) return;
  c.classList.remove("cfp-tight");
  if(b.scrollHeight > b.clientHeight + 1){ c.classList.add("cfp-tight"); b.style.lineHeight = "1.3"; }
  while(b.scrollHeight > b.clientHeight + 1 && fs > 10){ fs -= 0.5; b.style.fontSize = fs + "px"; }
}
if(typeof window.afterRender === "function"){
  const __after = window.afterRender;
  window.afterRender = afterRender = function(){ const v = __after.apply(this, arguments); try{ fit(); setTimeout(fit, 200); }catch(e){} return v; };
}
window.addEventListener("resize", () => setTimeout(fit, 50));
window.pdCaseProfile = {TABS, fit, viewer: () => (look(), V), tab(id){ state.cfTab = id; if(typeof render === "function") render(); setTimeout(fit, 0); }};

const st = document.createElement("style"); st.id = "pd-case-profile"; st.textContent = `
.cfp{display:flex;flex-direction:column;gap:12px;}
.cfp.cfp-tight{gap:8px;}
.cfp.cfp-tight .cfp-hero{padding:10px 18px;gap:14px;}
.cfp.cfp-tight .cfp-emblem{width:52px;height:52px;font-size:28px;}
.cfp.cfp-tight .cfp-docs{gap:4px 10px;}
.cfp.cfp-tight .cfp-doc{padding:.15em .55em;}
.cfp.cfp-tight .cfp-body li{margin-top:1px !important;margin-bottom:1px !important;}
.cfp.cfp-tight .cfp-body :is(ul,p){margin-top:2px !important;margin-bottom:4px !important;}
body.one-screen #app > main:has(> .cfp), body.one-screen #app > main:has(.cfp){display:flex;flex-direction:column;}
body.one-screen #app > main .cfp{flex:1 1 auto;min-height:0;}
body.one-screen #app > main:has(.cfp) > :not(.cfp){flex:0 0 auto;}
.cfp-hero{display:flex;align-items:center;gap:22px;padding:18px 24px;border-radius:14px;color:#fff;
  background:radial-gradient(120% 160% at 100% 50%, rgba(232,184,75,.22) 0%, rgba(232,184,75,0) 45%), #1A2238;border:1px solid rgba(255,255,255,.08);}
.cfp-emblem{flex:0 0 auto;width:80px;height:80px;border-radius:10px;border:1.5px solid #E8B84B;background:#1E2742;display:flex;align-items:center;justify-content:center;font-size:42px;}
.cfp-kick{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#E8B84B;}
.cfp-name{margin:4px 0 4px;font-size:27px;line-height:1.2;color:#fff;}
.cfp-sub{font-size:14px;font-weight:600;color:#E2E8F0;}
.cfp-epi{margin-top:4px;font-size:13px;font-weight:600;font-style:italic;color:#E8B84B;}
.cfp-tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;}
.cfp-tab{display:flex;align-items:center;justify-content:center;gap:6px;height:40px;padding:0 10px;border-radius:10px;border:1px solid #E2E8F0;background:#fff;color:#1A2238;
  font-size:12.5px;font-weight:700;line-height:1.15;text-align:center;cursor:pointer;white-space:normal;}
.cfp-tab:hover{border-color:#E8B84B;}
.cfp-tab.on{background:#1A2238;color:#fff;border-color:#1A2238;}
.cfp-card{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;background:#fff;border:1px solid #E2E8F0;border-top:3px solid #E8B84B;border-radius:14px;
  padding:18px 26px 16px;box-shadow:0 4px 20px rgba(26,34,56,.06);}
.cfp-kicker{font-size:12px;font-weight:700;color:#D97724;letter-spacing:.04em;}
.cfp-sec-h{margin:4px 0 10px;font-size:21px;color:#1A2238;}
.cfp-body{flex:1 1 auto;min-height:0;overflow:auto;color:#1E293B;font-size:14.5px;font-weight:500;line-height:1.6;}
.cfp-hl{color:#B45309;font-weight:700;}
.cfp-asof{font-weight:600;color:#64748B;letter-spacing:0;}
.cfp-list{margin:0;padding-left:18px;columns:2 380px;column-gap:34px;}
.cfp-list li{break-inside:avoid;margin:0 0 7px;}
.cfp-cols2{display:grid;grid-template-columns:1fr 1fr;gap:12px 30px;}
.cfp-cols2 .cfp-list{columns:1;}
.cfp-wide2{grid-template-columns:1fr 2.4fr;gap:12px 24px;} .cfp-tl .cfp-list{columns:2 250px;column-gap:22px;}
.cfp-body li{margin-bottom:.45em;}
.cfp-block h4{margin:0 0 6px;font-size:14px;font-weight:800;color:#1A2238;text-transform:none;}
.cfp-lead{margin:0 0 12px;font-size:15px;}
.cfp-note{margin-top:8px;padding:10px 14px;border-radius:8px;background:#EFF6FF;border:1px solid #BFDBFE;}
.cfp-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;}
.cfp-docs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 14px;}
.cfp-doc{display:flex;align-items:center;gap:8px;padding:.35em .7em;border:1px solid #E2E8F0;border-radius:8px;font-size:.9em;line-height:1.3;}
.cfp-doc-t{flex:1 1 auto;min-width:0;font-weight:700;color:#1A2238;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cfp-doc-c{flex:0 0 auto;font-size:.82em;font-weight:700;color:#64748B;background:#F1F5F9;border-radius:9999px;padding:2px 8px;}
.cfp-doc-locked{opacity:.6;background:#F8FAFC;}
.cfp-doc-o{flex:0 0 auto;font-size:.95em;font-weight:800;color:#1A2238;}
body.one-screen #app > main:has(.cfp) .lsh-subtabs{margin:0 0 4px !important;padding:4px !important;}
body.one-screen #app > main:has(.cfp) .lsh-subtabs button{padding:6px 14px !important;}
@media (max-height:860px){ .cfp{gap:8px;} .cfp-hero{padding:10px 18px;gap:16px;} .cfp-emblem{width:56px;height:56px;font-size:30px;} .cfp-name{font-size:22px;margin:2px 0;} .cfp-sub{font-size:13px;} .cfp-epi{margin-top:2px;font-size:12.5px;}
  .cfp-tabs{gap:6px;} .cfp-doc{padding:.22em .62em;} .cfp-tab{height:36px;font-size:12px;} .cfp-card{padding:14px 22px 12px;} .cfp-sec-h{font-size:19px;margin-bottom:8px;} .cfp-body{font-size:14px;line-height:1.5;} }
@media (max-width:1100px){ .cfp-tabs{grid-template-columns:repeat(3,minmax(0,1fr));} .cfp-cols2{grid-template-columns:1fr;} .cfp-docs{grid-template-columns:1fr 1fr;} }
@media (max-width:640px){ .cfp-tabs{grid-template-columns:1fr 1fr;} .cfp-hero{flex-direction:column;align-items:flex-start;} .cfp-docs{grid-template-columns:1fr;} }
`; document.head.appendChild(st);
})();
