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
    /* /api/inbox answers who is signed in but never the address; the visitor's
       own export is the one route that hands back their email, and it is their
       own record, read with their own session. */
    var call = window.__drrMe || (window.__drrMe = fetch('/api/me/export', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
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

  /* الإيميل: مليان من الجلسة، ومفتوح للتعديل — يقدر يبعت من عنوان تاني لو حب */
  function emailChoice(form, mail, accountEmail) {
    mail.value = accountEmail;
    mail.removeAttribute('readonly');
    mail.classList.remove('pc-locked');
    mail.setAttribute('title', t('Your account email — you can change it', 'إيميل حسابك — تقدر تغيّره', 'L’e-mail de votre compte — modifiable'));
    var host = (mail.closest && mail.closest('.form-group')) || mail;
    if (form.querySelector('.pc-hint')) return;
    var hint = document.createElement('span');
    hint.className = 'pc-hint';
    hint.textContent = t('Filled in from your account. Change it to send from another address.',
      'متعبّي من حسابك. غيّره لو عايز تبعت من عنوان تاني.',
      'Rempli depuis votre compte. Modifiez-le pour envoyer depuis une autre adresse.');
    host.insertAdjacentElement('afterend', hint);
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
