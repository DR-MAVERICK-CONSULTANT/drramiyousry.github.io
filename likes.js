/* =====================================================================
   A like on every story (Dec 2026)

   One icon, one place, the same on every card. No account, no email, nothing
   personal: the browser keeps which stories this visitor liked in its own
   storage, and that is what makes a second click an unlike.

   One batch request per page load for every card on the page:
     GET  /api/likes?stories=url,url,...   -> {items:{url:{likes:n}}}
     POST /api/like {story_url, action}    -> {likes, liked}
   The control is drawn with every card, before any network call: a slow or
   missing route leaves it visible and usable with a zero, never absent.
   ===================================================================== */
(function () {
  'use strict';

  var STORE = 'drr_liked';
  var liked = {};
  try { liked = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { liked = {}; }

  function save() { try { localStorage.setItem(STORE, JSON.stringify(liked)); } catch (e) {} }

  function icon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.4l8.8-8.4a5.2 5.2 0 0 0 0-7.4z"/>';
    return svg;
  }

  function keyOf(card) {
    var hit = card.querySelector('.ncc-hit');
    var u = hit ? hit.getAttribute('href') : '';
    if (!u || u === '#') {
      var a = card.querySelector('a[href]');
      u = a ? a.getAttribute('href') : '';
    }
    return String(u || '');
  }

  function build(card) {
    if (card.querySelector('.ncc-like')) return null;
    var url = keyOf(card);
    if (!url) return null;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ncc-like';
    btn.setAttribute('aria-label', 'Like');
    btn.appendChild(icon());
    var n = document.createElement('span');
    n.className = 'ncc-like-n';
    n.textContent = '0';
    btn.appendChild(n);
    var foot = card.querySelector('.ncc-foot');
    if (foot) foot.insertBefore(btn, foot.querySelector('.ncc-discuss'));
    else card.appendChild(btn);
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var on = !liked[url];
      var action = on ? 'like' : 'unlike';
      fetch('/api/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story_url: url, action: action })
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          liked[url] = on; save();
          btn.classList.toggle('is-on', on);
          if (typeof d.likes === 'number') n.textContent = String(d.likes);
          else n.textContent = String(Math.max(0, Number(n.textContent) + (on ? 1 : -1)));
        })
        .catch(function () {});
    });
    return { url: url, btn: btn, n: n };
  }

  function scan() {
    var cards = document.querySelectorAll('.ncc');
    var made = [];
    Array.prototype.forEach.call(cards, function (c) {
      var r = build(c);
      if (r) made.push(r);
    });
    if (!made.length) return;
    /* the control is already on the card with a zero: the batch call only
       replaces the number when it arrives, it never decides whether the
       control exists */
    var urls = made.map(function (m) { return m.url; }).slice(0, 50);
    fetch('/api/likes?stories=' + encodeURIComponent(urls.join(',')), { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.items) return;
        made.forEach(function (m) {
          var row = d.items[m.url];
          if (!row || typeof row.likes !== 'number') return;
          m.n.textContent = String(row.likes);
          var on = !!liked[m.url];
          m.btn.classList.toggle('is-on', on);
        });
      })
      .catch(function () {});
  }

  function start() {
    var list = document.getElementById('news-list') || document.body;
    scan();
    new MutationObserver(scan).observe(list, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
