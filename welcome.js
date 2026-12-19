/* ===== أول زيارة: التسجيل بالإيميل =====================================
   His note (Dec 2026): before the tour starts, a first-time visitor should
   read three things — registration is by email and a code arrives in the
   inbox (OTP), registering opens 90% of the site's services, and the site can
   be used without registering at all.

   Rules it keeps: shown once per visitor, never again after a dismissal or a
   sign-up; it does not block the page (no backdrop, the page still scrolls);
   and dismissing it never stops the tour — the tour waits for it and then
   starts, exactly as it would have. */
(function () {
  'use strict';
  var KEY = 'drr_welcome_v1';
  var seen = false;
  try { seen = !!localStorage.getItem(KEY); } catch (e) {}
  if (seen) { window.__welcomeOpen = false; return; }

  /* the site's own language key first (script.js keeps drr_lang), then the
     page's lang attribute, Arabic as the last resort */
  function lang() {
    var l = '';
    try { l = localStorage.getItem('drr_lang') || ''; } catch (e) {}
    l = l || document.documentElement.getAttribute('lang') || 'ar';
    return String(l).toLowerCase().slice(0, 2);
  }
  function t(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* «سجّل» opens the site's own sign-in control, the one in the top strip —
     the same flow, the same panel, not a second way in. Only if that control
     is missing on the page does it fall back to the login page. */
  function openSiteSignIn() {
    var btn = document.querySelector('.entry-in-btn, .entry-in > button, .entry-in button, #entry-btn');
    if (btn) { btn.click(); return true; }
    return false;
  }

  function done(goToLogin) {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    window.__welcomeOpen = false;
    var box = document.getElementById('drr-welcome');
    if (box) box.remove();
    try { document.dispatchEvent(new CustomEvent('drr:welcome-done')); } catch (e) {}
    if (goToLogin && !openSiteSignIn()) location.href = 'login.html';
  }

  function build() {
    if (document.getElementById('drr-welcome')) return;
    var box = el('div', 'drr-welcome');
    box.id = 'drr-welcome';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'false');
    box.setAttribute('aria-labelledby', 'drr-welcome-title');

    var close = el('button', 'drr-welcome-x', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', t('Close', 'إغلاق', 'Fermer'));
    close.addEventListener('click', function () { done(false); });
    box.appendChild(close);

    box.appendChild(el('b', 'drr-welcome-title', t(
      'Registration is by email',
      'التسجيل بالإيميل',
      'L\'inscription se fait par e-mail')));
    box.querySelector('.drr-welcome-title').id = 'drr-welcome-title';

    var list = el('ul', 'drr-welcome-list');
    var items = [
      t('You enter your email and a code arrives in your inbox — you sign in with that code (OTP).',
        'بتكتب إيميلك، وبيوصلك كود على بريدك، وبتدخل بيه (OTP).',
        'Vous saisissez votre e-mail, un code arrive dans votre boîte et vous vous connectez avec (OTP).'),
      t('Registering opens 90% of the site\'s services.',
        'التسجيل بيفتح لك ٩٠٪ من خدمات الموقع.',
        'L\'inscription ouvre 90 % des services du site.'),
      t('You can use the site without registering.',
        'وتقدر تستخدم الموقع من غير تسجيل.',
        'Vous pouvez utiliser le site sans vous inscrire.')
    ];
    items.forEach(function (line) {
      var li = document.createElement('li');
      li.textContent = line;
      list.appendChild(li);
    });
    box.appendChild(list);

    var row = el('div', 'drr-welcome-actions');
    var reg = el('button', 'drr-welcome-ok', t('Register', 'سجّل', 'S\'inscrire'));
    reg.type = 'button';
    reg.addEventListener('click', function () { done(true); });
    var skip = el('button', 'drr-welcome-skip', t('Not now', 'متسجلش', 'Pas maintenant'));
    skip.type = 'button';
    skip.addEventListener('click', function () { done(false); });
    row.appendChild(reg);
    row.appendChild(skip);
    box.appendChild(row);

    document.body.appendChild(box);
    window.__welcomeOpen = true;
  }

  function start() {
    /* the tour is not held up by a slow page: the sheet goes up as soon as the
       body exists, and the tour waits for the event, not for the sheet */
    build();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
