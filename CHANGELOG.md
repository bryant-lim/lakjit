# Changelog

## 9.2 — short-phone fit, matching shared picture, better notifications
- New: turning on 🔔 sends a test notification straight away, so people can see it works.
- New: phone notifications also cover 冬至, 2 days ahead. The text is now just "2天後是初一。", without the offerings line.
- Fixed: on event days (holidays, 冬至, festive days) the 🎲 lucky-number button was cut off on iPhone Chrome, where the bottom bars leave about 670 px. The page now steps through two tighter layouts when its content overflows. Scanned every day from 2026-12-01 to 2027-12-31 at 393×673: 52 days overflowed before, none after.
- Changed: the shared picture now matches the page on screen: same size, spacing, footer, background and shadow, in day and night mode. Before, it had its own 4:5 layout, a pale or grey veil over the page, and filled-in boxes in the month view. `lakjit.my` is printed under the page. The lucky-number button is left out, and the month picture shows the full holiday list.
- Changed: the "add to Home Screen" guide now says that in Chrome on iPhone the Share button is at the left end of the bottom address bar (older versions: right end), and the arrow points there.

## 9.1 — 早安卡 (good-morning card)
- New sunrise button in the top bar opens a good-morning card: one of 20 photos (flowers, houses, wealth) with `早安` and a blessing on top, sized 1080×1080 for WhatsApp and WeChat.
- Picked from the date, so everyone sees the same card on the same day. `換一張` shows the next photo, `換一句` the next blessing. It follows the day you are viewing, so you can check any date.
- Festival days get their own wish and matching photos: 除夕 闔家團圓, 春節 新年快樂 / 恭喜發財 / 大吉大利, 天公誕 天公賜福, 元宵 元宵節快樂, 端午 端午安康, 衛塞節 衛塞節快樂 (read from `holidays.json`), 中秋 中秋節快樂 / 花好月圓, 重陽 重陽安康, 冬至 冬至快樂. Other 初一 / 十五 days say 初一吉祥 / 十五平安. All dates are computed from the lunar calendar.
- 清明 and 中元 never get a festival greeting: only calm wishes (no 快樂, no 吉祥) and no lanterns or coins. 春暖花開 and the red-envelope / mandarin / plum photos only appear from 14 days before 除夕 to 元宵.
- Wishes only appear on photos of the matching theme (a wealth wish never sits on a flower photo).
- 分享 opens the phone's share sheet with the picture. In WeChat, which has no share sheet for pictures, the card shows a press-and-hold hint instead.
- The card is drawn in the browser with a 25 KB self-hosted subset of Noto Serif TC Black (SIL OFL). Photos load only when needed and are cached after the first view.
- Top bar: the four icon buttons are now 44 px wide so six buttons fit on a 360 px phone, in English too.
- Only Traditional Chinese is drawn. Simplified versions of every wish are stored in `static/greetings.json` for later; they need a Simplified font subset first.

## Unreleased — 冬至 mark
- 冬至 (Winter Solstice) is now marked: a gold 節 seal and its name on the day page, a gold diamond and the name in place of the lunar date in the month view, and a line in the month's list and legend. Computed from the lunar calendar, so every year is right (2026-12-22, 2027-12-22, 2028-12-21).
- The banner at the top now warns 2 days ahead for 冬至 too ("提醒：2天後是冬至", then "明天", then "今日"), the same as 初一 / 十五. When both fall within 2 days (2026: 冬至 on the 22nd, 十五 on the 23rd) one banner lists both: "提醒：明天是冬至；2天後是十五".
- Gold rather than red, so it is not mistaken for a public holiday. To mark another solar term, add it to `TERMS` in `static/app.js`.

