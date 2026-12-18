# «النشاط» on the owner dashboard

Three files: dashboard.html · dashboard.js · community.css

## What it is
A new section at the top of the owner page (above «نظرة سريعة»), owner only —
the page was already owner-gated, and this panel adds nothing new to that gate.

- Six small totals with a اليوم / آخر ٧ أيام switch: تسجيلات جديدة · تعليقات ·
  تفاعلات · منشورات الغرف · اقتراحات · مجموع التفاعلات.
- One line: «٦ جلسة مسجّلة الدخول شُوهدت في آخر ١٥ دقيقة» — the number is
  `active_signed_in_sessions_15m` and the wording says signed-in sessions seen,
  not people.
- Two lists, newest first: آخر اللي سجّلوا, and آخر التفاعلات with a type icon
  (تعليق / تفاعل / منشور في غرفة / اقتراح), who, what (the story as a link, or
  the room name), and a relative time (الآن · قبل ٦ دقيقة · أمس …).
- No email anywhere: names only, and «زائر» whenever the name is null.

## Behaviour
- Built on `GET /api/owner/activity` with `credentials: include`.
- The panel is drawn before the call returns: tiles and lists show «—» and «…»,
  then the answer fills them. Nothing waits on the network to appear.
- 401/403 (or `is_owner:false`) shows one quiet line, «النشاط بيظهر لحساب المالك
  بس.», and leaves the rest of the page alone. A network error shows one line
  too, never a broken panel.
- Refreshes every 60 seconds, and only while the tab is visible.
- The اليوم / آخر ٧ أيام switch just swaps which totals object is drawn; it does
  not refetch.

## Rendering
The dashboard is a dark page by design (`body.ds-page` keeps its dark palette in
both themes), so the panel looks the same in both and was checked in both.
Checked at 1440 and 390 in Arabic.

## Mock
The API does not exist yet on the site. The renders use a local mock of exactly
the shape you gave, served at /api/owner/activity, with owner-only 403 for a
non-owner session. Names, counts and times in the screenshots are mock data.

## Untouched
The subscribers panel was not changed: its 404 is a missing backend route.
