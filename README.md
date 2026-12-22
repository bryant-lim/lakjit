# Lakjit (曆日) — Vintage Chinese Calendar

A tear-off style Chinese calendar for everyday use: big readable date, lunar date, 宜/忌, a daily blessing, public-holiday marks and 初一/十五 reminders. Built for older users: large type, large buttons, no hidden gestures.

## Features
- **Day page** — Gregorian + lunar date, 干支/生肖 year, 宜 / 忌 (Traditional Chinese), daily 4-character blessing.
- **Flip navigation** — `‹ 前一日` / `後一日 ›` buttons, swipe left/right or ← → keys. The page flips like a tear-off calendar. Respects "reduce motion".
- **Month view** — `月曆` button. Each cell shows the lunar day; tap a day to open it.
- **Public holidays** — a small red 假 seal on the day page, a dot in the month view, and a holiday list under the month.
- **初一 / 十五 / 冬至 reminders** — a banner appears 2 days before, 1 day before and on the day itself (dismissible per reminder). 冬至 and 十五 can share one banner when they are close. Month cells for those days are highlighted.
- **Lucky numbers** — tap the blessing or the gold button for two random 4-digit numbers (crypto-random). `再來一次` draws again; the dialog stays open until closed. For fun only.
- **Daily blessing** — random-looking but identical for everyone on a given date. Days are dealt from a shuffled deck, so a blessing never repeats until the whole list (~110) has been used.
- **早安卡 (good-morning card)** — sunrise button in the top bar. A 1080×1080 picture (one of 20 photos + `早安` + a blessing) to send on WhatsApp / WeChat. Same card for everyone on a date; festival, 初一 / 十五 and 清明 / 中元 rules are in `static/card.js`, wishes in `static/greetings.json`, photos and text placement in `static/cards.json`.
- **Chinese New Year countdown** — always points to the next lunar new year (computed, not hard-coded).
- Day/night theme (auto 8 PM–7 AM, or toggle), CN/EN, share as image (uses the native share sheet on phones), installable PWA with offline support.

## Push reminders (初一 / 十五 / 冬至)
Tap the 🔔 button to turn reminders on or off. A notification is sent at 8 AM Malaysia time, 2 days before every 初一, 十五 and 冬至, and a test notification arrives as soon as it is turned on (the dialog also has a 加到主畫面 install guide; iPhone only allows web push once the site is added to the Home Screen, iOS 16.4+).

How it works (all on Netlify's free tier, no paid service):
- `netlify/functions/push.mjs` — `/api/push` saves/removes each device's push subscription in Netlify Blobs, and sends the test notification.
- `netlify/functions/lunar-reminder.mjs` — scheduled daily (`0 0 * * *` UTC = 08:00 MYT); if today + 2 days is 初一/十五/冬至 it pushes to every subscriber and prunes dead ones.
- `sw.js` — shows the notification and opens the site when tapped.

**One-time setup:** generate VAPID keys with `npx web-push generate-vapid-keys`, then in Netlify → Site configuration → Environment variables set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and (optional) `VAPID_SUBJECT` (e.g. `mailto:you@example.com`). Keep the private key secret. Redeploy afterwards.

## Public holidays
Built in: 元旦, 勞動節, 國慶日 (31 Aug), 馬來西亞日 (16 Sep), 聖誕節, and 農曆新年 day 1–2 (computed from the lunar calendar).

State-only holidays are shown with the state in brackets, e.g. `Hari Gawai (Sarawak)`, with a hollow seal/dot; national holidays get a solid one. Add `"states": ["Sarawak"]` for state-only entries, or `"except": [...]` for national ones some states don't observe.

Holidays whose dates are announced each year (Hari Raya, Deepavali, Wesak, Thaipusam, state holidays …) go in `static/holidays.json`:

```json
{ "2027": [ { "date": "YYYY-MM-DD", "zh": "中文名", "en": "English name" } ] }
```

**Yearly chore:** each December, add next year's gazetted dates (source: publicholidays.com.my or the government gazette). Until a year is filled in, only the built-in holidays are marked for it.

## Project layout
```
index.html          page shell
static/app.js       all logic
static/style.css    vintage styling
static/holidays.json  extra yearly holidays (edit me)
static/quotes.json  English quotes
static/card.js      good-morning card (picks the card, draws it on a canvas, shares it)
static/greetings.json  card wishes, festival rules, 初一 / 十五 wishes
static/cards.json   the 20 photos: theme, tags, where the text sits, text colour
static/cards/       the 20 photos (1080×1080 WebP)
static/fonts/       Noto Serif TC Black subset for the card (SIL OFL)
static/vendor/      lunar-javascript, html2canvas (self-hosted, no CDN)
sw.js, manifest.json  PWA (network-first service worker, push handler)
netlify/functions/  push subscription API + daily reminder sender
netlify.toml, package.json  Netlify functions config / deps
_headers            Netlify security headers / caching
app.py              optional local dev server
```

## Deploy
Static site — deploy the repo root on Netlify (no build command). `app.py` is only for local use:

```bash
pip install flask && python app.py   # http://localhost:5001
# or: python3 -m http.server 8000
```

When changing cached files, bump `CACHE_NAME` in `sw.js`.

## Good-morning card: yearly upkeep
- **衛塞節** comes from `static/holidays.json` (the entry named `Wesak Day`). If a year has no entry, that day gets an ordinary blessing. Add it each year with the other holidays.
- **Adding a photo:** put a 1080×1080 WebP in `static/cards/`, add an entry to `static/cards.json` (theme, `zone` = where the text sits, `ink` = light or dark text, `band` = soft dark fade behind the text), then bump `CACHE_NAME` in `sw.js`.
- **Adding a wish:** add it to `static/greetings.json` and add any new characters to the font subset (request Noto Serif TC weight 900 with `&text=` from Google Fonts, convert to WOFF2, replace `static/fonts/NotoSerifTC-900-sub.woff2`). A character missing from the subset falls back to the system font.
- Check the characters in any picture that contains writing (the coins, the shophouse signs) before launch.
