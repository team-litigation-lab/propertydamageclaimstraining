/**
 * LSH Property Damage Claims Track — Cloudflare Worker (secured)
 *
 * Same engine as the EA/PA portal worker. All storage lives in the shared
 * LSH_KV namespace under a "pd:" key prefix, so the PD, CM and EA/PA portals can
 * use one KV namespace without their trainee/progress records colliding.
 *
 * Secrets (set once with `wrangler secret put <NAME>`):
 *   ANTHROPIC_API_KEY  — Claude answers every AI feature when it is set (ANTHROPIC_MODEL / ANTHROPIC_EFFORT to tune).
 *   GEMINI_API_KEY10   — the PD course's own Gemini key: the backup reviewer (or the only one, without ANTHROPIC_API_KEY).
 *                        Required unless AI_GATEWAY_SECRET is set (GEMINI_API_KEY is used instead only if
 *                        GEMINI_API_KEY10 isn't set).
 *   AI_GATEWAY_SECRET  — optional; when set, every AI call Claude doesn't answer goes to the Main Portal's shared AI
 *                        gateway instead (viaGateway below), and no Gemini key of this Worker's own is needed.
 *   GEMINI_MODEL       — optional, default "gemini-3.8-flash" (falls back to gemini-3.5-flash-lite)

 *   MASTER_ADMIN_PASSWORD — admin sign-in (the LSH Training Portal's master admin password: one password on every platform). Setting this switches the portal
 *                        into SECURE MODE: every storage and AI request must carry
 *                        a signed session token.
 *   SESSION_SECRET     — optional; signs session tokens (defaults to MASTER_ADMIN_PASSWORD)
 *
 * Without MASTER_ADMIN_PASSWORD the Worker runs in the old open mode so nothing breaks
 * before you've configured it (the Admin screen shows a warning).
 */
/* ---------- KV with the "pd:" namespace prefix ---------- */
const KV_PREFIX = "pd:";
function kvOf(env) {
  const raw = env.LSH_KV;
  if (!raw) return null;
  return {
    get: (k) => raw.get(KV_PREFIX + k),
    put: (k, v, o) => raw.put(KV_PREFIX + k, v, o),
    delete: (k) => raw.delete(KV_PREFIX + k),
    list: async (opts = {}) => {
      const r = await raw.list(Object.assign({}, opts, { prefix: KV_PREFIX + (opts.prefix || "") }));
      return Object.assign({}, r, { keys: r.keys.map((x) => Object.assign({}, x, { name: x.name.slice(KV_PREFIX.length) })) });
    }
  };
}

const JSON_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store" };
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: JSON_HEADERS });
const enc = new TextEncoder();

