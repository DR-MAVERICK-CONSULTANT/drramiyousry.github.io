# Reactions on the room page's news cards

The room page draws its sector news with `CM.newsCard` (community.js), a
`.cm-item` card with a title link and a `.cm-item-foot` holding «ناقش». The
reaction row was built only for the news page's `.ncc` cards, so it never
appeared there. The card also has no `.ncc-hit` wrapper, which is where the
story's URL comes from.

Fixed in likes.js, the one component, not with a copy:

- `scan()` now builds the row on `.ncc` **and** on `#cm-news .cm-item`.
- `keyOf()` reads the story URL from `.ncc-hit` or from `.cm-item-title[href]`.
- the row mounts in `.ncc-foot` or `.cm-item-foot`, beside that card's own
  discuss button; on the room card it is appended to the same foot and pushed to
  the end by three small rules in style.css (`.cm-item-foot .ncc-rx`).
- the mutation observer follows `#news-list` or `#cm-news`.

Same tap rules: a reaction click never opens the story, one reaction per
browser, the count of zero stays out of the way.

Verified with real clicks in a real Chrome, room page, Arabic, at 1440 and 390:
5 cards, 5 rows, three buttons each; clicking happy, then sad, then heart on the
first card gave `aria-pressed=true` with counts 3 / 2 / 5 and the URL never
changed.

## Files
likes.js · style.css
