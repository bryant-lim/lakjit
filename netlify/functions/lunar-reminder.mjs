// Runs once a day at 00:00 UTC (= 08:00 in Malaysia). If the day after tomorrow
// is 初一 or 十五, send a push to every subscribed device so families have two
// days to prepare offerings.
import { createRequire } from 'node:module';
import webpush from 'web-push';
import { getStore } from '@netlify/blobs';

const require = createRequire(import.meta.url);
const { Solar } = require('../../static/vendor/lunar.js');

export const config = { schedule: '0 0 * * *' };

const MYT_OFFSET_MS = 8 * 3600 * 1000; // Lakjit is a Malaysia calendar; dates follow MYT.
const LEAD_DAYS = 2;

// Returns { type: '初一' | '十五', newYear: boolean } if `now` + 2 days is one, else null.
export function reminderFor(now) {
    const t = new Date(now.getTime() + MYT_OFFSET_MS + LEAD_DAYS * 86400000);
    const lunar = Solar.fromYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()).getLunar();
    const d = lunar.getDay();
    if (d !== 1 && d !== 15) return null;
    return { type: d === 1 ? '初一' : '十五', newYear: d === 1 && lunar.getMonth() === 1 };
}

export function messageFor(r, lang) {
    if (lang === 'en') {
        const name = r.newYear ? 'Lunar New Year (初一)' : r.type === '初一' ? 'the 1st of the lunar month (初一)' : 'the 15th of the lunar month (十五)';
        return { title: 'Lakjit 曆日', body: 'In 2 days it is ' + name + '. Time to prepare your offerings.' };
    }
    const name = r.newYear ? '農曆新年初一' : r.type;
    return { title: '曆日 Lakjit', body: '2天後是' + name + '，記得準備拜拜用品。' };
}

export default async () => {
    const r = reminderFor(new Date());
    if (!r) return new Response('nothing to send today');

    const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv) { console.error('VAPID keys are not set'); return new Response('not configured', { status: 500 }); }
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://lakjit.my', pub, priv);

    const store = getStore('push-subscriptions');
    const { blobs } = await store.list();
    let sent = 0, removed = 0, failed = 0;
    for (const { key } of blobs) {
        const rec = await store.get(key, { type: 'json' });
        if (!rec || !rec.subscription) continue;
        const m = messageFor(r, rec.lang);
        const payload = JSON.stringify({ ...m, tag: 'lunar-' + r.type, url: '/' });
        try {
            await webpush.sendNotification(rec.subscription, payload, { TTL: 12 * 3600 });
            sent++;
        } catch (e) {
            if (e && (e.statusCode === 404 || e.statusCode === 410)) { await store.delete(key); removed++; }
            else { failed++; console.error('push failed', e && e.statusCode, e && e.body); }
        }
    }
    console.log('lunar reminder', r.type, { sent, removed, failed });
    return new Response(JSON.stringify({ type: r.type, sent, removed, failed }));
};
