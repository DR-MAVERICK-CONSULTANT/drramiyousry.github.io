/* =====================================================================
   The news card, one component.

   A story that was published into a community room used to show up there as
   a bare headline with a link. It now wears the same card the news page
   prints: the gold-framed picture, the sector pill, the headline, the Arabic
   summary under it, the RY shield in the corner, the date and «ناقش».
   Same markup, same class names as the news list, so the two can never drift.

   Used by: room.js (a published story inside the room chat), community.js
   (the room's news list) and discuss.js (the story at the top of its own
   discussion). The publish payload carries slug, story_url, title, image and
   summary, and that is all this card reads — no new endpoint (Dec 2026).
   ===================================================================== */
(function () {
  'use strict';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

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
  function isAr(v) {
    var s = String(v == null ? '' : v);
    var ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
    var letters = (s.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
    return letters > 0 && ar / letters > 0.3;
  }
  function safeUrl(u) {
    var s = String(u || '').trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (/^\//.test(s)) return s;
    return '#';
  }
  function hostOf(u) {
    try { return new URL(String(u || '')).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function pickImage(it) {
    var names = ['image', 'img', 'imageUrl', 'Image', 'image_url', 'thumb', 'photo', 'media'];
    for (var i = 0; i < names.length; i++) {
      var v = it[names[i]];
      if (typeof v === 'string' && /^((https?:)?\/\/|\/)/i.test(v.trim())) {
        return v.trim().replace(/^http:\/\//i, 'https://');
      }
    }
    return '';
  }
  function summaryOf(it) {
    var names = ['summary', 'Summary', 'excerpt', 'description', 'desc', 'sum'];
    for (var i = 0; i < names.length; i++) {
      var v = it[names[i]];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  }
  function dateText(ms) {
    if (!ms) return '';
    var d = new Date(typeof ms === 'number' ? ms : Date.parse(ms));
    if (isNaN(d.getTime())) return '';
    var l = lang();
    var loc = l === 'ar' ? 'ar-EG-u-nu-latn' : (l === 'fr' ? 'fr-FR' : 'en-GB');
    try {
      return d.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
    } catch (e) { return d.toISOString().slice(0, 10); }
  }

  var TILE = {
    ai: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="3.2"/>',
    cyber: '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6"/>',
    tech: '<path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l0-8z"/>'
  };
  function sectorOf(v) {
    var s = String(v || 'ai').toLowerCase();
    if (s === 'cyber' || s === 'cybersecurity' || s === 'security') return 'cyber';
    if (s === 'tech' || s === 'technology') return 'tech';
    return 'ai';
  }
  function labelOf(s) { return s === 'cyber' ? 'CYBER' : (s === 'tech' ? 'TECH' : 'AI'); }

  /* it: {u|url, t|title, image|img, summary|ar, s|sector, src, d|pub}
     opts: {sector, logo, onDiscuss(it, btn), onImageLoad, className} */
  function build(it, opts) {
    it = it || {};
    opts = opts || {};
    var sector = sectorOf(opts.sector || it.s || it.sector);
    var label = labelOf(sector);
    var url = safeUrl(it.u || it.url || it.story_url);
    var title = String(it.t || it.title || it.story_title || '').trim();
    var sum = summaryOf(it);
    var when = it.d || it.pub || it.at || it.date;

    var card = el('article', 'ncc ncc--story' + (opts.className ? ' ' + opts.className : ''));
    card.setAttribute('data-sector', sector);

    /* the whole card opens the story, the same way the news card does */
    var hit = el('a', 'ncc-hit');
    hit.href = url;
    hit.target = '_blank';
    hit.rel = 'noopener noreferrer';
    hit.setAttribute('aria-label', title);
    card.appendChild(hit);

    var thumb = el('span', 'ncc-thumb');
    function tile() {
      thumb.innerHTML = '';
      var tl = el('span', 'ncc-tile ncc-tile--' + sector);
      var mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      mark.setAttribute('class', 'ncc-tile-mark');
      mark.setAttribute('viewBox', '0 0 24 24');
      mark.setAttribute('fill', 'none');
      mark.setAttribute('stroke', 'currentColor');
      mark.setAttribute('stroke-width', '1.8');
      mark.setAttribute('stroke-linecap', 'round');
      mark.setAttribute('stroke-linejoin', 'round');
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = TILE[sector];
      tl.appendChild(mark);
      tl.appendChild(el('span', 'ncc-tile-sector', label));
      thumb.appendChild(tl);
      if (opts.logo !== false) thumb.appendChild(logo());
    }
    function logo() {
      var sh = document.createElement('img');
      sh.className = 'ncc-logo';
      sh.src = 'images/ry-shield.png';
      sh.alt = '';
      sh.setAttribute('aria-hidden', 'true');
      sh.width = 22; sh.height = 19; sh.loading = 'lazy';
      return sh;
    }

    var pic = pickImage(it);
    if (pic) {
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = tile;
      img.onload = function () {
        if (!img.naturalWidth || !img.naturalHeight) { tile(); return; }
        if (typeof opts.onImageLoad === 'function') opts.onImageLoad();
      };
      img.src = pic;
      thumb.appendChild(img);
      if (opts.logo !== false) thumb.appendChild(logo());
    } else {
      tile();
    }
    card.appendChild(thumb);

    var body = el('div', 'ncc-body');
    var top = el('div', 'ncc-top');
    top.appendChild(el('span', 'ncc-pill ncc-pill--' + sector, label));
    /* the country the story came from: the same flag block the news page
       draws, from the same class flags.css ships and the same name map
       script.js keeps (Dec 2026) */
    var cc = String(it.country || it.Country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) {
      var names = (window.DRR_COUNTRY_NAMES && window.DRR_COUNTRY_NAMES[cc]) || null;
      var full = names ? (names[lang()] || names.en) : cc;
      var shown = names ? (names.short && lang() !== 'ar' ? names.short : full) : cc;
      var flag = el('span', 'ncc-flag');
      flag.title = full;
      var fi = el('span', 'ncc-flagimg fl-' + cc.toLowerCase());
      fi.setAttribute('role', 'img');
      fi.setAttribute('aria-label', full);
      flag.appendChild(fi);
      flag.appendChild(el('span', 'ncc-flag-name', shown));
      top.appendChild(flag);
    }
    var src = String(it.src || '').trim() || hostOf(url);
    if (src) top.appendChild(el('span', 'ncc-src', src));
    body.appendChild(top);

    var h = el('h3', 'ncc-title', title);
    h.setAttribute('dir', isAr(title) ? 'rtl' : 'ltr');
    body.appendChild(h);

    /* a foreign headline keeps its own language, with the Arabic rendering the
       collector stored printed under it — the same line the news card carries */
    var arT = String(it.ar || it.Ar || '').trim();
    if (arT && arT !== title) {
      var arLine = el('p', 'ncc-title-ar', arT);
      arLine.setAttribute('dir', 'rtl');
      arLine.setAttribute('lang', 'ar');
      body.appendChild(arLine);
    }

    if (sum) {
      var p = el('p', 'ncc-sum', sum);
      /* the line follows what it says: Arabic right, anything else left, so an
         English summary never sits right-aligned under an Arabic headline */
      var sumRtl = isAr(sum);
      p.setAttribute('dir', sumRtl ? 'rtl' : 'ltr');
      p.style.textAlign = 'start';
      body.appendChild(p);
    }

    var foot = el('div', 'ncc-foot');
    var dt = dateText(when);
    if (dt) foot.appendChild(el('span', 'ncc-date', dt));
    var dis = el('button', 'ncc-discuss', t('Discuss', 'ناقش', 'Discuter'));
    dis.type = 'button';
    dis.addEventListener('click', function () {
      if (typeof opts.onDiscuss === 'function') { opts.onDiscuss(it, dis); return; }
      var q = '?t=' + encodeURIComponent(title) + '&u=' + encodeURIComponent(url);
      if (sum) q += '&s=' + encodeURIComponent(sum.slice(0, 400));
      if (pic) q += '&i=' + encodeURIComponent(pic);
      if (sector) q += '&k=' + encodeURIComponent(sector);
      if (cc) q += '&c=' + encodeURIComponent(cc);
      location.href = 'discuss.html' + q;
    });
    foot.appendChild(dis);
    body.appendChild(foot);

    card.appendChild(body);
    return card;
  }

  window.DRRStoryCard = { build: build, sectorOf: sectorOf, labelOf: labelOf };
})();
