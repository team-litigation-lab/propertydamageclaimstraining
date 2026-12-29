#!/usr/bin/env python3
"""Builds the PD course's index.html from the Case Management course's index.html + the PD content.

Usage (from the repository root):
    python3 build/build.py <path to Case-Management-Training/index.html>

The CM course's index.html is itself generated from the EA/PA portal (EA-PA-TRAINING)
by Case-Management-Training/build/build.py, so the chain is EA/PA -> CM -> PD. The PD
course keeps the CM course's shell (Skill Builder kit, Tools hub, Practice page,
Presenter view, SOP) and swaps in the PD content from build/:

    day1.js – day5.js        lessons, quick checks, Knowledge Checks
    pd_practice_tools.js     the five Skill Builders (registry; the tools are in js/pd-skillbuilders.js)
    pd_casefile.js           the Angela Carter claim file (also what the AI grader reads)
    pd_roleplay.js           Live Roleplay categories, personas and in-tool scenarios

The EA/PA engine's simulators that no PD route opens (the calendar resolver and its travel planner, email management
and inbox triage, the social media, dossier and insurance simulators, and the crisis roleplay's crSendChat that
js/pd-skillbuilders.js replaces) are cut out of the page (QA crawl 4; build/pd_calendar.js is gone with the calendar), and
so is the rest of the dead EA/PA code — its data, the drill, the Financial Practice Sheet, the Call Handling Studio, the
Day 6/8/9 simulators (QA crawl 5).

Every edit checks that its anchor exists, so the script stops with an error if the CM
page changed that part: update the anchor here and run it again. Writes ../index.html.
"""
import re, sys, os, datetime
B = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) != 2:
    sys.exit("usage: python3 build/build.py <Case-Management-Training/index.html>")
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(B), "index.html")
s = open(SRC, encoding="utf8").read()
rd = lambda f: open(os.path.join(B, f), encoding="utf8").read().strip()


def replace_block(start, end, new):
    global s
    i = s.index(start)
    j = s.index(end, i) + len(end)
    s = s[:i] + new + s[j:]


def rep(old, new, min_count=1):
    global s
    n = s.count(old)
    if n < min_count:
        sys.exit(f"MISSING ({n}): {old[:100]!r}")
    s = s.replace(old, new)


def rep_re(pattern, new):
    """Like rep, for an anchor whose details change (e.g. a script's ?v= version)."""
    global s
    s, n = re.subn(pattern, lambda m: new, s, count=1)
    if not n:
        sys.exit(f"MISSING: {pattern[:100]!r}")


# ---------- 1. wording: CM -> PD (before the PD content goes in, so it isn't touched) ----------
rep("<title>LSH Case Management Training</title>", "<title>LSH Property Damage Claims Track</title>")
rep("LSH Case Management — Platform Orientation", "LSH Property Damage Claims — Platform Orientation")
rep("5-Day Legal Case Management Professional Development Training", "5-Day Legal Property Damage Claims Professional Development Training")
rep("Case Management Professional Development Workshop", "Property Damage Claims Professional Development Workshop")
rep("LEGAL CASE MANAGEMENT ACCELERATOR", "PROPERTY DAMAGE CLAIMS TRACK", min_count=0)   # the hero eyebrow names this course
rep("<p>Run a personal-injury file from intake to disbursement: verify every document, keep treatment on the map, audit before demand, negotiate the net, and stay trial-ready.</p>",
    "<p>Run a property damage claim from the first call to the final payment: set it up right, spot every coverage, keep the client mobile, stop the storage clock, negotiate the value, and close it with a PD-only release.</p>")
rep('["Case File","John Doe v. Apex — the working case. Read it first."],["📁 Case Documents","Every record, bill, lien letter and pleading — with its CMS upload category."],["🧪 Practice","Every practice tool, organized the same way for each day: 🧠 Skill Builders on the case documents, 🗣 Communication (live calls, roleplay, email) and 🗂 Systems (the CMS, docket, medical records, e-filing, calendar and trust ledger). Each day\'s tools open with that day."]',
    '["Claim File","Angela Carter\'s PD claim — the working file. Read it first."],["📁 Documents","Every dec page, invoice, estimate, valuation and release — with its LSH CaseWorX upload category."],["🧪 Practice","Every practice tool, organized the same way for each day: 🧠 Skill Builders on the claim documents, 🗣 Communication (the Call Sim\'s Property Damage calls and live roleplay) and 🗂 Systems (LSH CaseWorX). Each day\'s tools open with that day."]')
