/* =====================================================================
   THE DOCK, THE NEWS BAR AND THE WAY HOME - one file, every page.

   On the home page the dock is already in the markup; on the inner pages
   it completes it, so a visitor moving from home into About, Expertise,
   Career, Certifications, Conferences, Portfolio, News or Contact meets
   the same three buttons in the same places: Top News, WhatsApp and the
   AI assistant with the Orion face. Then it builds the news bar along
   the bottom and the quiet home control.

   Nothing here fires a second request on the home page: feeds.js already
   has the payload and pushes it in. On the inner pages, which do not
   load feeds.js, the bar reads the same endpoint itself.
   ===================================================================== */
(function () {
  'use strict';

  var FALLBACK_API = 'https://script.google.com/macros/s/AKfycbyf1QRzzllxaW9ai3y3n30D3YB9J-ICWQJae7Z2Ag3M3ABXkCOyvodIJuQtYimosVqB/exec';
  var ORION = {
    src: 'images/orion-112.png',
    srcset: 'images/orion-92.png 92w, images/orion-112.png 112w',
    sizes: '(max-width: 768px) 46px, 56px'
  };
  var HOME_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.6V20a1 1 0 0 0 1 1h3.2v-5.4h4.6V21h3.2a1 1 0 0 0 1-1V9.6"/></svg>';
  var NEWS_ICON = '<svg class="nf-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 17.5l5.5-5.5 3.5 3.5L21 6"/><path d="M15.2 6H21v5.8"/></svg>';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function lang() { return (document.documentElement.getAttribute('lang') || 'en').slice(0, 2); }
  function label(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? (fr || en) : en);
  }

  /* the personal page carries no news at all, so this file leaves its pill and
     its bottom bar off that page: one flag on the body says so */
  function noNews() {
    return !!(document.body && document.body.hasAttribute('data-no-news'));
  }

  /* a feed link becomes an href in the bottom bar too: only http and https get
     through, anything else falls back to the news page */
  /* a feed title sometimes arrives with the article's own link pasted on the
     end; the strip already links to the story, so the bare URL is cut out */
  function cleanTitle(v) {
    var s = String(v == null ? '' : v);
    s = s.replace(/https?:\/\/\S+/gi, ' ');
    s = s.replace(/\bwww\.\S+/gi, ' ');
    s = s.replace(/\s+[-\u2013\u2014|]\s*$/, '');
    return s.replace(/\s{2,}/g, ' ').trim();
  }

  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    if (/^https?:\/\//i.test(s)) return s;
    if (/^\/\//.test(s)) return 'https:' + s;
    return 'news.html';
  }

  /* ---------------- the dock ---------------- */
  function orionInto(btn) {
    if (!btn) return;
    var icon = btn.querySelector('.ai-icon');
    if (!icon || icon.tagName === 'IMG') return;
    var img = el('img', 'ai-icon');
    img.src = ORION.src;
    img.srcset = ORION.srcset;
    img.sizes = ORION.sizes;
    img.alt = '';
    img.width = 56;
    img.height = 56;
    img.decoding = 'async';
    icon.parentNode.replaceChild(img, icon);
    btn.classList.add('has-mark');
  }

  function buildNewsFab() {
    var fab = el('div', 'news-fab');
    fab.id = 'news-fab';
    var btn = el('button', 'news-float');
    btn.type = 'button';
    btn.id = 'news-float';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'news-menu');
    btn.setAttribute('aria-haspopup', 'true');
    btn.innerHTML = NEWS_ICON + '<span class="nf-label" data-en="Top News" data-ar="توب نيوز" data-fr="À la une">' + label('Top News', 'توب نيوز', 'À la une') + '</span>';
    var menu = el('div', 'news-menu');
    menu.id = 'news-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'News sectors');
    menu.hidden = true;
    menu.innerHTML =
      '<div class="news-menu-head"><span class="news-menu-title">' + label('Top News', 'توب نيوز', 'À la une') + '</span>' +
      '<button type="button" class="news-menu-close" id="news-menu-close" aria-label="Close news menu">\u2715</button></div>' +
      '<a class="news-menu-item nm-cyber" role="menuitem" href="news.html?sector=cyber"><span class="nm-dot" aria-hidden="true"></span><span data-en="Cybersecurity" data-fr="Cybersécurité" data-ar="الأمن السيبراني">' + label('Cybersecurity', 'الأمن السيبراني') + '</span></a>' +
      '<a class="news-menu-item nm-ai" role="menuitem" href="news.html?sector=ai"><span class="nm-dot" aria-hidden="true"></span><span data-en="AI" data-fr="IA" data-ar="الذكاء الاصطناعي">' + label('AI', 'الذكاء الاصطناعي') + '</span></a>' +
      '<a class="news-menu-item nm-tech" role="menuitem" href="news.html?sector=tech"><span class="nm-dot" aria-hidden="true"></span><span data-en="Technology" data-fr="Technologie" data-ar="التكنولوجيا">' + label('Technology', 'التكنولوجيا') + '</span></a>';
    fab.appendChild(btn);
    fab.appendChild(menu);
    return fab;
  }

  function buildWhats() {
    var a = el('a', 'whatsapp-float');
    a.id = 'whatsapp-float';
    a.href = 'https://wa.me/14489958107';
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML = '<div class="wa-pulse"></div><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg><span class="wa-tooltip" id="wa-tooltip" data-en="Chat Now" data-ar="دردش الآن" data-fr="Discuter maintenant">Chat Now</span>';
    return a;
  }

  var CONTACT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="m3 7 9 6 9-6"/></svg>';

  function buildAssistant() {
    /* the assistant circle. The button was styled in both stylesheets and read
       by script.js and mascot.js, but no page ever carried the markup, so it
       was missing from the dock on every page. Built here with the Orion face. */
    var b = el('button', 'ai-chat-btn');
    b.id = 'ai-chat-btn';
    b.type = 'button';
    b.setAttribute('aria-label', label('AI assistant', 'المساعد الذكي', 'Assistant IA'));
    b.title = label('AI assistant', 'المساعد الذكي', 'Assistant IA');
    b.appendChild(el('span', 'ai-icon'));
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (typeof window.openAIChat === 'function') window.openAIChat();
      else { var m = document.getElementById('ai-chat-modal'); if (m) { m.classList.add('active'); m.style.display = 'flex'; } }
    });
    return b;
  }

  function buildContact() {
    var isHome = /(^|\/)(index\.html|home\.html)?$/.test(location.pathname);
    var a = el('a', 'contact-float', CONTACT_ICON);
    a.id = 'contact-float';
    a.href = isHome ? '#contact' : 'home.html#contact';
    a.setAttribute('data-contact-open', '');
    a.setAttribute('aria-label', label('Contact', 'تواصل', 'Contact'));
    a.title = label('Contact', 'تواصل', 'Contact');
    return a;
  }

  function buildHome() {
    /* the house is the front door of the site on every page: his rule of
       15 Dec, the arrow goes back one step and the house goes to the entry
       page, so this is no longer a jump to home.html nor a scroll to the top */
    var a = el('a', 'home-float', HOME_ICON);
    a.id = 'home-float';
    a.href = 'index.html';
    a.setAttribute('aria-label', label('Home', 'الرئيسية', 'Accueil'));
    a.title = label('Home', 'الرئيسية', 'Accueil');
    return a;
  }

  /* the arrow on the personal page steps back through the site. Back only
     means "within the site" when the visitor actually came from one of its
     pages, so a same-origin referrer is the test; anything else (a new tab, a
     link from elsewhere, a search result) falls back to the entry page, which
     is where the arrow used to go. */
  function wireBack() {
    var back = document.getElementById('entry-float');
    if (!back || back.getAttribute('data-wired')) return;
    back.setAttribute('data-wired', '1');
    back.addEventListener('click', function (ev) {
      var ref = document.referrer || '';
      var fromSite = ref.indexOf(location.origin + '/') === 0;
      if (fromSite && window.history && window.history.length > 1) {
        ev.preventDefault();
        window.history.back();
      }
    });
  }

  function wireMenu(fab) {
    if (window.__drrWait) return;   /* the home page already wires this in feeds.js */
    var btn = fab.querySelector('#news-float');
    var menu = fab.querySelector('#news-menu');
    var close = fab.querySelector('#news-menu-close');
    if (!btn || !menu) return;
    function open(v) {
      menu.hidden = !v;
      btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    }
    btn.addEventListener('click', function (ev) { ev.stopPropagation(); open(menu.hidden); });
    if (close) close.addEventListener('click', function (ev) { ev.stopPropagation(); open(false); });
    document.addEventListener('click', function (ev) {
      if (!menu.hidden && !fab.contains(ev.target)) open(false);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') open(false); });
  }

  function dock() {
    var aiBtn = document.getElementById('ai-chat-btn');

    var box = document.querySelector('.float-dock');
    if (!box) {
      box = el('div', 'float-dock');
      var anchor = aiBtn || document.querySelector('.ai-chat-modal');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
      else document.body.appendChild(box);
      if (aiBtn) box.appendChild(aiBtn);
    }
    if (!box.querySelector('.news-fab') && !noNews()) {
      var fab = buildNewsFab();
      box.insertBefore(fab, box.firstChild);
      wireMenu(fab);
    }
    if (!box.querySelector('.home-float')) box.insertBefore(buildHome(), box.firstChild);
    /* the dock keeps home, contact and top. Contact opens the one Contact
       door on the home page and walks to it from the inner pages. */
    if (!document.querySelector('.contact-float')) {
      var home = box.querySelector('.home-float');
      var contact = buildContact();
      if (home && home.parentNode === box) box.insertBefore(contact, home.nextSibling);
      else box.appendChild(contact);
    }
    /* WhatsApp. The builder and both stylesheets were always here, but nothing
       ever called it, so the green circle was missing from every page. It sits
       under the assistant button on a desktop and beside Top News in the phone
       row, which is what dock.css already lays out. */
    /* the assistant circle, built when the page has none */
    if (!document.querySelector('.ai-chat-btn')) {
      var ai2 = buildAssistant();
      box.insertBefore(ai2, box.firstChild);
      aiBtn = ai2;
    }
    orionInto(aiBtn || document.querySelector('.ai-chat-btn'));
    if (!document.querySelector('.whatsapp-float')) {
      var wa = buildWhats();
      var ai = box.querySelector('#ai-chat-btn') || box.querySelector('.ai-chat-btn');
      if (ai && ai.parentNode === box) box.insertBefore(wa, ai);
      else box.appendChild(wa);
    }
  }

  /* ---------------- the news bar ---------------- */
  var ORDER = ['ai', 'cyber', 'tech'];
  var LABEL = { ai: 'AI', cyber: 'CYBER', tech: 'TECH' };
  var PER_SECTOR = 6;
  var data = {};
  var bar = null, strip = null, track = null, asked = false;
  var raf = 0, last = 0, x = 0, paused = false, half = 0;

  /* the bar always runs: no motion gate */
  function calm() { return false; }

  function ensureBar() {
    if (bar) return true;
    if (!document.body) return false;
    bar = el('aside', 'news-bar');
    bar.id = 'news-bar';
    bar.hidden = true;
    bar.setAttribute('aria-label', 'Latest news');
    strip = el('div', 'nb-strip');
    track = el('div', 'nb-track');
    strip.appendChild(track);
    bar.appendChild(strip);
    document.body.appendChild(bar);
    strip.addEventListener('mouseenter', function () { paused = true; });
    strip.addEventListener('mouseleave', function () { paused = false; });
    strip.addEventListener('pointerdown', function () { paused = true; });
    strip.addEventListener('pointerup', function () { paused = false; });
    strip.addEventListener('pointercancel', function () { paused = false; });
    strip.addEventListener('focusin', function () { paused = true; });
    strip.addEventListener('focusout', function () { paused = false; });
    window.addEventListener('resize', measure);
    return true;
  }

  function makeItem(it, sector) {
    var a = el('a', 'nb-item');
    a.href = safeUrl(it.u);
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(el('span', 'nb-chip nb-' + sector, LABEL[sector] || sector));
    var t = el('span', 'nb-title');
    t.textContent = cleanTitle(it.t) || '';
    a.appendChild(t);
    if (it.src) {
      var s = el('span', 'nb-src');
      s.textContent = it.src;
      a.appendChild(s);
    }
    return a;
  }

  /* the strip shows pictures first too: the rows without one go to the end */
  function hasImg(it) {
    if (!it) return false;
    var names = ['img', 'imageUrl', 'image', 'Image', 'Image URL', 'image_url', 'thumb', 'photo', 'media'];
    for (var i = 0; i < names.length; i++) {
      var v = it[names[i]];
      if (typeof v === 'string' && /^(https?:)?\/\//i.test(v.trim())) return true;
    }
    return false;
  }
  function imageFirst(items) {
    var a = [], b = [];
    for (var i = 0; i < items.length; i++) (hasImg(items[i]) ? a : b).push(items[i]);
    return a.concat(b);
  }

  function render() {
    if (!ensureBar()) return;
    var ar = lang() === 'ar';
    var lists = {}, any = false;
    ORDER.forEach(function (sec) {
      var items = data[sec] || [];
      var pick = items.filter(function (it) {
        return (window.__isArabicTitle ? window.__isArabicTitle(it.t) : false) === ar;
      });
      lists[sec] = imageFirst(pick.length >= 2 ? pick : items).slice(0, PER_SECTOR);
      if (lists[sec].length) any = true;
    });
    if (!any) {
      bar.hidden = true;
      document.body.classList.remove('has-news-bar');
      stop();
      return;
    }
    track.innerHTML = '';
    var i = 0, more = true;
    while (more) {
      more = false;
      for (var k = 0; k < ORDER.length; k++) {
        var sec = ORDER[k], row = lists[sec];
        if (i < row.length) { track.appendChild(makeItem(row[i], sec)); more = true; }
      }
      i++;
    }
    var copy = track.cloneNode(true);
    while (copy.firstChild) track.appendChild(copy.firstChild);
    bar.hidden = false;
    document.body.classList.add('has-news-bar');
    x = 0;
    track.style.transform = 'translateX(0)';
    measure();
    start();
  }

  function measure() { if (track) half = track.scrollWidth / 2; }
  function start() {
    if (calm()) { stop(); return; }
    if (raf) return;
    last = 0;
    raf = window.requestAnimationFrame(step);
  }
  function stop() { if (raf) window.cancelAnimationFrame(raf); raf = 0; }
  function step(ts) {
    if (!last) last = ts;
    var dt = Math.min(64, ts - last);
    last = ts;
    if (!paused && half > 0) {
      x -= dt * 0.045;
      if (-x >= half) x += half;
      track.style.transform = 'translateX(' + x + 'px)';
    }
    raf = window.requestAnimationFrame(step);
  }
  function restart() {
    if (calm()) { stop(); track.style.transform = 'translateX(0)'; }
    else start();
  }

  /* the home page's feeds.js pushes the same payload the tickers use */
  window.__drrBarPush = function (sector, items) {
    if (!sector || !items) return;
    data[sector] = items;
    asked = true;
    render();
  };

  /* inner pages: read the same endpoint, once, and only if nothing pushed */
  function apiUrl() {
    var cfg = window.SITE_CONFIG || {};
    return String(cfg.apiUrl || FALLBACK_API).trim();
  }
  function api(params) {
    return new Promise(function (resolve, reject) {
      var cb = '__drrBarCb' + Math.floor(Math.random() * 1e9);
      var base = apiUrl();
      var qs = Object.keys(params).map(function (k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
      }).join('&');
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(); reject(new Error('timeout')); }, 8000);
      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { window[cb] = function () {}; setTimeout(function () { try { delete window[cb]; } catch (e) {} }, 15000); } catch (e) {}
        if (s.parentNode) s.parentNode.removeChild(s);
      }
      window[cb] = function (d) { finish(); resolve(d); };
      s.onerror = function () { finish(); reject(new Error('network')); };
      s.src = base + (base.indexOf('?') > -1 ? '&' : '?') + qs + '&callback=' + cb;
      document.head.appendChild(s);
    });
  }
  function fetchOwn() {
    if (asked) return;
    asked = true;
    ORDER.forEach(function (sec) {
      api({ action: 'news', sector: sec, limit: 12 }).then(function (d) {
        if (d && d.items && d.items.length) { data[sec] = d.items; render(); }
      }).catch(function () {});
    });
  }

  /* A tap inside the dock row has to work even when something invisible sits
     over the button: on his phone the three controls to the right of WhatsApp
     were dead while the link at the far left still worked. This runs in the
     capture phase, so it sees the tap before whatever is on top of it, and it
     only steps in when the point is inside a dock button the tap did not
     reach. A tap that does land on a button is left alone. */
  function wireDockRow() {
    var box = document.querySelector('.float-dock');
    if (!box || box.getAttribute('data-row-wired')) return;
    box.setAttribute('data-row-wired', '1');
    var IDS = ['#whatsapp-float', '#home-float', '#contact-float', '#entry-float'];
    var downX = 0, downY = 0, downAt = 0;
    document.addEventListener('pointerdown', function (ev) {
      downX = ev.clientX; downY = ev.clientY; downAt = Date.now();
    }, true);
    /* a phone does not send a click at all when the touch lands on something
       lying over the button, so the tap is caught on pointerup instead */
    document.addEventListener('pointerup', function (ev) { route(ev); }, true);
    document.addEventListener('click', function (ev) { route(ev); }, true);
    function route(ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('.float-dock a, .float-dock button')) return;
      if (!ev.clientX && !ev.clientY) return;
      if (ev.type === 'pointerup') {
        if (Math.abs(ev.clientX - downX) > 12 || Math.abs(ev.clientY - downY) > 12) return;
        if (Date.now() - downAt > 900) return;
      }
      for (var i = 0; i < IDS.length; i++) {
        var node = document.querySelector(IDS[i]);
        if (!node) continue;
        var r = node.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (ev.clientX >= r.left - 2 && ev.clientX <= r.right + 2 &&
            ev.clientY >= r.top - 2 && ev.clientY <= r.bottom + 2) {
          ev.preventDefault();
          ev.stopPropagation();
          node.click();
          return;
        }
      }
    }
  }

  function init() {
    dock();
    wireBack();
    wireDockRow();
    if (!noNews()) {
      ensureBar();
      setTimeout(fetchOwn, 1500);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
