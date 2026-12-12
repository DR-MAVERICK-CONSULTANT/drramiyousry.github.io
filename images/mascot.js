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
     - nothing moves at all under prefers-reduced-motion: one frozen pose,
       no speech bubble, ever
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

    /* How often he speaks: every 20 s for the first five minutes on the page,
       then every 120 s. gapWarm and gapRest are milliseconds. */
    gapWarm: 20000,
    gapRest: 120000,
    warmup: 300000,

    /* The character is not a button. Set this true to let a tap on him open
       the assistant panel the old corner button used to open. */
    clickOpensChat: true,

    /* Wording. Three lines rotate; the welcome comes first, three times.
       One key per language the page offers; a missing key falls back to
       English. */
    strings: {
      en: {
        welcome: "Welcome, you're in the right place",
        rotate: [
          "I'm your AI assistant, ask me anything",
          "Want me to show you what I do",
          "If you're looking for something specific, ask me and I'll help"
        ]
      },
      ar: {
        welcome: "أهلاً بيك في مكانك",
        rotate: [
          "أنا مساعدك الذكي، اسألني أي حاجة",
          "تحب أعرّفك على اللي بقدّمه",
          "لو بتدور على حاجة معينة، اسألني وأنا هساعدك"
        ]
      },
      fr: {
        welcome: "Bienvenue, vous êtes au bon endroit",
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
    var r = e.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom,
             width: r.width, height: r.height };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function isLight() { return doc.body.classList.contains('light-mode'); }

  var mqReduce = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mqReduce && mqReduce.matches); }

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
  var pending = false;
  var scrollTimer = 0, lastScrollY = 0, checkAt = 0, visitStart = 0;

  /* --------------------------------------------------------------- layout */
  function measure() {
    var pillEl = el('#news-float') || el('#news-fab');
    if (!pillEl) return null;

    var vw = doc.documentElement.clientWidth;
    var vh = win.innerHeight;
    var P = box(pillEl);
    if (!P.width) return null;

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
      if (d.height > 0 && d.height < vh * 0.5) dockTop = Math.min(dockTop, d.top);
    }
    /* the news bar is a full-width strip across the bottom edge. It is not part
       of the dock row, so the low walk has to stop at its top edge or he walks
       across the headlines. */
    var barTop = 0;
    var nb = el('#news-bar');
    if (nb) {
      var nbx = box(nb);
      if (nbx.height > 0 && nbx.height < vh * 0.4) barTop = nbx.top;
    }
    return { vw: vw, vh: vh, pill: P, wa: W, dockTop: dockTop, barTop: barTop,
             small: vw <= 768 || vh <= 560 };
  }

  /* route in viewport pixels; a and b are [x, feetY] */
  function buildRoute(g) {
    var segs, i;
    if (g.small) {
      /* the dock is a bar across the bottom. He comes up from under the bottom
         edge, walks low along the bar, then rises above the Top News button. */
      var barTop = g.dockTop;
      var yLowS = barTop - 2;
      var yTopS = barTop - 93;
      /* he rests over the right end of the Top News pill, and the low walk
         keeps to the clear strip right of the two hero buttons, so he never
         crosses a tap target on a phone */
      var xRestS = g.pill.right - 30;
      var xInS = g.vw - 22;
      var xLoS = g.pill.left + 74;
      segs = [
        { mode: 'walk', dur: 1.4, a: [xInS, g.vh + 70], b: [xInS, yLowS], lift: 0 },
        { mode: 'walk', dur: 1.6, a: [xInS, yLowS], b: [xLoS, yLowS], lift: 0 },
        { mode: 'idle', dur: CFG.stop, a: [xLoS, yLowS], b: [xLoS, yLowS], lift: 0 },
        { mode: 'walk', dur: 1.6, a: [xLoS, yLowS], b: [xInS, yLowS], lift: 0 },
        { mode: 'idle', dur: CFG.stop, a: [xInS, yLowS], b: [xInS, yLowS], lift: 0 },
        { mode: 'walk', dur: 2.2, a: [xInS, yLowS], b: [xRestS, yTopS], lift: 0 },
        { mode: 'idle', dur: CFG.stop, a: [xRestS, yTopS], b: [xRestS, yTopS], lift: 0 },
        { mode: 'idle', dur: CFG.rest, a: [xRestS, yTopS], b: [xRestS, yTopS], lift: 0 },
        { mode: 'walk', dur: 1.4, a: [xRestS, yTopS], b: [g.vw + 40, yTopS], lift: 0 }
      ];
    } else {
      /* one dock row at the bottom right. He rises into view from under the
         bottom edge, walks low under the page, then climbs to rest above the
         Top News button. The low walk carries most of the cycle. */
      var rowTop = Math.min(g.pill.top, g.wa.top);
      var yTop = rowTop - 16;
      /* stand on the news bar's top edge, not inside it */
      var yLow = g.barTop ? g.barTop - 4 : g.vh - 10;
      var xRest = (g.pill.left + g.pill.right) / 2;
      var xRise = Math.max(24, g.pill.left - 60);
      /* three stages across the page, each ending in a stop, then a long rest
         at the top, then the same three again */
      var x1 = Math.round(40 + (xRise - 40) / 3);
      var x2 = Math.round(40 + 2 * (xRise - 40) / 3);
      segs = [
        { mode: 'walk', dur: 2.0, a: [40, g.vh + 70], b: [40, yLow], lift: 0 },
        { mode: 'walk', dur: 4.5, a: [40, yLow], b: [x1, yLow], lift: 0 },
        { mode: 'idle', dur: CFG.stop, a: [x1, yLow], b: [x1, yLow], lift: 0 },
        { mode: 'walk', dur: 4.6, a: [x1, yLow], b: [x2, yLow], lift: 0 },
        { mode: 'idle', dur: CFG.stop, a: [x2, yLow], b: [x2, yLow], lift: 0 },
        { mode: 'walk', dur: 4.3, a: [x2, yLow], b: [xRise, yLow], lift: 0 },
        { mode: 'walk', dur: 2.7, a: [xRise, yLow], b: [xRest, yTop], lift: 0 },
        { mode: 'idle', dur: CFG.stop, a: [xRest, yTop], b: [xRest, yTop], lift: 0 },
        { mode: 'idle', dur: CFG.rest, a: [xRest, yTop], b: [xRest, yTop], lift: 0 },
        { mode: 'walk', dur: 2.4, a: [xRest, yTop], b: [g.vw + 40, yTop], lift: 0 }
      ];
    }

    var t = 0;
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
    stage.style.left = geo.ox + 'px';
    stage.style.top = geo.oy + 'px';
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
      var hx = Math.round(dx), hy = Math.round(dy), hw = Math.round(dw), hh = Math.round(dh);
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

    if (pending && (!geo.clearY || s.y >= geo.clearY)) speak();

    if (!landed && (s.mode === 'land' || t > 1.2)) {
      landed = true;
      speak();
    }

    draw(s);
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
    if (shot.count < 3) return set.welcome;
    if (set.rotate.length < 2) return set.rotate[0];
    var i, guard = 0;
    do {
      i = Math.floor(Math.random() * set.rotate.length);
      guard++;
    } while (i === shot.idx && guard < 40);
    shot.idx = i;
    return set.rotate[i];
  }

  function speak() {
    if (reduced() || !running || !cur) return;
    /* a line is only spoken at the top: the third stop and the long rest are
       the only places he stands above the content. A due line waits for them. */
    var topLine = geo.small ? (geo.dockTop - 60) : (geo.vh - 60);
    if (!cur || cur.mode !== 'idle' || cur.y > topLine || cur.x > geo.vw + 10) {
      pending = true; return;
    }
    pending = false;
    var t = now();
    var warm = (t - visitStart) < CFG.warmup;
    if (t - shot.lastAt < (warm ? CFG.gapWarm : CFG.gapRest) || shot.visible) return;
    shot.lastAt = t;
    shot.count++;

    var isAr = lang() === 'ar';
    bubText.textContent = pick();
    bub.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    bub.style.maxWidth = (geo.small ? 226 : 280) + 'px';
    bub.style.fontSize = (geo.small ? 12 : 15) + 'px';

    shot.visible = true;
    placeBubble(cur);
    bub.classList.add('is-on');
    clearTimeout(shot.hideTimer);
    shot.hideTimer = setTimeout(hideBubble, readTime(bubText.textContent));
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

  function placeBubble(s) {
    var bw = bub.offsetWidth, bh = bub.offsetHeight;
    if (!bw || !bh) return;

    var pad = 10;
    var left = clamp(s.x - bw / 2, pad, Math.max(pad, geo.vw - bw - pad));
    var top = bubbleAnchorY(s) - bh;

    /* never sit on a dock button: lift clear, then step aside */
    var guards = [box(el('#news-float') || el('#news-fab')), box(el('#whatsapp-float'))];
    for (var i = 0; i < 4; i++) {
      var hit = null;
      for (var j = 0; j < guards.length; j++) {
        var r = guards[j];
        if (left < r.right + 6 && left + bw > r.left - 6 &&
            top < r.bottom + 6 && top + bh > r.top - 6) { hit = r; break; }
      }
      if (!hit) break;
      top = hit.top - bh - 12;
    }
    if (top < pad) {
      top = pad;
      left = clamp(Math.min(left, guards[0].left - bw - 14), pad,
                   Math.max(pad, geo.vw - bw - pad));
    }

    bub.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
    bub.style.setProperty('--tail-x', Math.round(clamp(s.x - left, 22, Math.max(22, bw - 22))) + 'px');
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

  /* ------------------------------------------------------------------ boot */
  function layoutAll() {
    geo = measure();
    if (!geo) return false;
    H = geo.small ? CFG.heightSmall : CFG.height;
    artW = CFG.sprite.cellW * H / artH;
    route = buildRoute(geo);
    sizeStage();
    return true;
  }

  function verifyLayout() {
    var m = measure();
    if (!m) return;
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
    if (!measure()) {
      if (tries++ < 40) { setTimeout(init, 250); return; }
      return;
    }
    visitStart = now();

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
    stage.appendChild(hit);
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
      hit.setAttribute('role', 'button');
      hit.setAttribute('tabindex', '0');
      hit.setAttribute('aria-label', strings().welcome);
      var open = function () {
        /* the assistant button is gone: the panel is opened by the page's own
           opener, and the old button is only a fallback */
        if (typeof win.openAIChat === 'function') { win.openAIChat(); return; }
        var b = el('#ai-chat-btn');
        if (b) b.click();
      };
      hit.addEventListener('click', function (e) {
        /* the page closes the panel on any click outside it, and this click is
           outside it: keep it from reaching that handler */
        e.stopPropagation();
        open();
      });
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

    applyMotionPref();
    lastScrollY = win.pageYOffset || 0;
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