_i = s.index('{k:"Client", h:"Meet the case: John Doe v. Apex Delivery Services", body:`')
_j = s.index('</div>`},', _i) + len('</div>`},')
s = s[:_i] + ('{k:"Client", h:"Meet the claim: Angela Carter — 2022 Toyota RAV4", body:`\n'
  '      <div class="or-client">\n        <div class="or-avatar">AC</div>\n'
  '        <div><p class="or-lead" style="margin-top:0">Stopped at a red light, rear-ended by a driver looking at his GPS in his mother\'s Explorer. Her RAV4 is at a tow yard at $65 a day, she has no car, and the other insurer wants a recorded statement. Every lesson, Skill Builder, call and CMS exercise works this one claim.</p>\n'
  '        <ul class="or-list"><li>Read the <b>Claim File</b> before Day 1, then open the documents in <b>📁 Documents</b>.</li><li>The documents contain real-world errors — a transposed VIN, an expired dec page, a wrong valuation — catching them is the job.</li><li>Treat everything as confidential, like a real client file.</li></ul></div>\n'
  '      </div>`},') + s[_j:]
rep('${step(2,"📂","Case File","Read the John Doe v. Apex file.")}', '${step(2,"📂","Claim File","Read Angela Carter\'s PD claim file.")}')
rep("CASE BACKGROUND (John Doe v. Apex — the caller may be the client, an adjuster, a provider, a lienholder, opposing counsel or the handling attorney):",
    "CLAIM BACKGROUND (Angela Carter's property damage claim — the caller may be the client, an adjuster, a rental company, a tow yard, a body shop, a lender or the handling attorney):")
rep('"Metro Radiology\'s records department calls: John Doe\'s authorization has the wrong DOB and they won\'t release the MRI.",', '"A-1 Metro Towing calls: Angela Carter\'s RAV4 has been in storage 5 days at $65 a day and they want to know who is paying.",')
rep('"John Doe\'s wife Jane calls asking whether she needs her own claim for her neck pain.",', '"Angela Carter texts: the rental counter says there\'s no authorization on file and she\'s standing at the desk.",')
rep('"The attorney needs the updated lien totals for the Doe file in the next 10 minutes.",', '"The attorney needs Angela Carter\'s total-loss numbers (offer, counter, payoff, equity) in the next 10 minutes.",')
rep('"A court clerk leaves a voicemail: the Answer in another matter was rejected for a missing signature page."', '"Riverside Collision Center leaves a voicemail: the supplement has sat with Crestline since yesterday (09/29) and the car is blocking a bay."')
# QA crawl 3: the PD course has no Day 4 intake call; a Skill Builder roleplay set has one or two scenarios, not three
rep("The Day 4 Intake Call and Live Roleplay run as real voice calls:", "Live Roleplay calls run as real voice calls:")
# QA crawl 4 flow: the debrief note in the tiers' bands (70–84 passes)
rep_re(r'function mindsetNote\(score\)\{\n[\s\S]*?\n\}\n', '/* the note over a graded debrief, in the tiers\' bands (QA crawl 4 flow: a passing 70–84 read "Not this way — yet") */\nfunction mindsetNote(score){\n  if(score >= 85) return "";\n  if(score >= 70) return `<div class="mindset-note"><b>Passed — now sharpen it.</b> You cleared the 70% mark. The notes below show how to lift the parts that fell short.</div>`;\n  return `<div class="mindset-note"><b>${score>=60 ? "Not this way — yet." : "Not yet — not no."}</b> ${score>=60 ? "You\'re close to the 70% mark. The notes below show the better way to handle the parts that fell short." : "This isn\'t a fail stamp. It shows exactly what to build next — work through the notes below and try again."}</div>`;\n}\n')
# QA crawl 4: the top tier is "Exemplary PD Specialist" (a saved "Executive Lead" shows in today's words)
# QA crawl 3 (flow): the page is 🔥 Live Roleplay (there is no "Live Roleplay Dashboard"); the tier labels sit on the 70 pass mark
rep("the next time they open the Live Roleplay Dashboard.", "the next time they open 🔥 Live Roleplay.", 0)
rep('function gradeTierFor(score){\n  if(score >= 85) return "Executive Lead";\n  if(score >= 65) return "Proficient Assistant";\n  return "Not Yet — Keep Building";\n}\nfunction displayTier(t){ return t==="Requires Remediation" ? "Not Yet — Keep Building" : (t||""); }\nfunction mindsetNote(score){\n  if(score >= 85) return "";\n  return `<div class="mindset-note"><b>${score>=65 ? "Not this way — yet." : "Not yet — not no."}</b> ${score>=65 ? "You\'re close. The notes below show the better way to handle the parts that fell short." : "This isn\'t a fail stamp. It shows exactly what to build next — work through the notes below and try again."}</div>`;\n}\nconst GRADE_TIER_COLOR = {\n  "Executive Lead": "var(--success)",\n  "Proficient Assistant": "var(--orange)",',
    '/* the grade\'s tier, on the 70% pass mark (QA crawl 3: 65–69 read "Proficient Assistant" in orange while it doesn\'t pass) */\nfunction gradeTierFor(score){\n  if(score >= 85) return "Exemplary PD Specialist";\n  if(score >= 70) return "Proficient Specialist";\n  if(score >= 60) return "Developing — Not Yet Passing";\n  return "Not Yet — Keep Building";\n}\n/* a tier saved under an older label, shown in today\'s words (the saved entry itself is never changed) */\nfunction displayTier(t){ return t==="Requires Remediation" ? "Not Yet — Keep Building" : t==="Proficient Assistant" ? "Proficient Specialist" : t==="Executive Lead" ? "Exemplary PD Specialist" : (t||""); }\n/* green from 85, amber from the 70 pass mark, red below it — the debrief\'s tier and a trainer\'s averages alike */\nfunction passColor(score){ return score==null ? "var(--ink-soft)" : score >= 85 ? "var(--success)" : score >= 70 ? "var(--orange)" : "var(--danger)"; }\nfunction mindsetNote(score){\n  if(score >= 85) return "";\n  return `<div class="mindset-note"><b>${score>=65 ? "Not this way — yet." : "Not yet — not no."}</b> ${score>=65 ? "You\'re close. The notes below show the better way to handle the parts that fell short." : "This isn\'t a fail stamp. It shows exactly what to build next — work through the notes below and try again."}</div>`;\n}\nconst GRADE_TIER_COLOR = {\n  "Exemplary PD Specialist": "var(--success)",\n  "Executive Lead": "var(--success)",\n  "Proficient Specialist": "var(--orange)",\n  "Proficient Assistant": "var(--orange)",\n  "Developing — Not Yet Passing": "var(--danger)",', 0)
