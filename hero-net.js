/* =====================================================================
   HERO NETWORK - the hero background, drawn in the browser.

   Nodes on a dark (or light) field, thin edges between near neighbours, and a
   pulse that travels along an edge and lights the node it reaches, then fades.
   Everything drifts slowly. No video file, so it is sharp at every size.

   Usage:
     DRRNet.mount(canvas, { theme: 'dark'|'light', density: 1 })
     DRRNet.step(seconds)        advance by hand (used for the preview render)
     DRRNet.pause() / DRRNet.play()
   Respects prefers-reduced-motion by drawing one still frame.
   ===================================================================== */
(function () {
  'use strict';

  var PALETTES = {
    dark: {
      bg: '#03070d',
      node: [56, 225, 255],
      nodeDim: [26, 122, 156],
      edge: [56, 225, 255],
      edgeAlpha: 0.30,
      pulse: [210, 250, 255],
      glow: 0.55
    },
    light: {
      bg: '#eef5fa',
      node: [10, 126, 164],
      nodeDim: [120, 168, 190],
      edge: [10, 126, 164],
      edgeAlpha: 0.26,
      pulse: [4, 84, 116],
      glow: 0.3
    }
  };

  var state = null;

  function rand(seed) {
    // small deterministic generator, so the preview is reproducible
    var s = seed || 1;
    return function () {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  }

  function rgba(c, a) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function mount(canvas, opts) {
    opts = opts || {};
    var theme = opts.theme === 'light' ? 'light' : 'dark';
    var pal = PALETTES[theme];
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var area = w * h;
    var density = opts.density || 1;
    var count = Math.round(Math.min(120, Math.max(30, area / 13000)) * density);
    var linkDist = Math.round(Math.max(120, Math.min(210, w / 7)));
    var rnd = rand(opts.seed || 20261211);

    var nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: rnd() * w,
        y: rnd() * h,
        vx: (rnd() - 0.5) * 7,      // px per second
        vy: (rnd() - 0.5) * 7,
        r: 1.7 + rnd() * 2.2,
        dim: rnd() < 0.42,
        glow: 0
      });
    }

    var pulses = [];
    var nextPulse = 0.6;

    function neighbours(a) {
      var out = [];
      for (var j = 0; j < nodes.length; j++) {
        var b = nodes[j];
        if (b === a) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < linkDist * linkDist) out.push({ node: b, d: Math.sqrt(d2) });
      }
      return out;
    }

    function spawnPulse() {
      var from = nodes[Math.floor(rnd() * nodes.length)];
      var near = neighbours(from);
      if (!near.length) return;
      var pick = near[Math.floor(rnd() * near.length)];
      pulses.push({ from: from, to: pick.node, t: 0, dur: 1.15 + rnd() * 0.75 });
    }

    function advance(dt) {
      var i;
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.x < -20) n.x = w + 20;
        if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        if (n.y > h + 20) n.y = -20;
        if (n.glow > 0) n.glow = Math.max(0, n.glow - dt * 1.4);
      }
      nextPulse -= dt;
      if (nextPulse <= 0) {
        spawnPulse();
        nextPulse = 0.22 + rnd() * 0.4;
      }
      for (i = pulses.length - 1; i >= 0; i--) {
        var p = pulses[i];
        p.t += dt / p.dur;
        if (p.t >= 1) {
          p.to.glow = 1;
          pulses.splice(i, 1);
        }
      }
    }

    function draw() {
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      var i, j;
      // edges
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          var dx = b.x - a.x, dy = b.y - a.y;
          var d2 = dx * dx + dy * dy;
          if (d2 > linkDist * linkDist) continue;
          var d = Math.sqrt(d2);
          var alpha = pal.edgeAlpha * (1 - d / linkDist);
          ctx.strokeStyle = rgba(pal.edge, alpha.toFixed(3));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // nodes
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var base = n.dim ? pal.nodeDim : pal.node;
        var lit = Math.min(1, n.glow);
        if (lit > 0) {
          var g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r + 14);
          g.addColorStop(0, rgba(pal.pulse, 0.55 * lit));
          g.addColorStop(1, rgba(pal.pulse, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 14, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgba(base, (n.dim ? 0.55 : 0.9) * (1 - lit) + lit);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + lit * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // pulses travelling along their edge
      for (i = 0; i < pulses.length; i++) {
        var p = pulses[i];
        var x = p.from.x + (p.to.x - p.from.x) * p.t;
        var y = p.from.y + (p.to.y - p.from.y) * p.t;
        var fade = Math.sin(Math.PI * p.t);
        var rg = ctx.createRadialGradient(x, y, 0, x, y, 13);
        rg.addColorStop(0, rgba(pal.pulse, 0.9 * fade));
        rg.addColorStop(1, rgba(pal.pulse, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba(pal.pulse, 0.95 * fade);
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    state = {
      canvas: canvas, ctx: ctx, w: w, h: h, pal: pal,
      advance: advance, draw: draw, running: false, raf: 0, last: 0, t: 0
    };
    draw();
    return state;
  }

  function loop(ts) {
    if (!state || !state.running) return;
    if (!state.last) state.last = ts;
    var dt = Math.min(0.05, (ts - state.last) / 1000);
    state.last = ts;
    state.t += dt;
    state.advance(dt);
    state.draw();
    state.raf = window.requestAnimationFrame(loop);
  }

  var api = {
    mount: mount,
    play: function () {
      if (!state || state.running) return;
      state.running = true;
      state.last = 0;
      state.raf = window.requestAnimationFrame(loop);
    },
    pause: function () {
      if (!state) return;
      state.running = false;
      if (state.raf) window.cancelAnimationFrame(state.raf);
      state.raf = 0;
    },
    /* advance by hand, for the preview render */
    step: function (seconds) {
      if (!state) return;
      var left = seconds;
      while (left > 0) {
        var dt = Math.min(1 / 60, left);
        state.advance(dt);
        left -= dt;
        state.t += dt;
      }
      state.draw();
    },
    still: function (seconds) {
      if (!state) return;
      for (var i = 0; i < 40; i++) state.advance(1 / 60);
      state.draw();
    },
    reduced: function () {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  };

  window.DRRNet = api;
})();
