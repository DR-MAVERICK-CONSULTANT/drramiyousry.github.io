/* =====================================================================
   The two list pages: المؤلفات (books) and المقالات والمشاركات (articles).
   One renderer for both, driven by the data files, so adding an item later
   is a data edit and never a markup edit.

   Every card carries the item's own strings per language; the page's
   language decides which one is drawn, and switching language redraws.
   ===================================================================== */
(function () {
  'use strict';

  function lang() { return (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2); }
  function pick(obj, l) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return obj[l] || obj.en || '';
  }
  function t(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function emptyState(box, kind) {
    var p = el('p', 'subpage-subtitle list-empty', kind === 'books'
      ? t('The list of books is being prepared and will appear here.',
          'قائمة المؤلفات قيد الإعداد وستظهر هنا.',
          'La liste des ouvrages est en préparation et apparaîtra ici.')
      : t('The list of articles and contributions is being prepared and will appear here.',
          'قائمة المقالات والمشاركات قيد الإعداد وستظهر هنا.',
          'La liste des articles et contributions est en préparation et apparaîtra ici.'));
    box.appendChild(p);
  }

  function coverPair(item, l) {
    /* both covers, each with the title underneath in the language of that
       cover. The order follows the page's language, so the cover that speaks
       the reader's language comes first. */
    var row = el('div', 'book-covers');
    var order = (l === 'ar') ? ['ar', 'en'] : ['en', 'ar'];
    order.forEach(function (code) {
      var src = item.covers && item.covers[code];
      if (!src) return;
      var fig = document.createElement('figure');
      fig.className = 'book-cover';
      fig.setAttribute('lang', code);
      fig.setAttribute('dir', code === 'ar' ? 'rtl' : 'ltr');
      var img = document.createElement('img');
      img.src = src;
      img.alt = pick(item.title, code);
      img.loading = 'lazy';
      img.decoding = 'async';
      fig.appendChild(img);
      var cap = document.createElement('figcaption');
      /* the reader's own language carries the card's heading, so the title is
         not printed twice under the same pair of covers */
      if (code === l) {
        cap.appendChild(el('h3', null, pick(item.title, code)));
      } else {
        cap.textContent = pick(item.title, code);
      }
      fig.appendChild(cap);
      row.appendChild(fig);
    });
    return row.children.length ? row : null;
  }

  function bookCard(item) {
    var l = lang();
    var card = el('div', 'conf-world-card list-card');
    var pair = coverPair(item, l);
    if (pair) card.appendChild(pair);
    else if (item.cover) {
      var img = document.createElement('img');
      img.className = 'list-cover';
      img.src = item.cover;
      img.alt = pick(item.title, l);
      img.loading = 'lazy';
      img.decoding = 'async';
      card.appendChild(img);
    } else {
      card.appendChild(el('div', 'conf-flag-big', '📘'));
    }
    if (!pair) card.appendChild(el('h3', null, pick(item.title, l)));
    var d = pick(item.desc, l);
    if (d) card.appendChild(el('p', null, d));
    if (item.year || item.soon) {
      var meta = el('div', 'list-meta');
      if (item.year) meta.appendChild(el('span', 'conf-badge-pill', item.year));
      if (item.soon) meta.appendChild(el('span', 'conf-badge-pill list-soon',
        t('Coming soon', 'قريباً', 'Bientôt')));
      card.appendChild(meta);
    }
    if (item.link) {
      var a = el('a', 'list-open', t('Open', 'افتح', 'Ouvrir'));
      a.href = item.link;
      a.target = '_blank';
      a.rel = 'noopener';
      card.appendChild(a);
    }
    return card;
  }

  function articleCard(item) {
    var l = lang();
    var card = document.createElement(item.url ? 'a' : 'div');
    card.className = 'conf-world-card list-card';
    if (item.url) {
      card.href = item.url;
      card.target = '_blank';
      card.rel = 'noopener';
    }
    if (item.image) {
      var img = document.createElement('img');
      img.className = 'list-cover list-cover-wide';
      img.src = item.image;
      img.alt = pick(item.title, l);
      img.loading = 'lazy';
      img.decoding = 'async';
      card.appendChild(img);
    }
    card.appendChild(el('h3', null, pick(item.title, l)));
    var s = pick(item.summary, l);
    if (s) card.appendChild(el('p', null, s));
    var meta = [item.source, item.date].filter(Boolean).join(' · ');
    if (meta) card.appendChild(el('span', 'conf-badge-pill', meta));
    return card;
  }

  /* these two pages carry their own strings as data-en / data-ar, and the site
     localiser only walks pages that have a map of their own, so this page
     localises itself: on load, and again after the language switch */
  function localize() {
    var l = lang();
    Array.prototype.forEach.call(document.querySelectorAll('[data-en]'), function (n) {
      if (n.closest && (n.closest('#follow-pop') || n.closest('#nav-follow'))) return;
      var v = n.getAttribute('data-' + l) || n.getAttribute('data-en');
      if (v) n.textContent = v;
    });
  }

  function draw() {
    localize();
    var books = document.getElementById('books-grid');
    if (books) {
      books.innerHTML = '';
      var b = window.DRR_BOOKS || [];
      if (!b.length) emptyState(books, 'books');
      else b.forEach(function (it) { books.appendChild(bookCard(it)); });
    }
    /* the compact "as published in" row under the faculty section: one link
       per outlet that carried a piece, drawn from the same data as the cards */
    var lk = document.getElementById('faculty-links');
    if (lk) {
      lk.innerHTML = '';
      (window.DRR_ARTICLES || []).forEach(function (it) {
        if (!it.url) return;
        var a = el('a', null, it.date ? it.source + ' · ' + it.date : it.source);
        a.href = it.url;
        a.target = '_blank';
        a.rel = 'noopener';
        lk.appendChild(a);
      });
    }
    var arts = document.getElementById('articles-grid');
    if (arts) {
      arts.innerHTML = '';
      var a = window.DRR_ARTICLES || [];
      if (!a.length) emptyState(arts, 'articles');
      else a.forEach(function (it) { arts.appendChild(articleCard(it)); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw);
  else draw();
  /* the site's language switch changes <html lang>; redraw after it settles */
  Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'), function (b) {
    b.addEventListener('click', function () { setTimeout(draw, 120); });
  });
})();
