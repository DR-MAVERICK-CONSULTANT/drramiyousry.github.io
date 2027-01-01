/* =====================================================================
   The way in (Dec 2026)

   One control in the top bar of every page. It carries its words as
   data-en / data-ar / data-fr, the same way the rest of the site does, and
   follows the page language live: switching language re-reads the attributes
   without a reload.

   Two paths: visitor sign-in, or browsing without an email. There is no owner
   row on screen (Dec 2026 — the row itself was the hole): the sign-in page asks
   the API who this is, and the dashboard is only ever offered to a session the
   API names the owner.
   ===================================================================== */
(function () {
  'use strict';

  function lang() {
    return (document.documentElement.getAttribute('lang') || 'en').slice(0, 2);
  }

  var S = {
    signin: { en: 'Sign in', ar: 'دخول', fr: 'Connexion' },
    owner: { en: 'Dashboard', ar: 'لوحة التحكم', fr: 'Tableau de bord' },
    user: { en: 'My page', ar: 'حسابي', fr: 'Ma page' },
    guest: { en: 'Guest', ar: 'زائر', fr: 'Invité' },
    title: { en: 'Sign in', ar: 'الدخول', fr: 'Connexion' },
    userPath: { en: 'Sign in with email', ar: 'دخول بإيميلي', fr: 'Connexion par e-mail' },
    userSub: { en: 'Your email and code, your inbox and notifications', ar: 'بريدك وكود التحقق، وصندوقك وإشعاراتك', fr: 'Votre e-mail et code, votre boîte et vos notifications' },
    guestPath: { en: 'Use without email', ar: 'استخدام من غير إيميل', fr: 'Sans e-mail' },
    guestSub: { en: 'Browse, read and discuss with no account, name optional', ar: 'تتصفح وتقرأ وتناقش من غير حساب، والاسم اختياري', fr: 'Naviguer, lire et discuter sans compte, nom facultatif' },
    leave: { en: 'Leave guest mode', ar: 'خروج من وضع الزائر', fr: 'Quitter le mode invité' },
    close: { en: 'Close', ar: 'إغلاق', fr: 'Fermer' },
    /* the signed-in menu: his name opens it, and the way out is in it
       (his note, Dec 2026 — he could not find how to sign out) */
    accountTitle: { en: 'Your account', ar: 'حسابك', fr: 'Votre compte' },
    myPage: { en: 'My page', ar: 'صفحتي', fr: 'Ma page' },
    myPageSub: { en: 'Your comments, reactions and messages', ar: 'تعليقاتك وتفاعلاتك ورسائلك', fr: 'Vos commentaires, réactions et messages' },
    dash: { en: 'Dashboard', ar: 'لوحة التحكم', fr: 'Tableau de bord' },
    dashSub: { en: 'Owner tools and the activity log', ar: 'أدوات المالك وسجل النشاط', fr: 'Outils du propriétaire et le journal' },
    logout: { en: 'Sign out', ar: 'تسجيل الخروج', fr: 'Se déconnecter' },
    logoutSub: { en: 'This device only', ar: 'على الجهاز ده بس', fr: 'Cet appareil uniquement' },
    logoutFail: { en: 'Could not sign out just now. Try again.', ar: 'مش قادرين نسجّل خروجك دلوقتي. جرب تاني.', fr: 'Déconnexion impossible. Réessayez.' }
  };

  function put(node, key) {
    var s = S[key];
    node.setAttribute('data-en', s.en);
    node.setAttribute('data-ar', s.ar);
    node.setAttribute('data-fr', s.fr);
    node.textContent = s[lang()] || s.en;
    return node;
  }

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  var state = { owner: false, signedIn: false, guest: false, name: '', named: false };
  try { state.guest = localStorage.getItem('drr_guest') === '1'; } catch (e) {}

  var wrap = el('span', 'entry-in');
  var btn = el('button', 'entry-in-btn');
  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-expanded', 'false');
  var label = put(el('span', 'entry-in-label'), 'signin');
  btn.appendChild(label);
  wrap.appendChild(btn);

  var panel = el('div', 'entry-in-panel');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  var head = put(el('div', 'entry-in-head'), 'title');
  panel.appendChild(head);

  /* one close control, in the same corner every time */
  var closeBtn = el('button', 'entry-in-x');
  closeBtn.type = 'button';
  put(closeBtn, 'close');
  closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });

  function close() { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  function open() { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); }

  function pathEl(titleKey, subKey, onClick, href) {
    var a = document.createElement(onClick ? 'button' : 'a');
    if (onClick) a.type = 'button'; else a.href = href || 'login.html';
    a.className = 'entry-in-path';
    a.appendChild(put(el('b'), titleKey));
    a.appendChild(put(el('small'), subKey));
    if (onClick) a.addEventListener('click', onClick);
    return a;
  }

  /* the cached things that belong to the account, never to the device */
  function clearLocal() {
    ['drr_rx', 'drr_liked', 'drr_act', 'drr_pubname', 'drr_guest'].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
  }

  function csrfTok() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (m && m[1]) return decodeURIComponent(m[1]);
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta && meta.content) return meta.content;
    } catch (e) {}
    return '';
  }

  function doLogout(row) {
    row.disabled = true;
    fetch('/api/auth/logout', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrfTok() },
      body: '{}'
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        return { status: r.status, ok: r.ok, d: d || {} };
      });
    })
      .then(function (res) {
        /* POST /api/auth/logout, body {}, session cookie, no csrf.
           A 400/401 «session_invalid» means there is no session left to end —
           the browser already has nothing to sign out of, so the right answer
           is to clear this device and say we are signed out, not to show an
           error. He hit exactly that on v13 (Dec 2026): the menu said
           «Could not sign out just now» while the same session also lost its
           owner row, both because the API saw no valid session. */
        var err = String((res.d && res.d.error) || '');
        var gone = res.status === 400 || res.status === 401 || err === 'session_invalid';
        if (!res.ok && !gone) throw new Error('failed');
        clearLocal();
        location.href = 'index.html';
      })
      .catch(function () {
        row.disabled = false;
        var note = panel.querySelector('.entry-in-note');
        if (!note) {
          note = el('p', 'entry-in-note');
          panel.appendChild(note);
        }
        put(note, 'logoutFail');
        note.hidden = false;
      });
  }

  function buildPaths() {
    panel.querySelectorAll('.entry-in-path, .entry-in-note').forEach(function (n) { n.remove(); });
    if (state.signedIn) {
      /* signed in: the way to his page, the dashboard when he owns the site,
         and the way out */
      panel.appendChild(pathEl('myPage', 'myPageSub', null, 'account.html'));
      if (state.owner) panel.appendChild(pathEl('dash', 'dashSub', null, 'dashboard.html'));
      var out = el('button', 'entry-in-path entry-in-out');
      out.type = 'button';
      out.appendChild(put(el('b'), 'logout'));
      out.appendChild(put(el('small'), 'logoutSub'));
      out.addEventListener('click', function () { doLogout(out); });
      panel.appendChild(out);
      return;
    }
    /* one way in for a visitor: the email. Who owns the site is decided by the
       server after the code, never by a row someone can tap (Dec 2026) */
    panel.appendChild(pathEl('userPath', 'userSub'));
    if (state.guest) {
      var leave = el('button', 'entry-in-path');
      leave.type = 'button';
      leave.appendChild(put(el('b'), 'leave'));
      leave.addEventListener('click', function () {
        try { localStorage.removeItem('drr_guest'); } catch (e) {}
        state.guest = false;
        paintLabel();
        buildPaths();
        close();
      });
      panel.appendChild(leave);
    } else {
      panel.appendChild(pathEl('guestPath', 'guestSub', function () {
        try { localStorage.setItem('drr_guest', '1'); } catch (e) {}
        state.guest = true;
        paintLabel();
        buildPaths();
        close();
      }));
    }
  }

  function paintLabel() {
    var key = state.owner ? 'owner' : (state.signedIn ? 'user' : (state.guest ? 'guest' : 'signin'));
    var nm = String(state.name || '').trim();
    /* once someone is signed in, the top bar says who they are, and falls
       back to the plain wording when the session carries no name */
    state.named = !!(state.signedIn && nm);
    if (state.named) {
      /* the name is the label: it carries itself in all three languages, so a
         later translation pass cannot turn it back into a word */
      label.textContent = nm;
      label.setAttribute('data-en', nm);
      label.setAttribute('data-ar', nm);
      label.setAttribute('data-fr', nm);
    } else put(label, key);
    btn.setAttribute('data-state', state.owner ? 'owner' : (state.signedIn ? 'user' : (state.guest ? 'guest' : 'out')));
    put(head, state.signedIn ? 'accountTitle' : 'title');
    /* the menu follows whoever is signed in: the session answers after the
       panel is built, so the rows are rebuilt here, not only at mount */
    buildPaths();
  }

  btn.addEventListener('click', function () {
    /* one control, one menu: his name opens it, and the page, the dashboard and
       signing out are all inside (his note, Dec 2026) */
    if (panel.hidden) open(); else close();
  });

  document.addEventListener('click', function (e) { if (!wrap.contains(e.target) && !panel.contains(e.target)) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* the page language changes: every string follows, without a reload */
  function retranslate() {
    [head, closeBtn].forEach(function (n) {
      var l = lang();
      var v = n.getAttribute('data-' + l);
      if (v) n.textContent = v;
    });
    if (!state.named) {
      var lv = label.getAttribute('data-' + lang());
      if (lv) label.textContent = lv;
    }
    panel.querySelectorAll('[data-en]').forEach(function (n) {
      var v = n.getAttribute('data-' + lang());
      if (v) n.textContent = v;
    });
  }
  new MutationObserver(retranslate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  function mount() {
    var bar = document.querySelector('.top-bar-right') || document.querySelector('.nav-actions');
    if (!bar || document.querySelector('.entry-in')) return;
    bar.insertBefore(wrap, bar.firstChild);
    panel.appendChild(closeBtn);
    document.body.appendChild(panel);
    buildPaths();
    paintLabel();
    /* the bell rides beside this control on every page. It keeps its own file
       so this one stays what it is: the way in. */
    if (!document.querySelector('script[data-notify]')) {
      var ns = document.createElement('script');
      ns.src = 'notify.js';
      ns.async = true;
      ns.setAttribute('data-notify', '1');
      document.head.appendChild(ns);
    }
    /* the theme switcher, in the site's own clothes instead of the browser's */
    if (!document.querySelector('script[data-theme]')) {
      var th = document.createElement('script');
      th.src = 'theme.js';
      th.async = true;
      th.setAttribute('data-theme', '1');
      document.head.appendChild(th);
    }
    /* and the quiet line for someone who cannot find what they came for */
    if (!document.querySelector('script[data-suggest]')) {
      var sg = document.createElement('script');
      sg.src = 'suggest.js';
      sg.async = true;
      sg.setAttribute('data-suggest', '1');
      document.head.appendChild(sg);
    }
  }

  /* The dashboard is owner-only, so it answers 200 for the owner and 403/401
     for everyone else: that is a second, independent way to know. It only ever
     adds the row, never removes it, so a failing inbox call cannot hide the
     dashboard from the owner. */
  function ownerProbe() {
    fetch('/api/owner/summary', { credentials: 'include' })
      .then(function (r) {
        if (r.status !== 200) return null;
        return r.json().catch(function () { return null; });
      })
      .then(function (d) {
        if (!d || d.ok === false) return;
        if (!state.owner) {
          state.owner = true;
          state.signedIn = true;
          paintLabel();
        }
      })
      .catch(function () {});
  }

  function who() {
    /* One session call per page load: prefill.js asks the same route, and two
       identical requests went out on every visit. Whichever file runs first
       starts the call, the other reuses it (Dec 2026). */
    var authSettled = false;
    var call = window.__drrInbox || (window.__drrInbox = fetch('/api/inbox', { credentials: 'include' })
      .then(function (r) {
        if (r.status === 401 || r.status === 403 || r.ok) authSettled = true;
        return r.ok ? r.json() : null;
      })
      .catch(function () { return null; }));
    call
      .then(function (d) {
        if (!d) { if (!authSettled) ownerProbe(); return; }
        state.signedIn = d.ok !== false;
        state.owner = d.is_owner === true;
        /* the session route answered, so its word stands, yes or no: the owner
           route is only the second answer when this call did not answer at all.
           Asking it again after a clear «no» is how a second door appears. */
        /* the chosen public name first: it is what the site shows everywhere
           (his note, Dec 2026), then the older fields */
        state.name = (d.user && (d.user.public_name || d.user.name || d.user.display_name || d.user.suggested_name)) || d.name || '';
        paintLabel();
      })
      .catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mount(); who(); });
  } else { mount(); who(); }
})();
