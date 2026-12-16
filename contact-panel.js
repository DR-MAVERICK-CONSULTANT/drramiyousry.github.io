/* =====================================================================
   The Contact door.

   One panel, one id, opened from every place that means "reach him":
   the nav's Contact entry, the dock's contact button, the button the
   bottom section keeps, and any link that lands on home.html#contact.

   The message form is the page's own #contact-form, moved into the panel
   rather than copied, so there is one form, one set of ids and one submit
   handler. If this file never runs, the form stays where it was in the
   page and still works.
   ===================================================================== */
(function () {
  'use strict';

  var WHATSAPP = 'https://wa.me/14489958107';
  var LINKEDIN = 'https://www.linkedin.com/in/ramy-yousry';

  function lang() {
    return (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
  }
  function msg(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }
  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }

  function build() {
    if (document.getElementById('contact-pop')) return document.getElementById('contact-pop');

    var pop = el('div', 'follow-pop contact-pop');
    pop.id = 'contact-pop';
    pop.hidden = true;
    pop.setAttribute('aria-hidden', 'true');

    var card = el('div', 'follow-card contact-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'false');
    card.setAttribute('aria-labelledby', 'cp-title');

    var close = el('button', 'fp-close');
    close.id = 'cp-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = '&times;';

    var title = el('h3', 'fp-title');
    title.id = 'cp-title';
    title.setAttribute('data-en', 'Contact');
    title.setAttribute('data-ar', 'تواصل');
    title.setAttribute('data-fr', 'Contact');
    title.textContent = msg('Contact', 'تواصل', 'Contact');

    var sub = el('p', 'fp-sub');
    sub.setAttribute('data-en', 'Send a message, or reach him on WhatsApp or LinkedIn.');
    sub.setAttribute('data-ar', 'أرسل رسالة، أو تواصل معه على واتساب أو لينكدإن.');
    sub.setAttribute('data-fr', 'Envoyez un message, ou joignez-le sur WhatsApp ou LinkedIn.');
    sub.textContent = msg(
      'Send a message, or reach him on WhatsApp or LinkedIn.',
      'أرسل رسالة، أو تواصل معه على واتساب أو لينكدإن.',
      'Envoyez un message, ou joignez-le sur WhatsApp ou LinkedIn.'
    );

    var slot = el('div', 'cp-form-slot');
    slot.id = 'cp-form-slot';

    var lines = el('div', 'cp-lines');
    lines.appendChild(directLine('cp-wa', WHATSAPP, msg('WhatsApp', 'واتساب', 'WhatsApp'),
      msg('Message him on WhatsApp', 'راسله على واتساب', 'Écrire sur WhatsApp'), 'wa'));
    lines.appendChild(directLine('cp-li', LINKEDIN, 'LinkedIn',
      msg('His profile on LinkedIn', 'ملفه على لينكدإن', 'Son profil LinkedIn'), 'li'));

    /* The card is three parts, so the panel can never grow past the screen:
       a fixed head that keeps the close button reachable, a body that scrolls
       inside whatever height is left, and the form's own submit button pinned
       to the foot of that body. On a 900px-tall window the panel used to open
       at y 463 and run to 1255, leaving "Send & Register" 180px below the
       bottom edge with no way to reach it. */
    var head = el('div', 'cp-head');
    head.appendChild(close);
    head.appendChild(title);
    head.appendChild(sub);
    var body = el('div', 'cp-body');
    body.id = 'cp-body';
    body.appendChild(slot);
    body.appendChild(lines);
    card.appendChild(head);
    card.appendChild(body);
    pop.appendChild(card);
    document.body.appendChild(pop);

    /* the page's own form, moved in whole */
    var form = document.getElementById('contact-form');
    var source = document.getElementById('contact-form-source');
    if (form) slot.appendChild(form);
    if (source && !source.querySelector('form')) source.remove();
    var wrapper = document.querySelector('.contact-form-wrapper');
    if (wrapper && !wrapper.querySelector('form')) wrapper.remove();

    close.addEventListener('click', function () { hide(); });
    document.addEventListener('click', function (e) {
      if (!pop || pop.hidden) return;
      if (e.target && e.target.closest && e.target.closest('#contact-pop')) return;
      if (e.target && e.target.closest && e.target.closest('[data-contact-open]')) return;
      hide();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !pop.hidden) hide();
    });
    return pop;
  }

  function directLine(cls, href, name, note, icon) {
    var a = el('a', 'cp-line ' + cls);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    var mark = el('span', 'cp-line-mark');
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = icon === 'wa'
      ? '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.08-.12-.28-.2-.57-.35M12.05 21.8a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M3 9h4v12H3zM9 9h3.8v1.7h.05a4.17 4.17 0 0 1 3.75-2.06c4 0 4.74 2.63 4.74 6.05V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.84 0-2.12 1.44-2.12 2.9V21H9z"/></svg>';
    var text = el('span', 'cp-line-text');
    var strong = el('strong', null);
    strong.textContent = name;
    var small = el('span', 'cp-line-note');
    small.textContent = note;
    text.appendChild(strong);
    text.appendChild(small);
    a.appendChild(mark);
    a.appendChild(text);
    return a;
  }

  var pop = null, lastFocus = null;

  /* the panel is only ever allowed to sit inside the window: its top is pushed
     up until the whole card fits, and it is nudged left if it would run off the
     inline end. On a phone it is a bottom sheet, so the CSS owns it there. */
  function fitToViewport(pop) {
    if (!pop || pop.hidden) return;
    if (window.matchMedia('(max-width: 768px)').matches) return;
    var vh = window.innerHeight, vw = window.innerWidth;
    var r = pop.getBoundingClientRect();
    if (!r.height) return;
    var top = r.top;
    if (top + r.height > vh - 8 || top < 8) {
      top = Math.max(8, Math.min(top, vh - r.height - 12));
      pop.style.setProperty('--fp-y', Math.round(top) + 'px');
    }
    var r2 = pop.getBoundingClientRect();
    if (r2.right > vw - 8 || r2.left < 8) {
      pop.style.setProperty('--fp-x', Math.round(Math.max(8, Math.min(r2.left, vw - r2.width - 12))) + 'px');
    }
  }

  function show(triggerEl) {
    pop = pop || build();
    if (!pop) return;
    lastFocus = document.activeElement;
    if (window.matchMedia('(max-width: 768px)').matches) {
      pop.style.removeProperty('--fp-x');
      pop.style.removeProperty('--fp-y');
    } else {
      /* the door opens beside the control that was actually used. Reading the
         first [data-contact-open] in the document put the panel down at the
         in-page button, which is off screen when the dock is what was clicked. */
      var trigger = triggerEl || document.querySelector('[data-contact-open]');
      var r = trigger ? trigger.getBoundingClientRect() : null;
      var x = r ? r.left : 24;
      var y = r ? r.bottom + 10 : 96;
      pop.style.setProperty('--fp-x', Math.round(Math.max(12, Math.min(x, window.innerWidth - 352))) + 'px');
      pop.style.setProperty('--fp-y', Math.round(Math.max(12, Math.min(y, window.innerHeight - 120))) + 'px');
    }
    pop.hidden = false;
    pop.setAttribute('aria-hidden', 'false');
    /* Pull it into the viewport after it has actually laid out. Measuring in the
       same tick as `hidden = false` read a half-built card, so the clamp silently
       did nothing and the panel opened with its submit button off screen. The
       same clamp runs again whenever the card's height changes (a long error
       line, a font arriving), so the panel can never end up half off screen. */
    fitToViewport(pop);
    /* the card lives inside build(), so ask the panel for it instead of
       reaching for a variable that is not in this scope */
    var cardEl = pop.querySelector('.contact-card');
    if (window.ResizeObserver && cardEl && !cardEl.__roFit) {
      cardEl.__roFit = new ResizeObserver(function () { fitToViewport(pop); });
      cardEl.__roFit.observe(cardEl);
    }
    var first = pop.querySelector('input, textarea');
    if (first) first.focus();
  }
  function hide() {
    if (!pop) return;
    pop.hidden = true;
    pop.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function wire() {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest
        ? e.target.closest('[data-contact-open], #nav-contact, .nav-contact, a[href="#contact"], a[href^="#contact"]')
        : null;
      if (!t) return;
      /* a link to another page keeps its own behaviour; that page opens the
         door itself when it lands on #contact */
      if (t.tagName === 'A' && t.getAttribute('href') && t.getAttribute('href').charAt(0) !== '#') return;
      e.preventDefault();
      /* from inside the assistant, close the chat first: one door at a time */
      var chat = t.closest && t.closest('#ai-chat-modal');
      if (chat) chat.style.display = 'none';
      show(t);
    });
    /* anything that lands on #contact opens the door instead of scrolling to
       an empty section */
    if (location.hash === '#contact') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { setTimeout(show, 60); });
      } else {
        setTimeout(show, 60);
      }
    }
    window.addEventListener('hashchange', function () {
      if (location.hash === '#contact') show();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { pop = build(); wire(); });
  } else {
    pop = build();
    wire();
  }

  window.DRRContact = { open: show, close: hide };
})();
