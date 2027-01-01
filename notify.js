/* =====================================================================
   The bell (Dec 2026)

   One control in the top bar of every page, mounted beside the entry
   control by entry.js. It is built before any network call and it never
   decides its own existence on a reply: a slow or missing route leaves a
   working bell with a quiet zero, never an empty hole.

   Everyone who is signed in has their own bell: a comment on a story they
   commented on, a reply to them, an answer from Dr. Yousry. The owner's
   session adds comments on his stories, new followers, new contact
   messages and every new registration. Signed out, the bell stays out of sight.

     GET  /api/notify       -> {ok, is_owner, total,
                                items:{comments,replies,followers,messages,signups},
                                latest:[{kind,title,at,url}]}
     kinds today: comment, reply, room, answer, suggestion, message, react
     (and follower and signup for the owner). A person is told about a comment on a story
     they commented on or reacted to, and about someone reacting to a story
     they reacted to (react): the route decides, the bell only draws what it
     is given.
     POST /api/notify/seen  -> {ok}      (opening the list marks it read)

   The same list fills the notifications section on account.html, when that
   section is on the page.
   ===================================================================== */
(function () {
  'use strict';

  /* the kinds the live route can send: a comment, a reply, a room, an answer,
     a suggestion and a message; the owner's followers and, since Dec 2026, a
     new registration. An unknown kind is simply not drawn, and no counter is
     ever printed for something the route cannot send */
  var KINDS = ['comment', 'reply', 'room', 'answer', 'suggestion', 'message', 'react', 'follower', 'signup'];

  var S = {
    label: { en: 'Notifications', ar: 'الإشعارات', fr: 'Notifications' },
    title: { en: 'Notifications', ar: 'الإشعارات', fr: 'Notifications' },
    empty: { en: 'Nothing new', ar: 'مفيش جديد', fr: 'Rien de neuf' },
    now: { en: 'now', ar: 'دلوقتي', fr: "à l'instant" },
    mineComments: { en: 'comment', ar: 'تعليق', fr: 'commentaire' },
    act: {
      story: { en: 'Read a story', ar: 'قرأت خبر', fr: 'Article lu' },
      pdf: { en: 'Opened a report', ar: 'فتحت تقرير', fr: 'Rapport ouvert' },
      video: { en: 'Watched a video', ar: 'شاهدت فيديو', fr: 'Vidéo regardée' },
      download: { en: 'Downloaded a file', ar: 'نزّلت ملف', fr: 'Fichier téléchargé' }
    },
    rx: {
      heart: { en: 'Your like', ar: 'إعجابك', fr: "Votre j'aime" },
      happy: { en: 'Your happy face', ar: 'مبسوط', fr: 'Content' },
      sad: { en: 'Your sad face', ar: 'زعلان', fr: 'Triste' }
    },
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
      message: { en: 'A new message', ar: 'رسالة جديدة', fr: 'Un nouveau message' },
      react: { en: 'A reaction on a story you reacted to', ar: 'تفاعل على خبر إنت تفاعلت معاه', fr: 'Une réaction sur un article que vous avez suivi' },
      signup: { en: 'A new registration', ar: 'تسجيل جديد', fr: 'Une nouvelle inscription' }
    }
  };

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(o) { var l = lang(); return l === 'ar' ? o.ar : (l === 'fr' ? o.fr : o.en); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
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
    message: '<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3.6 7l8.4 6 8.4-6"/>',
    react: '<path d="M12 20.2S4.6 15.6 4.6 10.6A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.4 3.2c0 5-7.4 9.6-7.4 9.6z"/>',
    signup: '<circle cx="10" cy="8" r="3.6"/><path d="M3.6 20a6.8 6.8 0 0 1 11.6-4.8"/><path d="M18 9v6"/><path d="M15 12h6"/>'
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

  function num(n) {
    try { return Number(n || 0).toLocaleString(lang() === 'ar' ? 'ar-EG' : lang()); }
    catch (e) { return String(n || 0); }
  }

  /* ---------- «تفاعلاتي»: the visitor's own trail through the news ----------
     GET /api/my/stories -> {ok, items:[{story_url,title,kinds,mine,comments,
     last_at,discuss_url}]}. Signed out the route answers with an empty list.
     The section is in the page from the first paint; the route only fills it. */
  var lastMine = null;

  /* a title that is really a URL is never printed raw: the host and the path
     say enough, and a long link would break the row */
  function shortenUrl(u) {
    var str = String(u || '').trim();
    if (!str) return '';
    try {
      var p = new URL(str, location.href);
      var out = p.hostname.replace(/^www\./, '') +
        (p.pathname && p.pathname !== '/' ? p.pathname.replace(/\/+$/, '') : '');
      return out.length > 64 ? out.slice(0, 61) + '…' : out;
    } catch (e) {
      return str.length > 64 ? str.slice(0, 61) + '…' : str;
    }
  }

  function storyTitle(it) {
    var t = String((it && it.title) || '').trim();
    if (t && !/^https?:\/\//i.test(t)) return t;
    return shortenUrl((it && it.story_url) || t) || t;
  }

  function myRow(it) {
    var a = el('a', 'my-row');
    var href = safeUrl(it.discuss_url || it.story_url);
    a.href = href || '#';
    if (!href) a.addEventListener('click', function (e) { e.preventDefault(); });
    var ico = el('span', 'my-ico');
    ico.appendChild(svg(ICONS[it.mine] || ICONS.comment));
    a.appendChild(ico);
    var txt = el('span', 'my-txt');
    var b = el('b');
    b.textContent = storyTitle(it);
    var small = el('small');
    var bits = [];
    if (it.mine && S.rx[it.mine]) bits.push(t(S.rx[it.mine]));
    var n = Number(it.comments) || 0;
    if (n > 0) bits.push(num(n) + ' ' + t(S.mineComments));
    var at = when(it.last_at);
    if (at) bits.push(at);
    small.textContent = bits.join(' · ');
    a.setAttribute('data-at', String(it.last_at || ''));
    a.setAttribute('data-mine', String(it.mine || ''));
    a.setAttribute('data-comments', String(n));
    txt.appendChild(b);
    txt.appendChild(small);
    a.appendChild(txt);
    return a;
  }

  function paintMine(d) {
    var box = document.getElementById('hub-mine-list');
    if (!box) return;
    lastMine = d;
    var items = (d && d.items) || [];
    box.textContent = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it && (it.story_url || it.title)) box.appendChild(myRow(it));
    }
    var rows = box.children.length;
    box.hidden = rows === 0;
    var empty = document.getElementById('hub-mine-empty');
    if (empty) empty.hidden = !(d && rows === 0);
    var err = document.getElementById('hub-mine-error');
    if (err) err.hidden = !!d;
    var cnt = document.getElementById('hub-mine-count');
    if (cnt) { cnt.textContent = rows ? String(rows) : ''; cnt.hidden = !rows; }
  }

  /* a visitor who is not signed in has no activity to load: the page asks them
     to sign in instead of telling them something failed (Dec 2026) */
  function paintGuest() {
    var err = document.getElementById('hub-mine-error');
    if (err) err.hidden = true;
    var empty = document.getElementById('hub-mine-empty');
    var box = document.getElementById('hub-mine-list');
    if (box) box.hidden = true;
    var cnt = document.getElementById('hub-mine-count');
    if (cnt) { cnt.textContent = ''; cnt.hidden = true; }
    if (!empty) return;
    empty.hidden = false;
    empty.textContent = '';
    var l = (localStorage.getItem('drr_lang') || document.documentElement.getAttribute('lang') || 'en')
      .toLowerCase().slice(0, 2);
    var msg = l === 'ar' ? 'سجّل الدخول تشوف نشاطك: تعليقاتك والخبر اللي ناقشته.'
      : (l === 'fr' ? 'Connectez-vous pour voir votre activité : vos commentaires et les articles discutés.'
        : 'Sign in to see your activity: your comments and the stories you discussed.');
    var btn = l === 'ar' ? 'تسجيل الدخول' : (l === 'fr' ? 'Se connecter' : 'Sign in');
    empty.appendChild(document.createTextNode(msg + ' '));
    var a = document.createElement('a');
    a.className = 'cm-btn cm-btn-sm';
    a.href = 'login.html';
    a.textContent = btn;
    empty.appendChild(a);
  }

  function loadMine() {
    if (!document.getElementById('hub-mine-list')) return;
    fetch('/api/my/stories', { credentials: 'include' })
      .then(function (r) {
        if (r.status === 401) { paintGuest(); return null; }
        return r.ok ? r.json() : null;
      })
      .then(function (d) { if (d !== null) paintMine(d && d.ok !== false ? d : null); })
      .catch(function () { paintMine(null); });
  }

  /* one row: who did it, what they did, and to what. The actor's name is the
     title when the row carries one; when it does not, the row's own title is
     shown as it came and no name is invented (Dec 2026). */
  var ACTS = {
    comment: { ar: 'علّق على', en: 'commented on', fr: 'a commenté' },
    reply: { ar: 'رد على تعليقك في', en: 'replied in', fr: 'a répondu dans' },
    react: { ar: 'تفاعل على', en: 'reacted to', fr: 'a réagi à' },
    message: { ar: 'بعت لك رسالة', en: 'sent you a message', fr: 'vous a écrit' },
    answer: { ar: 'رد على رسالتك', en: 'answered your message', fr: 'a répondu à votre message' },
    follower: { ar: 'بدأ يتابعك', en: 'started following you', fr: 'vous suit' },
    signup: { ar: 'سجّل بحساب', en: 'registered with', fr: "s'est inscrit avec" }
  };
  function actText(kind) {
    var a = ACTS[kind] || ACTS.comment;
    var l = lang();
    return l === 'ar' ? a.ar : (l === 'fr' ? a.fr : a.en);
  }
  /* a title, never an id: the bell falls back to the story slug when the
     backend has no headline, and a slug is not something to show a person */
  function readableTitle(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    var looksUrl = /^(https?:\/\/|www\.)/i.test(s);
    var looksSlug = !/\s/.test(s) && /^[A-Za-z0-9_-]{5,}$/.test(s) && !/^[A-Z][a-z]/.test(s);
    var looksDomain = /^[A-Za-z0-9-]+\.[A-Za-z]{2,}(\/|$)/.test(s);
    if (looksUrl || looksSlug || looksDomain) return t({ en: 'a story', ar: 'خبر', fr: 'une actualité' });
    return s;
  }

  function reactionMark(kind, rx) {
    if (kind !== 'react') return '';
    if (rx === 'love' || rx === 'heart' || rx === '❤') return '❤';
    if (rx === 'like') return '👍';
    if (rx === 'laugh') return '😄';
    if (rx === 'dislike') return '👎';
    return rx ? String(rx) : '';
  }

  function item(it) {
    var a = el('a', 'ntf-item');
    a.setAttribute('data-kind', it.kind);
    if (it.read === false) a.className += ' is-unread';
    var href = safeUrl(it.url);
    a.href = href || '#';
    if (!href) a.addEventListener('click', function (e) { e.preventDefault(); });

    var ico = el('span', 'ntf-ico');
    ico.appendChild(svg(ICONS[it.kind] || ICONS.comment));
    a.appendChild(ico);

    var txt = el('span', 'ntf-txt');
    var line = el('span', 'ntf-line');

    var actor = String(it.actor_name || '').trim();
    var target = readableTitle(it.title);
    if (actor) {
      line.appendChild(el('b', 'ntf-actor', actor));
      var act = el('span', 'ntf-act', ' ' + actText(it.kind) + ' ');
      var mark = reactionMark(it.kind, it.reaction_type);
      if (mark) act.textContent = ' ' + actText(it.kind) + ' ' + mark + ' ';
      line.appendChild(act);
      if (target) line.appendChild(el('b', 'ntf-target', target));
    } else {
      /* no actor on this row: the sentence that came from the server stands on
         its own, and nothing pretends to know who it was */
      line.appendChild(el('b', 'ntf-target', target || t(S.kind[it.kind] || S.kind.comment)));
    }
    txt.appendChild(line);

    var sub = el('span', 'ntf-sub');
    var svc = String(it.service || it.subject || '').trim();
    if (svc) sub.appendChild(el('span', 'ntf-svc', svc));
    var w = when(it.at);
    if (w) sub.appendChild(el('span', 'ntf-when', w));
    if (sub.childNodes.length) txt.appendChild(sub);
    a.setAttribute('data-at', String(it.at || ''));
    a.appendChild(txt);
    if (it.read === false) a.appendChild(el('span', 'ntf-unread-dot'));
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

  /* ---------- the visitor's own log ----------
     What this browser saw: a story read, a report opened, a video watched, a
     file downloaded. It lives in localStorage under `drr_act`, newest first,
     capped at 60 entries, and it is shown on the account page only. Activity
     never goes to the bell: the bell carries what other people did. */
  var ACT = 'drr_act';

  function actRead() {
    try {
      var a = JSON.parse(localStorage.getItem(ACT) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function actWrite(a) {
    try { localStorage.setItem(ACT, JSON.stringify(a.slice(0, 60))); } catch (e) {}
  }
  function actAdd(kind, title, url) {
    if (!kind) return;
    var a = actRead();
    var now = Date.now();
    if (a[0] && a[0].kind === kind && a[0].url === url && (now - a[0].at) < 60000) return;
    a.unshift({ kind: kind, title: String(title || '').slice(0, 180), url: String(url || '').slice(0, 400), at: now });
    actWrite(a);
    paintAct();
  }
  function actKind(a) {
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href)) return '';
    if (/\.pdf($|\?)/i.test(href) || /\/pdf\b/i.test(href)) return 'pdf';
    if (/(youtube\.com|youtu\.be|vimeo\.com|\.mp4($|\?))/i.test(href)) return 'video';
    if (a.hasAttribute('download') || /\.(zip|docx?|xlsx?|pptx?|csv|rar)($|\?)/i.test(href)) return 'download';
    if (/discuss\.html/i.test(href)) return 'story';
    if (a.closest('.ncc') || a.classList.contains('ncc-hit')) return 'story';
    return '';
  }
  function actTitle(a) {
    var n = a.querySelector('.ncc-title') || a.querySelector('b') || a.querySelector('.nr-k');
    var t = (n && n.textContent) || a.getAttribute('aria-label') || a.getAttribute('title') || a.textContent || '';
    return String(t).replace(/\s+/g, ' ').trim().slice(0, 180);
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var k = actKind(a);
    if (k) actAdd(k, actTitle(a), a.href || a.getAttribute('href'));
  }, true);

  function actRow(it) {
    var a = el('a', 'act-row');
    var href = safeUrl(it.url);
    a.href = href || '#';
    if (!href) a.addEventListener('click', function (e) { e.preventDefault(); });
    var ico = el('span', 'act-ico');
    ico.appendChild(svg(ICONS[it.kind] || ICONS.comment));
    a.appendChild(ico);
    var txt = el('span', 'act-txt');
    var b = el('b');
    b.textContent = String(it.title || '').trim() || t(S.act[it.kind] || S.act.story);
    var small = el('small');
    var at = when(it.at);
    small.textContent = t(S.act[it.kind] || S.act.story) + (at ? ' · ' + at : '');
    a.setAttribute('data-kind', it.kind);
    txt.appendChild(b);
    txt.appendChild(small);
    a.appendChild(txt);
    return a;
  }

  function paintAct() {
    var box = document.getElementById('hub-act-list');
    if (!box) return;
    var a = actRead();
    box.textContent = '';
    a.forEach(function (it) { if (it && it.kind) box.appendChild(actRow(it)); });
    box.hidden = box.children.length === 0;
    var empty = document.getElementById('hub-act-empty');
    if (empty) empty.hidden = box.children.length > 0;
    var btn = document.getElementById('hub-act-clear');
    if (btn) btn.hidden = box.children.length === 0;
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
  /* the bell is on the page for everyone now, signed in or not (his note,
     Dec 2026): a visitor who is not signed in still sees it, and tapping it
     tells them what it is for instead of doing nothing */
  wrap.hidden = false;

  var panel = el('div', 'ntf-panel');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  var head = el('div', 'ntf-head');
  var headT = el('b');
  var totalEl = el('span', 'ntf-total');
  totalEl.hidden = true;
  head.appendChild(headT);
  head.appendChild(totalEl);
  var markAll = el('button', 'ntf-markall');
  markAll.type = 'button';
  markAll.textContent = t({ en: 'Mark all as read', ar: 'تحديد الكل كمقروء', fr: 'Tout marquer comme lu' });
  markAll.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); seen(); });
  head.appendChild(markAll);
  var muteBtn = el('button', 'ntf-mute');
  muteBtn.type = 'button';
  function paintMute() {
    muteBtn.textContent = muted() ? '🔇' : '🔔';
    muteBtn.setAttribute('aria-label', muted()
      ? t({ en: 'Turn the notification sound on', ar: 'شغّل صوت الإشعارات', fr: 'Activer le son' })
      : t({ en: 'Mute the notification sound', ar: 'اسكت صوت الإشعارات', fr: 'Couper le son' }));
    muteBtn.setAttribute('aria-pressed', muted() ? 'true' : 'false');
  }
  muteBtn.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    try { localStorage.setItem(MUTE_KEY, muted() ? '0' : '1'); } catch (err) {}
    paintMute();
  });
  head.appendChild(muteBtn);
  var list = el('div', 'ntf-list');
  var empty = el('div', 'ntf-empty');
  var guestBox = el('div', 'ntf-guest');
  guestBox.hidden = true;
  var guestLine = el('p', 'ntf-guest-line');
  var guestBtn = el('a', 'ntf-guest-btn');
  guestBtn.href = 'login.html';
  guestBox.appendChild(guestLine);
  guestBox.appendChild(guestBtn);
  var foot = el('div', 'ntf-foot');
  var all = el('a', 'ntf-all');
  all.href = 'notifications.html';
  all.textContent = t({ en: 'All notifications', ar: 'كل الإشعارات', fr: 'Toutes les notifications' });
  foot.appendChild(all);
  panel.appendChild(head);
  panel.appendChild(list);
  panel.appendChild(empty);
  panel.appendChild(guestBox);
  panel.appendChild(foot);

  var unseen = 0;
  var lastTotal = null;

  /* ---------- the sound ----------
     A short two-note chime when a new notification lands. Browsers keep audio
     locked until the visitor has touched the page, so the chime is armed on the
     first tap, key press or scroll; before that it stays silent and nothing
     throws. The mute choice is kept in localStorage and is on by default. */
  var MUTE_KEY = 'drr_ntf_mute';
  var armed = false;
  var audioCtx = null;
  function muted() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; } }
  function armAudio() { armed = true; }
  ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'].forEach(function (ev) {
    window.addEventListener(ev, armAudio, { once: true, passive: true });
  });
  function chime() {
    if (!armed || muted()) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      var now = audioCtx.currentTime;
      [880, 1180].forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        var t0 = now + i * 0.12;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t0); osc.stop(t0 + 0.18);
      });
    } catch (e) { /* a blocked or missing audio context never breaks the bell */ }
  }
  function pulse() {
    try {
      btn.classList.remove('is-ringing');
      void btn.offsetWidth;
      btn.classList.add('is-ringing');
      setTimeout(function () { btn.classList.remove('is-ringing'); }, 2400);
    } catch (e) {}
  }

  function paintChrome() {
    btn.setAttribute('aria-label', t(S.label));
    headT.textContent = t(S.title);
    empty.textContent = t(S.empty);
    if (markAll) markAll.textContent = t({ en: 'Mark all as read', ar: 'تحديد الكل كمقروء', fr: 'Tout marquer comme lu' });
    if (all) all.textContent = t({ en: 'All notifications', ar: 'كل الإشعارات', fr: 'Toutes les notifications' });
    if (isGuest) paintGuest();
    try { if (typeof paintMute === 'function') paintMute(); } catch (e) {}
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
    fetch('/api/notify/seen', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrfToken() },
      body: '{}'
    }).catch(function () {});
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
    if (!isGuest) seen();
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
        if (!d) {
          if (!signedIn) paintGuest(); else paintList(null);
          paintAccount(null, signedIn);
          return;
        }
        var total = Math.max(0, Number(d.total) || 0);
        if (lastTotal !== null && total > lastTotal) { chime(); pulse(); }
        lastTotal = total;
        unseen = total;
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

  var isGuest = false;
  /* a visitor who is not signed in: one plain line and the way in, never an
     empty panel and never a spinner */
  function paintGuest() {
    isGuest = true;
    wrap.hidden = false;
    guestLine.textContent = t({
      en: 'Sign in to see your notifications: replies, comments and messages, all in one place.',
      ar: 'سجّل دخولك تشوف إشعاراتك: الردود والتعليقات والرسايل في مكان واحد.',
      fr: 'Connectez-vous pour voir vos notifications : réponses, commentaires et messages.'
    });
    guestBtn.textContent = t({ en: 'Sign in', ar: 'دخول', fr: 'Se connecter' });
    guestBox.hidden = false;
    list.hidden = true;
    empty.hidden = true;
    if (foot) foot.hidden = true;
    if (markAll) markAll.hidden = true;
    unseen = 0;
    paintDot();
  }

  function clearGuest() {
    isGuest = false;
    guestBox.hidden = true;
    if (foot) foot.hidden = false;
    if (markAll) markAll.hidden = false;
  }

  function mount() {
    /* THE BELL LIVES IN THE STRIP, AT ITS START (Dec 2026, from his phone)
       It used to be fixed to the corner and the bar reserved that corner with
       padding, so on a narrow screen it landed on top of the language pills.
       Now it is the first item of the top strip: it takes its own width, it
       cannot cover another control, and the strip keeps it in sight. */
    var left = document.querySelector('.top-bar-left');
    var bar = left || document.querySelector('.top-bar-right') || document.querySelector('.nav-actions');
    if (bar && !document.querySelector('.ntf')) {
      if (left) {
        left.insertBefore(wrap, left.firstChild);
      } else {
        var entry = bar.querySelector('.entry-in');
        if (entry) bar.insertBefore(wrap, entry);
        else bar.insertBefore(wrap, bar.firstChild);
      }
      document.body.appendChild(panel);
    }
    paintChrome();
    paintDot();
    who();
    loadMine();
    paintAct();
    var clear = document.getElementById('hub-act-clear');
    if (clear && clear.getAttribute('data-act') !== '1') {
      clear.setAttribute('data-act', '1');
      clear.addEventListener('click', function () { actWrite([]); paintAct(); });
    }
  }

  /* the session decides whether the bell is shown at all; the site already
     answers that question for the entry control */
  function who() {
    var call = window.__drrInbox || (window.__drrInbox = fetch('/api/inbox', { credentials: 'include' })
      .then(function (r) {
        if (!r.ok) return null;
        return r.json();
      })
      .catch(function () { return null; }));
    call
      .then(function (d) {
        if (d && d.ok !== false) {
          clearGuest();
          show();
          load(true);
          startPresence();
          return;
        }
        /* signed out: the bell stays, the panel explains it */
        paintGuest();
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


  /* ---------- "I am here" ------------------------------------------------
     POST /api/presence, signed-in cookie + x-csrf, body {}. One ping on the
     first sight, then at most one every 30 seconds, and only while the tab is
     visible: a hidden tab stops pinging at once, and the listener that wakes it
     back up pings immediately. Nothing here is cached: /api is network-only in
     the service worker. */
  var presenceTimer = null, lastPing = 0;
  function csrfToken() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (m) return decodeURIComponent(m[1]);
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta) return meta.content;
    } catch (e) {}
    return '';
  }
  function ping() {
    if (document.hidden) return;
    var now = Date.now();
    if (now - lastPing < 30000) return;
    lastPing = now;
    try {
      fetch('/api/presence', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf': csrfToken() },
        body: '{}'
      }).catch(function () {});
    } catch (e) {}
  }
  function startPresence() {
    if (presenceTimer) return;
    ping();
    presenceTimer = setInterval(function () {
      if (document.hidden) return;
      ping();
    }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { lastPing = 0; ping(); }
    });
  }

  function retranslate() {
    paintChrome();
    if (lastMine !== null) paintMine(lastMine);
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

