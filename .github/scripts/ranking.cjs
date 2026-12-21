// 🏆 The cohort ranking a trainee sees (/api/ranking in worker.js) is their own batch, whatever form each record's Batch ID
// was saved in: B100926, "b 10-09-26" and B10092026 are one batch (canonicalBatch), as the dashboard's own filter reads them.
// It used to compare the IDs as typed, so a batchmate whose record kept the long form (registered before the one form, or
// sent so by the Portal) was dropped from the trainee's ranking. A trainee with no record yet gets an empty list, never the
// whole program's (every batch's first names and scores).
// Usage: node .github/scripts/ranking.cjs   (no server, no browser needed)
const path = require('path');
const { pathToFileURL } = require('url');
(async () => {
    const worker = (await import(pathToFileURL(path.join(process.cwd(), 'worker.js')).href)).default;
    const store = new Map();
    const env = {
        MASTER_ADMIN_PASSWORD: 'ci-pass', SESSION_SECRET: 'ci-secret',
        LSH_KV: { get: async (k) => store.has(k) ? store.get(k) : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); },
            list: async ({ prefix = '' } = {}) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }) }
    };
    const rec = (id, name, batch) => store.set('pd:trainee:' + id, JSON.stringify({ id, name, batch, approved: true, dayProgress: { 1: { done: true, score: 90 } } }));
    rec('ann-lee--b100926', 'Ann Lee', 'B100926');
    rec('bo-ray--b10092026', 'Bo Ray', 'B10092026');      // the same batch, its long form
    rec('cy-dee--b100926', 'Cy Dee', 'b 10-09-26');        // the same batch, as typed
    rec('di-fox--b110126', 'Di Fox', 'B110126');            // another batch
    const call = async (p, body, token) => {
        const r = await worker.fetch(new Request('http://x' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body || {}) }), env);
        return { status: r.status, body: await r.json() };
    };
    // a trainee's token, made the way the Worker makes one (role.subject.expiry.hmac)
    const tokenFor = async (id) => {
        const body = `t.${encodeURIComponent(id)}.${Date.now() + 3600e3}`;
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('ci-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return body + '.' + sig;
    };
    const failures = [];
    const r = await call('/api/ranking', {}, await tokenFor('ann-lee--b100926'));
    const names = (r.body.trainees || []).map(t => t.name).sort();
    if (r.status !== 200) failures.push(`ranking answered ${r.status}`);
    if (JSON.stringify(names) !== JSON.stringify(['Ann L.', 'Bo R.', 'Cy D.'])) failures.push(`Ann's ranking lists ${JSON.stringify(names)}, expected her batch whatever its form: Ann L., Bo R., Cy D.`);
    const none = await call('/api/ranking', {}, await tokenFor('nobody--b100926'));
    if ((none.body.trainees || []).length) failures.push(`a trainee with no record got ${none.body.trainees.length} trainees from every batch`);
    if (failures.length) { console.log(`${failures.length} failure(s):`); failures.forEach((f, i) => console.log(`${i + 1}. ${f}`)); process.exit(1); }
    console.log('Ranking test passed (a trainee ranks with their whole batch whatever form its Batch ID was saved in; no record, no list).');
})().catch((e) => { console.error(e); process.exit(1); });
