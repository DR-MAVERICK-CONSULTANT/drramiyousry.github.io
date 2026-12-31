/* ================================================================
   سرّي للغاية — the visitor's side of the sealed section
   gallery.html and community.html both carry this file.

   Nothing here is security. It asks the worker what this visitor is
   allowed to see and draws the answer; the worker checks the grant
   again on every list and every file, so a visitor who edits this
   file, the markup, or the network calls still gets a 403.

   Dec 2026 — the section opens like the site's other albums: one
   large cover, and the rest of the album only after a tap. Nothing
   but the cover is fetched before that, and the tiles below it come
   in lazily, each one behind its own placeholder, so a tile is never
   seen half-drawn or broken. Videos are recognised by their mime as
   well as their kind, so the twelve reels read as video with a play
   mark whether the row says "video" or still says "document".
   ================================================================ */
(function () {
  'use strict';

  /* ---------------- the album's own styles ----------------
     The section's sheet (topsecret.css) is already on the page; this
     block adds only what the cover, the placeholders and the play
     mark need, so the patch stays one file he uploads on its own. */
  var ALBUM_CSS = [
    '.ts-album{display:block}',
    '.ts-cover{position:relative;display:block;width:100%;margin:0;padding:0;border:1px solid var(--ts-red-line);border-radius:14px;overflow:hidden;background:#0a0f18;color:#fff;font-family:var(--font-main);text-align:start;cursor:pointer;transition:var(--transition)}',
    '.ts-cover:hover{border-color:var(--ts-red)}',
    '.ts-cover:focus-visible{outline:2px solid var(--ts-red);outline-offset:3px}',
    '.ts-cover[hidden],.ts-album-bar[hidden],.ts-items[hidden]{display:none!important}',
    '.ts-cover-media{position:relative;display:block;width:100%;height:232px;overflow:hidden;background:#0a0f18}',
    '.ts-cover-media img{width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .4s ease}',
    '.ts-cover.is-ready .ts-cover-media img{opacity:1}',
    '.ts-cover-media::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,rgba(255,255,255,.03) 20%,rgba(255,255,255,.09) 40%,rgba(255,255,255,.03) 60%);background-size:200% 100%;animation:tsShimmer 1.4s linear infinite}',
    '.ts-cover.is-ready .ts-cover-media::before,.ts-cover.is-failed .ts-cover-media::before{display:none}',
    '.ts-cover.is-failed .ts-cover-media{background:repeating-linear-gradient(45deg,rgba(229,52,43,.16) 0 14px,rgba(10,15,24,.96) 14px 28px)}',
    '.ts-cover-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,8,14,0) 26%,rgba(4,8,14,.42) 52%,rgba(4,8,14,.82) 76%,rgba(4,8,14,.97) 100%);pointer-events:none}',
    '.ts-cover-foot{position:absolute;inset:auto 0 0;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:14px 16px}',
    '.ts-cover-text{display:grid;gap:3px;min-width:0}',
    '.ts-cover-title{font-size:clamp(17px,4.4vw,24px);font-weight:800;line-height:1.2;text-shadow:0 2px 10px rgba(0,0,0,.55)}',
    '.ts-cover-meta{font-size:11.5px;font-family:var(--font-tech);letter-spacing:.05em;color:rgba(255,255,255,.9);text-shadow:0 1px 6px rgba(0,0,0,.7)}',
    '.ts-cover-cta{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.32);background:rgba(229,52,43,.94);color:#fff;font-size:12.5px;font-weight:800;white-space:nowrap;box-shadow:0 8px 22px rgba(0,0,0,.35)}',
    '.ts-album-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}',
    '.ts-album-name{font-size:14px;font-weight:800}',
    '.ts-album-count{font-size:11.5px;color:var(--text-muted);font-family:var(--font-tech);letter-spacing:.04em}',
    '.ts-album-close{margin-inline-start:auto}',
    '.ts-album .ts-item-thumb{position:relative}',
    '.ts-album .ts-item-thumb img{opacity:0;transition:opacity .3s ease}',
    '.ts-album .ts-item-thumb.is-loaded img{opacity:1}',
    '.ts-album .ts-item-thumb.is-failed img{display:none}',
    '.ts-album .ts-item-thumb.is-waiting::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,rgba(255,255,255,.03) 20%,rgba(255,255,255,.09) 40%,rgba(255,255,255,.03) 60%);background-size:200% 100%;animation:tsShimmer 1.4s linear infinite}',
    'body.light-mode .ts-album .ts-item-thumb.is-waiting::before{background:linear-gradient(100deg,#e8edf4 20%,#f6f9fc 40%,#e8edf4 60%);background-size:200% 100%}',
    '.ts-album .ts-item-thumb.is-failed{background:repeating-linear-gradient(45deg,rgba(229,52,43,.10) 0 9px,transparent 9px 18px)}',
    '.ts-album .ts-item-thumb.is-failed::after{content:"\\26A0";font-size:20px;color:var(--ts-red-text)}',
    '.ts-album .ts-item-thumb.is-video{background:radial-gradient(circle at 50% 46%,rgba(229,52,43,.22),transparent 62%),#0a0f18}',
    'body.light-mode .ts-album .ts-item-thumb.is-video{background:radial-gradient(circle at 50% 46%,rgba(229,52,43,.14),transparent 62%),#eef2f7}',
    '.ts-play{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;padding-inline-start:3px;background:rgba(229,52,43,.94);color:#fff;font-size:15px;line-height:1;box-shadow:0 6px 18px rgba(229,52,43,.45)}',
    '.ts-viewer-body video{max-width:100%;max-height:100%;display:block;background:#000;border-radius:8px}',
    '@keyframes tsShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}',
    '@media (min-width:721px){.ts-cover-media{height:340px}}',
    /* the phone: the cover is sized off the screen so its button always ends
       above the dock, and the words sit in one row beside the button */
    '@media (max-width:520px){.ts-cover-media{height:clamp(130px,20vh,232px)}'
      + '.ts-cover-foot{display:grid;grid-template-columns:1fr auto;grid-template-areas:"title cta" "meta meta";'
      + 'align-items:end;gap:5px 10px;padding:9px 12px}'
      + '.ts-cover-text{display:contents}'
      + '.ts-cover-title{grid-area:title;font-size:15.5px;line-height:1.15}'
      + '.ts-cover-meta{grid-area:meta;font-size:10.5px}'
      + '.ts-cover-cta{grid-area:cta;min-height:34px;padding:6px 12px;font-size:11.5px}}',
    '@media (prefers-reduced-motion:reduce){.ts-cover-media::before,.ts-album .ts-item-thumb.is-waiting::before{animation:none}}',
    /* the album runs to the foot of the page: on a phone the fixed dock must
       never sit on its last row */
    '@media (max-width:768px){.ts-album{padding-bottom:calc(var(--dock-h, 111px) + 10px + env(safe-area-inset-bottom, 0px))}.ts-album #ts-items{padding-bottom:24px}.ts-album-name{font-size:13px}.ts-album-close{min-height:34px;padding:5px 11px;font-size:11.5px}}'
  ].join('\n');

  function ensureCss() {
    if (document.getElementById('ts-album-css')) return;
    var el = document.createElement('style');
    el.id = 'ts-album-css';
    el.appendChild(document.createTextNode(ALBUM_CSS));
    (document.head || document.documentElement).appendChild(el);
  }

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t3(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }
  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function api(path, opts) {
    var init = opts || {};
    init.credentials = 'same-origin';
    init.cache = 'no-store';
    init.headers = Object.assign({ accept: 'application/json' }, init.headers || {});
    return fetch(path, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { status: res.status, body: body || {} };
      });
    });
  }
  function post(path, body) {
    return api(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf': cookie('drr_csrf') },
      body: JSON.stringify(body || {})
    });
  }
  function when(ms) {
    if (!ms) return '';
    try {
      var d = new Date(Number(ms));
      return d.toLocaleDateString(lang() === 'ar' ? 'ar-EG' : (lang() === 'fr' ? 'fr-FR' : 'en-GB'), { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) { return ''; }
  }
  function size(bytes) {
    var n = Number(bytes || 0);
    if (!n) return '';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return Math.round(n / 1024) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fileUrl(id) {
    return '/api/secret/file?id=' + encodeURIComponent(id);
  }

  /* ---- what an item is: the mime decides first, the kind second, so the
     twelve reels read as video before and after their rows are switched ---- */
  function mimeOf(it) { return String((it && it.mime) || '').toLowerCase(); }
  function kindOf(it) { return String((it && it.kind) || '').toLowerCase(); }
  function isVideo(it) {
    var m = mimeOf(it);
    return kindOf(it) === 'video' || m.indexOf('video/') === 0 ||
      /\.(mp4|m4v|webm|mov|ogv|ogg)(\?|#|$)/.test(m);
  }
  function isDoc(it) {
    if (isVideo(it)) return false;
    return kindOf(it) === 'document' || mimeOf(it).indexOf('pdf') >= 0;
  }
  function isPhoto(it) { return !isVideo(it) && !isDoc(it); }
  function kindLabel(it) {
    if (isVideo(it)) return t3('Video', 'فيديو', 'Vidéo');
    if (isDoc(it)) return t3('Document', 'مستند', 'Document');
    return t3('Photo', 'صورة', 'Photo');
  }
  function itemTitle(it) {
    var t = it && it.title;
    if (!t) return '';
    if (typeof t === 'string') return t;
    var l = lang();
    return t[l] || t.en || t.ar || t.fr || '';
  }

  var STATE_LABEL = {
    signed_out: function () { return t3('Not signed in', 'غير مسجَّل الدخول', 'Non connecté'); },
    none: function () { return t3('Closed', 'مغلق', 'Fermé'); },
    requested: function () { return t3('Under review', 'الطلب قيد المراجعة', 'Demande en cours d’examen'); },
    approved: function () { return t3('Access granted', 'الوصول ممنوح', 'Accès accordé'); },
    refused: function () { return t3('Request refused', 'الطلب مرفوض', 'Demande refusée'); },
    revoked: function () { return t3('Access withdrawn', 'الوصول مسحوب', 'Accès retiré'); },
    owner: function () { return t3('Owner', 'المالك', 'Propriétaire'); }
  };

  function lockedGrid() {
    var cells = '';
    for (var i = 0; i < 3; i++) cells += '<span class="ts-locked-tile" aria-hidden="true">🔒</span>';
    return '<div class="ts-locked-strip" aria-hidden="true">' + cells + '</div>';
  }

  /* ---------------- one album, held on the section itself ----------------
     {items, opened, drawn, coverId, io} — kept on the host element so a
     language switch repaints the words and never re-downloads the bytes. */
  function albumState(host) {
    if (!host.__ts) host.__ts = { items: null, opened: false, drawn: false, coverId: '', io: null };
    return host.__ts;
  }

  function recordLine() {
    return t3('Every opening is recorded: who, when, which file.',
      'يُسجَّل كل فتح: الجهة، والتاريخ، والملف.',
      'Chaque fichier ouvert ici est enregistré : qui, quand, lequel.');
  }

  function counts(host) {
    var st = albumState(host), c = { photo: 0, video: 0, doc: 0, total: 0 };
    (st.items || []).forEach(function (it) {
      c.total++;
      if (isVideo(it)) c.video++;
      else if (isDoc(it)) c.doc++;
      else c.photo++;
    });
    return c;
  }
  function countLine(host) {
    var c = counts(host), bits = [];
    if (c.photo) bits.push(c.photo + ' ' + t3('photos', 'صورة', 'photos'));
    if (c.video) bits.push(c.video + ' ' + t3('videos', 'فيديو', 'vidéos'));
    if (c.doc) bits.push(c.doc + ' ' + t3('documents', 'مستند', 'documents'));
    return c.total + ' ' + t3('items', 'عنصرًا', 'éléments') + (bits.length ? ' · ' + bits.join(' · ') : '');
  }
  function totalLine(host) {
    var c = counts(host);
    return c.total + ' ' + t3('items', 'عنصرًا', 'éléments');
  }

  function setText(root, sel, value) {
    var el = root.querySelector(sel);
    if (el) el.textContent = value;
  }

  function renderSeal(host, data) {
    var stateEl = host.querySelector('#ts-seal-state');
    var bodyEl = host.querySelector('#ts-seal-body');
    if (!stateEl || !bodyEl) return;
    var st = albumState(host);
    var state = data.state || 'none';
    var open = state === 'approved' || state === 'owner';

    stateEl.innerHTML = '<span class="ts-state' + (open ? ' is-open' : '') + '">' +
      '<span class="ts-dot" aria-hidden="true"></span><span>' +
      esc((STATE_LABEL[state] || STATE_LABEL.none)()) + '</span></span>';

    var html = '';
    if (open) {
      ensureCss();
      /* already built: repaint the words only, keep the pictures */
      if (bodyEl.querySelector('#ts-album') && st.items && st.items.length) {
        paintAlbum(host);
        return;
      }
      html += '<p class="ts-msg" id="ts-seal-msg">' + esc(recordLine()) + '</p>';
      html += '<div class="ts-album" id="ts-album"><p class="ts-empty">' +
        esc(t3('Loading the album…', 'جارٍ تحميل الألبوم…', 'Chargement de l’album…')) + '</p></div>';
      bodyEl.innerHTML = html;
      loadAlbum(host);
      return;
    }
    if (state === 'signed_out') {
      html += '<div class="ts-row"><a class="ts-btn" href="login.html?next=gallery.html%23ts-seal">' +
        esc(t3('Sign in to submit a request', 'تسجيل الدخول لتقديم طلب', 'Connectez-vous pour présenter une demande')) + '</a></div>';
    } else if (state === 'requested') {
      html += '<p class="ts-msg">' + esc(t3(
        'Your request has been sent to Dr. Ramy Yousry. The section appears here once it is approved.',
        'أُرسل الطلب إلى الدكتور رامي يسري، ويُعرض القسم فور الموافقة عليه.',
        'Votre demande est chez le Dr Yousry. La section s’ouvrira ici dès son accord.')) +
        (data.requested_at ? ' <span class="ts-pill">' + esc(when(data.requested_at)) + '</span>' : '') + '</p>';
    } else if (state === 'refused') {
      html += '<p class="ts-msg">' + esc(t3(
        'The request was not approved. A new request may be submitted.',
        'لم تتم الموافقة على الطلب. يمكن تقديم طلب جديد.',
        'Cette demande n’a pas été approuvée. Vous pouvez redemander.')) + '</p>';
      html += requestButton();
    } else if (state === 'revoked') {
      html += '<p class="ts-msg">' + esc(t3(
        'Access has been withdrawn. A new request may be submitted.',
        'سُحب الوصول إلى القسم. يمكن تقديم طلب جديد.',
        'L’accès a été retiré. Vous pouvez le redemander.')) + '</p>';
      html += requestButton();
    } else {
      html += '<p class="ts-msg">' + esc(t3(
        'Access is limited to individuals approved by Dr. Ramy Yousry. A request may be submitted for review.',
        'الوصول إلى هذا القسم مقصور على من يوافق عليهم الدكتور رامي يسري. يمكن تقديم طلب، ويُبت فيه.',
        'Seules les personnes approuvées par le Dr Yousry peuvent ouvrir cette section.')) + '</p>';
      html += requestButton();
    }
    html += lockedGrid();
    bodyEl.innerHTML = html;
    var btn = bodyEl.querySelector('#ts-request');
    if (btn) btn.addEventListener('click', function () { ask(host, btn); });
  }

  function requestButton() {
    return '<div class="ts-row"><button class="ts-btn" type="button" id="ts-request">' +
      esc(t3('Submit access request', 'تقديم طلب وصول', 'Présenter une demande d’accès')) + '</button>' +
      '<span class="ts-msg" id="ts-request-msg"></span></div>';
  }

  function ask(host, btn) {
    btn.disabled = true;
    post('/api/secret/request', {}).then(function (r) {
      if (r.status === 401) {
        location.href = 'login.html?next=gallery.html%23ts-seal';
        return;
      }
      if (!r.body.ok) {
        var m = host.querySelector('#ts-request-msg');
        if (m) { m.className = 'ts-msg is-error'; m.textContent = t3('The request could not be sent. Please try again.', 'تعذّر إرسال الطلب. يُرجى إعادة المحاولة.', 'La demande n’a pas pu être envoyée. Veuillez réessayer.'); }
        btn.disabled = false;
        return;
      }
      load(host);
    }).catch(function () {
      btn.disabled = false;
    });
  }

  /* ---------------- the album ---------------- */

  function loadAlbum(host) {
    var st = albumState(host);
    var box = host.querySelector('#ts-album');
    if (!box) return;
    if (st.items && st.items.length) { buildAlbum(host); return; }
    api('/api/secret/items').then(function (r) {
      if (r.status === 403) { st.items = null; load(host); return; }
      var items = (r.body && r.body.items) || [];
      st.items = items;
      var box2 = host.querySelector('#ts-album');
      if (!box2) return;
      if (!items.length) {
        box2.innerHTML = '<p class="ts-empty">' + esc(t3(
          'The section is open. No files have been filed yet.',
          'القسم مفتوح، ولا توجد ملفات محفوظة فيه بعد.',
          'La section est ouverte et vide : aucun fichier déposé.')) + '</p>';
        return;
      }
      buildAlbum(host);
    }).catch(function () {
      var box2 = host.querySelector('#ts-album');
      if (!box2) return;
      box2.innerHTML = '<p class="ts-empty">' + esc(t3(
        'The album could not be loaded right now.',
        'الألبوم مش راضي يتحمل دلوقتي.',
        'L’album n’a pas pu être chargé.')) + '</p>' +
        '<div class="ts-row"><button class="ts-btn ts-btn-ghost" type="button" id="ts-album-retry">' +
        esc(t3('Try again', 'جرّب تاني', 'Réessayer')) + '</button></div>';
      var again = box2.querySelector('#ts-album-retry');
      if (again) again.addEventListener('click', function () { st.items = null; load(host); });
    });
  }

  function buildAlbum(host) {
    var st = albumState(host);
    var box = host.querySelector('#ts-album');
    if (!box || !st.items || !st.items.length) return;

    var cover = null;
    for (var i = 0; i < st.items.length; i++) {
      if (isPhoto(st.items[i])) { cover = st.items[i]; break; }
    }
    if (!cover) cover = st.items[0];
    st.coverId = cover.id;
    st.drawn = false;

    box.innerHTML =
      '<button class="ts-cover" id="ts-cover" type="button" aria-expanded="false">' +
        '<span class="ts-cover-media">' +
          '<img id="ts-cover-img" alt="" decoding="async"/>' +
          '<span class="ts-cover-shade" aria-hidden="true"></span>' +
        '</span>' +
        '<span class="ts-cover-foot">' +
          '<span class="ts-cover-text">' +
            '<span class="ts-cover-title" id="ts-cover-title"></span>' +
            '<span class="ts-cover-meta" id="ts-cover-meta"></span>' +
          '</span>' +
          '<span class="ts-cover-cta" id="ts-cover-cta"></span>' +
        '</span>' +
      '</button>' +
      '<div class="ts-album-bar" id="ts-album-bar" hidden>' +
        '<span class="ts-album-name" id="ts-album-name"></span>' +
        '<span class="ts-album-count" id="ts-album-count"></span>' +
        '<button class="ts-btn ts-btn-ghost ts-album-close" id="ts-album-close" type="button"></button>' +
      '</div>' +
      '<div class="ts-items" id="ts-items" hidden></div>';

    wireAlbum(host, box);
    paintAlbum(host);

    var btn = box.querySelector('#ts-cover');
    var img = box.querySelector('#ts-cover-img');
    if (img && btn) {
      img.addEventListener('load', function () { btn.classList.add('is-ready'); });
      img.addEventListener('error', function () { btn.classList.add('is-failed'); });
      img.src = fileUrl(cover.id);
    }
    if (st.opened) openAlbum(host);
  }

  function paintAlbum(host) {
    var st = albumState(host);
    if (!st.items || !st.items.length) return;
    var box = host.querySelector('#ts-album');
    if (!box) return;
    var msg = host.querySelector('#ts-seal-msg');
    if (msg) msg.textContent = recordLine();
    setText(box, '#ts-cover-title', t3('Top Secret album', 'ألبوم سرّي للغاية', 'Album Très Secret'));
    setText(box, '#ts-cover-meta', countLine(host));
    setText(box, '#ts-cover-cta', t3('Open the album →', 'افتح الألبوم ←', 'Ouvrir l’album →'));
    setText(box, '#ts-album-name', t3('Top Secret album', 'ألبوم سرّي للغاية', 'Album Très Secret'));
    setText(box, '#ts-album-count', totalLine(host));
    setText(box, '#ts-album-close', t3('Close the album', 'إغلاق الألبوم', 'Fermer l’album'));
    paintTiles(host);
  }

  function wireAlbum(host, box) {
    box.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('#ts-cover')) { openAlbum(host); return; }
      if (t.closest('#ts-album-close')) { closeAlbum(host); return; }
      var tile = t.closest('.ts-item');
      if (!tile) return;
      var it = albumState(host).items[Number(tile.getAttribute('data-i'))];
      if (it) openViewer(it, itemTitle(it));
    });
  }

  function openAlbum(host) {
    var st = albumState(host);
    var box = host.querySelector('#ts-album');
    if (!box) return;
    var cover = box.querySelector('#ts-cover');
    var bar = box.querySelector('#ts-album-bar');
    var grid = box.querySelector('#ts-items');
    if (!grid) return;
    st.opened = true;
    if (!st.drawn) { drawTiles(host, grid); st.drawn = true; }
    if (cover) { cover.hidden = true; cover.setAttribute('aria-expanded', 'true'); }
    if (bar) bar.hidden = false;
    grid.hidden = false;
    lazilyLoad(host, grid);
  }

  function closeAlbum(host) {
    var st = albumState(host);
    var box = host.querySelector('#ts-album');
    if (!box) return;
    st.opened = false;
    var cover = box.querySelector('#ts-cover');
    var bar = box.querySelector('#ts-album-bar');
    var grid = box.querySelector('#ts-items');
    if (grid) grid.hidden = true;
    if (bar) bar.hidden = true;
    if (cover) {
      cover.hidden = false;
      cover.setAttribute('aria-expanded', 'false');
      if (cover.scrollIntoView) {
        try { cover.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        catch (e) { cover.scrollIntoView(); }
      }
    }
  }

  /* every tile is drawn at once and empty; a picture is asked for only when
     its tile comes near the screen, and it stays invisible until it is whole */
  function drawTiles(host, grid) {
    var st = albumState(host);
    grid.innerHTML = st.items.map(function (it, i) {
      var thumb;
      if (isVideo(it)) {
        thumb = '<span class="ts-item-thumb is-video"><span class="ts-play" aria-hidden="true">▶</span></span>';
      } else if (isDoc(it)) {
        thumb = '<span class="ts-item-thumb is-doc"><span aria-hidden="true">📄</span></span>';
      } else {
        thumb = '<span class="ts-item-thumb is-waiting" data-src="' + esc(fileUrl(it.id)) + '"></span>';
      }
      return '<button class="ts-item' + (isVideo(it) ? ' is-video' : '') + '" type="button" data-i="' + i + '">' +
        thumb +
        '<span class="ts-item-body"><span class="ts-item-title"></span>' +
        '<span class="ts-item-meta"></span></span></button>';
    }).join('');
    paintTiles(host);
  }

  function paintTiles(host) {
    var grid = host.querySelector('#ts-items');
    if (!grid) return;
    var items = albumState(host).items || [];
    Array.prototype.forEach.call(grid.querySelectorAll('.ts-item'), function (tile) {
      var it = items[Number(tile.getAttribute('data-i'))];
      if (!it) return;
      setText(tile, '.ts-item-title', itemTitle(it));
      /* the size keeps its own direction inside an Arabic line, so "1.8 MB"
         never prints as "MB 1.8" */
      setText(tile, '.ts-item-meta', kindLabel(it) + (it.size ? ' · \u2066' + size(it.size) + '\u2069' : ''));
    });
  }

  function lazilyLoad(host, grid) {
    var st = albumState(host);
    var thumbs = grid.querySelectorAll('.ts-item-thumb[data-src]');
    if (!thumbs.length) return;
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(thumbs, paintThumb);
      return;
    }
    if (!st.io) {
      st.io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          st.io.unobserve(en.target);
          paintThumb(en.target);
        });
      }, { rootMargin: '600px 0px', threshold: 0.01 });
    }
    Array.prototype.forEach.call(thumbs, function (th) {
      if (th.getAttribute('data-done')) return;
      st.io.observe(th);
    });
  }

  function paintThumb(th) {
    var src = th.getAttribute('data-src');
    if (!src || th.getAttribute('data-done')) return;
    th.setAttribute('data-done', '1');
    var img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.addEventListener('load', function () {
      th.classList.remove('is-waiting');
      th.classList.add('is-loaded');
    });
    img.addEventListener('error', function () {
      th.classList.remove('is-waiting');
      th.classList.add('is-failed');
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    th.appendChild(img);
    img.src = src;
  }

  function openViewer(it, title) {
    var viewer = document.getElementById('ts-viewer');
    if (!viewer) {
      viewer = document.createElement('div');
      viewer.className = 'ts-viewer';
      viewer.id = 'ts-viewer';
      viewer.innerHTML = '<div class="ts-viewer-head"><b id="ts-viewer-title"></b>' +
        '<button class="ts-viewer-close" type="button" id="ts-viewer-close">' + esc(t3('Close', 'إغلاق', 'Fermer')) + '</button></div>' +
        '<div class="ts-viewer-body" id="ts-viewer-body"></div>';
      document.body.appendChild(viewer);
      viewer.querySelector('#ts-viewer-close').addEventListener('click', function () {
        viewer.classList.remove('open');
        viewer.querySelector('#ts-viewer-body').innerHTML = '';
      });
    }
    viewer.querySelector('#ts-viewer-title').textContent = title || '';
    var body = viewer.querySelector('#ts-viewer-body');
    var url = fileUrl(it.id);
    if (isVideo(it)) {
      body.innerHTML = '<video controls playsinline preload="metadata" src="' + esc(url) + '"></video>';
    } else if (isDoc(it)) {
      body.innerHTML = '<iframe title="" src="' + esc(url) + '"></iframe>';
    } else {
      body.innerHTML = '<img alt="" src="' + esc(url) + '">';
    }
    viewer.classList.add('open');
  }

  function renderCard(card, data) {
    var line = card.querySelector('#ts-card-line');
    var go = card.querySelector('#ts-card-go');
    if (!line) return;
    var state = data.state || 'none';
    if (state === 'approved' || state === 'owner') {
      line.textContent = t3('Open — access granted', 'مفتوح — لديك صلاحية الوصول', 'Ouvert — accès accordé');
      if (go) go.textContent = t3('Enter the section →', 'الدخول إلى القسم ←', 'Accéder à la section →');
    } else if (state === 'requested') {
      line.textContent = t3('Request under review', 'الطلب قيد المراجعة', 'Demande en cours d’examen');
    } else if (state === 'signed_out') {
      line.textContent = t3('Sign in, then submit a request', 'سجّل الدخول ثم قدّم طلبًا', 'Connectez-vous, puis présentez une demande');
    } else {
      line.textContent = t3('Closed — access by request', 'مغلق — تقديم طلب وصول', 'Fermé — accès sur demande');
    }
  }

  var hosts = [];
  function load(host) {
    if (!host) return;
    api('/api/secret/status').then(function (r) {
      var data = (r.body && r.body.ok !== false) ? r.body : { state: 'none' };
      if (host.classList.contains('ts-seal')) renderSeal(host, data);
      else renderCard(host, data);
    }).catch(function () {
      if (host.classList.contains('ts-seal')) renderSeal(host, { state: 'none' });
    });
  }

  function boot() {
    var seal = document.getElementById('ts-seal');
    if (seal) hosts.push(seal);
    var card = document.getElementById('ts-card');
    if (card) hosts.push(card);
    hosts.forEach(load);
    /* the site's own language switch rewrites data-en/ar/fr; this re-asks in
       the new language too, so the section's own lines follow it */
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.lang-btn') : null;
      if (!b) return;
      setTimeout(function () { hosts.forEach(load); }, 60);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
