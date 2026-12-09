/* About card reel: three title clips take turns, one visible at a time.
   Each plays its full 10 s, the hidden two are paused, and nothing runs
   while the card is off screen or when the visitor asks for less motion. */
(function () {
  var card = document.getElementById('about-card');
  if (!card) return;
  var vids = [].slice.call(card.querySelectorAll('.about-video'));
  if (!vids.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = 0, timer = null;

  function show(n, play) {
    vids.forEach(function (v, k) {
      v.classList.toggle('is-on', k === n);
      if (k !== n) { try { v.pause(); } catch (e) {} }
    });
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
