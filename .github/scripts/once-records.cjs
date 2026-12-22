// Records a trainee writes once stay as they were written: a trainee's own course feedback (tfeedback:<id>) and the
// certificate record (cert:LSH-PD-<year>-<code>) are accepted on the first write and refused after that ("Already submitted"),
// so a trainee can't rewrite their submitted feedback or change the score, name or batch a certificate was issued with.
// A trainer still can: Admin → Trainee Feedback marks feedback read/archived, and a trainer reissues a certificate.
// Before, a cert: record took any number of trainee writes (only tfeedback: was guarded).
// Usage: node .github/scripts/once-records.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');
(async () => {
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map();
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret', PORTAL_ONLY: 'off',
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); },
            list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) }
    };
    const post = async (p, body, token) => {
        const r = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }), env, { waitUntil() { } });
        return { status: r.status, body: await r.json().catch(() => null) };
    };
    const admin = (await post('/api/auth/admin', { passphrase: 'ci-pass' })).body.token;
    const signIn = await post('/api/auth/trainee', { name: 'Ana Cruz', batch: 'B100926' });
    const trainee = signIn.body && signIn.body.token;
    if (!admin || !trainee) { console.log('Could not sign in:', JSON.stringify(signIn)); process.exit(1); }
    const set = (key, value, token) => post('/api/storage/set', { key, value: JSON.stringify(value) }, token);
    // (the Worker keeps its records under its KV prefix, pd:)
    const read = (key) => JSON.parse(store.get('pd:' + key) || 'null');
    const failures = [];
    const me = signIn.body.traineeId || signIn.body.id;
    if (!me) { console.log('No trainee id in the sign-in answer:', JSON.stringify(signIn.body)); process.exit(1); }

    for (const [key, first, second, field] of [
        ['tfeedback:anacruzb100926', { rating: 5, comments: 'Great', status: 'new' }, { rating: 1, comments: 'Changed', status: 'new' }, 'rating'],
        ['cert:LSH-PD-2026-ABC123', { certId: 'LSH-PD-2026-ABC123', traineeId: me, name: 'Ana Cruz', avg: 72, issuedBy: 'self' }, { certId: 'LSH-PD-2026-ABC123', traineeId: me, name: 'Someone Else', avg: 100, issuedBy: 'self' }, 'avg']
    ]) {
        const a = await set(key, first, trainee);
        if (a.status !== 200) failures.push(`${key}: a trainee's first write should be accepted, got ${a.status} ${JSON.stringify(a.body)}`);
        const b = await set(key, second, trainee);
        if (b.status !== 403) failures.push(`${key}: a trainee's second write should be refused (403 Already submitted), got ${b.status} ${JSON.stringify(b.body)}`);
        if (read(key) && read(key)[field] !== first[field]) failures.push(`${key}: the trainee's second write changed ${field} from ${first[field]} to ${read(key)[field]}`);
        // a trainer can still change it (mark feedback reviewed, reissue a certificate)
        const c = await set(key, Object.assign({}, first, { [field]: 50, status: 'reviewed' }), admin);
        if (c.status !== 200 || read(key)[field] !== 50) failures.push(`${key}: a trainer should still be able to change it, got ${c.status} and ${field} ${read(key) && read(key)[field]}`);
    }

    // only in their own name: a certificate for another trainee is refused; feedback is filed under the sender (or anonymous)
    const other = await set('cert:LSH-PD-2026-ZZZ999', { certId: 'LSH-PD-2026-ZZZ999', traineeId: 'someone-else--b100926', avg: 99, issuedBy: 'self' }, trainee);
    if (other.status !== 403) failures.push(`a trainee issued a certificate in another trainee's name: ${other.status}`);
    await set('tfeedback:x1', { rating: 4, traineeId: 'someone-else--b100926', name: 'Someone Else' }, trainee);
    if ((read('tfeedback:x1') || {}).traineeId !== me) failures.push(`feedback in another trainee's name was filed under ${JSON.stringify((read('tfeedback:x1') || {}).traineeId)}`);
    await set('tfeedback:x2', { rating: 4, anonymous: true, traineeId: 'someone-else--b100926', name: 'Someone Else' }, trainee);
    if ((read('tfeedback:x2') || {}).traineeId !== null || read('tfeedback:x2').name !== 'Anonymous') failures.push('anonymous feedback kept another trainee\'s name');
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('Once-only records test passed (a trainee writes tfeedback: and cert: once; a trainer can still change them).');
})().catch((e) => { console.error(e); process.exit(1); });
