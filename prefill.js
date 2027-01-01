/* =====================================================================
   Signed-in requester flow & alternate email OTP verification:
   - Confirms explicitly that post-login requests (Follow, Consultation,
     Album access) default to the user's signed-in email.
   - Offers two explicit actions: "Send with this email" (locked) or
     "Use another email".
   - Choosing another email opens an accessible verification modal that:
       1) sends a 6-digit OTP to the new email (/api/email/alt/request)
       2) verifies the code (/api/email/alt/verify) and attaches alt_proof
       3) lets Follow send the subscription confirmation email to that new
          inbox while keeping the request linked to the signed-in account.
   ===================================================================== */
(function () {
  'use strict';
  var cache = null;
  var modalEl = null;
  var activeCtx = null;

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }
  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function readCsrf() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      return m && m[1] ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  }

  function session() {
    if (cache) return Promise.resolve(cache);
    var inboxCall = window.__drrInbox || (window.__drrInbox = fetch('/api/inbox', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; }));
    return inboxCall.then(function (inx) {
      if (!inx || inx.ok === false) return null;
      var call = window.__drrMe || (window.__drrMe = fetch('/api/me/export', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
        .then(function (r) { if (!r.ok) return null; return r.json(); })
        .catch(function () { return null; }));
      return call.then(function (d) {
        var me = d && (d.user || d.me);
        cache = (me && me.email) ? { email: String(me.email).trim().toLowerCase(), name: String(me.name || '') } : null;
        return cache;
      });
    }).catch(function () { return null; });
  }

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

  function paintBar(box, form, mail, me) {
    var altEmail = String(form.dataset.pcAltEmail || '').trim().toLowerCase();
    var altProof = String(form.dataset.pcAltProof || '').trim();
    var usingAlt = !!(altEmail && altProof);
    var isFollow = form.id === 'fp-form';
    var qEl = box.querySelector('.pc-known-msg');
    var btnSame = box.querySelector('.pc-btn-same');
    var btnAlt = box.querySelector('.pc-btn-alt');

    if (usingAlt) {
      mail.value = altEmail;
      mail.readOnly = true;
      mail.classList.add('pc-locked');
      if (qEl) {
        qEl.innerHTML = t(
          '✓ Verified alternate email: <b dir="ltr">' + esc(altEmail) + '</b>. '
          + (isFollow ? 'A subscription confirmation email will be sent to this new inbox, while the request remains linked to your account (<b dir="ltr">' + esc(me.email) + '</b>).' : 'This request remains linked to your signed-in account (<b dir="ltr">' + esc(me.email) + '</b>).'),
          '✓ تم التحقق من البريد البديل: <b dir="ltr">' + esc(altEmail) + '</b>. '
          + (isFollow ? 'سيصلك الآن إيميل تأكيد الاشتراك داخل هذا البريد الجديد عند الإرسال، ويظل الطلب مسجلاً تحت حسابك (<b dir="ltr">' + esc(me.email) + '</b>).' : 'ويظل الطلب مسجلاً تحت حسابك المسجّل (<b dir="ltr">' + esc(me.email) + '</b>).'),
          '✓ Nouvel e-mail vérifié : <b dir="ltr">' + esc(altEmail) + '</b>. '
          + (isFollow ? 'Un e-mail de confirmation d’abonnement y sera envoyé, tout en restant lié à votre compte (<b dir="ltr">' + esc(me.email) + '</b>).' : 'Cette demande reste liée à votre compte (<b dir="ltr">' + esc(me.email) + '</b>).')
        );
      }
      if (btnSame) {
        btnSame.className = 'fp-alt pc-btn-same';
        btnSame.textContent = t('Use account email', 'إرسال بنفس بريدي المسجّل', 'Utiliser mon compte');
      }
      if (btnAlt) {
        btnAlt.className = 'fp-yes pc-btn-alt';
        btnAlt.textContent = t('Change again', 'تغيير لإيميل آخر', 'Changer encore');
      }
    } else {
      mail.value = me.email;
      mail.readOnly = true;
      mail.classList.add('pc-locked');
      if (qEl) {
        qEl.innerHTML = t(
          'Signed in as <b dir="ltr">' + esc(me.email) + '</b>. All consultations, follow-ups, and requests are confirmed on this account email.',
          'أنت مسجّل الدخول بـ <b dir="ltr">' + esc(me.email) + '</b> — جميع طلبات الاستشارة والمتابعة والطلبات التالية تُسجَّل على نفس الإيميل.',
          'Connecté avec <b dir="ltr">' + esc(me.email) + '</b>. Toutes vos demandes et abonnements utilisent cet e-mail.'
        );
      }
      if (btnSame) {
        btnSame.className = 'fp-yes pc-btn-same';
        btnSame.textContent = t('Send with this email', 'إرسال بنفس الإيميل', 'Envoyer avec cet e-mail');
      }
      if (btnAlt) {
        btnAlt.className = 'fp-alt pc-btn-alt';
        btnAlt.textContent = t('Use another email', 'إرسال بإيميل آخر', 'Utiliser un autre e-mail');
      }
    }
  }

  function mapErr(code) {
    if (code === 'same_email') return t('Enter a different email address from your account email.', 'أدخل بريداً مختلفاً عن بريدك المسجّل.', 'Entrez une adresse différente de votre compte.');
    if (code === 'bad_email') return t('Enter a valid email address.', 'أدخل بريداً إلكترونياً صحيحاً.', 'Entrez une adresse e-mail valide.');
    if (code === 'bad_code' || code === 'no_code') return t('The 6-digit code does not match. Check it and try again.', 'الكود غير صحيح. تأكد من الـ 6 أرقام وحاول مجدداً.', 'Code incorrect. Vérifiez les 6 chiffres.');
    if (code === 'code_expired') return t('This code expired. Request a new code.', 'انتهت صلاحية الكود. اطلب كوداً جديداً.', 'Ce code a expiré. Demandez-en un nouveau.');
    if (code === 'too_many_tries') return t('Too many wrong attempts. Request a new code.', 'محاولات خاطئة كثيرة. اطلب كوداً جديداً.', 'Trop d’essais. Demandez un nouveau code.');
    if (code === 'otp_address_cooldown') return t('Please wait a moment before requesting another code.', 'انتظر قليلاً قبل طلب كود جديد.', 'Patientez un instant avant un autre code.');
    if (code === 'otp_ip_hour' || code === 'otp_address_hour' || code === 'otp_daily' || code === 'otp_daily_cap') {
      return t('Too many code requests right now. Try again shortly.', 'طلبات أكواد كثيرة الآن. حاول بعد قليل.', 'Trop de demandes de code. Réessayez plus tard.');
    }
    if (code === 'private_backend_unavailable') return t('Email delivery is temporarily unavailable right now.', 'إرسال البريد غير متاح مؤقتاً الآن.', 'L’envoi d’e-mail est temporairement indisponible.');
    return t('Could not complete verification. Try again in a moment.', 'تعذّر إتمام التحقق الآن. حاول بعد قليل.', 'Vérification impossible. Réessayez plus tard.');
  }

  function ensureModal() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'pc-alt-modal';
    modalEl.className = 'pc-alt-modal';
    modalEl.hidden = true;
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML =
      '<div class="pc-alt-card" role="dialog" aria-modal="true" aria-labelledby="pc-alt-title">' +
        '<button type="button" class="pc-alt-close" id="pc-alt-close" aria-label="Close">&times;</button>' +
        '<h3 class="pc-alt-title" id="pc-alt-title"></h3>' +
        '<p class="pc-alt-sub" id="pc-alt-sub"></p>' +
        '<div id="pc-alt-step1">' +
          '<label class="pc-alt-lbl" for="pc-alt-input" id="pc-alt-lbl1"></label>' +
          '<input id="pc-alt-input" type="email" inputmode="email" autocomplete="email" class="pc-alt-inp"/>' +
          '<button type="button" class="fp-yes pc-alt-act" id="pc-alt-send"></button>' +
        '</div>' +
        '<div id="pc-alt-step2" hidden>' +
          '<p class="pc-alt-sent" id="pc-alt-sent"></p>' +
          '<label class="pc-alt-lbl" for="pc-alt-code" id="pc-alt-lbl2"></label>' +
          '<input id="pc-alt-code" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" class="pc-alt-inp pc-alt-code-inp" placeholder="000000"/>' +
          '<div class="pc-alt-actions">' +
            '<button type="button" class="fp-yes pc-alt-act" id="pc-alt-verify"></button>' +
            '<button type="button" class="fp-alt" id="pc-alt-back"></button>' +
          '</div>' +
        '</div>' +
        '<p class="pc-alt-status" id="pc-alt-status" role="status" aria-live="polite"></p>' +
      '</div>';
    document.body.appendChild(modalEl);

    var closeBtn = modalEl.querySelector('#pc-alt-close');
    var step1 = modalEl.querySelector('#pc-alt-step1');
    var step2 = modalEl.querySelector('#pc-alt-step2');
    var inpMail = modalEl.querySelector('#pc-alt-input');
    var inpCode = modalEl.querySelector('#pc-alt-code');
    var btnSend = modalEl.querySelector('#pc-alt-send');
    var btnVerify = modalEl.querySelector('#pc-alt-verify');
    var btnBack = modalEl.querySelector('#pc-alt-back');
    var st = modalEl.querySelector('#pc-alt-status');

    function setSt(text, kind) {
      st.textContent = text || '';
      st.className = 'pc-alt-status' + (kind ? ' is-' + kind : '');
    }
    function closeModal() {
      modalEl.hidden = true;
      modalEl.setAttribute('aria-hidden', 'true');
      activeCtx = null;
    }

    closeBtn.addEventListener('click', closeModal);
    modalEl.addEventListener('click', function (e) { if (e.target === modalEl) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modalEl && !modalEl.hidden) closeModal(); });

    btnBack.addEventListener('click', function () {
      step2.hidden = true;
      step1.hidden = false;
      inpCode.value = '';
      setSt('');
      inpMail.focus();
    });

    btnSend.addEventListener('click', function () {
      if (!activeCtx) return;
      var target = String(inpMail.value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(target)) {
        setSt(mapErr('bad_email'), 'error');
        inpMail.focus();
        return;
      }
      if (target === activeCtx.me.email) {
        setSt(mapErr('same_email'), 'error');
        inpMail.focus();
        return;
      }
      btnSend.disabled = true;
      setSt(t('Sending verification code…', 'جارٍ إرسال كود التحقق…', 'Envoi du code…'), 'info');
      fetch('/api/email/alt/request', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-csrf': readCsrf() },
        body: JSON.stringify({ email: target })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j || {} }; });
      }).then(function (res) {
        btnSend.disabled = false;
        if (!res.ok || !res.body.ok) {
          setSt(mapErr(res.body.error), 'error');
          return;
        }
        activeCtx.pendingEmail = res.body.email || target;
        step1.hidden = true;
        step2.hidden = false;
        modalEl.querySelector('#pc-alt-sent').innerHTML = t(
          'A 6-digit code was sent to <b dir="ltr">' + esc(activeCtx.pendingEmail) + '</b>.',
          'أرسلنا كود تحقق من ٦ أرقام إلى <b dir="ltr">' + esc(activeCtx.pendingEmail) + '</b>.',
          'Un code à 6 chiffres a été envoyé à <b dir="ltr">' + esc(activeCtx.pendingEmail) + '</b>.'
        );
        setSt('');
        inpCode.value = '';
        inpCode.focus();
      }).catch(function () {
        btnSend.disabled = false;
        setSt(mapErr('network'), 'error');
      });
    });

    btnVerify.addEventListener('click', function () {
      if (!activeCtx) return;
      var code = String(inpCode.value || '').replace(/\D/g, '');
      if (code.length !== 6) {
        setSt(mapErr('bad_code'), 'error');
        inpCode.focus();
        return;
      }
      btnVerify.disabled = true;
      setSt(t('Verifying…', 'جارٍ التحقق من الكود…', 'Vérification…'), 'info');
      fetch('/api/email/alt/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-csrf': readCsrf() },
        body: JSON.stringify({ email: activeCtx.pendingEmail, code: code })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j || {} }; });
      }).then(function (res) {
        btnVerify.disabled = false;
        if (!res.ok || !res.body.ok || !res.body.alt_proof) {
          setSt(mapErr(res.body.error), 'error');
          return;
        }
        var ctx = activeCtx;
        ctx.form.dataset.pcAltEmail = res.body.email || ctx.pendingEmail;
        ctx.form.dataset.pcAltProof = res.body.alt_proof;
        paintBar(ctx.box, ctx.form, ctx.mail, ctx.me);
        closeModal();
      }).catch(function () {
        btnVerify.disabled = false;
        setSt(mapErr('network'), 'error');
      });
    });

    return modalEl;
  }

  function openAltModal(form, mail, box, me, prefillAlt) {
    var m = ensureModal();
    activeCtx = { form: form, mail: mail, box: box, me: me, pendingEmail: '' };
    var isFollow = form.id === 'fp-form';
    m.querySelector('#pc-alt-title').textContent = t(
      'Verify another email', 'تغيير الإيميل لهذا الطلب', 'Vérifier un autre e-mail'
    );
    m.querySelector('#pc-alt-sub').textContent = t(
      isFollow
        ? 'First we send a 6-digit code to verify this inbox. After submitting Follow, a subscription confirmation link will be sent there too. Your signed-in account stays the same.'
        : 'First we send a 6-digit verification code to confirm this inbox. Your request stays linked to your signed-in account.',
      isFollow
        ? 'أولاً سنرسل كود تحقق من ٦ أرقام لتأكيد البريد الجديد، وبعد إرسال طلب المتابعة سيصلك إيميل تأكيد الاشتراك داخله. حسابك المسجّل يظل كما هو.'
        : 'أولاً سنرسل كود تحقق من ٦ أرقام للتأكد من ملكيتك للبريد الجديد، ويظل الطلب مسجلاً تحت حسابك الحالي.',
      isFollow
        ? 'Nous envoyons d’abord un code à 6 chiffres pour vérifier cette adresse, puis l’e-mail de confirmation d’abonnement. Votre compte reste inchangé.'
        : 'Nous envoyons d’abord un code à 6 chiffres pour vérifier cette adresse. Votre demande reste liée à votre compte.'
    );
    m.querySelector('#pc-alt-lbl1').textContent = t('New email address', 'الإيميل الجديد', 'Nouvelle adresse e-mail');
    m.querySelector('#pc-alt-lbl2').textContent = t('6-digit verification code', 'كود التحقق (٦ أرقام)', 'Code à 6 chiffres');
    m.querySelector('#pc-alt-send').textContent = t('Send verification code', 'إرسال كود التحقق', 'Envoyer le code');
    m.querySelector('#pc-alt-verify').textContent = t('Verify & use email', 'تأكيد الكود واستخدام الإيميل', 'Vérifier et utiliser');
    m.querySelector('#pc-alt-back').textContent = t('Change email', 'تعديل الإيميل', 'Modifier');
    m.querySelector('#pc-alt-step1').hidden = false;
    m.querySelector('#pc-alt-step2').hidden = true;
    var inp = m.querySelector('#pc-alt-input');
    inp.value = prefillAlt && prefillAlt !== me.email ? prefillAlt : '';
    m.querySelector('#pc-alt-code').value = '';
    var st = m.querySelector('#pc-alt-status');
    st.textContent = '';
    st.className = 'pc-alt-status';
    m.hidden = false;
    m.setAttribute('aria-hidden', 'false');
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 40);
  }

  function resetToAccount(form) {
    if (!form) return;
    delete form.dataset.pcAltEmail;
    delete form.dataset.pcAltProof;
    session().then(function (me) {
      if (!me) return;
      var mail = form.querySelector('input[name="email"], #fp-email, #email');
      var name = form.querySelector('input[name="name"], #fp-name, #fullname');
      var box = form.querySelector('.pc-known');
      if (name && me.name) hideName(form, name, me.name);
      if (mail && box) paintBar(box, form, mail, me);
    });
  }

  function setupBox(form, mail, me) {
    var box = form.querySelector('.pc-known');
    if (box) {
      paintBar(box, form, mail, me);
      return box;
    }
    box = document.createElement('div');
    box.className = 'fp-known pc-known';
    box.innerHTML =
      '<p class="fp-known-q pc-known-msg"></p>' +
      '<div class="fp-known-btns">' +
        '<button type="button" class="fp-yes pc-btn-same"></button>' +
        '<button type="button" class="fp-alt pc-btn-alt"></button>' +
      '</div>';

    var host = (mail.closest && mail.closest('.form-group')) || mail;
    var lbl = (!mail.closest || !mail.closest('.form-group')) && mail.id
      ? form.querySelector('label[for="' + mail.id + '"]')
      : null;
    if (lbl && lbl.parentNode === form) {
      lbl.insertAdjacentElement('beforebegin', box);
    } else if (host && host.parentNode) {
      host.insertAdjacentElement('afterend', box);
    }

    box.querySelector('.pc-btn-same').addEventListener('click', function () {
      resetToAccount(form);
    });
    box.querySelector('.pc-btn-alt').addEventListener('click', function () {
      openAltModal(form, mail, box, me, form.dataset.pcAltEmail || '');
    });

    paintBar(box, form, mail, me);
    return box;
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
      if (mail) setupBox(form, mail, me);
    });
  }

  function reapply(form) {
    if (!form) return;
    form.removeAttribute('data-pc-prefilled');
    delete form.dataset.pcAltEmail;
    delete form.dataset.pcAltProof;
    apply(form);
  }

  window.PCPrefill = {
    apply: apply,
    reapply: reapply,
    resetToAccount: resetToAccount,
    openAltModal: function (form) {
      session().then(function (me) {
        if (!me || !form) return;
        var mail = form.querySelector('input[name="email"], #fp-email, #email');
        var box = mail ? setupBox(form, mail, me) : null;
        if (mail && box) openAltModal(form, mail, box, me, mail.value || '');
      });
    },
    session: session
  };

  function run() {
    var gate = document.getElementById('gate-form');
    if (gate) apply(gate);
    var contact = document.getElementById('contact-form');
    if (contact) apply(contact);
    var follow = document.getElementById('fp-form');
    if (follow) apply(follow);
  }

  /* Guard capture listener: when signed in, no form can submit an unverified alternate email */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || ['contact-form', 'fp-form', 'gate-form'].indexOf(form.id) < 0) return;
    if (!cache) return;
    var mail = form.querySelector('input[name="email"], #fp-email, #email');
    if (!mail) return;
    var val = String(mail.value || '').trim().toLowerCase();
    var altEmail = String(form.dataset.pcAltEmail || '').trim().toLowerCase();
    var altProof = String(form.dataset.pcAltProof || '').trim();
    if (val === cache.email) return;
    if (altProof && altEmail && val === altEmail) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var box = setupBox(form, mail, cache);
    openAltModal(form, mail, box, cache, val);
  }, true);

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
