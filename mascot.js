/* ==========================================================================
   Pip - the dock mascot.

   Walks the corner of the page, climbs over and around the two dock buttons,
   and says a line now and then. Nothing here is fixed in the artwork: every
   size, timing and word lives in CFG below, and the walk route is measured
   from the real buttons on every layout, so moving them in CSS moves the
   route with them.

   Art: assets/mascot/pip.webp (pip.png fallback), one row of frames, feet at
   a known anchor inside each cell. See sprite.* in CFG.

   Rules this file is built to keep:
     - the character and its bubble never take a click or a hover away from
       the dock buttons: the whole overlay is pointer-events:none
     - the mascot always moves: there is no motion gate, whatever the
       visitor's own setting says
     - the first three bubbles are the same welcome; after that the lines
       rotate and never repeat back to back
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ CFG */
  var CFG = {
    /* art: exported from the character rig at 2x the largest height used */
    sprite: {
        "src": "assets/mascot/pip.png",
        "cellW": 140,
        "cellH": 233,
        "anchorX": 70.0,
        "anchorY": 224.3,
        "walkFrames": 16,
        "airFrame": 16,
        "standFrame": 17,
        "stride": 0.62,
        "artH": 224
    },

    height: 112,          /* desktop: CSS height of the character */
    heightSmall: 50,      /* phone dock bar */

    loop: 22,   /* replaced at run time by the built route length */             /* seconds for one full walk */

    /* How long a line stays up: a beat to register it plus reading time.
       readWpm is the reading speed, readBeat the beat in seconds, bubbleMin
       the floor. A 7 word line comes out at 4.6 s, the longest English line
       at 6.4 s. */
    readWpm: 200,
    readBeat: 2.5,
    bubbleMin: 4000,

    /* One cycle: three stages across the page, a stop at the end of each, then
       a long rest at the top before the same three run again. */
    stop: 10,
    rest: 60,

    /* His script: three welcome lines ten seconds apart, then a "can I help"
       line every gapRest milliseconds until the visitor answers him. */
    gapRest: 60000,

    /* The character is not a button. Set this true to let a tap on him open
       the assistant panel the old corner button used to open. */
    clickOpensChat: true,

    /* Wording. Three lines rotate; the welcome comes first, three times.
       One key per language the page offers; a missing key falls back to
       English. */
    strings: {
      en: {
        welcome: "Welcome, you're in the right place",
        again: "Can I help you with anything?",
        rotate: [
          "I'm your AI assistant, ask me anything",
          "Want me to show you what I do",
          "If you're looking for something specific, ask me and I'll help"
        ]
      },
      ar: {
        welcome: "أهلاً بيك في مكانك",
        again: "أقدر أساعدك في حاجة؟",
        rotate: [
          "أنا مساعدك الذكي، اسألني أي حاجة",
          "تحب أعرّفك على اللي بقدّمه",
          "لو بتدور على حاجة معينة، اسألني وأنا هساعدك"
        ]
      },
      fr: {
        welcome: "Bienvenue, vous êtes au bon endroit",
        again: "Je peux vous aider ?",
        rotate: [
          "Je suis votre assistant IA, posez-moi une question",
          "Voulez-vous voir ce que je fais ?",
          "Vous cherchez quelque chose de précis ? Demandez-moi, je vous aide."
        ]
      }
    }
  };

  /* -------------------------------------------------------------- helpers */
  var doc = document;
  var win = window;
  var raf = win.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  var caf = win.cancelAnimationFrame || clearTimeout;
  var now = function () { return (win.performance && win.performance.now) ? win.performance.now() : Date.now(); };

  function el(sel) { return doc.querySelector(sel); }
  function box(e) {
    if (!e || !e.getBoundingClientRect) return null;   /* not every page has every part */
    var r = e.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom,
             width: r.width, height: r.height };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function isLight() { return doc.body.classList.contains('light-mode'); }

  var mqReduce = null; /* no motion gate: the mascot always moves */
  function reduced() { return false; }

  /* the page's own language, read the way the page stores it */
  function lang() {
    var l = null;
    try { l = win.localStorage.getItem('drr_lang'); } catch (e) { l = null; }
    if (!l) {
      var on = doc.querySelector('[data-lang].active');
      if (on) l = on.getAttribute('data-lang');
    }
    if (!l) l = doc.documentElement.getAttribute('lang') || 'en';
    return String(l).slice(0, 2).toLowerCase();
  }
  function strings() { return CFG.strings[lang()] || CFG.strings.en; }

  /* ---------------------------------------------------------------- state */
  var stage, cv, ctx, bub, bubText, hit;
  var img = null, ready = false, triedPng = false, glowSheet = null;
  var geo = null, route = null;
  var dpr = 1, H = 112, artW = 70, artH = 224;
  var phase = 0, prev = null, cur = null, curT = 0, started = 0, landed = false, cycle = 0;
  var running = false, rafId = 0, lastTs = 0;
  var shot = { count: 0, lastAt: -1e9, idx: -1, visible: false, hideTimer: 0 };
  var feetShift = 0, feetReady = false;
  var pending = false;
  var scrollTimer = 0, lastScrollY = 0, checkAt = 0, visitStart = 0;
  var SCRIPT = [0, 10000, 20000];   /* the welcome sequence, ms from landing */
  var seqStart = 0, due = 0, engaged = false;

  /* Where he settles: beside the assistant's own face and above the Top News
     label, on a phone and on a desktop alike. His feet stay clear of the pill
     below him and his box stays clear of the assistant button beside him. */
  /* Where he stands. The news pill is the authority: he belongs just above the
     Top News button, in the bottom bar, and nowhere near the reading area. The
     assistant's face is only a fallback for a page that carries no pill, and
     its position is never allowed to lift him up the page (Dec 2026: on a
     phone he was standing on the assistant button and floated over the text). */
  function restPoint(vw) {
    var pill = box(el('#news-float'));
    var ai = box(el('#ai-chat-btn'));
    var y = null;
    if (pill && pill.width) y = pill.top - 6;
    else if (ai && ai.width) y = ai.bottom - 2;
    if (y === null) return null;
    var x = (ai && ai.width) ? ai.left - (vw <= 768 ? 22 : 50)
                             : (pill.right - (vw <= 768 ? 22 : 50));
    return { x: x, y: y };
  }

  /* --------------------------------------------------------------- layout */
  /* On a wide screen the dock is display:contents and every button carries its
     own place, so the row is worked out from the buttons themselves; on a
     phone the bar is one box. Both helpers are only used when the page has no
     news pill to measure. */
  function dockRowUnion(dockEl) {
    var spans = dockSpans(dockEl);
    if (!spans.length) return null;
    var row = { left: spans[0].left, right: spans[0].right, top: spans[0].top, bottom: spans[0].bottom };
    for (var i = 1; i < spans.length; i++) {
      row.left = Math.min(row.left, spans[i].left); row.right = Math.max(row.right, spans[i].right);
      row.top = Math.min(row.top, spans[i].top); row.bottom = Math.max(row.bottom, spans[i].bottom);
    }
    return row;
  }

  /* each button's own box, so the layout can find the empty stretches */
  function dockSpans(dockEl) {
    var btns = dockEl.querySelectorAll('a, button');
    var out = [], i, b;
    for (i = 0; i < btns.length; i++) {
      if (btns[i].id === 'ai-chat-btn') continue;
      b = box(btns[i]);
      if (!b || !b.width || !b.height) continue;
      out.push({ left: b.left, right: b.right, top: b.top, bottom: b.bottom });
    }
    return out;
  }

  /* the bottom row of the dock as one box: the buttons sitting lowest on the
     screen, from the top of the tallest of them to their shared bottom */
  function dockPillBox(dockEl) {
    var btns = dockEl.querySelectorAll('a, button');
    var maxB = 0, minTop = 0, left = 0, right = 0, any = false, i, b;
    for (i = 0; i < btns.length; i++) {
      b = box(btns[i]);
      if (!b || !b.width || !b.height) continue;
      if (b.bottom > maxB) maxB = b.bottom;
    }
    for (i = 0; i < btns.length; i++) {
      b = box(btns[i]);
      if (!b || !b.width || !b.height) continue;
      if (b.bottom < maxB - 4) continue;              /* the bottom row only */
      if (!any) { minTop = b.top; left = b.left; right = b.right; any = true; }
      else {
        minTop = Math.min(minTop, b.top);
        left = Math.min(left, b.left); right = Math.max(right, b.right);
      }
    }
    if (!any) return null;
    return { left: left, right: right, top: minTop, bottom: maxB,
             width: right - left, height: maxB - minTop };
  }

  function measure() {
    var vw = doc.documentElement.clientWidth;
    var vh = win.innerHeight;
    var pillEl = el('#news-float') || el('#news-fab');
    if (!pillEl) {
      /* The entry page has no dock: he comes in on his own, stops at the
         bottom centre and stays there, so the only thing to measure is the
         viewport. Any other page without a dock leaves him off. */
      if (doc.body && doc.body.classList.contains('entry-page')) {
        return { vw: vw, vh: vh, entry: true, small: vw <= 768 || vh <= 560,
                 pill: { left: 0, right: 0, top: vh, bottom: vh, width: 0, height: 0 },
                 wa: null, dockTop: vh, barTop: 0, row: null };
      }
      /* The personal page keeps its dock but no longer carries the news pill,
         and the pill used to be what told him where to stand: the dock's own
         bottom row stands in for it, so he stands on that row's top edge
         exactly as he did when the pill was there. */
      var dockOnly = el('.float-dock');
      if (!dockOnly) return null;
      var dockPill = dockPillBox(dockOnly);
      if (!dockPill) return null;
      var waOnly = el('#whatsapp-float') || el('.whatsapp-float');
      var waBox = waOnly ? box(waOnly) : null;
      return { vw: vw, vh: vh, pill: dockPill,
               wa: (waBox && waBox.width) ? waBox
                 : { left: dockPill.left, right: dockPill.right, top: dockPill.top,
                     bottom: dockPill.bottom, width: 1, height: dockPill.height },
               dockTop: dockPill.top, barTop: 0, row: dockRowUnion(dockOnly),
               spans: dockSpans(dockOnly), rest: restPoint(vw), small: vw <= 768 || vh <= 560 };
    }

    var P = box(pillEl);
    if (!P || !P.width) return null;

    /* the dock row is measured from the dock itself: the WhatsApp button left
       the dock, and the robot must not vanish because of it */
    var waEl = el('#whatsapp-float') || el('.whatsapp-float');
    var W = waEl ? box(waEl) : null;
    if (!W || !W.width) {
      var dockRow = el('.float-dock');
      var d = dockRow ? box(dockRow) : null;
      W = (d && d.width) ? d : { left: P.left, right: P.right, top: P.top, bottom: P.bottom,
                                 width: 1, height: P.height };
    }

    var dockTop = P.top;
    var dock = el('.float-dock');
    if (dock) {
      var d = box(dock);
      if (d && d.height > 0 && d.height < vh * 0.5) dockTop = Math.min(dockTop, d.top);
    }
    /* the news bar is a full-width strip across the bottom edge. It is not part
       of the dock row, so the low walk has to stop at its top edge or he walks
       across the headlines. */
    var barTop = 0;
    var nb = el('#news-bar');
    if (nb) {
      var nbx = box(nb);
      if (nbx && nbx.height > 0 && nbx.height < vh * 0.4) barTop = nbx.top;
    }
    /* the row of buttons along the bottom bar: on a phone that strip is the
       lane he walks, so its box is measured from the buttons themselves */
    var row = null, spans = [];
    var dockRowEl = el('.float-dock');
    if (dockRowEl) {
      var btns = dockRowEl.querySelectorAll('a, button');
      for (var i = 0; i < btns.length; i++) {
        /* the assistant button floats above the row, so it is not part of it */
        if (btns[i].id === 'ai-chat-btn') continue;
        var rb = box(btns[i]);
        if (!rb || !rb.width || !rb.height) continue;
        spans.push({ left: rb.left, right: rb.right });
        if (!row) row = { left: rb.left, right: rb.right, top: rb.top, bottom: rb.bottom };
        else {
          row.left = Math.min(row.left, rb.left);
          row.right = Math.max(row.right, rb.right);
          row.top = Math.min(row.top, rb.top);
          row.bottom = Math.max(row.bottom, rb.bottom);
        }
      }
    }
    return { vw: vw, vh: vh, pill: P, wa: W, dockTop: dockTop, barTop: barTop, row: row,
             spans: spans, rest: restPoint(vw), small: vw <= 768 || vh <= 560 };
  }

  /* The widest empty stretch of the dock row. He stands there rather than on
     the row's end, so no control ever sits under him and a tap meant for one
     of them cannot land on him instead. */
  function widestGap(spans, row) {
    if (!row) return null;
    var edges = (spans || []).slice().sort(function (a, b) { return a.left - b.left; });
    var best = null, cursor = row.left, i, gap;
    for (i = 0; i < edges.length; i++) {
      gap = edges[i].left - cursor;
      if (gap > 0 && (!best || gap > best.right - best.left)) best = { left: cursor, right: edges[i].left };
      cursor = Math.max(cursor, edges[i].right);
    }
    gap = row.right - cursor;
    if (gap > 0 && (!best || gap > best.right - best.left)) best = { left: cursor, right: row.right };
    return best;
  }

  /* route in viewport pixels; a and b are [x, feetY] */
  function buildRoute(g) {
    if (g.entry) {
      /* in fast from the right edge, then he stops at the bottom centre and
         stays: there is no dock to walk along on the entry page */
      var eFeet = g.vh - (g.small ? 6 : 10);
      var eMid = Math.round(g.vw / 2);
      var eFrom = g.vw + 70;
      var eDur = clamp((eFrom - eMid) / 800, 0.8, 1.5);
      var entry = [
        { mode: 'walk', dur: eDur, a: [eFrom, eFeet], b: [eMid, eFeet], lift: 0 },
        { mode: 'idle', dur: 3600, a: [eMid, eFeet], b: [eMid, eFeet], lift: 0 }
      ];
      var et = 0, ei;
      for (ei = 0; ei < entry.length; ei++) {
        entry[ei].t0 = et;
        et += entry[ei].dur;
        entry[ei].t1 = et;
      }
      cycle = et;
      return entry;
    }

    /* Where he settles: beside the assistant's face and above the Top News
       label, on a phone and on a desktop alike. He walks in at that height, in
       front of the dock's icons rather than behind them, takes one short step
       out and one back, and then stays there. */
    var rest = g.rest || { x: g.vw - (g.small ? 34 : 66), y: g.dockTop };
    var restX = Math.max(24, rest.x);
    var restY = rest.y + feetShift;
    var outX = Math.max(24, restX - (g.small ? 90 : 170));

    /* On a phone his lane is the bottom row itself: he walks between the Top
       News button and the WhatsApp button at one fixed height and never rises
       into the page, so he cannot cover a heading or a line of text while the
       visitor reads (Dec 2026). */
    if (g.small && g.pill && g.pill.top) {
      var laneRight = (g.pill.left ? g.pill.left - 10 : restX);
      var laneLeft = (g.wa && g.wa.right ? g.wa.right + 10 : Math.max(24, laneRight - 220));
      if (laneLeft > laneRight - 60) laneLeft = Math.max(24, laneRight - 160);
      restX = Math.max(24, laneRight);
      outX = Math.max(24, laneLeft);
      restY = (g.pill.top - 6) + feetShift;
    }
    var inFrom = g.vw + 60;

    var segs = [
      { mode: 'walk', dur: 1.3, a: [inFrom, restY], b: [restX, restY], lift: 0 },
      { mode: 'idle', dur: 2.6, a: [restX, restY], b: [restX, restY], lift: 0 },
      { mode: 'walk', dur: 1.7, a: [restX, restY], b: [outX, restY], lift: 0 },
      { mode: 'idle', dur: 1.8, a: [outX, restY], b: [outX, restY], lift: 0 },
      { mode: 'walk', dur: 1.7, a: [outX, restY], b: [restX, restY], lift: 0 },
      { mode: 'idle', dur: CFG.rest, a: [restX, restY], b: [restX, restY], lift: 0 }
    ];
    var t = 0, i;
    for (i = 0; i < segs.length; i++) {
      var s = segs[i];
      s.t0 = t;
      t += s.dur;
      s.t1 = t;
    }
    cycle = t;                 /* the real length of one cycle, in seconds */
    return segs;
  }

  function smooth(u) { return u * u * (3 - 2 * u); }

  function sample(t) {
    t = t % (cycle || CFG.loop);
    var s = route[route.length - 1], i;
    for (i = 0; i < route.length; i++) {
      if (t < route[i].t1) { s = route[i]; break; }
    }
    var u = s.t1 > s.t0 ? clamp((t - s.t0) / (s.t1 - s.t0), 0, 1) : 1;
    var e = (s.mode === 'crouch' || s.mode === 'land') ? smooth(u) : u;
    var x = s.a[0] + (s.b[0] - s.a[0]) * e;
    var y = s.a[1] + (s.b[1] - s.a[1]) * e;
    var air = 0, d;

    if (s.mode === 'air') {
      air = 4 * u * (1 - u);
      y -= s.lift * air;
    }
    if (s.hops) {
      for (i = 0; i < s.hops.length; i++) {
        d = Math.abs(t - s.hops[i]) / 0.21;
        if (d < 1) air = Math.max(air, Math.pow(Math.cos(d * Math.PI / 2), 2));
      }
      if (air > 0) y -= s.lift * air;
    }
    if (s.mode === 'idle') {
      /* a breath, so ten seconds of standing does not look frozen */
      y -= 1.6 * (0.5 - 0.5 * Math.cos((t - s.t0) * Math.PI));
    }
    if (s.mode === 'crouch') y += 3.2 * Math.sin(Math.PI * u);
    if (s.mode === 'land') y += 2.2 * (1 - Math.sin(Math.PI * u));

    var dx = s.b[0] - s.a[0];
    var lean = Math.abs(dx) > 1 ? clamp(dx * 0.045, -3.4, 3.4) : 0;
    if (air > 0.01) lean += (dx >= 0 ? 3 : -3) * air;

    return {
      x: x, y: y, air: air, lean: lean, mode: s.mode,
      gait: Math.abs(dx) > 1 && (s.mode === 'walk' || s.mode === 'air' || s.mode === 'idle')
    };
  }

  /* ---------------------------------------------------------------- canvas */
  function sizeStage() {
    sample(0);                 /* the first call sets `cycle`: one full lap */
    var L = cycle || CFG.loop;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, i, s;
    for (i = 0; i <= 160; i++) {
      s = sample(L * i / 160);
      minX = Math.min(minX, s.x - artW * 0.75);
      maxX = Math.max(maxX, s.x + artW * 0.75);
      minY = Math.min(minY, s.y - H * 1.15);
      maxY = Math.max(maxY, s.y + H * 0.40);
    }
    minX = clamp(minX, 0, geo.vw); maxX = clamp(maxX, 0, geo.vw);
    minY = clamp(minY, 0, geo.vh); maxY = clamp(maxY, 0, geo.vh);

    var w = Math.max(40, Math.round(maxX - minX));
    var h = Math.max(40, Math.round(maxY - minY));
    dpr = Math.min(2, win.devicePixelRatio || 1);
    geo.ox = Math.round(minX);
    geo.oy = Math.round(minY);
    /* inside the dock the stage is positioned against that element, so its
       coordinates are shifted by the dock's own corner */
    var offX = 0, offY = 0;
    if (stage.parentNode && stage.parentNode !== doc.body) {
      var pr = stage.parentNode.getBoundingClientRect();
      offX = -(pr.left + (stage.parentNode.clientLeft || 0));
      offY = -(pr.top + (stage.parentNode.clientTop || 0));
    }
    stage.style.left = Math.round(geo.ox + offX) + 'px';
    stage.style.top = Math.round(geo.oy + offY) + 'px';
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }

  /* No disc. He stands on a soft contact shadow, tight to the ground, and a
     faint rim hugs the silhouette so the white shell still separates from a
     light page. Both are tuned per theme. */
  /* a tight, faint ground shadow. Only there because a glow cannot say where
     the ground is; small enough that it never reads as a shape. */
  function contact(cx, fy) {
    var light = isLight();
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(0,0,0,' + (light ? 0.20 : 0.42) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(cx, fy);
    ctx.scale(artW * 0.17, Math.max(1.6, H * 0.014));
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.restore();
  }

  /* his own light: a cyan glow traced from the frame's silhouette, drawn
     additively so it reads as the body lighting up, never as a backdrop */
  function glowLayer(f, dx, dy, dw, dh) {
    var sw = CFG.sprite.cellW, sh = CFG.sprite.cellH;
    var boost = isLight() ? 1.2 : 1.0;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = 'rgba(0,212,255,0.95)';
    ctx.globalAlpha = 0.26 * boost;
    ctx.shadowBlur = 20;
    ctx.drawImage(glowSheet, f * sw, 0, sw, sh, dx, dy, dw, dh);
    ctx.globalAlpha = 0.42 * boost;
    ctx.shadowBlur = 8;
    ctx.drawImage(glowSheet, f * sw, 0, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }

  function walkFrame() {
    var n = CFG.sprite.walkFrames;
    var f = Math.floor((phase / (Math.PI * 2)) * n) % n;
    return f < 0 ? f + n : f;
  }

  function frameIndex(s, stand) {
    if (stand) return CFG.sprite.standFrame;
    if (s.air > 0.35) return CFG.sprite.airFrame;
    return walkFrame();
  }

  function draw(s, stand) {
    var w = cv.width / dpr, h = cv.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!ready) return;

    var cx = s.x - geo.ox, fy = s.y - geo.oy;

    contact(cx, fy);

    var f = frameIndex(s, stand);
    var dw = CFG.sprite.cellW * H / artH;
    var dh = CFG.sprite.cellH * H / artH;
    var dx = cx - CFG.sprite.anchorX * H / artH;
    var dy = fy - CFG.sprite.anchorY * H / artH;

    glowLayer(f, dx, dy, dw, dh);
    ctx.drawImage(img,
      f * CFG.sprite.cellW, 0, CFG.sprite.cellW, CFG.sprite.cellH,
      dx, dy, dw, dh);

    if (hit) {
      /* the box is position:fixed, so it needs the canvas's place ON SCREEN.
         It used to add the stage's own style offset (a relative value such as
         -16px), which parked the tap box at the top of the page while the
         character walked along the dock - so a tap on him hit nothing. */
      var cr = cv.getBoundingClientRect();
      var hx = Math.round(cr.left + dx), hy = Math.round(cr.top + dy), hw = Math.round(dw), hh = Math.round(dh);
      if (hx !== hit._x || hy !== hit._y || hw !== hit._w || hh !== hit._h) {
        hit._x = hx; hit._y = hy; hit._w = hw; hit._h = hh;
        hit.style.left = hx + 'px';
        hit.style.top = hy + 'px';
        hit.style.width = hw + 'px';
        hit.style.height = hh + 'px';
      }
    }
  }

  /* ------------------------------------------------------------------ loop */
  function tick(ts) {
    if (!running) return;
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    var t = (ts - started) / 1000;
    var s = sample(t);

    if (s.gait && prev) {
      var dx = s.x - prev.x, dy = s.y - prev.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.05 && dt > 0) {
        phase += Math.PI * 2 * clamp((d / dt) / 84, 0.30, 1.35) * dt;
      }
    } else {
      /* bring the legs together when he stops */
      phase += (Math.round(phase / Math.PI) * Math.PI - phase) * Math.min(1, dt * 9);
    }
    prev = s;
    cur = s;
    curT = t;

    speak();

    draw(s);

    /* once the sprite is on the canvas its real ink can be measured, which is
       what lines his feet up with the bottom bar. One correction, one rebuild. */
    if (!feetReady && geo && geo.small && geo.row && s.mode === 'idle') {
      draw(s, true);                 /* a standing pose, so the measure is stable */
      var im = inkMetrics(s);
      if (im) {
        feetReady = true;
        feetShift = -im.bottom;
        route = buildRoute(geo);
        sizeStage();
        s = sample((ts - started) / 1000);
        draw(s);
      }
    }

    if (shot.visible) placeBubble(s);

    /* the dock can move under him: a late web font, an image, the phone's
       URL bar, a rotation. Check twice a second and follow it. */
    if (ts - checkAt > 500) {
      checkAt = ts;
      verifyLayout();
    }

    rafId = raf(tick);
  }

  /* ---------------------------------------------------------------- bubble */
  function pick() {
    var set = strings();
    if (shot.count === 0) return set.welcome;
    if (shot.count === 1 && set.rotate[0]) return set.rotate[0];
    if (shot.count === 2 && set.rotate[1]) return set.rotate[1];
    return set.again || set.rotate[2] || set.welcome;
  }

  function speak() {
    if (reduced() || !running || !cur || engaged) return;
    /* a page can ask him to keep quiet: on the RSS page his line would land on
       the band, which is the page's own content */
    if (doc.body && doc.body.hasAttribute('data-no-welcome')) return;
    if (panelOpen()) return;              /* never over something that is open */
    if (shot.visible) return;             /* one line at a time */
    var t = now();
    if (!due) due = t;
    if (t < due) return;
    var isAr = lang() === 'ar';
    var line = pick();
    shot.count++;
    bubText.textContent = line;
    bub.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    bub.style.maxWidth = (geo.small ? 300 : 280) + 'px';
    bub.style.fontSize = (geo.small ? 12 : 15) + 'px';

    shot.visible = true;
    if (placeBubble(cur) === false) {
      /* no room for the line without covering something: no line this time */
      shot.visible = false;
      shot.count--;
      due = t + 12000;
      return;
    }
    bub.classList.add('is-on');
    clearTimeout(shot.hideTimer);
    shot.hideTimer = setTimeout(hideBubble, readTime(line));

    /* three welcome lines ten seconds apart from the moment he lands, then one
       every minute, until the visitor opens the chat or types */
    due = (shot.count < SCRIPT.length) ? (seqStart + SCRIPT[shot.count]) : (t + CFG.gapRest);
  }

  /* a beat to register the line, then reading time at readWpm */
  function readTime(text) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    var ms = (CFG.readBeat + words / CFG.readWpm * 60) * 1000;
    return Math.max(CFG.bubbleMin, Math.round(ms));
  }

  function hideBubble() {
    shot.visible = false;
    bub.classList.remove('is-on');
  }

  /* the bubble sits just above his head, wherever that is */
  function bubbleAnchorY(s) { return s.y - H - 12; }

  /* Where the drawn character actually is. The canvas is a wide strip with a
     lot of transparent room around the sprite, so the ink is measured once
     from the pixels: how wide he is, and where his head and feet sit relative
     to the point he stands on. */
  var inkM = null;
  function inkMetrics(s) {
    if (inkM) return inkM;
    if (!cv || !ctx || !cv.width || !cv.height) return null;
    try {
      var w = cv.width, h = cv.height, d = ctx.getImageData(0, 0, w, h).data;
      var x0 = w, x1 = -1, y0 = h, y1 = -1, x, y, row;
      for (y = 0; y < h; y++) {
        row = y * w * 4;
        for (x = 0; x < w; x++) {
          if (d[row + x * 4 + 3] > 24) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < 0) return null;
      var r = cv.getBoundingClientRect(), sx = r.width / w, sy = r.height / h;
      inkM = { w: (x1 - x0 + 1) * sx,
               top: r.top + y0 * sy - s.y,
               bottom: r.top + (y1 + 1) * sy - s.y };
    } catch (e) { return null; }
    return inkM;
  }

  /* The controls the line must never sit on: the dock, the floats, the calls
     to action and the social row. Page text is not in here on purpose - the
     line has no pointer events, so it never blocks a tap, and holding it to
     empty space would push it up into the middle of the page. */
  var GUARDS = '#news-float, #news-fab, #whatsapp-float, .dock-item, .dock a, .dock button,' +
               ' .ai-chat-btn, .chat-send, .entry-float, .home-float, .contact-float,' +
               ' .hero-cta a, .hero-socials a, .social-link';
  var guardCache = { at: 0, list: [] };
  function shown(e) {
    for (var n = e; n && n.nodeType === 1; n = n.parentNode) {
      var cs = win.getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    return true;
  }
  function guardsNow() {
    var t = Date.now();
    if (t - guardCache.at < 400) return guardCache.list;
    var list = [], nodes = doc.querySelectorAll(GUARDS);
    for (var i = 0; i < nodes.length; i++) {
      var e = nodes[i];
      var r = box(e);
      if (!r || r.width < 6 || r.height < 6) continue;
      if (r.bottom < 0 || r.top > geo.vh) continue;
      if (r.right < 0 || r.left > geo.vw) continue;
      if (!shown(e)) continue;
      list.push(r);
    }
    guardCache = { at: t, list: list };
    return list;
  }

  /* His line sits directly above his head on every screen size. On a phone
     that keeps it down at the bottom with him instead of floating over the
     middle of the page; if it would land on a dock button it steps aside
     rather than climbing up over the page. */
  function placeBubble(s) {
    var bw = bub.offsetWidth, bh = bub.offsetHeight;
    if (!bw || !bh) return;

    var pad = 10;
    bub.classList.remove('is-side');

    var left = clamp(s.x - bw / 2, pad, Math.max(pad, geo.vw - bw - pad));
    var top = bubbleAnchorY(s) - bh;

    /* never sit on a control: lift just clear of the topmost thing the line
       would cover, and no further. On a phone the dock, the social row and
       the calls to action are all down at the bottom with him, so this is
       what keeps the line over empty space instead of over a button. */
    var guards = guardsNow();
    for (var i = 0; i < 6; i++) {
      var minTop = Infinity;
      for (var j = 0; j < guards.length; j++) {
        var r = guards[j];
        if (left < r.right + 6 && left + bw > r.left - 6 &&
            top < r.bottom + 6 && top + bh > r.top - 6 && r.top < minTop) minTop = r.top;
      }
      if (minTop === Infinity) break;
      top = minTop - bh - 8;
    }
    /* it stays at the bottom with him: if clearing everything would drag it up
       the page, it stays put instead */
    var lowest = bubbleAnchorY(s) - bh - 90;
    if (top < lowest) top = lowest;
    if (top < pad) top = pad;

    /* his line used to land on whatever was behind him — a room card, a
       certificate card, the Follow panel. It now only speaks where it would
       cover no content block; over content he stays quiet and just walks
       (Dec 2026). */
    if (hitsContent(left, top, bw, bh)) return false;

    bub.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
    bub.style.setProperty('--tail-x', Math.round(clamp(s.x - left, 22, Math.max(22, bw - 22))) + 'px');
    return true;
  }

  /* the blocks a line must never sit on top of */
  var CONTENT_SEL = '.ncc, .cm-item, .nc, .tn-card, .cm-room, .cm-panel, .port-item-card, article, ' +
                    '.follow-panel, .follow-box, table, form, .cp-card, .hero-card, .sl-card, .box, ' +
                    '.dsc-check, .dsc-body, .ds-stat, .ds-thread';
  function hitsContent(left, top, bw, bh) {
    var nodes;
    try { nodes = doc.querySelectorAll(CONTENT_SEL); } catch (e) { return false; }
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.getClientRects || !n.getClientRects().length) continue;
      if (n.closest && n.closest('.drr-welcome, .tour-veil, .tour-card')) continue;
      var r = n.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (left < r.right - 2 && left + bw > r.left + 2 && top < r.bottom - 2 && top + bh > r.top + 2) return true;
    }
    return false;
  }

  /* -------------------------------------------------------------- triggers */
  function onScroll() {
    var y = win.pageYOffset || doc.documentElement.scrollTop || 0;
    if (y > lastScrollY + 40) {
      lastScrollY = y;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(speak, 220);
    } else if (y < lastScrollY) {
      lastScrollY = y;
    }
  }


  /* ------------------------------------------------------------- panels */
  /* every window that can open over him: while one is up he steps behind it
     and comes back to the same place when it closes */
  function shown(e) {
    if (!e) return false;
    var cs = win.getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function panelOpen() {
    /* the assistant panel keeps its "active" class after it is closed and is
       hidden by display, so every test here is "is it really on screen" */
    var m = doc.getElementById('ai-chat-modal');
    if (m && m.classList.contains('active') && shown(m)) return true;
    var d = doc.getElementById('nd-drawer');
    if (d && d.classList.contains('open') && shown(d)) return true;
    var nl = doc.querySelector('.nav-links.open');
    if (nl && shown(nl)) return true;
    var nm = doc.getElementById('news-modal');
    if (nm && !nm.hidden && shown(nm)) return true;
    var fm = doc.getElementById('follow-modal');
    if (fm && !fm.hidden && shown(fm)) return true;
    var fp = doc.querySelector('.follow-pop');
    if (fp && !fp.hidden && shown(fp)) return true;
    var wl = doc.getElementById('drr-welcome');
    if (wl && !wl.hidden && shown(wl)) return true;
    var tr = doc.getElementById('tour-card');
    if (tr && !tr.hidden && shown(tr)) return true;
    var cp = doc.getElementById('contact-pop');
    if (cp && !cp.hidden && shown(cp)) return true;
    return false;
  }

  /* once the visitor talks to him the minute-by-minute prompt is noise */
  function engage() {
    if (engaged) return;
    engaged = true;
    clearTimeout(shot.hideTimer);
    hideBubble();
  }

  /* ------------------------------------------------------------------ boot */
  function placeStage() {
    var dockEl = el('.float-dock');
    var want = (geo && geo.small && dockEl) ? dockEl : doc.body;
    if (stage.parentNode !== want) want.appendChild(stage);
    if (want === doc.body) stage.classList.remove('in-dock');
    else stage.classList.add('in-dock');
  }

  function layoutAll() {
    geo = measure();
    if (!geo) return false;
    H = geo.small ? CFG.heightSmall : CFG.height;
    artW = CFG.sprite.cellW * H / artH;
    route = buildRoute(geo);
    placeStage();
    sizeStage();
    inkM = null;            /* the canvas was resized: measure the ink again */
    return true;
  }

  function verifyLayout() {
    var m = measure();
    if (!m) return;
    if (m.entry || geo.entry) {
      /* the entry page has no dock to follow: only the viewport can change */
      if (m.vw === geo.vw && m.vh === geo.vh && m.small === geo.small) return;
      if (!layoutAll()) return;
      if (shot.visible && cur) placeBubble(cur);
      return;
    }
    if (Math.abs(m.dockTop - geo.dockTop) < 2 && Math.abs(m.pill.top - geo.pill.top) < 2 &&
        Math.abs(m.pill.left - geo.pill.left) < 2 && Math.abs(m.wa.top - geo.wa.top) < 2 &&
        m.vw === geo.vw && m.vh === geo.vh && m.small === geo.small) return;
    if (!layoutAll()) return;          /* rebuild the route where it is now */
    if (shot.visible && cur) placeBubble(cur);
  }

  function start(resume) {
    if (running || !route) return;
    running = true;
    started = now() - (resume || 0) * 1000;
    lastTs = 0;
    prev = null;
    phase = 0;
    landed = false;
    rafId = raf(tick);
  }

  function stop() {
    running = false;
    if (rafId) caf(rafId);
    rafId = 0;
  }

  function frozen() {
    if (!route) return;
    var s = sample(0);
    s.mode = 'idle';
    s.gait = false;
    s.air = 0;
    draw(s, true);
  }

  function applyMotionPref() {
    if (reduced()) {
      stop();
      hideBubble();
      frozen();                       /* one frozen pose, no bubble, ever */
    } else {
      start();
    }
  }

  function onResize() {
    clearTimeout(onResize._t);
    onResize._t = setTimeout(function () {
      var keep = curT;
      stop();
      if (!layoutAll()) { stage.style.display = 'none'; return; }
      stage.style.display = '';
      if (reduced()) { hideBubble(); frozen(); }
      else {
        start(keep);                    /* carry on from where he was */
        if (shot.visible && cur) placeBubble(cur);
      }
    }, 160);
  }

  function loadArt() {
    img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      buildGlow();
      ready = true;
      if (reduced()) frozen();
    };
    img.onerror = function () {
      if (triedPng) return;
      triedPng = true;
      img.src = CFG.sprite.src.replace(/\.webp$/, '.png');
    };
    img.src = CFG.sprite.src;
  }

  function buildGlow() {
    var c = doc.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#00d4ff';
    g.fillRect(0, 0, c.width, c.height);
    glowSheet = c;
  }

  var tries = 0;
  function init() {
    if (stage) return;                             /* already up */
    /* on the inner pages the dock is built by dock.js a moment after this file,
       so a missing dock is waited for rather than taken as "no dock here" */
    var first = measure();
    if (!first) {
      if (tries++ < 40) { setTimeout(init, 250); return; }
      return;
    }
    /* The decision belongs to the click, not to this moment: the assistant
       wires itself up a beat after the page starts, and deciding here used to
       cost him every click on the page for good. The box is always live; a
       click with nothing to open simply does nothing. */
    CFG.clickOpensChat = true;
    visitStart = now();

    /* one of each, always: a second init used to leave the old stage and the
       old click box in the page, and the box on top was the one with no
       handlers on it */
    Array.prototype.forEach.call(doc.querySelectorAll('.mascot-stage, .mascot-hit, .mascot-bubble'), function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    stage = doc.createElement('div');
    stage.className = 'mascot-stage';
    stage.setAttribute('aria-hidden', 'true');
    cv = doc.createElement('canvas');
    cv.className = 'mascot-canvas';
    stage.appendChild(cv);
    /* The stage is a full-width strip he walks along, so it must not take a
       click meant for the page under it. This box follows the character and is
       the only part of the stage that accepts a click. */
    hit = doc.createElement('div');
    hit.className = 'mascot-hit';
    /* The box is his alone and it has to be above the dock: the dock's icons
       sit at 1600 on this site and his strip at 1300, so a tap on him there
       went to the button in front of him. The box is invisible; only it moves
       up, and the character is drawn exactly where he was. */
    doc.body.appendChild(hit);
    doc.body.appendChild(stage);

    bub = doc.createElement('div');
    bub.className = 'mascot-bubble';
    bub.setAttribute('aria-hidden', 'true');
    bubText = doc.createElement('span');
    bubText.className = 'mascot-bubble-text';
    bub.appendChild(bubText);
    doc.body.appendChild(bub);

    if (CFG.clickOpensChat) {
      stage.classList.add('is-live');
      hit.classList.add('is-live');
      hit.setAttribute('role', 'button');
      hit.setAttribute('tabindex', '0');
      hit.setAttribute('aria-label', strings().welcome);
      var open = function () {
        /* asked at the moment of the click, in the order the page offers it:
           the page's own opener, then the assistant button, then the panel */
        if (typeof win.openAIChat === 'function') {
          try { win.openAIChat(); } catch (e) {}
          /* if it opened, stop here: pressing the button as well would toggle
             the panel straight back shut */
          var mm = doc.getElementById('ai-chat-modal');
          if (mm && mm.classList.contains('active')) return true;
        }
        var b = el('#ai-chat-btn');
        if (b && typeof b.click === 'function') {
          b.click();
          var m2 = doc.getElementById('ai-chat-modal');
          return !!(m2 && m2.classList.contains('active'));
        }
        var m = doc.getElementById('ai-chat-modal');
        if (m) {
          m.classList.add('active');
          m.setAttribute('aria-hidden', 'false');
          return true;
        }
        return false;
      };
      /* what real control, if any, is under the pointer right now */
      /* he walks along the bottom bar where the dock buttons live, so a tap on
         him must not become a tap on whatever button he is standing in front
         of: only a field or a real link keeps the click, and a button under
         him is ignored so that his own body takes the tap */
      var CONTROL = 'a[href], input, select, textarea';
      /* the dock is where he walks: its icons are not "a control underneath",
         they are what he is standing in front of. A tap there is a tap on him. */
      var DOCK = '.float-dock, .news-fab, .whatsapp-float, .ai-chat-btn, #ai-chat-btn,' +
                 ' .home-float, .contact-float, #news-float, .entry-float, .mascot-stage, .mascot-hit';
      function dockish(n) {
        try { return !!(n && n.closest && n.closest(DOCK)); } catch (e) { return false; }
      }
      function controlUnder(x, y) {
        try {
          var stack = document.elementsFromPoint(x, y) || [];
          for (var i = 0; i < stack.length; i++) {
            var n = stack[i];
            if (stage.contains(n)) continue;
            var c = n.closest ? n.closest(CONTROL) : null;
            /* the first control in the stack decides: if it is one of the dock
               icons he is standing in front of, the tap is his and the page
               behind the dock does not get it either */
            if (c) return dockish(c) ? null : c;
            if (dockish(n)) return null;
          }
        } catch (err) {}
        return null;
      }
      /* he walks across the page, so a click on him can be a click meant for
         whatever he is standing in front of. The control underneath keeps it. */
      hit.addEventListener('mousedown', function (e) {
        var u = controlUnder(e.clientX, e.clientY);
        /* a dock icon is never "the control underneath", here as well */
        hit._pass = (u && !dockish(u)) ? u : null;
        if (hit._pass) e.preventDefault();   /* do not pull focus onto the mascot */
      });
      /* the dock's own box decides, whatever the element stack says: a tap
         inside the dock while he is there is a tap on him */
      function overDock(x, y) {
        var nodes = doc.querySelectorAll('.float-dock, .news-fab, .whatsapp-float, #news-float, .home-float, .contact-float, #ai-chat-btn');
        for (var i = 0; i < nodes.length; i++) {
          var r = nodes[i].getBoundingClientRect();
          if (r.width && r.height && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
        }
        return false;
      }
      hit.addEventListener('click', function (e) {
        var under = overDock(e.clientX, e.clientY) ? null : (hit._pass || controlUnder(e.clientX, e.clientY));
        hit._pass = null;
        if (under) {
          e.stopPropagation();
          e.preventDefault();
          if (/^(input|textarea|select)$/i.test(under.tagName)) {
            if (under.focus) under.focus();
            if (under.type === 'checkbox' || under.type === 'radio' || under.type === 'submit') under.click();
          } else if (typeof under.click === 'function') {
            under.click();
          }
          return;
        }
        /* the page closes the panel on any click outside it, and this click is
           outside it: keep it from reaching that handler. Some of the dock's
           own handlers run anyway, so the open is re-asserted once the event
           has finished travelling. */
        e.stopPropagation();
        open();
        setTimeout(function () {
          var m = doc.getElementById('ai-chat-modal');
          if (m && !m.classList.contains('active')) open();
        }, 0);
      });
      /* The dock's icons sit above him on the page (the WhatsApp button is at
         1600, his strip at 1300), so at those points the browser never sends
         the tap to him at all. This listens first, on the way down: if the
         pointer is on his body and the thing in front of it is one of the dock
         controls, he takes the tap and the control does not. */
      doc.addEventListener('click', function (e) {
        if (!hit || !hit.getBoundingClientRect) return;
        var r = hit.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        var top = null;
        try { top = doc.elementFromPoint(e.clientX, e.clientY); } catch (err) { top = null; }
        if (!top || !dockish(top)) return;
        e.preventDefault();
        e.stopPropagation();
        open();
      }, true);
      hit.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
          e.preventDefault();
          open();
        }
      });
    }

    ctx = cv.getContext('2d');
    artH = CFG.sprite.artH;
    if (!layoutAll()) { stage.style.display = 'none'; return; }
    loadArt();

    if (mqReduce) {
      if (mqReduce.addEventListener) mqReduce.addEventListener('change', applyMotionPref);
      else if (mqReduce.addListener) mqReduce.addListener(applyMotionPref);
    }
    win.addEventListener('resize', onResize, { passive: true });
    win.addEventListener('orientationchange', onResize, { passive: true });
    win.addEventListener('scroll', onScroll, { passive: true });

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { stop(); hideBubble(); }
      else if (!reduced()) start(curT);
    });

    /* a language switch retires whatever is on screen, so the next line
       comes back in the new language */
    doc.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-lang]') : null;
      if (t) hideBubble();
    }, true);

    /* the viewport, the fonts and the dock itself all settle a moment after
       load: measure once more when they do */
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
      doc.fonts.ready.then(function () { if (route) onResize(); });
    }
    win.addEventListener('load', onResize);
    /* and once more at load, when every deferred script (the dock among them)
       has run: a page that had no dock at first paint gets him here */
    win.addEventListener('load', function () { if (!stage) { tries = 0; init(); } });
    setTimeout(onResize, 400);

    /* the bubble script starts when he lands */
    seqStart = now();
    due = seqStart;

    /* he steps behind anything that opens over him, and comes back after */
    doc.body.classList.toggle('mascot-behind', panelOpen());
    setInterval(function () {
      doc.body.classList.toggle('mascot-behind', panelOpen());
    }, 400);

    /* the visitor answering him stops the minute-by-minute prompt */
    doc.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'chat-input') engage();
    }, true);
    doc.addEventListener('click', function (e) {
      var t = e.target && e.target.closest
        ? e.target.closest('.ai-chat-btn, #ai-chat-btn, .mascot-hit, #ai-chat-btn') : null;
      if (t) engage();
    }, true);

    applyMotionPref();
    lastScrollY = win.pageYOffset || 0;
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ==========================================================================
   v35 — the phone header, in one row (Dec 2026)
   On a phone the header is ONE bar. The bell and the way in leave the strip
   and are moved into .nav-actions, the strip is hidden, and the language and
   theme each get their own dropdown trigger. Everything lands in a single
   flex row, so two layers can never overlap.
   Nothing here runs on a desktop: the media query is checked first and the
   DOM is left untouched if it does not match. The CSS keys the one-bar layout
   off <html class="hdr-js">, which this sets only after the move, so a stale
   copy of this file leaves the two-row header standing instead of a broken one.
   ========================================================================== */
