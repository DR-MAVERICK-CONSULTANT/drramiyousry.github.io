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
    function paint(html) {
      p.innerHTML = html;
      if (window.CM && spec.render) { try { spec.render(window.CM); } catch (e) {} }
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
