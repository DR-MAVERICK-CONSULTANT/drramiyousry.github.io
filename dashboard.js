/* =====================================================================
   The owner's dashboard (Dec 2026)

   One protected page for everything he manages: the numbers at a glance, the
   news with a switch into the community, the two message streams, what is
   featured right now, and the followers.

   Owner only: GET /api/inbox carries is_owner at the top level, true only for
   his session. Anyone else gets the lock and no data. A section whose source
   does not exist yet says so plainly instead of showing a made-up number.
   ===================================================================== */
(function () {
  'use strict';

  var BASE = (window.SITE_CONFIG && window.SITE_CONFIG.apiUrl) || '';
  var $ = function (id) { return document.getElementById(id); };
  var stateEl = $('ds-state');
  var bodyEl = $('ds-body');
  var lockedEl = $('ds-locked');
  var cbSeq = 0;
  var isOwner = false;
  var data = { threads: [], items: [], featured: [], notifs: null, feed: [], eng: {} };
  var metric = 'dwell';
  var stream = 'private';
  var openThread = null;
  var busy = false;

  function setState(text, kind) {
    if (!stateEl) return;
    if (!text) { stateEl.hidden = true; stateEl.textContent = ''; return; }
    stateEl.hidden = false;
    stateEl.textContent = text;
    if (kind) stateEl.setAttribute('data-kind', kind); else stateEl.removeAttribute('data-kind');
  }

  function pick(obj, names, fallback) {
    for (var i = 0; i < names.length; i++) {
      var v = obj[names[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return fallback;
  }

  function csrf() {
    if (window.DRR_CSRF) return String(window.DRR_CSRF);
    var m = document.cookie.match(/(?:^|;\s*)csrf=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  function feed(limit) {
    if (!BASE) return Promise.reject(new Error('no_feed'));
    return new Promise(function (resolve, reject) {
      var name = '__dsFeed' + (++cbSeq);
      var qs = 'action=news&sector=all&limit=' + encodeURIComponent(limit || 60) + '&callback=' + name;
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(); reject(new Error('timeout')); }, 12000);
      function finish() {
        if (done) return; done = true; clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
      }
      window[name] = function (d) { finish(); resolve((d && d.items) || []); };
      s.onerror = function () { finish(); reject(new Error('network')); };
      s.src = BASE + (BASE.indexOf('?') > -1 ? '&' : '?') + qs;
      document.head.appendChild(s);
    });
  }

  function api(path, opts) {
    var o = opts || {};
    var headers = o.headers || {};
    if (o.body) headers['Content-Type'] = 'application/json';
    var tok = csrf();
    if (tok && o.method && o.method !== 'GET') headers['x-csrf'] = tok;
    return fetch(path, {
      method: o.method || 'GET',
      headers: headers,
      credentials: 'include',
      body: o.body ? JSON.stringify(o.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) {
        return { ok: res.ok, status: res.status, data: d };
      });
    });
  }

  function dateText(v) {
    if (!v) return '';
    var d = new Date(typeof v === 'number' ? v : Date.parse(v));
    if (isNaN(d.getTime())) return String(v);
    try {
      return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' }) + ' · ' +
        d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return String(v); }
  }

  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

  function idOf(it) { return String(pick(it, ['id', 'key', 'row_id', 'news_id'], '') || it.u || it.url || ''); }

  function isToday(v) {
    if (!v) return false;
    var d = new Date(v);
    if (isNaN(d.getTime())) return false;
    var n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  }

  /* ---------- section 1: the numbers ---------- */
  function paintStats() {
    var threads = data.threads || [];
    var unreadMsgs = threads.filter(function (t) { return t.unread; }).length;
    var notifUnread = (data.notifs && (data.notifs.unread_total || 0)) || 0;
    var today = (data.feed || []).filter(function (it) { return isToday(it.d || it.pub); }).length;
    var on = (data.featured || []).length;

    $('ds-stat-msgs').textContent = String(unreadMsgs || threads.length || 0);
    $('ds-stat-msgs-sub').textContent = unreadMsgs ? (unreadMsgs + ' غير مقروء') : (threads.length + ' محادثة');
    $('ds-stat-notifs').textContent = String(notifUnread);
    $('ds-stat-notifs-sub').textContent = data.notifs ? 'غير مقروء' : 'مش متصل';
    $('ds-stat-news').textContent = String(today);
    $('ds-stat-news-sub').textContent = (data.feed || []).length + ' في الفيد';
    $('ds-stat-community').textContent = String(on);
    $('ds-stat-community-sub').textContent = 'خبر في الكوميونيتي';
  }

  /* ---------- section 2: the news, with the switch ---------- */
  function paintNews() {
    var box = $('ds-news');
    if (!box) return;
    box.innerHTML = '';
    var mt = $('ds-metric');
    if (mt) {
      mt.innerHTML = '';
      [['dwell', 'بالوقت'], ['opens', 'بالنقرات']].forEach(function (m) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = metric === m[0] ? 'is-on' : '';
        b.textContent = m[1];
        b.addEventListener('click', function () { metric = m[0]; paintNews(); });
        mt.appendChild(b);
      });
    }
    var featIds = {};
    (data.featured || []).forEach(function (f) { if (f && f.id) featIds[String(f.id)] = true; });

    var counts = {};
    (data.threads || []).forEach(function (t) {
      var k = norm(t && (t.subject || t.title));
      if (k) counts[k] = (counts[k] || 0) + 1;
    });

    var rows = (data.feed || []).map(function (it) {
      var id = idOf(it);
      var title = String(it.t || '');
      return {
        id: id, url: it.u || '', title: title, src: it.src || '',
        sector: it.s || '', when: it.d || it.pub || '',
        talks: counts[norm(title)] || Number(pick(it, ['discussions', 'comments', 'count'], 0)) || 0,
        opens: (data.eng[id] && Number(data.eng[id].opens)) || 0,
        dwell: (data.eng[id] && Number(data.eng[id].dwell_ms)) || 0,
        on: !!featIds[id]
      };
    }).filter(function (r) { return r.id; });

    /* he asked which story visitors actually read: the ranking follows the
       metric he picks, dwell time by default, opens on the other button */
    rows.sort(function (a, b) {
      var av = metric === 'opens' ? a.opens : a.dwell;
      var bv = metric === 'opens' ? b.opens : b.dwell;
      if (bv !== av) return bv - av;
      return b.talks - a.talks;
    });

    if (!rows.length) {
      box.appendChild(note('مفيش أخبار في الفيد دلوقتي.'));
      return;
    }

    rows.forEach(function (r, i) {
      var row = document.createElement('div');
      row.className = 'fc-row' + (r.on ? ' is-on' : '');
      var rank = document.createElement('span');
      rank.className = 'fc-rank';
      rank.textContent = String(i + 1);
      row.appendChild(rank);

      var main = document.createElement('div');
      main.className = 'fc-main';
      var a = document.createElement('a');
      a.className = 'fc-title';
      a.href = r.url || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = r.title || r.url;
      main.appendChild(a);
      var meta = document.createElement('div');
      meta.className = 'fc-meta';
      if (r.src) meta.appendChild(span(r.src));
      if (r.when) meta.appendChild(span(dateText(r.when)));
      if (r.sector) { var s3 = span(String(r.sector).toUpperCase()); s3.className = 'fc-sec'; meta.appendChild(s3); }
      var talk = span(r.talks ? (r.talks + ' نقاش') : 'مفيش نقاش');
      talk.className = 'fc-talk';
      meta.appendChild(talk);
      main.appendChild(meta);

      var nums = document.createElement('div');
      nums.className = 'fc-nums';
      var n1 = document.createElement('span');
      n1.className = 'fc-num';
      n1.innerHTML = '';
      n1.appendChild(document.createTextNode('وقت القراءة '));
      var b1 = document.createElement('b');
      b1.textContent = dwellText(r.dwell);
      n1.appendChild(b1);
      var n2 = document.createElement('span');
      n2.className = 'fc-num';
      n2.appendChild(document.createTextNode('فتحات '));
      var b2 = document.createElement('b');
      b2.textContent = String(r.opens);
      n2.appendChild(b2);
      nums.appendChild(n1);
      nums.appendChild(n2);
      main.appendChild(meta);
      row.appendChild(main);
      /* the numbers and the actions sit in their own row so a phone can put
         the title on its own full-width line above them */
      var bottom = document.createElement('div');
      bottom.className = 'fc-bottom';
      bottom.appendChild(nums);

      if (!r.on) {
        var promote = document.createElement('button');
        promote.type = 'button';
        promote.className = 'fc-promote';
        promote.textContent = 'حطّه في الكوميونيتي';
        promote.addEventListener('click', function () {
          promote.disabled = true;
          setFeatured(r, true, { checked: false, disabled: false }, row);
          setTimeout(function () { promote.disabled = false; }, 800);
        });
        bottom.appendChild(promote);
      }
      bottom.appendChild(switcher(r.on, function (wanted, cb) { setFeatured(r, wanted, cb, row); }));
      row.appendChild(bottom);
      box.appendChild(row);
    });
  }

  function switcher(on, handler) {
    var lab = document.createElement('label');
    lab.className = 'fc-switch';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!on;
    cb.setAttribute('role', 'switch');
    var track = document.createElement('span');
    track.className = 'fc-track';
    var knob = document.createElement('span');
    knob.className = 'fc-knob';
    track.appendChild(knob);
    lab.appendChild(cb);
    lab.appendChild(track);
    cb.addEventListener('change', function () { handler(cb.checked, cb); });
    return lab;
  }

  function setFeatured(r, wanted, cb, row) {
    if (busy) { cb.checked = !cb.checked; return; }
    busy = true; cb.disabled = true;
    api('/api/featured', { method: 'POST', body: { id: r.id, on: wanted } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var nowOn = (res.data && typeof res.data.on === 'boolean') ? res.data.on : wanted;
        r.on = nowOn;
        cb.checked = nowOn;
        if (row) row.classList.toggle('is-on', nowOn);
        syncFeatured(r, nowOn);
        setState('');
      })
      .catch(function (e) {
        cb.checked = !wanted;
        var m = 'التغيير ماوصلش للسيرفر.';
        if (e.message === 'not_owner') m = 'الجلسة مش جلسة المالك.';
        else if (e.message === 'csrf') m = 'رمز الحماية (x-csrf) ناقص، فالسيرفر رفض.';
        else if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
        setState(m, 'error');
      })
      .then(function () { busy = false; cb.disabled = false; });
  }

  function syncFeatured(r, on) {
    var list = data.featured || [];
    var i = -1;
    for (var k = 0; k < list.length; k++) { if (String(list[k].id) === String(r.id)) { i = k; break; } }
    if (on && i < 0) list.unshift({ id: r.id, added_at: Date.now() });
    if (!on && i > -1) list.splice(i, 1);
    data.featured = list;
    paintStats();
    paintCommunity();
    paintNewsCount();
  }

  /* ---------- section 3: the two message streams ---------- */
  function threadsOf(kind) {
    var all = data.threads || [];
    return all.filter(function (t) {
      var isComment = t.source === 'comment' || t.kind === 'comment' || t.stream === 'community';
      return kind === 'comment' ? isComment : !isComment;
    });
  }

  function paintMessages() {
    var tabs = $('ds-tabs');
    var box = $('ds-msgs');
    if (!box || !tabs) return;
    var priv = threadsOf('private').length;
    var comm = threadsOf('comment').length;
    tabs.innerHTML = '';
    [['private', 'خاصة', priv], ['comment', 'تعليقات الكوميونيتي', comm]].forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-tab' + (stream === t[0] ? ' is-on' : '');
      b.textContent = t[1] + ' (' + t[2] + ')';
      b.addEventListener('click', function () { stream = t[0]; openThread = null; paintMessages(); });
      tabs.appendChild(b);
    });

    box.innerHTML = '';
    var rows = threadsOf(stream);
    if (!rows.length) {
      box.appendChild(note(stream === 'comment'
        ? 'مفيش تعليقات على الأخبار في القايمة دي — التعليقات بتتخزن في مشروع Apps Script v7 مش في نفس الـAPI، فالقسم ده هيفضل فاضي لحد ما يتوصل.'
        : 'مفيش رسايل خاصة لسه.'));
      return;
    }
    rows.forEach(function (t) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'ds-thread' + (t.unread ? ' is-new' : '') + (openThread === t.id ? ' is-open' : '');
      var top = document.createElement('span');
      top.className = 'ds-thread-top';
      top.appendChild(span(t.subject || '(بدون موضوع)'));
      top.appendChild(span(dateText(t.last_at)));
      card.appendChild(top);
      var prev = document.createElement('span');
      prev.className = 'ds-thread-prev';
      prev.textContent = String(t.last_body || t.preview || '').slice(0, 120);
      card.appendChild(prev);
      card.addEventListener('click', function () { openThread = t.id; paintMessages(); paintThread(); });
      box.appendChild(card);
    });
  }

  function paintThread() {
    var box = $('ds-thread');
    if (!box) return;
    box.innerHTML = '';
    if (!openThread) { box.hidden = true; return; }
    box.hidden = false;
    var t = (data.threads || []).filter(function (x) { return String(x.id) === String(openThread); })[0] || {};
    var head = document.createElement('div');
    head.className = 'ds-thread-head';
    head.textContent = t.subject || 'المحادثة';
    box.appendChild(head);

    var msgs = document.createElement('div');
    msgs.className = 'ds-thread-msgs';
    msgs.textContent = 'بنجيب الرسايل…';
    box.appendChild(msgs);

    api('/api/thread/' + encodeURIComponent(openThread)).then(function (res) {
      msgs.innerHTML = '';
      var list = (res.data && (res.data.messages || res.data.items)) || [];
      if (!list.length) { msgs.appendChild(note('مفيش رسايل في المحادثة دي.')); }
      list.forEach(function (m) {
        var b = document.createElement('div');
        b.className = 'ds-msg ' + (m.dir === 'out' ? 'is-out' : 'is-in');
        var who = document.createElement('span');
        who.className = 'ds-msg-who';
        who.textContent = (m.who || (m.dir === 'out' ? 'أنا' : 'زائر')) + ' · ' + dateText(m.at);
        b.appendChild(who);
        var p = document.createElement('p');
        p.textContent = m.body || '';
        b.appendChild(p);
        msgs.appendChild(b);
      });
      if (stream === 'comment') {
        msgs.appendChild(note('الرد على تعليق بيتبعت على الـApps Script v7، وده مش متوصل من الصفحة دي لسه.'));
      }
    }).catch(function () { msgs.textContent = 'مش قادر أجيب الرسايل.'; });

    var form = document.createElement('div');
    form.className = 'ds-reply';
    var ta = document.createElement('textarea');
    ta.rows = 2;
    ta.placeholder = 'اكتب ردك…';
    var send = document.createElement('button');
    send.type = 'button';
    send.className = 'cm-btn cm-btn-sm';
    send.textContent = 'إرسال';
    send.addEventListener('click', function () {
      var text = ta.value.trim();
      if (!text) return;
      send.disabled = true;
      api('/api/reply', { method: 'POST', body: { thread_id: openThread, body: text } })
        .then(function (res) {
          if (!res.ok) throw new Error((res.data && res.data.error) || 'http_' + res.status);
          ta.value = '';
          paintThread();
        })
        .catch(function (e) { setState('الرد ماوتبعتش (' + e.message + ').', 'error'); })
        .then(function () { send.disabled = false; });
    });
    form.appendChild(ta);
    form.appendChild(send);
    box.appendChild(form);
  }

  /* ---------- section 4: what is in the community now ---------- */
  function paintCommunity() {
    var box = $('ds-community');
    if (!box) return;
    box.innerHTML = '';
    var byId = {};
    (data.feed || []).forEach(function (it) { byId[idOf(it)] = it; });
    var list = data.featured || [];
    if (!list.length) { box.appendChild(note('مفيش خبر في الكوميونيتي دلوقتي. اختار من قسم الأخبار.')); return; }
    list.forEach(function (f) {
      var it = byId[String(f.id)] || null;
      var row = document.createElement('div');
      row.className = 'fc-row is-on';
      var main = document.createElement('div');
      main.className = 'fc-main';
      var a = document.createElement('a');
      a.className = 'fc-title';
      a.href = (it && it.u) || '#';
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = (it && it.t) || ('خبر ' + f.id);
      main.appendChild(a);
      var meta = document.createElement('div');
      meta.className = 'fc-meta';
      meta.appendChild(span('اتضاف ' + dateText(f.added_at)));
      main.appendChild(meta);
      row.appendChild(main);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'cm-btn cm-btn-ghost cm-btn-sm';
      rm.textContent = 'إزالة';
      rm.addEventListener('click', function () {
        setFeatured({ id: String(f.id) }, false, { checked: true, disabled: false }, row);
      });
      row.appendChild(rm);
      box.appendChild(row);
    });
  }

  /* ---------- section 5: followers ---------- */
  function paintFollowers() {
    var box = $('ds-followers');
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(note('بنجيب المشتركين…'));
    api('/api/subscribers').then(function (res) {
      box.innerHTML = '';
      if (!res.ok) {
        box.appendChild(note('قايمة المشتركين مش متاحة من الفرونت إند. الاشتراك بيتسجل في Follow-submit، ومفيش راوت بيرجّعها للصفحة دلوقتي (الرد: ' + res.status + '). القسم ده هيفضل كده لحد ما الباك إند يضيف راوت للمالك.'));
        return;
      }
      var list = (res.data && (res.data.subscribers || res.data.items)) || [];
      if (!list.length) { box.appendChild(note('مفيش مشتركين في القايمة.')); return; }
      var count = document.createElement('div');
      count.className = 'ds-follow-count';
      count.textContent = list.length + ' مشترك';
      box.appendChild(count);
      list.forEach(function (s) {
        var r = document.createElement('div');
        r.className = 'ds-follow';
        r.textContent = (s.email || s.address || s) + ' · ' + dateText(s.at || s.created_at || '');
        box.appendChild(r);
      });
    });
  }

  function paintNewsCount() {
    var el = $('ds-news-count');
    if (el) el.textContent = (data.feed || []).length + ' خبر';
  }

  function span(text) { var s = document.createElement('span'); s.textContent = text; return s; }
  function dwellText(ms) {
    var n = Number(ms) || 0;
    if (n < 1000) return '0 ث';
    var sec = Math.round(n / 1000);
    if (sec < 60) return sec + ' ث';
    return Math.round(sec / 60) + ' د';
  }
  function note(text) { var p = document.createElement('p'); p.className = 'cm-note'; p.textContent = text; return p; }

  /* ---------- «النشاط»: the owner's activity panel ----------
     Built on GET /api/owner/activity (credentials included). The panel is drawn
     at once, with dashes, and the answer replaces them: nothing waits on the
     network to appear. A 401/403 is one quiet line, never a broken panel.
     No email address is ever shown: names only, and «زائر» when there is no
     name. Refreshed every 60s while the tab is visible. */
  var ACT = {
    range: 'today',
    data: null,
    timer: 0,
    names: { ai: 'الذكاء الاصطناعي', cyber: 'الأمن السيبراني', tech: 'التكنولوجي' },
    types: {
      comment: { label: 'تعليق', icon: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.2 9.2 0 0 1-3.3-.6L4 20.5l1.3-3.6A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>' },
      reaction: { label: 'تفاعل', icon: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8z"/>' },
      room_post: { label: 'منشور في غرفة', icon: '<path d="M4 4h16v11H8l-4 4z"/>' },
      suggestion: { label: 'اقتراح', icon: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>' }
    }
  };

  function actIcon(type) {
    var t = ACT.types[type] || ACT.types.comment;
    return '<svg class="ds-act-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t.icon + '</svg>';
  }

  function agoText(at) {
    if (!at) return '';
    var t = typeof at === 'number' ? at : Date.parse(at);
    if (isNaN(t)) return '';
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 45) return 'الآن';
    if (s < 90) return 'قبل دقيقة';
    var m = Math.round(s / 60);
    if (m < 60) return 'قبل ' + m + ' دقيقة';
    var h = Math.round(m / 60);
    if (h < 24) return 'قبل ' + h + ' ساعة';
    var d = Math.round(h / 24);
    if (d === 1) return 'أمس';
    if (d < 30) return 'قبل ' + d + ' يوم';
    return dateText(at);
  }

  function shortUrl(u) {
    if (!u) return '';
    try {
      var x = new URL(u, location.href);
      var p = x.pathname.replace(/\/$/, '');
      var tail = p.split('/').filter(Boolean).pop() || x.hostname;
      tail = tail.replace(/[-_]+/g, ' ').replace(/\.(html?|php)$/, '');
      if (tail.length > 46) tail = tail.slice(0, 46) + '…';
      return tail;
    } catch (e) { return String(u).slice(0, 46); }
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function actTotals() {
    var d = ACT.data;
    if (!d || !d.totals) return null;
    return d.totals[ACT.range] || d.totals.today || null;
  }

  function paintActTiles() {
    var box = $('ds-act-tiles');
    if (!box) return;
    var t = actTotals();
    var rows = [
      { k: 'signups', label: 'تسجيلات جديدة' },
      { k: 'comments', label: 'تعليقات' },
      { k: 'reactions', label: 'تفاعلات' },
      { k: 'room_posts', label: 'منشورات الغرف' },
      { k: 'suggestions', label: 'اقتراحات' },
      { k: 'all', label: 'مجموع التفاعلات' }
    ];
    var sum = 0;
    if (t) sum = (t.comments || 0) + (t.reactions || 0) + (t.room_posts || 0) + (t.suggestions || 0);
    box.innerHTML = '';
    rows.forEach(function (r) {
      var v = r.k === 'all' ? sum : (t ? t[r.k] : null);
      var card = el('div', 'ds-act-tile');
      card.appendChild(el('span', 'ds-act-num', v === null || v === undefined ? '—' : String(v)));
      card.appendChild(el('span', 'ds-act-label', r.label));
      box.appendChild(card);
    });
  }

  function paintActLists() {
    var d = ACT.data;
    var su = $('ds-act-signups');
    var it = $('ds-act-interactions');
    if (!su || !it) return;
    su.innerHTML = '';
    it.innerHTML = '';
    if (!d) {
      su.appendChild(el('p', 'ds-act-empty', '…'));
      it.appendChild(el('p', 'ds-act-empty', '…'));
      return;
    }
    var signups = d.latest_signups || [];
    if (!signups.length) su.appendChild(el('p', 'ds-act-empty', 'محدش سجّل في الفترة دي.'));
    signups.slice(0, 8).forEach(function (x) {
      var row = el('div', 'ds-act-row');
      row.appendChild(el('span', 'ds-act-who', (x && x.name) ? x.name : 'زائر'));
      row.appendChild(el('span', 'ds-act-when', agoText(x && x.at)));
      su.appendChild(row);
    });

    var list = d.latest_interactions || [];
    if (!list.length) it.appendChild(el('p', 'ds-act-empty', 'مفيش تفاعلات في الفترة دي.'));
    list.slice(0, 10).forEach(function (x) {
      x = x || {};
      var type = ACT.types[x.type] ? x.type : 'comment';
      var row = el('div', 'ds-act-row ds-act-row--int');
      var ico = el('span', 'ds-act-badge ds-act-badge--' + type);
      ico.innerHTML = actIcon(type);
      ico.setAttribute('title', ACT.types[type].label);
      row.appendChild(ico);
      var mid = el('span', 'ds-act-mid');
      mid.appendChild(el('span', 'ds-act-who', x.name ? x.name : 'زائر'));
      var what;
      if (type === 'room_post' || (!x.story_url && x.room_slug)) {
        what = el('span', 'ds-act-what', ACT.names[x.room_slug] || 'غرفة');
      } else if (x.story_url) {
        what = el('a', 'ds-act-what', shortUrl(x.story_url));
        what.href = x.story_url;
        what.target = '_blank';
        what.rel = 'noopener';
      } else {
        what = el('span', 'ds-act-what', ACT.types[type].label);
      }
      mid.appendChild(what);
      row.appendChild(mid);
      row.appendChild(el('span', 'ds-act-when', agoText(x.at)));
      it.appendChild(row);
    });
  }

  function paintActSessions() {
    var n = $('ds-act-sessions');
    if (!n) return;
    var d = ACT.data;
    var v = d ? d.active_signed_in_sessions_15m : null;
    n.textContent = (v === null || v === undefined) ? '—' : String(v);
  }

  function paintActivity() {
    paintActTiles();
    paintActSessions();
    paintActLists();
  }

  function actLine(text) {
    var p = $('ds-act-line');
    if (!p) return;
    if (!text) { p.hidden = true; p.textContent = ''; return; }
    p.hidden = false;
    p.textContent = text;
  }

  function loadActivity() {
    paintActivity();                 /* drawn first, the answer only fills it */
    api('/api/owner/activity').then(function (res) {
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          actLine('النشاط بيظهر لحساب المالك بس.');
        } else {
          actLine('تعذّر تحديث النشاط دلوقتي. هنجرّب تاني بعد دقيقة.');
        }
        return;
      }
      var d = res.data || {};
      if (d.is_owner === false) { actLine('النشاط بيظهر لحساب المالك بس.'); return; }
      actLine('');
      ACT.data = d;
      paintActivity();
    }).catch(function () {
      actLine('تعذّر تحديث النشاط دلوقتي. هنجرّب تاني بعد دقيقة.');
    });
  }

  function startActivity() {
    loadActivity();
    if (ACT.timer) clearInterval(ACT.timer);
    ACT.timer = setInterval(function () {
      if (document.visibilityState === 'visible') loadActivity();
    }, 60000);
    var tabs = $('ds-act-tabs');
    if (tabs && !tabs.getAttribute('data-wired')) {
      tabs.setAttribute('data-wired', '1');
      tabs.addEventListener('click', function (e) {
        var b = e.target.closest('.ds-act-tab');
        if (!b) return;
        ACT.range = b.getAttribute('data-range') === 'last_7_days' ? 'last_7_days' : 'today';
        Array.prototype.forEach.call(tabs.querySelectorAll('.ds-act-tab'), function (x) {
          var on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        paintActTiles();
      });
    }
  }

  function paintAll() {
    paintStats();
    paintNews();
    paintNewsCount();
    paintMessages();
    paintThread();
    paintCommunity();
  }

  function load() {
    setState('بنجيب بيانات المالك…');
    api('/api/inbox').then(function (res) {
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          lockedEl.hidden = false; setState(''); return;
        }
        throw new Error('http_' + res.status);
      }
      var d = res.data || {};
      if (d.is_owner !== true) {
        lockedEl.hidden = false; setState(''); return;
      }
      isOwner = true;
      bodyEl.hidden = false;
      startActivity();
      data.threads = d.threads || (d.inbox && d.inbox.threads) || [];
      return Promise.all([
        api('/api/notifications').then(function (r) { return r.ok ? r.data : null; }).catch(function () { return null; }),
        api('/api/featured').then(function (r) { return (r.ok && (r.data.items || [])) || []; }).catch(function () { return []; }),
        api('/api/engagement').then(function (r) {
          if (!r.ok) return {};
          var rows = (r.data && (r.data.items || r.data.rows)) || [];
          var map = {};
          rows.forEach(function (x) { if (x && x.id) map[String(x.id)] = x; });
          return map;
        }).catch(function () { return {}; }),
        feed(60).catch(function () { return []; })
      ]).then(function (out) {
        data.notifs = out[0];
        data.featured = out[1];
        data.eng = out[2] || {};
        data.feed = out[3];
        setState('');
        paintAll();
        paintFollowers();
      });
    }).catch(function (e) {
      setState('تعذّر تحميل البيانات (' + (e && e.message ? e.message : 'خطأ') + ').', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
