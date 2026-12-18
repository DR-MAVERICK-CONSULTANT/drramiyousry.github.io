/* =====================================================================
   The bell (Dec 2026)

   One control in the top bar of every page, mounted beside the entry
   control by entry.js. It is built before any network call and it never
   decides its own existence on a reply: a slow or missing route leaves a
   working bell with a quiet zero, never an empty hole.

   Everyone who is signed in has their own bell: a comment on a story they
   commented on, a reply to them, an answer from Dr. Yousry. The owner's
   session adds comments on his stories, new followers and new contact
   messages. Signed out, the bell stays out of sight.

     GET  /api/notify       -> {ok, is_owner, total,
                                items:{comments,replies,followers,messages},
                                latest:[{kind,title,at,url}]}
     kinds today: comment, reply, answer, message (and follower for the owner)
     POST /api/notify/seen  -> {ok}      (opening the list marks it read)

   The same list fills the notifications section on account.html, when that
   section is on the page.
   ===================================================================== */
(function () {
  'use strict';

  /* the kinds the live route can send: a comment, a reply, a room, an answer,
     a suggestion and a message; the owner's followers too. An unknown kind is
     simply not drawn, and no counter is ever printed for something the route
     cannot send */
  var KINDS = ['comment', 'reply', 'room', 'answer', 'suggestion', 'message', 'follower'];

  var S = {
    label: { en: 'Notifications', ar: 'الإشعارات', fr: 'Notifications' },
    title: { en: 'Notifications', ar: 'الإشعارات', fr: 'Notifications' },
    empty: { en: 'Nothing new', ar: 'مفيش جديد', fr: 'Rien de neuf' },
    now: { en: 'now', ar: 'دلوقتي', fr: "à l'instant" },
    mins: { en: 'm ago', ar: 'د', fr: ' min' },
    hours: { en: 'h ago', ar: 'س', fr: ' h' },
    days: { en: 'd ago', ar: 'ي', fr: ' j' },
    kind: {
      comment: { en: 'A comment on a story', ar: 'تعليق على خبر', fr: 'Un commentaire sur un article' },
      reply: { en: 'A reply to your comment', ar: 'رد على تعليقك', fr: 'Une réponse à votre commentaire' },
        room: { en: 'Activity in a room you joined', ar: 'حركة في غرفة إنت فيها', fr: 'Du mouvement dans une salle où vous êtes' },
      suggestion: { en: 'A new suggestion', ar: 'اقتراح جديد', fr: 'Une nouvelle suggestion' },
      answer: { en: 'An answer from Dr. Yousry', ar: 'رد من د. رامي على رسالتك', fr: 'Une réponse du Dr Yousry' },
      follower: { en: 'A new follower', ar: 'متابع جديد', fr: 'Un nouvel abonné' },
      message: { en: 'A new message', ar: 'رسالة جديدة', fr: 'Un nouveau message' }
    }
  };

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(o) { var l = lang(); return l === 'ar' ? o.ar : (l === 'fr' ? o.fr : o.en); }

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }
  function svg(paths) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = paths;
    return s;
  }
  var ICONS = {
    comment: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.2 9.2 0 0 1-3.3-.6L4 20.5l1.3-3.6A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>',
    reply: '<path d="M9 17H7a4 4 0 0 1 0-8h10"/><path d="M13 5l-4 4 4 4"/>',
    room: '<path d="M4 9h16M4 15h16M10 4l-2 16M16 4l-2 16"/>',
    suggestion: '<path d="M12 3.5a6 6 0 0 1 3.6 10.8c-.7.5-1.1 1.2-1.1 2v.7h-5v-.7c0-.8-.4-1.5-1.1-2A6 6 0 0 1 12 3.5z"/><path d="M10 20h4"/>',
    answer: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.2 9.2 0 0 1-3.3-.6L4 20.5l1.3-3.6A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/><path d="M9.2 12.1l2 2 3.6-3.8"/>',
    follower: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    message: '<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3.6 7l8.4 6 8.4-6"/>'
  };

  /* only a path the site itself would use: never a javascript: link */
  function safeUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (/^\s*javascript:/i.test(s)) return '';
    if (/^(https?:)?\/\//i.test(s) || s.charAt(0) === '/' || /^[\w.-]+\.html/i.test(s) || s.charAt(0) === '?' || s.charAt(0) === '#') return s;
    return '';
  }

  function when(ms) {
    var n = Number(ms);
    if (!n || isNaN(n)) return '';
    var diff = Date.now() - n;
    if (diff < 60000) return t(S.now);
    var m = Math.round(diff / 60000);
    if (m < 60) return m + t(S.mins);
    var h = Math.round(m / 60);
    if (h < 24) return h + t(S.hours);
    var d = Math.round(h / 24);
    if (d < 30) return d + t(S.days);
    try {
      return new Date(n).toLocaleDateString(lang() === 'ar' ? 'ar-EG' : lang(), { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }

  /* one item, used by the bell and by the section on the account page */
  function item(it) {
    var a = el('a', 'ntf-item');
    a.setAttribute('data-kind', it.kind);
    var href = safeUrl(it.url);
    a.href = href || '#';
    if (!href) a.addEventListener('click', function (e) { e.preventDefault(); });
    var ico = el('span', 'ntf-ico');
    ico.appendChild(svg(ICONS[it.kind] || ICONS.comment));
    a.appendChild(ico);
    var txt = el('span', 'ntf-txt');
    var b = el('b');
    b.textContent = String(it.title || '').trim() || t(S.kind[it.kind] || S.kind.comment);
    var small = el('small');
    small.textContent = t(S.kind[it.kind] || S.kind.comment) + (when(it.at) ? ' · ' + when(it.at) : '');
    a.setAttribute('data-at', String(it.at || ''));
    txt.appendChild(b);
    txt.appendChild(small);
    a.appendChild(txt);
    return a;
  }

  function rowsOf(d) {
    var latest = (d && d.latest) || [];
    var rows = [];
    for (var i = 0; i < latest.length && i < 10; i++) {
      var it = latest[i];
      if (!it || KINDS.indexOf(it.kind) < 0) continue;
      rows.push(item(it));
    }
    return rows;
  }

  /* ---------- the bell ---------- */
  var wrap = el('span', 'ntf');
  var btn = el('button', 'ntf-btn');
  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.appendChild(svg('<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>'));
  var dot = el('span', 'ntf-dot');
  dot.hidden = true;
  btn.appendChild(dot);
  wrap.appendChild(btn);
  wrap.hidden = true;                 /* shown once we know there is a session */

  var panel = el('div', 'ntf-panel');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  var head = el('div', 'ntf-head');
  var headT = el('b');
  var totalEl = el('span', 'ntf-total');
  totalEl.hidden = true;
  head.appendChild(headT);
  head.appendChild(totalEl);
  var list = el('div', 'ntf-list');
  var empty = el('div', 'ntf-empty');
  panel.appendChild(head);
  panel.appendChild(list);
  panel.appendChild(empty);

  var unseen = 0;

  function paintChrome() {
    btn.setAttribute('aria-label', t(S.label));
    headT.textContent = t(S.title);
    empty.textContent = t(S.empty);
  }

  function paintDot() {
    dot.hidden = unseen <= 0;
    totalEl.hidden = unseen <= 0;
    totalEl.textContent = String(unseen);
  }

  function seen() {
    if (unseen <= 0) return;
    unseen = 0;
    paintDot();
    fetch('/api/notify/seen', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .catch(function () {});
  }

  /* the list opens under its own bell, wherever the bell happens to sit:
     the top bar is mirrored in Arabic, so the panel follows the button and
     not the writing direction */
  function place() {
    var r = btn.getBoundingClientRect();
    var w = panel.offsetWidth || 340;
    var right = Math.round(window.innerWidth - r.right);
    right = Math.max(10, Math.min(right, Math.max(10, window.innerWidth - w - 10)));
    panel.style.right = right + 'px';
    panel.style.left = 'auto';
    var nav = document.querySelector('.navbar');
    var floor = nav ? nav.getBoundingClientRect().bottom + 8 : 74;
    panel.style.top = Math.round(Math.max(r.bottom + 8, floor)) + 'px';
  }

  function open() {
    panel.hidden = false;
    place();
    btn.setAttribute('aria-expanded', 'true');
    seen();
  }
  window.addEventListener('resize', function () { if (!panel.hidden) place(); });
  function close() {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (panel.hidden) open(); else close();
  });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !panel.contains(e.target) && !wrap.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) close();
  });

  /* ---------- the section on account.html ---------- */
  function paintAccount(d, signedIn) {
    var box = document.getElementById('hub-notify-list');
    var sec = document.getElementById('hub-notify');
    if (!box || !sec) return;
    if (!signedIn) { sec.hidden = true; return; }
    sec.hidden = false;
    box.textContent = '';
    var rows = rowsOf(d);
    rows.forEach(function (n) { box.appendChild(n); });
    var e2 = document.getElementById('hub-notify-empty');
    if (e2) e2.hidden = rows.length > 0;
    var cnt = document.getElementById('hub-notify-count');
    if (cnt) {
      cnt.textContent = rows.length ? String(Math.max(0, Number(d && d.total) || rows.length)) : '';
      cnt.hidden = !rows.length;
    }
  }

  function load(signedIn) {
    fetch('/api/notify', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) { paintList(null); paintAccount(null, signedIn); return; }
        unseen = Math.max(0, Number(d.total) || 0);
        paintDot();
        paintList(d);
        paintAccount(d, signedIn);
      })
      .catch(function () { paintList(null); paintAccount(null, signedIn); });
  }

  function paintList(d) {
    list.textContent = '';
    var rows = rowsOf(d);
    rows.forEach(function (n) { list.appendChild(n); });
    empty.hidden = rows.length > 0;
    list.hidden = rows.length === 0;
  }

  function show() { wrap.hidden = false; }

  function mount() {
    var bar = document.querySelector('.top-bar-right') || document.querySelector('.nav-actions');
    if (bar && !document.querySelector('.ntf')) {
      var entry = bar.querySelector('.entry-in');
      if (entry) bar.insertBefore(wrap, entry);
      else bar.insertBefore(wrap, bar.firstChild);
      document.body.appendChild(panel);
    }
    paintChrome();
    paintDot();
    who();
  }

  /* the session decides whether the bell is shown at all; the site already
     answers that question for the entry control */
  function who() {
    fetch('/api/inbox', { credentials: 'include' })
      .then(function (r) {
        if (!r.ok) return null;                 /* signed out */
        return r.json();
      })
      .then(function (d) {
        if (d && d.ok !== false) {
          show();
          load(true);
          return;
        }
        /* signed out: no bell, nothing to carry */
        wrap.hidden = true;
        panel.hidden = true;
        var sec = document.getElementById('hub-notify');
        if (sec) sec.hidden = true;
      })
      .catch(function () {
        /* the session could not be read: keep the bell where it is, quiet,
           so nobody is left without it on a bad connection */
        show();
        load(false);
      });
  }

  function retranslate() {
    paintChrome();
    [list, document.getElementById('hub-notify-list')].forEach(function (box) {
      if (!box) return;
      Array.prototype.forEach.call(box.querySelectorAll('.ntf-item'), function (a) {
        var small = a.querySelector('small');
        if (!small) return;
        var k = a.getAttribute('data-kind');
        var at = when(Number(a.getAttribute('data-at')));
        small.textContent = t(S.kind[k] || S.kind.comment) + (at ? ' · ' + at : '');
      });
    });
  }
  new MutationObserver(retranslate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
