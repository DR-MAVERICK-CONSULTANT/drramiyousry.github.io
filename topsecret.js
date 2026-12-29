/* ================================================================
   سرّي للغاية — the visitor's side of the sealed section
   gallery.html and community.html both carry this file.

   Nothing here is security. It asks the worker what this visitor is
   allowed to see and draws the answer; the worker checks the grant
   again on every list and every file, so a visitor who edits this
   file, the markup, or the network calls still gets a 403.
   ================================================================ */
(function () {
  'use strict';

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

  function renderSeal(host, data) {
    var stateEl = host.querySelector('#ts-seal-state');
    var bodyEl = host.querySelector('#ts-seal-body');
    if (!stateEl || !bodyEl) return;
    var state = data.state || 'none';
    var open = state === 'approved' || state === 'owner';

    stateEl.innerHTML = '<span class="ts-state' + (open ? ' is-open' : '') + '">' +
      '<span class="ts-dot" aria-hidden="true"></span><span>' +
      esc((STATE_LABEL[state] || STATE_LABEL.none)()) + '</span></span>';

    var html = '';
    if (open) {
      html += '<p class="ts-msg" id="ts-seal-msg">' + esc(t3(
        'Every opening is recorded: who, when, which file.',
        'يُسجَّل كل فتح: الجهة، والتاريخ، والملف.',
        'Chaque fichier ouvert ici est enregistré : qui, quand, lequel.')) + '</p>';
      html += '<div class="ts-items" id="ts-items"></div>';
      bodyEl.innerHTML = html;
      loadItems(host);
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

  function loadItems(host) {
    var box = host.querySelector('#ts-items');
    if (!box) return;
    api('/api/secret/items').then(function (r) {
      if (r.status === 403) { load(host); return; }
      var items = (r.body && r.body.items) || [];
      if (!items.length) {
        box.innerHTML = '<p class="ts-empty">' + esc(t3(
          'The section is open. No files have been filed yet.',
          'القسم مفتوح، ولا توجد ملفات محفوظة فيه بعد.',
          'La section est ouverte et vide : aucun fichier déposé.')) + '</p>';
        return;
      }
      box.innerHTML = items.map(function (it) {
        var title = (it.title && (it.title[lang()] || it.title.en || it.title.ar)) || '';
        var thumb = it.kind === 'photo'
          ? '<img loading="lazy" decoding="async" alt="" src="/api/secret/file?id=' + encodeURIComponent(it.id) + '">'
          : '<span aria-hidden="true">📄</span>';
        return '<button class="ts-item" type="button" data-id="' + esc(it.id) + '" data-mime="' + esc(it.mime) + '" data-kind="' + esc(it.kind) + '" data-title="' + esc(title) + '">' +
          '<span class="ts-item-thumb">' + thumb + '</span>' +
          '<span class="ts-item-body"><span class="ts-item-title">' + esc(title) + '</span>' +
          '<span class="ts-item-meta">' + esc(it.kind === 'document' ? t3('Document', 'مستند', 'Document') : t3('Photo', 'صورة', 'Photo')) +
          (it.size ? ' · ' + esc(size(it.size)) : '') + '</span></span></button>';
      }).join('');
      box.addEventListener('click', function (ev) {
        var tile = ev.target.closest ? ev.target.closest('.ts-item') : null;
        if (!tile) return;
        openViewer(tile.getAttribute('data-id'), tile.getAttribute('data-mime'), tile.getAttribute('data-kind'), tile.getAttribute('data-title'));
      });
    });
  }

  function openViewer(id, mime, kind, title) {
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
    var url = '/api/secret/file?id=' + encodeURIComponent(id);
    body.innerHTML = kind === 'document' || String(mime).indexOf('pdf') >= 0
      ? '<iframe title="" src="' + url + '"></iframe>'
      : '<img alt="" src="' + url + '">';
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
