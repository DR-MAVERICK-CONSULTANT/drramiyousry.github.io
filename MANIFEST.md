
# Upload list v9, 2026-12-09

Supersedes `/downloads/v8-upload-2026-12-08/`. Nothing here has been uploaded or deployed.
Site media is served from https://media.ramyyousry.com/ (the Drive folder link was removed 28 Dec 2026).

## Files in this batch

| local file | bytes | md5 (first 10) | where it goes |
|---|---|---|---|
| index.html | 50927 | 4a7674440f | site root + Drive |
| news.html | 7226 | 0713c51c06 | site root + Drive |
| gallery.html | 6032 | 9b3af4a5ab | site root + Drive |
| admin.html | 20903 | b506c4e9f5 | site root + Drive |
| feeds.js | 35513 | 378da4d687 | site root + Drive |
| feeds.css | 53864 | ae5e43a60a | site root + Drive |
| i18n.js | 30695 | f71f5971bb | site root + Drive |
| script.js | 23911 | 6cbdaa25de | site root + Drive |
| follow-submit.js | 1791 | 9763843096 | site root + Drive |
| images/ai-mark.mp4 | 783496 | a781e93d66 | site images/ |
| images/ai-mark.jpg | 76012 | 96122bc5ba | site images/ |
| images/ai-mark-eye.png | 109683 | 7b84591422 | site images/ |
`follow-submit.js` and `script.js` are new to the Drive folder (it holds 7 flat files, neither of these among them). On GitHub both already exist, so they are updates there.
`style.css` is not touched.

## What changed in v9

1. Mid-page band removed. The assistant mask face now sits in the hero, above his static photo, and both open the chat. A compact copy sits in the top bar.
2. Nav wordmark replaced by the Follow control (bell + "Follow"), which opens the signup panel: name, email, three interest chips (multi-select), morning/night, consent, submit, with idle / sending / success / error states.
3. Per-section background treatment: `#about`, `#expertise`, `#portfolio-preview`, `#contact` each get their own ground, hairline breaks between them, and Portfolio gets a slow breathing line.
4. LinkedIn added: visible link in the footer contact row, and the schema.org `sameAs` corrected to https://www.linkedin.com/in/ramy-yousry (it pointed at a different profile).
5. Hero stats carry their real values in the served HTML (20, 3,000, 40, 5); the count-up is an enhancement on top and holds still under reduced motion.
6. news.html: the "Loading the latest items…" placeholder is replaced by a static line that reads correctly without JavaScript, plus a link to follow the updates.
7. Follow transport: new `follow-submit.js` holds the only endpoint constant (`FOLLOW_ENDPOINT`, empty until the deployed /exec URL exists) and posts multipart FormData with action, name, email, interests, slot, consent, lang, source, website (honeypot). The old handler in feeds.js that wrote Follow rows into the contact-form sheet is deleted. Honeypot inputs are hidden with a 1px clipped box, not `left:-9999px`, so nothing widens the RTL page.
8. Interest chips are built from one array (`INTERESTS`) in index.html; dropping the third chip is a one-line change.

## Still to fill before the signup works

- `FOLLOW_ENDPOINT` in follow-submit.js stays empty until the Apps Script is deployed. With it empty, submit rejects and the panel shows the retry copy; nothing is sent anywhere.
- French strings for the new panel, the Follow control and the news fallback are not written yet (data-en / data-ar only).

## Revision 5 (Dec 9, 00:00): his new idle clip

- `images/ai-mark.mp4` replaced with his 12.7 s idle clip (1080x1920 source), re-encoded to 540x960, h264 high, CRF 26, **677,128 bytes** (was 783,496). Audio track dropped: it is muted everywhere and nothing needs to be heard.
- The clip does not loop cleanly on its own (it ends on the glowing-eye smile, starts on the earlier mask), so the loop point is a 0.22 s fade out plus 0.22 s fade in. No reverse, no crossfade, so no double-exposed face. Seam strip: `/downloads/shots/v9e-seam.png`.
- `images/ai-mark.jpg` regenerated from the new clip at 0.6 s, 540x960, **29,212 bytes** (was 76,012).
- The compact face in the top bar is now the same clip (`#nav-face-video`, 34 px circle, muted, loop, autoplay, poster is the eye crop), not the still.
- Crop: hero circle and top-bar face `object-position: 50% 50%`; chat banner `50% 26%`, because a vertical clip in a 158 px banner at 50% 50% cuts the eyes out.

