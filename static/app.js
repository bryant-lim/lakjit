/* Lakjit 曆日 — vintage tear-off Chinese calendar.
   Depends on: lunar-javascript (Solar, Lunar), html2canvas. */
(function () {
    'use strict';

    // ---------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------
    const $ = (sel, root) => (root || document).querySelector(sel);
    const pad2 = (n) => String(n).padStart(2, '0');
    const ymd = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const addMonths = (y, m, n) => { const t = y * 12 + m + n; return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 }; };
    const diffDays = (a, b) => Math.round((day0(a) - day0(b)) / 864e5);
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const store = {
        get: (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
        set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
    };
    const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------------------------------------------------------------
    // Text
    // ---------------------------------------------------------------
    const WEEK = {
        cn: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
        en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    };
    const WEEK_SHORT = {
        cn: ['日', '一', '二', '三', '四', '五', '六'],
        en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    };
    const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
        'August', 'September', 'October', 'November', 'December'];
    const LUNAR_MONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    const ZODIAC = { '鼠': '鼠', '牛': '牛', '虎': '虎', '兔': '兔', '龙': '龍', '蛇': '蛇', '马': '馬', '羊': '羊', '猴': '猴', '鸡': '雞', '狗': '狗', '猪': '豬' };

    const UI = {
        cn: {
            month: '月曆', day: '日曆', lang: 'EN', night: '夜間', dayMode: '日間', share: '分享',
            prev: '‹ 前一日', next: '後一日 ›', today: '回到今天',
            prevM: '‹ 上月', nextM: '下月 ›', thisMonth: '本月',
            yi: '宜', ji: '忌', lucky: '點擊求幸運號碼', luckyTitle: '幸運號碼', again: '再來一次', close: '關閉',
            luckyNote: '隨機產生，僅供娛樂參考', holiday: '公假', holidayMark: '假',
            legendHol: '公假', legendLunar: '初一 / 十五', noHolidays: '本月沒有公假',
            cny: (n) => n === 0 ? '今日農曆新年' : '距離農曆新年還有 ' + n + ' 天',
            reminder: (off, type) => off === 0 ? '今日是' + type + '，記得拜拜' : off === 1 ? '提醒：明天是' + type : '提醒：2天後是' + type,
            shareFail: '無法產生圖片，請再試一次。', hint: '輕觸上方文字也可以',
            ym: (y, m) => y + ' 年 ' + (m + 1) + ' 月'
        },
        en: {
            month: 'Month', day: 'Day', lang: '中文', night: 'Night', dayMode: 'Day', share: 'Share',
            prev: '‹ Prev', next: 'Next ›', today: 'Today',
            prevM: '‹ Prev', nextM: 'Next ›', thisMonth: 'This month',
            yi: 'Do', ji: 'No', lucky: 'Lucky numbers', luckyTitle: 'Lucky Numbers', again: 'Again', close: 'Close',
            luckyNote: 'Randomly generated, for fun only', holiday: 'Holiday', holidayMark: 'PH',
            legendHol: 'Public holiday', legendLunar: 'Lunar 1st / 15th', noHolidays: 'No public holidays this month',
            cny: (n) => n === 0 ? 'Happy Chinese New Year!' : 'Chinese New Year in ' + n + ' days',
            reminder: (off, type) => {
                const t = type === '初一' ? 'Lunar 1st' : 'Lunar 15th';
                return off === 0 ? 'Today is ' + t + ' — time to pray' : off === 1 ? 'Reminder: tomorrow is ' + t : 'Reminder: ' + t + ' in 2 days';
            },
            shareFail: 'Could not create the image. Please try again.', hint: '',
            ym: (y, m) => MONTH_EN[m] + ' ' + y
        }
    };

    // Yi / Ji terms: the lunar library returns Simplified Chinese.
    const S2T = {
        '入宅': '入宅', '移徙': '移徙', '出行': '出行', '进人口': '進人口', '修造': '修造', '动土': '動土', '起基': '起基', '上梁': '上樑',
        '安门': '安門', '造仓': '造倉', '补垣': '補垣', '塞穴': '塞穴', '造畜稠': '造畜稠', '教牛马': '教牛馬', '订盟': '訂盟',
        '纳采': '納采', '造车器': '造車器', '祭祀': '祭祀', '祈福': '祈福', '安香': '安香', '开市': '開市', '交易': '交易', '立券': '立券',
        '会亲友': '會親友', '安机械': '安機械', '栽种': '栽種', '纳畜': '納畜', '盖屋': '蓋屋', '安床': '安床', '开光': '開光',
        '竖柱': '豎柱', '造桥': '造橋', '移柩': '移柩', '入殓': '入殮', '启钻': '啟鑽', '修坟': '修墳', '立碑': '立碑', '安葬': '安葬',
        '纳财': '納財', '开池': '開池', '嫁娶': '嫁娶', '取渔': '取漁', '解除': '解除', '修饰垣墙': '修飾垣牆', '平治道涂': '平治道塗',
        '馀事勿取': '餘事勿取', '求嗣': '求嗣', '牧养': '牧養', '开厕': '開廁', '破屋': '破屋', '坏垣': '壞垣', '出火': '出火',
        '拆卸': '拆卸', '破土': '破土', '除服': '除服', '成服': '成服', '裁衣': '裁衣', '针灸': '針灸', '沐浴': '沐浴', '塑绘': '塑繪',
        '定磉': '定磉', '放水': '放水', '理发': '理髮', '伐木': '伐木', '谢土': '謝土', '畋猎': '畋獵', '掘井': '掘井', '斋醮': '齋醮',
        '捕捉': '捕捉', '入学': '入學', '治病': '治病', '安碓磑': '安碓磑', '问名': '問名', '挂匾': '掛匾', '置产': '置產',
        '整手足甲': '整手足甲', '开仓': '開倉', '出货财': '出貨財', '结网': '結網', '雇佣': '僱傭', '合帐': '合帳', '经络': '經絡',
        '作梁': '作樑', '作灶': '作灶', '冠笄': '冠笄', '求医': '求醫', '开生坟': '開生墳', '合寿木': '合壽木', '扫舍': '掃舍',
        '筑堤': '築堤', '架马': '架馬', '诸事不宜': '諸事不宜', '开柱眼': '開柱眼', '纳婿': '納婿', '赴任': '赴任', '造庙': '造廟',
        '修门': '修門', '断蚁': '斷蟻', '习艺': '習藝', '开渠': '開渠', '造船': '造船', '割蜜': '割蜜', '归岫': '歸岫', '雕刻': '雕刻',
        '普渡': '普渡', '合脊': '合脊', '归宁': '歸寧', '分居': '分居', '酬神': '酬神', '行丧': '行喪', '探病': '探病', '无': '無',
        '词讼': '詞訟', '乘船': '乘船'
    };
    const trad = (items) => items.slice(0, 3).map((t) => S2T[t] || t);

    // 4-character blessings (Traditional Chinese)
    const QUOTES_CN = [
        '吉祥如意', '萬事大吉', '心想事成', '五福臨門', '招財進寶', '和氣生財', '金玉滿堂', '花開富貴', '國泰民安', '身體健康',
        '步步高升', '大吉大利', '財源廣進', '恭喜發財', '年年有餘', '龍馬精神', '鴻運當頭', '福星高照', '萬事如意', '事事順心',
        '平安喜樂', '闔家歡樂', '福壽雙全', '福如東海', '壽比南山', '笑口常開', '青春永駐', '前程似錦', '錦繡前程', '鵬程萬里',
        '一帆風順', '馬到成功', '功成名就', '名列前茅', '出類拔萃', '學業進步', '才高八斗', '學富五車', '滿腹經綸', '博學多才',
        '事業有成', '飛黃騰達', '平步青雲', '扶搖直上', '蒸蒸日上', '日進斗金', '財運亨通', '生意興隆', '貨如輪轉', '客似雲來',
        '家和萬事興', '闔家平安', '天倫之樂', '其樂融融', '幸福美滿', '百年好合', '白頭偕老', '永結同心', '琴瑟和鳴', '鸞鳳和鳴',
        '喜氣洋洋', '春風得意', '眉開眼笑', '喜上眉梢', '喜氣盈門', '萬象更新', '欣欣向榮', '蓬勃發展', '日新月異', '與時俱進',
        '龍騰虎躍', '虎虎生威', '生龍活虎', '龍飛鳳舞', '龍鳳呈祥', '紫氣東來', '瑞氣千條', '祥雲繚繞', '福氣滿堂', '喜氣沖天',
        '四季平安', '歲歲平安', '出入平安', '一路平安', '竹報平安', '吉星高照', '福星拱照', '吉慶有餘', '吉人天相', '天賜良緣',
        '心曠神怡', '神采奕奕', '精神煥發', '容光煥發', '煥然一新', '如意吉祥', '稱心如意', '萬事勝意', '諸事大吉', '百事可樂',
        '六六大順', '七星高照', '八方來財', '九九歸一', '十全十美', '百福駢臻', '千祥雲集', '萬事亨通', '財源滾滾'
    ].filter((q, i, a) => a.indexOf(q) === i);
    let quotesEn = ['Peace begins with a single breath.'];

    // ---------------------------------------------------------------
    // Daily quote: random-looking, but identical for everyone on a given
    // date. Days are dealt from a shuffled deck (one deck per cycle), so a
    // quote never repeats until the whole list has been used.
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
    const deckCache = {};
    function deck(n, cycle) {
        const key = n + ':' + cycle;
        if (deckCache[key]) return deckCache[key];
        const rnd = mulberry32(0x1A4C17 + cycle * 7919);
        const a = Array.from({ length: n }, (_, i) => i);
        for (let i = n - 1; i > 0; i--) {
            const j = Math.floor(rnd() * (i + 1));
            const t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return (deckCache[key] = a);
    }
    function quoteFor(date, list) {
        const n = list.length;
        const dayNo = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
        const cycle = Math.floor(dayNo / n);
        return list[deck(n, cycle)[dayNo - cycle * n]];
    }

    // ---------------------------------------------------------------
    // Public holidays (Malaysia).
    // Built in: the fixed-date national holidays + Chinese New Year (days 1-2,
    // computed from the lunar calendar). Everything else (Hari Raya, Deepavali,
    // Wesak, state holidays ...) is announced each year, so it lives in
    // static/holidays.json and is merged in.
    // ---------------------------------------------------------------
    const FIXED_HOLIDAYS = [
        [1, 1, '元旦', "New Year's Day", ['Johor', 'Kedah', 'Kelantan', 'Perlis', 'Terengganu']],
        [5, 1, '勞動節', 'Labour Day'], [8, 31, '國慶日', 'National Day'],
        [9, 16, '馬來西亞日', 'Malaysia Day'], [12, 25, '聖誕節', 'Christmas Day']
    ];
    const STATES = {
        'Johor': '柔佛', 'Kedah': '吉打', 'Kelantan': '吉蘭丹', 'Melaka': '馬六甲', 'Negeri Sembilan': '森美蘭',
        'Pahang': '彭亨', 'Penang': '檳城', 'Perak': '霹靂', 'Perlis': '玻璃市', 'Sabah': '沙巴', 'Sarawak': '砂拉越',
        'Selangor': '雪蘭莪', 'Terengganu': '登嘉樓', 'Kuala Lumpur': '吉隆坡', 'Labuan': '納閩', 'Putrajaya': '布城'
    };
    let extraHolidays = {};
    const holidayCache = {};
    // date -> array of { cn, en, states?, except? }. `states` = only observed there;
    // `except` = national, but not observed in those states.
    function holidaysOfYear(year) {
        if (holidayCache[year]) return holidayCache[year];
        const map = {};
        const add = (date, h) => {
            const list = map[date] || (map[date] = []);
            if (!list.some((x) => x.en === h.en)) list.push(h);
        };
        FIXED_HOLIDAYS.forEach((h) => add(year + '-' + pad2(h[0]) + '-' + pad2(h[1]), { cn: h[2], en: h[3], except: h[4] || null }));
        const cny = cnyDate(year);
        add(ymd(cny), { cn: '農曆新年', en: 'Chinese New Year' });
        add(ymd(addDays(cny, 1)), { cn: '農曆新年假期', en: 'Chinese New Year Holiday' });
        (extraHolidays[year] || []).forEach((h) => {
            if (h.date) add(h.date, { cn: h.zh || h.en || '', en: h.en || h.zh || '', states: h.states || null, except: h.except || null });
        });
        return (holidayCache[year] = map);
    }
    const holidayOn = (d) => holidaysOfYear(d.getFullYear())[ymd(d)] || [];
    const isNational = (h) => !h.states;
    // Name plus a bracket naming the state(s), e.g. "Hari Gawai (Sarawak)"
    function holLabel(h) {
        const names = (list) => list.map((n) => lang === 'en' ? n : (STATES[n] || n)).join(lang === 'en' ? ', ' : '、');
        let scope = '';
        if (h.states) scope = lang === 'en' ? '(' + names(h.states) + ')' : '（' + names(h.states) + '）';
        else if (h.except) scope = lang === 'en' ? '(except ' + names(h.except) + ')' : '（' + names(h.except) + '除外）';
        return { name: h[lang], scope: scope };
    }
    const holHtml = (h) => { const l = holLabel(h); return esc(l.name) + (l.scope ? ' <small class="scope">' + esc(l.scope) + '</small>' : ''); };
    const holText = (h) => { const l = holLabel(h); return l.name + (l.scope ? ' ' + l.scope : ''); };

    // ---------------------------------------------------------------
    // Lunar helpers
    // ---------------------------------------------------------------
    function cnyDate(year) {
        const s = Lunar.fromYmd(year, 1, 1).getSolar();
        return new Date(s.getYear(), s.getMonth() - 1, s.getDay());
    }
    function daysToCny(today) {
        let t = cnyDate(today.getFullYear());
        if (diffDays(t, today) < 0) t = cnyDate(today.getFullYear() + 1);
        return diffDays(t, today);
    }
    function lunarInfo(date) {
        const l = Lunar.fromDate(date);
        const m = l.getMonth();
        const mName = (m < 0 ? '閏' : '') + LUNAR_MONTH[Math.abs(m) - 1] + '月';
        const dn = l.getDay();
        return {
            l, monthName: mName, dayName: l.getDayInChinese(), dayNum: dn, monthNum: m,
            special: dn === 1 ? '初一' : dn === 15 ? '初十五' : ''
        };
    }
    // Next 初一 / 十五 within the next 2 days (including today)
    function upcomingLunarMark(from) {
        for (let i = 0; i <= 2; i++) {
            const d = addDays(from, i);
            const info = lunarInfo(d);
            if (info.special) return { offset: i, date: d, type: info.special === '初一' ? '初一' : '十五' };
        }
        return null;
    }

    // ---------------------------------------------------------------
    // State
    // ---------------------------------------------------------------
    let lang = store.get('lakjit-language', 'cn') === 'en' ? 'en' : 'cn';
    let theme = store.get('lakjit-theme', 'auto'); // auto | day | night
    let mode = 'day'; // day | month
    let viewDate = day0(new Date());
    let monthCursor = { y: viewDate.getFullYear(), m: viewDate.getMonth() };
    let todayKey = ymd(new Date());
    let busy = false;
    let flipId = 0;

    const stage = $('#stage');
    const T = () => UI[lang];

    // ---------------------------------------------------------------
    // Page builders
    // ---------------------------------------------------------------
    function holes() { return '<span class="holes" aria-hidden="true"><i></i><i></i></span>'; }

    function dayPage(date) {
        const t = T();
        const info = lunarInfo(date);
        const l = info.l;
        const hols = holidayOn(date);
        const natl = hols.some(isNational);
        const yi = trad(l.getDayYi()).join('，');
        const ji = trad(l.getDayJi()).join('，');
        const quote = lang === 'en' ? quoteFor(date, quotesEn) : quoteFor(date, QUOTES_CN);
        const zodiac = ZODIAC[l.getYearShengXiao()] || l.getYearShengXiao();
        const realToday = diffDays(date, new Date()) === 0;

        const head = lang === 'en'
            ? '<span class="ym-main">' + MONTH_EN[date.getMonth()] + '</span><span class="ym-sub">' + date.getFullYear() + '</span>'
            : '<span class="ym-main">' + (date.getMonth() + 1) + ' 月</span><span class="ym-sub">' + date.getFullYear() + ' 年</span>';
        const gz = l.getYearInGanZhi() + '年 · ' + zodiac;
        const lunarText = lang === 'en'
            ? 'Lunar ' + Math.abs(info.monthNum) + '/' + info.dayNum
            : info.monthName + info.dayName;

        const el = document.createElement('article');
        el.className = 'page day-page' + (hols.length ? ' is-holiday' : '') + (info.special ? ' is-lunar-mark' : '');
        el.dataset.date = ymd(date);
        el.innerHTML =
            '<div class="page-top">' + holes() +
            '<div class="ym">' + head + '</div><div class="ganzhi">' + esc(gz) + '</div></div>' +
            '<div class="page-body">' +
            '<div class="big-day' + (date.getDay() === 0 || natl ? ' red' : '') + '">' + pad2(date.getDate()) + '</div>' +
            '<div class="weekday-row"><span>' + WEEK[lang][date.getDay()] + '</span><span class="dot-sep">·</span>' +
            '<span class="lunar-text' + (info.special ? ' mark' : '') + '">' + esc(lunarText) + '</span></div>' +
            (hols.length ? '<div class="hol-lines">' + hols.map((h) => '<div class="hol-line"><span class="hol-seal' + (isNational(h) ? '' : ' state') + '">' + t.holidayMark + '</span><span>' + holHtml(h) + '</span></div>').join('') + '</div>' : '') +
            '<div class="ornament" aria-hidden="true"><span></span></div>' +
            '<div class="yiji">' +
            '<div class="yiji-row"><span class="badge yi">' + t.yi + '</span><span class="yiji-text">' + esc(yi) + '</span></div>' +
            '<div class="yiji-row"><span class="badge ji">' + t.ji + '</span><span class="yiji-text">' + esc(ji) + '</span></div>' +
            '</div>' +
            '<button type="button" class="quote' + (lang === 'en' ? ' en' : '') + '" data-lucky>' + esc(quote) + '</button>' +
            '<button type="button" class="lucky-btn" data-lucky><span aria-hidden="true">🎲</span> ' + t.lucky + '</button>' +
            '</div>' +
            '<div class="page-foot">' + (realToday ? esc(t.cny(daysToCny(new Date()))) : '&nbsp;') + '</div>';
        return el;
    }

    function monthPage(y, m) {
        const t = T();
        const first = new Date(y, m, 1);
        const lead = first.getDay();
        const dim = new Date(y, m + 1, 0).getDate();
        const today = new Date();
        const gzInfo = lunarInfo(new Date(y, m, 15));
        const zodiac = ZODIAC[gzInfo.l.getYearShengXiao()] || gzInfo.l.getYearShengXiao();

        const head = lang === 'en'
            ? '<span class="ym-main">' + MONTH_EN[m] + '</span><span class="ym-sub">' + y + '</span>'
            : '<span class="ym-main">' + (m + 1) + ' 月</span><span class="ym-sub">' + y + ' 年</span>';

        let cells = '';
        for (let i = 0; i < lead; i++) cells += '<span class="cell empty"></span>';
        const listed = [];
        for (let d = 1; d <= dim; d++) {
            const date = new Date(y, m, d);
            const info = lunarInfo(date);
            const hols = holidayOn(date);
            const cls = ['cell'];
            if (date.getDay() === 0 || hols.some(isNational)) cls.push('red');
            if (hols.length) cls.push('hol');
            if (info.special) cls.push('lmark');
            if (diffDays(date, today) === 0) cls.push('today');
            if (ymd(date) === ymd(viewDate)) cls.push('sel');
            const lunarLabel = info.dayNum === 1 ? (lang === 'en' ? 'L' + Math.abs(info.monthNum) + '/1' : info.monthName) : (lang === 'en' ? 'L' + info.dayNum : info.dayName);
            cells += '<button type="button" class="' + cls.join(' ') + '" data-date="' + ymd(date) + '"' +
                ' aria-label="' + ymd(date) + (hols.length ? ' ' + esc(hols.map(holText).join('; ')) : '') + '">' +
                '<span class="g">' + d + '</span><span class="lu">' + esc(lunarLabel) + '</span>' +
                (hols.length ? '<i class="hdot' + (hols.some(isNational) ? '' : ' state') + '" aria-hidden="true"></i>' : '') + '</button>';
            hols.forEach((h) => listed.push({ d, html: holHtml(h), state: !isNational(h) }));
        }
        const wk = WEEK_SHORT[lang].map((w, i) => '<span class="' + (i === 0 ? 'red' : '') + '">' + w + '</span>').join('');
        const list = listed.length
            ? listed.map((h) => '<li class="' + (h.state ? 'st' : '') + '"><b>' + h.d + '</b> ' + h.html + '</li>').join('')
            : '<li class="none">' + t.noHolidays + '</li>';

        const el = document.createElement('article');
        el.className = 'page month-page';
        el.dataset.month = y + '-' + pad2(m + 1);
        el.innerHTML =
            '<div class="page-top">' + holes() + '<div class="ym">' + head + '</div>' +
            '<div class="ganzhi">' + esc(gzInfo.l.getYearInGanZhi() + '年 · ' + zodiac) + '</div></div>' +
            '<div class="page-body month-body">' +
            '<div class="weekrow">' + wk + '</div>' +
            '<div class="grid">' + cells + '</div>' +
            '<div class="legend"><span><i class="hdot"></i>' + t.legendHol + '</span><span><i class="lsq"></i>' + t.legendLunar + '</span></div>' +
            '<ul class="hol-list">' + list + '</ul>' +
            '</div>';
        return el;
    }

    function buildSheet() {
        return mode === 'month' ? monthPage(monthCursor.y, monthCursor.m) : dayPage(viewDate);
    }

    // ---------------------------------------------------------------
    // Flip animation (tear-off calendar)
    //   dir > 0 : current sheet flips up and away, revealing the next one
    //   dir < 0 : the previous sheet flips back down over the current one
    // ---------------------------------------------------------------
    function show(dir) {
        const old = stage.firstElementChild;
        const next = buildSheet();
        if (!old || !dir || reduceMotion()) {
            flipId++; busy = false;
            stage.replaceChildren(next);
            afterRender();
            return;
        }
        const current = stage.firstElementChild;
        const myFlip = ++flipId;
        busy = true;
        let finished = false;
        const done = () => {
            if (finished || myFlip !== flipId) return;
            finished = true;
            stage.replaceChildren(next);
            next.classList.remove('flip-in', 'under');
            busy = false;
            afterRender();
        };
        if (dir > 0) {
            next.classList.add('under');
            stage.insertBefore(next, current);
            current.classList.add('flip-out');
            current.addEventListener('animationend', done, { once: true });
        } else {
            next.classList.add('flip-in');
            stage.appendChild(next);
            next.addEventListener('animationend', done, { once: true });
        }
        setTimeout(done, 900);
        afterRender(true);
    }

    function afterRender(keepSheets) {
        const m = mode === 'month';
        const t = T();
        $('#btn-view').textContent = m ? t.day : t.month;
        $('#btn-view').setAttribute('aria-pressed', String(m));
        $('#btn-lang').textContent = t.lang;
        $('#btn-theme').textContent = document.body.classList.contains('night-mode') ? t.dayMode : t.night;
        $('#btn-share').textContent = t.share;
        $('#btn-prev').textContent = m ? t.prevM : t.prev;
        $('#btn-next').textContent = m ? t.nextM : t.next;
        const isCurrent = m
            ? (monthCursor.y === new Date().getFullYear() && monthCursor.m === new Date().getMonth())
            : diffDays(viewDate, new Date()) === 0;
        const todayBtn = $('#btn-today');
        todayBtn.textContent = m ? t.thisMonth : t.today;
        todayBtn.classList.toggle('is-here', isCurrent);
        $('#lucky-title').textContent = t.luckyTitle;
        $('#lucky-again').textContent = t.again;
        $('#lucky-close').textContent = t.close;
        $('#lucky-note').textContent = t.luckyNote;
        document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
        if (!keepSheets) renderReminder();
        history.replaceState(null, '', isCurrent && !m ? location.pathname : '#' + (m ? monthCursor.y + '-' + pad2(monthCursor.m + 1) : ymd(viewDate)));
    }

    // ---------------------------------------------------------------
    // Navigation
    // ---------------------------------------------------------------
    function step(n) {
        if (busy) return;
        if (mode === 'month') {
            monthCursor = addMonths(monthCursor.y, monthCursor.m, n);
            // keep the day view in step so toggling back feels natural
            const dim = new Date(monthCursor.y, monthCursor.m + 1, 0).getDate();
            viewDate = new Date(monthCursor.y, monthCursor.m, Math.min(viewDate.getDate(), dim));
        } else {
            viewDate = addDays(viewDate, n);
            monthCursor = { y: viewDate.getFullYear(), m: viewDate.getMonth() };
        }
        show(n);
    }
    function goToday() {
        if (busy) return;
        const now = day0(new Date());
        const dir = mode === 'month'
            ? Math.sign((now.getFullYear() * 12 + now.getMonth()) - (monthCursor.y * 12 + monthCursor.m))
            : Math.sign(now - viewDate);
        viewDate = now;
        monthCursor = { y: now.getFullYear(), m: now.getMonth() };
        show(dir || 0);
    }
    function pickDate(key) {
        if (busy) return;
        const p = key.split('-').map(Number);
        viewDate = new Date(p[0], p[1] - 1, p[2]);
        monthCursor = { y: p[0], m: p[1] - 1 };
        mode = 'day';
        show(1);
    }
    function toggleView() {
        if (busy) return;
        mode = mode === 'day' ? 'month' : 'day';
        monthCursor = { y: viewDate.getFullYear(), m: viewDate.getMonth() };
        show(mode === 'month' ? 1 : -1);
    }

    // ---------------------------------------------------------------
    // Lucky numbers (4 digits, uniformly random, crypto-backed)
    // ---------------------------------------------------------------
    function randDigit() {
        const c = window.crypto || window.msCrypto;
        if (c && c.getRandomValues) {
            const buf = new Uint32Array(1);
            const limit = Math.floor(4294967296 / 10) * 10; // reject the biased tail
            do { c.getRandomValues(buf); } while (buf[0] >= limit);
            return buf[0] % 10;
        }
        return Math.floor(Math.random() * 10);
    }
    const randNumber = () => [randDigit(), randDigit(), randDigit(), randDigit()];

    const luckyEl = $('#lucky');
    const luckyRow = $('#lucky-row');
    let luckyTimers = [];
    let lastFocus = null;

    function drawLucky() {
        luckyTimers.forEach(clearInterval);
        luckyTimers = [];
        const sets = [randNumber(), randNumber()];
        luckyRow.innerHTML = sets.map((s) =>
            '<div class="lucky-num" aria-label="' + s.join(' ') + '">' +
            s.map(() => '<span class="digit spin">0</span>').join('') + '</div>').join('');
        const rows = luckyRow.querySelectorAll('.lucky-num');
        sets.forEach((digits, r) => {
            const tiles = rows[r].querySelectorAll('.digit');
            tiles.forEach((tile, i) => {
                if (reduceMotion()) { tile.textContent = digits[i]; tile.classList.remove('spin'); return; }
                const iv = setInterval(() => { tile.textContent = Math.floor(Math.random() * 10); }, 60);
                luckyTimers.push(iv);
                setTimeout(() => {
                    clearInterval(iv);
                    tile.textContent = digits[i];
                    tile.classList.remove('spin');
                }, 600 + r * 300 + i * 220);
            });
        });
    }
    function openLucky() {
        lastFocus = document.activeElement;
        luckyEl.hidden = false;
        drawLucky();
        $('#lucky-again').focus();
    }
    function closeLucky() {
        luckyTimers.forEach(clearInterval);
        luckyEl.hidden = true;
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    // ---------------------------------------------------------------
    // 初一 / 十五 reminder banner (today, tomorrow, or in 2 days)
    // ---------------------------------------------------------------
    let reminderKey = '';
    function renderReminder() {
        const box = $('#reminder');
        const mark = upcomingLunarMark(new Date());
        if (!mark) { box.hidden = true; reminderKey = ''; return; }
        reminderKey = 'lakjit-reminder-' + ymd(mark.date) + '-' + mark.offset;
        if (store.get(reminderKey, '')) { box.hidden = true; return; }
        $('#reminder-text').textContent = T().reminder(mark.offset, mark.type === '十五' ? '十五' : '初一');
        box.classList.toggle('today', mark.offset === 0);
        box.hidden = false;
    }
    $('#reminder-close').addEventListener('click', () => {
        if (reminderKey) store.set(reminderKey, '1');
        $('#reminder').hidden = true;
    });

    // ---------------------------------------------------------------
    // Theme & language
    // ---------------------------------------------------------------
    function isNightNow() { const h = new Date().getHours(); return h >= 20 || h < 7; }
    function applyTheme() {
        const night = theme === 'night' || (theme === 'auto' && isNightNow());
        document.body.classList.toggle('night-mode', night);
        const meta = $('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', night ? '#1b1410' : '#7a1f1a');
        $('#btn-theme').textContent = night ? T().dayMode : T().night;
    }

    // ---------------------------------------------------------------
    // Share as image (4:5)
    // ---------------------------------------------------------------
    async function share() {
        const sheet = stage.lastElementChild;
        if (!sheet || typeof html2canvas !== 'function') return;
        const host = document.createElement('div');
        host.className = 'share-host' + (document.body.classList.contains('night-mode') ? ' night-mode' : '');
        const clone = sheet.cloneNode(true);
        clone.className = sheet.className.replace(/\b(flip-out|flip-in|under)\b/g, '').trim();
        clone.querySelectorAll('.lucky-btn, .page-foot').forEach((n) => n.remove());
        host.appendChild(clone);
        document.body.appendChild(host);
        try {
            const canvas = await html2canvas(host, { scale: 2, backgroundColor: null, logging: false, useCORS: true });
            const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
            const name = 'Lakjit-' + (sheet.dataset.date || sheet.dataset.month) + '.png';
            const file = new File([blob], name, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                try { await navigator.share({ files: [file], title: 'Lakjit 曆日' }); return; }
                catch (e) { if (e && e.name === 'AbortError') return; }
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) {
            console.error('Share failed', e);
            alert(T().shareFail);
        } finally {
            host.remove();
        }
    }

    // ---------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------
    $('#btn-prev').addEventListener('click', () => step(-1));
    $('#btn-next').addEventListener('click', () => step(1));
    $('#btn-today').addEventListener('click', goToday);
    $('#btn-view').addEventListener('click', toggleView);
    $('#btn-share').addEventListener('click', share);
    $('#btn-lang').addEventListener('click', () => {
        lang = lang === 'cn' ? 'en' : 'cn';
        store.set('lakjit-language', lang);
        show(0);
    });
    $('#btn-theme').addEventListener('click', () => {
        const night = document.body.classList.contains('night-mode');
        theme = night ? 'day' : 'night';
        store.set('lakjit-theme', theme);
        applyTheme();
    });
    $('#lucky-again').addEventListener('click', drawLucky);
    $('#lucky-close').addEventListener('click', closeLucky);
    luckyEl.addEventListener('click', (e) => { if (e.target === luckyEl) closeLucky(); });

    stage.addEventListener('click', (e) => {
        if (e.target.closest('[data-lucky]')) { openLucky(); return; }
        const cell = e.target.closest('.cell[data-date]');
        if (cell) pickDate(cell.dataset.date);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !luckyEl.hidden) { closeLucky(); return; }
        if (!luckyEl.hidden || e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
        if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
    });

    // Swipe left / right to change day or month
    let tx = 0, ty = 0, tracking = false;
    stage.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) { tracking = false; return; }
        tracking = true; tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
        if (!tracking) return;
        tracking = false;
        const t = e.changedTouches[0];
        const dx = t.clientX - tx, dy = t.clientY - ty;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });

    // Keep "today" fresh: roll over at midnight, re-check theme and reminder
    function tick() {
        const key = ymd(new Date());
        if (key !== todayKey) {
            const followed = ymd(viewDate) === todayKey;
            todayKey = key;
            if (followed) { viewDate = day0(new Date()); monthCursor = { y: viewDate.getFullYear(), m: viewDate.getMonth() }; }
            show(0);
        }
        if (theme === 'auto') applyTheme();
        renderReminder();
    }
    setInterval(tick, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

    // ---------------------------------------------------------------
    // Boot
    // ---------------------------------------------------------------
    function readHash() {
        const h = location.hash.slice(1);
        let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(h);
        if (m) { viewDate = new Date(+m[1], +m[2] - 1, +m[3]); monthCursor = { y: viewDate.getFullYear(), m: viewDate.getMonth() }; return; }
        m = /^(\d{4})-(\d{2})$/.exec(h);
        if (m) { mode = 'month'; monthCursor = { y: +m[1], m: +m[2] - 1 }; viewDate = new Date(+m[1], +m[2] - 1, 1); }
    }
    function boot() {
        readHash();
        applyTheme();
        show(0);
        renderReminder();
        // Optional data files; the page works without them
        fetch('static/quotes.json').then((r) => r.json()).then((d) => {
            if (d && Array.isArray(d.quotes) && d.quotes.length) { quotesEn = d.quotes; if (lang === 'en') show(0); }
        }).catch(() => { });
        fetch('static/holidays.json').then((r) => r.json()).then((d) => {
            extraHolidays = d || {};
            Object.keys(holidayCache).forEach((k) => delete holidayCache[k]);
            show(0);
        }).catch(() => { });
    }
    boot();
})();
