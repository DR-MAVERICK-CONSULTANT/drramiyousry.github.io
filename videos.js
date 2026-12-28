/* PulseCompass — the reels section. Same cards as the photo gallery, vertical format.
   Data first: every reel lives on R2 under video/. Nothing here loads until a card is opened. */
(function () {
  var BASE = 'https://media.ramyyousry.com/video/';
  var VIDEOS = [
    { id:'lecture-0033-cybersecurity', kind:'cyber',        tag:'Cyber',   dur:'0:23', ar:'محاضرة ٠٠٣٣ — الأمن السيبراني',        en:'Lecture 0033 — Cybersecurity' },
    { id:'lecture-0022-digital-transformation', kind:'dt', tag:'DT',    dur:'1:29', ar:'محاضرة ٠٠٢٢ — التحول الرقمي',           en:'Lecture 0022 — Digital Transformation' },
    { id:'lecture-0011-cybersecurity', kind:'cyber',        tag:'Cyber',   dur:'1:41', ar:'محاضرة ٠٠١١ — الأمن السيبراني',        en:'Lecture 0011 — Cybersecurity' },
    { id:'lecture-1010-digital-transformation', kind:'dt', tag:'DT',    dur:'1:47', ar:'محاضرة ١٠١٠ — التحول الرقمي',          en:'Lecture 1010 — Digital Transformation' },
    { id:'themes-ai', kind:'ai',                         tag:'AI',      dur:'1:02', ar:'الذكاء الاصطناعي — موضوعات',           en:'AI — Themes' },
    { id:'themes-digital-transformation', kind:'dt',     tag:'DT',      dur:'1:02', ar:'التحول الرقمي — موضوعات',              en:'Digital Transformation — Themes' },
    { id:'unodc-ceremony-montage', kind:'event',            tag:'Event',   dur:'0:36', ar:'حفل مكتب الأمم المتحدة — مونتاج',      en:'UNODC Ceremony — Montage' },
    { id:'unodc-event-montage', kind:'event',               tag:'Event',   dur:'0:36', ar:'فعالية مكتب الأمم المتحدة — مونتاج',   en:'UNODC Event — Montage' },
    { id:'unodc-event-montage-room-sound', kind:'event',    tag:'Event',   dur:'0:36', ar:'فعالية مكتب الأمم المتحدة — بصوت القاعة', en:'UNODC Event — Montage (room sound)' }
  ];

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
    if (root && !root.dataset.built) { root.dataset.built = '1'; build(root); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
