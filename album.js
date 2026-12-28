/* Album page — one album of photos, served from media.ramyyousry.com.
   Reads the album's own name and description from site-data.js (same fields the
   gallery cards use), and the photo list from <album>/photos.json on R2.
   Nothing is invented here: same language helpers, same words, same tokens. */
(function () {
  var MEDIA = 'https://media.ramyyousry.com/gallery/';

  function lang() { return (document.documentElement.getAttribute('lang') || 'en').slice(0, 2); }
  function t3(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }
  function albTitle(a) { var l = lang(); return (l === 'ar' && a.titleAr) || (l === 'fr' && a.titleFr) || a.title || ''; }
  function albDesc(a) { var l = lang(); return (l === 'ar' && a.descAr) || (l === 'fr' && a.descFr) || a.desc || ''; }

  function param(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  var list = window.SITE_ALBUMS || [];
  var id = param('album');
  var album = null;
  for (var i = 0; i < list.length; i++) { if (String(list[i].id) === String(id)) { album = list[i]; break; } }

  var grid = document.getElementById('album-photos');
  var note = document.getElementById('album-note');
  var photos = [];
  var shown = false;

  function setTexts() {
    var h = document.getElementById('album-title');
    var d = document.getElementById('album-desc');
    if (!album) {
      if (h) h.textContent = t3('Album not found', 'الألبوم غير موجود', 'Album introuvable');
      if (d) d.textContent = t3('This album does not exist or has moved. Pick one from the gallery.',
        'الألبوم ده مش موجود أو اتنقل. اختار ألبوم من المعرض.', 'Cet album n’existe pas ou a été déplacé. Choisissez-en un dans la galerie.');
      document.title = t3('Album — Dr. Ramy Yousry', 'ألبوم — د. رامي يسري', 'Album — Dr. Ramy Yousry');
      return;
    }
    var t = albTitle(album), de = albDesc(album);
    if (h) h.textContent = t;
    if (d) { d.textContent = de; if (!de) d.style.display = 'none'; }
    document.title = (t ? t + ' — ' : '') + t3('Dr. Ramy Yousry', 'د. رامي يسري', 'Dr. Ramy Yousry');
    document.body.setAttribute('data-title-en', (album.title || '') + ' — Dr. Ramy Yousry');
    document.body.setAttribute('data-title-ar', (album.titleAr || album.title || '') + ' — د. رامي يسري');
    document.body.setAttribute('data-title-fr', (album.titleFr || album.title || '') + ' — Dr. Ramy Yousry');
  }

  function figure(p, idx) {
    var fig = document.createElement('figure');
    fig.className = 'album-photo';
    if (p.w && p.h) fig.style.aspectRatio = p.w + ' / ' + p.h;
    var img = document.createElement('img');
    img.src = MEDIA + encodeURIComponent(album.id) + '/' + encodeURIComponent(p.f);
    img.alt = (album.title || '') + ' — ' + (idx + 1);
    img.decoding = 'async';
    /* the first row is fetched at once, the rest as the visitor scrolls, so a
       long album on a slow phone does not pull every photo up front */
    img.loading = idx < 4 ? 'eager' : 'lazy';
    if (p.w) img.width = p.w;
    if (p.h) img.height = p.h;
    img.addEventListener('load', function () { fig.className = 'album-photo is-loaded'; });
    img.addEventListener('error', function () { fig.className = 'album-photo is-failed'; });
    fig.appendChild(img);
    return fig;
  }

  function render() {
    if (!grid || !album) return;
    grid.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < photos.length; i++) frag.appendChild(figure(photos[i], i));
    grid.appendChild(frag);
    shown = true;
    if (note) note.textContent = photos.length
      ? photos.length + ' ' + t3(photos.length === 1 ? 'photo' : 'photos', 'صورة', photos.length === 1 ? 'photo' : 'photos')
      : '';
  }

  /* an album whose list cannot be fetched still shows something real: its cover */
  function fallback() {
    if (!grid) return;
    if (album && album.cover) {
      var fig = document.createElement('figure');
      fig.className = 'album-photo is-loaded';
      var img = document.createElement('img');
      img.src = album.cover;
      img.alt = album.title || '';
      fig.appendChild(img);
      grid.appendChild(fig);
    }
    if (note) note.textContent = t3('The photos could not be loaded right now. Try again in a moment.',
      'الصور مش راضية تتحمل دلوقتي. جرّب تاني بعد لحظة.', 'Les photos n’ont pas pu être chargées. Réessayez dans un instant.');
  }

  function start() {
    setTexts();
    if (!album) {
      if (note) note.textContent = '';
      return;
    }
    if (!grid) return;
    if (album.public === false) {
      if (note) note.textContent = t3('This album opens by approval only. Request it from the gallery page.',
        'الألبوم ده بموافقة فقط. اطلبه من صفحة المعرض.', 'Cet album s’ouvre sur approbation. Demandez-le depuis la galerie.');
      fallback();
      return;
    }
    var url = MEDIA + encodeURIComponent(album.id) + '/photos.json';
    if (window.fetch) {
      fetch(url, { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (j) { photos = (j && j.photos) || []; render(); })
        .catch(function () { fallback(); });
    } else {
      fallback();
    }
  }

  /* the site switches language in place: repaint the words, keep the photos */
  if (window.MutationObserver) {
    new MutationObserver(function () {
      setTexts();
      if (shown) render();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
