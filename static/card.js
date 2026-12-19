/* Lakjit 早安卡 — a good-morning greeting card to send on WhatsApp / WeChat.
   One of 20 photos + one blessing, picked from the date so everyone sees the same card on the same day.
   Depends on window.Lakjit (exported by app.js) and lunar-javascript. */
(function () {
    'use strict';
    const L = window.Lakjit;
    if (!L || typeof Lunar === 'undefined') return;

    const $ = (sel) => document.querySelector(sel);
    const SIZE = 1080;
    const isWeChat = /MicroMessenger/i.test(navigator.userAgent);

    // ---------------------------------------------------------------
    // Data + font (loaded the first time the card is opened)
    // ---------------------------------------------------------------
    let data = null, loading = null, fontOk = false;
    function load() {
        if (data) return Promise.resolve(data);
        if (loading) return loading;
        const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
        const font = new FontFace('LakjitCard', 'url(static/fonts/NotoSerifTC-900-sub.woff2)', { weight: '900' })
            .load().then((f) => { document.fonts.add(f); fontOk = true; }).catch(() => { fontOk = false; });
        loading = Promise.all([json('static/greetings.json'), json('static/cards.json'), font])
            .then((r) => { data = { g: r[0], cards: r[1].cards }; return data; })
            .catch((e) => { loading = null; throw e; });
        return loading;
    }

    // ---------------------------------------------------------------
    // Deterministic picks (same card for everyone on the same date)
    // ---------------------------------------------------------------
    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function shuffled(list, seed) {
        const a = list.slice(), r = mulberry32(seed);
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    }
    const dayNum = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

    // ---------------------------------------------------------------
    // What kind of day is it?  suppress > festival > 初一/十五 > general
    // ---------------------------------------------------------------
    // 14 days before 除夕 up to 元宵: the only time 春暖花開 and the New Year pictures are shown
    function inCnyWindow(d) {
        const l = Lunar.fromDate(d);
        if (l.getMonth() === 1 && l.getDay() <= 15) return true;
        const eve = L.addDays(L.cnyDate(l.getYear() + 1), -1);
        const to = L.diffDays(eve, d);
        return to >= 0 && to <= 14;
    }
    function matches(w, d, l) {
        switch (w.type) {
            case 'eve': { const n = Lunar.fromDate(L.addDays(d, 1)); return n.getMonth() === 1 && n.getDay() === 1; }
            case 'lunar': return l.getMonth() === w.m && l.getDay() === w.d; // a leap month is negative: never matches
            case 'jieqi': return l.getJieQi() === w.name;
            case 'holiday': return L.holidayOn(d).some((h) => h.en === w.en);
            default: return false;
        }
    }
    function dayContext(d) {
        const l = Lunar.fromDate(d), g = data.g;
        const sup = g.suppress.find((w) => matches(w, d, l));
        if (sup) return { kind: 'suppress', id: sup.id };
        const fest = g.festivals.find((f) => matches(f.when, d, l));
        if (fest) return { kind: 'festival', id: fest.id, tags: fest.tags, phrases: fest.phrases };
        if (l.getDay() === 1) return { kind: 'monthly', id: 'lunar1', phrase: g.monthly.lunar1 };
        if (l.getDay() === 15) return { kind: 'monthly', id: 'lunar15', phrase: g.monthly.lunar15 };
        return { kind: 'general' };
    }

    function imageOrder(d, ctx) {
        let pool = data.cards.filter((c) => !c.season || inCnyWindow(d));
        // 清明 / 中元: calm pictures only (no lanterns, no coins)
        if (ctx.kind === 'suppress') pool = pool.filter((c) => c.theme !== 'wealth' && c.tags.indexOf('lantern') < 0);
        if (ctx.kind === 'festival' && ctx.tags && ctx.tags.length) {
            const t = pool.filter((c) => c.tags.some((x) => ctx.tags.indexOf(x) >= 0));
            if (t.length) pool = t;
        }
        const n = pool.length, dn = dayNum(d);
        return { order: shuffled(pool, Math.floor(dn / n) * 131 + n), base: dn % n };
    }
    function phrasePool(d, ctx, card) {
        if (ctx.kind === 'festival') return shuffled(ctx.phrases, dayNum(d));
        let pool = data.g.phrases.filter((p) =>
            (p.theme === 'general' || p.theme === card.theme) &&
            (p.window !== 'cny' || inCnyWindow(d)) &&
            (ctx.kind !== 'suppress' || p.calm));
        pool = shuffled(pool, dayNum(d));
        if (ctx.kind === 'monthly') pool.unshift(ctx.phrase);
        return pool;
    }

    // ---------------------------------------------------------------
    // Drawing
    // ---------------------------------------------------------------
    const imgCache = {};
    function loadImage(file) {
        // Keep only the last 3 decoded pictures (~4 MB each in memory): "換一張" can be tapped 20 times.
        if (imgCache[file]) { const hit = imgCache[file]; delete imgCache[file]; imgCache[file] = hit; return hit; }
        while (Object.keys(imgCache).length >= 3) delete imgCache[Object.keys(imgCache)[0]];
        imgCache[file] = new Promise((resolve, reject) => {
            const im = new Image();
            im.onload = () => resolve(im);
            im.onerror = () => { delete imgCache[file]; reject(new Error('image ' + file)); };
            im.src = 'static/cards/' + file;
        });
        return imgCache[file];
    }
    const FONT = (px) => '900 ' + px + 'px ' + (fontOk ? '"LakjitCard", ' : '') + '"Noto Serif TC", "Songti TC", serif';

    // Spaced, outlined text, centred on cx. `top` is the top of the line box.
    function drawLine(ctx, text, cx, top, size, gap, ink) {
        ctx.font = FONT(size);
        ctx.textBaseline = 'alphabetic';
        ctx.lineJoin = 'round'; ctx.miterLimit = 2;
        const chars = Array.from(text), ws = chars.map((c) => ctx.measureText(c).width);
        const total = ws.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
        let x = cx - total / 2;
        const y = top + size * 0.86;
        const fill = ink === 'dark' ? '#6e1a14' : '#fff6dc';
        const edge = ink === 'dark' ? 'rgba(255,248,230,.92)' : 'rgba(58,12,8,.9)';
        chars.forEach((c, i) => {
            ctx.lineWidth = Math.max(3, size * 0.15); ctx.strokeStyle = edge; ctx.strokeText(c, x, y);
            ctx.fillStyle = fill; ctx.fillText(c, x, y);
            x += ws[i] + gap;
        });
    }

    function dateLine(d) {
        const info = L.lunarInfo(d);
        const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
        return (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + wk + ' · 農曆' + info.monthName + info.dayName;
    }

    async function render(d, card, phrase) {
        const img = await loadImage(card.file);
        const cv = document.createElement('canvas');
        cv.width = cv.height = SIZE;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, SIZE, SIZE);

        const z0 = card.zone[0] * SIZE, z1 = card.zone[1] * SIZE, top = z0 < SIZE / 2;
        if (card.band > 0) {
            const grad = top ? ctx.createLinearGradient(0, 0, 0, z1 + SIZE * 0.1) : ctx.createLinearGradient(0, SIZE, 0, z0 - SIZE * 0.1);
            grad.addColorStop(0, 'rgba(30,10,5,' + card.band + ')');
            grad.addColorStop(1, 'rgba(30,10,5,0)');
            ctx.fillStyle = grad; ctx.fillRect(0, 0, SIZE, SIZE);
        }

        const G = 150, P = 108, D = 46, g1 = 18, g2 = 22;
        const h = G + g1 + P + g2 + D;
        const s = Math.min(1, (z1 - z0) / h);
        let y = z0 + ((z1 - z0) - h * s) / 2;
        const cx = SIZE / 2;
        drawLine(ctx, data.g.greeting.hant, cx, y, G * s, G * s * 0.4, card.ink); y += (G + g1) * s;
        drawLine(ctx, phrase.hant, cx, y, P * s, P * s * 0.14, card.ink); y += (P + g2) * s;
        drawLine(ctx, dateLine(d), cx, y, D * s, D * s * 0.06, card.ink);
        drawLine(ctx, 'lakjit.my', cx, SIZE - 52, 28, 3, card.ink);

        const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.9));
        if (!blob) throw new Error('toBlob');
        return blob;
    }

    // ---------------------------------------------------------------
    // Dialog
    // ---------------------------------------------------------------
    const el = $('#card'), imgEl = $('#card-img'), msgEl = $('#card-msg');
    const bShare = $('#card-share'), bSave = $('#card-save'), bImg = $('#card-next'), bPhrase = $('#card-phrase');
    let day = null, shiftImg = 0, shiftPhrase = 0, token = 0, blob = null, blobUrl = '', lastFocus = null, phrasesLen = 1;

    function labels() {
        const t = L.T();
        $('#card-title').textContent = t.cardTitle;
        bShare.textContent = t.cardShare; bSave.textContent = t.cardSave;
        bImg.textContent = t.cardNext; bPhrase.textContent = t.cardPhrase;
        $('#card-close').textContent = t.close;
        $('#card-hint').textContent = t.cardHint;
        imgEl.alt = t.cardAlt;
        bShare.hidden = isWeChat;
        bSave.hidden = isWeChat;
        $('#card-hint').classList.toggle('strong', isWeChat);
    }

    async function draw() {
        const my = ++token;
        blob = null;
        el.classList.add('busy');
        bShare.disabled = bSave.disabled = true;
        msgEl.textContent = '';
        try {
            await load();
            const ctx = dayContext(day);
            const io = imageOrder(day, ctx);
            const card = io.order[(((io.base + shiftImg) % io.order.length) + io.order.length) % io.order.length];
            const pool = phrasePool(day, ctx, card);
            phrasesLen = pool.length;
            const phrase = pool[((shiftPhrase % pool.length) + pool.length) % pool.length];
            const out = await render(day, card, phrase);
            if (my !== token) return;
            blob = out;
            if (blobUrl) URL.revokeObjectURL(blobUrl);
            blobUrl = URL.createObjectURL(out);
            // WeChat's long-press "save image" is more reliable with a data: address than a blob: one
            imgEl.src = isWeChat ? await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(out); }) : blobUrl;
            if (my !== token) return;
            bPhrase.hidden = pool.length < 2;
            bShare.disabled = bSave.disabled = false;
        } catch (e) {
            if (my !== token) return;
            console.error('Card failed', e);
            msgEl.textContent = L.T().cardFail;
        } finally {
            if (my === token) el.classList.remove('busy');
        }
    }

    function fileName() { return 'lakjit-zaoan-' + L.ymd(day).replace(/-/g, '') + '.jpg'; }
    async function shareCard() {
        if (!blob) return;
        const file = new File([blob], fileName(), { type: 'image/jpeg' });
        // The picture is already made, so navigator.share runs straight inside the tap (iOS needs that).
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file] }); return; }
            catch (e) { if (e && e.name === 'AbortError') return; }
        }
        saveCard();
    }
    function saveCard() {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = blobUrl; a.download = fileName();
        document.body.appendChild(a); a.click(); a.remove();
    }

    function open() {
        day = L.cardDate();
        shiftImg = 0; shiftPhrase = 0;
        lastFocus = document.activeElement;
        labels();
        el.hidden = false;
        draw();
        (isWeChat ? $('#card-close') : bShare).focus();
    }
    function close() {
        token++;
        el.hidden = true;
        if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = ''; }
        imgEl.removeAttribute('src');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    $('#btn-card').addEventListener('click', open);
    $('#card-close').addEventListener('click', close);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) close(); });
    bImg.addEventListener('click', () => { shiftImg++; draw(); });
    bPhrase.addEventListener('click', () => { shiftPhrase++; draw(); });
    bShare.addEventListener('click', shareCard);
    bSave.addEventListener('click', saveCard);

    // For tests: draw any picture with any wish and return it as a data URL
    L.cardPreview = async function (cardId, phrase, key) {
        await load();
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key), d = new Date(+m[1], +m[2] - 1, +m[3]);
        const out = await render(d, data.cards.find((c) => c.id === cardId), { hant: phrase });
        return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(out); });
    };
    // For tests and for checking a date by hand: Lakjit.cardFor('2027-02-05')
    L.cardFor = async function (key) {
        await load();
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key), d = new Date(+m[1], +m[2] - 1, +m[3]);
        const ctx = dayContext(d), io = imageOrder(d, ctx), card = io.order[io.base];
        const pool = phrasePool(d, ctx, card);
        return { kind: ctx.kind, id: ctx.id || null, card: card.id, phrase: pool[0].hant, phrases: pool.length };
    };
})();
