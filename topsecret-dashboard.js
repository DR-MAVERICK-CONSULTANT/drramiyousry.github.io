/* ================================================================
   سرّي للغاية — the owner's panel inside dashboard.html
   Reads /api/owner/secret, and nothing here decides anything: the
   worker re-checks owner + csrf on every approve, refuse, revoke,
   upload and delete.
   ================================================================ */
(function () {
  'use strict';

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
      return new Date(Number(ms)).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return '—'; }
  }
  function kb(n) {
    n = Number(n || 0);
    if (!n) return '—';
    return n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  }
  var ACTION = {
    request: 'طلب', approve: 'موافقة', refuse: 'رفض', revoke: 'إلغاء', upload: 'إضافة ملف',
    delete: 'حذف ملف', list: 'فتح القائمة', view: 'فتح ملف', deny_list: 'محاولة مرفوضة', deny_file: 'محاولة مرفوضة'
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
      body.innerHTML = '<tr><td colspan="4" class="ds-users-skel">لا توجد طلبات معلّقة.</td></tr>';
      note(msg, '');
      return;
    }
    note(msg, rows.length + ' طلب في انتظار القرار.');
    body.innerHTML = rows.map(function (p) {
      return '<tr data-user="' + esc(p.user_id) + '">' +
        '<td><b>' + esc(p.name) + '</b></td>' +
        '<td class="ts-email">' + esc(p.email) + '</td>' +
        '<td>' + esc(day(p.requested_at)) + '</td>' +
        '<td><span class="ts-actions">' +
        '<button class="ts-mini is-approve" type="button" data-act="approve">موافقة</button>' +
        '<button class="ts-mini is-refuse" type="button" data-act="refuse">رفض</button>' +
        '</span></td></tr>';
    }).join('');
  }

  function drawApproved() {
    var body = document.getElementById('tsd-approved');
    var msg = document.getElementById('tsd-approved-msg');
    var rows = (data && data.approved) || [];
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="ds-users-skel">لا يوجد مصرَّح لهم حاليًا.</td></tr>';
      note(msg, '');
      return;
    }
    note(msg, rows.length + ' شخصًا مصرَّحًا له.');
    body.innerHTML = rows.map(function (p) {
      return '<tr data-user="' + esc(p.user_id) + '">' +
        '<td><b>' + esc(p.name) + '</b></td>' +
        '<td class="ts-email">' + esc(p.email) + '</td>' +
        '<td>' + esc(day(p.decided_at)) + '</td>' +
        '<td class="ts-email">' + esc(p.decided_by || '—') + '</td>' +
        '<td><button class="ts-mini is-revoke" type="button" data-act="revoke">سحب الوصول</button></td></tr>';
    }).join('');
  }

  function drawItems() {
    var body = document.getElementById('tsd-items');
    var rows = (data && data.items) || [];
    document.getElementById('tsd-count').textContent = rows.length ? rows.length + ' ملف' : 'فارغ';
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="ds-users-skel">القسم فارغ. تُضاف أول ملف أدناه.</td></tr>';
      return;
    }
    body.innerHTML = rows.map(function (it) {
      var title = it.title.ar || it.title.en;
      return '<tr data-item="' + esc(it.id) + '">' +
        '<td><b>' + esc(title) + '</b>' + (it.note_ar ? '<div class="cm-note">' + esc(it.note_ar) + '</div>' : '') + '</td>' +
        '<td><span class="ts-pill">' + esc(it.kind === 'document' ? 'مستند' : 'صورة') + '</span></td>' +
        '<td>' + esc(kb(it.size)) + '</td>' +
        '<td>' + esc(day(it.at)) + '</td>' +
        '<td><button class="ts-mini is-refuse" type="button" data-act="delete-item">احذف</button></td></tr>';
    }).join('');
  }

  function drawLog() {
    var box = document.getElementById('tsd-log');
    var rows = (data && data.log) || [];
    if (!rows.length) {
      box.innerHTML = '<p class="cm-note">لا توجد حركة مسجّلة.</p>';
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

  function load() {
    api('/api/owner/secret').then(function (r) {
      if (r.status === 403) {
        note(document.getElementById('tsd-pending-msg'), 'هذه الصفحة مخصّصة للمالك.', true);
        return;
      }
      if (r.status === 503) {
        note(document.getElementById('tsd-pending-msg'), 'جداول القسم غير مهيّأة بعد. يُنفَّذ ملف الترحيل في D1 أولًا.', true);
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
    if (!confirm('سحب الوصول؟ لن يتمكن الشخص من فتح القسم من الطلب التالي.')) return;
    if (btn) btn.disabled = true;
    post('/api/owner/secret/revoke', { user_id: userId }).then(function () { load(); }).catch(function () { if (btn) btn.disabled = false; });
  }

  function removeItem(itemId, btn) {
    if (!confirm('حذف الملف نهائيًا من القسم؟')) return;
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
    if (!title.value.trim()) { note(msg, 'يُرجى إدخال اسم الملف أولًا.', true); return; }
    if (!file) { note(msg, 'يُرجى اختيار ملف.', true); return; }
    if (file.size > 6 * 1024 * 1024) { note(msg, 'الحد الأقصى ٦ ميجابايت للملف الواحد.', true); return; }
    note(msg, 'جارٍ الرفع…');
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
        if (!r.body.ok) { note(msg, 'تعذّر الرفع (' + (r.body.error || r.status) + ').', true); return; }
        note(msg, 'تم حفظ الملف في القسم.');
        title.value = '';
        noteEl.value = '';
        fileEl.value = '';
        load();
      }).catch(function () { addBtn.disabled = false; note(msg, 'تعذّر رفع الملف.', true); });
    };
    reader.onerror = function () { addBtn.disabled = false; note(msg, 'تعذّرت قراءة الملف.', true); };
    reader.readAsDataURL(file);
  });

  load();
})();
