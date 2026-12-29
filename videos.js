/* PulseCompass — the reels section. Same cards as the photo gallery, vertical format.
   Data first: every reel lives on R2 under video/. Nothing here loads until a card is opened. */
(function () {
  var BASE = 'https://media.ramyyousry.com/video/';
  var VIDEOS = [];

  function el(t, c, h) { var n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; }

  function build(root) {
    var grid = el('div', 'pc-videos-grid');
    VIDEOS.forEach(function (v, i) {
      var a = el('button', 'pc-video-card');
      a.setAttribute('data-kind', v.kind);
      a.type = 'button';
      a.setAttribute('aria-label', v.en);
      a.innerHTML =
        '<img src="' + BASE + 'posters/' + v.id + '.jpg" alt="' + v.en + '" loading="lazy" decoding="async"/>' +
        '<span class="pc-video-dur">' + v.dur + '</span>' +
        '<span class="pc-video-play" aria-hidden="true"></span>' +
        '<span class="pc-video-meta"><span class="pc-video-tag">' + v.tag + '</span>' +
        '<span class="pc-video-title pc-v-ar">' + v.ar + '</span>' +
        '<span class="pc-video-title pc-v-en">' + v.en + '</span></span>';
      a.addEventListener('click', function () { open(i); });
      grid.appendChild(a);
    });
    root.appendChild(grid);
  }

  var box = null;
  function open(i) {
    var v = VIDEOS[i];
    if (!box) {
      box = el('div', 'pc-video-lb');
      box.innerHTML = '<div class="pc-video-lb-inner"><button class="pc-video-close" type="button" aria-label="Close">×</button><video controls playsinline preload="none"></video></div>';
      box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('pc-video-close')) close(); });
      document.body.appendChild(box);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    var vid = box.querySelector('video');
    vid.src = BASE + v.id + '.mp4';
    vid.poster = BASE + 'posters/' + v.id + '.jpg';
    box.classList.add('is-open');
    document.body.classList.add('pc-video-lock');
    vid.play().catch(function () {});
  }
  function close() {
    if (!box) return;
    var vid = box.querySelector('video');
    vid.pause(); vid.removeAttribute('src'); vid.load();
    box.classList.remove('is-open');
    document.body.classList.remove('pc-video-lock');
  }

  function start() {
    var root = document.querySelector('[data-pc-videos]');
    if (!VIDEOS.length) return;                     /* nothing listed: draw nothing */
    if (root && !root.dataset.built) { root.dataset.built = '1'; build(root); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
