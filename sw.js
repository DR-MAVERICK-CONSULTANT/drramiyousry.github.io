/* =====================================================================
   Offline shell for the site.

   One cache, versioned by name: bumping VERSION throws the old one away on
   the next activate. Pages are network-first so a visitor always gets the
   newest file when there is a connection, and the cached copy when there is
   not. Everything else same-origin is cache-first with a background refresh.
   Nothing here touches the Apps Script endpoints: those stay network-only and
   the page falls back to the last snapshot it stored itself.
   ===================================================================== */
var VERSION = 'drr-v10';
var SHELL = VERSION + '-shell';

var PRECACHE = [
  './', './index.html', './home.html', './news.html', './expertise.html',
  './experience.html', './portfolio.html', './certifications.html',
  './conferences.html', './books.html', './gallery.html', './articles.html',
  './social-listening.html', './offline.html', './privacy.html',
  './style.css', './feeds.css', './mascot.css', './dock.css', './images/flags.css',
  './script.js', './feeds.js', './dock.js', './mascot.js', './follow-nav.js',
  './follow-submit.js', './contact-panel.js', './i18n.js', './icons.js',
  './site-data.js', './lists.js', './phone-codes.js', './articles-data.js',
  './entry.js', './notify.js', './suggest.js', './theme.js', './likes.js', './room.js',
  './community.html', './discuss.html', './room.html',
  './books-data.js', './hero-net.js', './about-reels.js', './tour.js', './pwa.js', './sw.js',
  './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      /* one missing file must not fail the whole install */
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf(VERSION) !== 0) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isPage(url) {
  return url.origin === self.location.origin &&
    (url.pathname.endsWith('/') || /\.html$/.test(url.pathname));
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  /* the Apps Script endpoints are never cached here: the page keeps its own
     last snapshot and says how old it is */
  if (url.hostname.indexOf('script.google.com') !== -1) return;

  if (req.mode === 'navigate' || isPage(url)) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(SHELL).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./offline.html');
        });
      })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    /* Code is network-first: a page must never keep running yesterday's
       script after a new one is uploaded. Images, fonts and the rest stay
       cache-first, where speed matters and staleness does not. */
    var isCode = /\.(js|css|webmanifest)$/.test(url.pathname);

    if (isCode) {
      e.respondWith(
        fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(SHELL).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () {
          return caches.match(req).then(function (hit) {
            return hit || new Response('', { status: 504, statusText: 'Offline' });
          });
        })
      );
      return;
    }

    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(SHELL).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () {
          return hit || new Response('', { status: 504, statusText: 'Offline' });
        });
        return hit || net;
      })
    );
  }
});
