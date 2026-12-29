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

  /* every write goes through these: a page whose markup is missing one id
     must lose that one line, not the whole dashboard (his red bar, Dec 2026) */
  function txt(id, value) {
    var e = $(id);
    if (e) e.textContent = value;
    return e;
  }

  var lastFail = '';
  function guard(name, fn) {
    try { return fn(); }
    catch (e) {
      lastFail = name + ': ' + (e && e.message ? e.message : 'error');
      if (window.console && console.warn) console.warn('[dashboard] ' + lastFail);
      return null;
    }
  }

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

  /* The token lives in the readable `drr_csrf` cookie (the same one the
     community pages read) and, on some pages, in a <meta name="csrf">. This
     helper only ever looked for a cookie called `csrf`, so every mutating call
     from the dashboard went out without x-csrf and the server refused it with
     «رمز الحماية (x-csrf) ناقص» (his screenshot, Dec 2026). */
  function csrf() {
    if (window.DRR_CSRF) return String(window.DRR_CSRF);
    try {
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta && meta.content) return meta.content;
    } catch (e) {}
    var names = ['drr_csrf', 'csrf', 'csrftoken'];
    for (var i = 0; i < names.length; i++) {
      var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + names[i] + '=([^;]+)'));
      if (m && m[1]) return decodeURIComponent(m[1]);
    }
    return '';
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
    var mutating = !!o.method && o.method !== 'GET';
    if (tok && mutating) headers['x-csrf'] = tok;
    if (mutating && !tok) headers['x-csrf'] = '';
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
  /* ---------- section 1: the quick view, straight from the server --------
     Nothing on this page counts its own numbers. Every tile is one field of
     GET /api/owner/summary; when that route is missing or refuses, the tile
     says «غير متاح» and says why. It never shows a zero it did not receive. */
  var SUMMARY = null;

  function paintSummary() {
    var ok = !!SUMMARY;
    var tiles = document.querySelectorAll('[data-k]');
    Array.prototype.forEach.call(tiles, function (tile) {
      var k = tile.getAttribute('data-k');
      var num = tile.querySelector('.ds-stat-num');
      if (!num) return;
      var v = ok ? SUMMARY[k] : null;
      if (typeof v === 'number' && isFinite(v)) {
        num.textContent = String(v);
        tile.classList.remove('is-na');
      } else {
        num.textContent = 'غير متاح';
        tile.classList.add('is-na');
      }
    });
    txt('ds-sum-src', ok ? 'من السيرفر' : 'مش متاح دلوقتي');
    var msg = $('ds-sum-msg');
    if (msg) {
      if (ok) { msg.hidden = true; msg.textContent = ''; }
      else {
        msg.hidden = false;
        msg.textContent = 'أرقام الملخص مش متاحة دلوقتي: /api/owner/summary مش بيرد على السيرفر (' +
          (SUMMARY_ERR || 'مفيش رد') + '). مفيش رقم هنا محسوب في الصفحة، فمكانه «غير متاح» لحد ما الراوت يشتغل.';
      }
    }
  }

  var SUMMARY_ERR = '';

  /* quiet: this is a live refresh, not the first load. A round that fails
     leaves the last good numbers where they are instead of turning every tile
     back into «غير متاح» for ten seconds and back again. */
  function loadSummary(quiet) {
    return api('/api/owner/summary').then(function (res) {
      if (res.ok && res.data && res.data.ok) {
        SUMMARY = res.data;
        SUMMARY_ERR = '';
      } else {
        if (!(quiet && SUMMARY)) SUMMARY = null;
        SUMMARY_ERR = 'كود ' + res.status;
        if (quiet) liveFailed();
      }
      paintSummary();
    }).catch(function (e) {
      if (!(quiet && SUMMARY)) SUMMARY = null;
      SUMMARY_ERR = (e && e.message) || 'خطأ في الشبكة';
      if (quiet) liveFailed();
      paintSummary();
    });
  }

  /* ---------- section 2: who asked for something ------------------------- */
  var REQ = { rows: [], total: 0, offset: 0, next: null, loading: false, loaded: false, err: '' };

  function reqStatus(st) {
    var s = String(st || '').toLowerCase();
    if (s === 'replied') return { text: 'تم الرد', cls: 'is-replied' };
    if (s === 'new') return { text: 'جديد', cls: 'is-new' };
    return { text: 'غير معروف', cls: '' };
  }

  function reqKind(r) {
    var s = String((r && r.kind) || '').toLowerCase();
    var subj = String((r && r.subject) || '');
    if (s === 'consultation') return 'استشارة';
    if (s === 'follow' || subj.indexOf('متابعة الأخبار') === 0) return 'متابعة الأخبار';
    if (s === 'material' || subj.indexOf('طلب دخول ألبوم') === 0) return 'طلب ألبوم';
    if (s === 'contact') return 'رسالة';
    return 'غير محدد';
  }

  function paintRequests() {
    var body = $('ds-req-body');
    var wrap = $('ds-req-wrap');
    var total = $('ds-req-total');
    var msg = $('ds-req-msg');
    var moreWrap = $('ds-req-more-wrap');
    if (!body || !wrap) return;

    if (REQ.err) {
      wrap.hidden = true;
      if (moreWrap) moreWrap.hidden = true;
      if (total) total.textContent = '';
      if (msg) {
        msg.hidden = false;
        msg.textContent = 'قايمة الطلبات مش متاحة دلوقتي: /api/owner/requests مش بيرد (' + REQ.err +
          '). مفيش قايمة فاضية هنا بتقول «مفيش طلبات» — القايمة مش موجودة، ودي حاجة تانية.';
      }
      return;
    }
    if (msg) { msg.hidden = true; msg.textContent = ''; }

    body.innerHTML = '';
    if (!REQ.rows.length && REQ.loaded) {
      wrap.hidden = false;
      var tr0 = document.createElement('tr');
      var td0 = document.createElement('td');
      td0.colSpan = 7;
      td0.className = 'ds-req-empty';
      td0.textContent = 'مفيش طلبات في القايمة.';
      tr0.appendChild(td0);
      body.appendChild(tr0);
      if (total) total.textContent = '0';
      if (moreWrap) moreWrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    if (total) total.textContent = REQ.total ? (REQ.total + ' طلب') : '';
    REQ.rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var tdName = document.createElement('td');
      tdName.className = 'ds-req-name';
      tdName.appendChild(span(String(r.name || '—')));
      /* the email repeats under the name on a phone, where the column itself
         would push the status and the open button off the screen */
      var mail2 = document.createElement('span');
      mail2.className = 'ds-req-mail2';
      mail2.textContent = String(r.email || '');
      tdName.appendChild(mail2);
      tr.appendChild(tdName);

      var tdMail = document.createElement('td');
      tdMail.className = 'ds-req-mail';
      var a = document.createElement('a');
      a.href = 'mailto:' + String(r.email || '');
      a.textContent = String(r.email || '—');
      a.title = String(r.email || '');
      tdMail.appendChild(a);
      tr.appendChild(tdMail);

      var tdSrv = document.createElement('td');
      tdSrv.className = 'ds-req-srv';
      tdSrv.textContent = String(r.service || '—');
      tr.appendChild(tdSrv);

      var tdKind = document.createElement('td');
      tdKind.className = 'ds-req-kind';
      tdKind.textContent = reqKind(r);
      tr.appendChild(tdKind);

      var tdDate = document.createElement('td');
      tdDate.className = 'ds-req-date';
      tdDate.textContent = r.created_at ? arDate(r.created_at, true) : '—';
      tr.appendChild(tdDate);

      var tdSt = document.createElement('td');
      tdSt.className = 'ds-req-st';
      var chip = document.createElement('span');
      var st = reqStatus(r.status);
      chip.className = 'ds-req-chip ' + st.cls;
      chip.textContent = st.text;
      tdSt.appendChild(chip);
      tr.appendChild(tdSt);

      var tdGo = document.createElement('td');
      tdGo.className = 'ds-req-go';
      var go = document.createElement('button');
      go.type = 'button';
      go.className = 'ds-req-open';
      go.textContent = 'افتح';
      go.addEventListener('click', function () { openConversation(r); });
      tdGo.appendChild(go);
      tr.appendChild(tdGo);

      body.appendChild(tr);
    });
    if (moreWrap) moreWrap.hidden = !REQ.next;
  }

  /* the conversation opens inside the dashboard when its thread is here;
     otherwise it hands over to the inbox on that thread */
  function openConversation(r) {
    var id = String(r.thread_id || '');
    var here = (data.threads || []).filter(function (t) { return String(t.id) === id; })[0];
    if (here) {
      stream = (here.source === 'comment' || here.kind === 'comment') ? 'comment' : 'private';
      openThread = id;
      paintMessages();
      paintThread();
      var sec = $('sec-messages');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (id) window.location.href = 'inbox.html?thread=' + encodeURIComponent(id);
  }

  function loadRequests(more, quiet) {
    if (REQ.loading) return Promise.resolve();
    REQ.loading = true;
    var off = more ? (REQ.next || 0) : 0;
    return api('/api/owner/requests?limit=50&offset=' + off).then(function (res) {
      REQ.loading = false;
      if (!res.ok || !res.data || !res.data.ok) {
        if (quiet && REQ.rows.length) { liveFailed(); return; }
        if (!more) { REQ.rows = []; REQ.total = 0; REQ.next = null; }
        REQ.err = 'كود ' + res.status;
        REQ.loaded = true;
        paintRequests();
        return;
      }
      var d = res.data;
      REQ.err = '';
      REQ.rows = more ? REQ.rows.concat(d.requests || []) : (d.requests || []);
      REQ.total = typeof d.total === 'number' ? d.total : REQ.rows.length;
      REQ.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
      REQ.loaded = true;
      paintRequests();
    }).catch(function (e) {
      REQ.loading = false;
      if (quiet && REQ.rows.length) { liveFailed(); return; }
      if (!more) { REQ.rows = []; REQ.total = 0; REQ.next = null; }
      REQ.err = (e && e.message) || 'خطأ في الشبكة';
      REQ.loaded = true;
      paintRequests();
    });
  }

  function startRequests() {
    var more = $('ds-req-more');
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadRequests(true).then(function () { more.disabled = false; }); });
    }
    paintRequests();
    loadRequests(false);
  }

  /* ---------- the in-page nav ------------------------------------------- */
  function startNav() {
    var nav = $('ds-nav');
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    function on(href) {
      links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === href); });
    }
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      on(a.getAttribute('href'));
    });
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (rows) {
        rows.forEach(function (r) {
          if (r.isIntersecting) on('#' + r.target.id);
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) {
        var sec = document.getElementById(a.getAttribute('href').slice(1));
        if (sec) io.observe(sec);
      });
    }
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

      /* the room this story goes to, chosen before it is published */
      var room = document.createElement('select');
      room.className = 'fc-room';
      room.setAttribute('aria-label', 'الغرفة');
      [['ai', 'الذكاء الاصطناعي'], ['cyber', 'الأمن السيبراني'], ['tech', 'التكنولوجي']].forEach(function (p) {
        var o = document.createElement('option');
        o.value = p[0]; o.textContent = p[1];
        room.appendChild(o);
      });
      room.value = (['ai', 'cyber', 'tech'].indexOf(String(r.sector)) > -1) ? String(r.sector) : 'ai';
      bottom.appendChild(room);

      var publish = document.createElement('button');
      publish.type = 'button';
      publish.className = 'fc-publish';
      publish.textContent = 'انشر في الغرفة';
      publish.addEventListener('click', function () { publishRoom(r, room.value, publish); });
      bottom.appendChild(publish);

      var mark = span('مختار');
      mark.className = 'fc-mark';
      row.appendChild(mark);

      bottom.appendChild(switcher(r.on, function (wanted, cb) { setFeatured(r, wanted, cb, row); }));
      row.appendChild(bottom);
      syncRow(r, row, room, publish, mark);
      box.appendChild(row);
    });
  }

  /* the selected state in one place: the row, the mark, the room picker and the
     publish button all follow r.on, so a click can never leave half the row
     looking chosen (his note, Dec 2026: «مش متحددة») */
  function syncRow(r, row, room, publish, mark) {
    if (row) row.classList.toggle('is-on', !!r.on);
    if (mark) mark.hidden = !r.on;
    if (room) room.hidden = !r.on;
    if (publish) publish.hidden = !r.on;
  }

  function publishRoom(r, roomSlug, btn) {
    if (r.publishing) return;
    r.publishing = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = 'بنشر…';
    /* POST /api/owner/room-post {slug, story_url, title, image?, summary?}
       201 first time, 200 when that story is already in that room (the original
       stays as it is), 401 guest, 403 member. */
    api('/api/owner/room-post', {
      method: 'POST',
      body: {
        slug: roomSlug,
        story_url: r.url || r.id,
        title: String(r.title || '').slice(0, 200),
        image: r.image || undefined,
        country: String(r.country || '').toUpperCase() || undefined,
        summary: String(r.summary || '').slice(0, 2000) || undefined
      }
    })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var dup = res.data && res.data.duplicate === true;
        btn.textContent = dup ? 'موجود في الغرفة ✓' : 'نُشر ✓';
        setState(dup
          ? 'الخبر موجود بالفعل في غرفة ' + roomSlug.toUpperCase() + '، والنسخة الأصلية زي ما هي.'
          : 'الخبر اتنشر في غرفة ' + roomSlug.toUpperCase() + '.', '');
        setTimeout(function () { btn.textContent = old; btn.disabled = false; r.publishing = false; }, 2200);
      })
      .catch(function (e) {
        btn.textContent = old;
        btn.disabled = false;
        r.publishing = false;
        var m = 'النشر ماوصلش للسيرفر.';
        if (e.message === 'not_owner') m = 'الجلسة مش جلسة المالك.';
        else if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
        else if (e.message === 'no_route') m = 'مسار النشر لسه مش موجود على السيرفر.';
        setState(m, 'error');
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
    cb.addEventListener('change', function () {
      /* the choice is painted before the answer, then the answer wins */
      handler(cb.checked, cb);
    });
    return lab;
  }

  function setFeatured(r, wanted, cb, row) {
    if (r.busy) { cb.checked = r.on; return; }
    r.busy = true; cb.disabled = true;
    r.on = wanted;                       /* painted now, corrected by the answer */
    syncRow(r, row,
      row ? row.querySelector('.fc-room') : null,
      row ? row.querySelector('.fc-publish') : null,
      row ? row.querySelector('.fc-mark') : null);
    api('/api/featured', { method: 'POST', body: { id: r.id, on: wanted } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var nowOn = (res.data && typeof res.data.on === 'boolean') ? res.data.on : wanted;
        r.on = nowOn;
        cb.checked = nowOn;
        syncRow(r, row,
          row ? row.querySelector('.fc-room') : null,
          row ? row.querySelector('.fc-publish') : null,
          row ? row.querySelector('.fc-mark') : null);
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
      .then(function () { r.busy = false; cb.disabled = false; });
  }

  function syncFeatured(r, on) {
    var list = data.featured || [];
    var i = -1;
    for (var k = 0; k < list.length; k++) { if (String(list[k].id) === String(r.id)) { i = k; break; } }
    if (on && i < 0) list.unshift({ id: r.id, added_at: Date.now() });
    if (!on && i > -1) list.splice(i, 1);
    data.featured = list;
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

  function loadActivity(quiet) {
    paintActivity();                 /* drawn first, the answer only fills it */
    api('/api/owner/activity').then(function (res) {
      if (!res.ok) {
        if (quiet) { liveFailed(); return; }
        if (res.status === 401 || res.status === 403) {
          actLine('النشاط بيظهر لحساب المالك بس.');
        } else {
          actLine('تعذّر تحديث النشاط دلوقتي — هيجرّب تاني لوحده.');
        }
        return;
      }
      var d = res.data || {};
      if (d.is_owner === false) { actLine('النشاط بيظهر لحساب المالك بس.'); return; }
      actLine('');
      ACT.data = d;
      paintActivity();
    }).catch(function () {
      if (quiet) { liveFailed(); return; }
      actLine('تعذّر تحديث النشاط دلوقتي — هيجرّب تاني لوحده.');
    });
  }

  /* =====================================================================
     المستخدمون — registered people, read from GET /api/owner/users
     {ok,total,limit,offset,next_offset,users:[{email,public_name,created_at,
     last_login_at,login_count,last_seen_at}]}. Dates are epoch ms; the public
     name and the two "last" dates may be null. Search filters what is loaded,
     and «تحميل المزيد» follows next_offset.
     ===================================================================== */
  var USERS = { rows: [], total: 0, offset: 0, next: null, q: '', loading: false, loaded: false, busy: false };

  function arDate(ms, withTime) {
    if (!ms) return '—';
    var d = new Date(Number(ms));
    if (isNaN(d.getTime())) return '—';
    try {
      return d.toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric' })
        + (withTime ? ' · ' + d.toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }) : '');
    } catch (e) { return d.toISOString().slice(0, 10); }
  }

  function usersMsg(text, kind) {
    var el = $('ds-users-msg');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.setAttribute('data-kind', kind || '');
  }

  function loadUsers(more, quiet) {
    if (USERS.loading) return;
    USERS.loading = true;
    var offset = more ? (USERS.next || 0) : 0;
    api('/api/owner/users?limit=50&offset=' + offset)
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var d = res.data || {};
        var list = Array.isArray(d.users) ? d.users : [];
        USERS.rows = more ? USERS.rows.concat(list) : list;
        USERS.total = typeof d.total === 'number' ? d.total : USERS.rows.length;
        USERS.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
        USERS.loaded = true;
        usersMsg('');
        paintUsers();
        txt('ds-stat-users', String(USERS.total));
      })
      .catch(function (e) {
        var m = 'قائمة المستخدمين ماوصلتش.';
        if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
        else if (e.message === 'not_owner') m = 'الجلسة مش جلسة المالك.';
        if (quiet) { liveFailed(); return; }
        usersMsg(m, 'error');
        paintUsers();
      })
      .then(function () { USERS.loading = false; });
  }

  function paintUsers() {
    var body = $('ds-users-body');
    if (!body) return;
    var q = norm(USERS.q);
    var rows = USERS.rows.filter(function (u) {
      if (!q) return true;
      return norm(u.email).indexOf(q) > -1 || norm(u.public_name).indexOf(q) > -1;
    });
    var tot = $('ds-users-total');
    if (tot) tot.textContent = USERS.loaded ? String(USERS.total) : '—';
    var cnt = $('ds-users-count');
    if (cnt) cnt.textContent = q ? (rows.length + ' من ' + USERS.rows.length + ' محمّل') : (USERS.rows.length + ' محمّل');
    body.innerHTML = '';
    if (!rows.length) {
      var tr0 = document.createElement('tr');
      var td0 = document.createElement('td');
      td0.colSpan = 7;
      td0.className = 'ds-users-skel';
      td0.textContent = USERS.loaded ? 'مفيش مستخدمين مطابقين.' : 'بنجهّز القائمة…';
      tr0.appendChild(td0);
      body.appendChild(tr0);
    } else {
      rows.forEach(function (u) {
        var tr = document.createElement('tr');
        var mail = document.createElement('td');
        mail.className = 'ds-u-mail';
        mail.textContent = u.email || '—';
        mail.title = u.email || '';   /* the whole address on hover, the cell stays one line */
        tr.appendChild(mail);
        var nm = document.createElement('td');
        nm.className = 'ds-u-name';
        /* the name opens that person's own page: their profile and their
           logins, comments, reactions, messages and room posts */
        var open = document.createElement('button');
        open.type = 'button';
        open.className = 'ds-u-open';
        open.textContent = u.public_name || u.email || '—';
        open.title = 'افتح نشاط المستخدم';
        open.addEventListener('click', function () { openUser(u); });
        nm.appendChild(open);
        tr.appendChild(nm);
        var c = document.createElement('td');
        c.textContent = arDate(u.created_at);
        tr.appendChild(c);
        var ll = document.createElement('td');
        ll.textContent = arDate(u.last_login_at, true);
        tr.appendChild(ll);
        var lc = document.createElement('td');
        lc.className = 'ds-u-num';
        lc.textContent = (typeof u.login_count === 'number') ? String(u.login_count) : '—';
        tr.appendChild(lc);
        var ls = document.createElement('td');
        ls.textContent = arDate(u.last_seen_at, true);
        tr.appendChild(ls);
        var st = document.createElement('td');
        st.className = 'ds-u-status';
        var blocked = u.status === 'blocked';
        var badge = document.createElement('span');
        badge.textContent = blocked ? 'موقوف' : 'نشط';
        badge.style.cssText = 'display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;' +
          (blocked ? 'background:#fde8e8;color:#a11a1a;border:1px solid #f3b7b7' : 'background:#e8f6ec;color:#146b31;border:1px solid #b7e0c3');
        st.appendChild(badge);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ds-u-block';
        btn.textContent = blocked ? 'رجّع الحساب' : 'إيقاف';
        btn.title = blocked ? 'يرجع الحساب يقدر يدخل تاني' : 'يمنع الحساب من الدخول ويقفل جلسته الحالية';
        btn.style.cssText = 'margin-inline-start:6px;padding:2px 8px;border-radius:8px;font-size:11px;cursor:pointer;' +
          (blocked ? 'border:1px solid #b7e0c3;background:#f3fbf5;color:#146b31' : 'border:1px solid #f3b7b7;background:#fff5f5;color:#a11a1a');
        btn.addEventListener('click', function () { toggleBlock(u, btn); });
        st.appendChild(btn);
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'ds-u-del';
        del.textContent = 'حذف';
        del.title = 'حذف الحساب مع إخفاء الهوية: المحتوى يفضل، والاسم والإيميل بيتشالوا';
        del.style.cssText = 'margin-inline-start:6px;padding:2px 8px;border-radius:8px;font-size:11px;cursor:pointer;border:1px solid #e3d3a8;background:#fffdf3;color:#7a5c12';
        del.addEventListener('click', function () { anonymizeAccount(u, del); });
        st.appendChild(del);
        var pur = document.createElement('button');
        pur.type = 'button';
        pur.className = 'ds-u-purge';
        pur.textContent = 'مسح نهائي';
        pur.title = 'مسح كامل للبيانات من القاعدة، مفيش رجوع';
        pur.style.cssText = 'margin-inline-start:6px;padding:2px 8px;border-radius:8px;font-size:11px;cursor:pointer;border:1px solid #c62828;background:#c62828;color:#fff';
        pur.addEventListener('click', function () { purgeAccount(u, pur); });
        st.appendChild(pur);
        tr.appendChild(st);
        body.appendChild(tr);
      });
    }
    var empty = $('ds-users-empty');
    if (empty) empty.hidden = true;
    var wrap = $('ds-users-more-wrap');
    if (wrap) wrap.hidden = !(USERS.next !== null && USERS.next !== undefined);
  }

  /* block / unblock one account: POST /api/owner/user/block or /unblock.
     Blocking also revokes that person's live sessions on the server, so the
     next request from their open tab is refused. Nothing is deleted. */
  function toggleBlock(u, btn) {
    if (USERS.busy) return;
    var blocking = u.status !== 'blocked';
    var who = u.email || u.public_name || 'الحساب';
    var ask = blocking
      ? ('إيقاف ' + who + '؟ مش هيقدر يدخل الموقع، وجلسته الحالية هتتقفل حالاً. البيانات بتفضل زي ما هي.')
      : ('إرجاع ' + who + '؟ هيقدر يدخل تاني عادي.');
    if (!window.confirm(ask)) return;
    USERS.busy = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api(blocking ? '/api/owner/user/block' : '/api/owner/user/unblock', {
      method: 'POST',
      body: blocking ? { id: u.id, reason: '' } : { id: u.id }
    }).then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) {
        throw new Error((res.data && res.data.error) || ('http_' + res.status));
      }
      u.status = blocking ? 'blocked' : 'active';
      usersMsg(blocking ? ('تم إيقاف ' + who + '.') : ('تم إرجاع ' + who + '.'), 'ok');
      paintUsers();
    }).catch(function (e) {
      var m = 'الإجراء ماتنفذش.';
      if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
      else if (e.message === 'not_owner') m = 'الجلسة مش جلسة المالك.';
      else if (e.message === 'csrf') m = 'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.';
      else if (e.message === 'cannot_block_self') m = 'مش ينفع توقف حسابك انت.';
      else if (e.message === 'cannot_block_owner') m = 'مش ينفع توقف حساب مالك تاني.';
      else if (e.message === 'not_found') m = 'الحساب مش موجود في القاعدة.';
      usersMsg(m, 'error');
      btn.disabled = false;
      btn.textContent = old;
    }).then(function () { USERS.busy = false; });
  }

  /* حذف = إخفاء الهوية: المحتوى يفضل، والهوية تروح. مسح نهائي = إزالة كاملة.
     الاتنين على السيرفر، وكل واحد بيرجّع mode يوضّح اللي حصل. */
  function anonymizeAccount(u, btn) {
    if (USERS.busy) return;
    var who = u.email || u.public_name || 'الحساب';
    var ask = 'حذف حساب ' + who + '؟ (إخفاء الهوية)\n\n'
      + 'الاسم بيبقى «عضو محذوف» والإيميل بيتشال، والجلسات والأكواد بتتمسح، ومش هيقدر يدخل تاني.\n'
      + 'تعليقاته ورسايله بتفضل موجودة لكن من غير اسمه.\n\n'
      + 'لو فيه احتمال إنه يطلب مسح كامل بعد كده، استخدم «مسح نهائي» من الأول.';
    if (!window.confirm(ask)) return;
    USERS.busy = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api('/api/owner/user/anonymize', { method: 'POST', body: { id: u.id } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
        usersMsg('تم حذف ' + who + ' مع إخفاء الهوية — المحتوى فضل، والاسم والإيميل اتشالوا.', 'ok');
        loadUsers(false);
      })
      .catch(function (e) { failDelete(e, btn, old, who); });
  }

  function purgeAccount(u, btn) {
    if (USERS.busy) return;
    var who = u.email || u.public_name || 'الحساب';
    var ask = 'مسح نهائي لحساب ' + who + '؟\n\n'
      + 'ده بيمسح التعليقات ورسايل الغرف والمحادثات والاقتراحات وسجل الحساب كله من القاعدة.\n'
      + 'مفيش رجوع بعد كده.';
    if (!window.confirm(ask)) return;
    var typed = window.prompt('اكتب «مسح نهائي» للتأكيد');
    if (!typed || typed.trim() !== 'مسح نهائي') { usersMsg('المسح النهائي اتلغى — مفيش حاجة اتغيرت.', 'error'); return; }
    USERS.busy = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api('/api/owner/user/purge', { method: 'POST', body: { id: u.id, confirm: 'delete_everything' } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
        usersMsg('تم المسح النهائي لحساب ' + who + ' — البيانات اتشالت من القاعدة.', 'ok');
        loadUsers(false);
      })
      .catch(function (e) { failDelete(e, btn, old, who); });
  }

  function failDelete(e, btn, old, who) {
    var m = 'الإجراء ماتنفذش.';
    if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
    else if (e.message === 'not_owner') m = 'الجلسة مش جلسة المالك.';
    else if (e.message === 'csrf') m = 'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.';
    else if (e.message === 'cannot_delete_self') m = 'مش ينفع تحذف حسابك انت.';
    else if (e.message === 'cannot_delete_owner') m = 'مش ينفع تحذف حساب مالك تاني.';
    else if (e.message === 'confirm_required') m = 'التأكيد ناقص — مفيش حاجة اتغيرت.';
    else if (e.message === 'not_found') m = 'الحساب مش موجود في القاعدة.';
    usersMsg(m, 'error');
    btn.disabled = false;
    btn.textContent = old;
    USERS.busy = false;
  }

  /* ---------- طابور الأخبار ------------------------------------------------
     GET /api/owner/news-queue -> {status, counts:{pending,published}, items:[]}
     POST /api/owner/news-queue/publish {id} -> ينشر الخبر في غرفة قسمه */
  var SECTOR_AR = { ai: 'الذكاء الاصطناعي', cyber: 'الأمن السيبراني', tech: 'التكنولوجيا' };
  function hasArabic(text) { return /[\u0600-\u06FF]/.test(String(text || '')); }
  /* العنوان لازم عربي: لو العنوان الأصلي مش عربي، العربي يبقى هو العنوان
     والأصلي ينزل سطر تحته — نفس قاعدة كارت الخبر في الموقع */
  function headingOf(it) {
    var titleAr = hasArabic(it.title);
    var sumAr = hasArabic(it.summary);
    var head = titleAr ? it.title : (sumAr ? it.summary : it.title);
    var second = titleAr ? (it.summary || '') : (sumAr ? it.title : (it.summary || ''));
    return { head: head || '', second: second || '', headAr: hasArabic(head) };
  }

  function newsMsg(text, kind) {
    var el = $('ds-news-msg');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    if (kind) el.setAttribute('data-kind', kind); else el.removeAttribute('data-kind');
  }

  function paintNewsQueue(d) {
    var host = $('ds-news-list');
    /* its own id: the publish section already owns ds-news-count, and two
       elements with one id leave one of the two counts blank (Dec 2026) */
    var cnt = $('ds-queue-count');
    var items = (d && d.items) || [];
    if (cnt) {
      var c = (d && d.counts) || {};
      cnt.textContent = (c.pending || 0) + ' مستني · ' + (c.published || 0) + ' اتنشر';
    }
    if (!host) return;
    host.textContent = '';
    if (!items.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = 'الطابور فاضي دلوقتي.';
      host.appendChild(p0);
      return;
    }
    items.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'ds-news-row';
      row.style.cssText = 'display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.06)';
      var main = document.createElement('div');
      main.style.cssText = 'flex:1;min-width:0';
      var hd = headingOf(it);
      var t = document.createElement('a');
      t.href = it.url || '#';
      t.target = '_blank';
      t.rel = 'noopener';
      t.textContent = hd.head || '—';
      t.setAttribute('dir', hd.headAr ? 'rtl' : 'ltr');
      t.style.cssText = 'display:block;font-weight:600;font-size:13.5px;line-height:1.5;color:inherit;text-decoration:none';
      main.appendChild(t);
      if (hd.second) {
        var sub = document.createElement('div');
        sub.textContent = hd.second;
        sub.setAttribute('dir', hasArabic(hd.second) ? 'rtl' : 'ltr');
        sub.style.cssText = 'font-size:12px;color:#555;line-height:1.6;margin-top:3px';
        main.appendChild(sub);
      }
      var meta = document.createElement('div');
      meta.style.cssText = 'font-size:11.5px;color:#777;margin-top:4px;display:flex;gap:8px;flex-wrap:wrap';
      var bits = [];
      bits.push(SECTOR_AR[it.sector] || it.sector || '—');
      if (it.source) bits.push(it.source);
      if (it.importance) bits.push('أهمية ' + arNo(it.importance));
      if (it.published_at) bits.push(arDate(it.published_at, true));
      meta.textContent = bits.join(' · ');
      main.appendChild(meta);
      row.appendChild(main);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cm-btn';
      btn.textContent = 'انشر';
      btn.style.cssText = 'padding:6px 14px;border-radius:9px;white-space:nowrap';
      btn.addEventListener('click', function () { publishNews(it, btn); });
      row.appendChild(btn);
      host.appendChild(row);
    });
  }

  function loadNewsQueue() {
    return api('/api/owner/news-queue?limit=60').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      paintNewsQueue(res.data);
    }).catch(function (e) {
      var host = $('ds-news-list');
      if (host) {
        host.textContent = '';
        var p = document.createElement('p');
        p.className = 'cm-note';
        p.textContent = 'الطابور مش متاح دلوقتي (' + (e.message === 'session_invalid' ? 'الجلسة انتهت' : e.message === 'not_owner' ? 'الجلسة مش جلسة مالك' : e.message) + ').';
        host.appendChild(p);
      }
    });
  }

  function publishNews(it, btn) {
    if (btn.disabled) return;
    var where = SECTOR_AR[it.sector] || 'غرفة القسم';
    if (!window.confirm('انشر «' + (it.title || 'الخبر') + '» في ' + where + '؟')) return;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api('/api/owner/news-queue/publish', { method: 'POST', body: { id: it.id } }).then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      var slug = res.data && res.data.published && res.data.published.room ? res.data.published.room.slug : '';
      newsMsg('اتنشر في ' + (SECTOR_AR[slug] || where) + '.', 'ok');
      loadNewsQueue();
    }).catch(function (e) {
      var m = 'مانشرش.';
      if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
      else if (e.message === 'not_owner') m = 'الجلسة مش جلسة مالك.';
      else if (e.message === 'csrf') m = 'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة.';
      else if (e.message === 'already_published') m = 'الخبر ده اتنشر خلاص.';
      else if (e.message === 'story_already_published') m = 'الخبر موجود في الغرفة بالفعل.';
      newsMsg(m, 'error');
      btn.disabled = false;
      btn.textContent = old;
    });
  }

  function startNewsQueue() {
    loadNewsQueue();
  }

  /* ---------- the four hero numbers --------------------------------------
     GET /api/site-stats is public and returns exactly {years, trainees,
     programs, conferences, trainees_growing}; POST /api/owner/site-stats is
     owner + CSRF and writes an owner_audit row like every other action. */
  function statsMsg(text, kind) {
    var el = $('ds-stats-msg');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    if (kind) el.setAttribute('data-kind', kind); else el.removeAttribute('data-kind');
  }

  function fillStats(d) {
    if (!d) return;
    var set = function (id, v) { var el = $(id); if (el) el.value = String(v); };
    set('ds-stat-years', d.years);
    set('ds-stat-trainees', d.trainees);
    set('ds-stat-programs', d.programs);
    set('ds-stat-conferences', d.conferences);
    var g = $('ds-stat-growing');
    if (g) g.checked = d.trainees_growing === true;
    var st = $('ds-stats-state');
    if (st) st.textContent = 'محفوظة على السيرفر';
  }

  function loadSiteStats() {
    return api('/api/site-stats').then(function (res) {
      if (!res.ok || !res.data || res.data.ok === false) throw new Error('http_' + res.status);
      fillStats(res.data);
    }).catch(function () {
      var st = $('ds-stats-state');
      if (st) st.textContent = 'مش قادر أقرأ الأرقام دلوقتي';
    });
  }

  function saveSiteStats() {
    var btn = $('ds-stats-save');
    var val = function (id) { var el = $(id); return el ? Number(String(el.value).replace(/[^0-9]/g, '')) : NaN; };
    var body = {
      years: val('ds-stat-years'),
      trainees: val('ds-stat-trainees'),
      programs: val('ds-stat-programs'),
      conferences: val('ds-stat-conferences'),
      trainees_growing: !!($('ds-stat-growing') && $('ds-stat-growing').checked)
    };
    if ([body.years, body.trainees, body.programs, body.conferences].some(function (n) { return !isFinite(n); })) {
      statsMsg('في رقم ناقص أو مش صح — كل الأرقام لازم تكون أعداد صحيحة.', 'error');
      return;
    }
    if (btn) btn.disabled = true;
    statsMsg('بنحفظ…');
    api('/api/owner/site-stats', { method: 'POST', body: body }).then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      fillStats(res.data);
      statsMsg('اتحفظت. الموقع هياخد الأرقام الجديدة خلال دقيقة.', 'ok');
    }).catch(function (e) {
      var m = 'ماتحفظتش.';
      if (e.message === 'session_invalid') m = 'الجلسة انتهت، سجّل الدخول تاني.';
      else if (e.message === 'not_owner') m = 'الجلسة مش جلسة مالك.';
      else if (e.message === 'csrf') m = 'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.';
      else if (e.message === 'bad_number') m = 'في رقم مش صح — كل الأرقام لازم تكون أعداد صحيحة موجبة.';
      statsMsg(m, 'error');
    }).then(function () { if (btn) btn.disabled = false; });
  }

  function startSiteStats() {
    loadSiteStats();
    var btn = $('ds-stats-save');
    if (btn && btn.getAttribute('data-wired') !== '1') {
      btn.setAttribute('data-wired', '1');
      btn.addEventListener('click', saveSiteStats);
    }
  }

  /* ---------- who did what ------------------------------------------------
     GET /api/owner/audit -> {me:{no,email}, owners:[{no,email}], audit:[{at,
     owner_no,email,action,target_type,target_id,target_label,detail}]}.
     The number is identity, not rank: the three owners have the same powers
     and the number is how the other two know which of them acted. */
  var AUDIT = { rows: [], me: null, owners: [], loaded: false };

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function arNo(n) {
    return String(n == null ? '' : n).split('').map(function (ch) {
      return /[0-9]/.test(ch) ? AR_DIGITS[Number(ch)] : ch;
    }).join('');
  }
  var ACT_LABEL = {
    block: 'إيقاف حساب',
    unblock: 'إرجاع حساب',
    anonymize: 'حذف بإخفاء الهوية',
    purge: 'مسح نهائي',
    comment_delete: 'مسح تعليق',
    room_message_delete: 'مسح رسالة غرفة',
    inquiry_meta_save: 'حفظ تصنيفات',
    site_stats_save: 'تعديل أرقام الصفحة',
    news_publish_manual: 'نشر خبر يدوي',
    news_publish_auto: 'نشر خبر تلقائي'
  };

  function loadAudit() {
    return api('/api/owner/audit?limit=40').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      AUDIT.rows = Array.isArray(res.data.audit) ? res.data.audit : [];
      AUDIT.me = res.data.me || null;
      AUDIT.owners = Array.isArray(res.data.owners) ? res.data.owners : [];
      AUDIT.loaded = true;
      paintAudit();
    }).catch(function (e) {
      var host = $('ds-audit-list');
      if (host) {
        host.textContent = '';
        var p = document.createElement('p');
        p.className = 'cm-note';
        p.textContent = 'سجل التصرفات مش متاح دلوقتي (' + (e.message === 'session_invalid' ? 'الجلسة انتهت' : e.message === 'not_owner' ? 'الجلسة مش جلسة مالك' : e.message) + ').';
        host.appendChild(p);
      }
    });
  }

  function paintAudit() {
    var me = $('ds-audit-me');
    if (me) me.textContent = AUDIT.me && AUDIT.me.no ? ('إنت مالك ' + arNo(AUDIT.me.no)) : '';
    var host = $('ds-audit-list');
    if (!host) return;
    host.textContent = '';
    if (!AUDIT.rows.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = 'مفيش تصرفات مسجّلة لسه.';
      host.appendChild(p0);
      return;
    }
    AUDIT.rows.forEach(function (a) {
      var row = document.createElement('div');
      row.className = 'ds-audit-row';
      row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:baseline;padding:7px 0;border-bottom:1px solid rgba(0,0,0,.06);font-size:12.5px';
      var who = document.createElement('b');
      who.textContent = a.owner_no ? ('مالك ' + arNo(a.owner_no)) : 'تلقائي';
      who.style.cssText = 'color:#0f5132;white-space:nowrap';
      who.title = a.email || '';
      row.appendChild(who);
      var act = document.createElement('span');
      act.textContent = ACT_LABEL[a.action] || a.action || '—';
      row.appendChild(act);
      var what = document.createElement('span');
      what.style.cssText = 'color:#555;word-break:break-word';
      what.textContent = a.target_label || a.target_id || a.target_type || '';
      row.appendChild(what);
      var when = document.createElement('span');
      when.style.cssText = 'margin-inline-start:auto;color:#888;white-space:nowrap';
      when.textContent = arDate(a.at, true);
      row.appendChild(when);
      host.appendChild(row);
    });
  }

  function startAudit() {
    paintAudit();
    loadAudit();
  }

  function startUsers() {
    var q = $('ds-users-q');
    var more = $('ds-users-more');
    if (q && q.getAttribute('data-wired') !== '1') {
      q.setAttribute('data-wired', '1');
      var t = 0;
      q.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { USERS.q = q.value || ''; paintUsers(); }, 220);
      });
    }
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadUsers(true); setTimeout(function () { more.disabled = false; }, 600); });
    }
    paintUsers();
    loadUsers(false);
  }

  function startActivity() {
    loadActivity();
    /* its refresh clock lives in the live loop further down (every 30s while
       the tab is on screen): one clock for the whole page, not two */
    if (ACT.timer) { clearInterval(ACT.timer); ACT.timer = 0; }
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


  /* ---------- who is online right now ------------------------------------
     GET /api/owner/online -> {ok,total,limit,offset,next_offset,users:[{id,
     public_name,email,last_seen_at}]}. A visitor counts as online when their
     own ping landed in the last 90 seconds; the page never guesses. */
  var ONLINE = { rows: [], total: 0, next: null, loading: false, err: '' };

  function paintOnline() {
    var list = $('ds-online-list');
    var msg = $('ds-online-msg');
    var total = $('ds-online-total');
    var more = $('ds-online-more-wrap');
    if (!list) return;
    list.textContent = '';
    if (ONLINE.err) {
      if (msg) { msg.hidden = false; msg.textContent = 'قايمة الموجودين مش متاحة دلوقتي: /api/owner/online مش بيرد (' + ONLINE.err + ').'; }
      if (total) total.textContent = 'غير متاح';
      if (more) more.hidden = true;
      return;
    }
    if (msg) { msg.hidden = true; msg.textContent = ''; }
    if (total) total.textContent = typeof ONLINE.total === 'number' ? (ONLINE.total + ' متصل') : '';
    if (!ONLINE.rows.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = 'مفيش حد متصل دلوقتي.';
      list.appendChild(p0);
    }
    ONLINE.rows.forEach(function (u) {
      var row = document.createElement('div');
      row.className = 'ds-online-row';
      var dot = document.createElement('span');
      dot.className = 'ds-online-dot';
      row.appendChild(dot);
      var nm = document.createElement('b');
      nm.className = 'ds-online-name';
      nm.textContent = String(u.public_name || u.email || 'زائر');
      row.appendChild(nm);
      var when = document.createElement('span');
      when.className = 'ds-online-when';
      when.textContent = u.last_seen_at ? arDate(u.last_seen_at, true) : '';
      row.appendChild(when);
      list.appendChild(row);
    });
    if (more) more.hidden = !ONLINE.next;
  }

  function loadOnline(more, quiet) {
    if (ONLINE.loading) return Promise.resolve();
    ONLINE.loading = true;
    var off = more ? (ONLINE.next || 0) : 0;
    return api('/api/owner/online?limit=50&offset=' + off).then(function (res) {
      ONLINE.loading = false;
      if (!res.ok || !res.data || res.data.ok === false) {
        if (quiet && ONLINE.rows.length) { liveFailed(); return; }
        if (!more) { ONLINE.rows = []; ONLINE.total = 0; ONLINE.next = null; }
        ONLINE.err = 'كود ' + res.status;
        paintOnline();
        return;
      }
      var d = res.data;
      ONLINE.err = '';
      ONLINE.rows = more ? ONLINE.rows.concat(d.users || []) : (d.users || []);
      ONLINE.total = typeof d.total === 'number' ? d.total : ONLINE.rows.length;
      ONLINE.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
      paintOnline();
    }).catch(function (e) {
      ONLINE.loading = false;
      if (quiet && ONLINE.rows.length) { liveFailed(); return; }
      ONLINE.err = (e && e.message) || 'خطأ في الشبكة';
      paintOnline();
    });
  }

  function startOnline() {
    var more = $('ds-online-more');
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadOnline(true).then(function () { more.disabled = false; }); });
    }
    paintOnline();
    loadOnline(false);
  }

  /* ---------- one user, in full ------------------------------------------
     GET /api/owner/user?id=…&section=logins|comments|reactions|messages|
     room_posts&limit=50&offset=0. The row carries an id; the email is only a
     fallback the backend accepts, never the thing we put in the URL. */
  var USER = { row: null, section: 'logins', rows: [], total: 0, next: null, loading: false, err: '' };
  /* what each section actually contains, said plainly: the login tab is kept
     sessions only, and the reaction log is the first stored reaction per story
     plus the current type, not every emoji switch */
  var USER_SECTIONS = [
    ['logins', 'الجلسات', 'الجلسات المحفوظة بس (وقت آخر ظهور، الانتهاء، الإلغاء).'],
    ['comments', 'التعليقات', ''],
    ['reactions', 'التفاعلات', 'أول تفاعل محفوظ على كل خبر + النوع الحالي، مش كل تغيير إيموجي.'],
    ['messages', 'الرسايل', ''],
    ['room_posts', 'بوستات الغرف', '']
  ];

  function paintUser() {
    var box = $('ds-user');
    if (!box) return;
    if (!USER.row) { box.hidden = true; return; }
    box.hidden = false;
    txt('ds-user-name', String(USER.row.public_name || USER.row.email || 'مستخدم'));
    txt('ds-user-meta', [USER.row.email, USER.row.created_at ? ('سجّل في ' + arDate(USER.row.created_at, false)) : '',
                         USER.row.login_count != null ? (USER.row.login_count + ' دخول') : ''].filter(Boolean).join(' · '));
    var tabs = $('ds-user-tabs');
    if (tabs) {
      tabs.textContent = '';
      USER_SECTIONS.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ds-user-tab' + (USER.section === pair[0] ? ' is-on' : '');
        b.textContent = pair[1];
        b.addEventListener('click', function () {
          if (USER.section === pair[0]) return;
          USER.section = pair[0]; USER.rows = []; USER.next = null; USER.err = '';
          paintUser(); loadUserSection(false);
        });
        tabs.appendChild(b);
      });
    }
    var secNote = $('ds-user-secnote');
    if (secNote) {
      var cur = USER_SECTIONS.filter(function (x) { return x[0] === USER.section; })[0];
      secNote.textContent = cur && cur[2] ? cur[2] : '';
      secNote.hidden = !(cur && cur[2]);
    }
    var list = $('ds-user-list');
    var msg = $('ds-user-msg');
    if (list) {
      list.textContent = '';
      if (USER.err) {
        if (msg) { msg.hidden = false; msg.textContent = 'القسم ده مش متاح دلوقتي (' + USER.err + ').'; }
      } else {
        if (msg) { msg.hidden = true; msg.textContent = ''; }
        if (!USER.rows.length) {
          var p0 = document.createElement('p');
          p0.className = 'cm-note';
          p0.textContent = 'مفيش حاجة في القسم ده.';
          list.appendChild(p0);
        }
        USER.rows.forEach(function (it) {
          var r = document.createElement('div');
          r.className = 'ds-user-item';
          var main = document.createElement('b');
          var label = it.story_title || it.subject || it.title || it.body || it.what || '';
          if (USER.section === 'reactions') {
            label = (it.story_title || it.story_url || '') + (it.current_type ? (' · ' + it.current_type) : '');
          } else if (USER.section === 'room_posts') {
            label = (it.slug ? ('[' + it.slug + '] ') : '') + (it.story_title || it.body || '');
          } else if (USER.section === 'messages') {
            label = (it.dir === 'out' ? '→ ' : '← ') + (it.subject || '') + (it.body ? (' · ' + it.body) : '');
          }
          main.textContent = String(label || 'حدث').slice(0, 160);
          r.appendChild(main);
          var when = document.createElement('span');
          when.className = 'ds-user-when';
          when.textContent = it.at ? arDate(it.at, true) : (it.created_at ? arDate(it.created_at, true) : '');
          r.appendChild(when);
          list.appendChild(r);
        });
      }
    }
    var moreWrap = $('ds-user-more-wrap');
    if (moreWrap) moreWrap.hidden = !USER.next;
  }

  function loadUserSection(more) {
    if (!USER.row || USER.loading) return Promise.resolve();
    USER.loading = true;
    var off = more ? (USER.next || 0) : 0;
    var key = USER.row.id ? ('id=' + encodeURIComponent(USER.row.id)) : ('email=' + encodeURIComponent(USER.row.email || ''));
    return api('/api/owner/user?' + key + '&section=' + encodeURIComponent(USER.section) + '&limit=50&offset=' + off)
      .then(function (res) {
        USER.loading = false;
        if (!res.ok || !res.data || res.data.ok === false) {
          if (!more) { USER.rows = []; USER.next = null; }
          USER.err = 'كود ' + res.status;
          paintUser();
          return;
        }
        var d = res.data;
        USER.err = '';
        USER.rows = more ? USER.rows.concat(d.items || []) : (d.items || []);
        USER.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
        paintUser();
      }).catch(function (e) {
        USER.loading = false;
        USER.err = (e && e.message) || 'خطأ في الشبكة';
        paintUser();
      });
  }

  function openUser(row) {
    USER = { row: row, section: 'logins', rows: [], total: 0, next: null, loading: false, err: '' };
    paintUser();
    loadUserSection(false);
    var box = $('ds-user');
    if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function startUserDetail() {
    var close = $('ds-user-close');
    if (close && close.getAttribute('data-wired') !== '1') {
      close.setAttribute('data-wired', '1');
      close.addEventListener('click', function () { USER.row = null; paintUser(); });
    }
    var more = $('ds-user-more');
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadUserSection(true).then(function () { more.disabled = false; }); });
    }
  }

  /* ---------- the page keeps itself current ------------------------------
     He watched a visitor land and still had to reload the page to see them
     (Dec 2026). While the tab is on screen the dashboard asks the same routes
     again every ten seconds and paints the answer where it stands: who is on
     the site, the numbers at the top, the requests table. Every third round
     it also brings the users list and the activity, which move slower.
     Nothing reloads, nothing scrolls: the painters only rewrite their own
     boxes. A list he paged through keeps its pages (a refresh of the first
     page would throw them away), a search he typed stays applied, and the
     activity tab he picked stays picked. A hidden tab stops the clock, and
     coming back to it refreshes at once instead of waiting out the interval. */
  var LIVE = { timer: 0, every: 10000, busy: false, at: 0, ticks: 0, el: null, wired: false, fail: false };

  /* a round where a route did not answer: the stamp keeps the last time the
     page really was current instead of claiming a refresh that never landed */
  function liveFailed() { LIVE.fail = true; }

  function liveStamp() {
    try {
      if (!LIVE.el) {
        var total = $('ds-online-total');
        if (!total || !total.parentNode) return;
        LIVE.el = document.createElement('span');
        LIVE.el.id = 'ds-live-at';
        LIVE.el.className = 'ds-src ds-live';
        LIVE.el.title = 'الصفحة بتسأل السيرفر كل ١٠ ثواني وهي مفتوحة قدامك، وبتقف لما التاب يتخبّى.';
        total.parentNode.insertBefore(LIVE.el, total);   /* the count keeps the far edge */
      }
      var t = LIVE.at ? new Date(LIVE.at) : null;
      var clock = '';
      if (t) {
        try {
          clock = t.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        } catch (e) { clock = String(t.getHours()) + ':' + ('0' + t.getMinutes()).slice(-2); }
      }
      /* a phone head has room for one short line: the long wording is for the
         screens that can hold it, the time itself is on both */
      var wide = (window.innerWidth || 900) >= 560;
      LIVE.el.textContent = !t ? 'بيتحدّث لوحده'
        : (wide ? ('بيتحدّث لوحده · آخر تحديث ' + clock) : ('آخر تحديث ' + clock.slice(0, 5)));
    } catch (e) {}
  }

  function liveTick() {
    if (!isOwner || LIVE.busy) return;
    if (document.visibilityState === 'hidden') return;
    LIVE.busy = true;
    LIVE.fail = false;
    LIVE.ticks += 1;
    /* a request that never answers must not jam the clock: the next round
       starts anyway, and the one in flight is simply ignored when it lands */
    var watch = setTimeout(function () { LIVE.busy = false; }, 20000);
    var slow = LIVE.ticks % 3 === 1;      /* the first round and every 30s */
    var jobs = [
      function () { return ONLINE.rows.length <= 50 ? loadOnline(false, true) : null; },
      function () { return loadSummary(true); },
      function () { return REQ.rows.length <= 50 ? loadRequests(false, true) : null; }
    ];
    if (slow) {
      jobs.push(function () { return (USERS.loaded && USERS.rows.length <= 50) ? loadUsers(false, true) : null; });
      jobs.push(function () { return loadActivity(true); });
    }
    var running = jobs.map(function (job) {
      try { return Promise.resolve(job()); }
      catch (e) { return Promise.resolve(null); }
    });
    Promise.all(running).then(function () {
      clearTimeout(watch);
      LIVE.busy = false;
      if (!LIVE.fail) { LIVE.at = Date.now(); liveStamp(); }
    }, function () {
      clearTimeout(watch);
      LIVE.busy = false;
    });
  }

  function liveStop() {
    if (LIVE.timer) { clearInterval(LIVE.timer); LIVE.timer = 0; }
  }

  function liveStart() {
    liveStop();
    if (!isOwner) return;
    LIVE.timer = setInterval(liveTick, LIVE.every);
    if (LIVE.wired) return;
    LIVE.wired = true;
    document.addEventListener('visibilitychange', function () {
      if (!isOwner) return;
      if (document.visibilityState === 'hidden') { liveStop(); return; }
      liveStart();
      liveTick();                        /* back on screen: current at once */
    });
  }

  function startLive() {
    LIVE.at = Date.now();                /* the first loads have just landed */
    liveStamp();
    liveStart();
  }

  function paintAll() {
    /* one broken section must not blank the others: each painter reports its
       own failure and the rest keep working */
    guard('quick view', paintSummary);
    guard('news', paintNews);
    guard('news count', paintNewsCount);
    guard('messages', paintMessages);
    guard('thread', paintThread);
    guard('community', paintCommunity);
  }

  /* ---------- the way in: the server names the owner, or the page stays shut --
     The body is hidden in the markup, so nothing renders before this check. The
     session route carries is_owner; when that route is not answering at all, the
     owner route is the second, independent answer (200 = the owner, nothing
     else). No /api/owner/* data call is made for anyone the server does not
     name, so a typed address lands on one plain line and an empty page. */
  var SHUT = 'الصفحة دي مش متاحة.';

  function locked(text) {
    if (bodyEl) bodyEl.hidden = true;
    if (lockedEl) {
      lockedEl.hidden = false;
      var p = lockedEl.querySelector('p');
      if (p && text) p.textContent = text;
    }
    /* the page header goes with the body: what is left is the plain line */
    var hero = document.querySelector('.cm-hero');
    if (hero) hero.hidden = true;
    setState('');
  }

  function start(d) {
    isOwner = true;
    bodyEl.hidden = false;
    guard('activity', startActivity);
    guard('users', startUsers);
    guard('nav', startNav);
    guard('summary', loadSummary);
    guard('requests', startRequests);
    guard('online', startOnline);
    guard('audit', startAudit);
    guard('site stats', startSiteStats);
    guard('news queue', startNewsQueue);
    guard('user detail', startUserDetail);
    guard('live', startLive);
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
      guard('followers', paintFollowers);
    });
  }

  function load() {
    setState('بنتأكد من صلاحية الدخول…');
    api('/api/inbox').then(function (res) {
      if (res.status === 200) {
        var d = res.data || {};
        /* the session route answered: its word is the answer, yes or no */
        if (d.is_owner === true) return start(d);
        locked(SHUT);
        return null;
      }
      if (res.status === 401 || res.status === 403) { locked(SHUT); return null; }
      /* the session route is down: ask the owner route, which is 200 for the
         owner only, and start nothing when it does not say yes */
      return api('/api/owner/summary').then(function (r) {
        if (r.ok && !(r.data && r.data.ok === false)) return start({});
        locked(SHUT);
        return null;
      });
    }).catch(function (e) {
      /* already past the door and something later failed: keep the dashboard and
         say what broke. Never reached the door: the page stays shut. */
      if (!isOwner) { locked(SHUT); return; }
      /* say what actually failed: a status, a code, or the stage name — never a
         bare TypeError from a missing element */
      var why = '';
      if (e && e.status) why = 'كود ' + e.status;
      else if (e && e.message && /^http_/.test(e.message)) why = 'كود ' + e.message.slice(5);
      else if (e && e.message) why = e.message;
      else why = 'خطأ غير معروف';
      if (lastFail) why += ' · ' + lastFail;
      setState('تعذّر تحميل جزء من بيانات اللوحة (' + why + '). باقي الأقسام شغالة، وأي رقم ناقص مكتوب جنبه «غير متاح».', 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