/* ---------- tokens: "<role>.<subject>.<expiry>.<hmac>" ---------- */
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// The admin password: MASTER_ADMIN_PASSWORD, the LSH Training Portal's master admin password (one password signs an admin in on the Portal and on every platform).
function adminPass(env) { return env.MASTER_ADMIN_PASSWORD || ""; }
// The admin password is compared as a person types it. Both the stored and the typed password are read without spaces or line
// breaks around them, quotes pasted around the whole password, invisible characters (zero-width spaces, soft hyphens) or curly
// quotes and long dashes: a secret pasted into Cloudflare with any of these signs in from a saved (autofilled) password but could
// never be typed.
const PASS_INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u2028-\u202F\u205F-\u206F\uFEFF]/g;
const PASS_CURLY = /[\u2018\u2019\u201A\u201B\u2032\u201C\u201D\u201E\u201F\u2033\u2010-\u2015\u2212]/;
function cleanPass(v) {
  return String(v || "").normalize("NFKC").replace(PASS_INVISIBLE, "")
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'").replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"').replace(/[\u2010-\u2015\u2212]/g, "-").trim();
}
const PASS_QUOTED = /^(["'`])([\s\S]*)\1$/;
function normPass(v) { const t = cleanPass(v), q = t.match(PASS_QUOTED); return q ? q[2].trim() : t; }
// What /version says about the stored password (never the password itself).
function adminPassStatus(env) {
  const raw = String(env.MASTER_ADMIN_PASSWORD || "");
  if (!raw) return "not set (open mode)";
  if (!normPass(raw)) return "MASTER_ADMIN_PASSWORD is set but holds no password, only quotes, spaces or invisible characters: not accepted";
  const ignored = [];
  if (raw !== raw.trim()) ignored.push("spaces or a line break around it");
  if (new RegExp(PASS_INVISIBLE.source).test(raw)) ignored.push("invisible characters");
  if (PASS_CURLY.test(raw)) ignored.push("curly quotes or long dashes");
  if (PASS_QUOTED.test(cleanPass(raw))) ignored.push("quotes around it");
  const odd = /[^\x20-\x7E]/.test(normPass(raw)) ? "; it has a character that isn't on a standard keyboard (an accented or look-alike letter): it must be typed exactly" : "";
  return "MASTER_ADMIN_PASSWORD" + (ignored.length ? ` (had ${ignored.join(", ")}: ignored)` : "") + odd;
}
function secretOf(env) { return env.SESSION_SECRET || adminPass(env); }
// 🔓 A trainee is never signed out for being idle (the LSH Training Portal's rule): their session token runs 30 days
// (TRAINEE_SESSION_HOURS) and a page of the course that is open and in view renews it every 10 minutes (/api/auth/refresh,
// js/lsh-session.js), so a trainee who uses the course stays signed in. A trainer's sign-in lasts until 8 hours with no
// activity (SESSION_IDLE_HOURS, renewed the same way): it opens every trainee's record. Closing the tab or the browser signs
// no one out; Log out and a revoked trainee end the session at once.
const SESSION_IDLE_HOURS = 8;
const TRAINEE_SESSION_HOURS = 30 * 24;
const sessionHours = (role) => (role === "t" ? TRAINEE_SESSION_HOURS : SESSION_IDLE_HOURS);
/* ---------- 🧑‍💼 the staff edition: the same course, self-paced, for LSH staff ----------
   Staff open it from the course's Staff card on the LSH Training Portal, whose ticket names STAFF_TOPIC. Their records are kept
   apart from the trainees' under STAFF_PREFIX, and so are the admin's lists when an admin opens that card: the whole request runs
   on a storage that reads and writes there. A staff session's token is signed with its own key and its signature starts "staff-",
   so a trainee's token never opens a staff record nor the other way round. The page takes out what a trainer runs
   (js/lsh-staff.js). A request that is neither goes through exactly as before. */
const STAFF_PREFIX = "pdstaff:", STAFF_TOPIC = "STAFF PROPERTY DAMAGE", STAFF_SIG = "staff-";
const SHARED_KEYS = ["settings:tools", "settings:cms", "settings:certificate", "settings:feedback-style"];   // the course's own links and certificate: one set for both
function staffStore(kv) {
  if (!kv) return kv;
  const own = KV_PREFIX, at = (k) => (SHARED_KEYS.includes(String(k).slice(own.length)) ? String(k) : String(k).startsWith(own) ? STAFF_PREFIX + String(k).slice(own.length) : STAFF_PREFIX + "other:" + k);
  // no trainer opens days or videos here: they read as open
  const OPEN = JSON.stringify({ all: Array.from({ length: 31 }, (_, i) => i), batches: {} }), open = [own + "settings:openvideos", own + "settings:opendays"];
  return { get: async (k, o) => (open.includes(k) ? OPEN : kv.get(at(k), o)), put: (k, v, o) => kv.put(at(k), v, o), delete: (k) => kv.delete(at(k)),
    list: async (o = {}) => { const l = await kv.list(Object.assign({}, o, { prefix: at(o.prefix || own) }));
      return Object.assign({}, l, { keys: l.keys.map((x) => Object.assign({}, x, { name: own + x.name.slice(STAFF_PREFIX.length) })) }); } };
}
async function editionEnv(request, env) {
  const asStaff = () => Object.assign({}, env, { LSH_STAFF: true, LSH_KV: staffStore(env.LSH_KV) });
  const parts = (request.headers.get("Authorization") || "").replace(/^Bearer /, "").split(".");
  if (parts.length === 4) return parts[3].startsWith(STAFF_SIG) ? asStaff() : env;
  if (request.method === "POST" && new URL(request.url).pathname === "/api/auth/portal") {
    // only which edition the ticket asks for: readPortalTicket checks its signature
    try { const { ticket } = await request.clone().json();
      const t = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(ticket).split(".")[0].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
      if (t && t.p === STAFF_TOPIC) return asStaff(); } catch (e) {}
  }
  return env;
}
async function signToken(env, body) { return env.LSH_STAFF ? STAFF_SIG + await hmac("staff:" + secretOf(env), body) : hmac(secretOf(env), body); }
async function makeToken(env, role, subject, hours = sessionHours(role)) {
  const exp = Date.now() + hours * 3600 * 1000;
  const body = `${role}.${encodeURIComponent(subject)}.${exp}`;
  return `${body}.${await signToken(env, body)}`;
}
async function readToken(env, request) {
  const h = request.headers.get("Authorization") || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const parts = t.split(".");
  if (parts.length !== 4) return null;
  const [role, subj, exp, sig] = parts;
  if (Date.now() > Number(exp)) return null;
  const good = await signToken(env, `${role}.${subj}.${exp}`);
  if (!safeEqual(good, sig)) return null;
  return { role, id: decodeURIComponent(subj) };
}
function safeEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ---------- Main Portal sign-in: the LSH Training Portal signs a trainee in, this site trusts its ticket ----------
   ticket = "<base64url JSON {first, last, b, exp}>.<HMAC-SHA256 of that text, keyed with PORTAL_SSO_SECRET>"
   (an administrator's ticket is {r: "a", exp}: they were signed in on the Portal with the master admin password).
   exp is epoch milliseconds; a ticket is good for a few minutes, so a copied link is no use later. */
const PORTAL_TICKET_MAX_MS = 10 * 60 * 1000;
// The Portal secret, without any space or line break pasted around it (the Portal does the same).
function portalSecret(env) { return String(env.PORTAL_SSO_SECRET || "").trim(); }
/* Single sign-on: the LSH Training Portal is the only way a trainee gets in, on every LSH platform. The same
   rule as the CMS (portalOnly in its functions/_portal.js): on as soon as this program has an admin password,
   whether or not the Portal secret is set yet. A name + batch typed at /api/auth/trainee is refused — the
   sign-in screen hasn't offered that form since js/portal-gate.js took it over — and only a trainee already
   signed in on this device can renew their session that way.
   PORTAL_SSO_SECRET (the same value as the Portal's) is what lets a Portal ticket be checked, so until it is
   set here no trainee can be signed in at all: /api/auth/portal says so plainly (portal-secret-missing) and
   /api/auth/status reports portalSecret false, which the sign-in screen shows an administrator.
   PORTAL_ONLY=off is the way back to the old name + batch sign-in; leave it unset in production. */
function portalOnly(env) { return !!(adminPass(env) && String(env.PORTAL_ONLY || "").trim().toLowerCase() !== "off"); }
// why (optional) gets why a ticket was refused: "format", "signature" (the Portal and this program don't share the same secret) or "expired".
// An administrator's Portal ticket signs in once: its signature is remembered for 10 minutes (longer than the ticket
// lives), and a second use is refused.
async function useTicketOnce(kv, ticket) {
  if (!kv) return true;
  const key = "sso-used:" + String(ticket || "").split(".").pop().slice(0, 43);
  if (await kv.get(key)) return false;
  await kv.put(key, "1", { expirationTtl: 600 });
  return true;
}
/* 🎯 A Portal ticket names the program it was made for (p: the topic key, functions/api/launch.js makeTicket). This
   program refuses a ticket whose p is another program, a tool, or a course's tool link (p "tool"): why.r "audience", so
   Program Access on the Portal stays the one gate. A ticket with no p is still taken, so nobody is locked out whichever
   side deploys first: tickets are signed by the Portal and the courses only and live 5 minutes, and once the Portal and
   the courses' tool tickets carry p, no ticket without one is made any more. */
const PORTAL_TOPIC = "PROPERTY DAMAGE";
// SSO_REQUIRE_AUDIENCE=1 refuses a ticket with no p too: set it on every program once the Portal and every program (whose
// tool tickets now carry p) are deployed, so no ticket without an audience is taken any more.
function ticketAudienceOk(env, t) {
  if (t && t.p != null) return String(t.p) === (env && env.LSH_STAFF ? STAFF_TOPIC : PORTAL_TOPIC);
  return String((env && env.SSO_REQUIRE_AUDIENCE) || "").trim() !== "1";
}
async function readPortalTicket(env, ticket, why = {}) {
  if (!portalSecret(env)) { why.r = "format"; return null; }
  const parts = String(ticket || "").split(".");
  if (parts.length !== 2) { why.r = "format"; return null; }
  const good = await hmac("portal-sso:" + portalSecret(env), parts[0]);
  if (!safeEqual(good, parts[1])) { why.r = "signature"; return null; }
  let t; try { t = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parts[0].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))); } catch (e) { why.r = "format"; return null; }
  const exp = Number(t && t.exp);
  if (!exp || Date.now() > exp || exp - Date.now() > PORTAL_TICKET_MAX_MS) { why.r = "expired"; return null; }
  if (!ticketAudienceOk(env, t)) { why.r = "audience"; return null; }
  if (t.r === "s") return { system: true };   // the Portal's own server-side tools (sign-in check, registration import): never given to a person
  if (t.r === "a") return { admin: true, name: String(t.n || "").trim().slice(0, 60) };   // an administrator signed in on the Portal (their own admin account)
  const first = String(t.first || "").trim(), last = String(t.last || "").trim(), batch = String(t.b || "").trim();
  if (!first || !last || !batch) return null;
  // full: the whole name as registered on the Portal (a middle initial, a suffix), shown as the trainee's fullName; the
  // ID stays first + last name + batch, so a trainee never gets a second account from it
  const full = String(t.full || "").replace(/\s+/g, " ").trim().slice(0, 120);
  // u: the trainee's Portal account id, kept on the record (portalUid): a Batch ID move follows it, never a name alone
  const u = String(t.u == null ? "" : t.u).trim().slice(0, 80);
  return { name: `${first} ${last}`, first, last, batch, full, u };
}
// Like readToken, for a trainee's renewal by name + batch (and with PREVIOUS_SESSION_SECRET, below). A token that has
// run out isn't renewed: that is 30 days without opening the course (TRAINEE_SESSION_HOURS), and the trainee comes back in from the
// Portal. (It was kept 60 days after it ran out, so a trainee was never signed out.)
const TOKEN_GRACE_MS = 0;
async function readTraineeTokenGrace(env, request) {
  const h = request.headers.get("Authorization") || "";
  const parts = (h.startsWith("Bearer ") ? h.slice(7) : "").split(".");
  if (parts.length !== 4 || parts[0] !== "t") return null;
  const [role, subj, exp, sig] = parts;
  if (Date.now() > Number(exp) + TOKEN_GRACE_MS) return null;
  if (!safeEqual(await signToken(env, `${role}.${subj}.${exp}`), sig)) return null;
  return { role, id: decodeURIComponent(subj) };
}

