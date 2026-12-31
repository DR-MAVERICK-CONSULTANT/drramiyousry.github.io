/* =====================================================================
   ICONS — every picture-glyph in the site drawn as an inline SVG.
   An emoji is a promise the device keeps or breaks: on a font without the
   glyph it is an empty box, and where it exists it is somebody else's
   drawing. This file replaces the picture emoji with line icons of our own,
   the same weight as the bell in the header, and leaves the typographic
   marks (arrows, ✕, ✓) as text, because those come from every font.
   Nothing else changes: the markup keeps its emoji, so deleting this file
   and its script tag puts the old look back.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__drrIcons) return;
  window.__drrIcons = true;

  /* 24x24, stroke only, no fill: the shape of every icon in the set */
  var D = {
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx="1"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l1.5 1.5M18 6l-1.5 1.5M6 18l1.5-1.5M18 18l-1.5-1.5"/>',
    zap: '<path d="M13 3L5 14h5l-1 7 8-11h-5z"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L21 21"/>',
    layers: '<path d="M12 3l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 17l8 4 8-4"/>',
    book: '<path d="M12 6.5C10 5 7.2 4.5 4 4.5V18c3.2 0 6 .5 8 2 2-1.5 4.8-2 8-2V4.5c-3.2 0-6 .5-8 2z"/><path d="M12 6.5v13.5"/>',
    cap: '<path d="M2 9l10-4 10 4-10 4z"/><path d="M6 11v4c0 1.6 2.7 3 6 3s6-1.4 6-3v-4"/><path d="M22 9v5"/>',
    medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 3l3.5 6 3.5-6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3"/><path d="M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 21h6M10 21l.5-4h3l.5 4"/>',
    rocket: '<path d="M12 3c3 2 5 5.5 5 9l-3 3.5H10L7 12c0-3.5 2-7 5-9z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M7 13l-2 4 4-1M17 13l2 4-4-1"/>',
    bulb: '<path d="M12 3a6 6 0 0 0-3.8 10.6V17h7.6v-3.4A6 6 0 0 0 12 3z"/><path d="M9.5 20h5"/><path d="M10.5 17v-3M13.5 17v-3"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8" width="3" height="9"/><rect x="17" y="5" width="3" height="12"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1.5C3 16 5.7 14 9 14s6 2 6 4.5V20"/><path d="M16 5.5a3 3 0 0 1 0 5.6"/><path d="M18 14c2 .8 3 2.3 3 4v2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.4 4 5.6 4 9s-1.5 6.6-4 9c-2.5-2.4-4-5.6-4-9s1.5-6.6 4-9z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1.5C5 15.6 8 13.5 12 13.5s7 2.1 7 5V20"/>',
    folder: '<path d="M3 7.5A2 2 0 0 1 5 5.5h4l2 2.5h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    wrench: '<path d="M15.5 3.5a4.5 4.5 0 0 1 4.8 7.3l-8.6 8.6-4.1-4.1 8.6-8.6a4.5 4.5 0 0 1-.7-3.2z"/><path d="M6 16l-2 5 5-2"/>',
    laptop: '<rect x="4" y="5.5" width="16" height="10" rx="1.5"/><path d="M2.5 19h19"/>',
    key: '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21"/><path d="M18 12v3M15 12v2"/>',
    building: '<path d="M3 20h18"/><path d="M5 20V10l7-4 7 4v10"/><path d="M9 20v-5h6v5"/><path d="M5 10l7 4 7-4"/>',
    flask: '<path d="M9.5 3h5"/><path d="M10.5 3v6L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3L13.5 9V3"/><path d="M8 15h8"/>',
    briefcase: '<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3 12h18"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16"/><path d="M8 3v4M16 3v4"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11A6.5 6.5 0 0 1 18.5 10c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    camera: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/><circle cx="12" cy="13.5" r="3.6"/>',
    image: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h4.5"/>',
    download: '<path d="M12 4v10"/><path d="M8 11l4 4 4-4"/><path d="M4.5 19.5h15"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.5h18M3 14.5h18"/><path d="M8 5v14M16 5v14"/>',
    chat: '<path d="M4 5.5h16v10.5H10l-6 4.5z"/>',
    scroll: '<path d="M6 4.5h9a2 2 0 0 1 2 2v11a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2z"/><path d="M6 4.5a2 2 0 0 0-2 2v1.5h2"/><path d="M9.5 8.5h4M9.5 12h4"/>',
    newspaper: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h6M7 12.5h6M7 16h4"/><path d="M16 9h1.5M16 12.5h1.5M16 16h1.5"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 9.5a4.2 4.2 0 0 1 .5 8.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8L6 18M18 6l1.8-1.8"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    contrast: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/>',
    hammer: '<path d="M14 4l6 6-2.5 2.5-6-6z"/><path d="M11.5 6.5L4 14v6h6l7.5-7.5"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    film2: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14"/>'
  };


  /* flags: regional-indicator pairs are the glyphs most likely to come out as
     two boxes, so the three countries on this site are drawn as well */
  var FLAG = {
    eg: '<rect width="24" height="5.34" fill="#CE1126"/><rect y="5.34" width="24" height="5.33" fill="#FFFFFF"/>'
      + '<rect y="10.67" width="24" height="5.33" fill="#111111"/>'
      + '<path d="M12 6.6l1.7 1.1-.5 1.6.5 1.1h-3.4l.5-1.1-.5-1.6z" fill="#C09300"/>',
    us: '<rect width="24" height="16" fill="#FFFFFF"/>'
      + '<g fill="#B22234"><rect width="24" height="1.23"/><rect y="2.46" width="24" height="1.23"/>'
      + '<rect y="4.92" width="24" height="1.23"/><rect y="7.38" width="24" height="1.23"/>'
      + '<rect y="9.85" width="24" height="1.23"/><rect y="12.31" width="24" height="1.23"/>'
      + '<rect y="14.77" width="24" height="1.23"/></g>'
      + '<rect width="10.5" height="8.62" fill="#3C3B6E"/>'
      + '<g fill="#FFFFFF"><circle cx="2" cy="2" r=".55"/><circle cx="5.2" cy="2" r=".55"/><circle cx="8.4" cy="2" r=".55"/>'
      + '<circle cx="3.6" cy="4.3" r=".55"/><circle cx="6.8" cy="4.3" r=".55"/>'
      + '<circle cx="2" cy="6.6" r=".55"/><circle cx="5.2" cy="6.6" r=".55"/><circle cx="8.4" cy="6.6" r=".55"/></g>',
    gb: '<rect width="24" height="16" fill="#012169"/>'
      + '<path d="M0 0l24 16M24 0L0 16" stroke="#FFFFFF" stroke-width="3.4"/>'
      + '<path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.5"/>'
      + '<path d="M12 0v16M0 8h24" stroke="#FFFFFF" stroke-width="5.2"/>'
      + '<path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.6"/>'
  };

  function flag(code) {
    var s = document.createElement('span');
    s.className = 'ic ic-flag ic-' + code;
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 16" preserveAspectRatio="none">' + FLAG[code] + '</svg>';
    return s;
  }

  /* emoji → icon. Sequences first: a joined glyph is one character cluster. */
  var MAP = {
    '\uD83C\uDDEA\uD83C\uDDEC': 'flag:eg',   /* EG */
    '\uD83C\uDDFA\uD83C\uDDF8': 'flag:us',   /* US */
    '\uD83C\uDDEC\uD83C\uDDE7': 'flag:gb',   /* GB */
    '\uD83D\uDD14': 'bell',            /* 🔔 */
    '\uD83D\uDEE1\uFE0F': 'shield',    /* 🛡️ */
    '\uD83D\uDEE1': 'shield',
    '\uD83E\uDD16': 'chip',            /* 🤖 */
    '\u26A1': 'zap',                   /* ⚡ */
    '\uD83D\uDD0D': 'search',          /* 🔍 */
    '\uD83C\uDFD7\uFE0F': 'layers',    /* 🏗️ */
    '\uD83C\uDFD7': 'layers',
    '\uD83D\uDCDA': 'book',            /* 📚 */
    '\uD83D\uDCD6': 'book',            /* 📖 */
    '\uD83C\uDF93': 'cap',             /* 🎓 */
    '\uD83C\uDF96\uFE0F': 'medal',     /* 🎖️ */
    '\uD83C\uDF96': 'medal',
    '\uD83C\uDFC5': 'medal',           /* 🏅 */
    '\uD83E\uDD47': 'medal',           /* 🥇 */
    '\uD83E\uDD48': 'medal',           /* 🥈 */
    '\uD83E\uDD49': 'medal',           /* 🥉 */
    '\uD83C\uDFC6': 'trophy',          /* 🏆 */
    '\uD83D\uDE80': 'rocket',          /* 🚀 */
    '\uD83D\uDCA1': 'bulb',            /* 💡 */
    '\uD83D\uDCCA': 'chart',           /* 📊 */
    '\uD83D\uDC65': 'users',           /* 👥 */
    '\uD83C\uDF10': 'globe',           /* 🌐 */
    '\uD83C\uDF0D': 'globe',           /* 🌍 */
    '\uD83D\uDD12': 'lock',            /* 🔒 */
    '\uD83D\uDD10': 'key',             /* 🔐 */
    '\uD83D\uDCE7': 'mail',            /* 📧 */
    '\uD83D\uDCE9': 'mail',            /* 📩 */
    '\uD83D\uDCEC': 'mail',            /* 📬 */
    '\uD83D\uDCE7\uFE0F': 'mail',
    '\uD83D\uDCF1': 'phone',           /* 📱 */
    '\uD83D\uDC64': 'user',            /* 👤 */
    '\uD83D\uDC68\u200D\uD83D\uDCBC': 'briefcase', /* 👨‍💼 */
    '\uD83D\uDCC1': 'folder',          /* 📁 */
    '\uD83D\uDCE5': 'download',        /* 📥 */
    '\uD83D\uDCC4': 'file',            /* 📄 */
    '\uD83D\uDCD1': 'file',            /* 📑 */
    '\uD83D\uDCD8': 'book',            /* 📘 */
    '\uD83D\uDCDC': 'scroll',          /* 📜 */
    '\uD83C\uDFAF': 'target',          /* 🎯 */
    '\uD83D\uDD27': 'wrench',          /* 🔧 */
    '\uD83D\uDCBB': 'laptop',          /* 💻 */
    '\uD83C\uDFDB\uFE0F': 'building',  /* 🏛️ */
    '\uD83C\uDFDB': 'building',
    '\uD83D\uDD2C': 'flask',           /* 🔬 */
    '\uD83D\uDCBC': 'briefcase',       /* 💼 */
    '\uD83D\uDCC5': 'calendar',        /* 📅 */
    '\uD83D\uDCCD': 'pin',             /* 📍 */
    '\uD83D\uDCF8': 'camera',          /* 📸 */
    '\uD83D\uDDBC\uFE0F': 'image',     /* 🖼️ */
    '\uD83D\uDDBC': 'image',
    '\uD83C\uDFAC': 'film',            /* 🎬 */
    '\uD83D\uDCAC': 'chat',            /* 💬 */
    '\uD83D\uDCF0': 'newspaper',       /* 📰 */
    '\uD83C\uDF24\uFE0F': 'cloud',     /* 🌤️ */
    '\u2601\uFE0F': 'cloud',           /* ☁️ */
    '\u2600\uFE0F': 'sun',             /* ☀️ */
    '\uD83C\uDF19': 'moon',            /* 🌙 */
    '\uD83C\uDF17': 'contrast',        /* 🌗 */
    '\uD83D\uDEE0\uFE0F': 'hammer',    /* 🛠️ */
    '\uD83D\uDEE0': 'hammer'
  };

  /* the picture emoji this file is responsible for, longest first so a
     joined glyph is matched before its parts */
  var KEYS = Object.keys(MAP).sort(function (a, b) { return b.length - a.length; });
  var RE = new RegExp('(' + KEYS.map(function (k) {
    return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('|') + ')', 'g');

  var SKIP = /^(OPTION|SCRIPT|STYLE|TEXTAREA|TITLE|svg|path|circle|rect)$/i;

  function icon(name) {
    var d = D[name] || D.chat;
    var s = document.createElement('span');
    s.className = 'ic ic-' + name;
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"'
      + ' stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
    return s;
  }

  function skip(node) {
    var p = node.parentNode;
    while (p && p.nodeType === 1) {
      if (SKIP.test(p.tagName)) return true;
      if (p.hasAttribute && p.hasAttribute('data-no-icons')) return true;
      p = p.parentNode;
    }
    return false;
  }

  var busy = false;

  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      if (!t || !RE.test(t)) { RE.lastIndex = 0; return; }
      RE.lastIndex = 0;
      if (skip(node)) return;
      /* An icon is already drawn in front of this label (a localiser rewrote
         the text after the icon went in). Drawing the emoji's icon a second
         time is what printed every card label twice — "Download → Download →"
         — so the emoji is dropped here and the label is left alone. */
      var prevNode = node.previousSibling;
      if (prevNode && prevNode.nodeType === 1 && prevNode.classList &&
          prevNode.classList.contains('ic')) {
        var bare = t.replace(RE, '');
        RE.lastIndex = 0;
        if (bare !== t) node.nodeValue = bare;
        return;
      }
      var frag = document.createDocumentFragment();
      var last = 0, m;
      while ((m = RE.exec(t))) {
        if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        var nm = MAP[m[0]];
        frag.appendChild(nm.indexOf('flag:') === 0 ? flag(nm.slice(5)) : icon(nm));
        last = m.index + m[0].length;
      }
      if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
      node.parentNode.replaceChild(frag, node);
      return;
    }
    if (node.nodeType !== 1) return;
    if (SKIP.test(node.tagName) || (node.hasAttribute && node.hasAttribute('data-no-icons'))) return;
    var kids = Array.prototype.slice.call(node.childNodes);
    for (var i = 0; i < kids.length; i++) walk(kids[i]);
  }

  function run(root) {
    if (busy) return;
    busy = true;
    try { walk(root || document.body); } catch (e) {}
    busy = false;
  }

  var STYLE = '.ic{display:inline-flex;align-items:center;justify-content:center;'
    + 'width:1em;height:1em;vertical-align:-0.13em;flex:0 0 auto;color:inherit}'
    + '.ic svg{width:100%;height:100%;display:block}'
    /* where the emoji used to carry its own size, the line icon takes the
       font size of its box instead of the text it sits in */
    + '.cert-logo-big .ic,.award-medal-big .ic,.expertise-icon .ic,.port-card-thumb .ic,'
    + '.port-section-icon .ic,.edu-mini-icon .ic,.conf-flag-big .ic{width:1em;height:1em}'
    + '.ed-icon .ic{width:1em;height:1em}'
    + '.theme-select .ic{display:none}'
    + '.ic-flag{width:1.45em;height:0.97em;border-radius:2px;overflow:hidden;vertical-align:-0.13em;'
    + 'box-shadow:0 0 0 1px rgba(255,255,255,0.18)}'
    + '.ic-flag svg{width:100%;height:100%;display:block}';

  function style() {
    if (document.getElementById('drr-icons-css')) return;
    var s = document.createElement('style');
    s.id = 'drr-icons-css';
    s.appendChild(document.createTextNode(STYLE));
    document.head.appendChild(s);
  }

  function start() {
    style();
    run(document.body);
    /* the page's own localisers rewrite text nodes when the language changes,
       and the news band builds its rows after load, so keep watching */
    try {
      var t = 0;
      var mo = new MutationObserver(function () {
        if (busy) return;
        clearTimeout(t);
        t = setTimeout(function () { run(document.body); }, 80);
      });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
