/* =====================================================================
   «اقترح تحسين» (Dec 2026)

   A visitor who cannot find something has to have somewhere to say so that
   is not the private message form. This is that place: one field, an email
   if they want an answer, and it lands as a suggestion, never as a
   conversation with Dr. Yousry.

     POST /api/suggest {body, email?, name?, page?} -> 201 {ok, suggestion_id, at}
     errors: empty, too_long, bad_email, rate_limited
   ===================================================================== */
(function () {
  'use strict';

  var S = {
    link: { en: 'Suggest an improvement', ar: 'اقترح تحسين', fr: 'Suggérer une amélioration' },
    title: { en: 'Suggest an improvement', ar: 'اقترح تحسين', fr: 'Suggérer une amélioration' },
    sub: {
      en: 'One line about what is missing or what would be better. It reaches Dr. Yousry as a suggestion, not as a message.',
      ar: 'سطر واحد عن اللي ناقص أو اللي ممكن يبقى أحسن. بيوصل لد. رامي كاقتراح، مش كرسالة.',
      fr: 'Une ligne sur ce qui manque ou ce qui serait mieux. Cela arrive au Dr Yousry comme suggestion.'
    },
    field: { en: 'Your suggestion', ar: 'اقتراحك', fr: 'Votre suggestion' },
    email: { en: 'Your email (optional)', ar: 'بريدك (اختياري)', fr: 'Votre e-mail (facultatif)' },
    send: { en: 'Send the suggestion', ar: 'ابعت الاقتراح', fr: 'Envoyer la suggestion' },
    close: { en: 'Close', ar: 'إقفال', fr: 'Fermer' },
    empty: { en: 'Write the suggestion first.', ar: 'اكتب الاقتراح الأول.', fr: "Écrivez d'abord la suggestion." },
    tooLong: { en: 'That is too long.', ar: 'الاقتراح طويل أوي.', fr: 'Trop long.' },
    badEmail: { en: 'That email does not look right.', ar: 'الإيميل ده شكله مش مظبوط.', fr: "Cet e-mail n'a pas l'air juste." },
    rate: { en: 'One at a time, try again shortly.', ar: 'واحد ورا التاني، جرّب بعد شوية.', fr: 'Un à la fois.' },
    thanks: { en: 'Got it. Thank you.', ar: 'وصلني. شكرًا.', fr: 'Bien reçu. Merci.' },
    failed: { en: 'It did not go through.', ar: 'مابعتنش.', fr: "Ce n'est pas parti." }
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
  function put(node, key) {
    var s = S[key];
    node.setAttribute('data-en', s.en);
    node.setAttribute('data-ar', s.ar);
    node.setAttribute('data-fr', s.fr);
    node.textContent = t(s);
    return node;
  }

  var panel, bodyEl, mailEl, stateEl, sendEl;

  function build() {
    panel = el('div', 'sg-panel');
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');

    var head = el('div', 'sg-head');
    head.appendChild(put(el('b'), 'title'));
    var x = el('button', 'sg-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', t(S.close));
    x.addEventListener('click', close);
    head.appendChild(x);
    panel.appendChild(head);

    panel.appendChild(put(el('p', 'sg-sub'), 'sub'));

    var f1 = el('label', 'sg-field');
    f1.appendChild(put(el('span', 'sg-label'), 'field'));
    bodyEl = el('textarea', 'sg-input');
    bodyEl.rows = 3;
    bodyEl.maxLength = 1000;
    f1.appendChild(bodyEl);
    panel.appendChild(f1);

    var f2 = el('label', 'sg-field');
    f2.appendChild(put(el('span', 'sg-label'), 'email'));
    mailEl = el('input', 'sg-input');
    mailEl.type = 'email';
    mailEl.inputMode = 'email';
    mailEl.autocomplete = 'email';
    f2.appendChild(mailEl);
    panel.appendChild(f2);

    var foot = el('div', 'sg-foot');
    sendEl = el('button', 'sg-send');
    sendEl.type = 'button';
    put(sendEl, 'send');
    sendEl.addEventListener('click', send);
    stateEl = el('span', 'sg-state');
    foot.appendChild(sendEl);
    foot.appendChild(stateEl);
    panel.appendChild(foot);

    document.body.appendChild(panel);
  }

  function say(msg) {
    if (!stateEl) return;
    stateEl.textContent = msg || '';
    if (msg) setTimeout(function () { if (stateEl.textContent === msg) stateEl.textContent = ''; }, 5000);
  }

  function open() {
    if (!panel) build();
    panel.hidden = false;
    try { bodyEl.focus({ preventScroll: true }); } catch (e) {}
  }
  function close() { if (panel) panel.hidden = true; }

  function send() {
    var body = String(bodyEl.value || '').trim();
    var email = String(mailEl.value || '').trim();
    if (!body) { say(t(S.empty)); return; }
    if (body.length > 1000) { say(t(S.tooLong)); return; }
    sendEl.disabled = true;
    var payload = { body: body, page: (location.pathname.split('/').pop() || 'index.html') };
    if (email) payload.email = email;
    var csrf = '';
    try {
      var cm = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (cm && cm[1]) csrf = decodeURIComponent(cm[1]);
      else { var mt = document.querySelector('meta[name="csrf"]'); if (mt) csrf = mt.content || ''; }
    } catch (e) {}
    fetch('/api/suggest', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrf },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (d) {
        var err = String((d && d.error) || '');
        if (d && d.ok) {
          bodyEl.value = '';
          mailEl.value = '';
          say(t(S.thanks));
          setTimeout(close, 1400);
          return;
        }
        if (err === 'too_long') say(t(S.tooLong));
        else if (err === 'bad_email') say(t(S.badEmail));
        else if (err === 'rate_limited') say(t(S.rate));
        else if (err === 'empty') say(t(S.empty));
        else say(t(S.failed));
      })
      .catch(function () { say(t(S.failed)); })
      .then(function () { sendEl.disabled = false; });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel && !panel.hidden) close();
  });

  function retranslate() {
    if (!panel) return;
    panel.querySelectorAll('[data-en]').forEach(function (n) {
      var v = n.getAttribute('data-' + lang());
      if (v) n.textContent = v;
    });
  }
  new MutationObserver(retranslate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  function mount() {
    if (document.querySelector('.sg-link')) return;
    var privacy = document.querySelector('a[href="privacy.html"]');
    var link = el('a', 'sg-link');
    link.href = '#';
    put(link, 'link');
    link.addEventListener('click', function (e) { e.preventDefault(); open(); });
    if (privacy && privacy.parentNode) {
      var sep = el('span', 'sg-sep', ' · ');
      privacy.parentNode.insertBefore(sep, privacy.nextSibling);
      privacy.parentNode.insertBefore(link, sep.nextSibling);
    } else {
      var line = el('p', 'sg-line');
      line.appendChild(link);
      document.body.appendChild(line);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