rep('<div style="font-size:15px;font-weight:700;color:${c.avg===null?\'var(--ink-soft)\':c.avg<85?\'var(--danger)\':\'var(--navy)\'};">',
    '<div style="font-size:15px;font-weight:700;color:${passColor(c.avg)};">', 0)
rep('<p style="font-size:12.8px;color:var(--ink-soft);margin:0 0 14px;">Three high-pressure, conflicting scenarios designed to test how you hold up under pressure — not to teach you the "correct" line in advance. Pick one below. Your trainer may run this live in person, or you can rehearse solo first.</p>',
    '<p style="font-size:12.8px;color:var(--ink-soft);margin:0 0 14px;">${scenarios.length===1 ? "A high-pressure, conflicting scenario" : `${scenarios.length} high-pressure, conflicting scenarios`} designed to test how you hold up under pressure — not to teach you the "correct" line in advance.${scenarios.length>1 ? " Pick one below." : ""} Your trainer may run this live in person, or you can rehearse solo first.</p>')
rep("Program: LSH (Legal Support Help) 5-day Case Management Training for personal-injury Case Managers (many are remote VAs supporting US law firms). Running case: John Doe v. Apex Delivery Services (commercial T-bone, facial scarring, L4-L5 microdiscectomy).",
    "Program: LSH (Legal Support Help) 5-day Property Damage Claims Track for PD Specialists at personal-injury law firms (many are remote VAs supporting US law firms). Running claim: Angela Carter's 2022 Toyota RAV4, rear-ended 09/18/2026 (Crestline Mutual third-party claim, rental, storage, supplement, total loss, PD-only release).")
