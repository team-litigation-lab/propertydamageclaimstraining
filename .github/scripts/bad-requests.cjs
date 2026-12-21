// A request the Worker can't read (not JSON, or JSON null) is answered as a refusal, never a crash: the sign-in endpoints,
// storage and Time In say what's wrong (400 / 401 / 403), and no answer carries the Worker's stack trace (its code and
// line numbers) to whoever sent it. Before, /api/auth/admin with no body, /api/auth/trainee with a broken one, or
// /api/storage/get with "null" each answered 500 with the stack.
// Usage: node .github/scripts/bad-requests.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');
(async () => {
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map();
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_SSO_SECRET: 'ci-sso',
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); },
            list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) }
    };
    const admin = await (await worker.fetch(new Request('http://x/api/auth/admin', { method: 'POST', body: JSON.stringify({ passphrase: 'ci-pass' }) }), env)).json();
    const failures = [];
    const orig = console.error; console.error = () => {};   // (a crash is logged by the Worker; the test reads the answer)
    for (const [p, auth] of [['/api/auth/admin'], ['/api/auth/trainee'], ['/api/auth/portal'], ['/api/storage/get', true], ['/api/storage/set', true], ['/api/storage/get-many', true], ['/api/checkin', true]]) {
        for (const body of ['', 'not json', 'null']) {
            const r = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: auth ? { Authorization: 'Bearer ' + admin.token } : {}, body }), env);
            const text = await r.text();
            if (r.status >= 500) failures.push(`${p} with body ${JSON.stringify(body)} answered ${r.status}: ${text.slice(0, 120)}`);
            if (/worker\.js:\d+|\n\s+at /.test(text)) failures.push(`${p} with body ${JSON.stringify(body)} sent a stack trace`);
        }
    }
    console.error = orig;
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('Bad requests test passed (a body that is not JSON, or null, is refused with a 4xx and no stack trace, on sign-in, storage and Time In).');
})().catch((e) => { console.error(e); process.exit(1); });
