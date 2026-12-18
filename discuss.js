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

  if (storyEl) storyEl.textContent = title || m('story');

  /* who is writing: the same inbox call the rest of the site makes */
  fetch('/api/inbox', { credentials: 'include' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { signedIn = !!(d && d.ok !== false); })
    .catch(function () { signedIn = false; });

  check.addEventListener('change', function () {
    withEmail = check.checked;
    signin.hidden = !(withEmail && !signedIn);
    nameWrap.hidden = withEmail;
    sendBtn.disabled = withEmail && !signedIn;
  });

  function post(body, name, email) {
    /* the deployed contract: story_url is the story's own address, the same id
       featured and engagement use; the session cookie is what makes a post
       signed-in, not a flag in the body */
    var payload = { story_url: url, story_title: title, body: body };
    if (!email && name) payload.name = name;
    return fetch('/api/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
          var body = document.createElement('p');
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

  sendBtn.addEventListener('click', function () {
    var body = (textEl.value || '').trim();
    if (body.length < 2) { setState(m('needText'), 'error'); textEl.focus(); return; }
    if (withEmail && !signedIn) { setState(m('needSignin'), 'error'); return; }
    sendBtn.disabled = true;
    setState(m('sending'));
    post(body, withEmail ? '' : (nameEl.value || '').trim(), withEmail)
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
