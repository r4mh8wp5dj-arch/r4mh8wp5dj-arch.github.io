(function () {
  var roots = document.querySelectorAll('[data-title]');
  if (!roots.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript, ROOT = me ? me.src.replace(/js\/title\.js.*$/, '') : '';
  var ART = 4, PAD = [9, 9, 31, 18], TEXT_H = 90, TRACKING = 4.784, LINE_GAP = -21.528, TOP = 4;
  var WIDTH = 258.6, HEIGHT = 172, BLEED = 34;
  var FLOW_SPEED = 0.35 * 1.8, SPACING = 0.42, SAMPLES = 4, ROWS = [0, 0.25, 0.52, 0.78, 1];
  var DROP_ALPHA = 0.32, FLOAT = 3, FLOAT_PERIOD = 3.2, WAVE_STEP = 0.5;
  var SHINE_SWEEP = 1.3, SHINE_REST = 3.2, SHINE_W = 54, SHINE_SLANT = 18;
  var LINES = [
    [{ i: 0, adv: 49.75, tilt: -3, lift: 1.196 }, { i: 1, adv: 39.75, tilt: 2, lift: -2.392 }, { i: 2, adv: 50.5, tilt: -2, lift: 1.196 }, { i: 3, adv: 48, tilt: 3, lift: -3.588 }, { i: 4, adv: 51.25, tilt: -2, lift: 1.196 }],
    [{ i: 6, adv: 49.25, tilt: 3, lift: -2.392 }, { i: 7, adv: 26, tilt: -3, lift: 2.392 }, { i: 8, adv: 42, tilt: 2, lift: -1.196 }]
  ];
  var LETTERS = 9;

  function tone(l, b, d) { return { light: l, base: b, deep: d }; }
  var TONES = [
    tone([1, 0.45, 0.42], [1, 0.22, 0.24], [0.8, 0.06, 0.18]),
    tone([1, 0.93, 0.4], [1, 0.76, 0.06], [1, 0.52, 0]),
    tone([0.45, 0.93, 0.45], [0.16, 0.8, 0.3], [0.02, 0.58, 0.26]),
    tone([0.4, 0.92, 1], [0.03, 0.76, 0.94], [0, 0.52, 0.8]),
    tone([0.45, 0.68, 1], [0.2, 0.45, 1], [0.1, 0.26, 0.85]),
    tone([0.82, 0.55, 1], [0.64, 0.27, 1], [0.44, 0.12, 0.85])
  ];

  function hsb(c) {
    var hi = Math.max(c[0], c[1], c[2]), lo = Math.min(c[0], c[1], c[2]), d = hi - lo, h = 0;
    if (d > 0) {
      if (hi === c[0]) h = (c[1] - c[2]) / d;
      else if (hi === c[1]) h = (c[2] - c[0]) / d + 2;
      else h = (c[0] - c[1]) / d + 4;
      h /= 6;
      if (h < 0) h += 1;
    }
    return [h, hi > 0 ? d / hi : 0, hi];
  }
  function fromHsb(h, s, v) {
    var x = (h - Math.floor(h)) * 6, sec = Math.floor(x) % 6, f = x - Math.floor(x);
    var p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][sec];
  }
  function mixRgb(a, b, f) {
    var x = hsb(a), y = hsb(b), dh = y[0] - x[0];
    if (dh > 0.5) dh -= 1;
    if (dh < -0.5) dh += 1;
    var h = x[0] + dh * f;
    if (h < 0) h += 1;
    if (h >= 1) h -= 1;
    return fromHsb(h, x[1] + (y[1] - x[1]) * f, x[2] + (y[2] - x[2]) * f);
  }
  function flowing(at) {
    var n = TONES.length, w = at % n;
    if (w < 0) w += n;
    var i = Math.floor(w), a = TONES[i % n], b = TONES[(i + 1) % n], f = w - i;
    return { light: mixRgb(a.light, b.light, f), base: mixRgb(a.base, b.base, f), deep: mixRgb(a.deep, b.deep, f) };
  }
  function css(c) { return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')'; }
  function shade(t, row) { return row < 2 ? t.light : (row === 2 ? t.base : t.deep); }

  var placed = [];
  var full = Math.max.apply(null, LINES.map(function (line) { return line.reduce(function (s, g) { return s + g.adv; }, 0) + TRACKING * (line.length - 1); }));
  LINES.forEach(function (line, li) {
    var w = line.reduce(function (s, g) { return s + g.adv; }, 0) + TRACKING * (line.length - 1);
    var x = (full - w) / 2, y = TOP + li * (TEXT_H + LINE_GAP);
    line.forEach(function (g) {
      var L = { i: g.i, x: x, y: y, line: li, adv: g.adv, tilt: g.tilt * Math.PI / 180, lift: g.lift, img: {} };
      ['drop', 'body', 'face', 'gloss'].forEach(function (k) { var im = new Image(); im.src = ROOT + 'assets/img/title/g' + g.i + '-' + k + '.png'; L.img[k] = im; });
      placed.push(L);
      x += g.adv + TRACKING;
    });
  });

  function ready() {
    return placed.every(function (L) { return ['drop', 'body', 'face', 'gloss'].every(function (k) { return L.img[k].complete && L.img[k].naturalWidth; }); });
  }

  function Title(root) {
    this.root = root;
    this.cv = document.createElement('canvas');
    this.cv.className = 'title-cv';
    root.appendChild(this.cv);
    this.work = document.createElement('canvas');
    this.layout();
  }

  Title.prototype.layout = function () {
    var r = this.root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.unit = r.width / WIDTH;
    this.bleed = Math.round(BLEED * this.unit);
    this.dpr = dpr;
    var w = r.width + this.bleed * 2, h = r.height + this.bleed * 2;
    this.cv.style.left = this.cv.style.top = -this.bleed + 'px';
    this.cv.style.width = w + 'px';
    this.cv.style.height = h + 'px';
    [this.cv, this.work].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
    if (this.cv.width && this.cv.height) this.buildStrips();
  };

  Title.prototype.each = function (g, t, layer, alpha, line) {
    var s = this.unit * this.dpr, b = this.bleed * this.dpr;
    placed.forEach(function (L) {
      if (line !== undefined && L.line !== line) return;
      var img = L.img[layer], bob = reduce ? 0 : Math.sin(t / FLOAT_PERIOD * 2 * Math.PI - L.i * WAVE_STEP) * FLOAT;
      var cx = b + (L.x + L.adv / 2) * s, cy = b + (L.y + L.lift + bob + TEXT_H / 2) * s;
      g.save();
      g.globalAlpha = alpha === undefined ? 1 : alpha;
      g.translate(cx, cy);
      g.rotate(L.tilt);
      g.drawImage(img, (-L.adv / 2 - PAD[1]) * s, (-TEXT_H / 2 - PAD[0]) * s, img.naturalWidth / ART * s, img.naturalHeight / ART * s);
      g.restore();
    });
  };

  Title.prototype.buildStrips = function () {
    var s = this.unit * this.dpr, b = this.bleed * this.dpr, span = LETTERS * SPACING;
    var fullPx = full * s, cycle = TONES.length / span * fullPx, margin = b + 2;
    var from = -cycle - margin, to = fullPx + margin, width = Math.ceil(to - from);
    var cols = Math.ceil((to - from) / fullPx * span * SAMPLES) + 2, step = Math.max(2, Math.round(2 * this.dpr));
    var picked = [];
    for (var c = 0; c < cols; c++) picked.push(flowing(-span * (from + (to - from) * c / (cols - 1)) / fullPx));
    this.cycle = cycle; this.from = from; this.fullPx = fullPx; this.span = span;
    this.strips = LINES.map(function (line, li) {
      var cv = document.createElement('canvas');
      cv.width = width; cv.height = this.cv.height;
      var g = cv.getContext('2d'), top = b + (TOP + li * (TEXT_H + LINE_GAP)) * s, h = TEXT_H * s;
      for (var y = 0; y < cv.height; y += step) {
        var v = Math.max(0, Math.min(1, (y + step / 2 - top) / h)), k = 0;
        while (k < ROWS.length - 2 && v > ROWS[k + 1]) k++;
        var f = (v - ROWS[k]) / (ROWS[k + 1] - ROWS[k]), gr = g.createLinearGradient(0, 0, width, 0);
        picked.forEach(function (t, c) { gr.addColorStop(c / (cols - 1), css(mixLinear(shade(t, k), shade(t, k + 1), f))); });
        g.fillStyle = gr;
        g.fillRect(0, y, width, step);
      }
      return cv;
    }, this);
    var d = document.createElement('canvas');
    d.width = width; d.height = 1;
    var dg = d.getContext('2d'), gd = dg.createLinearGradient(0, 0, width, 0);
    picked.forEach(function (t, c) { gd.addColorStop(c / (cols - 1), css(t.deep)); });
    dg.fillStyle = gd;
    dg.fillRect(0, 0, width, 1);
    this.deepStrip = d;
  };

  Title.prototype.offset = function (phase) {
    var d = (phase * this.fullPx / this.span) % this.cycle;
    if (d < 0) d += this.cycle;
    return this.bleed * this.dpr + this.from + d;
  };

  function mixLinear(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }

  Title.prototype.paint = function (t) {
    if (!ready() || !this.cv.width || !this.cv.height) return;
    var g = this.cv.getContext('2d'), w = this.work.getContext('2d'), s = this.unit * this.dpr, b = this.bleed * this.dpr;
    var ox = Math.round(this.offset(reduce ? 0 : t * FLOW_SPEED));
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.imageSmoothingQuality = w.imageSmoothingQuality = 'high';
    this.each(g, t, 'drop', DROP_ALPHA);

    w.globalCompositeOperation = 'source-over';
    w.clearRect(0, 0, this.work.width, this.work.height);
    this.each(w, t, 'body');
    w.globalCompositeOperation = 'source-in';
    w.drawImage(this.deepStrip, ox, 0, this.deepStrip.width, this.work.height);
    w.globalCompositeOperation = 'multiply';
    this.each(w, t, 'body');
    w.globalCompositeOperation = 'source-over';
    g.drawImage(this.work, 0, 0);

    for (var li = 0; li < LINES.length; li++) {
      w.clearRect(0, 0, this.work.width, this.work.height);
      this.each(w, t, 'face', 1, li);
      w.globalCompositeOperation = 'source-in';
      w.drawImage(this.strips[li], ox, 0);
      w.globalCompositeOperation = 'source-over';
      g.drawImage(this.work, 0, 0);
    }
    this.each(g, t, 'gloss');

    var at = reduce ? null : this.sweep(t);
    if (at === null) return;
    w.clearRect(0, 0, this.work.width, this.work.height);
    this.each(w, t, 'face');
    w.globalCompositeOperation = 'source-in';
    var bw = SHINE_W * s, start = -bw * 2, end = this.cv.width + bw, cx = start + (end - start) * at;
    w.save();
    w.translate(cx, this.cv.height / 2);
    w.rotate(SHINE_SLANT * Math.PI / 180);
    var gr = w.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.26, 'rgba(255,255,255,0.18)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.74, 'rgba(255,255,255,0.18)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    w.fillStyle = gr;
    w.fillRect(-bw / 2, -this.cv.height * 2, bw, this.cv.height * 4);
    w.restore();
    w.globalCompositeOperation = 'source-over';
    g.drawImage(this.work, 0, 0);
  };

  Title.prototype.sweep = function (t) {
    var u = t % (SHINE_SWEEP + SHINE_REST);
    if (u >= SHINE_SWEEP) return null;
    var q = u / SHINE_SWEEP;
    return q * q * (3 - 2 * q);
  };

  var titles = [].map.call(roots, function (n) { return new Title(n); });
  var elapsed = 0, last = null, timer = 0, running = false;
  function draw() { titles.forEach(function (x) { x.paint(elapsed); }); }
  function frame(now) {
    if (last !== null) elapsed += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
    if (document.hidden) { running = false; last = null; return; }
    requestAnimationFrame(frame);
  }
  function start() {
    if (reduce) { draw(); return; }
    if (running) return;
    running = true;
    last = null;
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { titles.forEach(function (x) { x.layout(); }); draw(); }, 120);
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  window.addEventListener('load', function () { if (reduce) draw(); });
  start();
})();
