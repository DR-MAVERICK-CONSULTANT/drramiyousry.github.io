# REGISTER

Every item he has asked for, in one place, so nothing is lost between packages.
States: **done in this package**, **done earlier**, **not done yet**, **waiting on him**.

## One sheet: the order he sets it up in

1. Paste and deploy the chat project (`Code-chat-2.3-sheet.txt`).
2. In that project, set the Script Properties `SUBMISSIONS_SHEET_ID` and `SUBSCRIBERS_SHEET_ID` to the one spreadsheet he wants everything to land in.
3. Run `ensureRequestHeaders` once, by hand, from the editor. It reads row 1 and appends any column of the shared list that is not there yet, and it is safe to run twice.
4. Only then paste and deploy the Follow project (`Code-follow-2.4-sheet.txt`) and set its `SUBSCRIBERS_SHEET_ID` and `SUBMISSIONS_SHEET_ID` to the same spreadsheet.
5. Both writers then top up the header themselves before each write, and re-read row 1 immediately before appending, so a column can never be added twice.

| # | What he asked for | State | Where it lives |
|---|---|---|---|
| 1 | Move the AI assistant onto the news and gallery pages | done earlier | `script.js`, `news.html`, `gallery.html` |
| 2 | Follow flow: drop "coming soon", email and WhatsApp number both required, write the number to the sheet, welcome message, welcome email | done earlier (site side) | `follow-nav.js`, `follow-submit.js` |
| 3 | WhatsApp messages actually sent to followers | waiting on him | needs WhatsApp Business; the number is captured and stored today, nothing can message it yet |
| 4 | Books page: both covers per book, the title in each language under each cover | done earlier | `books-data.js`, `lists.js`, `images/books/` |
| 5 | Articles page | done earlier | `articles-data.js`, `articles.html` |
| 6 | Navigation untouched | done earlier | every page head |
| 7 | Hero exactly as approved: video, poster, approved copy, 25 in the stats, 103px mobile bottom reserve | done earlier | `index.html`, `style.css` |
| 8 | Share card image for links | done earlier | `images/share-card.jpg` |
| 9 | Chat panel: four suggested questions as full-width rows | done earlier | `script.js`, `style.css` |
| 10 | News card: sector tile in the image slot, Cairo date, Arabic title line | done earlier | `feeds.js`, `feeds.css` |
| 11 | Global / MENA region buttons on the news page | done in this package | `news.html`, `feeds.js`, `feeds.css` |
| 12 | The region buttons opened the chat instead of filtering | done in this package | `mascot.js`, `mascot.css` |
| 13 | A country flag on every news card, in the green square's place, at the end of the chip row, card must not grow | done in this package | `feeds.js`, `feeds.css` |
| 14 | The country name beside the flag, in orange, never clipped | done in this package | `feeds.js`, `feeds.css` |
| 15 | Flags must not need a folder upload (one file) | done in this package | `images/flags.css` |
| 16 | Country column in the API plus per-country counts | done earlier (API file ready) | `Code-SITE-API-v9-patched.txt`, waiting on him to paste it |
| 17 | Global / MENA pair on the home page above the sector rows, two colours, breathing until chosen | done in this package | `index.html`, `feeds.js`, `feeds.css` |
| 18 | A row with no fresh news says so instead of showing a gap; the window is one day, not three hours, because his collector publishes only in the early morning | done in this package | `feeds.js`, `feeds.css` (`BAND_WINDOW_MS` = 24 h; the line reads "No new items today" / "لا توجد أخبار جديدة اليوم") |
| 19 | WhatsApp icon back in the dock | done in this package | `dock.js` |
| 20 | Assistant circle back in the dock | done in this package | `dock.js` |
| 21 | Contact opens beside the button tapped, not off-screen | done in this package | `contact-panel.js` |
| 22 | The mascot must not steal clicks from what he stands in front of | done in this package | `mascot.js` |
| 23 | "Explore" must be visible on phones | done in this package | `style.css` |
| 24 | The phone menu must work on the news and gallery pages | done in this package | `script.js` |
| 25 | Every phone number opens WhatsApp for that number, and the number must be real | done in this package | `index.html`; all three numbers verified to have WhatsApp accounts |
| 26 | One sheet for every request, with the source of each request recorded | done in this package (site + both scripts) | `Code-chat-2.3-sheet.txt`, `Code-follow-2.4-sheet.txt`, `index.html`, `follow-submit.js`, `follow-nav.js`, `script.js` |
| 27 | A visible spinner while the AI chat is fetching an answer | done in this package | `script.js`, `style.css` |
| 28 | A contact form submission the server accepts as a repeat is shown to the visitor as a failure | done in this package | `script.js` |
| 29 | Story images on the news cards: every row arrives with an empty image field | waiting on him | collector-side, not the page; the collector has also published nothing since 11 Dec 04:10 UTC |
| 30 | MENA coverage is thin (1 AI item, 0 cyber, 4 tech in the whole feed) | waiting on him | collector-side |
| 31 | Flag block at 390 cannot stay the same size without covering the chips | waiting on his call | `feeds.css` |
| 32 | Live re-shoot of the uploaded site | waiting on him | needs his confirmation that the package is uploaded |
| 33 | Four pan-Arab publishers had no country | resolved | the feed now carries countries for them |
| 34 | Every contact and request surface checked end to end, with a pass/fail table | done in this package | `REGISTER.md`, audit report |
| 35 | Keep a running register of every request so nothing is lost between packages | done in this package | `REGISTER.md` |
| 36 | Generic WhatsApp buttons keep the US number everywhere, including the dock | done in this package (no change made, per his decision) | `dock.js`, `contact-panel.js` unchanged |
| 37 | Two writers must not race on the header row; a column must never be added twice | done in this package | `Code-chat-2.3-sheet.txt`, `Code-follow-2.4-sheet.txt` (re-read before append, name checked against the whole row, one shared list, `ensureRequestHeaders` run once first) |
| 38 | Prove the header top-up on a real sheet that already had rows | done in this package | test sheet on his Drive named "SITE CHECK header test - delete me" |
| 39 | Session rows (sess_<hex>) piling up in Script Properties until the chat stops working | done in this package | `Code-chat-2.3-sheet.txt` and `Code-follow-2.4-sheet.txt`: `pruneSessionsOnce_` on the write path, `pruneSessions()` to run by hand, at most every 30 minutes and at most 50 rows a pass, expired rows only |
| 40 | On a phone the assistant must stand directly above the Top News button, in the same dock stack, every page, both languages, and not drift with scroll or content height | done in this package | `dock.css`: the button is positioned inside the fixed dock (inset-inline-end 14px, bottom 100%+1px), 9px above the pill on index, news and gallery in both languages, unchanged at the bottom of each page |
| 41 | Inside Top News the Global and MENA choices did not change the news | done in this package | `feeds.js` (one bloc at a time, a second tap clears it), `feeds.css` (44x96 chips on a phone, skeleton + aria-busy while fetching), `news.html` |
| 42 | The Top News panel showed English sector names on the Arabic page | done in this package | `index.html` (the home copy of the panel) and `dock.js` (the inner pages' copy): الأمن السيبراني / الذكاء الاصطناعي / التكنولوجيا |
| 43 | The Top News panel was pinned off-screen in Arabic (x = -119) | done in this package | `dock.css`: the menu follows the inline edge, now 14..254 at 390 |
| 44 | Page content could end under the assistant button | done in this package | `dock.css`: the phone bottom padding goes from 112px to 160px, so the last line clears the button |
| 45 | The contact panel opened taller than the window, so "Send & Register" sat 180px below the bottom edge with no way to reach it | done in this package | `contact-panel.js` (head / scrolling body / sticky submit), `style.css`: fits and hit-tests at 1440x900, 1440x700, 768x1024 and 390x844 in EN, FR and AR |
| 46 | The contact form gave no confirmation at all: the message element stayed display:none after a successful send | done in this package | `script.js` (`setFormState`), `style.css`, `index.html`: a Sending line, then a success or failure block that stays until dismissed, in the visitor's language |
| 47 | Gallery "Request access" sat under the floating Top News pill, only its left edge tappable | done in this package | `style.css` (`.gate-box` capped at 900px on desktop, clears the dock; button centre hit-tests to the button at 1440 and 390) |
| 48 | On a phone the assistant must stand above Top News on the dock's own surface, not float over the page | done in this package | `dock.css`: the dock grows to 111px and holds the button 8px above the pill; before/after pictures at 390 in both languages |
| 49 | Arabic words broke mid-word and section titles showed gaps between letters | done in this package | `style.css`: no letter-spacing, word-break or hyphens on any Arabic text element, at any width |
| 50 | Arabic mode still showed English: a "United States" location label, Auto/Dark/Light, and PM in front of the clock | done in this package | `script.js` (the IP country label is gone, the clock follows the page language), all 10 pages (theme labels), `style.css` |
| 51 | The four stats collided at 768 and 820 | done in this package | `style.css`: a 2x2 grid with the note on its own line, in EN, FR and AR |
| 52 | The theme switcher was off-screen at 1280 and clipped to "Ligh" at 1440 | done in this package | `style.css`: the header takes the width it needs from 1121px up and its controls step down one size |
| 53 | "Open the PDF" read as disabled in light mode (pale on pale) | done in this package | `style.css`: dark ink on a tinted panel, about 9:1 |
| 54 | The chat's error messages were hardcoded Arabic for every visitor | done in this package | `script.js` (`chatSay`): system error, connection error and assistant-not-ready in EN, AR and FR |
| 55 | The session counter showed 547:41 on a tab left open | done in this package | every page's top bar, `script.js`: HH:MM:SS from page load, nothing stored; proved at 7s and 69s |
| 56 | A news headline could show the raw URL it came from | done in this package | `feeds.js` (`cleanTitle`) |
| 57 | "No items in this filter yet" appeared before the feed had answered | done in this package | `feeds.js`: the empty line waits for the first response |
| 58 | Voice input and file/image upload in the site chat | voice input ships, uploads do not | voice: `script.js` (`voiceInput`) uses the browser's own speech recognition, no backend. Uploads: no file input on the site and nothing in Code-chat 2.3 handles an attachment, so they need a site change plus an Apps Script redeploy |
| 59 | Gallery album covers show a camera emoji where a photo should be | waiting on him | needs one cover photo per album (or the album's own first image); nothing to invent |
| 60 | The portfolio folder opens a raw public Drive folder with two .mp4 and one .mkv, so every View leads to the same three unlabelled files | waiting on him | needs a destination per portfolio item (or a public page per item); the .mkv will not play in a browser |
| 61 | The admin dashboard put an unescaped value into an attribute (`data-tags`), so a contact submission with a quote in the email field could run script in his dashboard | done in this package | `admin.html`: `data-tags` and `data-row` both go through `escapeAttr`; every other attribute interpolation was checked and already escaped |
| 62 | News links were assigned raw, so a `javascript:` URL arriving through a feed could run on click | done in this package | `feeds.js` (`safeUrl` at the card, the ticker, the drawer and the news list, plus the PDF link) and `dock.js` (the bottom bar): only http and https get through, anything else falls back to the news page |
| 63 | MANIFEST.md was a stale v9 from 9 Dec and SETUP-GUIDE-AR.md documented the API contract and token; both were being published in the zip | done in this package | both removed from the package; `REGISTER.md` is the only record that ships |
| 64 | The two Apps Script files | not in the zip, on purpose | `Code-chat-2.3-sheet.txt` and `Code-follow-2.4-sheet.txt` go to him as files in their own right, one per destination, never inside the GitHub package |

## 65-71. Safari/WebKit review batch and the assistant panel (12 Dec, evening)

| # | Item | State in this package |
|---|------|-----------------------|
| 65 | Assistant panel language | The panel is now one component on all eight pages that carry it (index, news, gallery, certifications, conferences, expertise, experience, portfolio). Header, status, greeting, the four suggested questions, the contact hint, the input placeholder, the close label and the four chat error strings all follow the page language. Arabic and French written by hand. |
| 66 | Panel language without a reload | `localizeDataAttrs()` in script.js rewrites every `[data-en]/[data-ar]/[data-fr]` element from both language paths, so the panel follows a click on AR/FR as well as a stored choice on load. |
| 67 | Tab titles | Each subpage names itself in the visitor's language: `data-title-en/ar/fr` on `<body>` plus `applyPageLang()`. The Arabic tab reads `— د. رامي يسري`, not the Latin brand. |
| 68 | Footer phone numbers on subpages | `applySubPageLanguage()` carried the same bug as the home page loop: it rewrote every `wa.me` link to the US number. It now skips `.contact-chip` and any link titled `WhatsApp +`, exactly like `applyLanguage()`. |
| 69 | Arabic font fallback | `--font-tech` is `'Orbitron', 'Cairo', 'Rajdhani', system-ui, ...` instead of `'Orbitron', monospace`. |
| 70 | Mascot on phones | Hidden at `max-width: 768px` so it no longer walks over the stats card at 390. |
| 71 | Bottom strip | `--nb-h` and `body.has-news-bar` carry `env(safe-area-inset-bottom, 0px)` at both breakpoints. |

## 72-74. WebKit pass (12 Dec, late evening)

| # | Item | State in this package |
|---|------|-----------------------|
| 72 | `-webkit-backdrop-filter` | All 12 blur uses in style.css carried the unprefixed property only. Every one now has `-webkit-backdrop-filter` alongside it, and the three in feeds.css and dock.css as well. On iOS below 18 the panels would otherwise have lost their blur and read as flat transparent boxes. Measured in WebKit: the assistant panel reports `blur(18px)`. |
| 73 | Reduced motion | With `prefers-reduced-motion: reduce` the page still ran 23 decorative animations (18 `float-particle`, 2 `spin-hex`, 1 `grid-move`, 2 `pulse-dot`). A reduce block at the end of style.css stops them. Measured after: 0 animations running in both WebKit and Chrome, hero canvas still draws its one still frame, particles stay in the DOM at opacity 0 so nothing shifts. |
| 74 | WebKit pass | index, news, gallery, expertise at 390x844 and 1440x900 in ar/fr/en: 0 console errors, 0 page errors, no horizontal overflow (`scrollWidth` = viewport), assistant panel localised in all three languages, the connection error bubble in the page language, `dir=rtl` on Arabic. |

## 75. The assistant panel was see-through in WebKit

Measured cause: the panel's body was `--bg-card` at 85% alpha, its header was a 10% tint with no colour under it, its bot bubbles were 7% cyan, and the visitor's own message had no bubble at all. Chrome hid all of that behind a working backdrop blur; in WebKit the blur did not apply and the hero's name, the stats and the buttons were legible inside the panel.

Fix: the panel, its header, both bubble kinds, the coming-soon bubble, the message area, the input row and the contact hint each carry a solid colour of their own (dark `#060e1a` / `#040a14` / `#0a1a2e` / `#0b1b30`, light `#ffffff` / `#f4f7fb` / `#eef4fa` / `#e8f0fb`). The blur stays as an enhancement on top. The visitor's own message now has a bubble and sits at the end of the row.

Proof: the same panel shot twice in WebKit, once over the hero and once with the hero hidden and the page painted magenta. Inside the panel rect only 124 device pixels differ, all inside a 12x12 square: the blinking status dot. Everything else is pixel-identical, so nothing from the page reaches the panel. The contact panel and the follow panel reuse `.follow-card`, which was already a solid gradient, and were checked unchanged.