/* ---------- trainee IDs (must match the portal's generateTraineeId) ---------- */
function slugPart(t) {
  return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
/* A Batch ID is B + the date the batch started, as MMDDYY: B100926 for 9 October 2026. The same rule on every
   LSH platform (canonicalBatch in the CMS's functions/_utils.js). Whatever is typed — any capitals, spaces or
   dashes, the B left off, a four-digit year, or the older long forms B09102026 and B09102026-LSHTRAINEE-001 —
   reads as that one form, so B100926, "b 10-09-26" and B10092026 are the same batch. A Batch ID given out
   before as B + DDMMYY reads the same as before. "" when it isn't a real date. */
const batchRealDay = (mm, dd, yy) => { const d = new Date(Date.UTC(2000 + yy, mm - 1, dd)); return mm >= 1 && mm <= 12 && dd >= 1 && d.getUTCMonth() === mm - 1; };
function canonicalBatch(raw) {
  const v = String(raw || "").toUpperCase().replace(/[\s\-]/g, "");
  const m = /^B?(\d{2})(\d{2})(\d{4}|\d{2})(?:LSH[A-Z]*\d+)?$/.exec(v);
  if (!m) return "";
  const yy = m[3].slice(-2);
  if (!batchRealDay(+m[1], +m[2], +yy) && !batchRealDay(+m[2], +m[1], +yy)) return "";
  return `B${m[1]}${m[2]}${yy}`;
}
// The same Batch ID whatever its form. An older code that isn't a date (B1, a guest account's) compares as
// typed, so a trainee registered under one still matches their own records.
const batchKey = (s) => slugPart(canonicalBatch(s) || s);
// A trainee's record id. newId uses the Batch ID in its one form, so the same batch typed differently is the
// same record; rawId is the id a record made before this rule got from the batch exactly as it was typed, and
// legacyId the older name-only id. traineeSession tries all three, so nobody's records are left behind.
function candidateIds(name, batch) {
  let slug = slugPart(name).slice(0, 40);
  if (!slug) { let h = 0; for (const c of String(name || "")) h = (h * 31 + c.codePointAt(0)) >>> 0; slug = "trainee-" + h.toString(36); }
  const b = slugPart(canonicalBatch(batch) || batch).slice(0, 20), raw = slugPart(batch).slice(0, 20);
  return { newId: b ? `${slug}--${b}` : slug, rawId: raw ? `${slug}--${raw}` : slug, legacyId: slugPart(name).slice(0, 40) || "trainee" };
}

/* 🔁 A trainee whose Batch ID the Portal changed (platform QA 2026-11-19, PD finding 3 / LN finding 5): their ID is name + batch,
   so the new batch would find no record and start an empty one beside their real one. movedRecord finds the trainee's one other
   active record by the same name under another batch and keeps using it: its batch becomes the new one (batchFrom keeps the old,
   which the Portal's block list also matches), and trainee-alias:<new id> = <kept id> lets the session renewal here and the
   Portal's graded results (call-results / sim-results) find it. Two such records (two people, or a duplicate), a blocked one, or
   none: nothing moves. The same idea as Standard Training's movedBatch. */
async function movedRecord(env, kv, who) {
  const ids = candidateIds(who.name, who.batch);
  for (const c of new Set([ids.newId, ids.rawId])) if (await kv.get(`trainee:${c}`)) return null;   // a record under this batch: nothing moved
  const alias = await kv.get(`trainee-alias:${ids.newId}`);
  if (alias && /^[a-z0-9-]{1,100}$/.test(alias)) {
    let ar = null; try { ar = JSON.parse((await kv.get(`trainee:${alias}`)) || "null"); } catch (e) { ar = null; }
    if (ar && who.u && String(ar.portalUid || "") === String(who.u)) return (await blockedIds(env, true))[alias] ? null : alias;
    return null;
  }
  const slug = ids.newId.split("--")[0];
  if (!slug || !ids.newId.includes("--")) return null;
  const list = await kv.list({ prefix: `trainee:${slug}--` }).catch(() => null);
  const keys = ((list && list.keys) || []).map((k) => k.name);
  if (!keys.length || keys.length > 20) return null;
  const hits = [];
  for (const k of keys) {
    let r = null; try { r = JSON.parse((await kv.get(k)) || "null"); } catch (e) { r = null; }
    // (the same Portal account only: two trainees with one name in two batches are two people, and a record from before portalUid
    // was kept is never moved on a name alone; a trainer merges it. Data-safety review 2026-11-19)
    if (r && r.approved === true && !r.archived && !r.rejected && slugPart(r.name || "") === slugPart(who.name) && batchKey(r.batch || "") !== batchKey(who.batch)
      && !!who.u && String(r.portalUid || "") === String(who.u)) hits.push([k.slice("trainee:".length), r]);
  }
  if (hits.length !== 1) return null;
  const [id, rec] = hits[0];
  if ((await blockedIds(env, true))[id]) return null;
  await kv.put(`trainee:${id}`, JSON.stringify(Object.assign({}, rec, { batchFrom: rec.batch || "", batch: canonicalBatch(who.batch) || String(who.batch).trim(), batchMovedAt: new Date().toISOString() })));
  await kv.put(`trainee-alias:${ids.newId}`, id);
  return id;
}


/* ---------- what a trainee may touch ---------- */
// Daily Activities: activities:dayN and their attachments (actfile:*) are published by admins for everyone;
// settings:feedback-style is the facilitator voice the portal's AI feedback is written in.
const PUBLIC_READ = [/^blueprint:meta$/, /^settings:(feedback|certificate|cms|tools|feedback-style)$/, /^activities:day\d+$/, /^actfile:[a-z0-9]{1,40}$/, /^surprise-task-day\d+$/, /^extralessons:day\d+$/, /^lessonx:day\d+$/, /^extraquiz:day\d+$/, /^handouts:links$/];
const OWN = (id) => [`trainee:${id}`, `progress:${id}`, `feedback:${id}`, `focus:${id}`, `actsub:${id}`];
// (name, firstName, lastName, batch, fullName, portalUid, batchFrom: who the record is, set from the Portal's ticket and by a trainer:
// a trainee who could change them could pass for someone else. Security review 2026-11-19.)
const FIRST_WRITE_FIELDS = ["name", "firstName", "lastName", "batch"];
const PROTECTED_TRAINEE_FIELDS = ["name", "firstName", "lastName", "batch", "fullName", "portalUid", "batchFrom", "batchMovedAt", "approved", "rejected", "archived", "labAttemptsResetAt", "certTrainer", "aiReview", "flaggedInvalidInput", "assignedRoleplay", "registeredAt"];

// callsim:<id>: the trainee's graded calls from the Call Sim (☎ LSH CommX), kept by the Training Portal (its /api/call-results).
// The trainee reads it (js/graded-calls.js), but never writes it (traineeWrite refuses keys it doesn't know).
function canRead(tok, key) {
  if (tok.role === "a") return true;
  // simresults:<id>: their Portal simulator grades (Day 4's Email Workspace), kept by the Portal (read only: traineeWrite refuses it)
  // (scfb:<id>: a trainer's 💬 feedback on each graded piece of their Scorecard, js/lsh-scorecard.js: theirs to read, a trainer's to write)
  return OWN(tok.id).includes(key) || key === `scfb:${tok.id}` || key === `callsim:${tok.id}` || key === `simresults:${tok.id}` || key.startsWith(`actup:${tok.id}:`) || PUBLIC_READ.some((re) => re.test(key));
}
async function traineeWrite(env, tok, key, value) {
  const kv = kvOf(env);
  const id = tok.id;
  let incoming; try { incoming = JSON.parse(value); } catch (e) { return "Invalid JSON"; }
  const existingRaw = await kv.get(key);
  const existing = existingRaw ? JSON.parse(existingRaw) : null;
  if (key === `trainee:${id}`) {
    // Trainees keep their own record current, but can never change approval, attempts resets, etc.
    const merged = Object.assign({}, incoming);
    // (a brand-new record's own name and batch are taken from its first write; after that they are the Worker's)
    PROTECTED_TRAINEE_FIELDS.forEach((f) => { if (existing && f in existing) merged[f] = existing[f]; else if (existing || !FIRST_WRITE_FIELDS.includes(f)) delete merged[f]; });
    if (!existing) { merged.approved = false; merged.registeredAt = new Date().toISOString(); }
    merged.id = id;
    await kv.put(key, JSON.stringify(merged)); return null;
  }
  if (key === `progress:${id}`) { await kv.put(key, value); return null; }
  if (key === `feedback:${id}`) {
    // Trainees (auto-review) may add days and mark reviews read — never rewrite a trainer's review.
    const out = existing && existing.days ? JSON.parse(JSON.stringify(existing)) : { days: {} };
    const inDays = (incoming && incoming.days) || {};
    for (const [d, v] of Object.entries(inDays)) {
      const cur = out.days[d];
      const trainerOwned = cur && (cur.editedByTrainer || (cur.status === "sent" && !cur.auto));
      if (trainerOwned) { if (v && v.readAt && !cur.readAt) cur.readAt = v.readAt; continue; }
      if (v && typeof v === "object") { delete v.editedByTrainer; out.days[d] = v; }
    }
    await kv.put(key, JSON.stringify(out)); return null;
  }
  if (key === `focus:${id}`) {
    // Trainees may only mark trainer focus items as seen/done.
    const out = existing && Array.isArray(existing.items) ? existing : { items: [] };
    const byId = Object.fromEntries(((incoming && incoming.items) || []).map((x) => [x.id, x]));
    out.items.forEach((x) => { const u = byId[x.id]; if (u) { x.seenAt = u.seenAt || x.seenAt || null; x.doneAt = u.doneAt || null; } });
    await kv.put(key, JSON.stringify(out)); return null;
  }
  if (key === `actsub:${id}`) {
    // Daily Activities submissions: a trainee writes their own answers and marks feedback read;
    // the trainer's feedback is never theirs to change. A new submission retires the old feedback.
    const out = existing && existing.items ? existing : { items: {} };
    for (const [aid, v] of Object.entries((incoming && incoming.items) || {})) {
      if (!/^[a-z0-9]{1,40}$/.test(aid) || !v || typeof v !== "object") continue;
      const cur = out.items[aid] || {};
      const next = Object.assign({}, cur);
      if (typeof v.answer === "string") next.answer = v.answer.slice(0, 20000);
      if ("file" in v) next.file = v.file && typeof v.file === "object" ? { name: String(v.file.name || "").slice(0, 200), type: String(v.file.type || "").slice(0, 100), size: Number(v.file.size) || 0 } : null;
      if (v.submittedAt && v.submittedAt !== cur.submittedAt) {
        next.submittedAt = String(v.submittedAt).slice(0, 40);
        next.attempts = (cur.attempts || 0) + 1;
        if (cur.feedback && cur.feedback.status === "sent") next.prevFeedback = cur.feedback;
        delete next.feedback; delete next.readAt;
      }
      if (v.readAt && cur.feedback && cur.feedback.status === "sent" && !cur.readAt) next.readAt = String(v.readAt).slice(0, 40);
      out.items[aid] = next;
    }
    const outStr = JSON.stringify(out);
    if (outStr.length > 1000000) return "Too large";
    await kv.put(key, outStr); return null;
  }
  if (key.startsWith(`actup:${id}:`) && /^actup:.+:[a-z0-9]{1,40}$/.test(key)) {
    // A file a trainee attached to an activity answer (a data URL, about 4 MB at most).
    if (String(value).length > 6000000) return "File too large";
    await kv.put(key, value); return null;
  }
  if (/^tfeedback:[a-z0-9]+$/.test(key) || /^cert:LSH-PD-\d{4}-[A-Z0-9]{6}$/.test(key)) {
    // Both are written once by a trainee: their course feedback as submitted, and the certificate record as it was issued
    // (its score, name and batch). A second write is refused; a trainer (role "a", above) can still change either.
    if (existing) return "Already submitted";
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return "Invalid record";
    if (key.startsWith("cert:")) {
      // a trainee issues only their own certificate
      if (incoming.traineeId !== id) return "Not allowed";
    } else {
      // feedback goes under the trainee's own id (or no one's, sent anonymously): never another trainee's name on it
      if (incoming.anonymous) { incoming.traineeId = null; incoming.name = "Anonymous"; incoming.batch = ""; }
      else incoming.traineeId = id;
      await kv.put(key, JSON.stringify(incoming)); return null;
    }
    await kv.put(key, value); return null;
  }
  return "Not allowed";
}

/* ---------- Google Gemini (free tier) ----------
   Gemini is the only reviewer. The portal sends a simple
   {messages, system, max_tokens} request; this translates it to Gemini's
   generateContent and the reply back. Model: GEMINI_MODEL (default gemini-3.8-flash),
   falling back to gemini-3.5-flash-lite / gemini-3.5-flash if busy or unavailable. */
// The PD course has its own Gemini key (GEMINI_API_KEY10); GEMINI_API_KEY is only a fallback.
// (Cloudflare secret names are case-sensitive: the key saved as "Gemini_API_Key10" is read too)
const geminiKey = (env) => env.GEMINI_API_KEY10 || env.Gemini_API_Key10 || env.GEMINI_API_KEY || "";

// Claude (Anthropic): when ANTHROPIC_API_KEY is set on this Worker it answers every AI feature (the call and email
// simulators, roleplays, graders), with the Gemini key or the shared gateway as the backup if Claude is unavailable.
// ANTHROPIC_MODEL picks another model; the default favours quick replies (low effort).
const claudeKey = (env) => String((env && env.ANTHROPIC_API_KEY) || "").trim();
const claudeModel = (env) => String((env && env.ANTHROPIC_MODEL) || "claude-opus-5-6").trim();
async function callClaude(env, req) {
  const toText = (c) => typeof c === "string" ? c : (Array.isArray(c) ? c.map((p) => p && p.text ? p.text : "").join("\n") : "");
  const messages = [];
  for (const m of (req.messages || [])) {
    const role = m.role === "assistant" ? "assistant" : "user", text = toText(m.content);
    if (!text) continue;
    if (messages.length && messages[messages.length - 1].role === role) messages[messages.length - 1].content += "\n\n" + text;
    else messages.push({ role, content: text });
  }
  if (!messages.length || messages[0].role !== "user") messages.unshift({ role: "user", content: "(start)" });
  const body = {
    model: claudeModel(env),
    // room for the model's brief thinking as well as the answer the page asked for
    max_tokens: Math.min(Math.max((Number(req.max_tokens) || 1024) * 2, 2048), 16000),
    output_config: { effort: String(env.ANTHROPIC_EFFORT || "low") },
    fallbacks: "default",
    messages
  };
  const sys = toText(req.system);
  if (sys) body.system = sys;
  let r, data = null;
  try {
    r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": claudeKey(env), "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01" },
      body: JSON.stringify(body)
    });
    data = await r.json().catch(() => null);
  } catch (e) { return { ok: false, status: 502, msg: "Claude is unreachable: " + (e && e.message || e) }; }
  if (!r.ok || !data) return { ok: false, status: r.status || 502, msg: (data && data.error && data.error.message) || "Claude error " + r.status };
  if (data.stop_reason === "refusal") return { ok: false, status: 502, msg: "Claude declined this request." };
  const text = (data.content || []).filter((b) => b && b.type === "text").map((b) => b.text || "").join("");
  if (!text) return { ok: false, status: 502, msg: "Claude returned no text (" + (data.stop_reason || "empty") + ")" };
  return { ok: true, res: json({ content: [{ type: "text", text }], model: data.model, stop_reason: data.stop_reason === "max_tokens" ? "max_tokens" : "end_turn", provider: "anthropic" }) };
}
/* Gemini refuses some regions ("User location is not supported for the API use"). The Worker is placed in
   the US (wrangler.json), but placement is best-effort: a request can still run near the trainee. A refused
   call is sent again from GeminiRelay, a Durable Object pinned to western North America, and that Worker
   instance keeps using the relay from then on. */