rep("Apply the Day ${id} concepts to the John Doe v. Apex case file.", "Apply the Day ${id} concepts to Angela Carter's PD claim file.")
rep("ppt:`Revised CM Training Day ${id}`, canvaLabel:`CM Day ${id}`", "ppt:`PD Claims Training Day ${id}`, canvaLabel:`PD Day ${id}`")
rep('"If this landed on your John Doe file today, what would your first move be?"', '"If this landed on Angela Carter\'s PD file today, what would your first move be?"')
rep("from the John Doe v. Apex file", "from Angela Carter's PD claim")
rep("John Doe case scenarios are realistic.", "Angela Carter PD claim scenarios are realistic.")
rep('if(slide.type==="meetClient") return "Meet the Case — John Doe v. Apex";', 'if(slide.type==="meetClient") return "Meet the Claim — Angela Carter";')
rep("Skill Builders — Practice on the Real Case File", "Skill Builders — Practice on the Real Claim File")
rep("Every Skill Builder comes from the Skill Building slides and runs on the actual case documents — then sends you into the CMS to do the file work.",
    "Every Skill Builder runs on Angela Carter's claim documents — then sends you into the Call Sim and LSH CaseWorX to do the work.", min_count=0)
rep('certId:`LSH-CM-', 'certId:`LSH-PD-')
rep('"Case Management Trainee"', '"PD Claims Trainee"')
rep("of the 5-day LSH Case Management program.", "of the 5-day LSH Property Damage Claims program.")
rep("const SOP_DATA = []; // CM: SOP is generated", "const SOP_DATA = []; // PD: SOP is generated")
# AI prompts: who the trainee is
rep("a trainee personal-injury Case Manager's", "a trainee Property Damage (PD) Specialist's")
rep("for a legal-industry Case Management training program", "for a legal-industry Property Damage claims training program")
rep("training call for a personal-injury Case Manager.", "training call for a Property Damage (PD) Specialist at a personal-injury law firm.")
rep("drop on a personal-injury Case Manager's desk", "drop on a PD Specialist's desk")
rep("for a personal-injury Case Manager trainee", "for a Property Damage (PD) Specialist trainee")
rep("in a personal-injury Case Management training program", "in a Property Damage (PD) claims training program at a personal-injury law firm")
rep("Six areas cover most of what a personal-injury Case Manager handles day to day.", "Six areas cover most of what a PD Specialist handles day to day.")
# everything else that names the course or the role
rep("LSH Case Management Training", "LSH Property Damage Claims Track")
rep("Case Management Training", "Property Damage Claims Track")
rep("CASE MANAGER: ", "PD SPECIALIST: ")
rep("Case Manager", "PD Specialist")
rep('PAGE_EYEBROWS = {clientprofile:"Case File", casedocs:"Case Documents",', 'PAGE_EYEBROWS = {clientprofile:"Claim File", casedocs:"Claim Documents",')
rep('"Case File"', '"Claim File"')
rep('var APP_BUILD = "cm-', 'var APP_BUILD = "pd-')
# the PD Worker uses its own Gemini key, GEMINI_API_KEY10 (trainer-facing hints name it and the PD Worker)
rep("<code>GEMINI_API_KEY</code> needs setting on the Worker", "<code>GEMINI_API_KEY10</code> needs setting on the Worker")
rep("replace GEMINI_API_KEY in Cloudflare (Workers & Pages → ea-pa-training →", "replace GEMINI_API_KEY10 in Cloudflare (Workers & Pages → propertydamageclaimstraining →")
rep("add GEMINI_API_KEY (free, from Google AI Studio) as a Secret in Cloudflare (Workers & Pages → ea-pa-training →", "add GEMINI_API_KEY10 (free, from Google AI Studio) as a Secret in Cloudflare (Workers & Pages → propertydamageclaimstraining →")
rep("add GEMINI_API_KEY in Cloudflare", "add GEMINI_API_KEY10 in Cloudflare")
rep("check GEMINI_API_KEY in Cloudflare", "check GEMINI_API_KEY10 in Cloudflare")
rep("is invalid (GEMINI_API_KEY).", "is invalid (GEMINI_API_KEY10).")

# ---------- 2. the PD content ----------
days = "\n\n".join(rd(f"day{i}.js") for i in range(1, 6))
i = s.index("const DAY1 = {")
j = s.index("const DAYS = [DAY1, DAY2, DAY3, DAY4, DAY5];")
s = s[:i] + days + "\n\n" + s[j:]
replace_block("const PRACTICE_TOOLS = [", "\n];\n", rd("pd_practice_tools.js") + "\n")
# QA crawl 4: dead EA/PA simulators, cut out (no PRACTICE_TOOLS entry or route opens them; cssId is kept, others use it)
def cut(start, end, keep_end=True):
    replace_block(start, end, end if keep_end else "")
