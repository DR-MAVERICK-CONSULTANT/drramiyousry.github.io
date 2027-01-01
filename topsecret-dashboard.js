/* ================================================================
   سرّي للغاية — the owner's panel inside dashboard.html
   Reads /api/owner/secret, and nothing here decides anything: the
   worker re-checks owner + csrf on every approve, refuse, revoke,
   upload and delete.
   ================================================================ */
(function () {
  'use strict';

  /* the same three languages the rest of the page speaks: the Arabic sentence
     is the key, and STR holds the English and the French. */
  var STR = {
    en: {
      'طلب': 'Request', 'موافقة': 'Approve', 'رفض': 'Refuse', 'إلغاء': 'Revoke',
      'إضافة ملف': 'File added', 'حذف ملف': 'File deleted', 'فتح القائمة': 'List opened',
      'فتح ملف': 'File opened', 'محاولة مرفوضة': 'Refused attempt',
      'لا توجد طلبات معلّقة.': 'No pending requests.',
      '{n} طلب في انتظار القرار.': ['{n} request awaiting a decision.', '{n} requests awaiting a decision.'],
      'لا يوجد مصرَّح لهم حاليًا.': 'Nobody is authorised right now.',
      '{n} شخصًا مصرَّحًا له.': ['{n} authorised person.', '{n} authorised people.'],
      'سحب الوصول': 'Withdraw access',
      '{n} ملف': ['{n} file', '{n} files'],
      'فارغ': 'Empty',
      'القسم فارغ. تُضاف أول ملف أدناه.': 'The section is empty. The first file is added below.',
      'مستند': 'Document', 'صورة': 'Image', 'احذف': 'Delete',
      'لا توجد حركة مسجّلة.': 'No activity recorded.',
      'هذه الصفحة مخصّصة للمالك.': 'This page is for the owner only.',
      'جداول القسم غير مهيّأة بعد. يُنفَّذ ملف الترحيل في D1 أولًا.': 'The section tables are not set up yet. Run the migration file in D1 first.',
      'سحب الوصول؟ لن يتمكن الشخص من فتح القسم من الطلب التالي.': 'Withdraw access? The person will not be able to open the section from the next request.',
      'حذف الملف نهائيًا من القسم؟': 'Delete the file from the section permanently?',
      'يُرجى إدخال اسم الملف أولًا.': 'Please enter the file name first.',
      'يُرجى اختيار ملف.': 'Please choose a file.',
      'الحد الأقصى ٦ ميجابايت للملف الواحد.': 'The maximum is 6 MB per file.',
      'جارٍ الرفع…': 'Uploading…',
      'تم حفظ الملف في القسم.': 'The file was saved in the section.',
      'تعذّر رفع الملف.': 'The file could not be uploaded.',
      'تعذّرت قراءة الملف.': 'The file could not be read.',
      'تعذّر الرفع ({why}).': 'The upload failed ({why}).'
    },
    fr: {
      'طلب': 'Demande', 'موافقة': 'Approuver', 'رفض': 'Refuser', 'إلغاء': 'Révoquer',
      'إضافة ملف': 'Fichier ajouté', 'حذف ملف': 'Fichier supprimé', 'فتح القائمة': 'Liste ouverte',
      'فتح ملف': 'Fichier ouvert', 'محاولة مرفوضة': 'Tentative refusée',
      'لا توجد طلبات معلّقة.': 'Aucune demande en attente.',
      '{n} طلب في انتظار القرار.': ['{n} demande en attente de décision.', '{n} demandes en attente de décision.'],
      'لا يوجد مصرَّح لهم حاليًا.': 'Personne n\'est autorisé pour le moment.',
      '{n} شخصًا مصرَّحًا له.': ['{n} personne autorisée.', '{n} personnes autorisées.'],
      'سحب الوصول': 'Retirer l\'accès',
      '{n} ملف': ['{n} fichier', '{n} fichiers'],
      'فارغ': 'Vide',
      'القسم فارغ. تُضاف أول ملف أدناه.': 'La section est vide. Le premier fichier s\'ajoute ci-dessous.',
      'مستند': 'Document', 'صورة': 'Image', 'احذف': 'Supprimer',
      'لا توجد حركة مسجّلة.': 'Aucune activité enregistrée.',
      'هذه الصفحة مخصّصة للمالك.': 'Cette page est réservée au propriétaire.',
      'جداول القسم غير مهيّأة بعد. يُنفَّذ ملف الترحيل في D1 أولًا.': 'Les tables de la section ne sont pas encore prêtes. Exécutez le fichier de migration dans D1 d\'abord.',
      'سحب الوصول؟ لن يتمكن الشخص من فتح القسم من الطلب التالي.': 'Retirer l\'accès ? La personne ne pourra plus ouvrir la section dès la requête suivante.',
      'حذف الملف نهائيًا من القسم؟': 'Supprimer définitivement le fichier de la section ?',
      'يُرجى إدخال اسم الملف أولًا.': 'Saisissez d\'abord le nom du fichier.',
      'يُرجى اختيار ملف.': 'Choisissez un fichier.',
      'الحد الأقصى ٦ ميجابايت للملف الواحد.': 'Le maximum est de 6 Mo par fichier.',
      'جارٍ الرفع…': 'Envoi en cours…',
      'تم حفظ الملف في القسم.': 'Le fichier a été enregistré dans la section.',
      'تعذّر رفع الملف.': 'Le fichier n\'a pas pu être envoyé.',
      'تعذّرت قراءة الملف.': 'Le fichier n\'a pas pu être lu.',
      'تعذّر الرفع ({why}).': 'L\'envoi a échoué ({why}).'
    }
  };

  function lang() {
    var l = '';
    try {
      l = document.documentElement.getAttribute('lang') ||
          localStorage.getItem('drr_lang') || sessionStorage.getItem('drr_lang') || 'ar';
    } catch (e) { l = 'ar'; }
    l = String(l).toLowerCase().slice(0, 2);
    return (l === 'en' || l === 'fr') ? l : 'ar';
  }

  function fill(text, vars) {
    if (!vars) return text;
    for (var k in vars) {
      if (Object.prototype.hasOwnProperty.call(vars, k)) text = text.split('{' + k + '}').join(String(vars[k]));
    }
    return text;
  }

  function say(key, vars) {
    var l = lang();
    var v = (l !== 'ar' && STR[l]) ? STR[l][key] : '';
    if (Object.prototype.toString.call(v) === '[object Array]') v = v[1] || v[0];
    if (typeof v === 'string' && v) return fill(v, vars);
    return fill(key, vars);
  }

  function sayN(key, n) {
    var l = lang();
    var v = (l !== 'ar' && STR[l]) ? STR[l][key] : '';
    if (Object.prototype.toString.call(v) === '[object Array]') v = (Number(n) === 1 ? v[0] : v[1]);
    if (typeof v !== 'string' || !v) v = key;
    return fill(v, { n: n });
  }

  var root = document.getElementById('sec-secret');
  if (!root) return;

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
      return res.json().catch(function () { return {}; }).then(function (b) { return { status: res.status, body: b || {} }; });
    });
  }
  function post(path, body) {
    return api(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf': cookie('drr_csrf') },
      body: JSON.stringify(body || {})
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function day(ms) {
    if (!ms) return '—';
    try {
      var dl = lang() === 'ar' ? 'ar-EG' : (lang() === 'fr' ? 'fr-FR' : 'en-GB');
      return new Date(Number(ms)).toLocaleString(dl, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return '—'; }
  }
  function kb(n) {
    n = Number(n || 0);
    if (!n) return '—';
    return n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  }
  var ACTION = {
    request: say('طلب'), approve: say('موافقة'), refuse: say('رفض'), revoke: say('إلغاء'), upload: say('إضافة ملف'),
    delete: say('حذف ملف'), list: say('فتح القائمة'), view: say('فتح ملف'), deny_list: say('محاولة مرفوضة'), deny_file: say('محاولة مرفوضة')
  };

  var data = null;

  function note(el, text, bad) {
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.className = bad ? 'cm-note is-error' : 'cm-note';
    el.style.color = bad ? '#ff6a5e' : '';
  }

  function drawPending() {
    var body = document.getElementById('tsd-pending');
    var msg = document.getElementById('tsd-pending-msg');
    var rows = (data && data.pending) || [];
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="4" class="ds-users-skel">' + say('لا توجد طلبات معلّقة.') + '</td></tr>';
      note(msg, '');
      return;
    }
    note(msg, sayN('{n} طلب في انتظار القرار.', rows.length));
    body.innerHTML = rows.map(function (p) {
      return '<tr data-user="' + esc(p.user_id) + '">' +
        '<td><b>' + esc(p.name) + '</b></td>' +
        '<td class="ts-email">' + esc(p.email) + '</td>' +
        '<td>' + esc(day(p.requested_at)) + '</td>' +
        '<td><span class="ts-actions">' +
        '<button class="ts-mini is-approve" type="button" data-act="approve">' + say('موافقة') + '</button>' +
        '<button class="ts-mini is-refuse" type="button" data-act="refuse">' + say('رفض') + '</button>' +
        '</span></td></tr>';
    }).join('');
  }

  function drawApproved() {
    var body = document.getElementById('tsd-approved');
    var msg = document.getElementById('tsd-approved-msg');
    var rows = (data && data.approved) || [];
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="ds-users-skel">' + say('لا يوجد مصرَّح لهم حاليًا.') + '</td></tr>';
      note(msg, '');
      return;
    }
    note(msg, sayN('{n} شخصًا مصرَّحًا له.', rows.length));
    body.innerHTML = rows.map(function (p) {
      return '<tr data-user="' + esc(p.user_id) + '">' +
        '<td><b>' + esc(p.name) + '</b></td>' +
        '<td class="ts-email">' + esc(p.email) + '</td>' +
        '<td>' + esc(day(p.decided_at)) + '</td>' +
        '<td class="ts-email">' + esc(p.decided_by || '—') + '</td>' +
        '<td><button class="ts-mini is-revoke" type="button" data-act="revoke">' + say('سحب الوصول') + '</button></td></tr>';
    }).join('');
  }

  function drawItems() {
    var body = document.getElementById('tsd-items');
    var rows = (data && data.items) || [];
    document.getElementById('tsd-count').textContent = rows.length ? sayN('{n} ملف', rows.length) : say('فارغ');
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="ds-users-skel">' + say('القسم فارغ. تُضاف أول ملف أدناه.') + '</td></tr>';
      return;
    }
    body.innerHTML = rows.map(function (it) {
      var title = it.title.ar || it.title.en;
      return '<tr data-item="' + esc(it.id) + '">' +
        '<td><b>' + esc(title) + '</b>' + (it.note_ar ? '<div class="cm-note">' + esc(it.note_ar) + '</div>' : '') + '</td>' +
        '<td><span class="ts-pill">' + esc(it.kind === 'document' ? say('مستند') : say('صورة')) + '</span></td>' +
        '<td>' + esc(kb(it.size)) + '</td>' +
        '<td>' + esc(day(it.at)) + '</td>' +
        '<td><button class="ts-mini is-refuse" type="button" data-act="delete-item">' + say('احذف') + '</button></td></tr>';
    }).join('');
  }

  function drawLog() {
    var box = document.getElementById('tsd-log');
    var rows = (data && data.log) || [];
    if (!rows.length) {
      box.innerHTML = '<p class="cm-note">' + say('لا توجد حركة مسجّلة.') + '</p>';
      return;
    }
    box.innerHTML = rows.map(function (r) {
      return '<div class="ts-log-row"><span>' + esc(day(r.at)) + '</span>' +
        '<b>' + esc(ACTION[r.action] || r.action) + '</b>' +
        '<span>' + esc(r.email || '—') + (r.item_title ? ' · ' + esc(r.item_title) : '') + '</span></div>';
    }).join('');
  }

  function draw() {
    drawPending();
    drawApproved();
    drawItems();
    drawLog();
  }

  var started = false;

  function load() {
    started = true;
    api('/api/owner/secret').then(function (r) {
      /* FIX 2026-12-30 — the route is missing on the current worker (404
         no_route). Say nothing and keep the section empty rather than painting
         a failure for a call nobody can serve yet. */
      if (r.status === 404) return;
      if (r.status === 403) {
        note(document.getElementById('tsd-pending-msg'), say('هذه الصفحة مخصّصة للمالك.'), true);
        return;
      }
      if (r.status === 503) {
        note(document.getElementById('tsd-pending-msg'), say('جداول القسم غير مهيّأة بعد. يُنفَّذ ملف الترحيل في D1 أولًا.'), true);
        return;
      }
      if (!r.body.ok) return;
      data = r.body;
      draw();
    }).catch(function () {});
  }

  function act(userId, action, btn) {
    if (btn) btn.disabled = true;
    post('/api/owner/secret/decide', { user_id: userId, action: action }).then(function (r) {
      if (!r.body.ok && btn) btn.disabled = false;
      load();
    }).catch(function () { if (btn) btn.disabled = false; });
  }

  function revoke(userId, btn) {
    if (!confirm(say('سحب الوصول؟ لن يتمكن الشخص من فتح القسم من الطلب التالي.'))) return;
    if (btn) btn.disabled = true;
    post('/api/owner/secret/revoke', { user_id: userId }).then(function () { load(); }).catch(function () { if (btn) btn.disabled = false; });
  }

  function removeItem(itemId, btn) {
    if (!confirm(say('حذف الملف نهائيًا من القسم؟'))) return;
    if (btn) btn.disabled = true;
    post('/api/owner/secret/item/delete', { id: itemId }).then(function () { load(); }).catch(function () { if (btn) btn.disabled = false; });
  }

  root.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('button[data-act]') : null;
    if (!b) return;
    var row = b.closest('tr');
    if (!row) return;
    var act2 = b.getAttribute('data-act');
    if (act2 === 'approve' || act2 === 'refuse') act(row.getAttribute('data-user'), act2, b);
    else if (act2 === 'revoke') revoke(row.getAttribute('data-user'), b);
    else if (act2 === 'delete-item') removeItem(row.getAttribute('data-item'), b);
  });

  /* ---- upload: the file is read here and sealed by the worker ---- */
  var addBtn = document.getElementById('tsd-add');
  if (addBtn) addBtn.addEventListener('click', function () {
    var title = document.getElementById('tsd-title');
    var noteEl = document.getElementById('tsd-note');
    var fileEl = document.getElementById('tsd-file');
    var msg = document.getElementById('tsd-add-msg');
    var file = fileEl.files && fileEl.files[0];
    if (!title.value.trim()) { note(msg, say('يُرجى إدخال اسم الملف أولًا.'), true); return; }
    if (!file) { note(msg, say('يُرجى اختيار ملف.'), true); return; }
    if (file.size > 6 * 1024 * 1024) { note(msg, say('الحد الأقصى ٦ ميجابايت للملف الواحد.'), true); return; }
    note(msg, say('جارٍ الرفع…'));
    addBtn.disabled = true;
    var reader = new FileReader();
    reader.onload = function () {
      var raw = String(reader.result || '');
      var b64 = raw.indexOf(',') >= 0 ? raw.split(',')[1] : raw;
      post('/api/owner/secret/item', {
        title_ar: title.value.trim(),
        title_en: title.value.trim(),
        note_ar: noteEl.value.trim(),
        kind: (file.type || '').indexOf('pdf') >= 0 ? 'document' : 'photo',
        mime: file.type || 'application/octet-stream',
        data_base64: b64
      }).then(function (r) {
        addBtn.disabled = false;
        if (!r.body.ok) { note(msg, say('تعذّر الرفع ({why}).', { why: r.body.error || r.status }), true); return; }
        note(msg, say('تم حفظ الملف في القسم.'));
        title.value = '';
        noteEl.value = '';
        fileEl.value = '';
        load();
      }).catch(function () { addBtn.disabled = false; note(msg, say('تعذّر رفع الملف.'), true); });
    };
    reader.onerror = function () { addBtn.disabled = false; note(msg, say('تعذّرت قراءة الملف.'), true); };
    reader.readAsDataURL(file);
  });

  /* the page's language switch repaints this panel too: the same switch that
     rewrites the markup sets <html lang>, and that is what we watch */
  if (window.MutationObserver) {
    var lastLang = lang();
    new MutationObserver(function () {
      var now = lang();
      if (now === lastLang) return;
      lastLang = now;
      if (started) load();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  /* FIX 2026-12-30 — no request until the section is actually on screen.
     This used to fire /api/owner/secret on every dashboard load, signed out
     included, which is one dead call each time on a route that answers 404. */
  (function armLazy() {
    var sec = document.getElementById('sec-secret');
    if (!sec || !('IntersectionObserver' in window)) { load(); return; }
    var io = new IntersectionObserver(function (rows) {
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].isIntersecting) { io.disconnect(); load(); return; }
      }
    }, { rootMargin: '200px' });
    io.observe(sec);
  })();
})();