(function () {
  try {
    var MQ = '(max-width: 768px), (pointer: coarse) and (max-height: 560px)';
    if (!window.matchMedia) return;
    var mqList = window.matchMedia(MQ);

    var tries = 0;
    var built = false;
    var langOrigParent = null, langOrigNext = null;
    var themeOrigParent = null, themeOrigNext = null;
    var lb = null, tb = null, lp = null, tp = null;

    function restoreDesktop() {
      document.documentElement.classList.remove('hdr-js');
      if (lb) lb.style.display = 'none';
      if (tb) tb.style.display = 'none';
      if (lp) lp.style.display = 'none';
      if (tp) tp.style.display = 'none';
      var langEl = document.getElementById('lang-switcher') || document.querySelector('.lang-switcher');
      var themeEl = document.querySelector('.theme-wrap');
      if (langEl && langOrigParent && langEl.parentNode !== langOrigParent) {
        langOrigParent.insertBefore(langEl, langOrigNext && langOrigNext.parentNode === langOrigParent ? langOrigNext : null);
      }
      if (themeEl && themeOrigParent && themeEl.parentNode !== themeOrigParent) {
        themeOrigParent.insertBefore(themeEl, themeOrigNext && themeOrigNext.parentNode === themeOrigParent ? themeOrigNext : null);
      }
      document.querySelectorAll('.hdr-seg-lbl').forEach(function (sp) { sp.style.display = 'none'; });
    }

    function applyMobile() {
      if (!built) { build(); return; }
      var actions = document.querySelector('.nav-actions');
      var langEl = document.getElementById('lang-switcher') || document.querySelector('.lang-switcher');
      var themeEl = document.querySelector('.theme-wrap');
      if (lb) lb.style.display = '';
      if (tb) tb.style.display = '';
      if (lp && langEl) { lp.style.display = ''; lp.appendChild(langEl); }
      if (tp && themeEl) { tp.style.display = ''; tp.appendChild(themeEl); }
      document.querySelectorAll('.hdr-seg-lbl').forEach(function (sp) { sp.style.display = ''; });
      if (actions) document.documentElement.classList.add('hdr-js');
    }

    function onViewportChange() {
      if (mqList.matches) applyMobile();
      else restoreDesktop();
    }
    if (mqList.addEventListener) mqList.addEventListener('change', onViewportChange);
    else if (mqList.addListener) mqList.addListener(onViewportChange);

    function build() {
      if (!mqList.matches) return;
      var actions = document.querySelector('.nav-actions');
      var lang = document.getElementById('lang-switcher') || document.querySelector('.lang-switcher');
      var theme = document.querySelector('.theme-wrap');
      if (!actions) {
        if (++tries < 25) setTimeout(build, 160);
        return;
      }
      if (built) return;
      built = true;
      if (lang) { langOrigParent = lang.parentNode; langOrigNext = lang.nextSibling; }
      if (theme) { themeOrigParent = theme.parentNode; themeOrigNext = theme.nextSibling; }

      lb = document.createElement('button');
      lb.type = 'button';
      lb.className = 'hdr-trig hdr-lang';
      lb.setAttribute('aria-haspopup', 'true');
      lb.setAttribute('aria-expanded', 'false');
      lb.setAttribute('aria-label', 'Language');
      lb.innerHTML = '<span class="hdr-trig-txt">EN</span>';

      tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'hdr-trig hdr-theme';
      tb.setAttribute('aria-haspopup', 'true');
      tb.setAttribute('aria-expanded', 'false');
      tb.setAttribute('aria-label', 'Theme');
      tb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<g class="hdr-ic-moon"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></g>' +
        '<g class="hdr-ic-sun" style="display:none"><circle cx="12" cy="12" r="4"/>' +
        '<path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/></g>' +
        '</svg>';

      lp = document.createElement('div');
      lp.className = 'hdr-panel hdr-lang-panel';
      tp = document.createElement('div');
      tp.className = 'hdr-panel hdr-theme-panel';

      var first = actions.firstChild;
      if (theme) actions.insertBefore(tb, first);
      if (lang) actions.insertBefore(lb, theme ? tb : first);
      if (lang) { actions.appendChild(lp); lp.appendChild(lang); }
      if (theme) { actions.appendChild(tp); tp.appendChild(theme); }

      /* the bell and the way in join the same row, left of the hamburger.
         Both are built by other scripts, so keep looking for them. */
      function sync() {
        var burger = actions.querySelector('.nav-toggle');
        var bell = document.querySelector('.top-bar .ntf');
        var entry = document.querySelector('.top-bar .entry-in');
        /* the bell sits first, the way in after it, both left of the hamburger,
           whatever order the two scripts that build them happen to run in */
        if (bell) actions.insertBefore(bell, (entry && entry.parentNode === actions) ? entry : burger);
        if (entry) actions.insertBefore(entry, burger);
      }
      sync();
      var mo = new MutationObserver(sync);
      try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
      setTimeout(sync, 500);
      setTimeout(sync, 1500);
      setTimeout(function () { sync(); try { mo.disconnect(); } catch (e) {} }, 8000);

      /* the one-bar layout may come on: everything it needs is in the row */
      document.documentElement.classList.add('hdr-js');

      function place(panel, trig) {
        var a = actions.getBoundingClientRect();
        var t = trig.getBoundingClientRect();
        if (!a.width || !t.width) return;
        var right = Math.max(0, Math.round(a.right - t.right));
        var maxRight = Math.max(0, Math.round(a.width - 150 - 8));
        panel.style.right = Math.min(right, maxRight) + 'px';
      }

      function close() {
        actions.classList.remove('hdr-open-lang', 'hdr-open-theme');
        if (lb) lb.setAttribute('aria-expanded', 'false');
        if (tb) tb.setAttribute('aria-expanded', 'false');
      }
      function toggle(which) {
        var trig = which === 'lang' ? lb : tb;
        if (!trig) return;
        var open = actions.classList.contains('hdr-open-' + which);
        close();
        if (!open) {
          sync();
          place(which === 'lang' ? lp : tp, trig);
          actions.classList.add('hdr-open-' + which);
          (which === 'lang' ? lb : tb).setAttribute('aria-expanded', 'true');
        }
      }
      if (lb) lb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle('lang'); });
      if (tb) tb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle('theme'); });
      lp.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.lang-btn')) setTimeout(close, 80);
      });
      tp.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.theme-seg-btn')) setTimeout(close, 80);
      });
      document.addEventListener('click', function (e) { if (!actions.contains(e.target)) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      window.addEventListener('resize', function () {
        if (lang) place(lp, lb);
        if (theme) place(tp, tb);
      });

      function paintLang() {
        var t = lb ? lb.querySelector('.hdr-trig-txt') : null;
        var code = (document.documentElement.getAttribute('lang') || 'en').slice(0, 2).toUpperCase();
        if (t && t.textContent !== code) t.textContent = code;
        labelSeg();
      }
      var LAB = { en: { dark: 'Dark', light: 'Light' }, ar: { dark: 'داكن', light: 'فاتح' }, fr: { dark: 'Sombre', light: 'Clair' } };
      function labelSeg() {
        var code = (document.documentElement.getAttribute('lang') || 'en').slice(0, 2);
        var L = (LAB && LAB[code]) || { dark: 'Dark', light: 'Light' };
        if (!theme) return;
        var btns = theme.querySelectorAll('.theme-seg-btn');
        for (var i = 0; i < btns.length; i++) {
          var m = btns[i].getAttribute('data-mode');
          if (m !== 'dark' && m !== 'light') continue;
          var sp = btns[i].querySelector('.hdr-seg-lbl');
          if (!sp) { sp = document.createElement('span'); sp.className = 'hdr-seg-lbl'; btns[i].appendChild(sp); }
          if (sp.textContent !== L[m]) sp.textContent = L[m];
        }
      }
      labelSeg();
      if (theme) { try { new MutationObserver(labelSeg).observe(theme, { childList: true, subtree: true }); } catch (e) {} }
      setTimeout(labelSeg, 800);
      try { new MutationObserver(paintLang).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {}

      function paintTheme() {
        var light = document.body.classList.contains('light-mode') ||
          document.documentElement.classList.contains('theme-light');
        var moon = tb ? tb.querySelector('.hdr-ic-moon') : null;
        var sun = tb ? tb.querySelector('.hdr-ic-sun') : null;
        if (moon) moon.style.display = light ? 'none' : '';
        if (sun) sun.style.display = light ? '' : 'none';
      }
      try { new MutationObserver(paintTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
      paintTheme();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
  } catch (e) {}
})();

/* ---------------------------------------------------------------------------
   One robot: the mascot takes the assistant's place only while it is really
   on screen and its tap box accepts input. No click is simulated here — the
   tap itself is verified in testing with real browser input. If the mascot is
   missing, has no box, or its hit box is not interactive, the class is never
   set and the assistant button stays.
   --------------------------------------------------------------------------- */
(function () {
  try {
    function mark() {
      var stage = document.querySelector('.mascot-stage');
      var hit = document.querySelector('.mascot-hit');
      if (!stage || !hit) return;
      var rs = stage.getBoundingClientRect();
      if (rs.width < 8 || rs.height < 8) return;
      if (getComputedStyle(stage).visibility === 'hidden') return;
      if (getComputedStyle(hit).pointerEvents === 'none') return;
      document.documentElement.classList.add('mascot-takes-over');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(mark, 1200); });
    else setTimeout(mark, 1200);
  } catch (e) {}
})();
