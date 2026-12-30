# LSH Property Damage Claims Track (5-Day)

**🖥 One screen fits all, no scrolling.** The window never scrolls: the top bar and the footer line keep their place, the page's body takes the height left between them, and a page with more in it than fits scrolls inside that body. A lesson is capped to the room the page has left, so the slide and its Previous / Next bar stay on the screen. Phones and tiny windows (under 1001 x 480) keep the ordinary page scroll. It's `js/lsh-one-screen.js`, loaded last after `js/lsh-topbar.js`, the same file in every LSH course repo; change it in all of them.

**Everyone lands on the dashboard.** A trainee and a trainer both open the program on the dashboard, whether they arrive from the Portal or sign in here. Admin is one click away on the top bar (🛡 Admin). It's `js/portal-gate.js`, the same file in every LSH course repo.

## 🔐 Sign in on the Main Portal only

Trainees sign in once, on the LSH Training Portal, and open this program from there. An administrator signed in on the Portal opens it as a trainer from the Portal's ticket, with no second password; signed in some other way, they type the admin password (`MASTER_ADMIN_PASSWORD`). The Portal sends them here with a signed, short-lived ticket (`?ticket=…`); `js/portal-gate.js` posts it to `/api/auth/portal`, and the Worker signs a trainee in (same `trainee:<id>` records, so every current registration, progress and approval is kept) (an administrator's ticket `{r: "a", n, p, exp}` signs them in as a trainer, once per ticket; `p` must be `PROPERTY DAMAGE` or absent). Someone who opens this site's link directly sees a note with a **Go to the LSH Training Portal** button instead of the form, and the Worker refuses a name + batch typed here (403 `portal-required`), except to renew the session of a trainee already signed in on that device. Someone who opens the link directly gets the *Admin Portal* tab, where an admin types the admin password.

