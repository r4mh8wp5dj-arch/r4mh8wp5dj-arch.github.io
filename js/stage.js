(function () {
  var S = window.BP && window.BP.cloudSky;
  if (!S) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = document.currentScript, ROOT = me ? me.src.replace(/js\/stage\.js.*$/, '') : '';
  var MAX_STEP = 0.05;
  function el(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); parent.appendChild(e); return e; }

  function Stage(root) {
    this.root = root;
    this.lift = parseFloat(root.getAttribute('data-lift')) || 0;
    this.layers = [0, 1, 2].map(function (i) {
      var wrap = el('div', 'sky-layer sky-layer-' + i, root);
      return { wrap: wrap, canvas: el('canvas', 'sky-px', wrap) };
    });
    this.skyA = el('canvas', 'sky-px sky-base', root);
    root.insertBefore(this.skyA, root.firstChild);
    this.skyB = el('canvas', 'sky-px sky-base sky-next', root);
    root.insertBefore(this.skyB, this.skyA.nextSibling);
    this.key = '';
    this.frame = -1;
    this.layout();
  }

  Stage.prototype.layout = function () {
    var r = this.root.getBoundingClientRect();
    var w = Math.max(1, r.width), h = Math.max(1, r.height);
    var dpr = Math.min(window.devicePixelRatio || 1, 3), rows = S.H * S.RES;
    var k = Math.max(1, Math.ceil(h * dpr / rows));
    var wsky = Math.ceil(w * dpr / k / S.RES) + 1;
    var key = k + ':' + wsky + ':' + dpr;
    this.dpr = dpr; this.k = k; this.wsky = wsky;
    var cssH = rows * k / dpr, cssW = wsky * S.RES * k / dpr;
    this.top = Math.round(((h - cssH) / 2 - this.lift * h) * dpr) / dpr;
    this.left = Math.round((w - cssW) / 2 * dpr) / dpr;
    this.unit = k / dpr;
    if (key === this.key) { this.place(cssW, cssH); return; }
    this.key = key;
    this.base = S.base(S.spec, wsky);
    this.field = S.spec.rays ? S.rayField(this.base.w, this.base.h, S.spec.sun, S.spec.rays) : null;
    this.extras = !!(S.spec.rays || S.spec.birds);
    this.frame = -1;
    this.paintSky(0, 0);
    var self = this;
    S.spec.layers.forEach(function (L, i) {
      var img = S.cloudSea(L, wsky).image(), cv = self.layers[i].canvas;
      cv.width = img.width; cv.height = img.height;
      cv.getContext('2d').drawImage(img, 0, 0);
    });
    this.place(cssW, cssH);
  };

  Stage.prototype.place = function (cssW, cssH) {
    var u = this.unit, m = S.MARGIN * S.RES * u;
    [this.skyA, this.skyB].forEach(function (c) {
      c.style.width = cssW + 'px'; c.style.height = cssH + 'px';
    });
    this.skyA.style.transform = this.skyB.style.transform = 'translate(' + this.left + 'px,' + this.top + 'px)';
    var self = this;
    this.layers.forEach(function (l) {
      var c = l.canvas;
      l.wrap.style.width = c.width * u + 'px';
      l.wrap.style.height = c.height * u + 'px';
      l.wrap.style.left = self.left - m + 'px';
      l.wrap.style.top = self.top + 'px';
      c.style.width = c.width * u + 'px';
      c.style.height = c.height * u + 'px';
    });
  };

  Stage.prototype.paintSky = function (frame, blend) {
    if (!this.extras) {
      if (this.frame !== 0) { this.draw(this.skyA, this.base); this.frame = 0; }
      this.skyB.style.opacity = 0;
      return;
    }
    if (frame !== this.frame) {
      if (frame === this.frame + 1) {
        var old = this.skyA;
        this.skyA = this.skyB;
        this.skyB = old;
        this.skyA.style.opacity = 1;
        this.root.insertBefore(this.skyA, this.skyB);
      } else {
        this.draw(this.skyA, this.render(frame));
        this.skyA.style.opacity = 1;
      }
      this.draw(this.skyB, this.render(frame + 1));
      this.frame = frame;
    }
    this.skyB.style.opacity = blend.toFixed(3);
  };

  Stage.prototype.render = function (frame) {
    var cv = this.base.clone(), shift = (this.wsky - S.BASE_W) / 2;
    var phase = (frame % S.frames) / S.frames * 2 * Math.PI;
    if (this.field) S.rays(cv, this.field, phase);
    if (S.spec.birds) S.birds(cv, S.spec.birds, phase, shift);
    return cv;
  };

  Stage.prototype.draw = function (target, cv) {
    target.width = cv.w; target.height = cv.h;
    target.getContext('2d').putImageData(new ImageData(cv.px, cv.w, cv.h), 0, 0);
  };

  Stage.prototype.tick = function (t) {
    var beat = t * S.fps, frame = Math.floor(beat);
    this.paintSky(frame, reduce ? 0 : beat - frame);
    var self = this;
    this.layers.forEach(function (l, i) {
      var shift = reduce ? 0 : Math.round(S.drift(i, t) * S.RES * self.k) / self.dpr;
      l.wrap.style.transform = 'translate3d(' + shift + 'px,0,0)';
    });
  };

  var stages = [].map.call(document.querySelectorAll('[data-stage]'), function (n) { return new Stage(n); });
  if (!stages.length) return;

  var elapsed = 0, last = null, visible = true, timer = 0;
  function frame(now) {
    if (last !== null) elapsed += Math.min(MAX_STEP, (now - last) / 1000);
    last = now;
    stages.forEach(function (s) { s.tick(elapsed); });
    if (!reduce && visible) requestAnimationFrame(frame);
    else last = null;
  }
  function resize() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      stages.forEach(function (s) { s.layout(); });
      if (reduce || !visible) frame(performance.now());
    }, 120);
  }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    var was = visible;
    visible = !document.hidden;
    if (visible && !was && !reduce) { last = null; requestAnimationFrame(frame); }
  });
  window.addEventListener('load', function () { if (reduce) frame(performance.now()); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (reduce) frame(performance.now()); });
  requestAnimationFrame(frame);
})();