let geminiViaRelay = false;
async function geminiFetch(env, url, init) {
  const viaRelay = () => {
    const ns = env.GEMINI_RELAY, id = ns.idFromName("gemini-relay-" + Math.floor(Math.random() * 4));
    return ns.get(id, { locationHint: "wnam" }).fetch("https://relay/", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, headers: init.headers, body: init.body })
    });
  };
  if (geminiViaRelay && env.GEMINI_RELAY) return viaRelay();
  const r = await fetch(url, init);
  if (r.status !== 400 || !env.GEMINI_RELAY) return r;
  const text = await r.text();
  if (!/location is not supported/i.test(text)) return new Response(text, { status: r.status, headers: { "Content-Type": "application/json" } });
  geminiViaRelay = true;
  return viaRelay();
}
export class GeminiRelay {
  constructor(state, env) {}
  async fetch(request) {
    const { url, headers, body } = await request.json();
    if (!/^https:\/\/generativelanguage\.googleapis\.com\//.test(String(url))) return new Response("Not allowed", { status: 403 });
    const r = await fetch(url, { method: "POST", headers, body });
    return new Response(await r.text(), { status: r.status, headers: { "Content-Type": "application/json" } });
  }
}

// The shared AI gateway (the Main Portal's /api/ai-gateway): when AI_GATEWAY_SECRET is set on this Worker, every AI call goes there
// and draws from the Portal's one master key pool and one shared budget (module "pd") with the other programs, the CMS and the
// Portal's simulators. Without the secret this Worker still uses its own GEMINI_API_KEY pool, as before.
const gatewayOn = (env) => !!String((env && env.AI_GATEWAY_SECRET) || "").trim();
async function viaGateway(env, req, user) {
  const toText = (c) => typeof c === "string" ? c : (Array.isArray(c) ? c.map((p) => p && p.text ? p.text : "").join("\n") : "");
  const messages = (req.messages || []).map((m) => ({ role: m.role === "assistant" ? "model" : "user", text: toText(m.content) }));
  let r, data = null;
  try {
    r = await fetch(String(env.PORTAL_URL || "https://cm-training-activity.pages.dev").replace(/\/+$/, "") + "/api/ai-gateway", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Gateway-Key": String(env.AI_GATEWAY_SECRET).trim() },
      body: JSON.stringify({ module: "pd", user: String(user || "worker").slice(0, 80), system: toText(req.system), messages, maxTokens: Math.min(Math.max(Number(req.max_tokens) || 1024, 128), 4096) })
    });
    data = await r.json().catch(() => null);
  } catch (e) { return json({ error: { message: "The shared AI gateway is unreachable: " + (e && e.message || e) } }, 502); }
  if (data && data.success) return json({ content: [{ type: "text", text: data.text }], model: data.model, stop_reason: "end_turn", provider: "gemini-gateway" });
  const status = r.status === 429 ? 429 : (r.status === 401 || r.status === 501) ? 502 : (r.status || 502);
  return json({ error: { message: (status === 429 ? "rate limit (shared AI budget): " : "") + ((data && data.error) || "AI gateway error " + r.status) } }, status);
}

