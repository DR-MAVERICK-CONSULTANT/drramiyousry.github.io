# Rooms, the bell, the reactions, back/close — 18 Dec 2026

## Files
- `community.html` — the three rooms as cards (lamp + counts above the image).
- `community.css` — the card design, the lamp, the light theme, `«تفاعلاتي»` rows.
- `room.js` — reads `visits` and `messages` from `GET /api/rooms` into the lamp.
- `images/room-ai.png`, `images/room-cyber.png`, `images/room-tech.png` — 900×600, same size, no baked-in text.
- `style.css` — bell pinned to the top-right corner; reaction row above the card link.
- `notify.js` — `react` kind; `«تفاعلاتي»` section on the account page.
- `script.js` — back/close returns to the previous page (history), home when there is none.
- `account.html` — the `«تفاعلاتي»` section, between the notifications and the message button.

## The rooms
Three across on a desktop, one per row on a phone (two on a tablet).
The band is allowed out of the reading column (960px) so the cards carry the image;
the rest of the page keeps its width. Revert by deleting that one `@media` block.

The lamp above each room breathes on a 5.5s loop (still under `prefers-reduced-motion`).
Its number is the room's recorded `visits` total, the chip beside it is `messages`.
Both are hidden until `/api/rooms` answers: no zero, no jump. If `visits` is not in
the reply the lamp stays lit with no number rather than showing `members` as visitors.

## The bell
Pinned to the top-right corner of the top bar in both directions, on every page and
every scroll position. The bar reserves that corner (`padding-right`), and on a phone
the bar's own content gives up the width instead of sliding under it.
The dot clears only when the list is opened (`POST /api/notify/seen`). No timer.
`react` is now drawn: label, heart icon, and it is filtered in like the other kinds.

## Reactions
The card's whole surface is a link (`.ncc-hit`, z-index 1). The reaction row had no
z-index, so the tap landed on the link and opened the story. `.ncc-rx` and
`.ncc-rx-wrap` now sit at z-index 2, exactly like «ناقش». The click handler already
stopped propagation and prevented default; the layer was the problem.

## Back and close
One rule for every page, in `script.js`: return to the page the visitor came from
(same-origin `document.referrer`, then the browser's own history); when there is no
earlier page on the site, go home — and do nothing but scroll to top if already home.
Nothing is special-cased per page, so stepping back walks the visitor's trail and ends
at home.

## «تفاعلاتي»
`GET /api/my/stories` → `{ok, items:[{story_url,title,kinds,mine,comments,last_at,discuss_url}]}`.
The section is drawn before the call returns (skeleton), then filled. A title that is
really a URL is shown as host/path, never as a raw link. Empty reply: one quiet line.
Failed reply: a quiet "could not be loaded" line, never a false "nothing yet".

---

## 2) Reports tab (news.html + feeds.js + style.css)
- Above the news list there is now a Reports block with three buttons: Daily / Weekly / Monthly («يومي / أسبوعي / شهري»).
- Daily is live whenever the feed's `latest.pdf` exists: it opens that PDF and shows its date. It reads the SAME feed the site already reads (`action=stats` → `latest`), not a second source.
- Weekly and Monthly are drawn in a quiet "coming soon" state («قريبًا»). They become live links automatically, with no further edit, as soon as the pipeline publishes these fields on the same `stats`/`latest` payload:
    latest.weekly_pdf   (string, URL to the weekly PDF)
    latest.weekly_date  (string, YYYY-MM-DD)
    latest.monthly_pdf  (string, URL to the monthly PDF)
    latest.monthly_date (string, YYYY-MM-DD)
  Until then the buttons stay dashed and inert; nothing else in the page changes.
- The empty-state line for the PDF filter no longer says "no items" while a report card is above it: it now says «التقارير فوق.» / "The reports are above."

## 3) Activity log (account.html + notify.js + community.css)
- New section «سجل نشاطي» under «تفاعلاتي» on account.html: newest first, stored in the browser (localStorage key `drr_act`, last 60 entries).
- Records: stories read, reports/PDFs opened, videos watched, files downloaded.
- Button «مسح سجلي» clears it, with one plain line saying only the account owner sees it.
- It is deliberately NOT in the bell: the bell carries what other people did.

## 4) Room images (images/room-*.png, 900x600, no text baked in)
- room-ai.png: violet / electric-blue neural nodes inside bubbles.
- room-cyber.png: deep green shield, lock and circuit traces on near-black, one amber bubble.
- room-tech.png: cyan / orange chip and grid with bubbles wired to it.
- The card frame, lamp and counts are untouched.

## Testing note
Everything here was rendered locally from these exact files at 1440 and 390 px, Arabic, dark and light. The reaction buttons were click-tested on the news cards (they respond and do not navigate). Community and discuss pages carry no reaction buttons today, so there was nothing to click there.
