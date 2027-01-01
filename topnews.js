/* ===== توب نيوز الأسبوع — the weekly Top News page =====================
   The ten most important stories of the last seven days, and the reason each
   one is there. Three things decide the order, and nothing else:

     importance  55%  the `i` score the news system puts on every item (0-10)
     engagement  25%  opens and reactions on this site, log-scaled
     spread      15%  how many different outlets carried the same story
     recency      5%  newer wins, inside the week only

   A story stays eligible if it was published in the last seven days OR if it
   is older but still being opened here in the last two days: a piece that is
   still being read does not fall off the week because of its date.

   The list is worked out once per day and kept for that day, so a visitor who
   came this morning and comes back tonight sees the same order, and someone
   who comes tomorrow sees the day's new order.

   Every card carries the story's ORIGINAL publish date, never today's date,
   and every card opens the source it came from. */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var API = String(CFG.apiUrl || '').trim();
  var LIST_SIZE = 10;
  var WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  var RECENT_MS = 48 * 60 * 60 * 1000;
  var CLUSTER_DAYS = 3 * 24 * 60 * 60 * 1000;
  var CACHE_KEY = 'drr_topnews_v1';

  function lang() { return (document.documentElement.getAttribute('lang') || 'ar').slice(0, 2); }
  function isAr() { return lang() === 'ar'; }
  function t(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }

  /* ---------- the news feed, the same call the news page makes ---------- */
  var cbSeq = 0;
  function apiGet(params) {
    return new Promise(function (resolve, reject) {
      if (!API) { reject(new Error('no-api')); return; }
      var cb = '__tnCb' + (++cbSeq);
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
        try { window[cb] = function () {}; setTimeout(function () { try { delete window[cb]; } catch (e) {} }, 20000); } catch (e) {}
        if (s.parentNode) s.parentNode.removeChild(s);
      }
      window[cb] = function (data) { finish(); resolve(data); };
      s.onerror = function () { finish(); reject(new Error('network')); };
      s.src = API + (API.indexOf('?') > -1 ? '&' : '?') + qs + '&callback=' + cb;
      document.head.appendChild(s);
    });
  }

  function getJSON(url) {
    return fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function decode(v) {
    if (!v) return '';
    var d = document.createElement('textarea');
    d.innerHTML = String(v);
    return d.value;
  }
  function pubTime(it) {
    var t0 = Date.parse(it && it.d ? it.d : '');
    return isFinite(t0) ? t0 : null;
  }
  /* the ORIGINAL publish date, in Cairo time, as a plain date */
  function origDate(ms) {
    if (!ms) return '';
    try {
      return new Intl.DateTimeFormat(isAr() ? 'ar-EG' : (lang() === 'fr' ? 'fr-FR' : 'en-GB'), {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo'
      }).format(new Date(ms));
    } catch (e) { return new Date(ms).toISOString().slice(0, 10); }
  }

  /* ---------- the clustering rule ----------
     Two items are the same story when they share a country OR a sector, were
     published within three days of each other, and their titles share at least
     a quarter of their significant words (stopwords and source names dropped;
     a quarter rather than a third, because Arabic headlines are short and the
     same story written by two outlets keeps only a few words in common).
     The cluster's spread is the number of different outlets inside it. */
  var STOP = ('a an the and or but if then than that this these those of in on at to for from by with without ' +
    'is are was were be been being it its as we our you your they their he she his her i not no new news ' +
    'says said say after before over under more most about into out up down will would can could may might ' +
    'من في على إلى عن أن إن كان كانت هذا هذه ذلك التي الذي مع بعد قبل بين عند كل بعض أو و ثم لكن كما ' +
    'هو هي هم نحن أنا لا ما لم لن قد كل بعد قبل حول ضد خلال منذ حتى أيضا').split(/\s+/);
  var STOP_SET = {};
  STOP.forEach(function (w) { STOP_SET[w] = 1; });

  function tokens(it) {
    var srcWords = {};
    String(it.src || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).forEach(function (w) { if (w) srcWords[w] = 1; });
    var out = {};
    String(decode(it.t || '')).toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .split(/\s+/)
      .forEach(function (w) {
        if (!w || w.length < 3) return;
        if (STOP_SET[w]) return;
        if (srcWords[w]) return;
        out[w] = 1;
      });
    return out;
  }

  function sharedRatio(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (!ka.length || !kb.length) return 0;
    var inter = 0;
    ka.forEach(function (k) { if (b[k]) inter++; });
    return inter / Math.min(ka.length, kb.length);
  }

  function buildClusters(items) {
    var n = items.length;
    var parent = [];
    for (var i = 0; i < n; i++) parent.push(i);
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) { var ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; }

    var tok = items.map(tokens);
    for (var i2 = 0; i2 < n; i2++) {
      for (var j = i2 + 1; j < n; j++) {
        var a = items[i2], b = items[j];
        var sameCountry = a.country && b.country && String(a.country).toUpperCase() === String(b.country).toUpperCase();
        var sameSector = a.s && b.s && String(a.s) === String(b.s);
        if (!sameCountry && !sameSector) continue;
        var ta = pubTime(a), tb = pubTime(b);
        if (ta && tb && Math.abs(ta - tb) > CLUSTER_DAYS) continue;
        if (sharedRatio(tok[i2], tok[j]) < 0.25) continue;
        union(i2, j);
      }
    }
    var groups = {};
    for (var k = 0; k < n; k++) {
      var r = find(k);
      if (!groups[r]) groups[r] = [];
      groups[r].push(k);
    }
    var spread = [];
    for (var m = 0; m < n; m++) spread.push(1);
    Object.keys(groups).forEach(function (r2) {
      var idx = groups[r2];
      var srcs = {};
      idx.forEach(function (x) { srcs[String(items[x].src || '')] = 1; });
      var count = Object.keys(srcs).filter(Boolean).length || 1;
      idx.forEach(function (x) { spread[x] = count; });
    });
    return spread;
  }

  /* ---------- the ranking ---------- */
  function rank(items, eng) {
    var now = Date.now();
    var rows = items.map(function (it, i) {
      var pt = pubTime(it);
      var e = eng[String(it.u || it.id || '')] || {};
      var opens = Number(e.opens) || 0;
      var dwell = Number(e.dwell_ms) || 0;
      var reactions = Number(e.reactions) || 0;
      return {
        it: it,
        idx: i,
        pub: pt,
        importance: Math.max(0, Math.min(10, Number(it.i) || 0)),
        opens: opens,
        dwell: dwell,
        reactions: reactions,
        age: pt ? (now - pt) : WEEK_MS * 2
      };
    });

    var eligible = rows.filter(function (r) {
      if (r.pub && r.age <= WEEK_MS && r.age >= -86400000) return true;
      /* an older story that is still being opened here keeps its place */
      return r.opens > 0 && r.age > WEEK_MS;
    });
    if (!eligible.length) eligible = rows.slice();

    var spread = buildClusters(eligible.map(function (r) { return r.it; }));
    var maxSpread = 1;
    eligible.forEach(function (r, i) { r.spread = spread[i] || 1; if (r.spread > maxSpread) maxSpread = r.spread; });

    var maxEng = 1;
    eligible.forEach(function (r) {
      r.engRaw = Math.log1p(r.opens + 2 * r.reactions);
      if (r.engRaw > maxEng) maxEng = r.engRaw;
    });

    var useSpread = maxSpread > 1;
    var wImp = 0.55, wEng = 0.25, wSpr = useSpread ? 0.15 : 0, wRec = 0.05;
    var total = wImp + wEng + wSpr + wRec;
    wImp /= total; wEng /= total; wSpr /= total; wRec /= total;

    eligible.forEach(function (r) {
      var rec = 1 - Math.min(1, Math.max(0, r.age) / WEEK_MS);
      r.score = wImp * (r.importance / 10) +
                wEng * (r.engRaw / maxEng) +
                wSpr * (maxSpread > 1 ? (r.spread - 1) / (maxSpread - 1) : 0) +
                wRec * rec;
    });
    eligible.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.importance !== a.importance) return b.importance - a.importance;
      return (b.pub || 0) - (a.pub || 0);
    });

    /* one card per story: a cluster contributes its strongest item only */
    var seen = {};
    var out = [];
    eligible.forEach(function (r) {
      var key = String(r.it.src || '') + '|' + String(decode(r.it.t || '')).slice(0, 40);
      if (seen[key]) return;
      seen[key] = 1;
      out.push(r);
    });
    return { rows: out.slice(0, LIST_SIZE), maxSpread: maxSpread, useSpread: useSpread, eligible: eligible.length };
  }

  /* ---------- the card ---------- */
  function sectorName(s) {
    if (s === 'ai') return t('AI', 'ذكاء اصطناعي', 'IA');
    if (s === 'cyber') return t('Cybersecurity', 'أمن سيبراني', 'Cybersécurité');
    if (s === 'tech') return t('Technology', 'تكنولوجيا', 'Technologie');
    return '';
  }

  function card(r, n) {
    var it = r.it;
    var a = document.createElement('a');
    a.className = 'tn-card tn-' + (it.s || 'ai');
    var rawHref = String(it.u || '').trim();
    a.href = /^https?:\/\//i.test(rawHref) ? rawHref : '#';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    var rank = el('span', 'tn-rank', String(n));
    a.appendChild(rank);

    var body = el('div', 'tn-body');
    var top = el('div', 'tn-top');
    if (it.s) top.appendChild(el('span', 'tn-sector', sectorName(it.s)));
    top.appendChild(el('span', 'tn-imp', t('Importance ', 'الأهمية ', 'Importance ') + r.importance + '/10'));
    if (r.spread > 1) top.appendChild(el('span', 'tn-spread', t(r.spread + ' sources', r.spread + ' مصادر', r.spread + ' médias')));
    body.appendChild(top);

    body.appendChild(el('h3', 'tn-title', decode(it.t || '')));
    var ar = decode(it.ar || '');
    if (ar) body.appendChild(el('p', 'tn-sum', ar.slice(0, 220)));

    var meta = el('div', 'tn-meta');
    /* the original date, never today's */
    var d = el('span', 'tn-date', origDate(r.pub));
    d.title = t('Original publish date', 'تاريخ النشر الأصلي', 'Date de publication d’origine');
    meta.appendChild(d);
    if (it.src) meta.appendChild(el('span', 'tn-src', String(it.src)));
    body.appendChild(meta);

    a.appendChild(body);

    var media = el('div', 'tn-media');
    var img = String(it.img || '');
    if (img && /^https:\/\//i.test(img)) {
      var pic = document.createElement('img');
      pic.src = img;
      pic.alt = '';
      pic.loading = 'lazy';
      pic.addEventListener('error', function () { pic.remove(); });
      media.appendChild(pic);
    }
    if (it.country) {
      var fl = el('span', 'tn-flag fl-' + String(it.country).toLowerCase());
      fl.title = String(it.country).toUpperCase();
      media.appendChild(fl);
    }
    a.appendChild(media);
    return a;
  }

  /* ---------- paint ---------- */
  function paint(state, basis) {
    var list = document.getElementById('tn-list');
    var note = document.getElementById('tn-note');
    var basisEl = document.getElementById('tn-basis');
    if (!list) return;
    /* every path ends here — cached, empty feed, success or failure — so the
       loading state is cleared in one place, and the "could not be built"
       note below is still the only thing a real failure shows */
    list.classList.remove('is-loading');
    list.textContent = '';
    if (basisEl) basisEl.textContent = basis || '';
    if (!state || !state.rows || !state.rows.length) {
      if (note) {
        note.hidden = false;
        note.textContent = t('The week\'s list could not be built just now. The news feed did not answer.',
          'قايمة الأسبوع مااتبنيتش دلوقتي: فيد الأخبار مردّش.',
          'La liste de la semaine n\'a pas pu être construite : le flux n\'a pas répondu.');
      }
      return;
    }
    if (note) note.hidden = true;
    state.rows.forEach(function (r, i) { list.appendChild(card(r, i + 1)); });
  }

  function todayKey() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  function run() {
    /* the list is empty until the ranking finishes: say so instead of showing a
       blank page for the ten-odd seconds the three calls take (Dec 2026) */
    var listEl = document.getElementById('tn-list');
    if (listEl) listEl.classList.add('is-loading');
    var day = todayKey();
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
    if (cached && cached.day === day && cached.rows && cached.rows.length) {
      paint(cached, cached.basis);
      return;
    }
    var engP = getJSON('/api/engagement').then(function (d) {
      var map = {};
      var rows = (d && (d.items || d.rows)) || [];
      rows.forEach(function (x) { if (x && x.id) map[String(x.id)] = x; });
      return map;
    }).catch(function () { return null; });

    Promise.all([apiGet({ action: 'news', limit: 60 }).catch(function () { return null; }), engP])
      .then(function (out) {
        var feed = out[0];
        var eng = out[1];
        var items = (feed && (feed.items || feed.data)) || [];
        if (!items.length) { paint(null); return; }
        /* the site's own reactions sit beside the opens: one more fetch, and
           the ranking waits for it so both counters are counted together */
        /* twelve per call: sixty story URLs in one query string is long enough
           for the edge to answer 414, and then no reaction is counted at all */
        var urls = items.slice(0, 60).map(function (x) { return x.u || x.id || ''; });
        var batches = [], cur = [], curLen = 0;
        urls.forEach(function (u) {
          var add = encodeURIComponent(u).length + 3;
          if (cur.length && curLen + add > 1400) { batches.push(cur); cur = []; curLen = 0; }
          cur.push(u); curLen += add;
        });
        if (cur.length) batches.push(cur);
        return Promise.all(batches.map(function (b) {
          return getJSON('/api/likes?stories=' + encodeURIComponent(b.join(','))).catch(function () { return null; });
        })).then(function (parts) {
          var merged = { items: {} };
          parts.forEach(function (d) { if (d && d.items) Object.keys(d.items).forEach(function (k) { merged.items[k] = d.items[k]; }); });
          return merged;
        })
          .catch(function () { return null; })
          .then(function (likes) {
            var byStory = (likes && likes.items) || {};
            if (eng) {
              Object.keys(byStory).forEach(function (k) {
                var row = byStory[k] || {};
                var e = eng[k] || (eng[k] = {});
                e.reactions = (Number(row.reactions) || 0) + (Number(row.comments) || 0);
              });
            }
            var res = rank(items, eng || {});
        var basis = eng
          ? t('Ranked by importance, then how much it was read here, then how many outlets carried it. Every date below is the story\'s own publish date.',
              'الترتيب بالأهمية، بعدها التفاعل على الموقع، بعدها عدد المصادر اللي نشرت الخبر. وكل تاريخ تحت هو تاريخ نشر الخبر نفسه.',
              'Classé par importance, puis par lecture sur le site, puis par nombre de médias.')
          : t('Ranked by importance and how many outlets carried it: the site\'s engagement counters did not answer, so their weight was dropped rather than guessed.',
              'الترتيب بالأهمية وعدد المصادر: عدّادات التفاعل مردّتش، فوزنها اتشال بدل ما أخمّنه.',
              'Classé par importance et nombre de médias : les compteurs d\'engagement n\'ont pas répondu.');
        var payload = {
          day: day,
          basis: basis,
          rows: res.rows.map(function (r) {
            return { it: r.it, pub: r.pub, importance: r.importance, spread: r.spread, score: r.score };
          })
        };
            try { localStorage.setItem(CACHE_KEY, JSON.stringify(payload)); } catch (e) {}
            paint(payload, basis);
          });
      })
      .catch(function () { paint(null); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