## Revision 6: Follow endpoint

- `FOLLOW_ENDPOINT` in follow-submit.js is the single endpoint constant and is **empty**. It is the DRR Follow project's own `/exec`, a separate deployment from the site API; it is deliberately not read from `SITE_CONFIG`, because the site API answers `unknown_action` to a subscribe request. Fill this one line when the Follow project is deployed.
- Every request carries `action=subscribe` in the form body, as the router requires.
- `follow-submit.js` loads after `site-data.js` (order is harmless; the transport does not read the site config).
- The band's "Follow the news" button and the news card's PDF-brief button open the top-bar panel; the old modal keeps its markup but has no transport, so nothing reaches the subscriber list except the panel form.

## Revision 7 — the phone pass (9 Dec 2026, 09:2x)
- feeds.css: the assistant panel is measured against the visible screen
  (100svh, not 100vh), so its header can never be pushed off the top of a
  phone; the header and the input row no longer shrink; sideways phones drop
  the video banner so header, messages and input all fit.
- index.html + feeds.css: the close control is a labelled 48px gradient button
  ("✕ Close", aria-label, data-en/ar/fr) instead of a bare glyph.
- feeds.css: phone tap targets — nav face 40px, language buttons 40px high,
  menu button 44px, Follow 44px, "live" link 40px, hero social icons 44px.
- feeds.css: on a sideways phone the red Top News pill moves to the bottom
  left, clear of his portrait and under the assistant panel.
- index.html + feeds.css: LinkedIn. A real LinkedIn badge in the hero social
  row (44x44, next to email / WhatsApp / portfolio) and in the footer contact
  column (icon + word, 44px high). Both open
  https://www.linkedin.com/in/ramy-yousry in a new tab with rel noopener noreferrer.

## Revision 8 - 2026-12-09 09:35 EET
- feeds.js / feeds.css: news cards re-rendered against the live Site API v8 feed (items now carry summary, language, imageUrl).
  Real og:image fills the neon panel; rows without an image fall back to images/ai-mark-eye.png in a 132px panel.
  Arabic/English summary renders under the headline; third outlined box carries the language.
- Phone layout: the long source name takes its own row, language + relative date sit side by side beneath it.
- Verified at 360 / 390 / 430: scrollWidth equals viewport, no card or inner element overflows.
- Zip: dr-ramy-site-v9-2026-12-09-r3.zip, 893,959 bytes, md5 9c83b81cff58377711daf409f397ce84.

## Revision 9 - 2026-12-12 (this batch)

- **Share card.** `images/share-card.jpg` is the card he picked, 1200x630 JPEG, 116,409 bytes. It is the `og:image`, the `twitter:image` and the image the hero photo opens. The portrait goes in whole, uncut, on its own background, framed in the slot.
- **Follow panel.** An Email / WhatsApp toggle, then the fields that mode asks for. Email mode asks for the email alone. WhatsApp mode asks for the number and, directly under it, the email too, both required: the newsletter is delivered by email whichever mode is picked. The request carries `channel=email` or `channel=whatsapp` with the fields that mode asked for, and email mode sends no number at all. A missing or malformed email, or a missing number in WhatsApp mode, is stopped in the page before anything leaves the browser, so the old `missing_email` round trip cannot happen.
- **Assistant panel.** The two buttons in the opening message are gone. Four suggested questions take their place, built from `CHAT_SUGGESTIONS` in `script.js`; a tap sends the question as the visitor's own message in the language they are reading. The contact path stays in the panel's footer hint and everywhere else on the page.
- **Foreign headlines.** When a row carries the collector's Arabic rendering in `ar`, the card prints it directly under the original headline: one step smaller, muted, two lines at most, right-aligned. The headline stays as it was written and stays the loud element. A row with no `ar` renders exactly as before.
- **News cards.** The feed carries no story image for any row yet, so the image slot is filled by a sector tile: the sector's own mark above the source's name, on a field tinted to that sector, edge to edge. The card date is an absolute Cairo stamp (weekday, day, month, time), never "4d ago".
- **Supersedes, in the sections above:** `FOLLOW_ENDPOINT` is filled in `follow-submit.js` with the DRR Follow project's `/exec`, so the panel is live; the "real og:image fills the neon panel / rows without an image fall back to `images/ai-mark-eye.png` in a 132px panel" line no longer describes the cards; the relative date line no longer describes the cards.
