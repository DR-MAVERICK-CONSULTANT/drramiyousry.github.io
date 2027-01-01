/* =====================================================================
   Three reactions on every story card (Dec 2026)

   Happy, sad and heart, in the card foot beside «ناقش», so a visitor can
   react without opening the story. One reaction per browser: picking a
   second one replaces the first, picking the same one again takes it back.

   One batch request per page load for every card on the page:
     GET  /api/likes?stories=url,url,...  -> {items:{url:{counts:{heart,sad,happy}, mine}}}
                                             (an older reply of {likes:n} still paints)
     POST /api/like {story_url, action:'like'|'unlike', type:'heart'|'sad'|'happy'}
                                          -> {ok, mine, counts:{heart,sad,happy}, likes}
   The row is drawn with every card before any network call: a slow or
   missing route leaves it visible and usable, never absent. A count of
   zero stays out of the way; it appears the moment there is one.
   ===================================================================== */
(function () {
  'use strict';

  var STORE = 'drr_rx';           /* url -> 'happy' | 'sad' | 'heart' */
  var OLD = 'drr_liked';          /* the single heart, before the types */
  var TYPES = ['happy', 'sad', 'heart'];

  var LABEL = {
    happy: { en: 'Happy', ar: 'مبسوط', fr: 'Content' },
    sad: { en: 'Sad', ar: 'زعلان', fr: 'Triste' },
    heart: { en: 'Like', ar: 'إعجاب', fr: "J'aime" }
  };

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(o) { var l = lang(); return l === 'ar' ? o.ar : (l === 'fr' ? o.fr : o.en); }

  var mine = {};
  try {
    var raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (raw && typeof raw === 'object') {
      mine = raw;
    } else {
      var old = JSON.parse(localStorage.getItem(OLD) || '{}') || {};
      Object.keys(old).forEach(function (u) { if (old[u]) mine[u] = 'heart'; });
    }
  } catch (e) { mine = {}; }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(mine)); } catch (e) {} }

  var PATHS = {
    /* a face, the way the rest of the site draws its icons: one stroke, no fill */
    happy: '<circle cx="12" cy="12" r="9"/><path d="M8.6 10.2h.01M15.4 10.2h.01"/><path d="M7.8 14.2a4.6 4.6 0 0 0 8.4 0"/>',
    sad: '<circle cx="12" cy="12" r="9"/><path d="M8.6 10.2h.01M15.4 10.2h.01"/><path d="M7.8 15.6a4.6 4.6 0 0 1 8.4 0"/>',
    heart: '<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.4l8.8-8.4a5.2 5.2 0 0 0 0-7.4z"/>'
  };

  function icon(type) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = PATHS[type] || PATHS.heart;
    return svg;
  }

  /* The news page's card and the room page's card are the same card in two
     coats: `.ncc` with `.ncc-hit` / `.ncc-foot`, and `.cm-item` with a title
     link and a `.cm-item-foot`. The row is built here for both, from this one
     component, so the room never gets a copy that drifts (his note, Dec 2026). */
  function keyOf(card) {
    var hit = card.querySelector('.ncc-hit') || card.querySelector('.cm-item-title[href]');
    var u = hit ? hit.getAttribute('href') : '';
    if (!u || u === '#') {
      var a = card.querySelector('a[href]');
      u = a ? a.getAttribute('href') : '';
    }
    return String(u || '');
  }

  function paint(parts, url) {
    var on = mine[url] || null;
    TYPES.forEach(function (type) {
      var p = parts[type];
      if (!p) return;
      var hit = on === type;
      p.btn.classList.toggle('is-on', hit);
      p.btn.setAttribute('aria-pressed', hit ? 'true' : 'false');
      p.btn.setAttribute('aria-label', t(LABEL[type]));
      /* Only write a number that changed. Writing the same text again still
         replaces the node, and the page watches the list for new nodes: the
         write woke the scan, the scan asked the API again, and the answer
         painted the same number once more — a request loop that never settled
         (Dec 2026). */
      var shown = String(p.count);
      if (p.n.textContent !== shown) p.n.textContent = shown;
      /* a zero is not news: the number shows once there is one, or when it
         is this browser's own choice */
      p.n.classList.toggle('is-zero', !(p.count > 0 || hit));
    });
  }

  /* a short line on the card itself, gone after a few seconds: never a success
     state, never a silent no-op */
  function csrfTok() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (m && m[1]) return decodeURIComponent(m[1]);
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta && meta.content) return meta.content;
    } catch (e) {}
    return '';
  }

  function noteOnCard(url, text) {
    var card = null;
    try {
      var esc = (window.CSS && CSS.escape) ? CSS.escape(url) : String(url).replace(/["\\]/g, '\\$&');
      card = document.querySelector('[data-story="' + esc + '"]') || document.querySelector('[data-url="' + esc + '"]');
    } catch (e) { card = null; }
    if (!card) card = document.querySelector('.ncc, .cm-item');
    if (!card) return;
    var n = card.querySelector('.ncc-note');
    if (!n) { n = document.createElement('span'); n.className = 'ncc-note'; card.appendChild(n); }
    n.textContent = text;
    n.hidden = false;
    clearTimeout(n.__t);
    n.__t = setTimeout(function () { n.hidden = true; }, 6000);
  }

  function react(url, type, parts) {
    var was = mine[url] || null;
    var next = (was === type) ? null : type;
    /* the choice is painted first, the way the site answers every click:
       the control never waits for the network to look right */
    if (was && parts[was]) parts[was].count = Math.max(0, parts[was].count - 1);
    if (next && parts[next]) parts[next].count = parts[next].count + 1;
    if (next) mine[url] = next; else delete mine[url];
    save();
    paint(parts, url);

    fetch('/api/like', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrfTok() },
      body: JSON.stringify({ story_url: url, action: next ? 'like' : 'unlike', type: type })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        return { ok: r.ok, status: r.status, d: d || {} };
      });
    })
      .then(function (res) {
        var d = res.d;
        if (!res.ok || d.ok === false) {
          /* a refused reaction is not a reaction: put the control back the way
             it was and say why (rate limit, Dec 2026) */
          if (next && parts[next]) parts[next].count = Math.max(0, parts[next].count - 1);
          if (was && parts[was]) parts[was].count = parts[was].count + 1;
          if (was) mine[url] = was; else delete mine[url];
          save();
          paint(parts, url);
          var code = String(d.error || '');
          if (res.status === 429 || code === 'rate_limited') {
            noteOnCard(url, t({ en: 'Too many reactions from this device. Try again in a little while.',
                                ar: 'تفاعلات كتير من نفس الجهاز، جرّب بعد شوية.',
                                fr: 'Trop de réactions depuis cet appareil. Réessayez dans un moment.' }));
          }
          return;
        }
        applyCounts(parts, d);
        if (typeof d.mine === 'string' && TYPES.indexOf(d.mine) >= 0) mine[url] = d.mine;
        else if (d.mine === null) delete mine[url];
        save();
        paint(parts, url);
      })
      .catch(function () {});
  }

  function applyCounts(parts, row) {
    if (row && row.counts && typeof row.counts === 'object') {
      TYPES.forEach(function (type) {
        if (typeof row.counts[type] === 'number') parts[type].count = Math.max(0, row.counts[type]);
      });
    } else if (row && typeof row.likes === 'number') {
      /* before the types land, the old count still means the heart */
      parts.heart.count = Math.max(0, row.likes);
    }
  }

  function build(card) {
    if (card.querySelector('.ncc-rx')) return null;
    var url = keyOf(card);
    if (!url) return null;
    var row = document.createElement('span');
    row.className = 'ncc-rx';
    var parts = {};
    TYPES.forEach(function (type) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ncc-rx-b';
      b.setAttribute('data-type', type);
      b.setAttribute('aria-label', t(LABEL[type]));
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(icon(type));
      var n = document.createElement('span');
      n.className = 'ncc-rx-n is-zero';
      n.textContent = '0';
      b.appendChild(n);
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        react(url, type, parts);
      });
      row.appendChild(b);
      parts[type] = { btn: b, n: n, count: 0 };
    });
    var foot = card.querySelector('.ncc-foot') || card.querySelector('.cm-item-foot');
    if (foot && card.classList.contains('cm-item')) {
      /* the room card: the discuss button keeps its place and the row sits at
         the end of the same line */
      foot.appendChild(row);
    } else if (foot) {
      /* the three sit beside «ناقش», and the two of them travel together: on
         a narrow card the pair moves to its own line, never the button alone */
      var dis = foot.querySelector('.ncc-discuss');
      var pair = document.createElement('span');
      pair.className = 'ncc-rx-wrap';
      pair.appendChild(row);
      if (dis) pair.appendChild(dis);
      foot.appendChild(pair);
      /* the comment count is part of the compact card from the first paint:
         the batch call replaces the 0 with the real number, it never decides
         whether the control exists. A card whose count is zero shows zero and
         still opens the discussion (Dec 2026) */
      if (card.classList.contains('ncc')) paintComments(card, 0, url);
    } else {
      card.appendChild(row);
    }
    paint(parts, url);
    return { url: url, parts: parts };
  }

  /* ---------- how many people have spoken on this story ----------
     The count comes from the same batch call (`items[url].comments`), is drawn
     only when it arrives, and a zero is never shown: a card with nothing said
     about it stays clean. The count is a link into that story's discussion,
     which is where he went looking for it and could not find it (Dec 2026). */
  var COMMENT_ICON = '<path d="M20.6 11.6a8.2 8.2 0 0 1-8.2 8.2H8.4L4 23v-4.7a8.2 8.2 0 1 1 16.6-6.7z"/>';

  function commentWord(n) {
    var l = lang();
    if (l === 'ar') {
      if (n === 1) return 'تعليق واحد';
      if (n === 2) return 'تعليقين';
      if (n <= 10) return n + ' تعليقات';
      return n + ' تعليق';
    }
    if (l === 'fr') return n === 1 ? '1 commentaire' : n + ' commentaires';
    return n === 1 ? '1 comment' : n + ' comments';
  }

  function titleOf(card) {
    /* the headline first: a selector list answers with the first match in
       document order, and on the compact card that is the card-wide link,
       which has no text — the discussion was opened with an empty title */
    var t = card.querySelector('.ncc-title, .cm-item-title, .nc-title, .nc-head-title');
    if (!t) t = card.querySelector('a[href]');
    /* a headline the two-line fit shortened keeps its whole text on data-full:
       the discussion opens with the real title, not with the cut one */
    var full = t && t.getAttribute && t.getAttribute('data-full');
    return String(full || (t && t.textContent) || '').trim();
  }

  /* the noun without the number, for the compact card where the count and the
     word are drawn separately and the word drops off a phone */
  function commentLabel(n) {
    var l = lang();
    if (l === 'ar') { if (n === 1) return 'تعليق'; if (n === 2) return 'تعليقين'; return 'تعليقات'; }
    if (l === 'fr') return n === 1 ? 'commentaire' : 'commentaires';
    return n === 1 ? 'comment' : 'comments';
  }

  /* what the card is already showing, so the discussion it opens can print the
     same card. This link used to carry the title and the address only, and the
     discussion page builds its card from what the link carries: it opened on a
     bare headline, with no card and therefore no three reactions on it
     (Dec 2026). Everything here is read off the card that is on screen. */
  function storyBits(card) {
    var out = { img: '', sum: '', sec: '', cc: '' };
    /* the shield in the corner is an image inside the same thumb: the story's
       own picture is the one that is not it */
    var pic = card.querySelector('.ncc-thumb img:not(.ncc-logo)') ||
              card.querySelector('.nc-media img:not(.nc-shield)') ||
              card.querySelector('.nc-media-img:not(.nc-shield)');
    if (pic) {
      var src = String(pic.getAttribute('src') || '').trim();
      if (src && src.charAt(0) !== '#' && !/^data:/i.test(src)) out.img = src;
    }
    var sum = card.querySelector('.ncc-sum') || card.querySelector('.nc-sum');
    if (sum) out.sum = String(sum.textContent || '').trim().slice(0, 400);
    var sec = String(card.getAttribute('data-sector') || '').toLowerCase();
    if (sec !== 'ai' && sec !== 'cyber' && sec !== 'tech') sec = '';
    if (!sec) {
      var pill = card.querySelector('.ncc-pill, .nc-pill');
      var m2 = pill ? String(pill.className).match(/\b(ai|cyber|tech)\b/) : null;
      if (m2) sec = m2[1];
    }
    out.sec = sec;
    var fl = card.querySelector('.ncc-flagimg, .nc-flagimg, [class*="fl-"]');
    var m3 = fl ? String(fl.className).match(/\bfl-([a-z]{2})\b/) : null;
    if (m3) out.cc = m3[1].toUpperCase();
    return out;
  }

  /* the discussion's address for one card, the same fields the card's own
     «ناقش» passes: title, address, summary, picture, sector, country */
  function discussHref(card, url) {
    var bits = storyBits(card);
    var q = 'discuss.html?t=' + encodeURIComponent(titleOf(card)) + '&u=' + encodeURIComponent(url);
    if (bits.sum) q += '&s=' + encodeURIComponent(bits.sum);
    if (bits.img) q += '&i=' + encodeURIComponent(bits.img);
    if (bits.sec) q += '&k=' + encodeURIComponent(bits.sec);
    if (bits.cc) q += '&c=' + encodeURIComponent(bits.cc);
    return q;
  }

  function paintComments(card, count, url) {
    var compact = card.classList.contains('ncc');
    var host = card.querySelector('.ncc-rx-wrap') || card.querySelector('.cm-item-foot') ||
               card.querySelector('.nc-head') || card.querySelector('.ncc-foot');
    if (!host) return;
    var total = Math.max(0, Number(count) || 0);
    var a = host.querySelector('.ncc-cm');
    /* the compact card keeps its count even at zero — the control is part of
       the card; every other card stays clean until something is said */
    if (!(total > 0) && !compact) { if (a) a.remove(); return; }
    if (!a) {
      a = document.createElement('a');
      a.className = 'ncc-cm';
      a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" '
        + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + COMMENT_ICON + '</svg>'
        + '<span class="ncc-cm-n"></span><span class="ncc-cm-w"></span>';
      /* it sits before «ناقش» in the same group, so the two controls that lead
         into the discussion stay together */
      var dis = host.querySelector('.ncc-discuss');
      if (dis && dis.parentNode === host) host.insertBefore(a, dis); else host.appendChild(a);
    }
    a.href = discussHref(card, url);
    a.setAttribute('aria-label', commentWord(total));
    a.title = commentWord(total);
    var n = a.querySelector('.ncc-cm-n');
    if (n && n.textContent !== String(total)) n.textContent = String(total);
    var w = a.querySelector('.ncc-cm-w');
    if (w && w.textContent !== commentLabel(total)) w.textContent = commentLabel(total);
    a.classList.toggle('is-zero', total === 0);
  }

  function scan() {
    /* three shapes carry a story on this site: the news page's `.ncc`, the
       room/community `.cm-item`, and the weekly-top `.nc`. The reactions are
       built on the first two; the comment count is read for all three, because
       the count belongs beside «ناقش» wherever «ناقش» is. A thread card
       (href="#thread=…") is not a story and is left alone. */
    var cards = document.querySelectorAll('.ncc, .cm-item, .nc');
    var made = [], extra = [];
    Array.prototype.forEach.call(cards, function (c) {
      var url = keyOf(c);
      if (!url || url.charAt(0) === '#') return;
      var r = (c.classList.contains('ncc') || c.classList.contains('cm-item')) ? build(c) : null;
      if (r) { r.card = c; made.push(r); }
      else extra.push({ card: c, url: url });
    });
    if (!made.length && !extra.length) return;
    /* the row is already on the card with its numbers: the batch call only
       replaces them when it arrives, it never decides whether the row exists */
    var urls = made.map(function (m) { return m.url; })
      .concat(extra.map(function (e) { return e.url; })).slice(0, 50);
    /* The URL travels in the query string, and a page with many stories made it
       long enough for the edge to answer 414 URI Too Long — every count then
       silently stayed at its painted default. Twelve stories per call keeps the
       request short and covers a whole list in two or three round trips. */
    /* a story key is a real address, not a paragraph: anything past 400
       characters is a malformed key (a discuss link whose title got encoded
       again on every paint) and asking the API about it only produces a 414 */
    urls = urls.filter(function (u) { return u && u.length <= 400; });
    var MAXQ = 1400;                 /* characters of encoded query per call */
    var batches = [], cur = [], curLen = 0;
    urls.forEach(function (u) {
      var add = encodeURIComponent(u).length + 3;
      if (cur.length && curLen + add > MAXQ) { batches.push(cur); cur = []; curLen = 0; }
      cur.push(u); curLen += add;
    });
    if (cur.length) batches.push(cur);
    function ask(batch) {
      return fetch('/api/likes?stories=' + encodeURIComponent(batch.join(',')), { credentials: 'include' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    Promise.all(batches.map(ask)).then(function (parts) {
      var merged = { items: {} };
      parts.forEach(function (d) {
        if (!d || !d.items) return;
        Object.keys(d.items).forEach(function (k) { merged.items[k] = d.items[k]; });
      });
      return merged;
    })
      .then(function (d) {
        if (!d || !d.items) return;
        made.forEach(function (m) {
          var row = d.items[m.url];
          if (!row) return;
          applyCounts(m.parts, row);
          if (typeof row.mine === 'string' && TYPES.indexOf(row.mine) >= 0) mine[m.url] = row.mine;
          else if (row.mine === null) delete mine[m.url];
          paint(m.parts, m.url);
          if (typeof row.comments === 'number') paintComments(m.card, row.comments, m.url);
        });
        extra.forEach(function (e) {
          var row = d.items[e.url];
          if (row && typeof row.comments === 'number') paintComments(e.card, row.comments, e.url);
        });
        save();
      })
      .catch(function () {});
  }

  function retranslate() {
    Array.prototype.forEach.call(document.querySelectorAll('.ncc-rx-b'), function (b) {
      var type = b.getAttribute('data-type');
      if (LABEL[type]) b.setAttribute('aria-label', t(LABEL[type]));
    });
  }
  new MutationObserver(retranslate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  function start() {
    var list = document.getElementById('news-list') || document.getElementById('cm-news') || document.body;
    scan();
    new MutationObserver(scan).observe(list, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