async function callGemini(env, rawBody, user) {
  let req; try { req = JSON.parse(rawBody); } catch (e) { return json({ error: "Invalid request" }, 400); }
  if (claudeKey(env)) {
    const c = await callClaude(env, req);
    if (c.ok) return c.res;
    if (!gatewayOn(env) && !geminiKey(env)) return json({ error: { message: (c.status === 429 ? "rate limit: " : "") + c.msg } }, c.status === 429 ? 429 : 502);
  }
  if (gatewayOn(env)) return await viaGateway(env, req, user);
  const toText = (c) => typeof c === "string" ? c : (Array.isArray(c) ? c.map((p) => p && p.text ? p.text : "").join("\n") : "");
  const contents = (req.messages || []).map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: toText(m.content) }] }));
  const payload = {
    contents,
    // extra headroom: newer Gemini models may spend part of the budget "thinking" before answering
    generationConfig: { maxOutputTokens: Math.min(Math.max((Number(req.max_tokens) || 1024) * 2, 2048), 16384), temperature: 0.7 }
  };
  if (req.system) payload.systemInstruction = { parts: [{ text: toText(req.system) }] };
  // Google limits the 2.5 models to accounts that already used them; new projects use 3.8 Flash / 3.5 Flash-Lite.
  const models = [env.GEMINI_MODEL || "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.5-flash"].filter((v, i, a) => a.indexOf(v) === i);
  let last = null;
  for (const model of models) {
    const p = JSON.parse(JSON.stringify(payload));
    if (/2\.5-flash/.test(model)) p.generationConfig.thinkingConfig = { thinkingBudget: 0 };   // 2.5: thinking off
    else p.generationConfig.thinkingConfig = { thinkingLevel: "low" };                         // 3.x: think briefly → much faster replies
    const send = (body) => geminiFetch(env, `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey(env) },
      body: JSON.stringify(body)
    });
    let r = await send(p);
    let data = await r.json().catch(() => ({}));
    if (r.status === 400 && /thinking/i.test((data.error && data.error.message) || "")) {   // model doesn't accept that setting → send without it
      delete p.generationConfig.thinkingConfig; r = await send(p); data = await r.json().catch(() => ({}));
    }
    if (r.ok) {
      const cand = (data.candidates || [])[0] || {};
      const text = ((cand.content && cand.content.parts) || []).filter((x) => !x.thought).map((x) => x.text || "").join("");
      if (!text) { last = { status: 502, msg: `Gemini returned no text (${cand.finishReason || "blocked"})` }; continue; }
      return json({ content: [{ type: "text", text }], model, stop_reason: cand.finishReason === "MAX_TOKENS" ? "max_tokens" : "end_turn", provider: "gemini" });
    }
    const msg = (data.error && data.error.message) || `Gemini error ${r.status}`;
    last = { status: r.status, msg };
    if (r.status === 400 && /API key/i.test(msg)) break;            // bad key: no point trying another model
    if (![404, 429, 500, 503].includes(r.status)) break;
  }
  const status = last.status === 400 && /API key/i.test(last.msg) ? 502 : last.status;   // 502, not 401: a bad AI key is not a portal sign-in problem
  return json({ error: { message: (status === 502 && /API key/i.test(last.msg) ? "invalid x-api-key (Gemini): " : status === 429 ? "rate limit (Gemini free tier): " : "") + last.msg } }, status);
}

async function listAll(env, prefix) {
  const kv = kvOf(env);
  const keys = []; let cursor;
  do { const r = await kv.list({ prefix, cursor }); r.keys.forEach((k) => keys.push(k.name)); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  return withoutBlocked(env, keys);
}

/* ---------- 🚫 trainees whose access the LSH Training Portal closed ----------
   access:blocked = {ids: {"<trainee id>": {why: "offboarded", name, batch, at, by: "portal", reason, portalUser}}}, written by the
   Portal (its functions/_ft-block.js programBlock / programUnblock): a trainer revokes or suspends this program for a trainee on the
   Portal's Program Access, and it is taken off again when the access is granted or restored. The same list Standard Foundational
   Training keeps. A trainee on it leaves every list here: listAll drops every key of theirs, so every roster, Batch Sheet, ranking,
   Trainee Audit and scorecard leaves them out; a Portal ticket doesn't sign them in; and a session they already hold reads only their
   own record, shown not approved (rejected), so the page closes. The list is read at most once a minute per Worker instance.
   The same code is in every LSH course, and every new course keeps it: the contract is COURSE-PROGRAMS.md in the Training-Portal repo. */
const BLOCK_KEY = "access:blocked";
const BLOCK_MSG = "Your access to this program has been revoked. Contact your trainer if you believe this is a mistake.";
const BLOCKED_IN = { course: { at: 0, ids: {} }, staff: { at: 0, ids: {} } };
async function blockedIds(env, fresh) {
  const kv = kvOf(env), of = env.LSH_STAFF ? "staff" : "course";
  if (!kv) return {};
  if (fresh || Date.now() - BLOCKED_IN[of].at > 60000) {
    let v = null; try { v = JSON.parse((await kv.get(BLOCK_KEY)) || "null"); } catch (e) { v = null; }
    BLOCKED_IN[of] = { at: Date.now(), ids: (v && v.ids && typeof v.ids === "object") ? v.ids : {} };
  }
  return BLOCKED_IN[of].ids;
}
// the trainee id a key belongs to (trainee:<id>, progress:<id>, checkin:<day>:<id>…): its last part
const keyTrainee = (k) => String(k).slice(String(k).lastIndexOf(":") + 1);
// (listAll's keys, without any of a blocked trainee's)
async function withoutBlocked(env, keys) {
  const b = await blockedIds(env);
  return Object.keys(b).length ? keys.filter((k) => k === BLOCK_KEY || !b[keyTrainee(k)]) : keys;
}

/* ---------- 🕘 automatic Time In (read by the Training Portal /attendance.html) ----------
   A trainee's course calls /api/checkin on their first visit each day (Eastern time). The first call records
   checkin:<YYYY-MM-DD>:<id> = {timeIn, at, name, batch, training}, with the same in its KV metadata
   ({t, at, n, b, tr}) so the LSH Training Portal reads a whole day from one key list; kept 40 days. Each
   trainee has their own key, so a room signing in at once never overwrites one another. The attendance
   tab shows it until a trainer sets a Time In, and the Google Sheet gets it through the portal. */
function etNow(d) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || {}).value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}
async function checkIn(kv, id, training) {
  const now = new Date(), et = etNow(now), key = `checkin:${et.date}:${id}`;
  const had = JSON.parse((await kv.get(key)) || "null");
  if (had) return { ok: true, date: et.date, timeIn: had.timeIn, already: true };
  const rec = JSON.parse((await kv.get(`trainee:${id}`)) || "null");
  if (!rec || rec.approved !== true || rec.archived) return { ok: false, error: "Not an approved trainee" };
  const v = { timeIn: et.time, at: now.toISOString(), name: String(rec.name || id).slice(0, 80), batch: String(rec.batch || "").slice(0, 24), training: String(training || "").slice(0, 160) };
  await kv.put(key, JSON.stringify(v), { expirationTtl: 40 * 86400, metadata: { t: v.timeIn, at: v.at, n: v.name, b: v.batch, tr: v.training } });
  return { ok: true, date: et.date, timeIn: v.timeIn };
}

/* ---------- documents in R2 ---------- */
// The document-heavy folders (slides/, documents/) are served from R2: the DOCUMENTS binding,
// bucket lshtraining, under courses/pd/ (uploaded by .github/workflows/r2-docs.yml on every push to main).
// wrangler.json's assets.run_worker_first sends these paths through the Worker. A file that isn't in R2
// (not uploaded yet, or no DOCUMENTS binding) still comes from the Worker's static assets, as before.
const R2_DOCS = "courses/pd";
const R2_DOC_DIRS = ["/slides/", "/documents/"];
async function docFromR2(env, request, path) {
  if (!env.DOCUMENTS || (request.method !== "GET" && request.method !== "HEAD") || !R2_DOC_DIRS.some((d) => path.startsWith(d))) return null;
  try {
    const obj = await env.DOCUMENTS.get(R2_DOCS + decodeURIComponent(path), { onlyIf: request.headers, range: request.headers });
    if (!obj) return null;
    const h = new Headers();
    obj.writeHttpMetadata(h);
    h.set("ETag", obj.httpEtag);
    h.set("Accept-Ranges", "bytes");
    // The browser may keep a copy but re-checks it (a cheap 304), so an updated document shows at once.
    h.set("Cache-Control", "no-cache");
    if (!("body" in obj)) return new Response(null, { status: 304, headers: h });
    let status = 200;
    if (obj.range && request.headers.has("Range")) {
      const r = obj.range;
      const start = r.suffix !== undefined ? Math.max(0, obj.size - r.suffix) : r.offset || 0;
      const len = r.suffix !== undefined ? obj.size - start : r.length !== undefined ? r.length : obj.size - start;
      h.set("Content-Range", `bytes ${start}-${start + len - 1}/${obj.size}`);
      h.set("Content-Length", String(len));
      status = 206;
    } else h.set("Content-Length", String(obj.size));
    return new Response(request.method === "HEAD" ? null : obj.body, { status, headers: h });
  } catch (e) {
    return null; // R2 unavailable or a bad path: fall back to the static assets
  }
}

export default {
  async fetch(request, env0) {
    const env = await editionEnv(request, env0);
    const kv = kvOf(env);
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const secure = !!adminPass(env);
      if (path === "/blueprint.pdf") {
        // The Platform Blueprint PDF, rebuilt automatically by the portal after each update (trainee-safe content).
        const raw = kv ? await kv.get("blueprint:pdf") : null;
        if (!raw) return new Response("The Platform Blueprint hasn't been generated yet — an admin opening the portal builds it automatically within a minute.", { status: 404, headers: { "Content-Type": "text/plain" } });
        const { b64, build } = JSON.parse(raw);
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        return new Response(bin, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="LSH_PD_Platform_Blueprint_${build}.pdf"`, "Cache-Control": "no-cache" } });
      }
      if (path === "/version" || path === "/api/version") {
        // Diagnostic: shows which portal build is actually deployed.
        const page = await env.ASSETS.fetch(new Request(new URL("/", request.url)));
        const html = await page.text();
        const m = html.match(/APP_BUILD = "([^"]+)"/);
        const deployment = (env.CF_VERSION_METADATA && env.CF_VERSION_METADATA.id) || "unknown";
        return new Response(`Portal build deployed: ${m ? m[1] : "unknown (old index.html — no build tag)"}\nDeployment: ${deployment}\nWorker: secure-mode worker.js\nSecure mode: ${adminPass(env) ? "ON" : "OFF"}\nAdmin password: ${adminPassStatus(env)}\nAI provider: ${claudeKey(env) ? "ANTHROPIC_API_KEY · Claude (" + claudeModel(env) + ")" + (gatewayOn(env) ? " · backup: the Main Portal's shared AI gateway" : geminiKey(env) ? " · backup: Google Gemini" : "") : gatewayOn(env) ? "the Main Portal's shared AI gateway (AI_GATEWAY_SECRET, module pd)" : geminiKey(env) ? (env.GEMINI_API_KEY10 ? "GEMINI_API_KEY10 · " : env.Gemini_API_Key10 ? "Gemini_API_Key10 · " : "GEMINI_API_KEY · ") + "Google Gemini (" + (env.GEMINI_MODEL || "gemini-3.8-flash") + ")" : "none — add ANTHROPIC_API_KEY"}\n`, { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
      }
      if (!path.startsWith("/api/")) {
        const res = (await docFromR2(env, request, path)) || (await env.ASSETS.fetch(request));
        const type = res.headers.get("Content-Type") || "";
        if (!type.includes("text/html")) return res;
        // Never let browsers or the edge keep an old copy of the portal page.
        const h = new Headers(res.headers);
        h.set("Cache-Control", "no-cache, no-store, must-revalidate");
        return new Response(res.body, { status: res.status, headers: h });
      }
      if (request.method !== "POST") return json({ error: "POST only" }, 405);
      if (!kv && path.startsWith("/api/storage")) return json({ error: "LSH_KV namespace is not bound on this Worker." }, 500);

      /* ---------- auth ---------- */
      if (path === "/api/auth/status") return json({ secure, portalOnly: portalOnly(env), portalSecret: !!portalSecret(env) });
      if (path === "/api/auth/admin") {
        if (!secure) return json({ error: "not-configured" }, 501);
        const { passphrase } = (await request.json().catch(() => null)) || {};
        await new Promise((r) => setTimeout(r, 400)); // slow down guessing
        const given = normPass(passphrase), want = normPass(adminPass(env));
        if (!given || !want || !safeEqual(given, want)) return json({ error: "Incorrect password" }, 401);
        return json({ token: await makeToken(env, "a", "admin", SESSION_IDLE_HOURS) });
      }
      // The trainee's session for a name + batch: their record id (new or legacy form) and token.
      // linked: the record movedRecord (or its alias) found for this trainee under an earlier Batch ID
      const traineeSession = async (name, batch, id, linked) => {
        const { newId, rawId, legacyId } = candidateIds(name, batch);
        let chosen = newId, existing = await kv.get(`trainee:${newId}`);
        if (linked) { const l = await kv.get(`trainee:${linked}`); if (l) { chosen = linked; existing = l; } }
        // a record made before Batch IDs were read in one form: keyed by the batch exactly as it was typed
        if (!existing && rawId !== newId) {
          const raw = await kv.get(`trainee:${rawId}`);
          if (raw) { chosen = rawId; existing = raw; }
        }
        if (!existing) {
          const legacy = await kv.get(`trainee:${legacyId}`);
          const lrec = legacy ? JSON.parse(legacy) : null;
          if (lrec && (!lrec.batch || batchKey(lrec.batch) === batchKey(batch))) { chosen = legacyId; existing = legacy; }
        }
        if (id && id !== chosen && id !== newId && id !== rawId && id !== legacyId) return json({ error: "Name/batch don't match this session" }, 403);
        if (id && (id === newId || id === rawId || id === legacyId)) chosen = id;
        if ((await blockedIds(env, true))[chosen]) return json({ error: BLOCK_MSG, code: "access-offboarded" }, 403);
        return json({ id: chosen, token: await makeToken(env, "t", chosen, sessionHours("t")), existing: existing ? JSON.parse(existing) : null, batch: canonicalBatch(batch) || String(batch || "").trim() });
      };
      if (path === "/api/auth/trainee") {
        if (!secure) return json({ error: "not-configured" }, 501);
        const { name, batch, id } = (await request.json().catch(() => null)) || {};
        if (!name || !batch) return json({ error: "Name and batch are required" }, 400);
        const { newId, rawId, legacyId } = candidateIds(name, batch);
        if (portalOnly(env)) {
          // Trainees come in through the LSH Training Portal (/api/auth/portal). A name + batch typed here is
          // accepted only to renew the session of a trainee who is already signed in on this device.
          const own = await readTraineeTokenGrace(env, request);
          // (or the record a Batch ID change kept: trainee-alias:<new id>, movedRecord)
          const movedTo = await kv.get(`trainee-alias:${newId}`);
          if (!own || (own.id !== newId && own.id !== rawId && own.id !== legacyId && own.id !== movedTo)) return json({ error: "portal-required" }, 403);
        }
        // A new registration has to give the Batch ID in its one form: B + the date the batch started (MMDDYY).
        // Someone whose records are already here keeps signing in with the Batch ID they registered under.
        if (!canonicalBatch(batch)) {
          const known = (await Promise.all([newId, rawId, legacyId].map(k => kv.get(`trainee:${k}`)))).some(Boolean);
          if (!known) return json({ error: "batch-format" }, 400);
        }
        const movedId = await kv.get(`trainee-alias:${newId}`);
        return traineeSession(name, batch, id, movedId && id === movedId ? movedId : undefined);
      }
      if (path === "/api/auth/portal") {
        // The Main Portal's sign-in: a signed ticket carries who the trainee is (their name and batch as registered there).
        if (!portalOnly(env)) return json({ error: "not-configured" }, 501);
        // Single sign-on is on, but this Worker has no PORTAL_SSO_SECRET, so no ticket can be checked and nobody
        // can be signed in. Say which setting is missing rather than letting it read as an expired link.
        if (!portalSecret(env)) return json({ error: "This program isn't connected to the LSH Training Portal yet. Please tell your administrator: PORTAL_SSO_SECRET needs to be set on this program's Worker, to the same value as the Portal's.", code: "portal-secret-missing" }, 503);
        const { ticket } = (await request.json().catch(() => null)) || {};
        const why = {};
        const who = await readPortalTicket(env, ticket, why);
        if (!who) return json({ error: why.r === "signature"
          ? "The LSH Training Portal couldn't be verified (code: bad-signature). Please tell your administrator: the Portal and this program need the same sign-in secret."
          : why.r === "audience" ? "This sign-in link was made for another program or tool. Open this program from the LSH Training Portal's Training Directory."
          : "This sign-in link has expired. Open the program again from the LSH Training Portal.", code: why.r || "format" }, 401);
        // Every Portal ticket works once (a trainee's, a trainer's and the Sign-in check's), so a copy of the link (browser
        // history, a forwarded URL) can't sign anyone in again inside its 5 minutes.
        if (!(await useTicketOnce(kv, ticket))) return json({ error: "This sign-in link was already used. Open the program again from the LSH Training Portal.", code: "used" }, 401);
        if (who.system) return json({ admin: true, token: await makeToken(env, "a", "admin", SESSION_IDLE_HOURS) });
        if (who.admin) {
          // Single sign-on for trainers too: an administrator signed in on the Main Portal opens every program as a
          // trainer, with no second password here (the ticket was taken once, above).
          return json({ admin: true, name: who.name, token: await makeToken(env, "a", "admin", SESSION_IDLE_HOURS) });
        }
        const res = await traineeSession(who.name, who.batch, "", (await movedRecord(env, kv, who)) || undefined);
        if (res.status !== 200) return res;   // 🚫 (blocked: access-offboarded)
        const out = await res.json();
        // The Portal's approval is the only trainee approval: a trainee it signs in is approved here too
        // (unless an admin here rejected them), so this program never shows "Registration Pending Approval".
        const cur = out.existing;
        if (!cur || (cur.approved !== true && !cur.rejected)) {
          const rec = Object.assign({}, cur || { id: out.id, name: who.name, firstName: who.first, lastName: who.last, batch: who.batch, registeredAt: new Date().toISOString() }, { approved: true });
          await kv.put(`trainee:${out.id}`, JSON.stringify(rec));
          out.existing = rec;
        }
        // the full name as registered on the Portal (with a middle name or initial), kept beside the record's name
        // ... and the Portal account id (portalUid, set once) and the first and last name: who the record is, which the trainee
        // can't change here (PROTECTED_TRAINEE_FIELDS). Security and data-safety reviews 2026-11-19.
        if (out.existing) {
          const add = {};
          if (who.full && who.full !== who.name && out.existing.fullName !== who.full) add.fullName = who.full;
          if (who.u && !out.existing.portalUid) add.portalUid = who.u;
          if (!out.existing.firstName && !out.existing.lastName) { add.firstName = who.first; add.lastName = who.last; }
          if (Object.keys(add).length) {
            out.existing = Object.assign({}, out.existing, add);
            await kv.put(`trainee:${out.id}`, JSON.stringify(out.existing));
          }
        }
        return json(Object.assign(out, { name: who.name, first: who.first, last: who.last, batch: who.batch }, who.full ? { fullName: who.full } : {}));
      }

      const tok = secure ? await readToken(env, request) : { role: "a", id: "open-mode" };
      if (!tok) return json({ error: "Sign-in required" }, 401);
      // 🚫 a trainee whose access the Portal closed: their own record only, shown not approved, so the page closes; nothing else
      if (tok.role === "t" && (await blockedIds(env))[tok.id]) {
        const b = (await request.clone().json().catch(() => null)) || {};
        if (path === "/api/storage/get" && b.key === `trainee:${tok.id}`) {
          const rec = JSON.parse((await kvOf(env).get(b.key)) || "null");
          return json({ value: rec ? JSON.stringify(Object.assign({}, rec, { approved: false, rejected: true })) : null });
        }
        return json({ error: BLOCK_MSG, code: "access-offboarded" }, 403);
      }

      /* ---------- 🔓 a session in use is renewed (js/lsh-session.js): 30 days from now for a trainee, 8 hours for a trainer (sessionHours) ----------
         Only a token that is still good: one that has run out is never renewed,
         and a revoked trainee was turned away just above. */
      if (path === "/api/auth/refresh") {
        if (!secure) return json({ token: "" });
        return json({ token: await makeToken(env, tok.role, tok.id, sessionHours(tok.role)) });
      }

      /* ---------- 🕘 automatic Time In: a trainee's first visit today (see checkIn) ---------- */
      if (path === "/api/checkin") {
        if (env.LSH_STAFF) return json({ ok: false, error: "No attendance on the staff edition" });
        const b = (await request.json().catch(() => null)) || {};
        const id = tok.role === "t" ? tok.id : (!secure && typeof b.id === "string" ? b.id.slice(0, 100) : "");
        if (!id) return json({ ok: false, error: "Trainees only" }, 403);
        return json(await checkIn(kvOf(env), id, b.training));
      }

      /* ---------- AI proxy (signed-in users only, so strangers can't spend your credits) ---------- */
      // (the path keeps its old name so pages already open in browsers keep working)
      if (path === "/api/claude" || path === "/api/ai") {
        if (!claudeKey(env) && !geminiKey(env) && !gatewayOn(env)) return json({ error: "No AI key is configured on this Worker. Add ANTHROPIC_API_KEY as a Secret in Cloudflare." }, 500);
        return await callGemini(env, await request.text(), tok && tok.id);
      }

      /* ---------- cohort ranking (first name + initial only) ---------- */
      if (path === "/api/ranking") {
        const me = tok.role === "t" ? JSON.parse((await kv.get(`trainee:${tok.id}`)) || "null") : null;
        // (a trainee with no record yet has no batch to rank in: never the whole program's list)
        if (tok.role === "t" && !me) return json({ batch: "", trainees: [] });
        // (one batch whatever form its Batch ID was saved in: B100926, b 10-09-26 and B10092026 are the same batch)
        const batch = me ? batchKey(me.batch) : "";
        const out = [];
        for (const k of await listAll(env, "trainee:")) {
          const r = JSON.parse((await kv.get(k)) || "null");
          if (!r || r.approved !== true || r.archived) continue;
          if (batch && batchKey(r.batch) !== batch) continue;
          const parts = String(r.name || "Trainee").trim().split(/\s+/);
          const short = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
          const dp = {}; Object.entries(r.dayProgress || {}).forEach(([d, v]) => { if (v) dp[d] = { done: !!v.done, score: v.score, surpriseTaskScore: v.surpriseTaskScore }; });
          const pp = {}; Object.entries(r.practiceProgress || {}).forEach(([t, v]) => { if (v) pp[t] = { runs: v.runs || 0, bestScore: v.bestScore }; });
          out.push({ me: r.id === tok.id, id: r.id === tok.id ? tok.id : "", name: short, batch: r.batch || "", approved: true, dayProgress: dp, practiceProgress: pp });
        }
        return json({ batch: me ? me.batch : "", trainees: out });
      }

      /* ---------- storage ---------- */
      const body = (await request.json().catch(() => null)) || {};
      const key = String(body.key || "");
      if (path === "/api/storage/get") {
        if (!key) return json({ error: "Missing key" }, 400);
        if (!canRead(tok, key)) return json({ error: "Not allowed" }, 403);
        return json({ value: await kv.get(key) });
      }
      if (path === "/api/storage/get-many") {
        // Several records in one request (the admin ledger, attendance, a trainee's tasks for every
        // day): every Worker request counts toward Cloudflare's Worker requests for the whole account
        // (shared with the other LSH sites), so lists aren't fetched one request per record. The same
        // rule as /get for each key (and the same "pd:" prefix); a key this user may not read is left out.
        const keys = Array.isArray(body.keys) ? body.keys.map((k) => String(k || "")) : [];
        if (!keys.length || keys.length > 100) return json({ error: "Send 1 to 100 keys" }, 400);
        const values = {};
        await Promise.all(keys.map(async (k) => { if (k && canRead(tok, k)) values[k] = await kv.get(k); }));
        return json({ values });
      }
      if (path === "/api/storage/set") {
        if (!key) return json({ error: "Missing key" }, 400);
        if (tok.role === "a") { await kv.put(key, body.value); return json({ ok: true }); }
        const err = await traineeWrite(env, tok, key, body.value);
        return err ? json({ error: err }, 403) : json({ ok: true });
      }
      if (path === "/api/storage/list") {
        if (tok.role !== "a") return json({ keys: [] });
        return json({ keys: await listAll(env, body.prefix || "") });
      }
      if (path === "/api/storage/delete") {
        if (tok.role !== "a") return json({ error: "Not allowed" }, 403);
        await kv.delete(key); return json({ ok: true });
      }
      return json({ error: "Unknown endpoint" }, 404);
    } catch (e) {
      // (the stack goes to the Worker's log, not to whoever sent the request: it names the Worker's code and lines)
      console.error(e);
      return json({ error: "Unhandled Worker exception.", detail: String((e && e.message) || e) }, 500);
    }
  }
};
