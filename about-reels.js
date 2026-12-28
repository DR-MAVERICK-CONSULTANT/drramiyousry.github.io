/* About card reel: three title clips take turns, one visible at a time.
   Each plays its full 10 s, the hidden two are paused, and nothing runs
   while the card is off screen or when the visitor asks for less motion. */
(function () {
  var card = document.getElementById('about-card');
  if (!card) return;
  var vids = [].slice.call(card.querySelectorAll('.about-video'));
  if (!vids.length) return;

  var reduce = false; /* the reels always rotate: no motion gate */
  var i = 0, timer = null;

  /* the caption under the clip names whatever is on screen: it is painted from
     the clip's own data-cap-* attributes, so the label always matches the frame
     and follows the visitor's language like the rest of the page */
  function paintCap(v) {
    var cap = document.getElementById('about-cap');
    if (!cap || !v) return;
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    if (l !== 'ar' && l !== 'fr') l = 'en';
    cap.setAttribute('data-en', v.getAttribute('data-cap-en') || '');
    cap.setAttribute('data-ar', v.getAttribute('data-cap-ar') || '');
    cap.setAttribute('data-fr', v.getAttribute('data-cap-fr') || '');
    cap.textContent = v.getAttribute('data-cap-' + l) || v.getAttribute('data-cap-en') || '';
  }

  function show(n, play) {
    vids.forEach(function (v, k) {
      v.classList.toggle('is-on', k === n);
      if (k !== n) { try { v.pause(); } catch (e) {} }
    });
    paintCap(vids[n]);
    if (play) {
      var v = vids[n];
      if (v.preload === 'none') v.preload = 'auto';
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
  }
  function step() { i = (i + 1) % vids.length; show(i, true); }
  function start() {
    if (reduce || timer) return;
    show(i, true);
    timer = setInterval(step, 7580);
    // warm the two waiting clips so their first frame is decoded before their turn,
    // otherwise the panel shows the browser's empty-media placeholder for a moment
    setTimeout(function () {
      vids.forEach(function (v, k) { if (k !== i && v.preload === 'none') v.preload = 'auto'; });
    }, 1200);
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    vids.forEach(function (v) { try { v.pause(); } catch (e) {} });
  }

  paintCap(vids[i]);   /* the first frame is named before the reel starts */
  if (reduce) { show(0, false); return; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { start(); } else { stop(); } });
    }, { threshold: 0.25 }).observe(card);
  } else {
    start();
  }
  card.addEventListener('click', function (e) {
    if (e.target.closest('.floating-tag')) return;
    step();
  });
})();

/* Posters of the four clips load only when the card is about to come into view,
   so they do not compete with the first paint. */
(function () {
  var card = document.getElementById('about-card');
  if (!card) return;
  var vids = [].slice.call(card.querySelectorAll('video[data-poster]'));
  if (!vids.length) return;
  function load() {
    vids.forEach(function (v) {
      var p = v.getAttribute('data-poster');
      if (p) { v.setAttribute('poster', p); v.removeAttribute('data-poster'); }
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) {
      if (e.some(function (x) { return x.isIntersecting; })) { load(); io.disconnect(); }
    }, { rootMargin: '900px 0px' });
    io.observe(card);
  } else { load(); }
})();
