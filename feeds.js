document.addEventListener("DOMContentLoaded",function(){window.__dcl=true;});
window.__drrWait=function(){return document.readyState==="loading"||(document.readyState==="interactive"&&!window.__dcl);};
/* ================================================================
   DR. RAMY YOUSRY — LIVE FEEDS
   Tickers, weather, live counters, news page and gallery.
   Reads one Apps Script endpoint (see site-api.gs). No dependencies.
   Degrades quietly: with no endpoint configured the tickers stay hidden
   and the weather chip still works.
   ================================================================ */
/* v5: Dr. Ramy's own portrait must never appear in a news context.
   News media shows the article's own og:image or a plain source-name block,
   never his photo and never a stock stand-in. His photo stays in the hero,
   the about section and the site's social preview only. */
window.__isPortrait = function (u) {
  if (!u) return false;
  var s = String(u).toLowerCase().split('?')[0].split('#')[0];
  return /(^|\/)(profile|portrait|avatar|headshot|ramy|maverick)[^\/]*\.(jpe?g|png|webp|gif|avif|svg)$/.test(s)
      || /\/images\/profile\./.test(s);
};

/* Shared with the card code further down: a predominantly Arabic title
   mirrors its whole card. */
window.__isArabicTitle = function (v) {
  var s = String(v || '');
  var ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
  var lat = (s.match(/[A-Za-z]/g) || []).length;
  return ar > 0 && ar >= lat;
};

