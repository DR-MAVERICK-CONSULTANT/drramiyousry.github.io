/* =====================================================================
   The rooms (Dec 2026)

   The three rooms on the community page and room.html were furniture: a
   name, a line, and a link. This file makes them real, on the routes the
   Worker already serves:

     GET  /api/rooms            -> {ok, count, rooms:[{slug, sector, title_ar,
                                    title_en, members, messages, last_at}]}
     GET  /api/room?slug=ai     -> {ok, room:{slug,sector,title_ar,title_en,members},
                                    is_member, count, messages:[{id,name,body,at,signed_in}]}
     POST /api/room {slug, body, name?}
     POST /api/room/join|leave {slug}

   A guest reads and writes with a name (or «زائر»); joining is what puts the
   room's activity in that person's bell, so it is offered to signed-in people
   and explained to guests rather than hidden from them.
   ===================================================================== */
(function () {
  'use strict';

  var S = {
    members: { en: 'members', ar: 'عضو', fr: 'membres' },
    memberOne: { en: 'member', ar: 'عضو', fr: 'membre' },
    messages: { en: 'messages', ar: 'رسالة', fr: 'messages' },
    noMsg: { en: 'The room is quiet. Say the first thing.', ar: 'الغرفة هادية. ابدأ إنت الكلام.', fr: 'La salle est calme. Lancez la discussion.' },
    empty: { en: 'Write something first.', ar: 'اكتب حاجة الأول.', fr: 'Écrivez quelque chose.' },
    tooLong: { en: 'That is too long (2000 characters).', ar: 'الكلام طويل (٢٠٠٠ حرف كحد أقصى).', fr: 'Trop long (2000 caractères).' },
    rate: { en: 'Too many messages from this device. Try again in a little while.', ar: 'رسايل كتير من نفس الجهاز، جرّب بعد شوية.', fr: 'Trop de messages depuis cet appareil. Réessayez dans un moment.' },
    sent: { en: 'Sent.', ar: 'اتبعتت.', fr: 'Envoyé.' },
    failed: { en: 'It did not go through.', ar: 'مابعتنش.', fr: "Ce n'est pas parti." },
    join: { en: 'Join the room', ar: 'انضم للغرفة', fr: 'Rejoindre la salle' },
    leave: { en: 'Leave the room', ar: 'اطلع من الغرفة', fr: 'Quitter la salle' },
    joined: { en: 'You are in. Its activity reaches your bell.', ar: 'بقيت جوه. حركة الغرفة هتوصلك في الجرس.', fr: 'Vous êtes dedans.' },
    left: { en: 'You left the room.', ar: 'طلعت من الغرفة.', fr: 'Vous avez quitté.' },
    joinNote: { en: 'Sign in to follow this room and get its activity in your bell.', ar: 'سجّل دخول عشان تتابع الغرفة وتوصلك حركتها في الجرس.', fr: 'Connectez-vous pour suivre cette salle.' },
    loading: { en: 'Loading the room…', ar: 'بيفتح الغرفة…', fr: 'Chargement…' },
    refresh: { en: 'Refresh', ar: 'تحديث', fr: 'Rafraîchir' },
    guest: { en: 'Guest', ar: 'زائر', fr: 'Invité' },
    needName: { en: 'Write the name that shows beside your message.', ar: 'اكتب الاسم اللي هيظهر جنب رسالتك.', fr: 'Écrivez le nom affiché à côté de votre message.' },
    ownerBadge: { en: 'Dr. Yousry', ar: 'د. رامي', fr: 'Dr Yousry' },
    readStory: { en: 'Open the story ↗', ar: 'افتح الخبر ↗', fr: "Ouvrir l'article ↗" },
    badName: { en: 'That name is too long, or it is an email. Keep it 60 characters and no address.', ar: 'الاسم طويل أو فيه بريد إلكتروني. خليه ٦٠ حرف بالكتير من غير إيميل.', fr: "Nom trop long, ou c'est une adresse e-mail. 60 caractères, sans adresse." }
  };

  /* the name this browser last used, and the one the account carries */
  var myName = '';
  function remembered() { try { return localStorage.getItem('drr_pubname') || ''; } catch (e) { return ''; } }
  function remember(n) { try { if (n) localStorage.setItem('drr_pubname', n); } catch (e) {} }
  function readCsrf() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (m && m[1]) return decodeURIComponent(m[1]);
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta && meta.content) return meta.content;
    } catch (e) {}
    return '';
  }

  function saveName(name, signed) {
    if (!signed || !name || name === myName) return Promise.resolve();
    return fetch('/api/me/name', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': readCsrf() },
      body: JSON.stringify({ name: name })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.ok) myName = name; })
      .catch(function () {});
  }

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
  function num(n) {
    try { return Number(n || 0).toLocaleString(lang() === 'ar' ? 'ar-EG' : lang()); }
    catch (e) { return String(n || 0); }
  }
  function when(ms) {
    var n = Number(ms);
    if (!n) return '';
    try {
      return new Date(n).toLocaleString(lang() === 'ar' ? 'ar-EG' : lang(),
        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  function api(path, opts) {
    var o = opts ? Object.assign({}, opts) : {};
    var method = String(o.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      o.headers = Object.assign({ 'x-csrf': readCsrf() }, o.headers || {});
      if (!o.credentials) o.credentials = 'include';
    }
    return fetch(path, o).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) {
        return { ok: r.ok, status: r.status, d: d };
      });
    });
  }

  /* ---------- the community page: the three rooms as cards ---------- */
  /* The lamp carries the room's recorded visitor count and the count of what
     was said in it, both read from /api/rooms (`visits` and `messages`). The
     numbers are drawn only once the route has answered: until then both stay
     hidden, so a card never shows a zero and then jumps to a real figure. */
  function countOf(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function rows() {
    var cards = document.querySelectorAll('.cm-room');
    if (!cards.length) return;
    api('/api/rooms').then(function (res) {
      var d = res.d;
      if (!d || !d.ok || !d.rooms) return;
      var bySlug = {};
      d.rooms.forEach(function (r) { bySlug[String(r.slug || r.sector || '').toLowerCase()] = r; });
      Array.prototype.forEach.call(cards, function (card) {
        var key = String(card.getAttribute('data-slug') || '').toLowerCase();
        if (!key) {
          var m = /[?&](sector|slug)=([^&]+)/.exec(card.getAttribute('href') || '');
          if (!m) return;
          key = decodeURIComponent(m[2]).toLowerCase();
        }
        var row = bySlug[key];
        if (!row) return;
        var visits = countOf(row.visits);
        var msgs = countOf(row.messages);
        var lamp = card.querySelector('.cm-lamp-num');
        if (lamp && visits !== null) {
          var n = lamp.querySelector('.cm-lamp-n');
          if (n) n.textContent = num(visits);
          lamp.hidden = false;
        }
        var cm = card.querySelector('.cm-room-comments');
        if (cm && msgs !== null) {
          var cn = cm.querySelector('.cm-comments-n');
          if (cn) cn.textContent = num(msgs);
          cm.hidden = false;
        }
      });
    }).catch(function () {});
  }

  /* ---------- room.html ---------- */
  function room() {
    var panel = document.getElementById('rm-panel');
    if (!panel) return;

    var q = new URLSearchParams(location.search);
    var slug = String(q.get('slug') || q.get('sector') || 'ai').toLowerCase();
    if (['ai', 'cyber', 'tech'].indexOf(slug) < 0) slug = 'ai';

    var listEl = document.getElementById('rm-list');
    var form = document.getElementById('rm-form');
    var bodyEl = document.getElementById('rm-body');
    var nameEl = document.getElementById('rm-name');
    var nameField = document.getElementById('rm-name-field');
    var sendEl = document.getElementById('rm-send');
    var stateEl = document.getElementById('rm-state');
    var joinEl = document.getElementById('rm-join');
    var metaEl = document.getElementById('rm-members');
    var titleEl = document.getElementById('cm-room-title');

    var signedIn = false;
    var isMember = false;
    var members = 0;

    function say(msg) {
      if (!stateEl) return;
      stateEl.textContent = msg || '';
      if (msg) setTimeout(function () { if (stateEl.textContent === msg) stateEl.textContent = ''; }, 4000);
    }

    /* the room always has the people who posted in it, so a zero from the
       count is never the truth: it falls back to the people in the list, and
       one member is never "1 members" (Dec 2026) */
    function peopleInList() {
      var seen = {};
      var n = 0;
      Array.prototype.forEach.call(document.querySelectorAll('.rm-msg-who'), function (el) {
        var who = String(el.textContent || '').trim();
        if (who && !seen[who]) { seen[who] = 1; n++; }
      });
      return n;
    }

    function paintMeta() {
      var shown = members > 0 ? members : peopleInList();
      if (metaEl) {
        metaEl.textContent = num(shown) + ' ' + t(shown === 1 ? S.memberOne : S.members);
      }
      if (!joinEl) return;
      if (!signedIn) {
        joinEl.hidden = true;
        var hint = document.getElementById('rm-join-note');
        if (hint) hint.hidden = false;
        return;
      }
      var hint2 = document.getElementById('rm-join-note');
      if (hint2) hint2.hidden = true;
      joinEl.hidden = false;
      joinEl.textContent = isMember ? t(S.leave) : t(S.join);
      joinEl.setAttribute('data-on', isMember ? '1' : '0');
    }

    /* a published story arrives as a message carrying a `story` object (only
       published story cards have one). It is drawn with the news card the
       news page prints — the picture, the Arabic summary, the RY shield in
       the corner — not as a line of text (Dec 2026). */
    function storyCard(story) {
      if (window.DRRStoryCard && typeof window.DRRStoryCard.build === 'function') {
        return window.DRRStoryCard.build({
          u: story.url || story.story_url || '',
          t: story.title || story.story_title || '',
          image: story.image || '',
          summary: story.summary || '',
          s: story.sector || story.s || slug,
          country: story.country || story.Country || '',
          src: story.source || story.src || '',
          d: story.published_at || story.at || ''
        }, {
          sector: story.sector || story.s || slug,
          onImageLoad: scrollBottom
        });
      }
      var card = el('a', 'rm-story');
      card.href = String(story.url || '#');
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      card.appendChild(el('b', 'rm-story-title', String(story.title || '').slice(0, 200)));
      return card;
    }

    function message(m) {
      var row = el('div', 'rm-msg');
      var head = el('div', 'rm-msg-head');
      head.appendChild(el('b', 'rm-msg-who', String(m.name || '').trim() || t(S.guest)));
      if (m.is_owner === true) head.appendChild(el('span', 'rm-msg-badge', t(S.ownerBadge)));
      if (m.at) head.appendChild(el('span', 'rm-msg-at', when(m.at)));
      row.appendChild(head);
      /* his own control: only his account sees it, and the route refuses
         everyone else (Dec 2026) */
      if (window.DRROwnerDelete && m.id) {
        var delBtn = window.DRROwnerDelete.button('room_message', m.id, function (ok, msg) {
          if (ok) { row.remove(); say(msg); return; }
          say(msg);
        });
        head.appendChild(delBtn);
      }
      var story = m.story && typeof m.story === 'object' ? m.story : null;
      if (story && story.url) row.appendChild(storyCard(story));
      if (String(m.body || '').trim()) {
        /* the message follows its own direction, so an English sentence in an
           Arabic room keeps its full stop at the end of the line */
        var bodyP = el('p', 'rm-msg-body', String(m.body || ''));
        bodyP.setAttribute('dir', 'auto');
        row.appendChild(bodyP);
      }
      return row;
    }

    /* the list opens on the newest message. Text reflows after the webfont and
       after a story picture lands, so scroll again once each of those settles:
       otherwise the last card sits half outside the list (Dec 2026) */
    var pinBottom = true;
    if (listEl) {
      listEl.addEventListener('scroll', function () {
        pinBottom = listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 24;
      }, { passive: true });
    }
    function scrollBottom() {
      if (listEl && pinBottom) listEl.scrollTop = listEl.scrollHeight;
    }

    function paintMessages(msgs) {
      if (!listEl) return;
      listEl.textContent = '';
      if (!msgs || !msgs.length) {
        listEl.appendChild(el('p', 'cm-note rm-empty', t(S.noMsg)));
        return;
      }
      msgs.forEach(function (m) { listEl.appendChild(message(m)); });
      pinBottom = true;
      scrollBottom();
      setTimeout(scrollBottom, 350);
      try {
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(scrollBottom);
      } catch (e) {}
      /* a message that grows after paint (webfont, a picture landing) must not
         leave the newest card half outside the list */
      try {
        if (window.ResizeObserver) {
          var ro = new ResizeObserver(scrollBottom);
          Array.prototype.forEach.call(listEl.children, function (c) { ro.observe(c); });
        }
      } catch (e) {}
    }

    function load() {
      return api('/api/room?slug=' + encodeURIComponent(slug) + '&limit=50').then(function (res) {
        var d = res.d;
        if (!d || !d.ok) {
          paintMessages([]);
          return;
        }
        var r = d.room || {};
        var nm = (lang() === 'ar' ? r.title_ar : r.title_en) || r.title_ar || r.title_en || slug;
        if (titleEl) titleEl.textContent = nm;
        members = Number(r.members) || 0;
        isMember = d.is_member === true;
        paintMeta();
        paintMessages(d.messages);
      }).catch(function () { paintMessages([]); });
    }

    function post(e) {
      if (e) e.preventDefault();
      var body = String((bodyEl && bodyEl.value) || '').trim();
      if (!body) { say(t(S.empty)); return; }
      if (body.length > 2000) { say(t(S.tooLong)); return; }
      var nm = String((nameEl && nameEl.value) || '').trim();
      if (!nm) { say(t(S.needName)); if (nameEl) nameEl.focus(); return; }
      if (nm.length > 60 || nm.indexOf('@') > -1) { say(t(S.badName)); if (nameEl) nameEl.focus(); return; }
      if (sendEl) sendEl.disabled = true;
      var payload = { slug: slug, body: body };
      if (nm) payload.name = nm;
      remember(nm);
      saveName(nm, signedIn).then(function () { return api('/api/room', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }); }).then(function (res) {
        var d = res.d || {};
        if (res.ok && d.ok) {
          if (bodyEl) bodyEl.value = '';
          say(t(S.sent));
          load();
          return;
        }
        var err = String(d.error || '');
        if (err === 'too_long') say(t(S.tooLong));
        else if (err === 'rate_limited') say(t(S.rate));
        else if (err === 'empty') say(t(S.empty));
        else say(t(S.failed));
      }).catch(function () { say(t(S.failed)); })
        .then(function () { if (sendEl) sendEl.disabled = false; });
    }

    function joinToggle() {
      if (!signedIn || !joinEl) return;
      joinEl.disabled = true;
      api('/api/room/' + (isMember ? 'leave' : 'join'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: slug })
      }).then(function (res) {
        var d = res.d || {};
        if (res.ok && d.ok) {
          isMember = d.joined === true;
          if (typeof d.members === 'number') members = d.members;
          paintMeta();
          say(isMember ? t(S.joined) : t(S.left));
        }
      }).catch(function () {})
        .then(function () { joinEl.disabled = false; });
    }

    if (form) form.addEventListener('submit', post);
    if (joinEl) joinEl.addEventListener('click', joinToggle);

    /* the session decides whether the name field is needed and whether the
       join button makes sense; the room itself is public either way */
    /* the public name is chosen here by everyone: required for a guest,
       prefilled and editable when signed in (his note, Dec 2026) */
    api('/api/inbox').then(function (res) {
      var d = res.d;
      signedIn = !!(res.ok && d && d.ok !== false);
      var u = (signedIn && d && d.user) || null;
      myName = (u && (u.public_name || u.suggested_name || u.display_name || u.name)) || remembered();
      if (nameField) nameField.hidden = false;
      if (nameEl && myName && !nameEl.value) nameEl.value = myName;
      paintMeta();
    }).catch(function () {
      if (nameField) nameField.hidden = false;
      if (nameEl && remembered() && !nameEl.value) nameEl.value = remembered();
    });

    load();
  }

  function start() { rows(); room(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
