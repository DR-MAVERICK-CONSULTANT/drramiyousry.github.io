/* =====================================================================
   PulseCompass — البحث في الموقع
   خانة ظاهرة في البار (وفي شريط صفحة الدخول). بتفتح بانل فيه:
     • شيبس اقتراحات قبل ما يكتب: الأقسام + أكثر ما اتبحث عنه على الجهاز
     • نتائج متجمعة بالقسم: الأخبار، الكوميونيتي، البورتفوليو، المؤلفات،
       المقالات، الاعتمادات، المؤتمرات، المعرض، الصفحات

   من غير أي خدمة مدفوعة: فهرس ثابت (search-index.js) بيتحمّل عند أول
   تركيز على الخانة، والأخبار والألبومات بتتجاب من نفس Site API بتاع
   الموقع وبتتخزن ربع ساعة في المتصفح. عدّاد الكلمات في localStorage
   عشان الشيبس تبقى «الأكثر بحثًا» على الجهاز من غير سيرفر.
   ===================================================================== */
(function () {
  'use strict';

  var LABELS = {
    news:           { ar: 'الأخبار',            en: 'News',            fr: 'Actualités' },
    community:      { ar: 'الكوميونيتي',         en: 'Community',       fr: 'Communauté' },
    portfolio:      { ar: 'البورتفوليو',         en: 'Portfolio',       fr: 'Portfolio' },
    books:          { ar: 'المؤلفات',            en: 'Books',           fr: 'Livres' },
    articles:       { ar: 'المقالات',            en: 'Articles',        fr: 'Articles' },
    accreditations: { ar: 'الاعتمادات',          en: 'Accreditations',  fr: 'Accréditations' },
    conferences:    { ar: 'المؤتمرات',           en: 'Conferences',     fr: 'Conférences' },
    gallery:        { ar: 'المعرض',              en: 'Gallery',         fr: 'Galerie' },
    pages:          { ar: 'الصفحات',             en: 'Pages',           fr: 'Pages' }
  };
  var ORDER = ['news','community','portfolio','books','articles','accreditations','conferences','gallery','pages'];

  var STATIC_CHIPS = [
    { ar: 'حوكمة الذكاء الاصطناعي', en: 'AI governance', fr: 'Gouvernance de l’IA' },
    { ar: 'الأمن السيبراني',        en: 'Cybersecurity', fr: 'Cybersécurité' },
    { ar: 'الاعتمادات',             en: 'Accreditations', fr: 'Accréditations' },
    { ar: 'المؤلفات',               en: 'Books',          fr: 'Livres' },
    { ar: 'المعرض',                 en: 'Gallery',        fr: 'Galerie' },
    { ar: 'الكوميونيتي',            en: 'Community',      fr: 'Communauté' }
  ];

  var box, input, panel, chipsBox, resBox, index = null, news = null, albums = null, open = false;
  var KEY_COUNT = 'pc_q_count';
  var KEY_NEWS = 'pc_news_cache';
  var KEY_ALBUMS = 'pc_albums_cache';

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }
  function tx(v) { if (!v) return ''; if (typeof v === 'string') return v; var l = lang(); return v[l] || v.en || v.ar || ''; }

  /* Arabic and Latin on the same footing: case, harakat, alef/yaa/taa-marbuta */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\p{L}\p{N} ]+/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function readJSON(key) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function loadIndex() {
    if (index || window.DRR_SEARCH) { index = window.DRR_SEARCH || index; return Promise.resolve(index); }
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'search-index.js';
      s.onload = function () { index = window.DRR_SEARCH || []; resolve(index); };
      s.onerror = function () { index = []; resolve(index); };
      document.head.appendChild(s);
    });
  }

  function apiUrl() { return (window.SITE_CONFIG && window.SITE_CONFIG.apiUrl) || ''; }

  function loadLive() {
    var base = apiUrl();
    if (!base) return;
    var c = readJSON(KEY_NEWS);
    if (c && c.items && (Date.now() - c.at) < 15 * 60 * 1000) { news = c.items; paint(); }
    else {
      fetch(base + (base.indexOf('?') > -1 ? '&' : '?') + 'action=news&sector=all&limit=60')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          news = (d && d.items) || [];
          writeJSON(KEY_NEWS, { at: Date.now(), items: news });
          paint();
        }).catch(function () {});
    }
    var a = readJSON(KEY_ALBUMS);
    if (a && a.items && (Date.now() - a.at) < 30 * 60 * 1000) { albums = a.items; paint(); }
    else {
      fetch(base + (base.indexOf('?') > -1 ? '&' : '?') + 'action=albums')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          albums = (d && d.albums) || [];
          writeJSON(KEY_ALBUMS, { at: Date.now(), items: albums });
          paint();
        }).catch(function () {});
    }
  }

  function counts() { return readJSON(KEY_COUNT) || {}; }
  function bump(q) {
    q = norm(q); if (!q || q.length < 2) return;
    var c = counts(); c[q] = (c[q] || 0) + 1;
    var keys = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 20);
    var out = {}; keys.forEach(function (k) { out[k] = c[k]; });
    writeJSON(KEY_COUNT, out);
  }

  /* every word has to be there, in any order: the old matcher looked for the
     whole query as one string, so «ذكاء اصطناعي حوكمة» found nothing even
     though each word is all over the site. */
  function words(q) {
    return norm(q).split(' ').filter(function (w) { return w.length > 1; });
  }
  function has(hay, ws) {
    for (var i = 0; i < ws.length; i++) { if (hay.indexOf(ws[i]) === -1) return false; }
    return true;
  }
  function results(q) {
    var nq = norm(q), found = [], ws = words(q);
    if (!nq) return found;
    if (!ws.length) ws = [nq];
    (index || []).forEach(function (e) {
      var hay = norm(tx(e.t) + ' ' + tx(e.d) + ' ' + (e.k || '') + ' ' + (e.y || ''));
      if (has(hay, ws)) found.push({ s: e.s, t: tx(e.t), d: tx(e.d), u: e.u, p: hay.indexOf(nq) > -1 ? 0 : 1 });
    });
    (news || []).forEach(function (it) {
      var hay = norm((it.t || '') + ' ' + (it.s || '') + ' ' + (it.sum || '') + ' ' + (it.ar || ''));
      if (has(hay, ws)) found.push({ s: 'news', t: it.t || '', d: it.sum || it.ar || '', u: it.u || 'news.html', ext: !!it.u, p: hay.indexOf(nq) > -1 ? 0 : 1 });
    });
    (albums || []).forEach(function (a) {
      var hay = norm((a.title || '') + ' ' + (a.titleAr || '') + ' ' + (a.desc || '') + ' ' + (a.descAr || ''));
      if (has(hay, ws)) found.push({ s: 'gallery', t: a.titleAr && lang() === 'ar' ? a.titleAr : a.title, d: a.desc || '', u: 'gallery.html', album: a.id, p: hay.indexOf(nq) > -1 ? 0 : 1 });
    });
    /* a suggestion chip that names a section («الاعتمادات», «المؤلفات») must
       always land somewhere: those words are labels, not text in the entries,
       so the chip used to answer "nothing matches". */
    if (!found.length) {
      var forced = [];
      ORDER.forEach(function (sec) {
        var lab = LABELS[sec] ? [LABELS[sec].ar, LABELS[sec].en, LABELS[sec].fr].map(norm) : [];
        for (var i = 0; i < ws.length; i++) {
          if (lab.indexOf(ws[i]) > -1 || lab.join(' ').indexOf(ws[i]) > -1) { forced.push(sec); break; }
        }
      });
      if (forced.length) {
        (index || []).forEach(function (e) {
          if (forced.indexOf(e.s) === -1) return;
          found.push({ s: e.s, t: tx(e.t), d: tx(e.d), u: e.u, p: 2 });
        });
      }
    }
    return found;
  }

  function paint() {
    if (!panel) return;
    var q = input ? input.value.trim() : '';
    resBox.innerHTML = '';
    if (!q) {
      chipsBox.hidden = false;
      var c = counts();
      var top = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 4);
      var chips = STATIC_CHIPS.map(function (x) { return { label: tx(x), q: tx(x) }; });
      top.forEach(function (k) { if (!chips.some(function (ch) { return norm(ch.q) === k; })) chips.push({ label: k, q: k }); });
      chipsBox.innerHTML = '<p class="pcs-hint">' + t('Suggestions', 'اقتراحات', 'Suggestions') + '</p>';
      chips.forEach(function (ch) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pcs-chip'; b.textContent = ch.label;
        b.addEventListener('click', function () { input.value = ch.q; paint(); input.focus(); });
        chipsBox.appendChild(b);
      });
      return;
    }
    chipsBox.hidden = true;
    var found = results(q);
    if (!found.length) {
      resBox.innerHTML = '<p class="pcs-empty">' + t('Nothing matches that yet. Try a shorter word.',
        'مفيش نتائج للكلمة دي. جرّب كلمة أقصر.', 'Aucun résultat. Essayez un mot plus court.') + '</p>';
      return;
    }
    /* the exact phrase first, then the entries that merely carry all the words */
    found.sort(function (a, b) { return (a.p || 0) - (b.p || 0); });
    var bySec = {};
    found.forEach(function (r) { (bySec[r.s] = bySec[r.s] || []).push(r); });
    ORDER.forEach(function (sec) {
      var list = bySec[sec]; if (!list || !list.length) return;
      var h = document.createElement('p');
      h.className = 'pcs-group';
      h.textContent = tx(LABELS[sec]);
      resBox.appendChild(h);
      list.slice(0, 5).forEach(function (r) {
        var a = document.createElement('a');
        a.className = 'pcs-item';
        a.href = r.u;
        if (r.ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        var b = document.createElement('b'); b.textContent = r.t || r.u;
        a.appendChild(b);
        if (r.d) { var p = document.createElement('span'); p.textContent = r.d; a.appendChild(p); }
        a.addEventListener('click', function () { bump(q); });
        resBox.appendChild(a);
      });
    });
  }

  function openPanel() {
    if (open) return;
    open = true;
    panel.hidden = false;
    document.body.classList.add('pcs-open');
    loadIndex().then(function () { loadLive(); paint(); });
    paint();
  }
  function closePanel() {
    if (!open) return;
    open = false;
    panel.hidden = true;
    document.body.classList.remove('pcs-open');
  }

  function build() {
    box = document.getElementById('nav-search');
    input = document.getElementById('nav-q');
    if (!box || !input) return;

    panel = document.createElement('div');
    panel.className = 'pc-search-panel';
    panel.id = 'pc-search-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', t('Search', 'بحث', 'Rechercher'));
    panel.innerHTML =
      '<div class="pcs-head"><span class="pcs-title">' + t('Search PulseCompass', 'ابحث في PulseCompass', 'Rechercher dans PulseCompass') + '</span>' +
      '<button type="button" class="pcs-close" aria-label="' + t('Close', 'إغلاق', 'Fermer') + '">✕</button></div>' +
      '<div class="pcs-chips"></div><div class="pcs-results"></div>';
    document.body.appendChild(panel);
    chipsBox = panel.querySelector('.pcs-chips');
    resBox = panel.querySelector('.pcs-results');
    panel.querySelector('.pcs-close').addEventListener('click', function () { closePanel(); input.blur(); });

    /* on a phone the field is not a permanent bar: the header keeps a small
       search button and the bar opens only when it is tapped. A bar that was
       always on took a whole row from every page, and on iOS it jumped when
       Safari collapsed its own toolbar a second after load (Dec 2026). */
    var homeParent = box.parentNode, homeNext = box.nextSibling;
    var bar = document.createElement('div');
    bar.className = 'pc-searchbar';
    bar.hidden = true;
    document.body.appendChild(bar);

    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'nav-search-btn';
    toggleBtn.setAttribute('aria-label', t('Search', 'بحث', 'Rechercher'));
    toggleBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg>';
    var actions = document.querySelector('.nav-actions');
    var navToggle = document.getElementById('nav-toggle');
    if (actions) {
      if (navToggle && navToggle.parentNode === actions) actions.insertBefore(toggleBtn, navToggle);
      else actions.appendChild(toggleBtn);
    }

    var barX = document.createElement('button');
    barX.type = 'button';
    barX.className = 'pc-searchbar-x';
    barX.setAttribute('aria-label', t('Close', 'إغلاق', 'Fermer'));
    barX.textContent = '\u2715';
    bar.appendChild(barX);

    function narrow() { return window.matchMedia('(max-width: 900px)').matches; }
    function placeBar() {
      var ref = document.querySelector('.navbar') || document.querySelector('.top-bar');
      var top = ref ? Math.round(ref.getBoundingClientRect().bottom) : 8;
      bar.style.top = top + 'px';
      panel.style.top = (top + 52) + 'px';
    }
    function openBar() {
      document.body.classList.add('pc-search-open');
      bar.hidden = false;
      placeBar();
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);
    }
    function closeBar() {
      document.body.classList.remove('pc-search-open');
      bar.hidden = true;
      closePanel();
      input.value = '';
      try { input.blur(); } catch (e) {}
    }
    function layout() {
      if (narrow()) {
        if (box.parentNode !== bar) bar.insertBefore(box, barX);
        bar.hidden = !document.body.classList.contains('pc-search-open');
        placeBar();
      } else {
        if (box.parentNode === bar) homeParent.insertBefore(box, homeNext);
        bar.hidden = true;
        panel.style.top = '';
        document.body.classList.remove('pc-search-open');
      }
      document.body.classList.remove('pc-bar-on');
      document.documentElement.style.setProperty('--pc-bar-h', '0px');
    }
    toggleBtn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (document.body.classList.contains('pc-search-open')) closeBar(); else openBar();
    });
    barX.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeBar(); });
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', function () { setTimeout(layout, 120); });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { if (!bar.hidden) placeBar(); });
      window.visualViewport.addEventListener('scroll', function () { if (!bar.hidden) placeBar(); });
    }
    layout();

    var timer = null;
    input.addEventListener('focus', openPanel);
    input.addEventListener('input', function () {
      openPanel();
      if (timer) clearTimeout(timer);
      timer = setTimeout(paint, 120);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closePanel(); if (narrow() && !bar.hidden) closeBar(); input.blur(); }
      if (e.key === 'Enter') { e.preventDefault(); bump(input.value); paint(); }
    });
    document.addEventListener('click', function (e) {
      if (narrow() && !bar.hidden && !bar.contains(e.target) && !toggleBtn.contains(e.target)) closeBar();
      if (!open) return;
      if (panel.contains(e.target) || box.contains(e.target)) return;
      closePanel();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closePanel(); if (narrow() && !bar.hidden) closeBar(); } });
    Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'), function (b) {
      b.addEventListener('click', function () { setTimeout(paint, 150); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
