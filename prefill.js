/* =====================================================================
   الزائر المسجّل: ما نسألوش عن حاجة إحنا عارفينها
   Follow والاستشارة وطلب الألبوم: لو فيه جلسة، الاسم بيتشال من الفورم
   بالكامل (إحنا عارفينه)، والإيميل بيظهر مليان من الجلسة ومقفول، وجنبه
   اختيار صريح: «أرسل على الإيميل ده» أو «إيميل تاني» — ولو اختار التاني
   الخانة تفضى ويتكتب فيها. الجلسة من GET /api/inbox (user/me).
   الزائر غير المسجّل أو لو النداء فشل: الفورم زي ما هو بالظبط.
   ===================================================================== */
(function () {
  'use strict';
  var cache = null;

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }

  function session() {
    if (cache) return Promise.resolve(cache);
    /* entry.js asks the same route on every page; reuse its call instead of
       sending a second identical request (Dec 2026) */
    var call = window.__drrInbox || (window.__drrInbox = fetch('/api/inbox', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) return null; return r.json(); })
      .catch(function () { return null; }));
    return call
      .then(function (d) {
        var me = d && (d.user || d.me);
        cache = (me && me.email) ? { email: String(me.email), name: String(me.name || '') } : null;
        return cache;
      })
      .catch(function () { return null; });
  }

  /* الاسم: يتشال من الشاشة، ويفضل في الفورم بالقييمة عشان الإرسال ما ينكسرش */
  function hideName(form, input, value) {
    input.value = value;
    input.removeAttribute('required');
    input.setAttribute('aria-hidden', 'true');
    input.tabIndex = -1;
    var label = input.id ? form.querySelector('label[for="' + input.id + '"]') : null;
    if (label) label.hidden = true;
    var grp = input.closest ? input.closest('.form-group') : null;
    if (grp) grp.hidden = true;
    input.hidden = true;
  }

  /* الإيميل: مليان من الجلسة ومقفول، وجنبه اختيار صريح بين إيميل الحساب وإيميل تاني */
  function emailChoice(form, mail, accountEmail) {
    if (form.querySelector('.pc-choice')) return;
    var host = (mail.closest && mail.closest('.form-group')) || mail;
    var box = document.createElement('div');
    box.className = 'pc-choice';
    box.innerHTML =
      '<label class="pc-opt"><input type="radio" name="pc-mail" value="session" checked/>' +
        '<span>' + t('Send to this email', 'أرسل على الإيميل ده', 'Envoyer à cet e-mail') + '</span></label>' +
      '<label class="pc-opt"><input type="radio" name="pc-mail" value="other"/>' +
        '<span>' + t('A different email', 'إيميل تاني', 'Un autre e-mail') + '</span></label>';
    host.insertAdjacentElement('afterend', box);

    function lock() {
      mail.value = accountEmail;
      mail.setAttribute('readonly', 'readonly');
      mail.classList.add('pc-locked');
      mail.setAttribute('title', t('Your account email', 'إيميل حسابك', 'E-mail de votre compte'));
    }
    function unlock() {
      mail.value = '';
      mail.removeAttribute('readonly');
      mail.classList.remove('pc-locked');
      mail.setAttribute('title', t('Type the email you want to use', 'اكتب الإيميل اللي تحبه', 'Saisissez l’e-mail à utiliser'));
      mail.focus();
    }
    box.addEventListener('change', function (e) {
      if (!e.target || e.target.name !== 'pc-mail') return;
      if (e.target.value === 'other') unlock(); else lock();
    });
    lock();
  }

  function apply(form) {
    if (!form || form.getAttribute('data-pc-prefilled')) return;
    session().then(function (me) {
      if (!me) return;
      if (form.getAttribute('data-pc-prefilled')) return;
      form.setAttribute('data-pc-prefilled', '1');
      var mail = form.querySelector('input[name="email"], #fp-email, #email');
      var name = form.querySelector('input[name="name"], #fp-name, #fullname');
      if (name && me.name) hideName(form, name, me.name);
      if (mail) emailChoice(form, mail, me.email);
    });
  }

  window.PCPrefill = { apply: apply, session: session };

  function run() {
    var gate = document.getElementById('gate-form');
    if (gate) apply(gate);
    var contact = document.getElementById('contact-form');
    if (contact) apply(contact);
    var follow = document.getElementById('fp-form');
    if (follow) apply(follow);
  }

  document.addEventListener('DOMContentLoaded', run);

  /* the Follow card and the contact form are built when they open: fill them there too */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('#band-follow, .band-follow, #nav-follow, .nav-follow, [data-contact-open], #nav-contact, a[href="#contact"], a[href$="#contact"]')) {
      setTimeout(run, 120);
      setTimeout(run, 400);
    }
  }, true);
})();
