/* =====================================================================
   The tour: a spotlight coach-mark, not a card.

   The page is dimmed by one fixed veil whose shadow covers the screen and
   whose own box is the hole, so the element being explained is the only
   lit thing on it. One short line per step, Skip and Next always there.
   Steps live on different pages, so a step that belongs to another page
   navigates there and picks itself up again after the load.
   ===================================================================== */
(function () {
  'use strict';

  var KEY = 'drr_tour_v1';        /* set once the tour is finished or skipped */
  var PEND = 'drr_tour_step';     /* the step waiting for its page to load */

  /* The hero portrait has its own handler in assistant.js, but the decorative
     ring that sits over it takes the tap first, so the tour's line ("tap the
     photo") pointed at something that did nothing. The wrapper is what the
     visitor actually hits, so the wrapper opens the panel as well. This sits
     above the one-time check on purpose: the photo has to work for everyone,
     not only on a first visit. (Dec 2026) */
  (function heroPhoto() {
    function wire() {
      var w = document.querySelector('.hero-photo-wrapper');
      if (!w || w.getAttribute('data-tour-wired')) return;
      w.setAttribute('data-tour-wired', '1');
      w.style.cursor = 'pointer';
      function open(e) {
        if (typeof window.openAIChat !== 'function') return;
        window.openAIChat();
        if (e) { e.preventDefault(); e.stopPropagation(); }
      }
      w.addEventListener('click', open);
      w.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') open(e);
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
    else wire();
  })();
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}

  var STEPS = [
    /* landing */
    { page: 'index.html', sel: '.entry-photo',
      en: 'This is the personal page.', ar: 'دي الصفحة الشخصية.', fr: 'Voici la page personnelle.' },
    { page: 'index.html', sel: '.entry-row.rss',
      en: 'The news platform lives here.', ar: 'منصة الأخبار هنا.', fr: 'La plateforme d\'actualités est ici.' },
    { page: 'index.html', sel: '.entry-row.cm',
      en: 'The community: rooms, discussion and the week\'s top news.', ar: 'الكوميونيتي: غرف ونقاش وأهم أخبار الأسبوع.', fr: 'La communauté : salles, discussion et à la une de la semaine.' },
    { page: 'index.html', sel: '.entry-theme',
      en: 'Day or night, your choice.', ar: 'نهار أو ليل، زي ما تحب.', fr: 'Jour ou nuit, à votre choix.' },
    /* personal page */
    { page: 'home.html', sel: '#hero-photo-img',
      en: 'Tap the photo for the assistant.', ar: 'دوس على الصورة تفتح المساعد.', fr: 'Touchez la photo pour l\'assistant.' },
    { page: 'home.html', sel: '.hero-stats',
      en: 'The numbers at a glance.', ar: 'الأرقام في سطر.', fr: 'Les chiffres en un coup d\'œil.' },
    { page: 'home.html', sel: '#h-expertise',
      en: 'His expertise sits here.', ar: 'خبرته هنا.', fr: 'Son expertise est ici.' },
    { page: 'home.html', sel: '#about-consulting',
      en: 'His consulting work.', ar: 'شغل الاستشارات هنا.', fr: 'Ses missions de conseil.' },
    { page: 'home.html', sel: '#hero-ask',
      en: 'Ask the assistant anything.', ar: 'اسأل المساعد عن أي حاجة.', fr: 'Posez vos questions à l\'assistant.' },
    /* the four dock icons */
    { page: 'home.html', sel: '#whatsapp-float', dwell: 2200,
      en: 'WhatsApp, one tap away.', ar: 'واتساب على بعد دوسة.', fr: 'WhatsApp en un geste.' },
    { page: 'home.html', sel: '#home-float', dwell: 2200,
      en: 'Back to the top.', ar: 'ارجع لأول الصفحة.', fr: 'Retour en haut.' },
    { page: 'home.html', sel: '#contact-float', dwell: 2200,
      en: 'Contact him from here.', ar: 'تواصل معاه من هنا.', fr: 'Contactez-le ici.' },
    /* the pages inside */
    { page: 'expertise.html', sel: '.subpage-title',
      en: 'Expertise in detail.', ar: 'الخبرة بالتفصيل.', fr: 'L\'expertise en détail.' },
    { page: 'experience.html', sel: '.subpage-title',
      en: 'Experience, role by role.', ar: 'الخبرة، وظيفة وظيفة.', fr: 'L\'expérience, poste par poste.' },
    { page: 'portfolio.html', sel: '.subpage-title',
      en: 'Portfolio and resources.', ar: 'الأعمال والموارد.', fr: 'Réalisations et ressources.' },
    { page: 'certifications.html', sel: '.subpage-title',
      en: 'Certifications and training.', ar: 'الشهادات والتدريب.', fr: 'Certifications et formations.' },
    { page: 'conferences.html', sel: '.subpage-title',
      en: 'The conferences.', ar: 'المؤتمرات.', fr: 'Les conférences.' },
    { page: 'books.html', sel: '.subpage-title',
      en: 'His books.', ar: 'مؤلفاته.', fr: 'Ses livres.' },
    { page: 'gallery.html', sel: '.subpage-title',
      en: 'The gallery.', ar: 'المعرض.', fr: 'La galerie.' },
    { page: 'articles.html', sel: '.subpage-title',
      en: 'Articles and writing.', ar: 'المقالات والكتابة.', fr: 'Articles et écrits.' },
    /* news */
    { page: 'news.html', sel: '.band-region-btn', dwell: 3600, wait: 6000,
      ready: function () { return !!document.querySelector('.ticker-item') || document.querySelectorAll('#news-list .nc').length > 0; },
      en: 'Global news or MENA news.', ar: 'أخبار عالمية أو الشرق الأوسط.', fr: 'Actualités mondiales ou MENA.' },
    { page: 'news.html', sel: '.news-filters', dwell: 3600, wait: 6000,
      ready: function () { return document.querySelectorAll('#news-list .nc').length > 0; },
      en: 'Filter by AI, cyber or tech.', ar: 'فلتر بالذكاء أو الأمن أو التقنية.', fr: 'Filtrez par IA, cyber ou tech.' },
    { page: 'news.html', sel: '.ticker-row', dwell: 3600, wait: 6000,
      ready: function () { return !!document.querySelector('.ticker-item'); },
      en: 'The live strip, always moving.', ar: 'الشريط الحي، بيتحرك دايمًا.', fr: 'Le bandeau live, toujours en mouvement.' },
    { page: 'news.html', sel: '#band-follow', dwell: 3600, wait: 5000,
      en: 'Follow the news from here.', ar: 'تابع الأخبار من هنا.', fr: 'Suivez les actualités ici.' },
    /* community */
    { page: 'community.html', sel: '.cm-hero',
      en: 'The community page: his rooms and your inbox.', ar: 'صفحة الكوميونيتي: غرفه وصندوقك.', fr: 'La page communauté : ses salles et votre boîte.' }
  ];

  var page = (location.pathname.split('/').pop() || 'index.html');
  /* the page sets its own language a moment after this file runs, so the
     tour reads the stored choice too and re-reads it on every step */
  function lang() {
    var stored = '';
    try { stored = (localStorage.getItem('drr_lang') || '').toLowerCase().slice(0, 2); } catch (e) {}
    if (stored === 'ar' || stored === 'fr' || stored === 'en') return stored;
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(o) { var l = lang(); return l === 'ar' ? o.ar : (l === 'fr' ? o.fr : o.en); }

  var CSS = ''
    + '.tour-veil{position:fixed;z-index:9000;pointer-events:none;border-radius:18px;'
    + 'box-shadow:0 0 0 100vmax rgba(7,9,22,.86),0 0 0 2px #a78bfa,0 0 0 7px rgba(167,139,250,.22),0 0 34px 6px rgba(0,224,184,.22);'
    + 'transition:left .3s cubic-bezier(.22,.9,.24,1),top .3s cubic-bezier(.22,.9,.24,1),width .3s cubic-bezier(.22,.9,.24,1),height .3s cubic-bezier(.22,.9,.24,1)}'
    + '.tour-card{position:fixed;z-index:9001;width:min(330px,calc(100vw - 24px));padding:14px 15px 12px;'
    + 'border-radius:18px;background:linear-gradient(160deg,rgba(23,25,45,.97),rgba(12,14,28,.97));'
    + 'border:1px solid rgba(167,139,250,.42);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);'
    + 'box-shadow:0 22px 54px rgba(0,0,0,.62),0 0 0 1px rgba(0,224,184,.08) inset;font-family:var(--font-main,system-ui,sans-serif);'
    + 'transition:left .3s cubic-bezier(.22,.9,.24,1),top .3s cubic-bezier(.22,.9,.24,1)}'
    + '.tour-line{margin:0 0 11px;font-size:.95rem;line-height:1.4;color:#f4f2ff;font-weight:600;letter-spacing:.01em}'
    + '.tour-foot{display:flex;align-items:center;gap:10px}'
    + '.tour-count{font-size:.7rem;letter-spacing:.1em;color:#8f9bb8;margin-inline-end:auto;font-variant-numeric:tabular-nums}'
    + '.tour-back{background:none;border:1px solid rgba(167,139,250,.45);color:#d8d2ff;font-size:.8rem;'
    + 'padding:8px 14px;border-radius:999px;font-family:inherit;font-weight:700;cursor:pointer}'
    + '.tour-back[hidden]{display:none}'
    + '.tour-back:hover{border-color:rgba(167,139,250,.9);color:#fff}'
    + '.tour-skip,.tour-next{border-radius:999px;font-family:inherit;font-weight:700;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}'
    + '.tour-skip{background:none;border:0;color:#a5b4fc;font-size:.82rem;padding:8px 4px}'
    + '.tour-skip:hover{color:#e0e7ff}'
    + '.tour-next{background:linear-gradient(135deg,#7c5cff,#00e0b8);color:#06121c;border:0;font-size:.85rem;padding:9px 18px;'
    + 'box-shadow:0 8px 20px rgba(124,92,255,.35)}'
    + '.tour-next:hover{transform:translateY(-1px);box-shadow:0 12px 26px rgba(124,92,255,.45)}'
    + 'html[dir="rtl"] .tour-card{text-align:right}';

  var veil, card, lineEl, countEl, nextEl, backEl;
  var idx = 0, target = null;

  function style() {
    if (document.getElementById('tour-css')) return;
    var s = document.createElement('style');
    s.id = 'tour-css'; s.appendChild(document.createTextNode(CSS));
    document.head.appendChild(s);
  }

  function ui() {
    if (veil) return;
    style();
    veil = document.createElement('div');
    veil.className = 'tour-veil';
    veil.setAttribute('aria-hidden', 'true');
    card = document.createElement('div');
    card.className = 'tour-card';
    card.setAttribute('role', 'dialog');
    card.tabIndex = -1;            /* focusable without a tab stop, no focus ring */
    lineEl = document.createElement('p'); lineEl.className = 'tour-line';
    lineEl.setAttribute('aria-live', 'polite');
    var foot = document.createElement('div'); foot.className = 'tour-foot';
    countEl = document.createElement('span'); countEl.className = 'tour-count';
    var skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'tour-skip';
    skip.textContent = t({ en: 'Skip', ar: 'تخطي', fr: 'Passer' });
    backEl = document.createElement('button');
    backEl.type = 'button'; backEl.className = 'tour-back';
    backEl.textContent = t({ en: 'Back', ar: 'رجوع', fr: 'Retour' });
    nextEl = document.createElement('button');
    nextEl.type = 'button'; nextEl.className = 'tour-next';
    foot.appendChild(countEl); foot.appendChild(backEl); foot.appendChild(skip); foot.appendChild(nextEl);
    backEl.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (idx <= 0) return;
      show(idx - 1);
    });
    card.appendChild(lineEl); card.appendChild(foot);
    document.body.appendChild(veil);
    document.body.appendChild(card);
    skip.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); finish(); });
    nextEl.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (idx >= STEPS.length - 1) { finish(); return; }
      show(idx + 1);
    });
    document.addEventListener('keydown', function (e) {
      if (!veil) return;
      /* the tour never eats a keystroke meant for a field on the page */
      var n = e.target;
      var typing = n && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.tagName === 'SELECT' || n.isContentEditable);
      if (typing) return;
      if (e.key === 'Escape') finish();
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (idx > 0) show(idx - 1); }
      else if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); if (idx >= STEPS.length - 1) finish(); else show(idx + 1); }
    }, true);
    window.DRRTour = {
      start: function () {
        try { localStorage.removeItem(KEY); localStorage.removeItem(PEND); } catch (e) {}
        location.href = 'index.html';
      },
      stop: finish
    };
  }

  function replayPill() {
    if (document.getElementById('tour-replay')) return;
    var b = document.createElement('button');
    b.id = 'tour-replay';
    b.type = 'button';
    b.textContent = t({ en: 'Tour', ar: 'الجولة', fr: 'Visite' });
    b.setAttribute('aria-label', t({ en: 'Play the tour again', ar: 'شغّل الجولة تاني', fr: 'Rejouer la visite' }));
    b.style.cssText = 'position:fixed;z-index:8990;inset-inline-start:12px;bottom:calc(96px + env(safe-area-inset-bottom));'
      + 'padding:7px 13px;border-radius:999px;border:1px solid rgba(167,139,250,.5);background:rgba(12,14,28,.92);'
      + 'color:#e9e6ff;font:600 .74rem/1 var(--font-main,system-ui,sans-serif);cursor:pointer;'
      + 'box-shadow:0 6px 18px rgba(0,0,0,.4)';
    b.addEventListener('click', function () { b.remove(); if (window.DRRTour) window.DRRTour.start(); });
    document.body.appendChild(b);
  }

  function finish() {
    try { localStorage.setItem(KEY, 'done'); localStorage.removeItem(PEND); } catch (e) {}
    if (veil && veil.parentNode) veil.parentNode.removeChild(veil);
    if (card && card.parentNode) card.parentNode.removeChild(card);
    veil = card = null;
    replayPill();
  }

  /* the dock and the assistant are the two things the tour may never sit on
     top of, so the card keeps clear of anything fixed along the bottom */
  function bottomReserve() {
    var vh = window.innerHeight, reserve = 16;
    var nodes = document.querySelectorAll('body > *');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.getBoundingClientRect) continue;
      var s = getComputedStyle(n);
      if (s.position !== 'fixed' || s.visibility === 'hidden' || s.display === 'none') continue;
      var r = n.getBoundingClientRect();
      if (r.height > 0 && r.width > window.innerWidth * 0.5 && r.bottom > vh - 140 && r.top > vh * 0.45) {
        reserve = Math.max(reserve, vh - r.top + 10);
      }
    }
    return reserve;
  }

  function draw() {
    if (!target || !veil) return;
    /* the thing being explained can leave the page under the tour's feet */
    if (!document.body.contains(target)) { orphanStep(); return; }
    var r = target.getBoundingClientRect();
    var pad = 7;
    veil.style.left = Math.round(r.left - pad) + 'px';
    veil.style.top = Math.round(r.top - pad) + 'px';
    veil.style.width = Math.round(r.width + pad * 2) + 'px';
    veil.style.height = Math.round(r.height + pad * 2) + 'px';

    var cw = card.offsetWidth, ch = card.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    var reserve = bottomReserve();
    var gap = 14;
    var holeTop = r.top - pad, holeBottom = r.bottom + pad;
    var bottomTop = vh - reserve - ch;
    /* never sit on the thing being explained: try under it, over it, then the
       two clear bands at the top and bottom of the screen */
    var candidates = [holeBottom + gap, holeTop - gap - ch, 12, bottomTop];
    var top = bottomTop;
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      if (c < 12 || c + ch > vh - 8) continue;
      if (c < holeBottom + 2 && c + ch > holeTop - 2) continue;   /* would cover the hole */
      top = c; break;
    }
    var left = Math.round(Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), vw - cw - 12));
    card.style.left = left + 'px';
    card.style.top = Math.round(top) + 'px';
  }

  /* Nothing here moves on its own. There is no timer: the card stays on screen
     until the visitor presses Next, however long he takes to read it. */

  function showUI() { if (veil) veil.style.display = ''; if (card) card.style.display = ''; }
  function hideUI() { if (veil) veil.style.display = 'none'; if (card) card.style.display = 'none'; }

  /* A step whose element never turns up used to push the tour forward by
     itself. It no longer moves: the veil goes away, the card stays where the
     visitor can read it and press Next or Back. */
  function orphanStep() {
    target = null;
    if (!card) return;
    showUI();
    if (veil) veil.style.display = 'none';   /* after showUI, or it comes back */
    var cw = card.offsetWidth, vh = window.innerHeight;
    card.style.left = Math.round(Math.max(12, (window.innerWidth - cw) / 2)) + 'px';
    card.style.top = Math.round(Math.max(12, vh - bottomReserve() - card.offsetHeight)) + 'px';
  }

  function show(i) {
    if (i >= STEPS.length) { finish(); return; }
    idx = i;
    var st = STEPS[i];
    if (st.page !== page) {
      try { localStorage.setItem(PEND, String(i)); } catch (e) {}
      location.href = st.page;
      return;
    }
    ui();
    card.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
    lineEl.textContent = t(st);
    countEl.textContent = (i + 1) + '/' + STEPS.length;
    var skipBtn = card.querySelector('.tour-skip');
    if (skipBtn) skipBtn.textContent = t({ en: 'Skip', ar: 'تخطي', fr: 'Passer' });
    nextEl.textContent = (i === STEPS.length - 1)
      ? t({ en: 'Done', ar: 'تم', fr: 'Terminé' })
      : t({ en: 'Next', ar: 'التالي', fr: 'Suivant' });
    if (backEl) {
      backEl.hidden = i === 0;
      backEl.textContent = t({ en: 'Back', ar: 'رجوع', fr: 'Retour' });
    }
    hideUI();
    var waited = 0, budget = st.wait || 3000;
    (function seek() {
      var el = null;
      try { el = document.querySelector(st.sel); } catch (e) { el = null; }
      var ready = !!el;
      if (ready && st.ready) { try { ready = !!st.ready(); } catch (e) { ready = false; } }
      if (ready) { drawStep(el); return; }
      waited += 120;
      if (waited > budget) { orphanStep(); return; }
      setTimeout(seek, 120);
    })();
  }

  function drawStep(el) {
    target = el;
    try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) {}
    var imgs = el.querySelectorAll ? el.querySelectorAll('img') : [];
    var pending = 0, began = false;
    function begin() {
      if (began) return;
      began = true;
      if (!target || !document.body.contains(target)) { orphanStep(); return; }
      showUI();
      window.requestAnimationFrame(draw);
      try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
    }
    for (var k = 0; k < imgs.length; k++) {
      if (!imgs[k].complete || !imgs[k].naturalWidth) {
        pending++;
        imgs[k].addEventListener('load', function () { if (--pending <= 0) begin(); });
        imgs[k].addEventListener('error', function () { if (--pending <= 0) begin(); });
      }
    }
    function visible(n) {
      var o = 1, hops = 0;
      while (n && n.nodeType === 1 && hops < 10) {
        var v = parseFloat(getComputedStyle(n).opacity);
        if (!isNaN(v)) o *= v;
        if (o < 0.05) return o;
        n = n.parentNode; hops++;
      }
      return o;
    }
    var waited = 0;
    (function check() {
      if (began) return;
      if (pending === 0 && visible(el) >= 0.6) { begin(); return; }
      waited += 80;
      if (waited > 1600) { begin(); return; }
      setTimeout(check, 80);
    })();
  }

  /* the first-visit welcome speaks before the tour: if it is on screen, the
     tour waits for it to be dismissed and then starts exactly as it would have
     (Dec 2026). Dismissing the welcome never cancels the tour. */
  function boot() {
    /* the intro owns the screen until it clears: a card drawn under it is
       invisible and still takes a tap, and Next there walks the tour on
       without the visitor ever seeing it (Dec 2026). The event comes from the
       splash's own handover; the timer is the safety net if the page is an
       older index.html that never sends it. */
    if (document.getElementById('splash') || document.documentElement.classList.contains('splash-open')) {
      var go = false;
      var once = function () {
        if (go) return; go = true;
        try { clearTimeout(net); } catch (e) {}
        boot();
      };
      var net = setTimeout(once, 3000);
      document.addEventListener('drr:splash-done', once, { once: true });
      return;
    }
    if (window.__welcomeOpen) {
      document.addEventListener('drr:welcome-done', function () { boot(); }, { once: true });
      return;
    }
    var start = 0;
    try {
      var p = localStorage.getItem(PEND);
      if (p !== null && p !== undefined && p !== '') { start = parseInt(p, 10) || 0; localStorage.removeItem(PEND); }
      else if (page !== 'index.html') return;   /* the tour opens on the landing page */
    } catch (e) { if (page !== 'index.html') return; }
    var st = STEPS[start];
    if (!st) return;
    if (st.page !== page) { show(start); return; }
    var tries = 0;
    (function wait() {
      if (document.querySelector(st.sel) || tries > 40) { show(start); return; }
      tries++; setTimeout(wait, 100);
    })();
  }

  window.addEventListener('resize', draw);
  window.addEventListener('scroll', draw, { passive: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
