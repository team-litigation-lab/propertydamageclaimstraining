// The AI proxy's providers after Claude (worker.js /api/ai; its calls here run without ANTHROPIC_API_KEY, so Claude never
// answers first): with AI_GATEWAY_SECRET set, every AI call goes to the Main Portal's shared AI gateway (/api/ai-gateway,
// module "pd"), with or without a Gemini key of this Worker's own; without it, the course's own Gemini key
// (GEMINI_API_KEY10, else GEMINI_API_KEY); with neither, the answer says no AI key is configured. /version names the
// provider that answers, Claude first when its key is set. The gateway and Gemini are faked: no AI service is called.
// Usage: node .github/scripts/ai-gateway.mjs   (from the repository root)
import path from 'path';
import { pathToFileURL } from 'url';

const ROOT = process.cwd();
const WORKER = pathToFileURL(path.join(ROOT, 'worker.js')).href;
let load = 0;
const freshWorker = () => import(`${WORKER}?n=${++load}`);

const failures = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); };

// A fake Portal gateway and a fake Gemini; every call is recorded.
let calls = [];
globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.endsWith('/api/ai-gateway')) {
        let body = {}; try { body = JSON.parse(init.body); } catch (e) {}
        calls.push({ to: 'gateway', url: u, key: init.headers['X-Gateway-Key'], module: body.module });
        return new Response(JSON.stringify({ success: true, text: 'from the gateway', model: 'gateway-model' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.startsWith('https://generativelanguage.googleapis.com/')) {
        calls.push({ to: 'gemini', key: init.headers['x-goog-api-key'] });
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'from gemini' }] }, finishReason: 'STOP' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    throw new Error('unexpected fetch ' + u);
};
// Open mode (no MASTER_ADMIN_PASSWORD), so the AI proxy answers without a session token.
const ASSETS = { fetch: async () => new Response('<script>const APP_BUILD = "test-build";</script>', { headers: { 'Content-Type': 'text/html' } }) };
const ask = (worker, env) => worker.default.fetch(
    new Request('https://pd.test/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }], max_tokens: 200 }) }),
    Object.assign({ ASSETS }, env), { waitUntil() {}, passThroughOnException() {} });
const version = async (worker, env) => (await worker.default.fetch(new Request('https://pd.test/version'), Object.assign({ ASSETS }, env), { waitUntil() {} })).text();
const GATEWAY = { AI_GATEWAY_SECRET: 'gw-test', PORTAL_URL: 'https://portal.test/' };

/* 1. the gateway alone: every AI call goes there (no Gemini key of the course's own is needed) */
{
    const worker = await freshWorker();
    calls = [];
    const res = await ask(worker, GATEWAY);
    const body = await res.json().catch(() => ({}));
    check(res.status === 200, `with only AI_GATEWAY_SECRET set the AI proxy should answer 200 from the gateway, got ${res.status} ${JSON.stringify(body.error || body)}`);
    check(body.content && body.content[0] && body.content[0].text === 'from the gateway', `the answer should be the gateway's text: ${JSON.stringify(body)}`);
    const gw = calls.filter((c) => c.to === 'gateway');
    check(gw.length === 1 && gw[0].url === 'https://portal.test/api/ai-gateway' && gw[0].key === 'gw-test' && gw[0].module === 'pd', `one call to the Portal's /api/ai-gateway with the gateway key and module "pd": ${JSON.stringify(calls)}`);
    check(!calls.some((c) => c.to === 'gemini'), `no Gemini call when the gateway is set: ${JSON.stringify(calls)}`);
    const v = await version(worker, GATEWAY);
    check(/AI provider: .*gateway/i.test(v) && !/none/i.test((v.match(/AI provider:.*/) || [''])[0]), `/version should name the shared AI gateway as the provider: ${(v.match(/AI provider:.*/) || [v])[0]}`);
    const vc = await version(worker, Object.assign({ ANTHROPIC_API_KEY: 'sk-test' }, GATEWAY));
    check(/AI provider: ANTHROPIC_API_KEY · Claude \(.*\) · backup: the Main Portal's shared AI gateway/.test(vc), `with Claude's key too, /version should name Claude first and the gateway as its backup: ${(vc.match(/AI provider:.*/) || [vc])[0]}`);
}

/* 2. the gateway and a Gemini key of the course's own: the gateway still answers (one budget for every program) */
{
    const worker = await freshWorker();
    calls = [];
    const res = await ask(worker, Object.assign({ GEMINI_API_KEY10: 'k10' }, GATEWAY));
    check(res.status === 200 && calls.length === 1 && calls[0].to === 'gateway', `with the gateway set, the course's own key is not used: ${res.status} ${JSON.stringify(calls)}`);
}

/* 3. no gateway: the course's own Gemini key (GEMINI_API_KEY10 first, GEMINI_API_KEY as the fallback) */
{
    let worker = await freshWorker();
    calls = [];
    let res = await ask(worker, { GEMINI_API_KEY10: 'k10', GEMINI_API_KEY: 'k0' });
    check(res.status === 200 && calls.length >= 1 && calls.every((c) => c.to === 'gemini' && c.key === 'k10'), `GEMINI_API_KEY10 answers: ${res.status} ${JSON.stringify(calls)}`);
    check(/AI provider: GEMINI_API_KEY10/.test(await version(worker, { GEMINI_API_KEY10: 'k10' })), '/version names GEMINI_API_KEY10');
    worker = await freshWorker();
    calls = [];
    res = await ask(worker, { GEMINI_API_KEY: 'k0' });
    check(res.status === 200 && calls.length >= 1 && calls.every((c) => c.to === 'gemini' && c.key === 'k0'), `GEMINI_API_KEY is the fallback: ${res.status} ${JSON.stringify(calls)}`);
}

/* 4. neither: the answer says no AI key is configured, and nothing is called */
{
    const worker = await freshWorker();
    calls = [];
    const res = await ask(worker, {});
    const body = await res.json().catch(() => ({}));
    check(res.status === 500 && /No AI key is configured/i.test(String(body.error || '')) && calls.length === 0, `with no key and no gateway the answer says so: ${res.status} ${JSON.stringify(body)} ${JSON.stringify(calls)}`);
    check(/AI provider: none/.test(await version(worker, {})), '/version says no AI provider');
}

if (failures.length) { console.log('AI provider test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
console.log('AI provider test passed (the shared AI gateway alone answers every AI call, the course\'s own Gemini key without it, and /version names the provider).');
