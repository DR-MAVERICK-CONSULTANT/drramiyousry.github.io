/* =====================================================================
   The theme control (Dec 2026)

   The switcher used to be a raw <select>: the browser's own dropdown, in the
   browser's own colours, sitting in a bar that looks like nothing else. This
   replaces it, in place, with three buttons of the site's own — the same
   shape as the language pills beside it, using the sun and moon the page
   already draws.

   Nothing about the behaviour changes: the choice is still stored in
   drr_theme, «تلقائي» still follows the system, and script.js still owns
   applyTheme (the body class and the html class stay exactly as they are).
   The original <select> stays in the page, hidden, and this control simply
   sets its value and fires the change script.js already listens for.
   ===================================================================== */
(function () {
  'use strict';

  var S = {
    group: { en: 'Theme', ar: 'المظهر', fr: 'Thème' },
    auto: { en: 'Auto', ar: 'تلقائي', fr: 'Auto' },
    dark: { en: 'Dark', ar: 'غامق', fr: 'Sombre' },
    light: { en: 'Light', ar: 'فاتح', fr: 'Clair' }
  };

  var ICONS = {
    auto: '<circle cx="12" cy="12" r="8.4"/><path d="M12 3.6v16.8a8.4 8.4 0 0 0 0-16.8z" fill="currentColor" stroke="none"/>',
    dark: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/>'
  };
  var ORDER = ['auto', 'dark', 'light'];

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(o) { var l = lang(); return l === 'ar' ? o.ar : (l === 'fr' ? o.fr : o.en); }

  function svg(paths) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.9');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = paths;
    return s;
  }

  function build(select) {
    var wrap = select.parentNode;
    if (!wrap || wrap.querySelector('.theme-seg')) return;

    var seg = document.createElement('div');
    seg.className = 'theme-seg';
    seg.setAttribute('role', 'group');

    var buttons = {};
    ORDER.forEach(function (mode) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-seg-btn';
      b.setAttribute('data-mode', mode);
      b.appendChild(svg(ICONS[mode]));
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        select.value = mode;
        /* script.js owns the theme: it stores the choice and applies it */
        select.dispatchEvent(new Event('change', { bubbles: true }));
        paint(mode);
      });
      seg.appendChild(b);
      buttons[mode] = b;
    });

    wrap.classList.add('has-seg');
    wrap.appendChild(seg);
    select.classList.add('theme-select-native');
    select.setAttribute('tabindex', '-1');
    select.setAttribute('aria-hidden', 'true');

    function labels() {
      seg.setAttribute('aria-label', t(S.group));
      ORDER.forEach(function (mode) {
        var b = buttons[mode];
        var l = t(S[mode]);
        b.setAttribute('aria-label', l);
        b.title = l;
      });
    }

    function paint(mode) {
      ORDER.forEach(function (m) {
        var on = m === mode;
        buttons[m].classList.toggle('is-on', on);
        buttons[m].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    labels();
    paint(select.value || 'auto');

    /* the page's own control can change the value behind our back (a stored
       choice applied at startup); keep the three in step */
    select.addEventListener('change', function () { paint(select.value); });

    new MutationObserver(function () { labels(); }).observe(document.documentElement, {
      attributes: true, attributeFilter: ['lang']
    });

    window.addEventListener('storage', function (e) {
      if (e.key === 'drr_theme') paint(e.newValue || 'auto');
    });
  }

  function start() {
    var select = document.getElementById('theme-selector');
    if (select) { build(select); return; }
    /* a page that builds its own bar a moment later */
    var tries = 0;
    (function again() {
      var s = document.getElementById('theme-selector');
      if (s) { build(s); return; }
      if (tries++ < 30) setTimeout(again, 200);
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