- **🔓 A trainee is never signed out for being idle; a trainer stays signed in until 8 hours with no activity** (the Training Portal's rule): closing the tab or the browser doesn't sign anyone out, a trainer or a trainee. A trainee's session token lasts 30 days (`TRAINEE_SESSION_HOURS` in `worker.js`), a trainer's 8 hours (`SESSION_IDLE_HOURS`), and a page of the course that is open and in view renews it every 10 minutes (`/api/auth/refresh`, `js/lsh-session.js`, loaded in `<head>`; it asks nothing while the tab is in the background). **Log out** or access revoked on the Portal ends it at once, and so do 8 hours with no page of the course open for a trainer; a token that has run out is never renewed (the trainee comes back in from the Portal, a trainer signs in again), and a page opens signed out instead of failing. A trainer's token is kept like a trainee's (localStorage), not for the tab only, and a trainee's ticket on that device drops it. `js/lsh-session.js` is the same file in every LSH course repo; change it in all of them. The Portal's ticket itself is still good for a few minutes, once. `.github/scripts/sso.cjs` checks 7 hours idle signed in and 9 hours idle signed out.
- **🛡 A trainee can't copy, print or screenshot the course** (to keep the material from being reproduced): `js/lsh-no-copy.js` (the same file in every LSH course) puts a faint watermark with the trainee's name and the date over the page, so a screenshot or a phone photo shows whose it was; turns off copy, cut, right-click, dragging and selecting text outside answer boxes (typing, selecting and pasting in a box still work); blanks a printed page and refuses Ctrl/⌘+P, S, U; and Print Screen and the screenshot shortcuts the page can see blank it for a moment and say so. A web page can't stop the system's own screenshot tools or a camera: the watermark is what makes those traceable. It is on only for a signed-in trainee: a trainer, an admin, a trainer in 👁 Trainee view and the sign-in screen are unrestricted. `js/lsh-no-copy-wire.js` tells it who is signed in (the page's `state` after every render; on a page of its own, the session kept in the browser) and puts the watermark inside a lesson shown full screen too. A trainee's 🖨 Print on 🏅 My Scorecard prints it, watermark and all (it calls `lshNoCopy.printOwn()`, which lets that one print through; Ctrl/⌘+P stays off); their certificate's Print and every ⬇ Download still work. Checked by `.github/scripts/no-copy.cjs`.
- **Turning it on:** set `PORTAL_SSO_SECRET` (same value as the Portal) as a Worker secret. The admin password (`MASTER_ADMIN_PASSWORD`, the Portal's master admin password) must be set too. Until both are set, `/api/auth/status` reports `portalOnly: false` and the old name + batch form stays. A space or line break around the secret is ignored.
- **Which tickets are taken (`p`, `SSO_REQUIRE_AUDIENCE`):** a Portal ticket names the program it is for (`p`, the topic key `PROPERTY DAMAGE`). A ticket whose `p` is another program, a tool, or a course's tool link (`p: "tool"`) is refused (`code: audience`), and every ticket, a trainee's, a trainer's or the Sign-in check's, works once. A ticket with no `p` is still taken while the rollout is under way. **Set `SSO_REQUIRE_AUDIENCE` to `1` on every program once the Portal and all programs are deployed**: from then on a ticket with no `p` is refused too. **Single use is best-effort here.** The Worker marks a used ticket in KV (a read, then a write); KV is eventually consistent, so two uses of one ticket within a few seconds of each other, from different places, could both get in. Case Management uses a Durable Object for this and Standard Training its RECORD_GUARD; this course has neither binding.
- **If a Portal launch fails:** the message says why: `bad-signature` means the Portal's and this Worker's `PORTAL_SSO_SECRET` differ; "expired" means the link is old (open the program again from the Portal).
- **Ticket format and engine hooks:** see EA-PA-TRAINING's README (*Sign in on the Main Portal only*). `js/portal-gate.js` is the same file in every LSH course repo; the page is built from the EA-PA-TRAINING engine, which carries the hooks.

The Property Damage (PD) version of the LSH training portal, for PD Specialists at personal-injury law firms. It runs on the same engine as the EA/PA and Case Management portals (sign-in and approvals, lessons as slides, Knowledge Checks, the random Task simulator, AI-graded practice, Live Roleplay, Presenter view, SOP run of show, feedback, rankings, certificates and admin tools). All the content is property damage, built around one running claim.

It is a separate training module with its own repository and its own Cloudflare Worker, like the Case Management course. Live at https://propertydamageclaimstraining.legalsupporthelp.workers.dev/ and listed on the LSH Training Portal's LSH Academy Index as **Property Damage Claims Track**. It started in a folder of EA-PA-TRAINING and moved here.

## The running claim: Angela Carter

On Friday 09/18/2026, Angela was stopped at a red light when Kevin Hale, driving his mother's Ford Explorer, rear-ended her 2022 RAV4 XLE Premium. Her car went to a tow yard at $65 a day. Crestline Mutual (the at-fault carrier) wants a recorded statement and hasn't decided liability. Over five days the trainee takes the claim from the intake sheet to the final payment:

- opening the claims;
- a rental under her own coverage, then under Crestline's;
- moving the car out of storage;
- a $9,480 estimate that becomes $24,860 after teardown, and a total loss;
- a wrong valuation ($27,221.63), countered at $34,110.16 and agreed at $33,534.63;
- a "Release of All Claims" to mark up, an expired payoff letter, and the close-out.

The facts are in `build/pd_casefile.js` (the Claim File page). The AI grader reads the same file.

## What's in it

| Area | Where |
|---|---|
| **Day slides: the Canva decks** | `js/pd-canva.js`: each day's slides are that day's Canva deck, embedded in the slideshow in place of the written Task Overview and topic slides, and the first thing a day shows — 🎨 Day N Slides → (Day 1: Meet the Claim) → Quick Checks → Skill Builders → Trainer Checkpoint → Knowledge Check. Opening a day goes straight to the deck (the "Before you start" overview is under 📋 Objectives); positions saved under the old slide list are moved to the deck once. The decks are embedded, never linked: there's no "Open in Canva" link anywhere in the course. The embed uses Canva's own embed settings, with no sandbox: a sandboxed frame shows the first page, but its player can't turn the pages. On the deck, ← → turn its pages; Next moves on. To swap a deck, paste the design ID and view token from its share link into `PD_CANVA_DECKS`. |
| **Deck pages** (a day's deck, one slide per page) | Every day's slides are its Canva deck's pages, one step each (Day 1: 50, Day 2: 59, Day 3: 34, Day 4: 46, Day 5: 40), as images in `slides/dayN/` listed in `js/deck-pages.js`. Next → / ← Previous, ← → and a click on the slide turn them; in **Presenter view** Next → turns the slide the room sees, the live copy follows, and the notes panel shows that page's speaker notes and scenario (`js/deck-notes/dayN.js`; a page without notes offers the day's topic scripts); in the slides window, a click or ← → does the same. Audio mode reads each page's speaker notes. Saved positions move to the same place in the new list. **When a deck changes in Canva:** `node build/capture_canva.cjs [day…]` captures its pages from the view link in `PD_CANVA_DECKS` (Playwright; writes `decks/capture/dayN/`, not committed), then `python3 build/deck_pages.py --src decks/capture [day…]` (`pip install pymupdf pillow`) converts them and updates the list and its `?v=`. A PDF or PNG ZIP downloaded from Canva into `decks/` (day in the name) works too. **Real people's details** on the sample documents in the decks (names, addresses, phone numbers, emails, VINs, plates, policy and claim numbers) are blurred by the converter, per `build/deck_redactions.json` (day → page → areas); after a deck's pages are added, removed or reordered, check those pages again. `decks/` isn't published with the site. |
| **Days 1–5 lessons** (65 topics, 15 Quick Checks, 75 Knowledge Check questions) | `build/day1.js` – `build/day5.js`. Most topics no longer show as slides (the Canva decks do); the ones the decks don't teach but the day grades follow the deck (`PD_DECK_TOPICS` in `js/pd-canva.js`). All of them still feed the Quick Checks, Knowledge Checks, the day's Objectives and the trainer's talking points in Presenter view |
| **Skill Builders** (one per day, 4 parts each) | registry in `build/pd_practice_tools.js`; the exercises are in `js/pd-skillbuilders.js` |
| **📁 Documents** (21 claim documents, 4 templates, 5 handouts — all mock PDFs) | generated into `documents/` by `build/make_documents.py`; every page is marked *TRAINING — MOCK DOCUMENT*. Metadata and trainer audit keys in `js/pd-documents.js` |
| **🧪 Practice** | `js/pd-practice.js`: every day has three columns — 🧠 Skill Builder, 🗣 Communication (Call Sim line + roleplay), 🗂 Systems (LSH CaseWorX) |
| **🔥 Live Roleplay** | `build/pd_roleplay.js` (the data in `index.html` `ROLEPLAY_CATEGORIES` / `ROLEPLAY_PERSONAS`): 26 situations in five caller categories, each played by its own persona — 🤝 the client, 🛡 the Crestline adjusters, 🔧 the body shop (Riverside Collision Center's estimator / manager: teardown supplement, direction to pay, labor rate & aftermarket parts, parts backorder, the final bill, the total-loss teardown bill), 🚛 the tow yard (A-1 Metro's dispatcher: confirming the car, stopping the storage clock, release paperwork, personal property, the lien-sale notice, the yard that won't release the car) and 🚙 the rental counter / lender. Each category's `focus` is what its debrief grades inside the four rubric parts (for shops and yards: claim number and authorization, never authorizing payment the firm can't, the client signs nothing before the attorney reviews it, stopping storage, dates, CaseWorX). Each topic has its situation (`context`, what the caller and the trainee see), who placed the call (`caller`: `pd` or `them`), the adjuster's name where there is one (`as`), a different client's own name, facts and identifiers (`client`: `ids` is the claim number and plate, plus VIN and police report on a tow-yard call — shown to the trainee on the call; the caller is told it is NOT Angela and gets no dossier), and `must`, what the PD Specialist must do — the grader's alone: the caller never gets it, nor the Claim File's "Must Catch" section (`CALLER_DOSSIER_MD`), and the trainee's words reach both fenced as data in `<transcript>`. The grader also gets the case facts and returns an optional ✓/✗ `mustGetRight` checklist; a part score above its maximum is asked again, one call is graded and saved once. Topic ids are never renamed (saved history and assignments name them; a moved topic is found by its id). Each hub step has its own address (`#/crisisroleplay/<category>/<topic>/<mode>`), so Back and a reload keep the step; a call opened from 🧪 Practice has ← Back to Practice · Day N. Every day's Practice Lab lists its calls under 🛠 Tools for this session; they are practice, not graded lab parts, so they never hold the Knowledge Check or the next day. Plus a live call inside each Skill Builder |
| **📞 Call Sim** | ☎ **LSH CommX**, the training phone (the lshringchannel repo), opened through the Portal with `?program=PD` |
| **Trainer scripts** (Presenter view, Admin → Trainer Cues, Speaker Notes PDF) | `js/slide-scripts/day1.js`–`day5.js`, hand-written in the EA/PA course's format: one script per topic with four beats — ① the why, ② talk it through, ③ walk through it (First, Next, Then, Finally), ④ ask the room — plus the topic's scenario. `js/pd-scripts.js` shows them: on the Canva deck step, Presenter view steps through the topics with Next → / ← Previous (then on to the Quick Checks), while the deck itself moves in the slides window. |
| **Deck speaker notes** (per Canva page) | `js/deck-notes/dayN.js`: the speaker notes for every page of a day's Canva deck, edited from the deck's own notes, with a scenario for the room on every page (`window.DECK_NOTES[day] = [{page, title, notes, scenario}]`). When a day has them, Presenter view follows the deck page by page (Next → / ← Previous, a page picker), and Admin → Trainer Cues and the Speaker Notes PDF list them; days without them use the topic scripts. Day 1: all 50 pages. The `notes` text can be pasted back into Canva's notes panel as is. |
| Portal features (Presenter view, SOP, top bar) | `js/pd-updates.js`, a PD copy of the CM course's `js/cm-updates.js`. In the slides window the Canva deck stays live: a resize, full screen or a reconnecting presenter doesn't reload it or send it back to page 1, and ← → pressed there turn its pages. The console's live copy shows a note instead of a second deck. |
| 🏠 Main Portal (admins) | `js/portal-link.js`, the same file in every LSH course repo: while an admin is signed in, **🏠 Main Portal** in the top bar and **← Back to Main Portal** on the Admin screen open the LSH Training Portal's LSH Academy Index (`https://cm-training-activity.pages.dev/programs.html`). Change it in all the course repos. |
| 🧭 The top bar, organized | `js/lsh-topbar.js`, the same file in every LSH course repo: buttons that do the same kind of thing share one menu. **📁 Case File** is one tab for the Case File (or Claim File), 📁 Documents and 🗂 Workspace, which share a row of tabs at the top of their pages; **📚 Guides ▾** holds Notes, Handouts, 🧭 Orientation, Facilitator Guide and the Platform Blueprint; **⛶ View ▾** holds ⧉ Open in a new tab and ⛶ Full screen. A menu is made only when two or more of its buttons are on the bar. Change it in all the course repos. |

### The days

| Day | Topic | Skill Builder |
|---|---|---|
| 1 | PD claims foundations and setting up the claim | **Claim Setup Challenge**: audit the intake packet (a transposed VIN, an expired at-fault dec page, the storage clock), choose the claims and actions for today, make the first carrier call and write the claim setup note, then the day-one client call and the LSH CaseWorX file |
| 2 | Coverage: reading the policy and spotting coverages | **Coverage Spotter**: match each loss to the coverage that pays it, verify both dec pages, five "what if" files (hit-and-run, uninsured, excluded driver, limits too low), and a coverage memo to the attorney and the BI Case Manager |
| 3 | Rental, storage, inspections and repairs | **Rental, Storage & Repair Desk**: rental math (who pays which days), who pays each charge, the storage bill, a line-by-line estimate review (aftermarket parts, labor rate, missing scans and radar calibration), and the email to the adjuster |
| 4 | Total loss, valuation and negotiation | **Total Loss Valuation & Counter**: audit the valuation, pick the true comparables, build the counter (ACV, tax, fees, payoff, equity), write the counter letter, then negotiate live |
| 5 | Releases, payment, subrogation and closing | **Release Review & Close-Out**: mark up a "Release of All Claims" to PD-only, route the payment with an expired payoff letter, run the closing checklist, and write the closing note and BI handoff |

Auto-graded parts check against keys taken from the documents. Every key scores 100% when answered correctly; this was tested with `window.__pdUI`. Written parts use the portal's 100-point AI rubric with PD-specific criteria.

### Call Sim: Property Damage pack

There are 16 calls across five lines. Each one ends with the note that kind of call requires, graded with the call:

| Line | Calls |
|---|---|
| 📋 Claim Setup | Open the third-party PD claim · open the first-party rental claim · Angela's PD intake call |
| 🛡 Coverage & Liability | Verify the at-fault policy (expired dec page) · spot the client's coverage (her agent) · liability still under investigation |
| 🚙 Rental, Tow & Shop | Rental authorization after liability · the rental counter · the tow-yard release · the supplement stall |
| 💵 Negotiation & Total Loss | Negotiate the total loss · "My rental ends Thursday" · the payoff call |
| ✍️ Settlement & Close | The "standard release" · "Should I take it?" · the subrogation follow-up |

The course opens it at `https://cm-training-activity.pages.dev/simulators/call.html?program=PD` (a step adds `&mode=graded`; each day's Call Sim step names its PD line, but `&line=<its PD line>` isn't sent yet: LSH CommX doesn't have the PD pack, so the card points the trainee at the day's 🔥 Live Roleplays until it does). The Training Portal sends that on to the Call Sim — ☎ **LSH CommX**, the training phone — signed in through the Portal (nobody signs in again) and in its own tab: the phone rings, the trainee answers with a headset and works the call with the phone's own keys (mute, hold, transfer) and 🔎 Case lookup. Admins can change the address in **🧰 Tools → Admin: tool addresses**.

**Note on the call packs:** LSH CommX's scenario library is the Foundational pack on three lines (Reception and Calendar Management on the Main Line, Intake on the Intake Line), so a PD step naming one of the five PD lines lands the trainee on the phone's line picker until those calls are added on LSH CommX itself — a trainer writes them in its **📚 Scenarios**, or they are ported into its `src/scenarios.js`.

## 📞 Graded calls (the Call Sim on ☎ LSH CommX)

Every line has Practice and Graded calls on the Call Sim — ☎ LSH CommX, the training phone. A **graded** call (Graded call 1, 2… on the line, the same for everyone; the caller is unknown until the debrief) counts here: the Training Portal (its `/api/call-results`) keeps the trainee's graded calls in this program's store as `pd:callsim:<trainee id>`, by line, and the Worker lets the trainee read it but never write it. The dashboard band's **Graded calls** card (`js/graded-calls.js`) shows the best graded call on each line, averaged, with the lines and calls taken; each line's best is in its tooltip. It's read once a page load and again when the trainee comes back to the tab (at most every two minutes).

## 🕘 Attendance

**Attendance is not taken in this course.** It is centralized on the LSH Training Portal: **Master
Control → 🕘 Attendance** (`/attendance.html`), which takes and reviews attendance for every program,
per program per batch. This course has no Admin → 🕘 Attendance tab (`js/attendance.js` is gone), so
there is no second place to take it and no copy of that file to keep in step.

What this course still does for attendance:

- **Automatic Time In.** The Worker's `/api/checkin` records a trainee's first visit each day (Eastern
  time) as `checkin:<YYYY-MM-DD>:<trainee id>` = `{timeIn, at, name, batch, training}` — each trainee
  their own key, so a room signing in at once never overwrites one another; the same values are in the
  key's KV metadata for the portal; kept 40 days. The portal's page shows it marked "auto" until a
  trainer sets a Time In. `js/checkin.js` sends it (when the page opens, when the trainee comes back to the tab, and on
  their first click of the day) with the day they're on, "Day N: <title>", the Portal's own name for it.
- **Portal simulator grades.** The Portal keeps a trainee's simulator grades for this course in `pd:simresults:<id>` (Day 4's
  Email Workspace); the trainee may read their own: the dashboard band shows them as the **Simulators** card, and the Practice
  page marks the Email Workspace card done with its best score (`js/sim-results.js`).
- **Scores are self-reported.** The Knowledge Checks and Skill Builders are graded in the trainee's browser and saved by it; the Worker can't re-check them, so a determined trainee could write their own. Treat them as practice signals, checked on review, not as proof. (Security review 2026-11-19.)
- **Skill Builder scores.** Each graded part counts its first check (a check shows the answers from the second one on, so a
  later check is practice); the AI-graded writing counts its best review; the Skill Builder's score is the average over all
  its graded parts, a part not checked yet counting 0.
- **The records live in this course's KV**, under the Worker's `pd:` prefix: `attendance:<batch key>:<YYYY-MM-DD>` (`_none` for
  no batch) = `{batch, date, day, training, rows:{<trainee id>:{name, training, timeIn, timeOut,
  status, note, at, by}}}`. The portal reads and writes them directly, and keeps the attendance
  Google Sheet's **Platform Attendance** tab in step both ways. Only admins can read or write them.

The statuses, the per-batch summaries, the CSV downloads and the Google Sheet sync are all documented
in the Training Portal's README.
## 📉 Staying under Cloudflare's monthly request limit

The Cloudflare account is on **Workers Paid**: **10 million requests a month** for every Worker and Pages Function on the account, shared by every LSH site (this course's Worker, meaning everything under `/api/` and `/version`, plus the other courses, LSH CaseWorX and the Training Portal). Static files (the page, `js/`) don't count. `slides/` and `documents/` now come from R2 through the Worker, so each of those files a browser loads (or re-checks) counts too: see *Documents in R2*. Past the limit, Cloudflare charges for every extra million requests. Usage is under **Workers & Pages** in the Cloudflare dashboard.

So an open page asks the server sparingly (`POLL` in `index.html`, the same as the EA/PA course), and not at all while its tab is in the background. When it's back, whatever came due runs then; a quick look at another tab (Google Meet) asks nothing:

| What | How often | Before |
|---|---|---|
| A trainee's access and the day's task (`startApprovalPolling`) | every minute: their record, read once (and the day's task on the dashboard) | every 45 s, the record read twice, also in the background |
| A Skill Builders attempt reset (`liveTick`) | every minute (the minute check above counts) | every 10 s |
| Trainer feedback and Focus items | every 2 minutes | every 45 s |
| Waiting for approval | every 15 s | every 8 s |
| Admin: Trainee Audit, Rankings, Trainee Feedback | every minute, every record in one request | every 30 s, one request per trainee |
| A new version (`/version`) | every 3 minutes (a new build is confirmed 20 s later) | every 45 s, also in the background |
| The facilitator voice for AI feedback | every 10 minutes, only while the tab is in view | every 10 minutes |

That's about 3 requests a minute for an open trainee page (it was about 12), and about 2 for an admin on the Trainee Audit, however many trainees there are (it was about 2 per trainee).

Lists of records (the Trainee Audit, Trainee Feedback, and every day's add-on lessons and activities when the page opens) are read with `/api/storage/get-many` (up to 100 keys; for each key, the same rules and `pd:` prefix as `/api/storage/get`), not one request per record. A trainee is signed out as revoked only when the server answers that their record is gone or not approved: a server that doesn't answer (offline, or over a limit) no longer signs anyone out.

## 🧭 Orientation and the Blueprints

Admins have **🧭 Orientation** in the top bar, with two tabs:
- **No blueprint opens inside this portal.** Every blueprint is read on the **Main Portal's 🧭 Blueprint page**; the old `#/blueprint` and `#/orientation` addresses forward there, and the top bar carries neither. `/blueprint.pdf` (in trainees' Handouts) is still built here, from this course's trainee slides (`trainee` in `js/blueprint-content.js`) through `LSHBlueprint.doc('trainee')` — the standard navy cover, numbered contents and points / where / tip layout, as real text — for the Portal's Blueprint page to link to.
  - **It republishes itself after every deploy.** The published copy is matched against `APP_BUILD` and the Worker's deployment id (`/version`, from `version_metadata` in `wrangler.json`). The first admin page open after a deploy rebuilds it.
  - Its slides are written for this course — five days, this case — so the runtime rewrite of the shared engine's EA/PA wording no longer applies to them. `js/blueprint-content.js` still rewrites it for the Handouts card.
- **🛠 Trainer blueprint** (admins only, never at a public address): a cover and 11 slides on running the course. It covers signing in, the Trainee Audit, day feedback, surprise tasks and roleplays, the Claim File and the documents' 🔑 audit keys, Practice and the Skill Builders, Presenter view and the decks, SOP Reference and Trainer Cues, Batch Folders, Rankings and Content Studio, Activities and the feedback style, and Trainee view (attendance is taken on the Main Portal).
  - **⬇ Download PDF:** a landscape PDF, one page per slide, stamped with the build and the deployment.
  - **Numbering:** the cover is the Cover (★), then the slides are 1 to N everywhere: the contents buttons, the counter under the slide (`Cover · 11 slides`, then `1 / 11` to `11 / 11`), each slide's header and footer, and the PDF's page footers. The cover isn't counted, so nothing says 12.
  - **Files:** the slides are in `js/blueprint-content.js`. `js/lsh-blueprint.js` is the same file on every LSH platform, and `js/lsh-blueprint-course.js` is the same on every LSH course: copy them from EA-PA-TRAINING when they change there.
  - **Test:** `.github/scripts/blueprint.cjs`.

## Building

`index.html` is generated from the **Case Management course's** `index.html` (Case-Management-Training, last built from its `main` at `f02d92c`). That page is itself generated from the EA/PA portal, so the chain is EA/PA → CM → PD. To pick up engine changes:

```
python3 build/make_documents.py                                     # only if the claim documents changed (needs Node + Playwright: it prints the PDFs)
python3 build/build.py ../Case-Management-Training/index.html      # path to the CM course's index.html
```

`build.py` rewords the CM page for PD, then inserts the PD content from `build/`. **Its anchors were written against CM's page as it was before the Case Flow layout** (CM `f02d92c`), so against today's CM page it stops at its first anchor: refresh the anchors before using it again, or carry engine changes into `index.html` by hand (as the check-in, the simulator grades and the Portal sign-in changes were). Every edit checks that its anchor exists, so the script stops with an error if the CM page changed that part. When that happens, update the anchor in `build.py` and run it again. Carry new features from the CM course's `js/cm-updates.js` and `js/cm-skillbuilders.js` into `js/pd-updates.js` and `js/pd-skillbuilders.js` by hand. `js/daily-activities.js` is the same file as in the CM course.

**Content source:** the topics, Quick Checks and Knowledge Checks were written for this build from standard PI-firm PD claims practice; the slides trainees see are the Canva decks (Day 1 is the deck titled "Property Damage Claims DAY 1"; Days 2–5 are still to be confirmed from the decks). The decks couldn't be opened from the build environment, so before the first live batch, check that each day's deck is the right one and that the Quick Checks and Knowledge Check questions in `build/day1.js`–`day5.js` match what the deck teaches.


## 🗄 Documents in R2

The document-heavy folders (`slides/`, `documents/`) are kept in **Cloudflare R2**, the `DOCUMENTS` binding (bucket `lshtraining`, the same bucket the EA/PA course and LSH CaseWorX use), under `courses/pd/` (e.g. `courses/pd/slides/...`). `wrangler.json`'s `assets.run_worker_first` sends those paths to `worker.js`, and `docFromR2` answers from R2, with byte ranges (PDF viewers) and 304s for a file the browser already has.

- **Uploading:** `.github/workflows/r2-docs.yml` runs on every push to `main` that changes those folders: it uploads the files that changed and removes deleted ones (`.github/scripts/r2-sync.mjs`). **Actions → R2 documents → Run workflow** uploads every file (do this once, after setting the secret). It needs the repository secret `CLOUDFLARE_API_TOKEN` (a Cloudflare API token with *Workers R2 Storage: Edit*); until it's set, the run only prints a notice.
- **Fallback:** a file that isn't in R2 yet (the upload still running, or the token not set) comes from the Worker's static assets as before, and so does everything if the binding is missing or R2 fails. The files stay in the repository and in the deploy, so nothing breaks while R2 fills; once R2 has them all, the folders can be added to `.assetsignore` to leave them out of the deploy.
- **Requests:** these files now go through the Worker, so each one a browser loads or re-checks counts toward the account's 10 million Worker requests a month (and is one R2 read; 10 million a month are free). A class of 30 opening a few hundred slide images a day is roughly 100–200 thousand a month.
- **Checks:** `.github/scripts/r2-docs.mjs` (in *Checks*) serves a document from an in-memory R2: from R2 when it's there, byte ranges, 304s, HEAD, the static assets when it's missing or R2 fails, nothing else read from R2, and the `run_worker_first` list matching the folders.

## 🏅 Scorecards

Every approved trainee is on **Admin → 🏅 Scorecards** (also **🏅 Scorecards** on an admin's top bar) by themselves, with their scores: a new trainee, a new batch and a new score show with nothing done by hand (the page reads every `trainee:<id>` again once a minute while it's open; ↻ Refresh reads at once). A trainee sees their own on **🏅 My Scorecard** in the top bar (`#/scorecard`). It's the standard LSH Scorecard, `js/lsh-scorecard.js`, the same file in every linear LSH course: never edit it here, change it in all of them. What this course grades is `js/pd-scorecard-setup.js`: each day's graded pieces are the rows of Day-by-Day Feedback's *Their work this day* (`dayEvidence`), from the trainee's record and `progress:<id>` plus the Training Portal's grades the course already shows: Day 4's Email Workspace (`simresults:<id>`) and a graded call on the day's PD Call Sim line (`callsim:<id>`, lines from `js/pd-practice.js`). A day's score is the average of its scored pieces; a day is Passed at 70% (the Knowledge Check's pass mark) once every piece is scored, Needs work below it, In progress while one is still to do. The Overall is the average of the days with a score. Test: `.github/scripts/scorecard.cjs`.

**The EA/PA standard (2026-12-03).** `js/lsh-scorecard.js` is EA-PA-TRAINING's current copy: 🏅 Scores as a spreadsheet (lettered columns, each score's cell toned, a key under the table) and the trainee card in the standard format (the name and pills in a navy band, 📅 Day scores as a label · score · how table, each day's results in a band of its own — *Day N: what makes up this score*, blue while open — with 🧾 Why this score, ⭐ What you did great, ❌ What was wrong and 💡 What could have been done better side by side, and the trainer's 💬 feedback under each piece; 📐 the rubric profile in the same table).

## 🛡 Admin in the EA/PA layout

`js/pd-admin-shell.js` (EA-PA-TRAINING's `js/eapa-admin-shell.js`, adapted) puts the Admin screen in two sections, as EA/PA, Case Management and Foundational Training have it:

- **🏅 Scorecard** (where Admin opens, and where 🏅 Scorecards on the top bar goes): sub-tabs **🏅 Scorecards** (the standard Scorecard above), **🏆 Rankings**, **👥 Trainees & Actions** (a navy batch banner with every batch button — the batch, Include archived, 🔄 Refresh, ⬇ Cohort Report, 📦 Archive / ↩ Restore, 🙋 who asked for more attempts — then the trainees, every row's buttons in view, and 📈 Activities) and **💬 Trainee Feedback**. The old Rankings, Trainee Feedback and 🏅 Scorecards tabs open this page.
- **🛡 Admin Master Control**: ⚙ Trainee Audit & Settings, 📁 Batch Folders, 📋 SOP Reference, 🧑‍🏫 Trainer Cues, ✏️ Content Studio, 📋 Activities, 🗣 Feedback Style (and any tab another script adds), each with its heading as the same navy banner and its content on one solid white panel.

Every tab keeps its own render function; remove the `<script>` tag to go back to one row of tabs.

## 🧭 Standard routing: lessons → 🧪 Practice Lab → Knowledge Check

A day runs in one order: 🎨 the day's slides (with its Quick Checks) → 🧪 the day's **Practice Lab** → ✍️ the Knowledge Check, last. The Practice Lab is its own step, set up the way the CM and EA/PA courses do it, not a slide on the deck: the deck's last page reads **Next: 🧪 Day N Practice Lab →** and opens the lab on its first unfinished activity, and the lab's last activity reads **Next: ✍️ Day N Knowledge Check →**. The Knowledge Check waits for every graded activity of the day's lab: until each has its first check, it shows **Finish Day N's Practice Lab first**, every activity with ✓ and its score or **▶ Start** (which opens the lab on that activity), and how many are done. Never held: a trainer (👁 Trainee view is), a day whose Knowledge Check is already taken, a check just submitted, a day with no lab. It's `js/pd-practice-lab.js` and `js/pd-routing.js`; tests: `.github/scripts/practice-lab.cjs`, `.github/scripts/routing.cjs`.

### 🧪 The Practice page

**Practice** in the top bar opens the 🧪 Practice page, laid out as the Case Management course's: a hero with the **Any day** links (the claim documents, a quick roleplay call, LSH CaseWorX, 📋 Activities and **☰ Every practice item** — the old full list), your 🗂 CaseWorX case, then a **Day 1–5** tab row. The picked day (remembered on this device; first time, the first day with work left) shows its lab: **🛠 Tools for this session**, once each (the Call Sim, its 🔥 Live Roleplays, LSH CaseWorX, the Email Workspace), one card per activity (🎯 Graded or 🗂 Worked in CaseWorX, its status or score, and **OPEN →**), the lab's progress and **▶ Open the lab / Continue / Review** (🔒 until the day opens).

### 🖥 The PD Specialist Workstation

Every Practice Lab activity is worked the way the job is: on a workstation (`js/pd-workstation.js`). A strip names the trainee, the role, the claim file, what just came in and the in-story date (Day 1 is Mon 09/21/2026, the close-out is Tue 10/20). On the left is where the work came from: Rachel Owens's email, an adjuster's letter from Crestline, a client's call, the release from Riverbank Auto Finance, with its attachments (the claim documents). On the right is the app the work is done in: LSH CaseWorX, the coverage worksheet, the rental ledger, the valuation, Outlook with To / Cc / Subject filled in. The activity's questions, fields and grading are the same; only the frame is new.

## ⚡ Auto-grade: every score fills in by itself

The LSH standard, as the Case Management course runs it (`js/cm-auto-grade.js`): nothing waits on a second press. It's `js/pd-auto-grade.js`; test: `.github/scripts/auto-grade.cjs`.

- **Practice Lab writing** (the Claim Setup Note, the Coverage Memo, the email to the adjuster, the counter letter, the Closing Note): **Get AI review** hands the work in. If the AI doesn't answer (busy, the shared AI budget, no connection), the trainee reads **⏳ Handed in — it will be graded automatically**. No attempt is used: a first hand-in stays free and a repeat is given back. The part counts toward the day's Practice Lab, so a grader that is down never holds the Knowledge Check.
- **🎲 Random Tasks** handed in inside their window whose grade didn't come back show **⏳ Handed in · grading** and are never marked Missed while they wait.
- **Sent again by itself** on the trainee's own page:
  - a while after the course loads, on coming back to the tab, and every minute while it is open;
  - backing off 1 minute, 10 minutes, 1 hour, then every 6 hours;
  - at most 6 failed tries and 40 calls a day, one tab at a time;
  - work handed in while the page closed before the AI answered is sent at once.
- **The grade that comes back is the hand-in's:** its score, the work log the trainer's Day-by-Day and 🏅 Scorecard read, and the review under the part, marked 🤖 Autograded. Never run for a trainer or 👁 Trainee view, while typing, or in a hidden tab.
- **Saved** in the trainee's own record (`pd-ai-grades`), so a reload or another device picks up where it left off.
- **Already automatic:** the Quick Checks, the Knowledge Check and every keyed Practice Lab part are scored the moment they're checked. The 🏅 Scorecard re-reads the records by itself while it's open.

### 🧭 The activity layout

On a laptop or larger, a day's Practice Lab reads the way the LSH Academy tracks draw it (`js/pd-lab-layout.js`, presentation only):
- **The breadcrumb row:** PRACTICE LAB · DAY n · ACTIVITY i OF 4 · the activity's name.
- **DAY n'S ACTIVITIES** on the left: the day's four activities, each with its status (✓ its score, ⏳ handed in, In progress, Not started, or "Work it in LSH CaseWorX, then log it"). The open activity is lit, and **🧪 Every activity** opens the Practice Lab page.
- **The activity on the right:** the lab's title bar (💾 Save), then the workstation and its activity bar.
- **One way back:** **← Back to Day N lessons** sits at the left of the activity bar at the foot of every part (and every Skill Builder), back to the trainee's place in the day. The bar's other buttons are ← Previous and Next (on the last activity, Next: ✍️ Knowledge Check). There is no back or return button at the top.

The list takes the place of the row of activity tabs; a click on it calls the tab's own `wizardGoTo(i)`. Phones keep the tabs. `.github/scripts/practice-lab.cjs` checks the list and the breadcrumb, and that no Practice Lab button is mislinked.

### 🗂 Your CaseWorX case (Training Library files)

Each trainee is assigned one of the existing Property Damage files in the **LSH CaseWorX Training Library**. The Practice Lab works it every day (`js/pd-caseworx-cases.js`). The activities themselves are still built on Angela Carter's documents.

The library files tagged for the PD program are:

| Level | Files |
|---|---|
| Starter | MC-12 William Harris, MC-01 Maria Santos |
| Intermediate | MC-04 Robert Chen, MC-08 Tomás Rivera |
| Advanced | MC-25 Jose Hernandez, MC-53 John Doe, MC-56 Victor Salazar |

The list in the script has to stay in step with CaseWorX's `mock-cases.js`.

- **🧪 Practice page:** the header names the trainee's file by its case number and client, with **Open my case**. Trainees never see the MC id; only admins do, as CaseWorX does.
- **Each day's lab:** under DAY n'S ACTIVITIES, **🗂 Today in CaseWorX** names the file and that day's update to it:
  - Day 1: set up the PD file;
  - Day 2: confirm the coverage;
  - Day 3: rental, tow and shop;
  - Day 4: the estimate or the total loss;
  - Day 5: close out the PD.

  **Open my case ◧** opens LSH CaseWorX beside the activity, already on that file. The link is `?mock=<MC id>&program=pd`.
  **Day 1 is a search:** the file is already on file, so Day 1's button is **🔎 Find my case in CaseWorX ◧**. It opens LSH CaseWorX on its search (no `mock=`), and the strip names the client and case number to search for. From Day 2 the button opens the file directly. Nothing is created or uploaded: Day 1's and Day 5's 🗂 LSH CaseWorX steps (`pdSetup1:cms`, `pdClose5:cms`) are worked on the trainee's own file, the way the activity just did it for Angela.
- **The strip above LSH CaseWorX:** while CaseWorX is open on the file, the strip shows the file's facts to copy and the day's steps (Property Damage tab, Tasks, Notes, then Save Case). A plain CaseWorX opening still shows Angela's facts. Save Case in CaseWorX keeps the trainee's work as their own case for that library file.
- **Assignment:** an admin chooses the file per trainee in 🧰 Training Tools → **Admin: CaseWorX case assignments**. The choice is saved in the shared key `settings:cms` under `cwcases`, which trainees can read. A trainee left on **Automatic** gets a fixed pick from their ID, so their file never changes between visits.

`.github/scripts/practice-lab.cjs` (check 7) checks three things:
- the page names the case without its MC id;
- every day's lab shows Today in CaseWorX;
- Open my case opens LSH CaseWorX on the file with `program=pd`, and the strip shows the file and the day's steps;
- on Day 1, LSH CaseWorX opens on its search, the strip says which case to find, and no step asks to create a case.

### 🖥 Hands-on simulators

The Practice Lab is worked in the apps (`js/pd-simulators.js`, presentation only; checked by `.github/scripts/simulators.cjs`):

- **📄 Document Viewer:** a claim document's **Open** (the activity packets, the deck's Meet the Claim packet, 📁 Documents, the Case Profile) opens in a Document Viewer window beside the work. The file and URL are the same; **↗ New tab**, Ctrl/⌘-click and middle-click still open a tab, and Esc closes it.
- **🗂 LSH CaseWorX side by side:** opened from a Practice Lab activity, or from **Open LSH CaseWorX** under a document packet, LSH CaseWorX takes the right half of the screen and the activity stays on the left. A **📋 Case to key** strip above it holds the claim's facts from the Claim File (client, DOB, phone, PD/BI file numbers, date of loss, vehicle, VIN, plate, lienholder), each one click to copy (a value too long for its chip, such as the lienholder's payoff and per diem, ends in "…" and its tooltip holds the whole value). **⛶ Full screen / ◧ Side by side** switches; **✕ Close** works as before.

## 🖥 One screen, no scrolling

Every step ends inside the window on a laptop (1366 × 768) and a large screen (1920 × 1080). The window itself never scrolls (`js/lsh-one-screen.js`).

- **Built to fit:** the dashboard (as a trainee, in 👁 Trainee view and as a trainer: a trainee's Competency Profile sits under a one-row 🧰 Know Your Tools beside the scores, the ranking's formula is in its tooltip, and 💬 Your feedback is in the row with 🧪 Next activity and 🎓 Certificate), the 🧪 Practice Lab page, each day's Objectives, every deck page and Quick Check with its Previous / Next bar, the Knowledge Check and its checkpoint, every Practice Lab activity (inside the 🖥 workstation a long email or worksheet scrolls in its own pane, as a real app's does), and the 📂 Case Profile's twelve tabs (a long tab sets its type a little smaller, never under 11px). `js/pd-fit.js` takes back the room where a page ran over.
- **Long pages turn, they don't scroll** (`js/pd-pager.js`, the Nexus "PAGE X OF Y"): 📁 Documents, 🧰 Tools, Handouts, the Facilitator Guide, Activities, Notes, 🎲 Tasks, Orientation, the Admin tabs and the 🧪 Practice page's **☰ Every practice item** list (a filter at a time, with one back button, ← 🧪 Practice) show one screen at a time with **‹ Previous · PAGE 2 OF 5 · Next ›**. A page is cut between cards, rows and paragraphs, never through one (a table between its rows, so 🏅 Scorecards' page 1 starts its table; a page is never left with only its heading). The wheel, Page Up / Page Down and tabbing to a field turn the page. The elements, links, fields and buttons stay where they were: only the part on screen shows. A phone scrolls as before.
- **The fixed pills sit in the footer line** on a computer: a trainee's 💬 Feedback at its left, **Return to LSH CaseWorX / Email Workspace** (once the tool's frame is closed) at its right, the footer's text kept clear of both; they never cover the page.
- **No flicker:** a redraw (Next, Previous, an answer) shows the new page without the old fade from transparent.
- Tests: `.github/scripts/fit.cjs` (640 steps), `.github/scripts/pills.cjs`, `.github/scripts/admin-layout.cjs` (🏅 Scorecards' page 1, Admin Master Control's sub-tabs on one row).

## 🏛 The Case Management way (top bar, dashboard, Practice, a day's first page)

The course reads like the Case Management course. Its own file, `js/lsh-academy-ui.js`, is used here unchanged (the tokens, the top bar's pills and order, the dashboard's strip and day cards, the deck's dock), with `js/pd-cm-align.js` for what this course adds. Presentation only: every page, route, key and score is as it was.

- **Top bar**, CM's order: Dashboard · Claim File · Practice · Tools ▾ · Guides ▾ · Scorecard · 👁 Switch View · 🎓 LSH Academy Index, on one row at 1366 px. A trainer's 👁 Trainee view and 🛡 Back to Admin view are one **👁 Switch View**; in the Trainee view, 🧭 Orientation and the Facilitator Guide are not in Guides; a trainee is not offered the 🛡 Admin sign-in (trainers come in from the Portal, `/?admin=1`); 📋 Activities is on the 🧪 Practice page. `js/portal-link.js` is CM's copy: 🎓 LSH Academy Index for everyone.
- **Dashboard**: the hero keeps its height (it was cut off at 1366 × 768); 🧰 **Know Your Tools** (opens 🧰 Tools) beside the five score tiles; the day cards; **🧪 Next activity** under them, the first Practice Lab activity not checked yet (as its ▶ Start).
- **A day's first page** is CM's **📋 Training Agenda**, on one screen: the day and its objective, Part 1 · 📚 the lessons as numbered rows, Part 2 · 🔁 the daily loop (🧪 Practice Lab → ✍️ Knowledge Check), and the ungraded 🧠 Warm-up. It ran off the screen before, its **Start Day N →** below the fold; `fit.cjs` now checks it. **Start** on a day card opens it the first time the day is opened; **Start Day N →** opens deck page 1, later Starts open the deck (a trainee part-way through is put back on their page), and **📋 Objectives** shows it again (`.github/scripts/day-agenda.cjs`).
- **Back / Forward:** a page with no address of its own (🧰 All tools & my work log, 📞 the Call Sim, 🛡 Admin, 🏅 Scorecards) gets its own browser history entry (the same URL; no new route), so Back returns to the page before it and Forward comes back to it. The top bar lights 🏅 Scorecards on the Scorecard section and 🛡 Admin (which opens Admin Master Control) on the rest (`.github/scripts/history.cjs`).

## 🔗 Every link and button resolves

`.github/scripts/links.cjs` (CM's `links.cjs`, for this course) reads every link and button, at 1366 × 768, as a trainer sees the course: the top bar, the dashboard, every page, the 12 Case Profile tabs, Admin's tabs, each day's Objectives, every deck page, the Knowledge Check and its checkpoint, the 🧪 Practice page and every Practice Lab activity. An in-app route must exist, `#id` must be on the page, a same-site file (`/documents/…`, `/decks/…`, `/js/…`) must answer 200, an external link must be a well-formed address, no `#` may be a dead end, every function an onclick calls must exist, and every `goto('page')` and `openTool('id')` must name a page the app draws and a tool that exists (an unknown tool id did nothing, silently).

## 🎨 LSH Nexus design standard

**Lesson content font: League Spartan.** Every lesson page (a day's Objectives, the deck's HTML pages and Quick Checks, Meet the Claim, the Knowledge Check's questions and answers) reads in League Spartan. Buttons, fields and the Previous / Next bars stay in Plus Jakarta Sans, and the Knowledge Check header stays in Merriweather.

`js/pd-nexus.js`, presentation only: Deep Midnight Navy `#1A2238` / `#1E2742` and Slate `#253052` / `#2B3654`, the LSH emblem burnt orange `#D97724`, the gold gradient `#E8B84B → #D49A2A` on the active tab and the CTAs, the canvas `#F4F6F9`, coaching callouts `#FFFBEB` / `#FDE68A` and reference banners `#EFF6FF` / `#BFDBFE`, status pills. Plus Jakarta Sans for every control and reading line (tabular numbers), Merriweather for the flagship headers only (the dashboard hero, ✍️ the Knowledge Check, the Case Profile, the Batch Sheet). Radii: 14px outer cards, 12px inner, 8px bars and text boxes, full pills for tags and nav. No route, link, key, handler or score is changed.

## 📂 The Case Profile

The Claim File (`js/pd-case-profile.js`, the same route and Claim File | Documents tabs) is the LSH Nexus dossier: a navy hero (the claim's emblem in a gold frame, the caption in Merriweather, the claim numbers, the posture in gold italics) and twelve tabs in two rows: 📌 Read This First · Case & Vehicle Snapshot · Non-Negotiables & Deadlines · Why This Claim Is Complex · Parties & Contacts · Standing Claim Instructions · Liability & Facts · Claim Timeline · Insurance & Coverage Limits · Damages, Rental & Payoff · Key Documents & Evidence · Quick Reference: Do's and Don'ts. Each opens one white card, with amounts, dates and claim numbers in bold amber. Every fact is `CLIENT_PROFILE_DOC`'s (the single source the graders read) or a document's.

**What a trainee sees (QA crawl 4):** the file as it stood when their furthest open day's work starts — Day 1 → 09/21, Day 2 → 09/24, Day 3 → 09/29, Day 4 → 10/05, Day 5 → 10/12 (`CASE_FILE_DAY_ASOF`, `caseFileViewer` / `caseFileAsOf` in `index.html`, the same date filter as the caller's file). The timeline, the money and every " · " fact stop at that date, the banner says only what is known by then, and the card's kicker says "📅 the file as of …". "Must Catch" (Why This Claim Is Complex) and the valuation's "What's Wrong" are the trainer's answer key, never a trainee's; a trainee who has passed Day 5 sees the whole file without them. A trainer sees everything; 👁 Trainee view opens every day, so it shows a Day 5 trainee's file.

## ✨ The elite look and 🔠 big and bold type

- **✨ Elite** (`js/pd-elite.js`, after `js/pd-deck-style.js`, which already dresses the slideshow): the standard LSH design on the rest of a day's work — the Knowledge Check, the Skill Builders, the Practice page and the Objectives on solid white panels with the blue-gold keel along the top (no frosted glass over the photo), the Knowledge Check's heading as a navy banner with the orange rule, the Skill Builder's step tabs as navy pills, its scenarios on warm cream with an orange edge, its tables with the navy header, and one primary button everywhere: dark navy with the gold keel. The Admin banners and the Scorecard keep their own buttons.
- **🔠 Big and bold** (`js/pd-bold.js`, loaded last): the LSH type standard ("bigger, bolder, prominent fonts in every skill-building activity"), as EA/PA's Practice Lab and Knowledge Check. Every Skill Builder activity reads at 16–16.5px and bold (it was 13px): its title (23px), briefing, scenario, document rows, tables, labels, fields, buttons and step tabs. The Knowledge Check: the question at 21–26px, 800, the answers at 18px on large tiles, the chosen answer orange. Quick Checks at 19–21px, the Objectives page and the dashboard's Day cards heavier. The top bar keeps its sizes so the course name stays whole; phones keep a smaller step.

Both are design only: no text, order, answer, score or saved place changes. Remove a `<script>` tag to go back.

## Checks

`.github/workflows/checks.yml` runs on every pull request and every push to `main`:

- JavaScript syntax, local files and JSON (`check-site.mjs`)
- every claim document and handout exists, and every document packet points at a real document (`check-data.mjs`)
- `wrangler deploy --dry-run`
- a browser smoke test that signs in and renders every slide, Knowledge Check, page and Skill Builder part at desktop and phone width (`smoke.cjs`)
- server requests (`requests.cjs`): `get-many` gives a trainee only their own and public records and an Admin every one, reads under the `pd:` prefix, and refuses more than 100 keys. With the checks sped up, a trainee's page loads every day's content in one request, reads their record and the day's task about once per check, checks for a new version rarely, and asks nothing while the tab is in the background (catching up when it's back) or on a quick switch to another tab and back. A server that doesn't answer doesn't sign the trainee out; a revoke does. The Trainee Audit and Trainee Feedback read every record in two requests.
- the score table (`score-table.cjs`): in Admin → Trainee Audit → View Detail → Day-by-Day Feedback, each day's **Their work this day** is the standard LSH "why this score" table — a row per scored activity (Knowledge Check, Quick Checks, the day's Skill Builder, other graded work and roleplays, the random task) with its score against the 70% pass mark and the columns 🧾 Why this score, ⭐ What you did great, ❌ What was wrong and 💡 What could have been done better, filled from the grader's notes in the work log (strengths, blindspots, growth suggestions). A score saved without notes says the details weren't recorded; no cell is left blank. The AI's "Suggest wording" still reads the same evidence.
- 🏅 Scorecards (`scorecard.cjs`): trainees registered in an existing batch and in a new one typed oddly (`b 11-28-26`, day-first `B281126`) are each listed once under B112826, and the picker lists it once; unapproved, rejected and archived trainees aren't; a trainee who registers while the page is open is taken in on the next read, with the score they then earn; a key the store lists with no record behind it doesn't stop the others; a trainee sees their own on 🏅 My Scorecard.
- 🧭 routing (`routing.cjs`) and 🧪 the Practice Lab (`practice-lab.cjs`): lessons → Practice Lab → Knowledge Check, as above
- ☁ progress restore (`progress-restore.cjs`): a Knowledge Check result (and a graded lab activity) reaches the cloud snapshot at once, and signing in again with an older snapshot never takes back a pass, a best score, history or checked lab parts
- 💾 lab auto-save (`lab-autosave.cjs`): flag-table and sorter picks and checklist boxes come back after a reload, and their check grades them
- 🔓 day unlock (`day-unlock.cjs`): the next day opens only once every graded activity of the day's Practice Lab is checked or ⏳ handed in (the Knowledge Check's checkpoint rule), not after one
- 🏃 lab runs (`lab-runs.cjs`): a Practice Lab run is one pass through the lab (its part checks update that run), so the dashboard's "Avg across all attempts" and the Scorecard's "best of N runs" count whole passes; saved histories still load
- ✍️ the Knowledge Check's fail line (`kc-fail-message.cjs`): chosen by the score, not at random — "So close!" only within 2 questions of a pass
- ⚡ auto-grade (`auto-grade.cjs`): as above, with the AI made to fail and then answer
- AI errors (`ai-errors.cjs`): a missing or invalid key, no credit and a refusal are asked once, never retried, with the plain message for a trainee and the Claude fix for a trainer; a Practice Lab review in the wrong shape (`[{…}]`, `"30/35"`) is read the way it was meant, and one with no readable scores is asked again once, then kept as ⏳ Handed in (no attempt used), never saved as 0
- the roleplays (`roleplay-attempts.cjs`, `roleplay-session.cjs`): chatting in the Practice Lab's live call never spends a repeat attempt (a repeated debrief spends one, given back if it fails), and its debrief is practice (no Skill Builder score, no run, no day unlocked); a reply that doesn't come back is said outside the transcript with the trainee's text back in the box; 🎲 Quick Practice's caller fits the situation; the 🎯 2-Part Challenge's debrief grades Part 2; the 🔥 debrief is in view on a paged screen
- 🔥 call practice fixes (`call-fixes.cjs`): the caller's prompt has no answer key and the trainee's words are fenced as data, the grader sees the case facts and returns the ✓/✗ checklist, an out-of-range part is asked again and a truncated reply reads "couldn't be read", End & Get Debrief grades and saves once, the box is locked while a reply is pending and after the call, a failed opening line is said outside the transcript and nothing is graded, the hub (every way in), the live call and its debrief fit one screen at 1366×768 and 1920×1080, Back and reload keep the hub step, the Practice day buttons show the best score, Quick Practice only deals unlocked days, an assignment clears once done, and the situations agree with Angela's file
- 🧪 QA crawl 3 (`crawl3-fixes.cjs`): a trainee's Shift+Enter line stays one turn (a typed "THEM:" is defused) and look-alike tags (＜／transcript＞, ‹/transcript›) can't close the fence; Skill Builder answers and Random Tasks are fenced in `<submission>` and their part scores are strict (out of range → asked again → an error, nothing saved); the Practice Lab debrief gets the claim file; a caller gets the file only as it stands on the call's date (`callerDossier`), never the valuation audit or "must be corrected"; the ✓/✗ checklist is the call's own `must` (the category focus is context); Timed mode is graded against its 4:00 target; the calculator gives the method before the figure; the scenarios, the Day 1 lesson, the Must Catch list and the week's calendar agree with the file
- 🧪 QA crawl 4 (`crawl4-fixes.cjs`): a Random Task's working notes go inside the fenced `<submission>`, labelled as the trainee's (never the grader's context); every `<` and `>` a trainee types becomes ‹ › after invisible characters (U+034F, U+180E, U+2061–2064, variation selectors, tag characters) are dropped and Cyrillic look-alike tag names are defused (`aiFenceTags`); Random and Surprise Task graders get the claim file; the Claim File by day (above); the caller's file learns Riverbank's payoff on 10/05 and Priya Shah on 10/01; a different client's call gives the trainee, the caller and the grader that client's claim number and plate (VIN and police report on a tow-yard call, `client.ids`); the supplement calls confirm the rental continues while the supplement is pending; the 2-Part Challenge's rapid tasks get the call's date and the file as of that date (one fallback set per stretch of the file); the run of show names each Skill Builder's live-call part; "Professional Judgment & Advocacy" and the "Exemplary PD Specialist" tier (a saved "Executive Lead" reads the new way); a Skill Builder practice call isn't counted on the 🏅 Scorecard (graded 🔥 Live Roleplay calls are); the dead calendar tool (`build/pd_calendar.js`), the EA simulators no route opened and `index.html`'s own `crSendChat` are gone; the Day 1 audit, the photo log's date (09/21), the car seat receipt ($267.89 + $22.10) and the $52 SUV (a hypothetical) agree with the documents.
- 🧭 QA crawl 4 flow (`crawl4-flow.cjs`): the Knowledge Check (`#/day/N/check`) and its result (`#/day/N/result`) have their own addresses and the answers so far are auto-saved ("kc-draft", this browser), so a reload, Back or Forward returns to the check with its answers and to the result with its answer review; 🧰 All tools is `#/tools`; a trainer's assigned call is flagged on the Dashboard and 🧪 Practice ("🧑‍🏫 Assigned by your trainer: … Start →", gone once it's done); the debrief note follows the tiers (70–84 "Passed — now sharpen it", "not yet" under 70); 🎲 Quick Practice → Back → Forward returns to `#/crisisroleplay/quick`; one way back on each Day screen ("← Back to Day N lessons" on the Knowledge Check and in the lab, "← Previous question" in the check) and on a hub step or call opened from Practice ("← Back to Practice · Day N"); the 2-Part debrief hides "Ready for feedback…" once it shows; the certificate signatories and 💬 Your feedback wrap at 1366 and 390; one pair of quotes in the assign toast; the agenda and the checkpoint say "4 activities (3 graded)".
- 🧪 QA crawl 5 (`crawl5-fixes.cjs`): a Daily Activity's answer and attachment name, the trainer's day-feedback excerpts and drafts go inside a fenced `<submission>` and a note for ✨ Get Feedback inside `<note>` (data, never instructions); a trainee's name reaches a prompt through `promptName` and the download name box takes only what registration allows; a Surprise Task is generated from the file as of its day; a 2-Part Challenge on another client's call grades Part 2 on Angela's file as of Part 2's date; 🎲 Quick Practice's summary gets the case facts; 📁 Documents and the Claim File's Key Documents tab list a later day's document locked ("🔒 Arrives on Day N", no figures; `pdDocLocked` in `js/pd-documents.js`), a Skill Builder's packet still opens its own; Day 1 has A-1's 09/21 tow ticket (AC22, new — sync it to R2 with the other documents) and the final invoice is Day 3's; Day 3 works as a plan on 09/29 (storage to the teardown, $780; no 10/05 offer); Day 2's loan balance is Angela's estimate; the Harbor Point rental is a compact SUV; Day 2's "Verify the Coverage" has its live call (practice); the EA/PA leftovers (drill, Financial Practice Sheet, Call Handling Studio, Day 6/8/9 simulators, the EA invoice answer key cue) are cut here and in `build/build.py`.
- 🧭 QA crawl 5 flow (`crawl5-secure.cjs` with the Portal's sign-in, the rest in `crawl5-fixes.cjs`): a 401 signs a trainer out only when the request carried their current admin token (the boot reads went out before it was restored), and 👁 Trainee view survives a reload; a finished assignment stays cleared (`assignedRoleplayDone` on the record, `activeAssignment()`; syncs run one at a time); the Knowledge Check opened from its address adds no history entry; one way back on the assigned call's hub step, the Practice Lab at 390, Trainee Audit and a trainer's Claim File; the footer says a trainer is signed in; page 1 of a paged screen starts its content; "☰ Every practice item" is `#/practice/all`; a call's real length and "What to sharpen" on a passing debrief; #/scorecard with no trainee says so instead of looping.
- 🧭 QA crawl 3 flow (`crawl3-flow.cjs`): 👥 Trainees & Actions under 🏅 Scorecards opens a trainee's detail; a graded Live Roleplay counts toward its Practice plan day; the 🔥 hub and its addresses keep a locked day's situations locked for a trainee (🔒 + the day; a trainer's assignment, a trainer and 👁 Trainee view open them); tiers sit on the 70 pass mark (below it reads not-yet-passing; "Specialist"); one back button on the mode step and in a call; 🎲 Quick Practice has its own address (`#/crisisroleplay/quick/call`); the 2-Part screen has Restart and scrolls in its box; a reloaded Practice Lab keeps its activity; Back from a lab opened at the Knowledge Check gate returns to the gate; a locked day's address becomes `#/dashboard`; the Scorecard key says the day averages its scored pieces
- 🔧🚛 shop and tow calls (`shop-tow-calls.cjs`): five caller categories, each topic played by the persona that fits it, old topic ids still resolve, a body shop and a tow yard call carry the role and the case facts to the AI and their debrief grades authorization / storage, every day's Practice Lab lists its calls, and the hub, its categories and each day's Practice Lab fit one screen
- 🖥 one screen (`fit.cjs`): every step fits 1366 × 768 and 1920 × 1080 with nothing below the fold; 💬 the fixed pills (`pills.cjs`); 🛡 the Admin page (`admin-layout.cjs`)
- 📋 a day opens on its Training Agenda (`day-agenda.cjs`); ⬅ Back / Forward (`history.cjs`)
- 🔗 links (`links.cjs`): every link and button resolves, as above
- graded calls (`graded-calls.cjs`): a trainee reads their own `callsim:` record (kept by the Training Portal), never another trainee's, and can't write it; the dashboard band's Graded calls card shows — and 0 lines without graded calls, and the best on each line averaged with them.

To run them locally:

```
node .github/scripts/check-site.mjs
node .github/scripts/check-data.mjs
node .github/scripts/server.mjs 8787 &
node .github/scripts/smoke.cjs http://localhost:8787/
node .github/scripts/blueprint.cjs http://localhost:8787/
node .github/scripts/requests.cjs http://localhost:8787/
node .github/scripts/graded-calls.cjs http://localhost:8787/
node .github/scripts/score-table.cjs http://localhost:8787/
node .github/scripts/scorecard.cjs http://localhost:8787/
node .github/scripts/routing.cjs http://localhost:8787/
node .github/scripts/practice-lab.cjs http://localhost:8787/
node .github/scripts/progress-restore.cjs http://localhost:8787/
node .github/scripts/lab-autosave.cjs http://localhost:8787/
node .github/scripts/day-unlock.cjs http://localhost:8787/
node .github/scripts/lab-runs.cjs http://localhost:8787/
node .github/scripts/kc-fail-message.cjs http://localhost:8787/
node .github/scripts/auto-grade.cjs http://localhost:8787/
node .github/scripts/ai-errors.cjs http://localhost:8787/
node .github/scripts/roleplay-attempts.cjs http://localhost:8787/
node .github/scripts/roleplay-session.cjs http://localhost:8787/
node .github/scripts/shop-tow-calls.cjs http://localhost:8787/
node .github/scripts/call-fixes.cjs http://localhost:8787/
node .github/scripts/crawl3-fixes.cjs http://localhost:8787/
node .github/scripts/crawl3-flow.cjs http://localhost:8787/
node .github/scripts/crawl4-fixes.cjs http://localhost:8787/
node .github/scripts/crawl4-flow.cjs http://localhost:8787/
node .github/scripts/crawl5-fixes.cjs http://localhost:8787/
node .github/scripts/crawl5-secure.cjs   # (its own test server, with the sign-in secrets)
node .github/scripts/fit.cjs http://localhost:8787/
node .github/scripts/links.cjs http://localhost:8787/
node .github/scripts/day-agenda.cjs http://localhost:8787/
node .github/scripts/history.cjs http://localhost:8787/
node .github/scripts/pills.cjs http://localhost:8787/
node .github/scripts/admin-layout.cjs http://localhost:8787/
```

The smoke and requests tests need Playwright.

## Deploy (Cloudflare Workers)

1. In Cloudflare → Workers & Pages → Create, import this repository (leave the root directory as the repository root). The Worker is `propertydamageclaimstraining` (the `name` in `wrangler.json` must match the Worker name in Cloudflare), so the course is at `https://propertydamageclaimstraining.legalsupporthelp.workers.dev/`.
2. KV: the Worker binds the same `LSH_KV` namespace as EA/PA and CM. **All PD keys are stored under a `pd:` prefix**, so PD trainees, progress and settings never mix with EA/PA (no prefix) or CM (`cm:`). To use a separate namespace, change the `id` in `wrangler.json`.
3. Secrets (the same as the CM course):
   - `MASTER_ADMIN_PASSWORD`: admin sign-in (the LSH Training Portal's master admin password: one password on every platform); setting it switches on secure mode. Set it as a Secret.
  - `AI_GATEWAY_SECRET`: optional (a Secret; the same value as on the Portal). When set, every AI call goes to the Main Portal's shared AI gateway (`/api/ai-gateway`): one master key pool and one shared budget for every call flow, counted per program. Without it this Worker uses its own `GEMINI_API_KEY` pool.
   - `ANTHROPIC_API_KEY`: Claude answers every AI feature (the call and email simulators, roleplays, AI grading) when it is set; `ANTHROPIC_MODEL` and `ANTHROPIC_EFFORT` tune it. If Claude is unavailable the Gemini key below takes over. `/version` shows which one is answering. When the AI can't answer because of its setup (no key, an invalid key, no credit) or declines a request, the page asks once, never again: a trainee reads "The AI coach is unavailable right now — your work is saved; try again in a minute", a trainer the fix (`ANTHROPIC_API_KEY` on the Worker; credit under Billing in the Anthropic Console). Busy / rate-limited / overloaded replies are still retried with backoff.
   - `GEMINI_API_KEY10`: the PD course's own Gemini key, the backup (or the only AI key, without `ANTHROPIC_API_KEY`); the secret saved as `Gemini_API_Key10` is read too. If it isn't set, the Worker falls back to `GEMINI_API_KEY`. Not needed when `AI_GATEWAY_SECRET` is set.
   - `SESSION_SECRET`: optional.
4. The Training Portal already lists PD (prefix `pd:`, 5 days) in `functions/api/program-progress.js` and `functions/_attendance.js`: change `days` there if the day count changes.

## 🎨 The standard page style

This program's look is the LSH standard, shared with the Training Portal and
the other four programs. The block that carries it sits at the end of the
`<style>` in `index.html`, marked **"The LSH standard page style"**, and is
byte-identical in all five programs.

**It is a vendored copy, not a link.** The Portal's `theme.css` — and the
"The standard page style" section of the Portal's README — is the source of
truth. Change it there first, then copy the block down into each program. The
copy is deliberate: every program deploys on its own, and no other site's
deploy can restyle this one.

What it does:

- The page sits on a photo behind a wash. Each program keeps **its own image**,
  pointed at by its own `body::before`; only the strength is shared (`.40`).
- The panels on top of it are translucent (`--surface-glass`, `--surface-blur`),
  so the backdrop carries on underneath instead of stopping at every card.
- The colour rules in the block are what the backdrop costs, not decoration.
  Text must clear WCAG AA (4.5:1, or 3:1 at 24px / 18.7px bold) against the
  **photo**, not against a white card that is no longer white. That is why
  `--ink-soft` is `#2B2F3E` rather than the `#5B6178` tuned for white, why
  orange is never used as lettering on the photo, and why a label on an orange
  fill is dark rather than white.

Changing any surface here means re-checking contrast against the photo. The
audit that produced these numbers screenshots each view twice — normally and
with every glyph transparent — and scores each text run against the pixels
actually behind its own lettering.

## 🧑‍💼 Staff edition (self-paced)

LSH staff take this same course from its Staff card on the LSH Training Portal: same site, nothing a trainer runs. The Portal's ticket names the topic `STAFF PROPERTY DAMAGE`; `worker.js` (`editionEnv`) then keeps their records under `pdstaff:`, apart from the trainees', and `js/lsh-staff.js` opens every video, hides rankings, Batch Sheet, Presenter view and trainer feedback, and says staff / admin instead of trainee / trainer. Nothing changes for trainees and trainers. Checked by `.github/scripts/staff-records.mjs` and `staff-walk.cjs`.
