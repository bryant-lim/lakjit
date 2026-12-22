// Runs once a day at 00:00 UTC (= 08:00 in Malaysia). If the day after tomorrow
// is 初一, 十五 or 冬至, send a push to every subscribed device.
import { createRequire } from 'node:module';
import webpush from 'web-push';
import { getStore } from '@netlify/blobs';

const require = createRequire(import.meta.url);
const { Solar } = require('../../static/vendor/lunar.js');

export const config = { schedule: '0 0 * * *' };

const MYT_OFFSET_MS = 8 * 3600 * 1000; // Lakjit is a Malaysia calendar; dates follow MYT.
const LEAD_DAYS = 2;

// What falls 2 days after `now`: any of '新年' (初一 of the 1st month), '初一', '十五', '冬至'. Usually empty.
export function reminderFor(now) {
    const t = new Date(now.getTime() + MYT_OFFSET_MS + LEAD_DAYS * 86400000);
    const lunar = Solar.fromYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()).getLunar();
    const d = lunar.getDay(), days = [];
    if (d === 1) days.push(lunar.getMonth() === 1 ? '新年' : '初一');
    if (d === 15) days.push('十五');
    if (lunar.getJieQi() === '冬至') days.push('冬至');
    return days;
}

const NAMES = {
    cn: { 新年: '農曆新年初一', 初一: '初一', 十五: '十五', 冬至: '冬至' },
    en: { 新年: 'Lunar New Year (初一)', 初一: 'the 1st of the lunar month (初一)', 十五: 'the 15th of the lunar month (十五)', 冬至: 'Winter Solstice (冬至)' }
};
export function messageFor(days, lang) {
    if (lang === 'en') return { title: 'Lakjit 曆日', body: 'In 2 days it is ' + days.map((x) => NAMES.en[x]).join(' and ') + '.' };
    return { title: '曆日 Lakjit', body: '2天後是' + days.map((x) => NAMES.cn[x]).join('和') + '。' };
}

export default async () => {
    const days = reminderFor(new Date());
    if (!days.length) return new Response('nothing to send today');

    const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv) { console.error('VAPID keys are not set'); return new Response('not configured', { status: 500 }); }
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://lakjit.my', pub, priv);

    const store = getStore('push-subscriptions');
    const { blobs } = await store.list();
    let sent = 0, removed = 0, failed = 0;
    for (const { key } of blobs) {
        const rec = await store.get(key, { type: 'json' });
        if (!rec || !rec.subscription) continue;
        const m = messageFor(days, rec.lang);
        const payload = JSON.stringify({ ...m, tag: 'lunar-' + days.join('-'), url: '/' });
        try {
            await webpush.sendNotification(rec.subscription, payload, { TTL: 12 * 3600 });
            sent++;
        } catch (e) {
            if (e && (e.statusCode === 404 || e.statusCode === 410)) { await store.delete(key); removed++; }
            else { failed++; console.error('push failed', e && e.statusCode, e && e.body); }
        }
    }
    console.log('lunar reminder', days.join(), { sent, removed, failed });
    return new Response(JSON.stringify({ days, sent, removed, failed }));
};