cut("/* ---------- 2. Legal Calendar Conflict Resolver (week view) ---------- */", "const COLOR_PRESETS")
cut("/* ============================================================\n   2. LEGAL CALENDAR CONFLICT RESOLVER", "/* ============================================================\n   3. FINANCIAL PRACTICE SHEET")
cut("/* ---------- image-or-placeholder helper ---------- */", "window.downloadTravelPdf = downloadTravelPdf;\n", keep_end=False)
cut("/* ============================================================\n   EMAIL MANAGEMENT", "/* ============================================================\n   LIVE CRISIS ROLEPLAY")
cut("async function crSendChat(){", "window.crSendChat = crSendChat;\n", keep_end=False)
cut("/* ============================================================\n   DAY 10 SIMULATOR: SOCIAL MEDIA METRICS LAB", "function cssId(s)")
cut("function renderMatchCard(", "/* ============================================================\n   DAY 6 SIMULATOR: BUSINESS COMPLIANCE")
for _b, _f in [("calendar", "initCalendar"), ("socialmedia10", "initSocial10"), ("dossier1", "initDossier1"), ("insurance5", "initInsurance5"), ("forcemultiplier2", "initForceMultiplier2")]:
    s = re.sub(r'\n  (?:else )?if\(id==="%s"\) %s\(body\);' % (_b, _f), "", s)
s = s.replace('  if(!body) return;\n  else if(id===', '  if(!body) return;\n  if(id===', 1)
# QA crawl 5: the rest of the dead EA/PA code (no route, onclick or PRACTICE_TOOLS entry reaches it): its data (the EA vs PA
# drill, trust ledger and invoices, travel, call studio, cold leads, Thorne dossier, risk and Day 6 compliance data), the
# drill, the Financial Practice Sheet, the Call Handling Studio and cold-calling simulator, the Day 6/8/9 simulators, Day 2's
# force-multiplier checklists and Day 10's single-attempt rule; initTool starts none of them, and the trainer cues lose the
# EA answer key (Attention to Detail) and the Day 6 scenarios.
cut("/* ---------- 0. EA vs PA Differences Drill (Day 1) ---------- */", "/* ---------- Client Profile Reference Document (always accessible) ---------- */")
cut("/* ============================================================\n   0. EA vs. PA DIFFERENCES DRILL", "/* ============================================================\n   HANDOUTS\n")
cut("/* ============================================================\n   DAY 6 SIMULATOR PART D: BUSINESS COMPLIANCE CRISIS ROLEPLAY", "function cssId(s)")
cut("/* ============================================================\n   DAY 6 SIMULATOR: BUSINESS COMPLIANCE & PROJECT RECOVERY", "/* ============================================================\n   BUTTON FEEDBACK")
rep_re(r"// Day 2's Skill Builders scores against a fixed checklist[\s\S]*?function fm2InboxChecks\(replies\)\{[\s\S]*?\n  \];\n\}\n", "")
rep_re(r"/\* ---------- Day 10: strict single-attempt[\s\S]*?  return true;\n\}\n", "")
rep_re(r'function initTool\(id\)\{\n  const body = document\.getElementById\("toolBody"\);\n  if\(!body\) return;\n[\s\S]*?\n\}\n',
       "/* (QA crawl 5: the EA/PA simulators it started — the Financial Practice Sheet, the Day 6/8/9 compliance simulators and the\n   cold-calling studio — are gone; every PD tool renders itself through js/pd-skillbuilders.js) */\nfunction initTool(id){}\n")
