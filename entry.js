/* =====================================================================
   The way in (Dec 2026)

   One control in the top bar of every page. It carries its words as
   data-en / data-ar / data-fr, the same way the rest of the site does, and
   follows the page language live: switching language re-reads the attributes
   without a reload.

   Three paths: owner sign-in, visitor sign-in, or browsing without an email.
   The dashboard is only ever offered when the API says is_owner.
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
    ownerPath: { en: 'Owner sign-in', ar: 'دخول المالك', fr: 'Connexion propriétaire' },
    ownerSub: { en: 'Your email and code, then the dashboard', ar: 'بريدك وكود التحقق، وبعدها لوحة التحكم', fr: 'Votre e-mail et code, puis le tableau de bord' },
    userPath: { en: 'Sign in with email', ar: 'دخول بإيميلي', fr: 'Connexion par e-mail' },
    userSub: { en: 'Your email and code, your inbox and notifications', ar: 'بريدك وكود التحقق، وصندوقك وإشعاراتك', fr: 'Votre e-mail et code, votre boîte et vos notifications' },
    guestPath: { en: 'Use without email', ar: 'استخدام من غير إيميل', fr: 'Sans e-mail' },
    guestSub: { en: 'Browse, read and discuss with no account, name optional', ar: 'تتصفح وتقرأ وتناقش من غير حساب، والاسم اختياري', fr: 'Naviguer, lire et discuter sans compte, nom facultatif' },
    leave: { en: 'Leave guest mode', ar: 'خروج من وضع الزائر', fr: 'Quitter le mode invité' },
    close: { en: 'Close', ar: 'إغلاق', fr: 'Fermer' }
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

  function pathEl(titleKey, subKey, onClick) {
    var a = document.createElement(onClick ? 'button' : 'a');
    if (onClick) a.type = 'button'; else a.href = 'login.html';
    a.className = 'entry-in-path';
    a.appendChild(put(el('b'), titleKey));
    a.appendChild(put(el('small'), subKey));
    if (onClick) a.addEventListener('click', onClick);
    return a;
  }

  function buildPaths() {
    panel.querySelectorAll('.entry-in-path').forEach(function (n) { n.remove(); });
    panel.appendChild(pathEl('ownerPath', 'ownerSub'));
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
  }

  btn.addEventListener('click', function () {
    if (state.owner) { location.href = 'dashboard.html'; return; }
    if (state.signedIn) { location.href = 'account.html'; return; }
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

  function who() {
    fetch('/api/inbox', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        state.signedIn = d.ok !== false;
        state.owner = d.is_owner === true;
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
