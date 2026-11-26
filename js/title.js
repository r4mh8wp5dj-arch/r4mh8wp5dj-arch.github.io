(function () {
  var roots = document.querySelectorAll('[data-title]');
  if (!roots.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript, ROOT = me ? me.src.replace(/js\/title\.js.*$/, '') : '';
  var ART = 8, PAD = [9, 9, 31, 18], TEXT_H = 90, TRACKING = 4.784, LINE_GAP = -21.528, TOP = 4;
  var WIDTH = 258.6, HEIGHT = 172, BLEED = 34;
  var FLOW_SPEED = window.BP.candy.FLOW_SPEED, SPACING = window.BP.candy.SPACING, SAMPLES = window.BP.candy.SAMPLES, ROWS = window.BP.candy.ROWS;
  var DROP_ALPHA = 0.32, FLOAT = 3, FLOAT_PERIOD = 3.2, WAVE_STEP = 0.5;
  var SHINE_SWEEP = 1.3, SHINE_REST = 3.2, SHINE_W = 54, SHINE_SLANT = 18;
  var LINES = [
    [{ i: 0, adv: 49.75, tilt: -3, lift: 1.196 }, { i: 1, adv: 39.625, tilt: 2, lift: -2.392 }, { i: 2, adv: 50.5, tilt: -2, lift: 1.196 }, { i: 3, adv: 48, tilt: 3, lift: -3.588 }, { i: 4, adv: 51.125, tilt: -2, lift: 1.196 }],
    [{ i: 6, adv: 49.125, tilt: 3, lift: -2.392 }, { i: 7, adv: 26, tilt: -3, lift: 2.392 }, { i: 8, adv: 41.875, tilt: 2, lift: -1.196 }]
  ];
  var LETTERS = 9;

  var C = window.BP.candy, TONES = C.TONES, flowing = C.flowing, css = C.css, shade = C.shade, mixLinear = C.mixLinear;

  var placed = [];
  var full = Math.max.apply(null, LINES.map(function (line) { return line.reduce(function (s, g) { return s + g.adv; }, 0) + TRACKING * (line.length - 1); }));
  LINES.forEach(function (line, li) {
    var w = line.reduce(function (s, g) { return s + g.adv; }, 0) + TRACKING * (line.length - 1);
    var x = (full - w) / 2, y = TOP + li * (TEXT_H + LINE_GAP);
    line.forEach(function (g) {
      var L = { i: g.i, x: x, y: y, line: li, adv: g.adv, tilt: g.tilt * Math.PI / 180, lift: g.lift, img: {} };
      ['drop', 'body', 'face', 'gloss'].forEach(function (k) { var im = new Image(); im.src = ROOT + 'assets/img/title/g' + g.i + '-' + k + '.webp'; L.img[k] = im; });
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
    var cols = Math.ceil((to - from) / fullPx * span * SAMPLES) + 2, step = 1;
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
