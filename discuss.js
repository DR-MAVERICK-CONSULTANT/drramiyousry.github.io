/* =====================================================================
   «ناقش» — the discussion of one story (Dec 2026)

   The button on a card opens this page for that story, never the contact
   form. Two ways to write, one checkmark to choose between them:

     with email   the visitor signs in, the comment is tied to the account,
                  and the reply reaches them in their inbox
     without      a name is optional, the comment posts straight away, and
                  nobody has to sign up

   The choice is one toggle, not two separate buttons, on this page and on
   every card that opens it.
   ===================================================================== */
(function () {
  'use strict';

  var L = function () { return (document.documentElement.getAttribute('lang') || 'en').slice(0, 2); };
  var MSG = {
    needText: { en: 'Write your comment first.', ar: 'اكتب تعليقك الأول.', fr: "Écrivez d'abord votre commentaire." },
    needSignin: { en: 'Writing with an email needs a sign-in.', ar: 'الكتابة بالإيميل محتاجة تسجيل دخول.', fr: 'Écrire avec un e-mail demande une connexion.' },
    sending: { en: 'Publishing…', ar: 'بننشر…', fr: 'Publication…' },
    sentEmail: { en: 'Your comment is published, and the reply will reach your inbox.', ar: 'تعليقك اتنشر، والرد هيوصلك في صندوقك.', fr: 'Votre commentaire est publié, la réponse arrivera dans votre boîte.' },
    sentGuest: { en: 'Your comment is published without an email.', ar: 'تعليقك اتنشر من غير إيميل.', fr: 'Votre commentaire est publié sans e-mail.' },
    noRoute: { en: 'Comments are not connected to the API yet (/api/comment is missing). Your words were kept, but nothing was published.', ar: 'التعليقات لسه مش متوصّلة بالـAPI (راوت /api/comment مش موجود). كلامك اتكتب بس ماتنشرش.', fr: "Les commentaires ne sont pas encore reliés à l'API (/api/comment manquant). Rien n'a été publié." },
    session: { en: 'The session ended. Sign in again, or write without an email.', ar: 'الجلسة انتهت، سجّل الدخول تاني أو اكتب من غير إيميل.', fr: 'Session terminée. Reconnectez-vous, ou écrivez sans e-mail.' },
    failed: { en: 'The comment was not published', ar: 'التعليق ماتنشرش', fr: "Le commentaire n'a pas été publié" },
    offline: { en: 'Cannot reach the server. Try again.', ar: 'مش قادر أوصل للسيرفر. جرّب تاني.', fr: 'Serveur injoignable. Réessayez.' },
    story: { en: 'The story', ar: 'الخبر', fr: 'L article' }
  };
  MSG.needName = { ar: 'اكتب الاسم اللي هيظهر جنب تعليقك.', en: 'Write the name that shows beside your comment.', fr: 'Écrivez le nom affiché à côté de votre commentaire.' };
  MSG.badName = { ar: 'الاسم طويل أو فيه بريد إلكتروني. خليه 60 حرف بالكتير من غير إيميل.', en: 'That name is too long, or it is an email. Keep it 60 characters and no address.', fr: "Nom trop long, ou c'est une adresse e-mail. 60 caractères, sans adresse." };
  function m(key) { var r = MSG[key]; return r[L()] || r.en; }
  var BASE = (window.SITE_CONFIG && window.SITE_CONFIG.apiUrl) || '';
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search);
  var title = (q.get('t') || '').trim();
  var url = (q.get('u') || '').trim();
  var withEmail = false;
  var signedIn = false;

  var stateEl = $('dsc-state');
  var check = $('dsc-with-email');
  var signin = $('dsc-signin');
  var nameWrap = $('dsc-name-wrap');
  var nameEl = $('dsc-name');
  var textEl = $('dsc-text');
  var sendBtn = $('dsc-send');
  var storyEl = $('dsc-story');

  function setState(text, kind) {
    if (!stateEl) return;
    if (!text) { stateEl.hidden = true; stateEl.textContent = ''; return; }
    stateEl.hidden = false;
    stateEl.textContent = text;
    if (kind) stateEl.setAttribute('data-kind', kind); else stateEl.removeAttribute('data-kind');
  }

  /* The story wears its news card here, always (Dec 2026).
     The card is what carries the three reactions and the comment count on this
     page, and it used to be built only when the link arrived with the picture
     or the summary. A link that came from the comment count, or from a card
     that passed nothing but the title and the address, printed a bare headline
     instead, so the reactions were missing with it. The card is now built from
     whatever the link carries: the title and the address are enough, the
     picture and the summary are used when they are there. */
  function buildStory() {
    if (!storyEl) return;
    var pic = (q.get('i') || '').trim();
    var sum = (q.get('s') || '').trim();
    var sec = (q.get('k') || '').trim();
    if (window.DRRStoryCard && typeof window.DRRStoryCard.build === 'function') {
      storyEl.textContent = '';
      storyEl.classList.add('dsc-story-card');
      storyEl.appendChild(window.DRRStoryCard.build(
        { u: url, t: title, image: pic, summary: sum, s: sec, country: (q.get('c') || '').trim() },
        { sector: sec }));
      return;
    }
    /* the card component is not on the page: the headline is still the story */
    storyEl.textContent = title || m('story');
  }
  if (storyEl) {
    if (window.DRRStoryCard) buildStory();
    else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildStory);
    else buildStory();
  }

  /* who is writing, and under what name. Everyone picks the public name; a
     signed-in visitor gets it prefilled with the backend's suggestion and can
     change it, a guest has to write one (his note, Dec 2026). */
  var me = null, myName = '';
  var oldWrap = $('dsc-old-wrap');
  var oldBox = $('dsc-update-old');

  function remembered() { try { return localStorage.getItem('drr_pubname') || ''; } catch (e) { return ''; } }
  function remember(n) { try { if (n) localStorage.setItem('drr_pubname', n); } catch (e) {} }

  (window.__drrInbox || (window.__drrInbox = fetch('/api/inbox', { credentials: 'include' })
    .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })))
    .then(function (d) {
      signedIn = !!(d && d.ok !== false);
      me = (signedIn && d.user) || null;
      myName = (me && (me.public_name || me.suggested_name || me.display_name || me.name)) || remembered();
      if (nameEl && myName && !nameEl.value) nameEl.value = myName;
      if (oldWrap) oldWrap.hidden = !signedIn;
    })
    .catch(function () {
      signedIn = false;
      if (nameEl && remembered() && !nameEl.value) nameEl.value = remembered();
    });

  check.addEventListener('change', function () {
    withEmail = check.checked;
    signin.hidden = !(withEmail && !signedIn);
    /* the public name stays asked for either way */
    if (nameWrap) nameWrap.hidden = false;
    sendBtn.disabled = withEmail && !signedIn;
  });

  function readCsrf() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (m && m[1]) return decodeURIComponent(m[1]);
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta && meta.content) return meta.content;
    } catch (e) {}
    return '';
  }

  function post(body, name, email) {
    /* the deployed contract: story_url is the story's own address, the same id
       featured and engagement use; the session cookie is what makes a post
       signed-in, not a flag in the body */
    var payload = { story_url: url, story_title: title, body: body };
    if (!email && name) payload.name = name;
    return fetch('/api/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf': readCsrf() },
      credentials: 'include',
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) {
        return { ok: res.ok, status: res.status, data: d };
      });
    });
  }

  var listEl = document.getElementById('dsc-list');

  function relTime(ms) {
    var d = Date.now() - Number(ms || 0);
    var min = Math.round(d / 60000);
    var l = L();
    if (min < 1) return l === 'ar' ? 'الآن' : (l === 'fr' ? "à l'instant" : 'just now');
    if (min < 60) return l === 'ar' ? ('قبل ' + min + ' دقيقة') : (l === 'fr' ? ('il y a ' + min + ' min') : (min + ' min ago'));
    var h = Math.round(min / 60);
    if (h < 24) return l === 'ar' ? ('قبل ' + h + ' ساعة') : (l === 'fr' ? ('il y a ' + h + ' h') : (h + ' h ago'));
    var days = Math.round(h / 24);
    return l === 'ar' ? ('قبل ' + days + ' يوم') : (l === 'fr' ? ('il y a ' + days + ' j') : (days + ' d ago'));
  }

  function loadComments(markFirst) {
    if (!listEl) return Promise.resolve();
    var q = '?story=' + encodeURIComponent(url) + '&limit=50';
    return fetch('/api/comments' + q, { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : { comments: [] }; })
      .then(function (d) {
        var rows = (d && d.comments) || [];
        listEl.innerHTML = '';
        if (!rows.length) {
          var empty = document.createElement('p');
          empty.className = 'cm-note';
          empty.setAttribute('data-en', 'No comments yet — start it.');
          empty.setAttribute('data-ar', 'مفيش تعليقات لسه، ابدأ انت');
          empty.setAttribute('data-fr', 'Aucun commentaire — commencez.');
          empty.textContent = empty.getAttribute('data-' + L()) || empty.getAttribute('data-en');
          listEl.appendChild(empty);
          return;
        }
        rows.forEach(function (c) {
          var item = document.createElement('div');
          item.className = 'dsc-comment';
          var head = document.createElement('div');
          head.className = 'dsc-comment-head';
          var who = document.createElement('b');
          who.textContent = c.name || (L() === 'ar' ? 'زائر' : (L() === 'fr' ? 'Invité' : 'Guest'));
          var when = document.createElement('span');
          when.textContent = relTime(c.at);
          head.appendChild(who); head.appendChild(when);
          /* the owner's delete control, hidden until the API says it is him */
          if (window.DRROwnerDelete && c.id) {
            head.appendChild(window.DRROwnerDelete.button('comment', c.id, function (ok, msg) {
              var note = document.getElementById('dsc-state');
              if (ok) { item.remove(); if (note) { note.hidden = false; note.textContent = msg; } return; }
              if (note) { note.hidden = false; note.textContent = msg; }
            }));
          }
          var body = document.createElement('p');
          /* an English sentence inside an Arabic page keeps its own direction,
             so its full stop stays at its end instead of jumping to the front */
          body.setAttribute('dir', 'auto');
          body.textContent = c.body || '';
          item.appendChild(head); item.appendChild(body);
          listEl.appendChild(item);
        });
        /* the comment that was just written is the one the visitor looks for:
           mark it, and bring it into view instead of leaving it under the
           composer where nobody scrolls */
        if (markFirst && listEl.firstElementChild) {
          listEl.firstElementChild.classList.add('dsc-fresh');
          try {
            listEl.firstElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } catch (e) { listEl.firstElementChild.scrollIntoView(); }
        }
      })
      .catch(function () {});
  }

  loadComments();

  /* the chosen public name, sent to the backend once for the account so the
     next visit (and the top bar) carries it */
  function saveName(name) {
    if (!signedIn || !name) return Promise.resolve();
    if (myName && name === myName) return Promise.resolve();
    var csrf = readCsrf();
    var body = { name: name };
    if (oldBox && oldBox.checked) body.update_existing = true;
    return fetch('/api/me/name', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrf },
      body: JSON.stringify(body)
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.ok) myName = name; remember(name); })
      .catch(function () { remember(name); });
  }

  sendBtn.addEventListener('click', function () {
    var body = (textEl.value || '').trim();
    var chosen = (nameEl.value || '').trim();
    if (!chosen) {
      setState(m('needName'), 'error');
      if (nameEl) nameEl.focus();
      return;
    }
    if (chosen.length > 60 || chosen.indexOf('@') > -1) {
      setState(m('badName'), 'error');
      if (nameEl) nameEl.focus();
      return;
    }
    if (body.length < 2) { setState(m('needText'), 'error'); textEl.focus(); return; }
    if (withEmail && !signedIn) { setState(m('needSignin'), 'error'); return; }
    sendBtn.disabled = true;
    setState(m('sending'));
    remember(chosen);
    saveName(chosen).then(function () {
      return post(body, chosen, withEmail);
    })
      .then(function (res) {
        if (res.ok) {
          setState(withEmail ? m('sentEmail') : m('sentGuest'), 'ok');
          textEl.value = '';
          loadComments(true);
          return;
        }
        var code = (res.data && res.data.error) || ('http_' + res.status);
        var ERRS = {
          empty: { ar: 'اكتب تعليقك الأول.', en: 'Write your comment first.', fr: "Écrivez d'abord votre commentaire." },
          too_long: { ar: 'التعليق طويل، خليه أقصر من 2000 حرف', en: 'The comment is too long: keep it under 2000 characters.', fr: 'Commentaire trop long : moins de 2000 caractères.' },
          bad_story: { ar: 'مش لاقي الخبر، ارجع افتحه تاني', en: 'The story was not found. Open it again.', fr: "Article introuvable. Rouvrez-le." },
          rate_limited: { ar: 'بعته كتير بسرعة، استنى شوية وجرب', en: 'Sent too fast. Wait a moment and try again.', fr: 'Envoyé trop vite. Attendez un instant.' }
        };
        if (ERRS[code]) { setState(ERRS[code][L()] || ERRS[code].en, 'error'); return; }
        if (res.status === 404 || code === 'no_route') {
          setState(m('noRoute'), 'error');
          return;
        }
        if (res.status === 401) { setState(m('session'), 'error'); return; }
        setState(m('failed') + ' (' + code + ').', 'error');
      })
      .catch(function () { setState(m('offline'), 'error'); })
      .then(function () { sendBtn.disabled = false; });
  });
})();