(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var API = String(CFG.apiUrl || '').trim();
  var CACHE_MS = 5 * 60 * 1000;

  /* ---------------- helpers ---------------- */
  function lang() { return (document.documentElement.getAttribute('lang') || 'en').slice(0, 2); }
  function isAr() { return lang() === 'ar'; }
  function t(en, ar) { return isAr() ? ar : en; }
  /* the same choice with a French branch, for the strings a French visitor
     would otherwise read in English */
  function t3(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }

  /* every language the site offers, not just en and ar: read data-<lang> and
     fall back to data-en so a missing translation never blanks an element */
  function localizeStatic() {
    var code = lang();
    document.querySelectorAll('[data-en]').forEach(function (n) {
      var v = n.getAttribute('data-' + code) || n.getAttribute('data-en');
      if (v) n.textContent = v;
    });
    document.querySelectorAll('[data-ph-en]').forEach(function (n) {
      var v = n.getAttribute('data-ph-' + code) || n.getAttribute('data-ph-en');
      if (v) n.setAttribute('placeholder', v);
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function cacheGet(key) {
    try {
      var raw = sessionStorage.getItem('drr_' + key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || (Date.now() - o.at) > CACHE_MS) return null;
      return o.data;
    } catch (e) { return null; }
  }
  function cacheSet(key, data) {
    try { sessionStorage.setItem('drr_' + key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
  }

  /* tickers: last payload is kept across visits (localStorage). A repeat visit paints
     it at once and refreshes in the background; the first visit waits for the API. */
  var LS_MAX_MS = 3 * 24 * 3600 * 1000;
  function lsGet(key) {
    try {
      var o = JSON.parse(localStorage.getItem('drr_ls_' + key) || 'null');
      if (!o || !o.data || (Date.now() - o.at) > LS_MAX_MS) return null;
      return o;
    } catch (e) { return null; }
  }
  function lsSet(key, data) {
    try { localStorage.setItem('drr_ls_' + key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
  }
  function sig(items) {
    return (items || []).slice(0, 6).map(function (i) { return (i.u || '') + '|' + (i.t || ''); }).join('~');
  }

  var cbSeq = 0;
  function apiGet(params, attempt) {
    attempt = attempt || 0;
    return new Promise(function (resolve, reject) {
      if (!API) { reject(new Error('no-api')); return; }
      var cb = '__drrCb' + (++cbSeq);
      var qs = Object.keys(params).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
      }).join('&');
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(); reject(new Error('timeout')); }, 25000);

      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        /* leave a no-op behind for a moment: a JSONP script that arrives after a
           timeout would otherwise call a deleted function and throw */
        try { window[cb] = function () {}; setTimeout(function () { try { delete window[cb]; } catch (e) {} }, 20000); } catch (e) {}
        if (s.parentNode) s.parentNode.removeChild(s);
      }
      window[cb] = function (data) { finish(); resolve(data); };
      s.onerror = function () { finish(); reject(new Error('network')); };
      s.src = API + (API.indexOf('?') > -1 ? '&' : '?') + qs + '&callback=' + cb;
      document.head.appendChild(s);
    }).catch(function (err) {
      /* one quiet retry: a cold Apps Script instance can take longer than a
         visitor will wait, and a second call usually lands on the warm one */
      if (attempt < 1) return apiGet(params, attempt + 1);
      throw err;
    });
  }

  function withCache(key, params) {
    var hit = cacheGet(key);
    if (hit) return Promise.resolve(hit);
    return apiGet(params).then(function (data) { cacheSet(key, data); return data; });
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  /* A predominantly Arabic title mirrors its whole card, so the badge,
     the source and the date follow the text instead of sitting opposite it. */
  function isArabicTitle(v) { return window.__isArabicTitle(v); }

  /* An absolute stamp in Cairo time. Never "4d ago": the weekday, the date
     and the clock time, in the page's own language. The feed carries the
     moment the collector wrote the row, so this is when the story reached the
     site, printed plainly rather than counted backwards. */
  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var lc = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    var locale = lc === 'ar' ? 'ar-EG-u-nu-latn' : (lc === 'fr' ? 'fr-FR' : 'en-GB');
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: 'Africa/Cairo',
        weekday: 'short', day: 'numeric', month: 'short',
        hour: '2-digit', minute: '2-digit'
      }).format(d);
    } catch (e) {
      return String(iso).slice(0, 16).replace('T', ' ');
    }
  }

  /* A published report carries a plain YYYY-MM-DD date, not a timestamp: the
     day it covers. Printed as the day, never as a clock time. */
  function fmtDay(iso) {
    if (!iso) return '';
    var d = new Date(String(iso).slice(0, 10) + 'T06:00:00Z');
    if (isNaN(d.getTime())) return '';
    var lc = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    var locale = lc === 'ar' ? 'ar-EG-u-nu-latn' : (lc === 'fr' ? 'fr-FR' : 'en-GB');
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: 'Africa/Cairo', weekday: 'short', day: 'numeric', month: 'short'
      }).format(d);
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function fmtMonth(iso) {
    if (!iso) return '';
    var d = new Date(String(iso).slice(0, 10) + 'T06:00:00Z');
    if (isNaN(d.getTime())) return '';
    var lc = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    var locale = lc === 'ar' ? 'ar-EG-u-nu-latn' : (lc === 'fr' ? 'fr-FR' : 'en-GB');
    try {
      return new Intl.DateTimeFormat(locale, { timeZone: 'Africa/Cairo', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return String(iso).slice(0, 7); }
  }

  /* ---------------- weather (no backend) ---------------- */
  function weatherIcon(code) {
    if (code == null) return '🌡️';
    if (code === 0) return '☀️';
    if (code <= 2) return '🌤️';
    if (code === 3) return '☁️';
    if (code === 45 || code === 48) return '🌫️';
    if (code >= 51 && code <= 67) return '🌦️';
    if (code >= 71 && code <= 77) return '🌨️';
    if (code >= 80 && code <= 82) return '🌧️';
    if (code >= 95) return '⛈️';
    return '🌡️';
  }

  function renderWeather() {
    var chip = document.getElementById('wx-chip');
    if (!chip) return;
    var lat = CFG.weatherLat || 30.0444;
    var lon = CFG.weatherLon || 31.2357;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,weather_code&timezone=auto';

    function paint(temp, code) {
      chip.innerHTML = '';
      chip.appendChild(el('span', 'wx-icon', weatherIcon(code)));
      chip.appendChild(el('span', 'wx-temp', temp + '\u00b0'));
      chip.appendChild(el('span', 'wx-city', t(CFG.weatherCityEn || 'Cairo', CFG.weatherCityAr || '\u0627\u0644\u0642\u0627\u0647\u0631\u0629')));
      chip.hidden = false;
    }
    var c = lsGet('wx');
    if (c && c.data && c.data.temp != null) {
      paint(c.data.temp, c.data.code);
      if ((Date.now() - c.at) < 20 * 60 * 1000) return;
    }
    fetch(url).then(function (r) { return r.json(); }).then(function (data) {
      if (!data || !data.current) throw new Error('bad');
      var temp = Math.round(data.current.temperature_2m);
      var code = data.current.weather_code;
      lsSet('wx', { temp: temp, code: code });
      paint(temp, code);
    }).catch(function () { if (!c) chip.hidden = true; });
  }

  /* ---------------- tickers ---------------- */
  /* some feed titles arrive with HTML entities (&apos; &#8220; &amp;). The
     drawer already decodes them; the band must too, or the raw code is printed. */
  var decodeBox = null;
  function dec(v) {
    if (v == null) return '';
    var str = String(v);
    if (str.indexOf('&') < 0) return str;
    if (!decodeBox) decodeBox = document.createElement('textarea');
    decodeBox.innerHTML = str;
    return decodeBox.value;
  }

  function buildTicker(row, items) {
    var track = row.querySelector('.ticker-track');
    if (!track) return;
    track.innerHTML = '';
    if (!items || !items.length) { row.hidden = true; return; }

    function makeItem(it) {
      var a = el('a', 'ticker-item');
      a.href = safeUrl(it.u);
      a.target = '_blank';
      a.rel = 'noopener';
      a.addEventListener('click', function (ev) {
        if (typeof window.__openNewsCard === 'function') { ev.preventDefault(); window.__openNewsCard(it); }
      });
      if (it.k === 'pdf') a.appendChild(el('span', 'ti-pdf', 'PDF'));
      a.appendChild(el('span', 'ti-title', dec(cleanTitle(it.tAr || it.t))));
      var src = it.src || hostOf(it.u);
      if (src) {
        a.appendChild(el('span', 'ti-sep', '·'));
        a.appendChild(el('span', 'ti-src', dec(src)));
      }
      return a;
    }

    /* the strip follows the page language: Arabic items on the Arabic page,
       the Latin-script ones on the English and French pages. If a sector has
       almost nothing in that language the full list is used, so a ticker is
       never left empty. */
    var wantAr = isAr();
    var pick = items.filter(function (it) { return isArabicTitle(it.tAr || it.t) === wantAr; });
    var shown = pick.length >= 3 ? pick : items;

    // two passes so the loop is seamless
    /* each row starts its tint palette at a different point, so the three
       stacked rows do not read as the same two colours repeated */
    var sec = row.getAttribute('data-sector');
    var tint = sec === 'cyber' ? 2 : (sec === 'tech' ? 4 : 0);
    for (var pass = 0; pass < 2; pass++) {
      shown.forEach(function (it, idx) {
        var a = makeItem(it);
        a.classList.add('ti-c' + ((idx + tint) % 6));
        track.appendChild(a);
      });
    }
    row.hidden = false;
    try { track.__rebuild = true; } catch (e) {}
    try { (window.__feed = window.__feed || {})[row.getAttribute('data-sector')] = items; } catch (e) {}
    /* the pinned bar at the bottom of the page reuses this payload, so it
       never costs a second request */
    try { if (window.__drrBarPush) window.__drrBarPush(sec, items); } catch (e) {}
  }

  /* One JS-stepped marquee for every viewport. The CSS keyframe animation that
     used to run here promoted a 13,000px composited layer, dropped glyph runs
     mid-word and overrode this transform, so the two implementations fought. */
  function startTickerMarquee() {
    /* the strip always runs: his call is that the site never goes still,
       whatever the visitor's own motion setting says */
    Array.prototype.forEach.call(document.querySelectorAll('.ticker-row'), function (row) {
      var vp = row.querySelector('.ticker-viewport');
      var tr = row.querySelector('.ticker-track');
      if (!vp || !tr || vp.__marquee) return;
      vp.__marquee = true;
      var paused = false, last = 0, x = 0, hold = null;
      /* step-and-hold: one card slides out, the next lands exactly on the
         strip's left edge, then the row holds for a few seconds. Whole cards
         only, so a headline is never read from its middle. */
      var DWELL_MS = 3400, SLIDE_MS = 650;
      var phase = 'dwell', phaseLeft = DWELL_MS, fromX = 0, toX = 0, raf = 0;
      /* a finger pauses the strip only while it is down. Hover only exists on a
         mouse: on a phone the browser fires mouseenter after a tap and never
         fires mouseleave, which left the ticker frozen for the rest of the
         visit. */
      var fine = false;
      try { fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
      if (fine) {
        row.addEventListener('mouseenter', function () { paused = true; });
        row.addEventListener('mouseleave', function () { paused = false; });
      }
      row.addEventListener('pointerdown', function () {
        paused = true;
        if (hold) clearTimeout(hold);
        /* safety: if the matching pointerup never arrives, move again */
        hold = setTimeout(function () { paused = false; }, 2500);
      });
      function release() { paused = false; if (hold) { clearTimeout(hold); hold = null; } }
      row.addEventListener('pointerup', release);
      row.addEventListener('pointercancel', release);
      row.addEventListener('pointerleave', release);
      row.addEventListener('focusin', function () { paused = true; });
      row.addEventListener('focusout', release);
      /* Move the track with a transform rather than scrolling the viewport:
         a scrolling layer drops glyph runs mid-word while it moves. No
         will-change here, so the track is not promoted into one huge layer. */
      function easeStep(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
      /* the card that will slide out is the leftmost one still fully on screen;
         shifting by exactly its width lands the next card on the strip's edge */
      function measureStep() {
        var list = tr.querySelectorAll('.ticker-item');
        if (!list.length) return null;
        var pad = 0;
        try { pad = parseFloat(getComputedStyle(vp).paddingInlineStart) || 0; } catch (e) { pad = 0; }
        var edge = vp.getBoundingClientRect().left + pad;
        for (var i = 0; i < list.length; i++) {
          var r = list[i].getBoundingClientRect();
          if (r.width > 0 && r.left >= edge - 1) return { dx: r.left - edge, w: r.width };
        }
        return null;
      }
      function step(ts) {
        /* the row was taken off the page: stop the loop instead of spinning */
        if (!tr.isConnected) { raf = 0; return; }
        /* no data yet: keep the loop idle and cheap until the first paint */
        if (!tr.querySelector('.ticker-item')) { raf = window.requestAnimationFrame(step); return; }
        if (!last) last = ts;
        var dt = Math.min(64, ts - last);
        last = ts;
        /* the row was just repainted with new data: start again on a whole card */
        if (tr.__rebuild) {
          tr.__rebuild = false;
          x = 0; phase = 'dwell'; phaseLeft = DWELL_MS;
          tr.style.transform = 'translateX(0px)';
        }
        if (!paused) {
          var half = tr.scrollWidth / 2;
          if (half > 0) {
            if (phase === 'dwell') {
              phaseLeft -= dt;
              if (phaseLeft <= 0) {
                var m = measureStep();
                if (m) { fromX = x; toX = x - (m.dx + m.w); phase = 'slide'; phaseLeft = SLIDE_MS; }
                else { phaseLeft = DWELL_MS; }
              }
            } else {
              phaseLeft -= dt;
              var p = 1 - Math.max(0, phaseLeft) / SLIDE_MS;
              x = fromX + (toX - fromX) * easeStep(p);
              if (phaseLeft <= 0) {
                x = toX; phase = 'dwell'; phaseLeft = DWELL_MS;
                /* the track is printed twice, so half of it is one full loop:
                   wrapping here is invisible and keeps x from drifting */
                if (x <= -half) x += half;
              }
            }
            tr.style.transform = 'translateX(' + x + 'px)';
          }
        }
        raf = window.requestAnimationFrame(step);
      }
      raf = window.requestAnimationFrame(step);
    });
  }

  /* ---------------- the band's region choice ----------------
     The home band shows the same country field the flags read. Nothing is
     chosen at first and every item shows; picking one narrows the three sector
     rows to that bloc and the choice stays put while the sectors keep working.
     A country in neither bloc needs the choice cleared, exactly as on the news
     page, and an item with no country is left out while a bloc is chosen. */
  var bandRegion = null;
  var bandItems = {};
  var bandTopUp = {};
  function bandFilter(items) {
    if (!bandRegion) return items || [];
    var list = REGION_COUNTRY[bandRegion] || [];
    return (items || []).filter(function (it) {
      var cc = String(it.country || it.Country || '').trim().toUpperCase();
      return !!cc && list.indexOf(cc) > -1;
    });
  }
  /* one row, painted as a one-day collection window: only what was actually
     published inside the last 24 hours (each item's own timestamp, never the
     fetch time). A day rather than a few hours because his collector publishes
     only in the early morning, so a short window would empty the band by
     mid-morning. A row with nothing in the window keeps its place and says so
     in one plain line, so the band reads as a window rather than as a gap. */
  var BAND_WINDOW_MS = 24 * 60 * 60 * 1000;
  function bandFresh(items) {
    var now = Date.now();
    return (items || []).filter(function (it) {
      var t = Date.parse(it && it.d ? it.d : '');
      if (!isFinite(t)) return false;
      var age = now - t;
      return age >= 0 && age <= BAND_WINDOW_MS;
    });
  }
  function paintBandRow(row, sec) {
    var list = bandFilter(bandItems[sec] || []);
    var fresh = bandFresh(list);
    if (!fresh.length) {
      var track = row.querySelector('.ticker-track');
      if (track) {
        track.innerHTML = '';
        track.style.transform = 'none';
        track.appendChild(el('span', 'ticker-empty',
          t3('No new items today', 'لا توجد أخبار جديدة اليوم', "Aucun article nouveau aujourd'hui")));
      }
      row.hidden = false;
      return;
    }
    buildTicker(row, fresh);
  }

  function bandPaint() {
    var group = document.getElementById('band-region');
    if (group) {
      group.classList.toggle('has-pick', !!bandRegion);
      Array.prototype.forEach.call(group.querySelectorAll('.band-region-btn'), function (b) {
        var on = b.getAttribute('data-region') === bandRegion;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('.ticker-row'), function (row) {
      var sec = row.getAttribute('data-sector');
      if (!bandItems[sec]) return;
      paintBandRow(row, sec);
      /* the band asks for a dozen per sector; a chosen bloc can be thin in one
         of them, so the first time that happens the sector is asked for more */
      if (bandRegion && bandFresh(bandFilter(bandItems[sec])).length < 3 && !bandTopUp[sec]) {
        bandTopUp[sec] = 1;
        /* the bloc is thin in this sector, so a real fetch follows: say so on the
           chips rather than leaving the row looking frozen */
        if (group) group.classList.add('is-busy');
        apiGet({ action: 'news', sector: sec, limit: 60 }).then(function (data) {
          var more = (data && data.items) || [];
          if (more.length > (bandItems[sec] || []).length) bandItems[sec] = more;
          paintBandRow(row, sec);
        }).catch(function () {}).then(function () {
          if (group) group.classList.remove('is-busy');
        });
      }
    });
  }

  /* On the news page the band is the page's opening block, and its bloc row is
     the page's only region control: the choice has to reach the list below as
     well as the three rows, so one tap moves both views and the page never
     carries two Global/MENA rows. */
  function syncNewsRegion() {
    if (!document.getElementById('news-list')) return;
    newsState.regions = {};
    if (bandRegion) newsState.regions[bandRegion] = true;
    renderNews();
  }

  function wireBandRegion() {
    var group = document.getElementById('band-region');
    if (!group || group.getAttribute('data-wired')) return;
    group.setAttribute('data-wired', '1');
    Array.prototype.forEach.call(group.querySelectorAll('.band-region-btn'), function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-region');
        bandRegion = (bandRegion === key) ? null : key;   /* tap again to clear */
        bandPaint();
        syncNewsRegion();
      });
    });
  }

  function loadSector(sector) {
    var row = document.querySelector('.ticker-row[data-sector="' + sector + '"]');
    if (!row) return Promise.resolve();
    var key = 'news_' + sector;
    var params = { action: 'news', sector: sector, limit: 12 };
    var cached = lsGet(key);
    if (cached) {
      var shown = (cached.data && cached.data.items) || [];
      bandItems[sector] = shown;
      paintBandRow(row, sector);
      if ((Date.now() - cached.at) > CACHE_MS) {
        /* refresh quietly; redraw only if something new came in */
        apiGet(params).then(function (data) {
          lsSet(key, data);
          var fresh = (data && data.items) || [];
          if (fresh.length && sig(fresh) !== sig(shown)) {
            bandItems[sector] = fresh;
            paintBandRow(row, sector);
            if (typeof window.__buildRails === 'function') window.__buildRails();
          }
        }).catch(function () {});
      }
      return Promise.resolve(shown);
    }
    return apiGet(params)
      .then(function (data) {
        lsSet(key, data);
        var items = (data && data.items) || [];
        bandItems[sector] = items;
        paintBandRow(row, sector);
        return items;
      })
      .catch(function () { row.hidden = true; return []; });
  }

  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function arMonthYear(iso) {
    var p = String(iso || '').split('-');
    if (p.length < 2) return '';
    return AR_MONTHS[(parseInt(p[1], 10) || 1) - 1] + ' ' + p[0];
  }

  /* سطر الأرشيف: العدد الحقيقي والمدى الحقيقي من الشيتات نفسها */
  function archiveText(a) {
    if (!a || !a.total) return '';
    var spanAr, spanEn;
    if (a.months >= 2) {
      spanAr = a.months + ' أشهر'; spanEn = a.months + ' months';
    } else if (a.weeks >= 2) {
      spanAr = a.weeks + ' أسابيع'; spanEn = a.weeks + ' weeks';
    } else {
      spanAr = a.days + ' يومًا'; spanEn = a.days + ' days';
    }
    return t(
      a.total + ' items in the archive since ' + a.oldest + ' (' + spanEn + ')',
      a.total.toLocaleString('en-US') + ' خبرًا في الأرشيف منذ ' + arMonthYear(a.oldest) + ' (' + spanAr + ')'
    );
  }

  function renderStats(stats) {
    var box = document.getElementById('live-stats');
    if (!box || !stats) return;
    var parts = [];
    if (stats.ai7 != null) parts.push([stats.ai7, t('AI items · 7 days', 'أخبار AI · 7 أيام')]);
    if (stats.cyber7 != null) parts.push([stats.cyber7, t('Cyber items · 7 days', 'أخبار الأمن · 7 أيام')]);
    /* tech7 only exists once the Apps Script stats action returns it. Until then,
       or when the window holds nothing, the figure is left out rather than shown
       as 0 or blank. */
    var tech7 = Number(stats.tech7);
    if (stats.tech7 != null && isFinite(tech7) && tech7 > 0) {
      parts.push([tech7, t('Tech items · 7 days', 'أخبار التقنية · 7 أيام')]);
    }
    if (stats.sources != null) parts.push([stats.sources, t('Sources', 'مصدر')]);
    if (!parts.length) { box.hidden = true; return; }
    box.innerHTML = '';
    parts.forEach(function (p) {
      var s = el('span', 'live-stat');
      s.appendChild(el('b', null, String(p[0])));
      s.appendChild(document.createTextNode(' ' + p[1]));
      box.appendChild(s);
    });
    var arch = archiveText(stats.archive);
    if (arch) {
      var a = el('span', 'live-stat live-stat-archive');
      a.appendChild(document.createTextNode(arch));
      box.appendChild(a);
    }
    box.hidden = false;
  }

  function initBand() {
    if (!document.getElementById('live-band')) return;
    var wxCached = lsGet('wx');
    if (wxCached) renderWeather(); else setTimeout(renderWeather, 600);
    wireBandRegion();
    Promise.all([loadSector('ai'), loadSector('cyber'), loadSector('tech')]).then(function () {
      startTickerMarquee();
      if (typeof window.__buildRails === 'function') window.__buildRails();
      withCache('stats', { action: 'stats' }).then(renderStats).catch(function () {});
    });
  }

  /* ---------------- news page ---------------- */
  var newsState = { items: [], filter: 'all', regions: {}, loaded: false, failed: false };

  /* Two country filters over the same `country` field the flags read. Neither
     button is a gate: with neither pressed everything shows, with one pressed
     that region shows, with both pressed the two sets are shown together.
     GLOBAL is the bloc he named (Russia, the US, China, the UK and the EU),
     MENA the Arab world; a country in neither simply needs both buttons off. */
  /* Country names for the flag block, English and Arabic. A code that is not
     here still gets its flag and falls back to the code as the name. */
  /* FLAG-CODES:BEGIN - generated from images/flags.css, do not edit by hand */
var FLAG_CODES = {'ae':1,'at':1,'au':1,'be':1,'bg':1,'bh':1,'br':1,'ca':1,'ch':1,'cn':1,'cz':1,'de':1,'dk':1,'dz':1,'eg':1,'es':1,'fi':1,'fr':1,'gb':1,'gr':1,'hk':1,'hu':1,'id':1,'ie':1,'il':1,'in':1,'iq':1,'ir':1,'it':1,'jo':1,'jp':1,'ke':1,'kr':1,'kw':1,'lb':1,'ly':1,'ma':1,'mx':1,'my':1,'ng':1,'nl':1,'no':1,'nz':1,'om':1,'ph':1,'pk':1,'pl':1,'ps':1,'pt':1,'qa':1,'ro':1,'ru':1,'sa':1,'sd':1,'se':1,'sg':1,'sy':1,'th':1,'tn':1,'tr':1,'tw':1,'ua':1,'us':1,'vn':1,'ye':1,'za':1};
/* FLAG-CODES:END */
/* the country names live in script.js, which every page loads, so the rooms
     and the hub read the same names this card does */
  /* the names live in script.js, which every page loads */
var COUNTRY_NAMES = {
    EG: { en: 'Egypt', ar: 'مصر' }, SA: { en: 'Saudi Arabia', ar: 'السعودية' },
    AE: { en: 'United Arab Emirates', short: 'UAE', ar: 'الإمارات' }, QA: { en: 'Qatar', ar: 'قطر' },
    KW: { en: 'Kuwait', ar: 'الكويت' }, BH: { en: 'Bahrain', ar: 'البحرين' },
    OM: { en: 'Oman', ar: 'عُمان' }, MA: { en: 'Morocco', ar: 'المغرب' },
    DZ: { en: 'Algeria', ar: 'الجزائر' }, TN: { en: 'Tunisia', ar: 'تونس' },
    LY: { en: 'Libya', ar: 'ليبيا' }, SD: { en: 'Sudan', ar: 'السودان' },
    JO: { en: 'Jordan', ar: 'الأردن' }, LB: { en: 'Lebanon', ar: 'لبنان' },
    IQ: { en: 'Iraq', ar: 'العراق' }, SY: { en: 'Syria', ar: 'سوريا' },
    YE: { en: 'Yemen', ar: 'اليمن' }, PS: { en: 'Palestine', ar: 'فلسطين' },
    RU: { en: 'Russia', ar: 'روسيا' }, CN: { en: 'China', ar: 'الصين' },
    HK: { en: 'Hong Kong', ar: 'هونغ كونغ' }, TW: { en: 'Taiwan', ar: 'تايوان' },
    US: { en: 'United States', short: 'US', ar: 'الولايات المتحدة' }, GB: { en: 'United Kingdom', short: 'UK', ar: 'المملكة المتحدة' },
    DE: { en: 'Germany', ar: 'ألمانيا' }, FR: { en: 'France', ar: 'فرنسا' },
    IN: { en: 'India', ar: 'الهند' }, JP: { en: 'Japan', ar: 'اليابان' },
    KR: { en: 'South Korea', ar: 'كوريا الجنوبية' }, SG: { en: 'Singapore', ar: 'سنغافورة' },
    IL: { en: 'Israel', ar: 'إسرائيل' }, TR: { en: 'Turkey', ar: 'تركيا' },
    IR: { en: 'Iran', ar: 'إيران' }, UA: { en: 'Ukraine', ar: 'أوكرانيا' },
    CA: { en: 'Canada', ar: 'كندا' }, AU: { en: 'Australia', ar: 'أستراليا' },
    NL: { en: 'Netherlands', short: 'NL', ar: 'هولندا' }, SE: { en: 'Sweden', ar: 'السويد' },
    CH: { en: 'Switzerland', ar: 'سويسرا' }, PL: { en: 'Poland', ar: 'بولندا' },
    CZ: { en: 'Czechia', ar: 'التشيك' }, ES: { en: 'Spain', ar: 'إسبانيا' },
    IT: { en: 'Italy', ar: 'إيطاليا' }, BR: { en: 'Brazil', ar: 'البرازيل' },
    MX: { en: 'Mexico', ar: 'المكسيك' }, PK: { en: 'Pakistan', ar: 'باكستان' },
    NG: { en: 'Nigeria', ar: 'نيجيريا' }, KE: { en: 'Kenya', ar: 'كينيا' },
    ZA: { en: 'South Africa', ar: 'جنوب أفريقيا' }, MY: { en: 'Malaysia', ar: 'ماليزيا' },
    ID: { en: 'Indonesia', ar: 'إندونيسيا' }, TH: { en: 'Thailand', ar: 'تايلاند' },
    VN: { en: 'Vietnam', ar: 'فيتنام' }, PH: { en: 'Philippines', ar: 'الفلبين' },
    NZ: { en: 'New Zealand', ar: 'نيوزيلندا' }, GR: { en: 'Greece', ar: 'اليونان' },
    PT: { en: 'Portugal', ar: 'البرتغال' }, IE: { en: 'Ireland', ar: 'أيرلندا' },
    AT: { en: 'Austria', ar: 'النمسا' }, BE: { en: 'Belgium', ar: 'بلجيكا' },
    DK: { en: 'Denmark', ar: 'الدنمارك' }, NO: { en: 'Norway', ar: 'النرويج' },
    FI: { en: 'Finland', ar: 'فنلندا' }, HU: { en: 'Hungary', ar: 'المجر' },
    RO: { en: 'Romania', ar: 'رومانيا' }, BG: { en: 'Bulgaria', ar: 'بلغاريا' }
  };


  var REGION_COUNTRY = {
    global: ['RU', 'US', 'CN', 'GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'LU', 'IE', 'PT', 'AT',
             'SE', 'DK', 'FI', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'GR', 'HR', 'SI', 'EE', 'LV',
             'LT', 'MT', 'CY', 'CH', 'NO', 'IS', 'UA', 'TR', 'IN', 'JP', 'KR', 'SG', 'AU', 'CA',
             'NZ', 'BR', 'MX', 'ZA', 'IL', 'TW', 'HK'],
    mena: ['EG', 'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'JO', 'LB', 'IQ', 'SY', 'YE', 'PS',
           'MA', 'DZ', 'TN', 'LY', 'SD', 'MR', 'SO', 'DJ', 'KM']
  };
  window.DRR_FLAG_CODES = FLAG_CODES;

  function regionAllows(cc) {
    var on = Object.keys(newsState.regions).filter(function (k) { return newsState.regions[k]; });
    if (!on.length) return true;                 /* nothing pressed: everything */
    if (!cc) return false;                       /* pressed, but the item has no country */
    for (var i = 0; i < on.length; i++) {
      if ((REGION_COUNTRY[on[i]] || []).indexOf(cc) > -1) return true;
    }
    return false;
  }
  var redrawGallery = function () {};

  /* Some feed rows arrive with the article's own URL pasted into the title.
     The card already links to the story, so the raw link is stripped at render
     time and the words are left alone. */
  /* A feed row's link is used as an href, so it is filtered here: only http and
     https get through, and anything else (javascript:, data:, a relative path
     that could climb out) falls back to the item's own page. */
  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (/^\/\//.test(s)) return 'https:' + s;
    return '#';
  }
  /* the drawer and the live news rail are written in later blocks, outside this
     one: without this line they call a helper that is not in their scope and
     the whole block dies on the first headline */
  window.safeUrl = safeUrl;

  /* An image that arrives as http is blocked outright on iOS, so the picture is
     fetched over https instead. If that host has no https, the original URL is
     tried once more before the card gives up and shows its sector tile. Links
     are not touched here: they keep going through safeUrl. */
  /* The collector has shipped the picture under more than one name over the
     months ("img" today, "imageUrl" in the Apps Script v6 plan, "image" and
     "Image URL" in older payloads). One helper decides what the picture is, so
     a rename upstream can never blank every card again. */
  function pickImage(it) {
    if (!it) return '';
    var names = ['img', 'imageUrl', 'image', 'Image', 'Image URL', 'image_url', 'thumb', 'photo', 'media'];
    for (var i = 0; i < names.length; i++) {
      var v = it[names[i]];
      if (typeof v === 'string' && /^(https?:)?\/\//i.test(v.trim())) return v.trim();
    }
    return '';
  }
  window.pickImage = pickImage;

  /* A visitor should always meet pictures first: the rows that carry a real
     image come before the ones that fall back to the sector tile, and the
     date order is kept inside each group. Filtering, not sorting, so it is
     stable by construction. */
  function imageFirst(items) {
    var withImg = [], without = [];
    for (var i = 0; i < items.length; i++) {
      (pickImage(items[i]) ? withImg : without).push(items[i]);
    }
    return withImg.concat(without);
  }
  window.imageFirst = imageFirst;

  function imgUrl(u) {
    if (!u) return '';
    return /^http:\/\//i.test(u) ? u.replace(/^http:/i, 'https:') : u;
  }

  function cleanTitle(v) {
    var s = String(v == null ? '' : v);
    s = s.replace(/https?:\/\/\S+/gi, ' ');
    s = s.replace(/\bwww\.\S+/gi, ' ');
    s = s.replace(/\s+[-–—|]\s*$/, '');
    return s.replace(/\s{2,}/g, ' ').trim();
  }
  window.cleanTitle = cleanTitle;

  function renderNews() {
    var list = document.getElementById('news-list');
    if (!list) return;
    var items = newsState.items.filter(function (it) {
      /* the region buttons first: they are filters over the whole list */
      if (!regionAllows(String(it.country || '').toUpperCase())) return false;
      /* the ai / cyber / tech lists are already fetched scoped to that sector */
      if (newsState.filter === 'all' || newsState.filter === 'tech') return true;
      if (newsState.filter === 'pdf') return it.k === 'pdf';
      return (it.s || 'ai') === newsState.filter;
    });
    items = imageFirst(items);
    list.innerHTML = '';

    /* nothing to say until the feed has actually answered: before the first
       load "no items in this filter yet" was painted over an empty list, so the
       page claimed there was no news before it had asked for any */
    if (!items.length && !newsState.loaded) return;

    if (!items.length) {
      var st = el('div', 'news-state');
      if (newsState.failed) {
        st.textContent = t3('The news could not be loaded just now.', 'مش قادر أحمّل الأخبار دلوقتي.', 'Impossible de charger les actualités pour le moment.');
        list.appendChild(st);
        return;
      }
      /* the Reports tab carries its own block above the list: an empty list
         there must never say "no items" while the reports sit right above it */
      st.textContent = newsState.filter === 'pdf'
        ? t3('The reports are above.', 'التقارير فوق.', 'Les rapports sont ci-dessus.')
        : (API
          ? t3('No items in this filter yet.', 'لا توجد أخبار في هذا التصنيف حتى الآن.', 'Aucun article dans ce filtre pour le moment.')
          : t3('The feed is not connected yet.', 'لم يُربط مصدر الأخبار بعد.', "Le flux d'actualités n'est pas encore connecté."));
      list.appendChild(st);
      return;
    }

    items.forEach(function (it, idx) {
      /* the list version of his news card: the same template language as the
         big card (dark navy, a thin glowing gold frame, the red accent, the
         sector pill, the date) at the size a visitor scans on a phone. The
         thumbnail, the headline on two lines, the source, the date and
         "Discuss"; the summary, the three boxes and the brand line belong to
         the big card, which stays for a single published post. */
      var card = el('article', 'ncc');
      var cardTitle = cleanTitle(it.tAr || it.t);
      var arTitle = isArabicTitle(cardTitle);
      var sector = (it.s || 'ai');
      var techView = (newsState.filter === 'tech');
      var sectorLabel = techView ? 'TECHNOLOGY' : (sector === 'cyber' ? 'CYBER' : 'AI');
      var sectorClass = techView ? 'tech' : (sector === 'cyber' ? 'cyber' : 'ai');
      /* the row itself follows the page, so a list of mixed-language stories
         does not zig-zag; only the headline carries its own direction */
      card.setAttribute('data-sector', sectorClass);

      /* the card opens the story: one link over the whole card, with the
         Discuss button above it so the two never fight for the same tap */
      var hit = el('a', 'ncc-hit');
      hit.href = safeUrl(it.u);
      hit.target = '_blank';
      hit.rel = 'noopener';
      hit.setAttribute('aria-label', cardTitle || '');
      card.appendChild(hit);

      var thumb = el('span', 'ncc-thumb');
      var imgSrc = pickImage(it);
      /* No picture, or a picture that never arrives: the compact card fills
         the thumbnail with the big card's own placeholder rather than leaving
         an empty frame. Same mark, same sector label, same outlet underneath. */
      function tile() {
        thumb.innerHTML = '';
        var tl = el('span', 'ncc-tile ncc-tile--' + sectorClass);
        var mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        mark.setAttribute('class', 'ncc-tile-mark');
        mark.setAttribute('viewBox', '0 0 24 24');
        mark.setAttribute('fill', 'none');
        mark.setAttribute('stroke', 'currentColor');
        mark.setAttribute('stroke-width', '1.8');
        mark.setAttribute('stroke-linecap', 'round');
        mark.setAttribute('stroke-linejoin', 'round');
        mark.setAttribute('aria-hidden', 'true');
        mark.innerHTML = sectorClass === 'cyber'
          ? '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6"/>'
          : sectorClass === 'tech'
            ? '<path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l0-8z"/>'
            : '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="3.2"/>';
        tl.appendChild(mark);
        tl.appendChild(el('span', 'ncc-tile-sector', sectorLabel));
        var srcLabel = it.src || hostOf(it.u) || '';
        if (srcLabel) tl.appendChild(el('span', 'ncc-tile-src', srcLabel));
        thumb.appendChild(tl);
      }
      if (imgSrc) {
        var img = document.createElement('img');
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        /* The frame must never stay empty, and it must never sit there showing
           a broken picture either. Two things can go wrong — the address is
           dead, or the host answers with something that is not a picture — and
           both land on the sector tile the instant they happen: the image is
           taken out, never left behind as a broken frame, and no replacement
           address is guessed. (The old code retried the raw http address after
           a failure, which the page blocks as mixed content: that is what kept
           a broken frame on screen.)
           The watchdog under a request that never finishes is armed only once
           the card is near the screen. A picture still waiting its turn in a
           card far below the fold is not a failure: the old timer turned every
           off-screen lazy image into a tile after six seconds and threw the
           real picture away. */
        var settled = false, watchdog = 0, io = null;
        function stopWatch() {
          if (watchdog) { clearTimeout(watchdog); watchdog = 0; }
          if (io) { try { io.disconnect(); } catch (e) {} io = null; }
        }
        function fail() {
          if (settled) return;
          settled = true;
          stopWatch();
          tile();
        }
        function arm() {
          if (settled || watchdog) return;
          watchdog = setTimeout(function () {
            watchdog = 0;
            if (!settled && (!img.complete || !img.naturalWidth)) fail();
          }, 8000);
        }
        img.onerror = fail;
        img.onload = function () {
          if (!img.naturalWidth || !img.naturalHeight) { fail(); return; }
          settled = true;
          stopWatch();
        };
        img.src = imgUrl(imgSrc);
        thumb.appendChild(img);
        if ('IntersectionObserver' in window) {
          io = new IntersectionObserver(function (entries) {
            for (var e = 0; e < entries.length; e++) {
              if (entries[e].isIntersecting) { stopWatch(); arm(); break; }
            }
          }, { rootMargin: '400px 0px' });
          io.observe(thumb);
        } else {
          arm();
        }
      } else {
        tile();
      }
      card.appendChild(thumb);

      var body = el('div', 'ncc-body');
      var top = el('div', 'ncc-top');
      top.appendChild(el('span', 'ncc-pill ncc-pill--' + sectorClass, sectorLabel));
      if (it.k === 'pdf') top.appendChild(el('span', 'ncc-pill ncc-pill--pdf', 'REPORT'));
      /* the country the story came from: the same block the big card carried,
         at the compact card's size. The flag itself is the class flags.css
         already ships for that code, and the name beside it is the same map the
         big card uses; a code we ship no flag for keeps its name only, and a
         row with no country gets nothing at all. */
      var cc = String(it.country || it.Country || '').trim().toUpperCase();
      var flagBlock = null;
      if (/^[A-Z]{2}$/.test(cc)) {
        var cNames = COUNTRY_NAMES[cc] || null;
        var cLang = arTitle ? 'ar' : ((document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2));
        var cFull = cNames ? (cNames[cLang] || cNames.en) : cc;
        var cShort = (cLang !== 'ar' && cNames && cNames.short) ? cNames.short : cFull;
        var makeFlag = function (extra) {
          var flag = el('span', 'ncc-flag' + (extra ? ' ' + extra : ''));
          flag.title = cFull;
          if (FLAG_CODES[cc.toLowerCase()]) {
            var fi = el('span', 'ncc-flagimg fl-' + cc.toLowerCase());
            fi.setAttribute('role', 'img');
            fi.setAttribute('aria-label', cFull);
            flag.appendChild(fi);
          }
          flag.appendChild(el('span', 'ncc-flag-name', cShort));
          return flag;
        };
        /* Two places the flag can live, never both at once: on a phone it sits
           on the card's first line just before the source (the foot has no
           room for it beside the reactions, the count and «ناقش»), and on a
           wider card it keeps its block at the foot with the country's name
           beside it. One of the two is display:none at every width, so the
           country is always on the card and never announced twice. */
        top.appendChild(makeFlag('ncc-flag--top'));
        flagBlock = makeFlag('');
      }
      var srcName = it.src || hostOf(it.u);
      if (srcName) top.appendChild(el('span', 'ncc-src', srcName));
      /* the date rides with the source on the card's first line. The foot has
         to hold the country, the three reactions, the comment count and
         «ناقش»: on a 390px card that is one control too many for one line, and
         the date was the control that lost every squeeze (Dec 2026) */
      var when = it.pub || it.d;
      var whenText = when ? (fmtPub(when) || fmtDate(when)) : '';
      if (whenText) top.appendChild(el('span', 'ncc-date', whenText));
      body.appendChild(top);

      var titleEl = el('h3', 'ncc-title', cardTitle || '');
      titleEl.setAttribute('dir', arTitle ? 'rtl' : 'ltr');
      body.appendChild(titleEl);

      var foot = el('div', 'ncc-foot');
      /* the country rides at the foot of the card, in the empty area under the
         headline, the way the big card carries it: a small block with the flag
         and the name beside it, not an inline chip up beside the source */
      if (flagBlock) foot.appendChild(flagBlock);
      var dis = el('button', 'ncc-discuss', t('Discuss', 'ناقش'));
      dis.type = 'button';
      /* «ناقش» opens this story's own discussion, with the choice of writing
         with an email or without one. It never goes to the contact form. */
      dis.addEventListener('click', function () {
        /* The discussion prints this story's own card, and the card is what
           carries the three reactions there. The link therefore carries what
           the card already shows — the picture, the sector and the country —
           not only the headline and the address (Dec 2026). */
        var disc = 'discuss.html?t=' + encodeURIComponent(String(it.t || '').trim()) +
          '&u=' + encodeURIComponent(String(it.u || ''));
        if (imgSrc) disc += '&i=' + encodeURIComponent(imgSrc);
        if (sectorClass) disc += '&k=' + encodeURIComponent(sectorClass);
        if (/^[A-Z]{2}$/.test(cc)) disc += '&c=' + encodeURIComponent(cc);
        location.href = disc;
      });
      foot.appendChild(dis);
      body.appendChild(foot);

      card.appendChild(body);
      list.appendChild(card);
    });
    fitTitles(list);
  }

  /* ---------- a two-line headline that ends on a word, not inside one ----------
     The compact card gives the headline two lines. CSS clamps it there, but a
     clamp cuts wherever the second line runs out — «…until 202…» for a story
     about 2027 — and a headline that ends inside a number reads as a bug. This
     measures the real line height at the card's own width and keeps the
     longest run of whole words that still fits two lines, adding the ellipsis
     itself. It runs on the text as rendered, so it works the same for Arabic,
     English and French, and it never touches the card's height: the clamp and
     the two-line minimum stay exactly as they are. */
  /* how many lines the text actually occupies. Counting the distinct tops of
     the text's own client rects is exact in every language: a mixed Arabic
     headline with a Latin number can give two rects on one line, but both
     share a top, so they count once. */
  function lineCount(el) {
    var r = document.createRange();
    r.selectNodeContents(el);
    var rects = r.getClientRects();
    if (!rects.length) return 0;
    var tops = [];
    for (var i = 0; i < rects.length; i++) {
      var top = Math.round(rects[i].top);
      if (tops.indexOf(top) < 0) tops.push(top);
    }
    return tops.length;
  }

  function fitTitle(el) {
    if (!el) return;
    var full = el.getAttribute('data-full');
    if (full == null) { full = el.textContent || ''; el.setAttribute('data-full', full); }
    /* measure the untruncated text: take the clamp off so every line is laid
       out and can be counted */
    var prevDisplay = el.style.display, prevClamp = el.style.webkitLineClamp, prevOverflow = el.style.overflow;
    el.style.display = 'block';
    el.style.webkitLineClamp = 'unset';
    el.style.overflow = 'visible';
    el.textContent = full;
    var over = lineCount(el) > 2;
    if (!over) {
      el.style.display = prevDisplay;
      el.style.webkitLineClamp = prevClamp;
      el.style.overflow = prevOverflow;
      return;
    }
    var words = full.split(/\s+/).filter(function (w) { return w; });
    var lo = 1, hi = words.length - 1, best = '';
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var cand = words.slice(0, mid).join(' ') + '…';
      el.textContent = cand;
      if (lineCount(el) <= 2) { best = cand; lo = mid + 1; } else { hi = mid - 1; }
    }
    el.textContent = best || (words[0] || '') + '…';
    el.style.display = prevDisplay;
    el.style.webkitLineClamp = prevClamp;
    el.style.overflow = prevOverflow;
  }

  function fitTitles(list) {
    if (!list) return;
    var titles = list.querySelectorAll('.ncc-title');
    for (var i = 0; i < titles.length; i++) {
      /* only the ones the clamp actually bites: a headline that already fits
         two lines is left exactly as the feed wrote it */
      if (titles[i].scrollHeight > titles[i].clientHeight + 1) fitTitle(titles[i]);
      else if (titles[i].getAttribute('data-full') == null) {
        titles[i].setAttribute('data-full', titles[i].textContent || '');
      }
    }
  }

  /* a phone turned sideways, or a window dragged across the 480 and 1000
     breakpoints, changes how many characters a line holds */
  var fitTimer = null;
  window.addEventListener('resize', function () {
    if (fitTimer) clearTimeout(fitTimer);
    fitTimer = setTimeout(function () {
      var l = document.getElementById('news-list');
      if (l) fitTitles(l);
    }, 180);
  });


  /* The big card, kept here for the day a single published post gets its own
     page: it is the same markup the news list used to print for every item,
     untouched. The list itself now prints the compact card above. */
  function bigNewsCard(it, idx) {
        /* his card template: dark navy card, a neon-framed image panel, the
           Arabic headline, the summary under it, three small outlined boxes, a
           red "read the full story" button, the brand line at the foot.
           Everything below comes from real feed fields; a field that is not in
           the feed yet is simply not rendered. */
        var card = el('a', 'nc');
        var cardTitle = cleanTitle(it.t);
        var arTitle = isArabicTitle(cardTitle);
        card.setAttribute('dir', arTitle ? 'rtl' : 'ltr');
        card.href = safeUrl(it.u);
        card.target = '_blank';
        card.rel = 'noopener';

        var sector = (it.s || 'ai');
        var techView = (newsState.filter === 'tech');
        var sectorLabel = techView ? 'TECHNOLOGY' : (sector === 'cyber' ? 'CYBER' : 'AI');
        var sectorClass = techView ? 'tech' : (sector === 'cyber' ? 'cyber' : 'ai');

        var head = el('div', 'nc-head');
        var left = el('div', 'nc-head-left');
        var shield = document.createElement('img');
        shield.className = 'nc-shield';
        shield.src = 'images/ry-shield.png';
        shield.alt = '';
        shield.setAttribute('aria-hidden', 'true');
        shield.width = 46; shield.height = 40; shield.loading = 'lazy';
        left.appendChild(shield);
        var num = el('span', 'nc-num', String(idx + 1));
        left.appendChild(num);
        var pill = el('span', 'nc-pill ' + sectorClass, sectorLabel);
        left.appendChild(pill);
        if (it.k === 'pdf') left.appendChild(el('span', 'nc-pill pdf', 'REPORT'));
        head.appendChild(left);
        head.appendChild(el('span', 'nc-cta', t('Read the full story', 'اقرأ الخبر كاملاً')));
        card.appendChild(head);

        var body = el('div', 'nc-body');

        var media = el('div', 'nc-media');
        /* One builder for the slot's fallback tile, used in two cases that used
           to look different: a row that carries no image at all, and a row whose
           image is dead (hotlink-blocked, expired CDN, 404). Both now end on the
           same finished sector tile, so a card never shows an empty panel or a
           broken-image glyph. No replacement URL is guessed: the tile is drawn
           from the card's own sector, label and source name. */
        function buildTile() {
          var tile = el('div', 'nc-tile nc-tile-' + sectorClass);
          var mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          mark.setAttribute('class', 'nc-tile-mark');
          mark.setAttribute('viewBox', '0 0 24 24');
          mark.setAttribute('fill', 'none');
          mark.setAttribute('stroke', 'currentColor');
          mark.setAttribute('stroke-width', '1.6');
          mark.setAttribute('stroke-linecap', 'round');
          mark.setAttribute('stroke-linejoin', 'round');
          mark.setAttribute('aria-hidden', 'true');
          mark.innerHTML = sectorClass === 'cyber'
            ? '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6"/>'
            : sectorClass === 'tech'
              ? '<path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l0-8z"/>'
              : '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="3.2"/>';
          tile.appendChild(mark);
          /* the sector says what kind of story this is, in the site's own tech
             face, and the outlet sits small underneath it: a deliberate tile
             rather than a missing picture with a name in it */
          tile.appendChild(el('span', 'nc-tile-sector', sectorLabel));
          var srcName = it.src || hostOf(it.u) || '';
          if (srcName) tile.appendChild(el('span', 'nc-tile-src', srcName));
          return tile;
        }
        function showTile() {
          if (img.parentNode) img.remove();
          media.classList.add('is-empty');
          if (!media.querySelector('.nc-tile')) media.appendChild(buildTile());
        }
        var img = document.createElement('img');
        var imgSrc = pickImage(it);
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        if (imgSrc) {
          img.src = imgUrl(imgSrc);
          /* a failed picture goes straight to the tile: no broken frame, and
             no guessed replacement address */
          img.onerror = function () { showTile(); };
          img.onload = function () { if (!img.naturalWidth || !img.naturalHeight) showTile(); };
        }
        if (imgSrc) media.appendChild(img);
        if (!imgSrc) showTile();
        body.appendChild(media);

        var text = el('div', 'nc-text');
        text.appendChild(el('h3', 'nc-title', cardTitle || ''));
        /* A foreign headline keeps its own language, and the Arabic rendering the
           collector stored in the row is printed directly under it: the original
           stays the loud element, the Arabic sits one step smaller and muted,
           two lines at most. No Arabic on the row means no line, and the card is
           exactly what it was. */
        var arT = String(it.ar || it.Ar || '').trim();
        if (arT && arT !== String(it.t || '').trim()) {
          var arLine = el('p', 'nc-title-ar', arT);
          arLine.setAttribute('dir', 'rtl');
          arLine.setAttribute('lang', 'ar');
          text.appendChild(arLine);
        }
        var summary = it.summary || it.Summary || it.sum || it.excerpt || '';
        if (summary) text.appendChild(el('p', 'nc-excerpt', summary));

        /* The country the story came from, when the API sends one: a flag block
           in the empty space under the summary. A block, not a floating flag:
           rounded corners and a thin edge, no shadow and no gloss, so it reads as
           part of the card rather than a sticker or a button. No country means no
           block; a code we ship no flag for shows the code inside the block. */
        var cc = String(it.country || it.Country || '').trim().toUpperCase();
        var flagBlock = null;
        if (/^[A-Z]{2}$/.test(cc)) {
          /* the country, written out beside its flag: he does not read flags, the
             name is what tells him where the story came from. Arabic on an Arabic
             card, English on an English one, taken from the card's own language
             rather than the page's, so a card never mixes the two. */
          var names = COUNTRY_NAMES[cc] || null;
          var wanted = arTitle ? 'ar' : ((document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2));
          var full = names ? (names[wanted] || names.en) : cc;
          /* a name that cannot fit the block at its full length is written short
             (UAE, US, UK) and the full name stays in the tooltip; nothing is ever
             clipped and no name is ever broken mid-word */
          var label = (wanted !== 'ar' && names && names.short) ? names.short : full;
          flagBlock = el('span', 'nc-flagblock nc-flagblock--named nc-flagblock--orange');
          flagBlock.title = full;
          /* the pixels come from a class in images/flags.css, embedded as a data
             URI, so the site ships no flags folder and fetches nothing for a flag.
             A country we hold no flag for keeps the code pill in the block. */
          if (FLAG_CODES[cc.toLowerCase()]) {
            var fi = el('span', 'nc-flagimg fl-' + cc.toLowerCase());
            fi.setAttribute('role', 'img');
            fi.setAttribute('aria-label', label);
            flagBlock.appendChild(fi);
          } else {
            flagBlock.classList.add('nc-flagblock-code');
          }
          /* the column beside the flag is fixed, so a long name steps down a size
             rather than running into the edge of the block. Arabic glyphs run
             wider than Latin ones, so its steps come sooner. */
          var ln = label.length;
          var step = (wanted === 'ar')
            ? (ln >= 10 ? ' is-sm' : (ln >= 7 ? ' is-md' : ''))
            : (ln >= 12 ? ' is-sm' : (ln >= 9 ? ' is-md' : ''));
          var nm = el('span', 'nc-flagblock-name' + step, label);
          nm.setAttribute('dir', wanted === 'ar' ? 'rtl' : 'ltr');
          flagBlock.appendChild(nm);
        }

        var boxes = el('div', 'nc-boxes');
        var src = it.src || hostOf(it.u);
        if (src) boxes.appendChild(el('span', 'nc-box', src));
        if (it.d) boxes.appendChild(el('span', 'nc-box', fmtDate(it.d)));
        /* the item's own day and, when the feed carries a time, the time too.
           Absent on older rows: then nothing is added and the card is unchanged. */
        if (it.pub) {
          var pubLabel = fmtPub(it.pub);
          if (pubLabel) boxes.appendChild(el('span', 'nc-box nc-box-pub', pubLabel));
        }
        var langCode = String(it.language || it.Language || it.lang || '').toLowerCase().slice(0, 2);
        var langLabel = langCode === 'ar' ? t('Arabic', 'عربي')
          : langCode === 'en' ? t('English', 'إنجليزي')
          : langCode === 'de' ? t('German', 'ألماني') : '';
        if (langLabel) boxes.appendChild(el('span', 'nc-box', langLabel));
        /* the flag block rides on the chip band, at the end of the row, in the
           empty space between the chips and the card's edge. It is positioned
           against the chip row rather than laid out in it, so it cannot move the
           chips, the headline or the summary, and it cannot make the card taller. */
        if (flagBlock) boxes.appendChild(flagBlock);
        if (boxes.children.length) text.appendChild(boxes);
        body.appendChild(text);
        card.appendChild(body);

        var foot = el('div', 'nc-foot');
        foot.appendChild(el('span', 'nc-handle', '@dr_ramy_yousry'));
        foot.appendChild(el('span', 'nc-sign', 'د. رامي يسري'));
        card.appendChild(foot);

    return card;
  }
  /* The article's own publication time, in the page's language and Cairo time:
     "7 Dec, 10:00 pm" / "7 ديسمبر، 10:00 م". The time is printed only when the
     value actually carries one; a date-only value prints the day. */
  function fmtPub(v) {
    if (!v) return '';
    var d = new Date(v);
    if (!d || isNaN(d.getTime())) return '';
    var lc = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    var locale = lc === 'ar' ? 'ar-EG-u-nu-latn' : (lc === 'fr' ? 'fr-FR' : 'en-GB');
    var hasTime = /[T ]\d{1,2}:\d{2}/.test(String(v));
    var opts = { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short' };
    if (hasTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
    try {
      return new Intl.DateTimeFormat(locale, opts).format(d);
    } catch (e) {
      return '';
    }
  }
  /* the story card is written in a later block, outside this one: without this
     line its date falls back to a raw Western-digit stamp */
  window.fmtPub = fmtPub;

  function initNewsPage() {
    var list = document.getElementById('news-list');
    if (!list) return;

    /* news.html?sector=ai|cyber|pdf opens the page already filtered, and the
       list is fetched for that sector alone so it always has a full set. */
    var wanted = '';
    try { wanted = String(new URLSearchParams(location.search).get('sector') || '').toLowerCase(); } catch (e) { wanted = ''; }
    if (['ai', 'cyber', 'tech', 'pdf', 'all'].indexOf(wanted) < 0) wanted = '';
    if (wanted) {
      newsState.filter = wanted;
      document.querySelectorAll('.news-chip').forEach(function (c) {
        c.classList.toggle('active', (c.getAttribute('data-filter') || 'all') === wanted);
      });
    }

    /* the list marks itself busy while a fetch is in flight, so a tap always
       shows an answer: the region filter itself is client-side and paints on the
       same frame, the sector chips and the first load are what fetch */
    function setBusy(on) {
      if (list) list.classList.toggle('is-loading', !!on);
      var rg = document.getElementById('news-region');
      if (rg) rg.setAttribute('aria-busy', on ? 'true' : 'false');
    }
    function loadNews(filter) {
      var apiSector = (filter === 'ai' || filter === 'cyber' || filter === 'tech') ? filter : 'all';
      setBusy(true);
      withCache('news_' + apiSector, { action: 'news', sector: apiSector, limit: 60 })
        .then(function (data) {
          newsState.items = (data && data.items) || [];
          newsState.filter = filter;
          newsState.loaded = true;
          newsState.failed = false;
          renderNews();
          setBusy(false);
        })
        .catch(function () { newsState.filter = filter; newsState.loaded = true; newsState.failed = true; renderNews(); setBusy(false); });
    }

    /* One bloc at a time, the same way the home band behaves: a tap selects that
       bloc and the list switches to it, a second tap on the same one clears the
       choice and the whole list comes back. The two used to be independent
       toggles, so pressing the second one while the first was on painted the
       union of both - which is the whole list, and reads as "nothing happened". */
    document.querySelectorAll('.news-region-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-region');
        var wasOn = !!newsState.regions[key];
        newsState.regions = {};
        if (!wasOn) newsState.regions[key] = true;
        document.querySelectorAll('.news-region-btn').forEach(function (x) {
          var on = !!newsState.regions[x.getAttribute('data-region')];
          x.classList.toggle('active', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderNews();
      });
    });

    document.querySelectorAll('.news-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.news-chip').forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        var f = chip.getAttribute('data-filter') || 'all';
        loadNews(f);
      });
    });

    loadNews(wanted || 'all');

    /* ---- the summaries, served from his own media host --------------------
       The site API still hands the browser a Google Drive link, and those
       files are private to his Google account: a visitor, or his own phone
       signed out, lands on Google's sign-in page instead of the PDF. The news
       script now publishes every summary PDF to media.ramyyousry.com (bucket
       drr-site-media) and writes summaries/index.json beside them, so the page
       reads that list. When it loads, it owns the summary card and the three
       report buttons and the Drive link is never used; when it does not load,
       the old API wiring below stays as the fallback. */
    var REPORTS_INDEX = 'https://media.ramyyousry.com/summaries/index.json';

    function newestOf(list, kind) {
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].kind === kind && list[i].pdf) return list[i];
      }
      return null;
    }

    function paintReports(list) {
      window.__drrReports = true;
      var daily = newestOf(list, 'daily');
      if (daily) {
        var box = document.getElementById('news-summary');
        var pdf = document.getElementById('ns-pdf');
        if (pdf) { pdf.href = safeUrl(daily.pdf); pdf.hidden = false; }
        var img = document.getElementById('ns-img');
        var blk = document.getElementById('ns-src');
        if (img && daily.img && !(window.__isPortrait && window.__isPortrait(daily.img))) {
          img.onerror = function () { img.removeAttribute('src'); img.hidden = true; };
          img.src = imgUrl(daily.img);
          img.hidden = false;
          if (blk) blk.hidden = true;
        }
        var dateEl = document.getElementById('ns-date');
        if (dateEl) dateEl.textContent = fmtDay(daily.date);
        var dbtn = document.getElementById('nr-daily');
        if (dbtn) {
          dbtn.href = safeUrl(daily.pdf);
          dbtn.hidden = false;
          var dd = document.getElementById('nr-daily-date');
          if (dd) dd.textContent = fmtDay(daily.date);
        }
        if (box) box.hidden = false;
      }
      var weekly = newestOf(list, 'weekly');
      if (weekly) wireReport('nr-weekly', weekly.pdf, null, fmtDay(weekly.date));
      var monthly = newestOf(list, 'monthly');
      if (monthly) wireReport('nr-monthly', monthly.pdf, null, fmtMonth(monthly.date));
    }

    fetch(REPORTS_INDEX, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (m) { if (m && m.reports && m.reports.length) paintReports(m.reports); })
      .catch(function () {});

    withCache('stats', { action: 'stats' }).then(function (s) {
      if (!s) return;
      var box = document.getElementById('news-summary');
      if (!box || !s.latest) return;
      /* the published list above already wired the card and the buttons */
      if (window.__drrReports) return;
      var img = document.getElementById('ns-img');
      var blk = document.getElementById('ns-src');
      var limg = pickImage(s.latest);
      if (img && limg && !(window.__isPortrait && window.__isPortrait(limg))) {
        img.onerror = function () {
          if (/^http:\/\//i.test(limg) && img.getAttribute('src') !== limg) { img.src = limg; return; }
          img.removeAttribute('src'); img.hidden = true;
        };
        img.src = imgUrl(limg); img.hidden = false;
        if (blk) blk.hidden = true;
      } else if (img) {
        img.removeAttribute('src'); img.hidden = true;
        if (blk) {
          var nm = blk.querySelector('.ns-src-name');
          if (nm) nm.textContent = s.latest.src || t('Ramy Intelligence', 'رامي إنتليجنس');
          var lurl = s.latest.logo || '';
          var old = blk.querySelector('.ns-src-logo');
          if (old) old.remove();
          if (lurl && nm) {
            var lg = document.createElement('img');
            lg.className = 'ns-src-logo';
            lg.alt = '';
            nm.hidden = true;
            lg.onload = function () { if (lg.naturalWidth && lg.naturalWidth < 32) { lg.remove(); nm.hidden = false; } };
            lg.onerror = function () { lg.remove(); nm.hidden = false; };
            lg.src = lurl;
            blk.insertBefore(lg, nm);
          }
          blk.hidden = false;
        }
      }
      var dateEl = document.getElementById('ns-date');
      if (dateEl && s.latest.date) dateEl.textContent = fmtDate(s.latest.date);
      var pdf = document.getElementById('ns-pdf');
      if (pdf && s.latest.pdf) { pdf.href = safeUrl(s.latest.pdf); pdf.hidden = false; }
      /* the reports tab: the daily one is the same file the brief links to;
         weekly and monthly exist only when the pipeline publishes them, and
         until then the button says so instead of pretending */
      var daily = document.getElementById('nr-daily');
      if (daily && s.latest.pdf) {
        daily.href = safeUrl(s.latest.pdf);
        daily.hidden = false;
        var dd = document.getElementById('nr-daily-date');
        if (dd && s.latest.date) dd.textContent = fmtDate(s.latest.date);
      }
      wireReport('nr-weekly', s.latest.weekly_pdf, s.latest.weekly_date);
      wireReport('nr-monthly', s.latest.monthly_pdf, s.latest.monthly_date);
      box.hidden = false;
    }).catch(function () {});
  }

  /* a report button that only becomes a link when the pipeline has published
     that period; otherwise it stays the quiet "coming soon" it is in the markup */
  function wireReport(id, url, date, label) {
    var b = document.getElementById(id);
    if (!b || !url) return;
    var a = document.createElement('a');
    a.className = 'nr-btn';
    a.id = id;
    a.href = safeUrl(url);
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML = b.innerHTML;
    var d = a.querySelector('.nr-soon');
    if (d) {
      d.className = 'nr-d';
      /* the i18n pass rewrites any element that still carries data-en/ar/fr
         from its own dictionary, which would put "coming soon" back on a
         report that is published now */
      d.removeAttribute('data-en'); d.removeAttribute('data-ar'); d.removeAttribute('data-fr');
      d.textContent = label || (date ? fmtDate(date) : '');
    }
    b.parentNode.replaceChild(a, b);
  }

  /* ---------------- gallery ---------------- */
  /* an album carries its own name in each language, so the card and the viewer
     read in the page's language instead of always in English */
  function albTitle(a) {
    var l = lang();
    return (l === 'ar' && a.titleAr) || (l === 'fr' && a.titleFr) || a.title || '';
  }
  function albDesc(a) {
    var l = lang();
    return (l === 'ar' && a.descAr) || (l === 'fr' && a.descFr) || a.desc || '';
  }

  function albumCard(album) {
    var card = el('div', 'album-card');
    card.setAttribute('data-album', (album && album.id) || '');
    var cover = el('div', 'album-cover');
    if (album.cover) {
      var img = document.createElement('img');
      img.src = album.cover;
      img.alt = album.title || '';
      img.loading = 'lazy';
      cover.appendChild(img);
    } else {
      cover.textContent = album.icon || '🖼️';
    }
    card.appendChild(cover);

    var body = el('div', 'album-body');
    body.appendChild(el('h3', null, albTitle(album)));
    var ad = albDesc(album);
    if (ad) body.appendChild(el('p', null, ad));

    var foot = el('div', 'album-foot');
    foot.appendChild(el('span', 'album-tag' + (album.public === false ? ' locked' : ''),
      album.public === false ? t3('Approval only', 'بموافقة', 'Sur approbation') : t3('Open', 'مفتوح', 'Ouvert')));

    var btn = el('button', 'album-open', t3('View album →', 'افتح الألبوم ←', 'Ouvrir l’album →'));
    btn.type = 'button';
    btn.setAttribute('data-album', album.id || '');
    foot.appendChild(btn);
    body.appendChild(foot);
    card.appendChild(body);
    return card;
  }

  function openAlbum(album) {
    /* an approval-only album is not opened from here: the visitor asks for it,
       and the request card at the foot of the page takes the name and email */
    if (album && album.public === false) {
      var gate = document.querySelector('.gate-box');
      if (gate) {
        gate.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var f = gate.querySelector('input[name="name"]');
        if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }, 380);
        gate.classList.add('is-asked');
        setTimeout(function () { gate.classList.remove('is-asked'); }, 1600);
        return;
      }
    }
    /* The album opens on this site now, on album.html, with the photos served
       from media.ramyyousry.com. The Drive folder it used to open is no longer
       the album's home: the photos were moved to R2 (Dec 2026). */
    if (!album || !album.id) return;
    location.href = 'album.html?album=' + encodeURIComponent(album.id);
  }

  /* One click handler for every album button, on the document, so a redraw or
     a language change can never leave a card with a dead button (his report,
     Dec 2026: pressing a card did nothing and left a white panel behind). */
  function wireAlbumClicks() {
    if (window.__drrAlbumClicks) return;
    window.__drrAlbumClicks = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      /* the whole card answers: the cover, the "Open" tag and the button all
         open the album (his note, Dec 2026) */
      var hit = t.closest('.album-card') || t.closest('.album-open');
      if (!hit) return;
      var id = hit.getAttribute('data-album');
      if (!id) {
        var b = t.closest('.album-open');
        id = b ? b.getAttribute('data-album') : '';
      }
      var list = window.SITE_ALBUMS || [];
      var found = null;
      for (var i = 0; i < list.length; i++) { if (String(list[i].id) === String(id)) { found = list[i]; break; } }
      if (!found && list.length) found = list[0];
      e.preventDefault();
      openAlbum(found);
    }, true);
  }

  function initGallery() {
    wireAlbumClicks();
    var grid = document.getElementById('gallery-grid');
    if (!grid) return;

    var close = document.getElementById('album-viewer-close');
    var viewer = document.getElementById('album-viewer');
    if (close && viewer) close.addEventListener('click', function () {
      viewer.classList.remove('open');
      /* the frame is optional: a page that carries the button but not the
         viewer used to throw here (Dec 2026) */
      var frame = document.getElementById('album-viewer-frame');
      if (frame) frame.src = '';
      document.body.style.overflow = '';
    });

    var local = window.SITE_ALBUMS || [];

    function draw(albums) {
      grid.innerHTML = '';
      if (!albums.length) {
        var st = el('div', 'news-state');
        st.textContent = t3('No albums published yet.', 'لا توجد ألبومات منشورة حتى الآن.', 'Aucun album publié pour l’instant.');
        grid.appendChild(st);
        return;
      }
      albums.forEach(function (a) { grid.appendChild(albumCard(a)); });
    }

    redrawGallery = function () { draw(window.SITE_ALBUMS || local); };
    draw(local);
    withCache('albums', { action: 'albums' }).then(function (data) {
      var remote = (data && data.albums) || [];
      if (remote.length) draw(remote);
    }).catch(function () {});

    var form = document.getElementById('gate-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var msg = document.getElementById('gate-msg');
        var name = form.querySelector('[name="name"]').value.trim();
        var email = form.querySelector('[name="email"]').value.trim();
        if (!name || !email) return;

        msg.className = 'gate-msg';
        msg.textContent = t3('Sending…', 'بيتبعت…', 'Envoi…');
        /* The request lands in his dashboard, in the same list as the contact
           form and the follow requests. When the deployed worker does not
           carry /api/gate yet (it answers 404 no_route), the old Apps Script
           gate post decides the answer instead, exactly as it did before. */
        function sheetGate() {
          if (!API) return Promise.reject(new Error('not-configured'));
          return fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'gate', name: name, email: email })
          }).then(function (r) { return r.json(); });
        }
        var csrf = '';
        try { var cm = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/); if (cm && cm[1]) csrf = decodeURIComponent(cm[1]); } catch (err) {}
        var altProof = String((form.dataset && form.dataset.pcAltProof) || '');
        fetch('/api/gate', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', accept: 'application/json', 'x-csrf': csrf },
          body: JSON.stringify({
            name: name,
            email: email,
            album: '',
            page: location.pathname,
            alt_proof: altProof,
            hp: ''
          })
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            return { status: r.status, body: j || {} };
          });
        }).then(function (res) {
          var body = res.body || {};
          if (body.ok === true) {
            /* landed in the dashboard; the sheet still keeps its own copy */
            sheetGate().catch(function () {});
            return { ok: true };
          }
          if (res.status === 404 || body.error === 'no_route') return sheetGate();
          throw new Error(body.error || 'bad');
        }).then(function (res) {
          if (res && res.ok) {
            msg.className = 'gate-msg ok';
            msg.textContent = t3('Request sent. You will get a reply once it is reviewed.', 'طلبك وصل. هتوصلك الموافقة بعد المراجعة.', 'Demande envoyée. Vous recevrez une réponse après examen.');
            form.reset();
            if (window.PCPrefill && window.PCPrefill.reapply) window.PCPrefill.reapply(form);
          } else { throw new Error('bad'); }
        }).catch(function (err) {
          msg.className = 'gate-msg err';
          if (err && err.message === 'alt_email_unverified') {
            msg.textContent = t3('Please verify the alternate email first.', 'لازم تأكد البريد البديل بكود التحقق الأول.', 'Veuillez vérifier l’autre e-mail d’abord.');
            if (window.PCPrefill && window.PCPrefill.openAltModal) window.PCPrefill.openAltModal(form);
            return;
          }
          msg.textContent = t3('Could not send. Try again later.', 'مش اتظبط. جرّب تاني بعد شوية.', 'Envoi impossible. Réessayez plus tard.');
        });
      });
    }
  }

  /* ---------------- boot + language changes ---------------- */
  function boot() {
    localizeStatic();
    initBand();
    initNewsPage();
    initGallery();
  }

  if (window.__drrWait()) {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // re-render labels when the site's language switcher changes <html lang>
  var lastLang = lang();
  var mo = new MutationObserver(function () {
    var now = lang();
    if (now === lastLang) return;
    lastLang = now;
    localizeStatic();
    if (document.getElementById('wx-chip')) renderWeather();
    if (document.getElementById('live-band')) { wireBandRegion(); loadSector('ai'); loadSector('cyber'); loadSector('tech'); }
    if (document.getElementById('news-list')) renderNews();
    if (document.getElementById('gallery-grid')) redrawGallery();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();

/* =====================================================================
   v4 additions: hero photo lightbox + "follow the news" request
   ===================================================================== */
document.addEventListener('DOMContentLoaded', function () {
  function lang2() { return (document.documentElement.getAttribute('lang') || 'en').slice(0, 2); }
  function tr(en, ar) { return lang2() === 'ar' ? ar : en; }

  function localizeNew() {
    var code = lang2();
    document.querySelectorAll('[data-en]').forEach(function (n) {
      var v = n.getAttribute('data-' + code) || n.getAttribute('data-en');
      if (v) n.textContent = v;
    });
  }

  /* ---------- lightbox ---------- */
  var img = document.getElementById('hero-photo-img');
  var box = document.getElementById('lightbox');
  var big = document.getElementById('lightbox-img');
  var closeBtn = document.getElementById('lightbox-close');

  function openBox() {
    if (!box || !big || !img) return;
    big.src = img.getAttribute('data-full') || img.currentSrc || img.src;
    box.hidden = false;
    box.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function shutBox() {
    if (!box) return;
    box.hidden = true;
    box.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  if (img) {
    img.addEventListener('click', openBox);
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBox(); }
    });
  }
  if (box) box.addEventListener('click', function (e) { if (e.target === box) shutBox(); });
  if (closeBtn) closeBtn.addEventListener('click', shutBox);

  /* ---------- follow modal ---------- */
  var fBtn = document.getElementById('follow-btn');
  var fModal = document.getElementById('follow-modal');
  var fClose = document.getElementById('follow-close');
  var fForm = document.getElementById('follow-form');
  var fMsg = document.getElementById('follow-msg');

  /* Both old buttons (the band's "Follow the news" and the news card's PDF brief)
     open the top-bar signup panel. The old modal keeps its markup but no longer
     collects anything and has no transport of its own. */
  function openFollow() {
    if (window.openFollowPanel) { window.openFollowPanel(); return; }
  }
  function shutFollow() {
    if (!fModal) return;
    fModal.hidden = true;
    fModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  /* stop the click here: the panel closes itself on any click outside it */
  if (fBtn) fBtn.addEventListener('click', function (e) { e.stopPropagation(); openFollow(); });
  if (fClose) fClose.addEventListener('click', shutFollow);
  if (fModal) fModal.addEventListener('click', function (e) { if (e.target === fModal) shutFollow(); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    shutBox(); shutFollow(); shutNews();
  });

  /* ---------- news item card (second layer of the ticker) ---------- */
  var nModal = document.getElementById('news-modal');
  var nClose = document.getElementById('news-close');
  var nTitle = document.getElementById('news-card-title');
  var nBadges = document.getElementById('news-card-badges');
  var nMeta = document.getElementById('news-card-meta');
  var nNote = document.getElementById('news-card-note');
  var nOpen = document.getElementById('news-card-open');
  var nFollow = document.getElementById('news-card-follow');

  window.__openNewsCard = function (it) {
    if (!nModal || !it) return;
    var sector = (it.s || 'ai');
    var nBox = document.querySelector('#news-modal .news-box');
    if (nBox) { nBox.setAttribute('dir', window.__isArabicTitle(it.t) ? 'rtl' : 'ltr'); }
    var sec = document.getElementById('news-card-sector');
    if (sec) { sec.textContent = sector === 'cyber' ? 'CYBER' : 'AI'; }
    var urg = document.getElementById('news-card-urgent');
    if (urg) { urg.hidden = !(it.i >= 9 || it.k === 'pdf'); }
    if (nTitle) nTitle.textContent = window.cleanTitle(it.tAr || it.t) || '';
    if (nBadges) nBadges.innerHTML = '';
    var srcEl = document.getElementById('news-card-source');
    if (srcEl) {
      var parts = [];
      if (it.src) parts.push(it.src);
      /* the story's own publication time when the feed carries one, and the
         moment the row was collected only when it does not. One formatter for
         the whole page, so the card and the chip agree and Arabic prints
         Arabic-Indic digits here as it does everywhere else. */
      var when = '';
      try { when = (window.fmtPub && window.fmtPub(it.pub || it.d)) || ''; } catch (e) { when = ''; }
      if (when) parts.push(when);
      srcEl.textContent = parts.join('  ·  ');
    }
    if (nNote) {
      if (it.n) { nNote.textContent = it.n; nNote.hidden = false; }
      else { nNote.hidden = true; nNote.textContent = ''; }
    }
    var imp = document.getElementById('news-card-imp');
    if (imp) {
      var impTxt = (typeof it.i === 'number' && it.i > 0) ? tr('Importance ', 'الأهمية ') + it.i + '/10' : '';
      if (it.k === 'pdf') impTxt = tr('Full report (PDF) on the platform', 'تقرير كامل (PDF) على المنصة');
      imp.textContent = impTxt;
      imp.hidden = !impTxt;
    }
    var media = document.getElementById('news-card-media');
    if (media) {
      media.innerHTML = '';
      var host = '';
      try { host = (it.src || (it.u ? new URL(it.u).hostname.replace(/^www\./, '') : '')); } catch (e) { host = it.src || ''; }
      function srcBlock() {
        var box = document.createElement('div');
        box.className = 'nc-src-block';
        var nm = document.createElement('span');
        nm.className = 'nc-src-name';
        nm.textContent = host || tr('Original source', 'المصدر الأصلي');
        var lb = document.createElement('span');
        lb.className = 'nc-src-label';
        lb.textContent = tr('source', 'المصدر');
        /* the source's name goes into the slot first, so the slot is never
           empty and never holds a frame that failed to fill */
        box.appendChild(nm); box.appendChild(lb);
        /* the source's own logo replaces the name only once it has actually
           loaded and is wide enough to read. The logo is preloaded outside
           the document and the <img> is created only after that, so a dead
           URL, a blocked request or a 16px favicon can never leave a
           broken-image glyph in the card: the name simply stays. */
        var logoUrl = it.logo || '';
        if (!logoUrl) {
          try { if (it.u) logoUrl = new URL(it.u).origin + '/favicon.ico'; } catch (e) { logoUrl = ''; }
        }
        if (logoUrl) {
          var probe = new Image();
          probe.onload = function () {
            if (!(probe.naturalWidth >= 32)) return;
            var lg = document.createElement('img');
            lg.className = 'nc-src-logo';
            lg.alt = host || tr('Original source', 'المصدر الأصلي');
            lg.decoding = 'async';
            lg.src = imgUrl(logoUrl);
            nm.hidden = true;
            box.insertBefore(lg, nm);
          };
          probe.onerror = function () {};
          probe.src = imgUrl(logoUrl);
        }
        return box;
      }
      var modalImg = pickImage(it);
      if (modalImg && !(window.__isPortrait && window.__isPortrait(modalImg))) {
        var im = document.createElement('img');
        im.className = 'nc-media-img';
        im.alt = window.cleanTitle(it.t) || host || '';
        im.loading = 'lazy';
        im.onerror = function () { media.innerHTML = ''; media.appendChild(srcBlock()); };
        im.src = imgUrl(modalImg);
        media.appendChild(im);
      } else {
        media.appendChild(srcBlock());
      }
    }
    if (nOpen) nOpen.href = window.safeUrl(it.u);
    nModal.hidden = false;
    nModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  function shutNews() {
    if (!nModal) return;
    nModal.hidden = true;
    nModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  if (nClose) nClose.addEventListener('click', shutNews);
  if (nModal) nModal.addEventListener('click', function (e) { if (e.target === nModal) shutNews(); });
  if (nFollow) nFollow.addEventListener('click', function (e) { e.stopPropagation(); shutNews(); openFollow(); });

  /* keep the new bits in the right language when the switcher is used */
  document.addEventListener('DOMContentLoaded', localizeNew);
  var sw = document.getElementById('lang-switcher');
  if (sw) sw.addEventListener('click', function () { setTimeout(localizeNew, 40); });
  window.addEventListener('load', localizeNew);
});

/* =====================================================================
   v10: live news drawer — replaces the two vertical edge rails.
   A slim tab on the LEFT edge (with a pulsing live dot) opens a drawer
   with AI / CYBER headlines. Closes on X, outside tap or Escape.
   ===================================================================== */
(function () {
  var tabEl = null, dimEl = null, drawerEl = null, current = 'ai', altTimer = null;
  var TXT = {
    en: { live: 'LIVE NEWS', all: 'All news \u2192', ai: 'AI', cyber: 'CYBER', tech: 'TECH', close: 'Close', open: 'Open live news' },
    ar: { live: '\u0623\u062e\u0628\u0627\u0631 \u0645\u0628\u0627\u0634\u0631\u0629', all: '\u0643\u0644 \u0627\u0644\u0623\u062e\u0628\u0627\u0631 \u2190', ai: '\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a', cyber: '\u0623\u0645\u0646 \u0633\u064a\u0628\u0631\u0627\u0646\u064a', tech: '\u062a\u0643\u0646\u0648\u0644\u0648\u062c\u064a\u0627', close: '\u0625\u063a\u0644\u0627\u0642', open: '\u0627\u0641\u062a\u062d \u0627\u0644\u0623\u062e\u0628\u0627\u0631 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629' },
    fr: { live: 'EN DIRECT', all: 'Toutes les actualit\u00e9s \u2192', ai: 'IA', cyber: 'CYBER', tech: 'TECH', close: 'Fermer', open: 'Ouvrir l\u2019actualit\u00e9 en direct' }
  };
  function tr(k) {
    var l = (document.documentElement.getAttribute('lang') || 'en').slice(0, 2);
    return (TXT[l] || TXT.en)[k];
  }
  function decode(s) {
    var x = document.createElement('textarea');
    x.innerHTML = String(s || '');
    return x.value;
  }
  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function isOpen() { return !!drawerEl && drawerEl.classList.contains('open'); }
  function setOpen(open) {
    if (!drawerEl) return;
    drawerEl.classList.toggle('open', open);
    dimEl.classList.toggle('open', open);
    drawerEl.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (tabEl) tabEl.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var c = drawerEl.querySelector('.nd-close'); if (c) c.focus(); }
    else if (tabEl && document.activeElement && drawerEl.contains(document.activeElement)) tabEl.focus();
  }

  function fillList(list, items) {
    list.textContent = '';
    items.slice(0, 14).forEach(function (it) {
      var a = mk('a', 'nd-item');
      a.href = window.safeUrl(it.u);
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('dir', it.language === 'ar' ? 'rtl' : 'ltr');
      a.appendChild(mk('span', 'nd-title', decode(window.cleanTitle(it.tAr || it.t))));
      if (it.src) a.appendChild(mk('span', 'nd-src', decode(it.src)));
      a.addEventListener('click', function (ev) {
        if (typeof window.__openNewsCard === 'function') {
          ev.preventDefault();
          setOpen(false);
          window.__openNewsCard(it);
        }
      });
      list.appendChild(a);
    });
  }

  window.__buildRails = function () {
    var feed = window.__feed || {};
    var data = { ai: feed.ai || [], cyber: feed.cyber || [], tech: feed.tech || [] };
    if (!data.ai.length && !data.cyber.length && !data.tech.length) return;
    var wasOpen = isOpen();
    [tabEl, dimEl, drawerEl].forEach(function (e) { if (e) e.remove(); });
    var old = document.getElementById('edge-rails');
    if (old) old.remove();
    if (!data[current].length) current = data.ai.length ? 'ai' : (data.cyber.length ? 'cyber' : 'tech');

    tabEl = mk('button', 'nd-tab');
    tabEl.type = 'button';
    tabEl.id = 'nd-tab';
    tabEl.setAttribute('aria-controls', 'nd-drawer');
    tabEl.setAttribute('aria-expanded', 'false');
    tabEl.setAttribute('aria-label', tr('open'));
    tabEl.appendChild(mk('span', 'nd-dot'));
    tabEl.appendChild(mk('span', 'nd-tab-label', tr('live')));
    var alt = mk('span', 'nd-alt');
    tabEl.appendChild(alt);
    if (altTimer) { clearInterval(altTimer); altTimer = null; }
    var words = [];
    if (data.ai.length) words.push('AI');
    if (data.cyber.length) words.push('CYBER');
    if (data.tech.length) words.push('TECH');
    if (words.length < 2) {
      alt.textContent = words.join(' \u00b7 ');
    } else {
      var wi = 0;
      alt.textContent = words[0];
      altTimer = setInterval(function () {
        if (!document.body.contains(alt)) { clearInterval(altTimer); altTimer = null; return; }
        alt.classList.add('out');
        setTimeout(function () {
          wi = (wi + 1) % words.length;
          alt.textContent = words[wi];
          alt.setAttribute('data-w', words[wi]);
          alt.classList.remove('out');
        }, 380);
      }, 3200);
    }
    tabEl.addEventListener('click', function () { setOpen(!isOpen()); });

    dimEl = mk('div', 'nd-dim');
    dimEl.addEventListener('click', function () { setOpen(false); });

    drawerEl = mk('aside', 'nd-drawer');
    drawerEl.id = 'nd-drawer';
    drawerEl.setAttribute('role', 'dialog');
    drawerEl.setAttribute('aria-label', tr('live'));
    drawerEl.setAttribute('aria-hidden', 'true');
    var head = mk('div', 'nd-head');
    var ttl = mk('span', 'nd-head-title');
    ttl.appendChild(mk('span', 'nd-dot'));
    ttl.appendChild(document.createTextNode(tr('live')));
    var x = mk('button', 'nd-close', '\u2715');
    x.type = 'button';
    x.setAttribute('aria-label', tr('close'));
    x.addEventListener('click', function () { setOpen(false); });
    head.appendChild(ttl);
    head.appendChild(x);
    var tabs = mk('div', 'nd-tabs');
    var list = mk('div', 'nd-list');
    ['ai', 'cyber', 'tech'].forEach(function (k) {
      if (!data[k].length) return;
      var b = mk('button', 'nd-sector nd-' + k, tr(k));
      b.type = 'button';
      if (k === current) b.classList.add('on');
      b.addEventListener('click', function () {
        current = k;
        Array.prototype.forEach.call(tabs.children, function (c) { c.classList.toggle('on', c === b); });
        fillList(list, data[k]);
        list.scrollTop = 0;
      });
      tabs.appendChild(b);
    });
    fillList(list, data[current]);
    var foot = mk('a', 'nd-all', tr('all'));
    foot.href = 'news.html' + (current ? '?sector=' + current : '');
    tabs.addEventListener('click', function () { foot.href = 'news.html?sector=' + current; });
    drawerEl.appendChild(head);
    drawerEl.appendChild(tabs);
    drawerEl.appendChild(list);
    drawerEl.appendChild(foot);

    document.body.appendChild(tabEl);
    document.body.appendChild(dimEl);
    document.body.appendChild(drawerEl);
    if (wasOpen) setOpen(true);
  };

  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && isOpen()) setOpen(false); });
  document.addEventListener('DOMContentLoaded', function () {
    var sw = document.getElementById('lang-switcher');
    if (sw) sw.addEventListener('click', function () { setTimeout(function () { window.__buildRails(); }, 80); });
  });
})();

/* ---------------------------------------------------------------- */
/*  NEWS FLOATING CONTROL                                            */
/*  One tap opens the sector menu; tapping the control again, tapping */
/*  outside it, the close control or Escape all close it.            */
/* ---------------------------------------------------------------- */
(function () {
  var fab = document.getElementById('news-float');
  var menu = document.getElementById('news-menu');
  if (!fab || !menu) return;

  function setOpen(open) {
    menu.hidden = !open;
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  fab.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    setOpen(menu.hidden);
  });

  var closeBtn = document.getElementById('news-menu-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      setOpen(false);
      try { fab.focus(); } catch (err) {}
    });
  }

  document.addEventListener('click', function (ev) {
    if (menu.hidden) return;
    if (menu.contains(ev.target) || fab.contains(ev.target)) return;
    setOpen(false);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && !menu.hidden) setOpen(false);
  });
})();

/* =====================================================================
   Scroll progress — a thick blue bar down one edge that fills as the page
   scrolls, so the reader can see how far down they are. It sits on the
   inline-start edge: in English that is the left side, in Arabic the right,
   which keeps it clear of the assistant panel and the red news pill on the
   other side. It measures the real document height, so it reaches the end
   exactly when the page does.
   ===================================================================== */
(function () {
  function init() {
    if (document.querySelector('.scroll-progress')) return;
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    var fill = document.createElement('div');
    fill.className = 'scroll-progress-fill';
    bar.appendChild(fill);
    document.body.appendChild(bar);

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var pct = max > 1 ? (y / max) : 0;
      if (pct < 0) pct = 0;
      if (pct > 1) pct = 1;
      fill.style.height = (pct * 100).toFixed(2) + '%';
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    /* a page that grows after load (news, gallery) keeps the bar honest */
    if (window.ResizeObserver && document.body) {
      try { new ResizeObserver(update).observe(document.body); } catch (e) {}
    }
  }
  if (window.__drrWait()) document.addEventListener('DOMContentLoaded', init);
  else init();
})();
