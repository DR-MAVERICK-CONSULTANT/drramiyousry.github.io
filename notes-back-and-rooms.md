# Round 3 — back button, room frames, room badges

## 1) The back control («رجوع») was clipped at the right edge (feeds.css)
In Arabic the fixed pair sat flush on the right edge of the screen and «رجوع»
was cut by the viewport, with the two pills pressed together.
Cause: in the desktop rule `inset-inline-start: 24px` came first and a later
physical `right: auto` cancelled it, so the pair anchored at right:0.
Fix: the physical resets now come first and the logical inset last, and the gap
between the two pills is 12px. Measured after the fix at 1440 and 1280 in
Arabic: the pair sits 24px from the right edge, «رجوع» fully visible.

Also: below 1400px the news stamp («القائمة اتحدّثت …») stepped down one row
(`.news-wrap{padding-top:46px}`) because at 1280 it landed on the same band as
the back pair and ran into «إغلاق». Above 1400px there is room for both.

## 2) A frame per room, in that room's own colour (community.html + community.css)
- Each card carries a 1.5px border in its accent plus a soft outer glow of the
  same light: AI violet, Cyber green, Technology cyan (with an orange glow in
  dark mode, from the picture itself).
- The light theme uses darker versions of the same three so they stay visible
  on white.
- The grid gap went from 12px to 16px, so near or far the three read as three
  separate rooms.
- The lamp, the counts and the card frame itself are unchanged.

## 3) The AI room now says AI (images/room-ai.png + community.html)
- images/room-ai.png: same violet / electric-blue bubbles and neural nodes, with
  a small robot face inside the largest bubble. No text in the picture.
- Each card also carries a badge drawn in HTML over the picture corner:
  «AI», «CYBER», «TECH», same style, from the `data-badge` attribute on
  `.cm-room-art` (`.cm-room-art::before{content:attr(data-badge)}`). Nothing is
  baked into the images.

Files in this zip: community.html · community.css · feeds.css · images/room-ai.png
