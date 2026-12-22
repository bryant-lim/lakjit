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

    const ZODIAC_EN = { '鼠': 'Rat', '牛': 'Ox', '虎': 'Tiger', '兔': 'Rabbit', '龍': 'Dragon', '蛇': 'Snake', '馬': 'Horse', '羊': 'Goat', '猴': 'Monkey', '雞': 'Rooster', '狗': 'Dog', '豬': 'Pig' };

    const UI = {
        cn: {
            month: '月曆', day: '日曆', lang: '切換語言 / Switch to English', night: '切換夜間模式', dayMode: '切換日間模式', share: '分享',
            prev: '‹ 前一日', next: '後一日 ›', today: '回到今天',
            prevM: '‹ 上月', nextM: '下月 ›', thisMonth: '本月',
            yi: '適合', ji: '小心', lucky: '點擊求幸運號碼', luckyTitle: '幸運號碼', again: '再來一次', close: '關閉',
            luckyNote: '隨機產生，僅供娛樂參考', holiday: '公假', holidayMark: '假',
            legendHol: '公假', legendLunar: '初一 / 十五', legendTerm: '冬至', termMark: '節', noHolidays: '本月沒有公假',
            cny: (n) => n === 0 ? '今日農曆新年' : '距離農曆新年還有 <b class="cny-num">' + n + '</b> 天',
            reminder: (off, type) => off === 0 ? '今日是' + type + (type === '冬至' ? '' : '，記得拜拜') : off === 1 ? '提醒：明天是' + type : '提醒：2天後是' + type,
            reminderWhen: (off, type) => off === 0 ? '今日是' + type : off === 1 ? '明天是' + type : '2天後是' + type,
            reminderBoth: (parts) => '提醒：' + parts.join('；'),
            packet: { title: '新年快樂', hint: '點擊拆紅包', note: '兩組幸運號碼，隨機產生，僅供娛樂參考', done: '收下紅包' },
            festive: {
                newyear: (z) => ({
                    title: '新年快樂', lines: [z + '年行大運', z + '年大吉'],
                    text: '祝您和家人身體健康、萬事如意。'
                }),
                eve: (z) => ({
                    title: '除夕夜', lines: ['闔家團圓'],
                    text: '忙了一整年，今晚放下工作和手機，回到家人身邊，圍著熱騰騰的團圓飯聊聊這一年。有家人在，就是最好的年。'
                })
            },
            festiveBanner: {
                newyear: (z) => '新年快樂！' + z + '年行大運、' + z + '年大吉',
                eve: () => '今晚除夕，回家和家人吃團圓飯吧'
            },
            card: '早安卡', cardTitle: '早安卡', cardNext: '換一張', cardPhrase: '換一句', cardShare: '分享', cardSave: '儲存圖片',
            cardHint: '長按圖片，可儲存或分享', cardAlt: '早安卡', cardFail: '無法產生圖片，請再試一次。',
            shareFail: '無法產生圖片，請再試一次。', hint: '輕觸上方文字也可以',
            ym: (y, m) => y + ' 年 ' + (m + 1) + ' 月'
        },
        en: {
            month: 'Month', day: 'Day', lang: 'Switch to 中文', night: 'Switch to night mode', dayMode: 'Switch to day mode', share: 'Share',
            prev: '‹ Prev', next: 'Next ›', today: 'Today',
            prevM: '‹ Prev', nextM: 'Next ›', thisMonth: 'This month',
            yi: 'Do', ji: 'No', lucky: 'Lucky numbers', luckyTitle: 'Lucky Numbers', again: 'Again', close: 'Close',
            luckyNote: 'Randomly generated, for fun only', holiday: 'Holiday', holidayMark: 'PH',
            legendHol: 'Public holiday', legendLunar: 'Lunar 1st / 15th', legendTerm: 'Winter Solstice', termMark: '節', noHolidays: 'No public holidays this month',
            cny: (n) => n === 0 ? 'Happy Chinese New Year!' : 'Chinese New Year in <b class="cny-num">' + n + '</b> days',
            reminder: (off, type) => {
                const t = type === '農曆新年初一' ? 'Lunar New Year' : type === '冬至' ? 'Winter Solstice' : type === '初一' ? 'Lunar 1st' : 'Lunar 15th';
                return off === 0 ? 'Today is ' + t + (type === '冬至' ? '' : ' — time to pray') : off === 1 ? 'Reminder: tomorrow is ' + t : 'Reminder: ' + t + ' in 2 days';
            },
            reminderWhen: (off, type) => {
                const t = type === '冬至' ? 'Winter Solstice' : type === '十五' ? 'Lunar 15th' : type === '農曆新年初一' ? 'Lunar New Year' : 'Lunar 1st';
                return off === 0 ? 'today is ' + t : off === 1 ? 'tomorrow is ' + t : t + ' in 2 days';
            },
            reminderBoth: (parts) => 'Reminder: ' + parts.join('; '),
            packet: { title: 'Happy New Year', hint: 'Tap to open', note: 'Two lucky numbers, random, for fun only', done: 'Collect' },
            festive: {
                newyear: (z) => ({
                    title: 'Happy Lunar New Year', lines: ['Year of the ' + ZODIAC_EN[z] + ' · ' + z + '年行大運'],
                    text: 'Wishing you and your family good health and prosperity.'
                }),
                eve: (z) => ({
                    title: "New Year's Eve", lines: ['Family reunion'],
                    text: 'Put work and phone aside tonight and be with your family. Share a warm reunion dinner and talk about the year gone by. Being together is the best part of the new year.'
                })
            },
            festiveBanner: {
                newyear: (z) => 'Happy Lunar New Year! Year of the ' + ZODIAC_EN[z],
                eve: () => 'Tonight is reunion dinner — be with your family'
            },
            card: 'Greeting', cardTitle: 'Good morning', cardNext: 'Next photo', cardPhrase: 'Next wish', cardShare: 'Share', cardSave: 'Save image',
            cardHint: 'Press and hold the picture to save or share', cardAlt: 'Good-morning card', cardFail: 'Could not create the image. Please try again.',
            shareFail: 'Could not create the image. Please try again.', hint: '',
            ym: (y, m) => MONTH_EN[m] + ' ' + y
        }
    };

    // Yi / Ji: the lunar library returns formal Simplified terms. Show them as
    // plain, everyday Traditional Chinese instead (unknown terms fall back as-is).
    const CASUAL = {
        '入宅': '搬新家', '移徙': '搬家', '出行': '出門遠行', '进人口': '添家人', '修造': '裝修', '动土': '動工',
        '起基': '打地基', '上梁': '上樑', '安门': '裝大門', '造仓': '蓋倉庫', '补垣': '修圍牆', '塞穴': '補洞',
        '造畜稠': '蓋牲口棚', '教牛马': '訓練牛馬', '订盟': '訂婚', '纳采': '提親', '造车器': '做車具',
        '祭祀': '拜拜', '祈福': '求平安', '安香': '安神位', '开市': '開張', '交易': '做買賣', '立券': '簽合約',
        '会亲友': '探親訪友', '安机械': '裝機器', '栽种': '種花種菜', '纳畜': '養牲畜', '盖屋': '蓋房子',
        '安床': '擺新床', '开光': '開光', '竖柱': '立柱', '造桥': '造橋', '移柩': '遷靈柩', '入殓': '入殮',
        '启钻': '起棺', '修坟': '修墳', '立碑': '立墓碑', '安葬': '下葬', '纳财': '收財', '开池': '挖池塘',
        '嫁娶': '結婚', '取渔': '捕魚', '解除': '清舊運', '修饰垣墙': '粉刷圍牆', '平治道涂': '修路',
        '馀事勿取': '其他事免了', '求嗣': '求子', '牧养': '養牲畜', '开厕': '蓋廁所', '破屋': '拆房子',
        '坏垣': '拆圍牆', '出火': '移灶火', '拆卸': '拆東西', '破土': '破土', '除服': '脫孝', '成服': '穿孝',
        '裁衣': '做新衣', '针灸': '針灸', '沐浴': '沖涼', '塑绘': '塑像彩繪', '定磉': '打柱基', '放水': '放水',
        '理发': '剪頭髮', '伐木': '砍樹', '谢土': '謝土', '畋猎': '打獵', '掘井': '挖井', '斋醮': '做法事',
        '捕捉': '捉捕', '入学': '開學', '治病': '看病', '安碓磑': '安石磨', '问名': '問名', '挂匾': '掛招牌',
        '置产': '買房置產', '整手足甲': '剪指甲', '开仓': '開倉', '出货财': '出貨收款', '结网': '織網',
        '雇佣': '請人幫忙', '合帐': '做帳', '经络': '調理經絡', '作梁': '做屋樑', '作灶': '砌灶', '冠笄': '成年禮',
        '求医': '看醫生', '开生坟': '預建墓', '合寿木': '做壽木', '扫舍': '大掃除', '筑堤': '築堤', '架马': '架屋樑',
        '诸事不宜': '凡事低調', '开柱眼': '開柱孔', '纳婿': '招贅', '赴任': '上任', '造庙': '建廟', '修门': '修門',
        '断蚁': '除白蟻', '习艺': '學手藝', '开渠': '挖水渠', '造船': '造船', '割蜜': '採蜜', '归岫': '趕牲畜回欄',
        '雕刻': '雕刻', '普渡': '普渡', '合脊': '蓋屋頂', '归宁': '回娘家', '分居': '分家', '酬神': '還神',
        '行丧': '出殯', '探病': '探病', '无': '沒有特別', '词讼': '打官司', '乘船': '坐船'
    };
    // Everyday things come first, so the three shown are the ones people care about.
    const PRIORITY = ['嫁娶', '订盟', '纳采', '入宅', '移徙', '开市', '交易', '立券', '出行', '动土', '修造', '安床',
        '祭祀', '祈福', '求嗣', '入学', '求医', '治病', '理发', '沐浴', '栽种', '会亲友', '纳财', '扫舍', '安葬', '破土'];
    const rank = (t) => { const i = PRIORITY.indexOf(t); return i < 0 ? 999 : i; };
    const trad = (items) => items.map((t, i) => [t, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
        .slice(0, 3).map((x) => CASUAL[x[0]] || x[0]);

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

    // Solar terms worth marking. Computed from the lunar library, so no yearly list to maintain.
    // To mark another term, add it here (the key is the Chinese name the library returns).
    const TERMS = { '冬至': { cn: '冬至', en: 'Winter Solstice' } };
    function termOn(date) {
        const k = Lunar.fromDate(date).getJieQi();
        return TERMS[k] ? { key: k, label: TERMS[k][lang] } : null;
    }

    // ---------------------------------------------------------------
    // Lunar helpers
    // ---------------------------------------------------------------
    function cnyDate(year) {
        const s = Lunar.fromYmd(year, 1, 1).getSolar();
        return new Date(s.getYear(), s.getMonth() - 1, s.getDay());
    }
    // Days until the next lunar new year, and that year's zodiac animal
    const ZODIAC_EMOJI = { '鼠': '🐭', '牛': '🐮', '虎': '🐯', '兔': '🐰', '龙': '🐲', '蛇': '🐍', '马': '🐴', '羊': '🐐', '猴': '🐵', '鸡': '🐔', '狗': '🐶', '猪': '🐷' };
    function nextCny(today) {
        let y = today.getFullYear();
        let t = cnyDate(y);
        if (diffDays(t, today) < 0) { y += 1; t = cnyDate(y); }
        const animal = Lunar.fromYmd(y, 1, 1).getYearShengXiao();
        return { days: diffDays(t, today), emoji: ZODIAC_EMOJI[animal] || '🏮' };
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
    // Lunar new year days, computed from the lunar calendar (never hardcoded):
    //   'newyear' = 正月初一, 'eve' = 除夕 (the day before 正月初一, 29th or 30th of 臘月).
    // Returns null on other days. `zodiac` is the animal of the NEW lunar year.
    function festiveDay(date) {
        const l = Lunar.fromDate(date);
        if (l.getMonth() === 1 && l.getDay() === 1) return { type: 'newyear', zodiac: zodiacOf(l) };
        const next = Lunar.fromDate(addDays(date, 1));
        if (next.getMonth() === 1 && next.getDay() === 1) return { type: 'eve', zodiac: zodiacOf(next) };
        return null;
    }
    function zodiacOf(l) { return ZODIAC[l.getYearShengXiao()] || l.getYearShengXiao(); }

    // Next 初一 / 十五 within the next 2 days (including today)
    function upcomingLunarMark(from) {
        for (let i = 0; i <= 2; i++) {
            const d = addDays(from, i);
            const info = lunarInfo(d);
            if (info.special) return { offset: i, date: d, type: info.special === '初一' ? '初一' : '十五' };
        }
        return null;
    }
    // Next marked solar term (冬至) within the next 2 days (including today). Shown alongside 初一 / 十五,
    // because the two can fall on neighbouring days (in 2026: 冬至 on the 22nd, 十五 on the 23rd).
    function upcomingTerm(from) {
        for (let i = 0; i <= 2; i++) {
            const d = addDays(from, i), term = termOn(d);
            if (term) return { offset: i, date: d, key: term.key };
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
        const term = termOn(date);
        const natl = hols.some(isNational);
        const yi = trad(l.getDayYi()).join('、');
        const ji = trad(l.getDayJi()).join('、');
        const quote = lang === 'en' ? quoteFor(date, quotesEn) : quoteFor(date, QUOTES_CN);
        const zodiac = ZODIAC[l.getYearShengXiao()] || l.getYearShengXiao();
        const realToday = diffDays(date, new Date()) === 0;
        const fest = festiveDay(date);
        let quoteHtml = '<button type="button" class="quote' + (lang === 'en' ? ' en' : '') + '" data-lucky>' + esc(quote) + '</button>';
        if (fest) {
            const f = t.festive[fest.type](fest.zodiac);
            quoteHtml = '<section class="festive ' + fest.type + '" data-lucky aria-label="' + esc(f.title) + '">' +
                '<div class="festive-title">' + esc(f.title) + '</div>' +
                f.lines.map((x) => '<div class="festive-line">' + esc(x) + '</div>').join('') +
                '<p class="festive-text">' + esc(f.text) + '</p></section>';
        }

        const head = lang === 'en'
            ? '<span class="ym-main">' + MONTH_EN[date.getMonth()] + '</span><span class="ym-sub">' + date.getFullYear() + '</span>'
            : '<span class="ym-main">' + (date.getMonth() + 1) + ' 月</span><span class="ym-sub">' + date.getFullYear() + ' 年</span>';
        const gz = l.getYearInGanZhi() + '年 · ' + zodiac;
        const lunarText = lang === 'en'
            ? 'Lunar ' + Math.abs(info.monthNum) + '/' + info.dayNum
            : info.monthName + info.dayName;

        const el = document.createElement('article');
        el.className = 'page day-page' + (hols.length ? ' is-holiday' : '') + (term ? ' is-term' : '') + (info.special ? ' is-lunar-mark' : '') + (fest ? ' festive-day' : '');
        el.dataset.date = ymd(date);
        el.innerHTML =
            '<div class="page-top">' + holes() +
            '<div class="ym">' + head + '</div><div class="ganzhi">' + esc(gz) + '</div></div>' +
            '<div class="page-body">' +
            '<div class="big-day' + (date.getDay() === 0 || natl ? ' red' : '') + '">' + pad2(date.getDate()) + '</div>' +
            '<div class="weekday-row"><span>' + WEEK[lang][date.getDay()] + '</span><span class="dot-sep">·</span>' +
            '<span class="lunar-text' + (info.special ? ' mark' : '') + '">' + esc(lunarText) + '</span></div>' +
            (hols.length || term ? '<div class="hol-lines">' + hols.map((h) => '<div class="hol-line"><span class="hol-seal' + (isNational(h) ? '' : ' state') + '">' + t.holidayMark + '</span><span>' + holHtml(h) + '</span></div>').join('') +
                (term ? '<div class="hol-line term-line"><span class="hol-seal term">' + t.termMark + '</span><span>' + esc(term.label) + '</span></div>' : '') + '</div>' : '') +
            '<div class="ornament" aria-hidden="true"><span></span></div>' +
            '<div class="yiji">' +
            '<div class="yiji-row"><span class="badge yi">' + t.yi + '</span><span class="yiji-text">' + esc(yi) + '</span></div>' +
            '<div class="yiji-row"><span class="badge ji">' + t.ji + '</span><span class="yiji-text">' + esc(ji) + '</span></div>' +
            '</div>' +
            quoteHtml +
            '<button type="button" class="lucky-btn" data-lucky><span aria-hidden="true">🎲</span> ' + t.lucky + '</button>' +
            '</div>' +
            '<div class="page-foot">' + (realToday && !fest && !isNewYearPeriod(date) ? (function () { const c = nextCny(new Date()); return '<span class="cny-animal" aria-hidden="true">' + c.emoji + '</span><span>' + t.cny(c.days) + '</span>'; })() : '&nbsp;') + '</div>';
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
            const term = termOn(date);
            const cls = ['cell'];
            if (date.getDay() === 0 || hols.some(isNational)) cls.push('red');
            if (hols.length) cls.push('hol');
            if (info.special) cls.push('lmark');
            if (term) cls.push('term');
            if (diffDays(date, today) === 0) cls.push('today');
            if (ymd(date) === ymd(viewDate)) cls.push('sel');
            let lunarLabel = info.dayNum === 1 ? (lang === 'en' ? 'L' + Math.abs(info.monthNum) + '/1' : info.monthName) : (lang === 'en' ? 'L' + info.dayNum : info.dayName);
            if (term && lang !== 'en' && !info.special) lunarLabel = term.label; // the day's own name instead of its lunar date
            cells += '<button type="button" class="' + cls.join(' ') + '" data-date="' + ymd(date) + '"' +
                ' aria-label="' + ymd(date) + (hols.length ? ' ' + esc(hols.map(holText).join('; ')) : '') + (term ? ' ' + esc(term.label) : '') + '">' +
                '<span class="g">' + d + '</span><span class="lu">' + esc(lunarLabel) + '</span>' +
                (hols.length ? '<i class="hdot' + (hols.some(isNational) ? '' : ' state') + '" aria-hidden="true"></i>' : '') +
                (term ? '<i class="tdot" aria-hidden="true"></i>' : '') + '</button>';
            hols.forEach((h) => listed.push({ d, html: holHtml(h), state: !isNational(h) }));
            if (term) listed.push({ d, html: esc(term.label), term: true });
        }
        const wk = WEEK_SHORT[lang].map((w, i) => '<span class="' + (i === 0 ? 'red' : '') + '">' + w + '</span>').join('');
        const list = listed.length
            ? listed.map((h) => '<li class="' + (h.state ? 'st' : h.term ? 'tm' : '') + '"><b>' + h.d + '</b> ' + h.html + '</li>').join('')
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
            '<div class="legend"><span><i class="hdot"></i>' + t.legendHol + '</span><span><i class="lsq"></i>' + t.legendLunar + '</span><span><i class="tdot"></i>' + t.legendTerm + '</span></div>' +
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

    // Event days add rows (holiday seals, solar term, festive text). On short screens such as
    // iPhone Chrome with its bottom bars, the content can overflow and clip the lucky button,
    // so step through tighter layouts until it all fits.
    function fitSheets() {
        stage.querySelectorAll('.page').forEach((pg) => {
            const body = pg.querySelector('.page-body');
            if (!body) return;
            pg.classList.remove('tight', 'tighter');
            const over = () => body.scrollHeight - body.clientHeight > 1;
            if (over()) { pg.classList.add('tight'); if (over()) pg.classList.add('tighter'); }
        });
    }
    // The stage changes height with the window, the browser bars and the reminder banner
    if (window.ResizeObserver) new ResizeObserver(fitSheets).observe(stage);
    else window.addEventListener('resize', fitSheets);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSheets);

    function afterRender(keepSheets) {
        const m = mode === 'month';
        const t = T();
        $('#btn-view').textContent = m ? t.day : t.month;
        $('#btn-view').setAttribute('aria-pressed', String(m));
        setToolIcons();
        $('#btn-share').textContent = t.share;
        { const cb = $('#btn-card'); cb.innerHTML = ICON.card; cb.title = t.card; cb.setAttribute('aria-label', t.card); }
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
        renderRemind();
        fitSheets(); // after the banner, which takes height from the page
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

    function drawLucky() { drawInto(luckyRow); }
    function drawInto(luckyRow) {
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
    // 初一–初三 (lunar month 1, days 1-3): red packet on every load
    const packetEl = $('#packet');
    function isNewYearPeriod(d) { const l = Lunar.fromDate(d); return l.getMonth() === 1 && l.getDay() <= 3; }
    function setupPacket() {
        if (!isNewYearPeriod(new Date())) return;
        const p = T().packet;
        $('#packet-title').textContent = p.title;
        $('#packet-hint').textContent = p.hint;
        $('#packet-note').textContent = p.note;
        $('#packet-done').textContent = p.done;
        packetEl.hidden = false;
        document.body.classList.add('packet-open');
        $('#packet-open').focus();
    }
    $('#packet-open').addEventListener('click', () => {
        $('#packet-stage').classList.add('opened');
        $('#packet-open').hidden = true;
        $('#packet-hint').hidden = true;
        $('#packet-reveal').hidden = false;
        drawInto($('#packet-row'));
        $('#packet-done').focus();
    });
    $('#packet-done').addEventListener('click', () => {
        luckyTimers.forEach(clearInterval);
        packetEl.hidden = true;
        document.body.classList.remove('packet-open');
    });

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
        const now = new Date();
        const fest = festiveDay(now);
        if (fest) {
            reminderKey = 'lakjit-reminder-' + fest.type + '-' + ymd(now);
            if (store.get(reminderKey, '')) { box.hidden = true; return; }
            $('#reminder-text').textContent = T().festiveBanner[fest.type](fest.zodiac);
            box.classList.add('today');
            box.hidden = false;
            return;
        }
        const mark = upcomingLunarMark(now);
        const term = upcomingTerm(now);
        if (!mark && !term) { box.hidden = true; reminderKey = ''; return; }
        const markType = mark ? (mark.type === '十五' ? '十五' : Lunar.fromDate(mark.date).getMonth() === 1 ? '農曆新年初一' : '初一') : '';
        const keys = [];
        if (mark) keys.push(ymd(mark.date) + '-' + mark.offset);
        if (term) keys.push(ymd(term.date) + '-' + term.offset);
        reminderKey = 'lakjit-reminder-' + keys.join('+');
        if (store.get(reminderKey, '')) { box.hidden = true; return; }
        const t = T();
        $('#reminder-text').textContent = mark && term
            ? t.reminderBoth([{ o: term.offset, x: t.reminderWhen(term.offset, term.key) }, { o: mark.offset, x: t.reminderWhen(mark.offset, markType) }].sort((a, b) => a.o - b.o).map((i) => i.x))
            : mark ? t.reminder(mark.offset, markType) : t.reminder(term.offset, term.key);
        box.classList.toggle('today', (mark && mark.offset === 0) || (term && term.offset === 0));
        box.hidden = false;
    }
    $('#reminder-close').addEventListener('click', () => {
        if (reminderKey) store.set(reminderKey, '1');
        $('#reminder').hidden = true;
    });

    // ---------------------------------------------------------------
    // Toolbar icons (language / theme)
    // ---------------------------------------------------------------
    const ICON = {
        globe: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.6-4-9s1.4-6.5 4-9z"/></svg>',
        moon: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
        bell: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/></svg>',
        bellOn: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/></svg>',
        card: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 7v3M4.6 10.6l1.8 1.8M19.4 10.6l-1.8 1.8"/></svg>',
        sun: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>'
    };
    function setToolIcons() {
        const night = document.body.classList.contains('night-mode');
        const lb = $('#btn-lang'), tb = $('#btn-theme');
        lb.innerHTML = ICON.globe; lb.title = lb.ariaLabel = T().lang;
        tb.innerHTML = night ? ICON.sun : ICON.moon; tb.title = tb.ariaLabel = night ? T().dayMode : T().night;
    }

    // ---------------------------------------------------------------
    // Theme & language
    // ---------------------------------------------------------------
    function isNightNow() { const h = new Date().getHours(); return h >= 20 || h < 7; }
    function applyTheme() {
        const night = theme === 'night' || (theme === 'auto' && isNightNow());
        document.body.classList.toggle('night-mode', night);
        const meta = $('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', night ? '#1b1410' : '#7a1f1a');
        setToolIcons();
    }

    // ---------------------------------------------------------------
    // Share as image: the sheet as shown on screen (minus the lucky button), on the same desk background
    // ---------------------------------------------------------------
    // html2canvas can't draw the body's stripes or the sheet's soft shadow, so paint the same desk by hand
    function paintDesk(w, h, k, host, sheet) {
        const css = getComputedStyle(host), v = (n) => css.getPropertyValue(n).trim();
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d');
        g.fillStyle = v('--desk'); g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(120, 85, 40, .045)'; g.lineWidth = 2 * k;
        g.beginPath();
        for (let x = 0; x < w + h; x += 6 * k * Math.SQRT2) { g.moveTo(x, 0); g.lineTo(x - h, h); }
        g.stroke();
        g.save();
        g.translate(w / 2, h * .3); g.scale(w * .7071, h * .99);
        const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        glow.addColorStop(0, 'rgba(255, 255, 255, .25)'); glow.addColorStop(.6, 'rgba(255, 255, 255, 0)');
        g.fillStyle = glow; g.fillRect(-1, -1, 2, 2);
        g.restore();
        const slab = (dy) => {
            const x = sheet.offsetLeft * k, y = (sheet.offsetTop + dy) * k, sw = sheet.offsetWidth * k, sh = sheet.offsetHeight * k, r = 10 * k;
            g.beginPath();
            g.moveTo(x + r, y); g.arcTo(x + sw, y, x + sw, y + sh, r); g.arcTo(x + sw, y + sh, x, y + sh, r);
            g.arcTo(x, y + sh, x, y, r); g.arcTo(x, y, x + sw, y, r); g.closePath(); g.fill();
        };
        g.fillStyle = v('--gold-soft');
        g.shadowColor = v('--shadow'); g.shadowBlur = 22 * k; g.shadowOffsetY = 10 * k;
        slab(0);
        g.shadowColor = 'transparent';
        slab(2);
        return c;
    }

    async function share() {
        const sheet = stage.lastElementChild;
        if (!sheet || typeof html2canvas !== 'function') return;
        const host = document.createElement('div');
        host.className = 'share-host' + (document.body.classList.contains('night-mode') ? ' night-mode' : '');
        const clone = sheet.cloneNode(true);
        clone.className = sheet.className.replace(/\b(flip-out|flip-in|under)\b/g, '').trim();
        clone.querySelectorAll('.lucky-btn').forEach((n) => n.remove()); // a button does nothing in a picture
        // offsetWidth/Height ignore the flip transform, so the copy keeps the on-screen size and layout
        clone.style.width = sheet.offsetWidth + 'px';
        clone.style.height = sheet.offsetHeight + 'px';
        host.appendChild(clone);
        const mark = document.createElement('div');
        mark.className = 'share-mark';
        mark.textContent = 'lakjit.my';
        host.appendChild(mark);
        document.body.appendChild(host);
        // The month list scrolls on screen; a picture can't, so let the sheet grow to show all of it
        const body = clone.querySelector('.page-body');
        const hidden = body ? body.scrollHeight - body.clientHeight : 0;
        if (hidden > 0) clone.style.height = sheet.offsetHeight + hidden + 'px';
        try {
            const scale = 3;
            const shot = await html2canvas(host, { scale, backgroundColor: null, logging: false, useCORS: true });
            const canvas = paintDesk(shot.width, shot.height, scale, host, clone);
            canvas.getContext('2d').drawImage(shot, 0, 0);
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
        syncPushLang();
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
        if (e.key === 'Escape' && !$('#ioshint').hidden) { $('#ioshint').hidden = true; return; }
        if (e.key === 'Escape' && !remindEl.hidden) { closeRemind(); return; }
        if (e.key === 'Escape' && !luckyEl.hidden) { closeLucky(); return; }
        if (!luckyEl.hidden || !remindEl.hidden || !$('#card').hidden || e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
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

    // ---------------------------------------------------------------
    // Push reminders (初一 / 十五, sent 2 days ahead) + install guide
    // ---------------------------------------------------------------
    const R = {
        cn: {
            btn: '提醒設定', title: '初一・十五・冬至 提醒',
            desc: '初一、十五和冬至的前2天，手機會通知你。',
            label: '提前2天通知我', on: '已開啟', off: '已關閉',
            sOn: '已開啟。初一、十五和冬至的前2天，早上8點左右會通知你。',
            sTest: '已開啟，剛發了一則測試通知給你。沒看到的話，請到手機「設定」檢查通知。',
            sOff: '提醒已關閉，不會再收到通知。',
            sBlocked: '通知被關閉了。請到手機「設定」裡，允許曆日傳送通知，再回來開啟。',
            sNoIos: '⚠ 目前打不開提醒：iPhone 的瀏覽器（Safari、Chrome 都一樣）不能直接收通知。請先把曆日「加到主畫面」，再從主畫面的圖示打開，才能開啟提醒。請照下面的步驟做。',
            sNoSupport: '這個瀏覽器不支援通知。請改用 Chrome 或 Safari。',
            sNoServer: '提醒功能暫時還沒有準備好，請稍後再試。',
            sFail: '開啟失敗，請檢查網路後再試一次。',
            sWorking: '請稍候⋯⋯',
            guide: '如何加到主畫面',
            iosTitle: 'iPhone（Safari 或 Chrome）', androidTitle: 'Android（Chrome）',
            ios: ['用 Safari 或 Chrome 打開本頁（不要用 LINE 或 Facebook 裡面的網頁）', 'Safari：點下方網址列左邊的「≡」，再點「分享」（舊版：直接點下方的「分享」⬆ 按鈕）。Chrome：點下方網址列最左邊的「分享」⬆ 按鈕（新版 Chrome 的位置；舊版在最右邊）', '往下滑，點「＋ 加到主畫面」，再點「加入」', '回到手機桌面，點「曆日」圖示打開（一定要從這個圖示打開）', '點上方的鈴鐺，打開提醒'],
            android: ['用 Chrome 打開本頁', '點右上角的「⋮」選單', '點「安裝應用程式」或「加到主畫面」', '打開後，點上方的鈴鐺，打開提醒'],
            installed: '你已經在使用主畫面版本。', close: '關閉',
            install: '📲 一鍵加到手機主畫面', iosHintTitle: '跟著做就好', iosGot: '知道了',
            iosSteps: (chrome) => chrome ? ['點螢幕下方網址列最左邊的「分享」按鈕 ⬆（方框加箭頭）。找不到的話，看一下網址列最右邊', '往下滑，點「＋ 加到主畫面」，再點「加入」'] : ['點螢幕下方網址列左邊的「≡」按鈕', '點「分享」', '往下滑，點「＋ 加到主畫面」，再點「加入」（舊版 Safari：直接點下方的「分享」⬆ 按鈕）'],
            installed2: '✓ 已安裝，正在使用主畫面版本'
        },
        en: {
            btn: 'Reminder settings', title: '初一 · 十五 · 冬至 Reminders',
            desc: 'Get a notification 2 days before 初一, 十五 and Winter Solstice (冬至).',
            label: 'Notify me 2 days ahead', on: 'On', off: 'Off',
            sOn: 'On. You will be notified around 8 AM, 2 days before 初一, 十五 and 冬至.',
            sTest: 'On. We just sent you a test notification. If you don’t see it, check notifications in your phone Settings.',
            sOff: 'Reminders are off. No more notifications.',
            sBlocked: 'Notifications are blocked. Allow them for Lakjit in your phone Settings, then come back and turn this on.',
            sNoIos: '⚠ Reminders cannot be turned on here: iPhone browsers (Safari and Chrome alike) cannot receive notifications. Add Lakjit to your Home Screen first, then open it from that icon. Follow the steps below.',
            sNoSupport: 'This browser does not support notifications. Try Chrome or Safari.',
            sNoServer: 'Reminders are not ready yet. Please try again later.',
            sFail: 'Could not turn on. Check your connection and try again.',
            sWorking: 'Please wait…',
            guide: 'How to add to Home Screen',
            iosTitle: 'iPhone (Safari or Chrome)', androidTitle: 'Android (Chrome)',
            ios: ['Open this page in Safari or Chrome (not inside LINE or Facebook)', 'Safari: tap “≡” at the left end of the bottom address bar, then “Share” (older: the Share ⬆ button at the bottom). Chrome: tap the Share ⬆ button at the left end of the address bar (newer Chrome; older versions put it at the right end)', 'Scroll down, tap “+ Add to Home Screen”, then “Add”', 'Go to your Home Screen and open “Lakjit” from that icon (important)', 'Tap the bell at the top to turn reminders on'],
            android: ['Open this page in Chrome', 'Tap the ⋮ menu at the top right', 'Tap “Install app” or “Add to Home screen”', 'Open it, then tap the bell at the top to turn reminders on'],
            installed: 'You are using the Home Screen version.', close: 'Close',
            install: '📲 Add to Home Screen', iosHintTitle: 'Just follow along', iosGot: 'Got it',
            iosSteps: (chrome) => chrome ? ['Tap the Share button ⬆ (square with an arrow) at the left end of the address bar, at the bottom of the screen. If you can’t see it, look at the right end of the bar', 'Scroll down, tap “+ Add to Home Screen”, then “Add”'] : ['Tap the “≡” button at the left end of the address bar at the bottom', 'Tap “Share”', 'Scroll down, tap “+ Add to Home Screen”, then “Add” (older Safari: tap the Share ⬆ button at the bottom instead)'],
            installed2: '✓ Installed. You are using the Home Screen version'
        }
    };
    const remindEl = $('#remind');
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    // One-tap install: Android/desktop Chrome use beforeinstallprompt; iPhone has no API, so we point at the Share button.
    let installEvt = null;
    const isIOSChrome = /CriOS/i.test(navigator.userAgent);
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; renderRemind(); });
    window.addEventListener('appinstalled', () => { installEvt = null; renderRemind(); });
    const canInstall = () => !isStandalone() && (!!installEvt || isIOS);
    function installApp() {
        if (installEvt) {
            const ev = installEvt; installEvt = null;
            ev.prompt(); ev.userChoice.finally(renderRemind);
            return;
        }
        if (isIOS) openIosHint();
    }
    function openIosHint() {
        const r = R[lang], el = $('#ioshint');
        $('#ioshint-text').textContent = r.iosHintTitle;
        $('#ioshint-steps').innerHTML = r.iosSteps(isIOSChrome).map((x) => '<li>' + esc(x) + '</li>').join('');
        $('#ioshint-close').textContent = r.iosGot;
        const a = $('#ioshint-arrow');
        a.className = 'ioshint-arrow ' + (isIOSChrome ? 'bottom-edge' : 'bottom-left');
        a.textContent = '⬇';
        el.hidden = false;
        $('#ioshint-close').focus();
    }
    $('#install-btn').addEventListener('click', installApp);
    $('#ioshint-close').addEventListener('click', () => { $('#ioshint').hidden = true; $('#install-btn').focus(); });
    $('#ioshint').addEventListener('click', (e) => { if (e.target.id === 'ioshint') $('#ioshint').hidden = true; });
    let remindOn = false, remindMsg = '', remindBusy = false;

    function b64ToUint8(b64) {
        const raw = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
        return Uint8Array.from(raw, (c) => c.charCodeAt(0));
    }
    async function getReg() { return navigator.serviceWorker.ready; }
    async function sendSub(method, sub, test) {
        const r = await fetch('/api/push', {
            method, headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ subscription: sub.toJSON(), lang, test: !!test })
        });
        if (!r.ok) throw new Error('api ' + r.status);
        return r.json().catch(() => ({}));
    }
    async function refreshRemindState() {
        let on = false;
        if (pushSupported() && Notification.permission === 'granted') {
            try { on = !!(await (await getReg()).pushManager.getSubscription()); } catch (e) { /* ignore */ }
        }
        remindOn = on;
        renderRemind();
    }
    async function turnOn() {
        const r = R[lang];
        if (!pushSupported()) { remindMsg = isIOS && !isStandalone() ? r.sNoIos : r.sNoSupport; return; }
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') { remindMsg = r.sBlocked; return; }
        let key;
        try {
            const res = await fetch('/api/push');
            if (!res.ok) { remindMsg = r.sNoServer; return; }
            key = (await res.json()).key;
        } catch (e) { remindMsg = r.sFail; return; }
        try {
            const reg = await getReg();
            const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(key) });
            const res = await sendSub('POST', sub, true); // the server sends a real notification back
            remindOn = true; remindMsg = res.tested ? r.sTest : r.sOn;
        } catch (e) {
            const reg = await getReg().catch(() => null);
            const sub = reg && await reg.pushManager.getSubscription().catch(() => null);
            if (sub) await sub.unsubscribe().catch(() => { });
            remindMsg = r.sFail;
        }
    }
    async function turnOff() {
        try {
            const sub = await (await getReg()).pushManager.getSubscription();
            if (sub) { await sendSub('DELETE', sub).catch(() => { }); await sub.unsubscribe(); }
        } catch (e) { /* ignore */ }
        remindOn = false; remindMsg = R[lang].sOff;
    }
    function renderRemind() {
        const r = R[lang];
        $('#remind-title').textContent = r.title;
        $('#remind-desc').textContent = r.desc;
        $('#remind-switch-label').textContent = r.label + '：' + (remindOn ? r.on : r.off);
        const sw = $('#remind-switch');
        sw.setAttribute('aria-checked', String(remindOn));
        sw.classList.toggle('is-on', remindOn);
        const blocked = !pushSupported();
        sw.disabled = remindBusy || (blocked && !isIOS);
        sw.classList.toggle('is-unavailable', blocked);
        sw.setAttribute('aria-disabled', String(blocked));
        $('#remind-status').classList.toggle('warn', blocked || remindMsg === r.sBlocked);
        $('#remind-status').textContent = remindBusy ? r.sWorking : remindMsg || (blocked ? (isIOS && !isStandalone() ? r.sNoIos : r.sNoSupport) : remindOn ? r.sOn : '');
        const ib = $('#install-btn');
        ib.hidden = !canInstall();
        ib.textContent = r.install;
        $('#guide-summary').textContent = r.guide;
        const list = (a) => '<ol>' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>';
        $('#guide-body').innerHTML = (isStandalone() ? '<p class="guide-ok">' + esc(r.installed2) + '</p>' : '') +
            '<h3>' + esc(r.iosTitle) + '</h3>' + list(r.ios) + '<h3>' + esc(r.androidTitle) + '</h3>' + list(r.android);
        $('#remind-close').textContent = r.close;
        const b = $('#btn-remind');
        b.innerHTML = remindOn ? ICON.bellOn : ICON.bell;
        b.title = b.ariaLabel = r.btn;
    }
    function openRemind() {
        lastFocus = document.activeElement;
        remindMsg = '';
        $('#remind-guide').open = !isStandalone() && !canInstall() && (!pushSupported() || !remindOn);
        remindEl.hidden = false;
        renderRemind();
        refreshRemindState();
        $('#remind-switch').focus();
    }
    function closeRemind() {
        remindEl.hidden = true;
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $('#btn-remind').addEventListener('click', openRemind);
    $('#remind-close').addEventListener('click', closeRemind);
    remindEl.addEventListener('click', (e) => { if (e.target === remindEl) closeRemind(); });
    $('#remind-switch').addEventListener('click', async () => {
        if (remindBusy) return;
        if (!pushSupported()) { remindMsg = isIOS && !isStandalone() ? R[lang].sNoIos : R[lang].sNoSupport; $('#remind-guide').open = true; renderRemind(); nudgeRemind(); return; }
        remindBusy = true; remindMsg = ''; renderRemind();
        if (remindOn) await turnOff(); else await turnOn();
        remindBusy = false; renderRemind();
    });
    // Tapping the switch when reminders can't work must visibly do something
    function nudgeRemind() {
        const st = $('#remind-status');
        st.classList.remove('pulse'); void st.offsetWidth; st.classList.add('pulse');
        $('#remind-guide').scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    // Keep the saved notification language in step with the page language
    async function syncPushLang() {
        if (!remindOn || !pushSupported()) return;
        try { const sub = await (await getReg()).pushManager.getSubscription(); if (sub) await sendSub('POST', sub); } catch (e) { /* ignore */ }
    }

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').then(refreshRemindState).catch(() => { }));
    }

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
        setupPacket();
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
    // Small surface for static/card.js
    window.Lakjit = {
        ymd, addDays, diffDays, cnyDate, lunarInfo, holidayOn,
        T: () => UI[lang],
        cardDate: () => mode === 'day' ? viewDate : day0(new Date())
    };
    boot();
})();
