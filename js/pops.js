(function () {
  var C = window.BP && window.BP.candy;
  if (!C) return;
  var SIZES = [23, 27, 30, 35], BASE = 33, FLOW = [0, 0, 0.45, 0.7], EMBER_FLOW = 0.7, PAIR = 0.5;
  var SWEEP = { delay: 0.12, dur: 0.38, gap: 0.55, passes: 2 };
  var FILLS = [
    [[0.35, 0.95, 0.25], [0.51, 0.96, 0.44]],
    [[0.95, 0.45, 0.08], [1, 0.55, 0.12], [1, 0.68, 0.25]],
    [[0.8, 0.09, 0.09], [0.89, 0.17, 0.13], [1, 0.3, 0.22], [1, 0.42, 0.28]],
    [[1, 0.6, 0.22], [1, 0.73, 0.16], [1, 0.84, 0.26], [1, 0.92, 0.52], [1, 0.97, 0.82]]
  ];
  var EMBER_FILLS = [
    [[0.72, 0.14, 0.04], [0.94, 0.36, 0.08]],
    [[0.76, 0.09, 0.03], [1, 0.27, 0], [1, 0.5, 0.05]],
    [[0.76, 0.09, 0.03], [1, 0.27, 0], [1, 0.55, 0], [1, 0.72, 0.1]],
    [[0.85, 0.12, 0.03], [1, 0.3, 0], [1, 0.55, 0], [1, 0.8, 0.12], [1, 0.92, 0.55]]
  ];
  var LIGHT = { none: [1, 0.9, 0.5], ember: [1, 0.843, 0] };

  function tones(tier, ember) {
    var c = (ember ? EMBER_FILLS : FILLS)[tier], speed = ember ? Math.max(FLOW[tier], EMBER_FLOW) : FLOW[tier];
    if (!(speed > 0) || c.length <= 2) {
      var base = c.length > 2 ? c[Math.floor(c.length / 2)] : C.mixRgb(c[0], c[c.length - 1], PAIR);
      return { list: [C.tone(c[c.length - 1], base, c[0])], flows: speed > 0 };
    }
    var out = [];
    for (var i = 0; i < c.length - 2; i++) out.push(C.tone(c[i + 2], c[i + 1], c[i]));
    return { list: out, flows: true };
  }

  function smooth(p) { return p * p * (3 - 2 * p); }

  function make(points, tier, ember, scoreUnit, dpr) {
    var S = window.BP.score, text = '+' + points, L = S.layout(text);
    var u = scoreUnit * SIZES[tier] / BASE, cv = document.createElement('canvas');
    cv.width = Math.ceil(L.w * u * dpr); cv.height = Math.ceil(L.h * u * dpr);
    cv.style.width = L.w * u + 'px'; cv.style.height = L.h * u + 'px';
    cv.className = 'pop-cv';
    if (tier >= 3) {
      var lc = 'rgb(' + (ember ? LIGHT.ember : LIGHT.none).map(function (v) { return Math.round(v * 255); }).join(',') + ')';
      cv.style.filter = 'drop-shadow(0 0 ' + (6 * u).toFixed(1) + 'px ' + lc + ') drop-shadow(0 0 ' + (14 * u).toFixed(1) + 'px ' + lc + ')';
    }
    var T = tones(tier, ember), born = performance.now() / 1000, done = false;
    function draw(now, reduce) {
      var t = now / 1000, sweep = null;
      if (tier >= 3 && !reduce) {
        sweep = [];
        for (var k = 0; k < SWEEP.passes; k++) {
          var p = (t - born - SWEEP.delay - k * SWEEP.gap) / SWEEP.dur;
          if (p >= 0 && p <= 1) sweep.push(smooth(p));
        }
      }
      var g = cv.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      S.draw(g, text, { x: cv.width / 2, y: cv.height / 2, center: true, unit: u * dpr, tones: T.list, phase: T.flows && !reduce ? t * S.FLOW_SPEED : 0, sweep: sweep && sweep.length ? sweep : null });
      done = !T.flows && (tier < 3 || reduce || t - born > SWEEP.delay + SWEEP.gap * (SWEEP.passes - 1) + SWEEP.dur);
    }
    return { el: cv, draw: draw, still: function () { return done; } };
  }

  function T3(l, b, d) { return C.tone(l, b, d); }
  var LOOKS = {
    c1: { tones: [T3([0.4, 1, 0.84], [0, 0.86, 0.66], [0, 0.58, 0.48]), T3([0.45, 1, 0.72], [0.05, 0.84, 0.52], [0, 0.56, 0.38])], light: [0x7A, 0xF5, 0xD8], bounce: [1.18, 1], glints: 1 },
    c2: { tones: [T3([0.42, 1, 0.92], [0, 0.88, 0.78], [0, 0.58, 0.6]), T3([0.4, 0.95, 1], [0, 0.8, 0.9], [0, 0.52, 0.72])], light: [0x7A, 0xFF, 0xEE], bounce: [1.18, 1], glints: 2 },
    c3: { tones: [T3([0.45, 1, 0.95], [0, 0.92, 0.84], [0, 0.6, 0.66]), T3([0.48, 0.92, 1], [0.05, 0.76, 1], [0, 0.48, 0.82]), T3([0.52, 1, 0.8], [0.08, 0.9, 0.6], [0, 0.6, 0.44])], light: [0xC4, 0xFF, 0xF5], bounce: [1.25, 1.4], glints: 3 },
    fire: { tones: [T3([1, 0.88, 0.4], [1, 0.66, 0.1], [0.92, 0.36, 0.04]), T3([1, 0.78, 0.36], [1, 0.54, 0.1], [0.88, 0.28, 0.04]), T3([1, 0.7, 0.34], [1, 0.44, 0.12], [0.84, 0.22, 0.06])], light: [0xFF, 0xC8, 0x57], bounce: [1.18, 1], glints: 2 }
  };
  var ART = 44, GLINT = 0.42, SPREAD = 0.16;
  var spark = (function () {
    var c = document.createElement('canvas'), s = 64, g = c.getContext('2d');
    c.width = c.height = s;
    var gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.34);
    gr.addColorStop(0, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.beginPath();
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4 - Math.PI / 2, r = k % 2 ? s * 0.47 * 0.26 : s * 0.47; g[k ? 'lineTo' : 'moveTo'](s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); }
    g.closePath(); g.fillStyle = '#fff'; g.fill();
    return c;
  })();
  var tinted = {};
  function tint(rgb) {
    var key = rgb.join(',');
    if (tinted[key]) return tinted[key];
    var c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = spark.width;
    g.drawImage(spark, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = 'rgb(' + key + ')'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(spark, 0, 0);
    return (tinted[key] = c);
  }
  function glintPhase(t) {
    function eo(p) { return 1 - (1 - p) * (1 - p); }
    function ei(p) { return p * p; }
    function eio(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
    if (t < 0) return [0, 0.2];
    if (t < 0.1) { var p = eo(t / 0.1); return [p, 0.2 + 0.8 * p]; }
    if (t < 0.22) return [1, 1 - 0.28 * eio((t - 0.1) / 0.12)];
    if (t < 0.34) return [1, 0.72 + 0.28 * eio((t - 0.22) / 0.12)];
    if (t < 0.56) { var q = ei((t - 0.34) / 0.22); return [1 - q, 1 - 0.7 * q]; }
    return [0, 0.3];
  }

  function banner(text, look, chain, fontSize, scoreUnit, dpr, maxW) {
    var Wd = window.BP.words, L = Wd.layout(text), lk = LOOKS[look];
    var u = scoreUnit * fontSize / ART;
    if (L.w * u > maxW) u = maxW / L.w;
    var count = look === 'c3' ? Math.min(8, 3 + Math.max(0, chain - 6)) : lk.glints;
    var gs = ART * GLINT, padX = gs, padY = gs, cv = document.createElement('canvas');
    var cssW = (L.w + padX * 2) * u, cssH = (L.h + padY * 2) * u;
    cv.width = Math.ceil(cssW * dpr); cv.height = Math.ceil(cssH * dpr);
    cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    cv.className = 'pop-cv';
    var born = performance.now() / 1000, glints = [];
    for (var i = 0; i < count; i++) glints.push({ x: Math.random() * 1.1 - 0.55, y: Math.random() - 0.75, rot: Math.random() * 90, jit: 1 + Math.random() * 0.6 - 0.3, delay: Math.random() * 0.15 });
    var img = tint(lk.light);
    function draw(now, reduce) {
      var t = now / 1000, g = cv.getContext('2d'), k = u * dpr;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      Wd.draw(g, text, { x: cv.width / 2, y: cv.height / 2, center: true, unit: k, tones: lk.tones, spacing: SPREAD, phase: reduce ? 0 : t * Wd.FLOW_SPEED });
      if (reduce) return;
      glints.forEach(function (q) {
        var ph = glintPhase(t - born - q.delay), sz = gs * k * ph[1] * q.jit;
        if (ph[0] <= 0) return;
        g.save();
        g.globalAlpha = ph[0];
        g.translate(cv.width / 2 + L.w * k * q.x, cv.height / 2 + L.h * k * q.y);
        g.rotate(q.rot * Math.PI / 180);
        g.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        g.restore();
      });
    }
    return { el: cv, draw: draw, bounce: lk.bounce, still: function () { return false; } };
  }

  window.BP.pops = { make: make, banner: banner, SIZES: SIZES };
})();