rep_re(r'    \$\{d\.id===1 \? `\n      <div class="card" style="padding:16px 18px;margin-bottom:12px;">\n        <div class="tc-tag">🧑‍🏫 Skill Builders — Answer Key \(Attention to Detail\)</div>[\s\S]*?</div>` : ""\}\n', "")
s = re.sub(r'      <!--[^\n]*the Day 6 set is the EA/PA course[^\n]*-->\n', "", s, count=1)
rep_re(r'\n      \$\{typeof DAY6_CRISIS_SCENARIOS!=="undefined"[\s\S]*?</details>` : ""\}', "")
rep('"Executive Best Practices & Pitfalls"', '"Best Practices & Pitfalls"', 0)   # (QA crawl 5: the lesson's ③ heading)
s = re.sub(r'\n      <p style="font-size:13px;"><b>Inbox triage \(Eisenhower\) tool:</b>[^\n]*</p>', "", s, count=1)   # (a tool this course doesn't have)
replace_block("const CLIENT_PROFILE_DOC = [", "\n];\n", rd("pd_casefile.js") + "\n")
rp = rd("pd_roleplay.js")
cats_personas, crisis = rp.split("const CRISIS_SCENARIO_SETS = ")
cats, personas = cats_personas.split("const ROLEPLAY_PERSONAS")
replace_block("const ROLEPLAY_CATEGORIES = [", "\n];\n", cats.strip() + "\n")
replace_block("const ROLEPLAY_PERSONAS= [", "\n];\n", "const ROLEPLAY_PERSONAS" + personas.strip() + "\n")
replace_block("const CRISIS_SCENARIO_SETS = {", "\n};\n", "const CRISIS_SCENARIO_SETS = " + crisis.strip() + "\n")
replace_block("const QUICK_PRACTICE_TOPIC_IDS = [", "];", 'const QUICK_PRACTICE_TOPIC_IDS = ["wheresmycar","rentalends","deductible","liabilitystall","supplementdelay","rentalcounter","lienholder","recordedstatement","storagedispute","findthecar","releasepaperwork","teardownsupplement","partsbackorder"];')

# ---------- 3. scripts: the PD pack (relative paths, so the page also works from a subfolder) ----------
s = re.sub(r'<script src="/js/cm-mindset\.js[^"]*"></script>\n?', '', s)
rep_re(r'<script src="/js/cm-updates\.js\?v=[^"]*"></script>', '<script src="js/pd-updates.js?v=3"></script>')
rep_re(r'<script src="/js/cm-documents\.js\?v=[^"]*"></script>', '<script src="js/pd-documents.js?v=2"></script>')
rep_re(r'<script src="/js/cm-skillbuilders\.js\?v=[^"]*"></script>', '<script src="js/pd-skillbuilders.js?v=14"></script>')
rep_re(r'<script src="/js/cm-practice\.js\?v=[^"]*"></script>', '<script src="js/pd-practice.js?v=1"></script>\n<script src="js/deck-pages.js?v=c9e7caaf"></script>\n<script src="js/pd-canva.js?v=7"></script>\n<script src="js/pd-deck-style.js?v=1"></script>\n<script src="js/slide-scripts/day1.js?v=1"></script>\n<script src="js/slide-scripts/day2.js?v=3"></script>\n<script src="js/slide-scripts/day3.js?v=3"></script>\n<script src="js/slide-scripts/day4.js?v=1"></script>\n<script src="js/slide-scripts/day5.js?v=1"></script>\n<script src="js/deck-notes/day1.js?v=1"></script>\n<script src="js/pd-scripts.js?v=2"></script>')
# The admins' "🏠 Main Portal" button (js/portal-link.js) and 🕘 Attendance (js/attendance.js), the same files in
# every LSH course: drop any copy inherited from the CM page and add ours after the last script.
s = re.sub(r'<script src="/?js/(portal-link|attendance)\.js[^"]*"></script>\n?', '', s)
# (js/attendance.js is gone: attendance is the Portal's. js/checkin.js, the automatic Time In, and js/sim-results.js, the Portal's
# simulator grades, are added with them: platform QA 2026-11-19, PD findings 4, 6 and 10.)
rep('<script src="/js/daily-activities.js?v=1"></script>', '<script src="js/daily-activities.js?v=1"></script>\n<script src="js/portal-link.js?v=1"></script>\n<script src="js/checkin.js?v=1"></script>\n<script src="js/sim-results.js?v=1"></script>')
s = re.sub(r'var APP_BUILD = "pd-[^"]*";', f'var APP_BUILD = "pd-{datetime.date.today().isoformat().replace("-", ".")}-a";', s, count=1)

open(OUT, "w", encoding="utf8").write(s)
visible = re.sub(r'data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+', '', s)
left = {w: len(re.findall(w, visible)) for w in ["John Doe", "Doe v", "Apex", "Jordan Davies", "Case Manager", "Case File", r"\bCM\b", "cm-"]}
print("wrote", OUT, f"{len(s)/1e6:.2f} MB", "leftovers:", left)
