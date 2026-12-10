// Push subscription API.
//   GET    /api/push  -> { key }   the public VAPID key (never the private one)
//   POST   /api/push  -> save / refresh this device's subscription
//   DELETE /api/push  -> remove it (reminders off)
import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const config = { path: '/api/push' };

const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const keyOf = (endpoint) => createHash('sha256').update(endpoint).digest('hex');

function validSub(s) {
    return s && typeof s.endpoint === 'string' && s.endpoint.length < 1000 && s.endpoint.startsWith('https://') &&
        s.keys && typeof s.keys.p256dh === 'string' && typeof s.keys.auth === 'string' &&
        s.keys.p256dh.length < 200 && s.keys.auth.length < 100;
}

export default async (req) => {
    if (req.method === 'GET') {
        const key = process.env.VAPID_PUBLIC_KEY;
        return key ? json({ key }) : json({ error: 'not-configured' }, 503);
    }
    if (req.method !== 'POST' && req.method !== 'DELETE') return json({ error: 'method' }, 405);

    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'bad-json' }, 400); }
    const sub = body && body.subscription;
    if (!validSub(sub)) return json({ error: 'bad-subscription' }, 400);

    const store = getStore('push-subscriptions');
    const k = keyOf(sub.endpoint);
    if (req.method === 'DELETE') {
        await store.delete(k);
        return json({ ok: true });
    }
    const lang = body.lang === 'en' ? 'en' : 'cn';
    await store.setJSON(k, { subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, lang, savedAt: Date.now() });
    return json({ ok: true });
};
