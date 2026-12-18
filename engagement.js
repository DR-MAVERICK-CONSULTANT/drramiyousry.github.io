/* =====================================================================
   What visitors actually read (Dec 2026)

   Two numbers per story: how many times it was opened, and how long it was on
   screen. Nothing about the person is kept: no cookie, no IP, no identifier of
   any kind. Each card is identified by the story's own link, which is the same
   id the featured list holds. The page counts in memory and the totals leave in
   one beacon when the page is hidden or closed.

   It attaches itself to the cards the news page renders, so it needs no change
   to the card code: the list is watched and every new card is picked up.
   ===================================================================== */
(function () {
  'use strict';

  var counts = {};
  var watched = new WeakSet();
  var ENDPOINT = '/api/engagement';

  function idOf(card) {
    var hit = card.querySelector('.ncc-hit');
    var url = hit ? hit.getAttribute('href') : '';
    if (!url || url === '#') {
      var a = card.querySelector('a[href]');
      url = a ? a.getAttribute('href') : '';
    }
    return String(url || '');
  }

  function bump(id, field, by) {
    if (!id) return;
    var row = counts[id] || (counts[id] = { opens: 0, dwell_ms: 0 });
    row[field] += by;
  }

  function flush() {
    var ids = Object.keys(counts);
    if (!ids.length) return;
    var payload = JSON.stringify({
      v: 1,
      items: ids.map(function (id) {
        return { id: id, opens: counts[id].opens, dwell_ms: Math.round(counts[id].dwell_ms) };
      })
    });
    counts = {};
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([payload], { type: 'application/json' }))) return;
    } catch (e) {}
    try {
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true
      });
    } catch (e) {}
  }

  function watch(card) {
    if (!card || watched.has(card)) return;
    watched.add(card);
    var id = idOf(card);
    if (!id) return;

    var opened = function () { bump(id, 'opens', 1); };
    var hit = card.querySelector('.ncc-hit');
    var discuss = card.querySelector('.ncc-discuss');
    if (hit) hit.addEventListener('click', opened);
    if (discuss) discuss.addEventListener('click', opened);

    if (!('IntersectionObserver' in window)) return;
    var since = 0;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && document.visibilityState === 'visible') {
          since = Date.now();
        } else if (since) {
          bump(id, 'dwell_ms', Date.now() - since);
          since = 0;
        }
      });
    }, { threshold: 0.5 }).observe(card);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' && since) {
        bump(id, 'dwell_ms', Date.now() - since);
        since = 0;
      }
    });
  }

  function scan() {
    var list = document.getElementById('news-list');
    if (!list) return;
    Array.prototype.forEach.call(list.querySelectorAll('.ncc'), watch);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      var list = document.getElementById('news-list');
      if (!list) return;
      scan();
      new MutationObserver(scan).observe(list, { childList: true, subtree: true });
    });
  } else {
    var list = document.getElementById('news-list');
    if (list) {
      scan();
      new MutationObserver(scan).observe(list, { childList: true, subtree: true });
    }
  }
})();