## 9.0 — Installable app with push reminders
- 🔔 button opens a reminder dialog with a big on/off switch. When on, the phone gets a notification at 8 AM, 2 days before every 初一 and 十五.
- Plain 加到主畫面 install guide (iPhone Safari and Android Chrome) inside the dialog. iPhone only allows web push after the site is added to the Home Screen.
- The service worker was never registered before, so the site was not really installable or offline-capable. Now it is. Added proper PNG icons (incl. maskable) and manifest id/scope.
- Server side: Netlify Function for subscriptions (Netlify Blobs) and a daily scheduled sender. Needs VAPID keys set in Netlify (see README).

## 8.1 — Footer polish
- Fixed the Chinese New Year countdown line overlapping the lucky-number button on iPhone. The big date now scales to the page height, and the footer is hidden only on very short screens.
- Countdown number is bold red, with a zodiac animal badge for the coming year (🐐 for the Year of the Goat, 2027). The animal follows the next lunar year automatically.

## 8.0 — Vintage calendar redesign

### Fixed
- **Lucky numbers did nothing when tapped.** The old script crashed on elements that no longer existed, so the tap handlers never attached. The page was rebuilt without those dependencies.
- **Daily quote** is now picked per date from a shuffled list: the same for everyone on a given day, no repeats until the whole list has been used, and it updates at midnight.
- **Reminders and holidays no longer depend on a 2026-only table.** 初一/十五 dates and the Chinese New Year countdown are computed from the lunar calendar.
- **Holiday fetch was blocked by the site's own security policy.** Holidays now load from a local file.
- **Service worker** was cache-first and could keep returning visitors on an old version. It is now network-first, with the cache as the offline fallback.

### Added
- **Flip navigation** between days (buttons, swipe, ← →) with a tear-off page animation. Respects "reduce motion".
- **Monthly calendar view** with the lunar day on each date, 初一/十五 highlighted, and a holiday list under the grid.
- **Public holiday marks:** a small 假 seal on the day page and a dot in the month view. State-only holidays carry the state in brackets, e.g. `Hari Gawai (Sarawak)`, and use a hollow mark.
- **2027 Malaysia holidays** (national and state) in `static/holidays.json`. Source: calendarmalaysia.com.
- **初一 / 十五 reminder banner** 2 days before, 1 day before and on the day, dismissible per reminder.
- **Lucky numbers:** two random 4-digit numbers, "again" button, no auto-close.
- **Year label** (干支 and zodiac) in the page header.
- Share image uses the native share sheet on phones.

### Changed
- **Design:** vintage tear-off calendar look; blossom animation removed; flat buttons; no inner frame; large type and tap targets for older users.
- **宜忌** shown in everyday Traditional Chinese (e.g. 拜拜, 沖涼, 搬新家), with common items listed first. Badges now read 適合 / 小心.
- **Toolbar:** language and theme toggles are icons at the top right.
- Libraries (`lunar-javascript`, `html2canvas`) are self-hosted in `static/vendor/`; the security policy is tighter.
- `app.py` is now a small local dev server only.

### Removed
- Duplicate Flask template (`templates/index.html`) and `demo.html`.
- The 2026 Year-of-the-Horse quote set and the test notification button.

### Known limitations
- Holiday dates come from one third-party site and have not been checked against the official gazette. No replacement days are marked.
- Reminders show only when the app is open (no push notifications).
- 宜忌 comes from a formula-based almanac library and may differ from printed 通勝.

## Unreleased

### Added
- **Lunar new year greetings.** On 除夕 (the day before 正月初一, computed from the lunar calendar, so 29 or 30 臘月) the day page and banner show a warm family-reunion-dinner message. On 正月初一 they show 新年快樂 plus "<animal>年行大運 / <animal>年大吉" using the new year's zodiac. English text included.
- The 2-days-early banner now says 農曆新年初一 instead of 初一 for the lunar new year.
- **Red packet on 初一–初三.** Every time the site loads during the first three days of the lunar new year, a red packet covers the page. Tapping it reveals two 4-digit lucky numbers, then 收下紅包 shows the calendar. Dates come from the lunar calendar.
