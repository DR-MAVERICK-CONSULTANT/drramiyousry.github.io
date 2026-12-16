/* =====================================================================
   Offline bits that live on the page.

   Registers the service worker, and on the news page says how old the list
   is whenever it is being shown from the copy kept on this device, so a
   stale item never reads as live.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__drrPwa) return;   /* a second include must not bind twice */
  window.__drrPwa = true;
  window.__pwaLoaded = true;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  function lang() {
    var l = '';
    try { l = (localStorage.getItem('drr_lang') || '').toLowerCase().slice(0, 2); } catch (e) {}
    if (l !== 'ar' && l !== 'fr') l = 'en';
    return l;
  }
  function t(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }

  /* newest snapshot feeds.js kept: { at, data } per key */
  function newest() {
    var best = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('drr_ls_') !== 0) continue;
        var o = JSON.parse(localStorage.getItem(k) || 'null');
        if (o && o.at && o.at > best) best = o.at;
      }
    } catch (e) {}
    return best;
  }

  function clock(ms) {
    try {
      return new Date(ms).toLocaleString(lang() === 'ar' ? 'ar-EG' : (lang() === 'fr' ? 'fr-FR' : 'en-GB'), {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', numberingSystem: 'latn'
      });
    } catch (e) { return new Date(ms).toISOString().slice(0, 16).replace('T', ' '); }
  }

  function paint() {
    try {
    var list = document.getElementById('news-list');
    if (!list) return;
    var box = document.getElementById('news-stamp');
    if (!box) {
      box = document.createElement('p');
      box.id = 'news-stamp';
      box.style.cssText = 'margin:0 0 12px;padding:8px 12px;border-radius:999px;display:inline-block;'
        + 'font-size:.76rem;line-height:1.35;border:1px solid rgba(255,176,32,.45);background:rgba(255,176,32,.08);'
        + 'color:#ffcf80;text-align:center';
      var wrap = document.querySelector('.news-wrap') || list.parentNode;
      wrap.insertBefore(box, wrap.firstChild);
    }
    var at = newest();
    var offline = (typeof navigator.onLine === 'boolean') && !navigator.onLine;
    if (!at) { box.hidden = true; return; }
    box.hidden = false;
    box.textContent = offline
      ? t('Offline — showing the list saved on this device, ' + clock(at),
          'بدون إنترنت — بتشوف القائمة المحفوظة على جهازك، ' + clock(at),
          'Hors ligne — liste enregistrée sur cet appareil, ' + clock(at))
      : t('List updated ' + clock(at),
          'القائمة اتحدّثت ' + clock(at),
          'Liste mise à jour ' + clock(at));
    box.style.color = offline ? '#ffb020' : '';
    } catch (e) { window.__pwaErr = String(e && e.message || e); }
  }

  /* the news list repaints itself when a fresh payload lands, which can wipe
     the line we just put above it: watch for that and put it back */
  function watch() {
    var list = document.getElementById('news-list');
    if (!list || !window.MutationObserver) return;
    var t = 0;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(paint, 120);
    }).observe(list, { childList: true });
  }

  window.addEventListener('online', paint);
  window.addEventListener('offline', paint);
  function boot() { setTimeout(paint, 700); setTimeout(paint, 1600); watch(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
