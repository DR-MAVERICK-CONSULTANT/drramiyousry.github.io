# The header on a phone, the Follow control, and his data

## 1. Why the portal was pushed sideways
Something in the top strip was wider than the phone, and the strip also let its
right half run past the edge instead of fitting: at 360px the right half ended at
424px. The page could then be dragged sideways, which is what made the cards sit
off-centre.

Measured `document.scrollWidth` against `innerWidth` on the shipped files, in a
real Chrome at 360, 390 and 412, Arabic and English:

| page | width | before | after |
|---|---|---|---|
| index.html | 360 / 390 / 412 | 360 / 390 / 412 (bar clipped at 424) | 360 / 390 / 412 |
| news.html | 360 / 390 / 412 | 360 / 390 / 412 (bar clipped) | 360 / 390 / 412 |
| account.html | 360 | **375** (English) / **369** (Arabic) | 360 |

What actually overflowed: the bell was `position: fixed; right: 10px` with the
bar reserving that corner in padding, and on phones the reserved padding was
dropped, so the bell sat on top of the language pills; the right half of the bar
had `flex: 0 0 auto`, so it could not shrink and simply ran past the edge; the
session counter was the last straw at 360; and the wordmark on the account page
still printed "Dr. Ramy Yousry" in full at 360.

Fixes: the bell is a normal item in the strip now (first thing on the start
side), the corner reservation is gone, the halves may shrink, the session
counter hides below 375px, the wordmark keeps only its mark on a phone, and the
theme control keeps its selector and drops its icon.

## 2. Two bells that looked the same
- Notifications keep the bell, alone, in the top strip, with the red dot.
- Follow no longer uses a bell at all: the navbar pill is the broadcast mark (a
  source sending out) plus the words «تابع الأخبار / Follow the news».
- The phone was hiding the Follow word (a rule for 901–1419px applied at every
  width below 1419), which is why it read as a bare bell. The word now stays on
  phones and tablets; only the 901–1419 range, where twelve inline links share
  the row, keeps the mark alone.

## 3. The live-intelligence header
«Gallery →» and the «Follow the news» pill are out of that header. Follow is one
control, in the navbar. The gallery link closes the news list instead.

## 4. LIVE tags
They blinked down to 10% opacity for half of every cycle, so they read as a
washed-out smudge most of the time. The word is steady now, the dot breathes,
and the light theme gets a darker red/green.

## 5. Follow when signed in
A signed-in visitor sees «هتوصلك الأخبار على r***0@gmail.com؟» with «أيوه، على
الإيميل ده» (one tap, no field) and «إيميل تاني» (the field, as before). The
address comes from the session (`/api/inbox` → `user.email`) and is masked in the
page. Signed out, the field is unchanged.

## 6. The public name
Everyone chooses it: «اسمك اللي هيظهر» on the comment box and in the room, with
«الاسم ده هيظهر جنب تعليقاتك» under it. Guests must write one; signed-in people
get `suggested_name` prefilled and can change it, plus the unticked
«حدّث تعليقاتي القديمة بالاسم ده» box (sent as `update_existing`). The choice is
kept in this browser and sent to `POST /api/me/name`. The top bar and the
account tag show `public_name`, then `name`.

## 7. «بياناتي» on the account page
«تحميل بياناتي» (`GET /api/me/export`, saved as JSON) and «حذف حسابي وبياناتي»
(`POST /api/me/delete`, `{confirm:true}`). The delete is two steps: a panel that
lists what goes (account and sessions, reactions, comments and room posts,
messages, suggestions, notification state), a box to tick, then the button.
Every answer the route can give is handled in one plain line: 401, csrf 403,
owner 403, 400 confirmation, 429 wait 30s. After it goes through the local
activity log is cleared and the visitor lands on the home page. The section
never appears for the owner.

## 8. Privacy page
States the right to export and delete, the same scope, and how to ask for a
deletion by email through the contact route when someone cannot sign in.

## Files
style.css · notify.js · follow-nav.js · news.html · feeds.css · feeds.js ·
index.html · account.html · community.css · discuss.html · discuss.js ·
room.html · room.js · entry.js · privacy.html
