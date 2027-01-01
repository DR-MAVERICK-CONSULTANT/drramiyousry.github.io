/* =====================================================================
   الكوميونيتي في صفحة واحدة — أربع تبويبات
   Rooms / Messages / Notifications / My page.

   التبويبات الأربعة كانت أربع صفحات، وكل واحدة بتحمّل community.js
   وتشتغل لوحدها. هنا الصفحة بتبقى واحدة: تبويب الغرف موجود في الماركب
   أصلًا، والتلاتة التانية بتتحمّل عند أول فتح — بنجيب <main> بتاع الصفحة
   الأصلية، نشيل منها الهيدر القديم، نحطّها في البانل، وبعدين ننده دالة
   الصفحة نفسها اللي في community.js عشان تربط وترسم. البانل اللي مش
   ظاهر بيتفضّى، فمفيش id متكرر في الصفحة في نفس الوقت.

   من غير JS: كل تبويب لينك عادي على community.html?tab=… والصفحات
   القديمة (inbox / notifications / account) زي ما هي وبتشتغل.
   ===================================================================== */
(function () {
  'use strict';

  var PANELS = {
    rooms:    { el: 'tab-rooms',    src: null,               render: null },
    messages: { el: 'tab-messages', src: 'inbox.html',       render: function (CM) { CM.pageThreads({ listId: 'cm-threads' }); } },
    notifs:   { el: 'tab-notifs',   src: 'notifications.html', render: function (CM) { CM.pageNotifs(); } },
    me:       { el: 'tab-me',       src: 'account.html',     render: function (CM) { CM.pageHub(); } }
  };
  var ORDER = ['rooms', 'messages', 'notifs', 'me'];
  var current = null;
  var cache = {};

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }

  function panelOf(name) { return document.getElementById(PANELS[name].el); }

  function show(name) {
    if (!PANELS[name]) name = 'rooms';
    ORDER.forEach(function (n) {
      var p = panelOf(n);
      if (!p) return;
      if (n === name) p.removeAttribute('hidden');
      else { p.setAttribute('hidden', ''); p.innerHTML = ''; }   /* one panel in the DOM at a time */
    });
    Array.prototype.forEach.call(document.querySelectorAll('#cm-main-tabs .cm-tab'), function (a) {
      var on = a.getAttribute('data-tab') === name;
      a.classList.toggle('is-on', on);
      a.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    current = name;
    if (name === 'rooms') {
      if (window.CM && CM.pageCommunity && !document.getElementById('cm-session').dataset.done) {
        document.getElementById('cm-session').dataset.done = '1';
        CM.pageCommunity();
      }
      return;
    }
    load(name);
  }

  function load(name) {
    var p = panelOf(name);
    var spec = PANELS[name];
    if (!p || !spec.src) return;
    function initMeTab() {
      var open = p.querySelector('#hub-msg-open');
      var panel = p.querySelector('#hub-contact');
      if (open && panel && open.getAttribute('data-wired') !== '1') {
        open.setAttribute('data-wired', '1');
        panel.hidden = true;
        open.addEventListener('click', function () {
          var sh = panel.hidden;
          panel.hidden = !sh;
          open.setAttribute('aria-expanded', sh ? 'true' : 'false');
        });
      }
      var box = p.querySelector('#hub-data');
      var inboxCall = window.__drrInbox || (window.__drrInbox = fetch('/api/inbox', { credentials: 'include' })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
      inboxCall.then(function (d) {
        if (!d || d.ok === false) return;
        var ow = p.querySelector('#ds-owner-link');
        if (ow && d.is_owner === true) ow.hidden = false;
        if (box && d.is_owner !== true) box.hidden = false;
      }).catch(function () {});
      var expBtn = p.querySelector('#ds-export');
      var delOpen = p.querySelector('#ds-del-open');
      var delBox = p.querySelector('#ds-del-box');
      var delOk = p.querySelector('#ds-del-ok');
      var delGo = p.querySelector('#ds-del-go');
      var delNo = p.querySelector('#ds-del-cancel');
      var msgEl = p.querySelector('#ds-data-msg');
      function sayMsg(tx, k) { if (msgEl) { msgEl.hidden = !tx; msgEl.textContent = tx || ''; msgEl.setAttribute('data-kind', k || ''); } }
      if (expBtn && expBtn.getAttribute('data-wired') !== '1') {
        expBtn.setAttribute('data-wired', '1');
        expBtn.addEventListener('click', function () {
          expBtn.disabled = true; sayMsg('');
          fetch('/api/me/export', { credentials: 'include' })
            .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
            .then(function (blob) {
              var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
              a.download = 'dr-ramy-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
              document.body.appendChild(a); a.click();
              setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
              sayMsg(t('Downloaded.', 'تم التحميل.', 'Téléchargé.'), 'ok');
            })
            .catch(function () { sayMsg(t('Could not prepare the file.', 'مش قادرين نجهّز الملف دلوقتي.', 'Impossible de préparer le fichier.'), 'error'); })
            .then(function () { expBtn.disabled = false; });
        });
      }
      if (delOpen && delBox) delOpen.addEventListener('click', function () { delBox.hidden = false; delOpen.disabled = true; sayMsg(''); });
      if (delNo && delBox) delNo.addEventListener('click', function () { delBox.hidden = true; delOpen.disabled = false; if (delOk) delOk.checked = false; if (delGo) delGo.disabled = true; sayMsg(''); });
      if (delOk && delGo) delOk.addEventListener('change', function () { delGo.disabled = !delOk.checked; });
      if (delGo && delGo.getAttribute('data-wired') !== '1') {
        delGo.setAttribute('data-wired', '1');
        delGo.addEventListener('click', function () {
          delGo.disabled = true;
          var tok = '';
          try { var m = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/); if (m) tok = decodeURIComponent(m[1]); } catch (e) {}
          fetch('/api/me/delete', {
            method: 'POST', credentials: 'include',
            headers: { 'Content-Type': 'application/json', 'x-csrf': tok },
            body: JSON.stringify({ confirm: true })
          }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); location.href = 'index.html'; })
            .catch(function () { delGo.disabled = false; sayMsg(t('Delete failed.', 'الحذف متمّش.', 'Suppression échouée.'), 'error'); });
        });
      }
    }

    function paint(html) {
      p.innerHTML = html;
      if (window.DRRLocalize) { try { window.DRRLocalize(lang()); } catch (e) {} }
      if (window.CM && spec.render) { try { spec.render(window.CM); } catch (e) {} }
      if (name === 'me') initMeTab();
    }
    if (cache[name]) { paint(cache[name]); return; }
    p.innerHTML = '<p class="cm-note">' + t('Loading…', 'بيتحمّل…', 'Chargement…') + '</p>';
    fetch(spec.src, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var main = doc.querySelector('main');
        var box = document.createElement('div');
        box.innerHTML = main ? main.innerHTML : '';
        var hero = box.querySelector('header.cm-hero');
        if (hero) hero.parentNode.removeChild(hero);
        cache[name] = box.innerHTML;
        paint(cache[name]);
      })
      .catch(function () {
        p.innerHTML = '<p class="cm-note">' + t('This part could not load. Open it on its own page:',
          'الجزء ده مش راضي يتحمّل. افتحه في صفحته:',
          'Cette partie n’a pas pu se charger. Ouvrez sa page :') +
          ' <a href="' + spec.src + '">' + spec.src + '</a></p>';
      });
  }

  function fromUrl() {
    var q = new URLSearchParams(location.search).get('tab');
    return PANELS[q] ? q : 'rooms';
  }

  function boot() {
    var bar = document.getElementById('cm-main-tabs');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var a = e.target.closest('.cm-tab');
      if (!a || !bar.contains(a)) return;
      e.preventDefault();
      var name = a.getAttribute('data-tab');
      try { history.replaceState(null, '', 'community.html?tab=' + name); } catch (err) {}
      show(name);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'), function (b) {
      b.addEventListener('click', function () {
        setTimeout(function () {
          if (current === 'rooms') return;
          var name = current; cache[name] = null; load(name);
        }, 140);
      });
    });
    show(fromUrl());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
