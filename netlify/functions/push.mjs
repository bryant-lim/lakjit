// Push subscription API.
//   GET    /api/push  -> { key }   the public VAPID key (never the private one)
//   POST   /api/push  -> save / refresh this device's subscription; with test: true, also send it a notification
//   DELETE /api/push  -> remove it (reminders off)
import { createHash } from 'node:crypto';
import webpush from 'web-push';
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

// Only ever send a test to a real browser push service, never to an address someone made up
const PUSH_HOSTS = /^(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
export function isPushHost(endpoint) {
    try { const u = new URL(endpoint); return u.protocol === 'https:' && !u.port && PUSH_HOSTS.test(u.hostname); } catch (e) { return false; }
}

async function sendTest(sub, lang) {
    const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv || !isPushHost(sub.endpoint)) return false;
    const msg = lang === 'en'
        ? { title: 'Lakjit 曆日', body: 'Reminders are on. You will hear from us 2 days before 初一, 十五 and 冬至.' }
        : { title: '曆日 Lakjit', body: '提醒已開啟。初一、十五和冬至的前2天會通知你。' };
    try {
        webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://lakjit.my', pub, priv);
        await webpush.sendNotification(sub, JSON.stringify({ ...msg, tag: 'lakjit-test', url: '/' }), { TTL: 600, timeout: 6000 });
        return true;
    } catch (e) { console.error('test push failed', e && e.statusCode, e && e.body); return false; }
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
    const clean = { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } };
    await store.setJSON(k, { subscription: clean, lang, savedAt: Date.now() });
    return json({ ok: true, tested: body.test === true ? await sendTest(clean, lang) : false });
};
