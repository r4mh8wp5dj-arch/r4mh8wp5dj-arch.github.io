(function () {
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var H = 260, RES = 2, MARGIN = 16;
  var DRIFT_REACH = [5, 9, 14], DRIFT_PERIOD = [26, 20, 15], DRIFT_RAMP = 6;
  var SEA_RIM = 0.5, SEA_MID = 5, SEA_JITTER = 3, SEA_CALM = 0.6;
  var CALM_C = [0.5, 0.61], CALM_R = [0.5, 0.3], CALM_IN = 0.4;
  var GLOW_FALLOFF = 1.6;

  function rgb(h) { return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function th(x, y) { return (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16; }
  function layer(y, r, s, top, mid, shade) { return { y: y, radius: r, spacing: s, top: rgb(top), mid: rgb(mid), shade: rgb(shade) }; }

  var SPEC = {
    sky: [0x5A2E7C, 0xB4567A, 0xF08A58, 0xFFBC5C, 0xFFDC98],
    layers: [layer(0.64, 9, 13, 0xF0A898, 0xCC8090, 0x9A5C7A), layer(0.73, 12, 17, 0xFFCCA0, 0xEAA48C, 0xC27C88), layer(0.84, 16, 22, 0xFFF2D8, 0xFFD2B0, 0xE8AA98)],
    sun: { y: 0.62, radius: 21, top: rgb(0xFFF6C8), bottom: rgb(0xFFA850) }
  };
  var GLOW_HALO = [[3, 0.16], [8, 0.08]];

  function Canvas(w, h, transparent) {
    this.w = w; this.h = h; this.transparent = !!transparent;
    this.px = new Uint8ClampedArray(w * h * 4);
    if (!transparent) this.px.fill(255);
  }
  Canvas.prototype.color = function (x, y) {
    var k = (y * this.w + x) * 4, p = this.px;
    return [p[k] / 255, p[k + 1] / 255, p[k + 2] / 255];
  };
  Canvas.prototype.put = function (x, y, c, alpha) {
    if (alpha === undefined) alpha = 1;
    var px = Math.round(x), py = Math.round(y);
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return;
    var k = (py * this.w + px) * 4, p = this.px;
    var below = this.transparent ? p[k + 3] / 255 : 1;
    var out = alpha + below * (1 - alpha);
    var m = alpha >= 1 || below === 0 ? c : mix(this.color(px, py), c, alpha / out);
    p[k] = Math.round(m[0] * 255); p[k + 1] = Math.round(m[1] * 255); p[k + 2] = Math.round(m[2] * 255); p[k + 3] = Math.round(out * 255);
  };
  Canvas.prototype.disc = function (cx, cy, r, fill) {
    for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) { var c = fill(dx / r, dy / r, x, y); if (c) this.put(x, y, c); }
      }
    }
  };
  Canvas.prototype.star = function (x, y, c, big, arm) {
    this.put(x, y, c);
    if (big) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { this.put(x + d[0], y + d[1], c, arm); }, this);
  };
  Canvas.prototype.clone = function () {
    var c = new Canvas(this.w, this.h, this.transparent);
    c.px.set(this.px);
    return c;
  };
  Canvas.prototype.image = function () {
    var cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    cv.getContext('2d').putImageData(new ImageData(this.px, this.w, this.h), 0, 0);
    return cv;
  };

  function Random(seed) {
    var s = BigInt.asUintN(64, BigInt(seed)), M = BigInt('0x2545F4914F6CDD1D');
    this.next = function () {
      s ^= s >> 12n; s ^= BigInt.asUintN(64, s << 25n); s ^= s >> 27n;
      return Number(BigInt.asUintN(64, s * M) >> 11n) / 9007199254740992;
    };
  }





  function glow(cv, cx, cy, radius, color) {
    var sky = cv.clone(), k = RES;
    var reach = Math.max.apply(null, GLOW_HALO.map(function (g) { return g[0]; })) * k;
    var peak = GLOW_HALO.reduce(function (s, g) { return s + g[1] * Math.min(1, g[1] * 4); }, 0);
    cv.disc(cx, cy, radius + reach, function (u, v, x, y) {
      var d = Math.max(0, (Math.sqrt(u * u + v * v) * (radius + reach) - radius) / Math.max(1, reach));
      var a = peak * Math.pow(Math.max(0, 1 - d), GLOW_FALLOFF);
      return a > 0 ? mix(sky.color(Math.max(0, Math.min(cv.w - 1, x)), Math.max(0, Math.min(cv.h - 1, y))), color, a) : null;
    });
  }





  function sun(cv, sx, sy, s) {
    var k = RES;
    glow(cv, sx, sy, s.radius * k, s.top);
    cv.disc(sx, sy, s.radius * k, function (u, v, x, y) {
      var t = (v + 1) / 2 * 6, q = Math.floor(t) + (t - Math.floor(t) > th(Math.max(0, x), Math.max(0, y)) ? 1 : 0);
      return mix(s.top, s.bottom, Math.min(1, q / 6));
    });
  }

  function calm(u, v) {
    var dx = (u - CALM_C[0]) / CALM_R[0], dy = (v - CALM_C[1]) / CALM_R[1];
    var d = Math.min(1, Math.max(0, (Math.sqrt(dx * dx + dy * dy) - CALM_IN) / (1 - CALM_IN)));
    return 1 - d * d * (3 - 2 * d);
  }

  function cloudSea(L, wsky) {
    var span = wsky + MARGIN * 2, k = RES;
    var cv = new Canvas(span * k, H * k, true), w = cv.w, h = cv.h;
    var baseY = L.y * H, count = Math.floor((span + L.spacing * 2) / L.spacing) + 1;
    var tops = new Float64Array(w).fill(H);
    for (var i = 0; i < count; i++) {
      var r = L.radius * (0.6 + 0.4 * Math.sin(i * 2.7)), cx = i * L.spacing - L.spacing + MARGIN;
      var left = Math.max(0, Math.trunc((cx - r) * k)), right = Math.min(w - 1, Math.trunc((cx + r) * k));
      for (var x = left; x <= right; x++) {
        var dx = (x + 0.5) / k - cx;
        if (dx * dx > r * r) continue;
        tops[x] = Math.min(tops[x], baseY - Math.sqrt(r * r - dx * dx) * 0.8);
      }
    }
    for (var x2 = 0; x2 < w; x2++) {
      var top = Math.min(tops[x2], baseY) * k;
      for (var y = Math.max(0, Math.round(top)); y < h; y++) {
        var rel = (y - top) / k, t = th(x2, y);
        var c = rel < SEA_RIM ? L.top : (rel < SEA_MID + t * SEA_JITTER ? L.mid : L.shade);
        var cm = calm((x2 / k - MARGIN) / wsky, y / h) * SEA_CALM;
        cv.put(x2, y, t < cm ? L.mid : c);
      }
    }
    return cv;
  }





  window.BP = window.BP || {};
  window.BP.cloudSky = {
    spec: SPEC,
    RES: RES,
    MARGIN: MARGIN,
    H: H,
    th: th,
    rgb: rgb,
    mix: mix,
    sun: sun,
    cloudSea: cloudSea,
    Canvas: Canvas,
    Random: Random,
    drift: function (i, t) {
      var e = Math.min(1, Math.max(0, t / DRIFT_RAMP));
      return DRIFT_REACH[i] * Math.sin(t / DRIFT_PERIOD[i] * 2 * Math.PI) * e * e * (3 - 2 * e);
    }
  };

})();
