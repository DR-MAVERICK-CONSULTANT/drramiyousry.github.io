/* ===== نشر الخبر في الكوميونتي — من الخبر نفسه =========================
   His note (Dec 2026): the dashboard is one place to publish, but when he is
   reading the news he wants the button on the story in front of him.

   The control only ever appears for the owner, but that is not what protects
   it: the publish route (`POST /api/owner/room-post`, x-csrf) is the thing that
   checks the session and answers 401 for a guest and 403 for a member. Hiding
   the button is a courtesy, not the permission.

   Both routes stay: the dashboard's «نشر في الغرف» section, and this one. */
(function () {
  'use strict';
  var isOwner = false;
  var wired = 0;

  function lang() { return (document.documentElement.getAttribute('lang') || 'ar').slice(0, 2); }
  function t(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }
  function csrf() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
      if (m) return decodeURIComponent(m[1]);
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta) return meta.content;
    } catch (e) {}
    return '';
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function titleOf(card) {
    var h = card.querySelector('.ncc-title, .ncc-h, .tn-title, h3, .cm-item-title');
    return h ? h.textContent.trim().slice(0, 200) : '';
  }
  function urlOf(card) {
    /* the card itself can be the link (the weekly list), or carry one */
    var u = '';
    if (card.tagName === 'A' && card.getAttribute('href')) u = card.getAttribute('href');
    if (!u) {
      var hit = card.querySelector('.ncc-hit') || card.querySelector('a[href]');
      u = hit ? hit.getAttribute('href') : '';
    }
    return /^https?:\/\//i.test(u) ? u : '';
  }
  function imgOf(card) {
    var i = card.querySelector('img');
    return i && /^https?:\/\//i.test(i.src) ? i.src : '';
  }


  /* ---------- "where does it go?" ---------------------------------------
     His words (Dec 2026): tap publish, and a prompt asks whether it goes to
     AI, Cyber Security or Technology — three choices, then it publishes, with
     no room chosen for him. The rooms come from the community's own list
     (/api/rooms), not from a hardcoded table; if that list cannot be read we
     say so and publish nothing rather than guessing a room. */
  var ROOMS = null;          /* null = not asked yet, [] = asked and empty */
  var picker = null, pickerFor = null;

  function roomName(r) {
    var l = lang();
    return (l === 'ar' ? (r.title_ar || r.title_en) : (r.title_en || r.title_ar)) || r.slug || '';
  }
  function loadRooms() {
    if (ROOMS !== null) return Promise.resolve(ROOMS);
    return fetch('/api/rooms', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var list = (d && (d.rooms || d.items)) || [];
        ROOMS = list.filter(function (x) { return x && x.slug; });
        return ROOMS;
      })
      .catch(function () { ROOMS = []; return ROOMS; });
  }

  function closePicker() {
    if (picker) picker.hidden = true;
    pickerFor = null;
  }

  function buildPicker() {
    var wrap = el('div', 'op-pick');
    wrap.hidden = true;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    var card = el('div', 'op-pick-card');
    var h = el('b', 'op-pick-title', t('Where does it go?', 'تنشر فين؟', 'Où publier ?'));
    card.appendChild(h);
    var list = el('div', 'op-pick-list');
    card.appendChild(list);
    var cancel = el('button', 'op-pick-cancel', t('Cancel', 'إلغاء', 'Annuler'));
    cancel.type = 'button';
    cancel.addEventListener('click', closePicker);
    card.appendChild(cancel);
    wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closePicker(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && picker && !picker.hidden) closePicker(); });
    document.body.appendChild(wrap);
    return wrap;
  }

  function ask(cardEl, btn) {
    if (!picker) picker = buildPicker();
    pickerFor = { card: cardEl, btn: btn };
    var list = picker.querySelector('.op-pick-list');
    list.textContent = '';
    picker.hidden = false;
    loadRooms().then(function (rooms) {
      if (pickerFor === null) return;
      list.textContent = '';
      if (!rooms.length) {
        var none = el('p', 'op-pick-none', t('No rooms could be loaded just now, so nothing was published. Try again in a moment.',
          'مفيش غرف اتحمّلت دلوقتي، فمفيش حاجة اتنشرت. جرّب تاني بعد شوية.',
          'Aucune salle n\'a pu être chargée, rien n\'a été publié.'));
        list.appendChild(none);
        return;
      }
      rooms.forEach(function (r) {
        var b = el('button', 'op-pick-room', roomName(r));
        b.type = 'button';
        b.setAttribute('data-slug', r.slug);
        b.addEventListener('click', function () {
          var target = pickerFor;
          closePicker();
          if (target) publish(target.card, r.slug, target.btn);
        });
        list.appendChild(b);
      });
    });
  }

  function note(card, text, ok) {
    var n = card.querySelector('.op-note');
    if (!n) { n = el('span', 'op-note'); card.appendChild(n); }
    n.textContent = text;
    n.className = 'op-note' + (ok ? ' is-ok' : ' is-bad');
    n.hidden = false;
    clearTimeout(n.__t);
    n.__t = setTimeout(function () { n.hidden = true; }, 6000);
  }

  /* the flag the news card already prints is the country the story came from;
     the publish payload carries it so the community card can print it too */
  function countryOf(card) {
    var f = card.querySelector && card.querySelector('.ncc-flagimg');
    var m = f && /(?:^|\s)fl-([a-z]{2})(?:\s|$)/.exec(f.className || '');
    return m ? m[1].toUpperCase() : '';
  }

  function publish(card, slug, btn) {
    var url = urlOf(card);
    if (!url) { note(card, t('This card has no story link.', 'الكارت ده مالهوش لينك خبر.', 'Cette carte n\'a pas de lien.'), false); return; }
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = t('Publishing…', 'بنشر…', 'Publication…');
    fetch('/api/owner/room-post', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrf() },
      body: JSON.stringify({
        slug: slug,
        story_url: url,
        title: titleOf(card) || url,
        image: imgOf(card) || undefined,
        country: countryOf(card) || undefined,
        summary: ((card.querySelector('.ncc-ar, .ncc-excerpt, .tn-sum') || {}).textContent || '').slice(0, 400) || undefined
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d || {} }; });
    }).then(function (res) {
      btn.disabled = false;
      btn.textContent = old;
      if (res.status === 401) { note(card, t('Sign in first.', 'سجّل الدخول الأول.', 'Connectez-vous.'), false); return; }
      if (res.status === 403) { note(card, t('This account is not the owner.', 'الحساب ده مش حساب المالك.', 'Ce compte n\'est pas le propriétaire.'), false); return; }
      if (res.status === 429) { note(card, t('Too many publishes just now. Try again shortly.', 'نشر كتير دلوقتي، جرّب بعد شوية.', 'Trop de publications. Réessayez.'), false); return; }
      if (!res.ok || res.d.ok === false) { note(card, t('The server refused it.', 'السيرفر رفض النشر.', 'Le serveur a refusé.'), false); return; }
      if (res.d.duplicate === true) {
        note(card, t('Already in that room.', 'الخبر موجود بالفعل في الغرفة دي.', 'Déjà dans cette salle.'), true);
      } else {
        note(card, t('Published to the room.', 'اتنشر في الغرفة.', 'Publié dans la salle.'), true);
      }
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = old;
      note(card, t('The publish did not reach the server.', 'النشر ماوصلش للسيرفر.', 'La publication n\'a pas abouti.'), false);
    });
  }

  function decorate() {
    if (!isOwner) return;
    var cards = document.querySelectorAll('.ncc, .cm-item, .nc, .tn-card');
    Array.prototype.forEach.call(cards, function (card) {
      if (card.getAttribute('data-op') === '1') return;
      if (!urlOf(card)) return;
      card.setAttribute('data-op', '1');
      var box = el('div', 'op-box');
      var btn = el('button', 'op-btn', t('Publish to the community', 'انشر في الكوميونتي', 'Publier'));
      btn.type = 'button';
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        ask(card, btn);
      });
      box.appendChild(btn);
      card.appendChild(box);
      wired++;
    });
  }

  function start() {
    fetch('/api/inbox', { credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.is_owner !== true) return;   /* the server still decides; this only hides a dead button */
        isOwner = true;
        decorate();
        if (window.MutationObserver) {
          new MutationObserver(function () { decorate(); })
            .observe(document.body, { childList: true, subtree: true });
        }
      })
      .catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
