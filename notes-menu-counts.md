# The session counter goes, the comment count arrives, the name opens a menu

## 1. SESSION counter: gone everywhere
Removed the element (`#session-timer` and its «Session / الجلسة» label) from all
17 pages that carried it, the `updateSessionTimer` function, `sessionStart`, the
1-second interval and the `tb-session` translation line in script.js, and every
`.top-session` / `.top-session-label` / `#session-timer` rule in style.css and
feeds.css. Nothing else read it: the clock keeps its own interval and the strip
lays out from the clock, the entry control, the languages, the theme and the
bell.

Pages: account, articles, books, certifications, community, conferences,
experience, expertise, gallery, home, inbox, index, login, news, notifications,
portfolio, room.

## 2. The comment count beside «ناقش»
Read from the same batch call the reactions already make:
`GET /api/likes?stories=…` → `items[story_url].comments`. Drawn only when the
response arrives, only when the number is above zero, and it is a link into that
story's discussion (`discuss.html?t=…&u=…`).

Built in likes.js, one component, for the three card shapes on the site:
- `.ncc` — the news page and the top-news list
- `.cm-item` — the room's sector news and the community lists
- `.nc` — the «Top news this week» block

Arabic wording: «تعليق واحد» / «تعليقين» / «N تعليقات» / «N تعليق»; English
"1 comment" / "N comments". A thread card is not a story and is left alone.

## 3. The name opens the menu
The top control (the name, or «دخول» when signed out) opens the panel instead of
jumping to a page. Signed in, the menu is:
- «صفحتي» → account.html
- «لوحة التحكم» → dashboard.html (owner only)
- «تسجيل الخروج» → `POST /api/auth/logout` (body `{}`, cookie only), then the
  cached account things are cleared (`drr_rx`, `drr_liked`, `drr_act`,
  `drr_pubname`, `drr_guest`; theme and language stay) and the visitor lands on
  the home page. If the route does not answer, the menu says so in one line and
  keeps the panel open rather than pretending.

Signed out, the menu is what it was: owner sign-in, sign in with email, use
without email.

## Proven live vs mock

| item | live | mock |
|---|---|---|
| `items[url].comments` shape | contract from the backend agent (integer, 0 when none) | 3 / 1 / 0 painted exactly as expected |
| `POST /api/auth/logout` | contract confirmed by the backend agent | 200 `{ok:true}`, the click fired it |
| session counter removal | markup and script gone from all 17 pages; strip measured at 360/390/1440 | — |
| menu rows | built from `/api/inbox` (`is_owner`, name) | signed in → صفحتي / لوحة التحكم / تسجيل الخروج |
| counts on the real news feed | the feed itself is live (real stories) | the count numbers come from the mock |

## Files
17 pages listed above · script.js · style.css · feeds.css · entry.js · likes.js
