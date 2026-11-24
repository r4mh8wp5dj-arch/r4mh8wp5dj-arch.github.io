(function () {
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var H = 260, RES = 2, BASE_W = 120, MARGIN = 16, FRAMES = 48, FPS = 2;
  var DRIFT_REACH = [5, 9, 14], DRIFT_PERIOD = [26, 20, 15], DRIFT_RAMP = 6;
  var SEA_RIM = 0.5, SEA_MID = 5, SEA_JITTER = 3, SEA_CALM = 0.6;
  var CALM_C = [0.5, 0.61], CALM_R = [0.5, 0.3], CALM_IN = 0.4;
  var BIRD_UP = ['#.........#', '.##.....##.', '...#...#...', '....#.#....', '.....#.....'];
  var BIRD_DOWN = ['.....#.....', '...##.##...', '.##.....##.', '#.........#', '...........'];
  var BANDS = 14, PATCH_LEVELS = 12, GLOW_FALLOFF = 1.6, STAR_ARM = 0.4, DITHER_STEP = 0.03;

  function rgb(h) { return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function th(x, y) { return (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16; }
  function layer(y, r, s, top, mid, shade) { return { y: y, radius: r, spacing: s, top: rgb(top), mid: rgb(mid), shade: rgb(shade) }; }
  function patch(x, y, rx, ry, c, a) { return { x: x, y: y, rx: rx, ry: ry, color: rgb(c), alpha: a }; }

  var SCENES = {
    dusk: {
      sky: [0x1E1E5A, 0x4A3C8A, 0x9A64A0, 0xE88C94, 0xFFC08E],
      patches: [patch(0.7, 0.5, 0.75, 0.24, 0xFFE0A8, 0.22), patch(0.25, 0.15, 0.6, 0.2, 0x14144A, 0.36)],
      stars: 46, starsTo: 0.25,
      layers: [layer(0.63, 9, 13, 0xC8A8D8, 0xA48AC4, 0x7E6AAA), layer(0.72, 12, 17, 0xF0C8D4, 0xD4A6C4, 0xA884B0), layer(0.83, 16, 22, 0xFFF0EA, 0xF4D4D8, 0xD4A8BC)]
    },
    dawn: {
      sky: [0x4E7EC8, 0x86B0E2, 0xC4D2E6, 0xFFD6B0, 0xFFBC92],
      patches: [patch(0.3, 0.58, 0.55, 0.18, 0xFFE8B8, 0.42), patch(0.75, 0.12, 0.6, 0.2, 0x3E6CB8, 0.3)],
      stars: 0, starsTo: 0,
      layers: [layer(0.64, 9, 14, 0xEAF0FA, 0xCAD6EC, 0xAAB6D4), layer(0.73, 12, 18, 0xFFF6EE, 0xF2DCD6, 0xD6BAC4), layer(0.84, 16, 23, 0xFFFFFF, 0xF6ECE8, 0xDCCAD2)],
      sun: { x: 0.3, y: 0.63, radius: 15, top: rgb(0xFFF4C8), bottom: rgb(0xFFC878) },
      birds: 3
    },
    noon: {
      sky: [0x2A66CC, 0x4886DE, 0x74AAEA, 0xA6CAF2, 0xD2E6F8],
      patches: [patch(0.74, 0.14, 0.45, 0.16, 0xE6F2FF, 0.36), patch(0.2, 0.45, 0.6, 0.2, 0x3A78D6, 0.3)],
      stars: 0, starsTo: 0,
      layers: [layer(0.64, 9, 14, 0xFFFFFF, 0xE2ECF8, 0xBCCCE4), layer(0.73, 12, 18, 0xFFFFFF, 0xEAF2FA, 0xC8D8EC), layer(0.84, 16, 23, 0xFFFFFF, 0xF4F8FE, 0xD6E2F2)],
      sun: { x: 0.74, y: 0.14, radius: 10, top: rgb(0xFFFFF2), bottom: rgb(0xFFF0B4) },
      birds: 2
    },
    afternoon: {
      sky: [0x5A2E7C, 0xB4567A, 0xF08A58, 0xFFBC5C, 0xFFDC98],
      patches: [patch(0.55, 0.58, 0.6, 0.22, 0xFFE8A0, 0.44), patch(0.2, 0.12, 0.6, 0.2, 0x3A1A5E, 0.36)],
      stars: 24, starsTo: 0.15,
      layers: [layer(0.64, 9, 13, 0xF0A898, 0xCC8090, 0x9A5C7A), layer(0.73, 12, 17, 0xFFCCA0, 0xEAA48C, 0xC27C88), layer(0.84, 16, 22, 0xFFF2D8, 0xFFD2B0, 0xE8AA98)],
      sun: { x: 0.55, y: 0.62, radius: 21, top: rgb(0xFFF6C8), bottom: rgb(0xFFA850) },
      rays: 7
    }
  };
  var ORDER = ['dusk', 'dawn', 'noon', 'afternoon', 'dusk'];
  var GLOW_HALO = [[3, 0.16], [8, 0.08]];
  var BIRD = rgb(0x4A3A5E);
  var WHITE = rgb(0xFFFFFF), STAR_BLUE = rgb(0xBFD8FF);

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

  function gradient(colors) {
    var stops = colors.map(function (c, i) { return [i / Math.max(1, colors.length - 1), rgb(c)]; });
    return function (t) {
      var up = -1;
      for (var i = 0; i < stops.length; i++) if (stops[i][0] >= t) { up = i; break; }
      if (up <= 0) return t <= 0 ? stops[0][1] : stops[stops.length - 1][1];
      var a = stops[up - 1], b = stops[up];
      return mix(a[1], b[1], (t - a[0]) / Math.max(0.0001, b[0] - a[0]));
    };
  }

  function banded(cv, color) {
    var bands = BANDS * cv.h / H;
    for (var y = 0; y < cv.h; y++) {
      var t = y / Math.max(1, cv.h - 1) * bands, low = Math.floor(t);
      for (var x = 0; x < cv.w; x++) cv.put(x, y, color(Math.min(1, (low + (t - low > th(x, y) ? 1 : 0)) / bands)));
    }
  }

  function patches(cv, list) {
    list.forEach(function (p) {
      for (var y = 0; y < cv.h; y++) {
        for (var x = 0; x < cv.w; x++) {
          var dx = (x + 0.5) / cv.w - p.x, dy = (y + 0.5) / cv.h - p.y;
          var d = Math.sqrt(Math.pow(dx / p.rx, 2) + Math.pow(dy / p.ry, 2));
          if (d >= 1) continue;
          var fall = d < 0.45 ? 1 - d / 0.45 * 0.45 : 0.55 * (1 - (d - 0.45) / 0.55);
          var s = p.alpha * fall * PATCH_LEVELS, lv = Math.floor(s) + (s - Math.floor(s) > th(x, y) ? 1 : 0);
          if (lv > 0) cv.put(x, y, p.color, lv / PATCH_LEVELS);
        }
      }
    });
  }

  function starfield(cv, count, maxY, seed) {
    var r = new Random(seed);
    for (var i = 0; i < count; i++) {
      var x = Math.floor(r.next() * cv.w), y = Math.floor(r.next() * maxY), roll = r.next(), fade = 1 - y / maxY * 0.6;
      if (roll < 0.55) cv.put(x, y, STAR_BLUE, (0.25 + r.next() * 0.2) * fade);
      else if (roll < 0.92) cv.put(x, y, WHITE, (0.55 + r.next() * 0.35) * fade);
      else cv.star(x, y, WHITE, true, STAR_ARM * fade);
    }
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

  function base(spec, wsky) {
    var w = wsky * RES, h = H * RES, k = RES;
    var cv = new Canvas(w, h);
    banded(cv, gradient(spec.sky));
    patches(cv, spec.patches);
    if (spec.stars > 0) starfield(cv, Math.round(spec.stars * wsky / BASE_W), h * spec.starsTo, spec.stars * 0x51);
    if (spec.sun) {
      var s = spec.sun, sx = s.x * w, sy = s.y * h;
      glow(cv, sx, sy, s.radius * k, s.top);
      cv.disc(sx, sy, s.radius * k, function (u, v, x, y) {
        var t = (v + 1) / 2 * 6, q = Math.floor(t) + (t - Math.floor(t) > th(Math.max(0, x), Math.max(0, y)) ? 1 : 0);
        return mix(s.top, s.bottom, Math.min(1, q / 6));
      });
    }
    return cv;
  }

  function rayField(w, h, sun, count) {
    var k = RES, cx = sun.x * w, cy = sun.y * h, idx = [], slots = [], base = [], ths = [];
    for (var y = 0; y < Math.floor(cy); y++) {
      for (var x = 0; x < w; x++) {
        var dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
        if (r <= (sun.radius + 2) * k) continue;
        var slot = Math.atan2(-dy, dx) / Math.PI * count, d = Math.abs(slot - Math.round(slot)) / 0.12 / count;
        if (d >= 1) continue;
        var lv = (1 - d) * (1 - Math.min(1, r / (h * 0.6))) * 3;
        if (lv <= 0) continue;
        idx.push(y * w + x); slots.push(Math.round(slot)); base.push(lv); ths.push(th(x, y));
      }
    }
    return { idx: idx, slots: slots, base: base, ths: ths, color: sun.top, w: w };
  }

  function rays(cv, field, phase) {
    var n = field.idx.length, w = field.w, cache = {};
    for (var i = 0; i < n; i++) {
      var s = field.slots[i], sh = cache[s];
      if (sh === undefined) sh = cache[s] = 1 - 0.4 * (0.5 + 0.5 * Math.sin(phase + s * 1.9));
      var lv = field.base[i] * sh, q = Math.floor(lv) + (lv - Math.floor(lv) > field.ths[i] ? 1 : 0);
      if (q > 0) { var at = field.idx[i]; cv.put(at % w, (at - at % w) / w, field.color, q / 3 * 0.3); }
    }
  }

  function birds(cv, count, phase, shift) {
    var k = RES;
    for (var i = 0; i < count; i++) {
      var p = phase + i * 2;
      var x = (18 + shift + i * 26 + 8 * Math.sin(p)) * k, y = (H * (0.3 + i * 0.04) + 3 * Math.sin(p * 2)) * k;
      var rows = Math.sin(p * 4) > 0 ? BIRD_UP : BIRD_DOWN;
      rows.forEach(function (row, j) {
        for (var ii = 0; ii < row.length; ii++) if (row[ii] === '#') cv.put(Math.floor(x) + ii, Math.floor(y) + j, BIRD);
      });
    }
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

  function puff(w, seed, top, mid, shade) {
    var r = new Random(seed), n = 4 + Math.floor(r.next() * 3), blobs = [];
    var cw = Math.ceil(w * 1.3) + 4, ch = Math.ceil(w * 0.62) + 4, cx = cw / 2, cy = Math.ceil(w * 0.5) + 1;
    for (var i = 0; i < n; i++) {
      var f = i / (n - 1) - 0.5, rad = w * (0.16 + (0.5 - Math.abs(f)) * 0.22) * (0.85 + r.next() * 0.3);
      blobs.push([cx + f * w * 0.78, cy - rad * 0.35 + (r.next() - 0.5) * 2, rad]);
    }
    var floor = Math.ceil(cy + w * 0.08), cv = new Canvas(cw, ch, true);
    function inside(x, y) {
      if (y > floor) return false;
      for (var b = 0; b < blobs.length; b++) { var dx = x + 0.5 - blobs[b][0], dy = y + 0.5 - blobs[b][1]; if (dx * dx + dy * dy <= blobs[b][2] * blobs[b][2]) return true; }
      return false;
    }
    for (var y = Math.floor(cy - w * 0.5); y <= floor; y++) {
      for (var x = Math.floor(cx - w * 0.6); x <= Math.ceil(cx + w * 0.6); x++) {
        if (x < 0 || y < 0 || !inside(x, y)) continue;
        var rel = (y - (cy - w * 0.3)) / (w * 0.38), c = rel < 0.42 ? top : mid;
        if (!inside(x, y - 2) || !inside(x - 2, y - 1)) c = rel < 0.8 ? top : mid;
        if (y > floor - 2 || (!inside(x + 2, y + 1) && rel > 0.42)) c = shade;
        cv.put(x, y, c);
      }
    }
    return cv;
  }

  function sceneAt(date) {
    var m = date.getHours() * 60 + date.getMinutes();
    return ORDER[Math.max(0, Math.min(ORDER.length - 1, Math.floor(m / (1440 / ORDER.length))))];
  }

  function hexOf(c) { return '#' + c.map(function (v) { var s = Math.round(v * 255).toString(16); return s.length < 2 ? '0' + s : s; }).join(''); }

  function pickScene() {
    var q = /[?&]sky=(\w+)/.exec(location.search);
    return q && SCENES[q[1]] ? q[1] : sceneAt(new Date());
  }

  var scene = pickScene(), spec = SCENES[scene];
  document.documentElement.setAttribute('data-scene', scene);
  var rootStyle = document.documentElement.style;
  rootStyle.setProperty('--sky-top', hexOf(rgb(spec.sky[0])));
  rootStyle.setProperty('--cloud-top', hexOf(spec.layers[2].top));
  rootStyle.setProperty('--cloud-mid', hexOf(spec.layers[2].mid));
  rootStyle.setProperty('--cloud-floor', hexOf(spec.layers[2].shade));
  rootStyle.setProperty('--cloud-back', hexOf(spec.layers[1].shade));
  var floor = spec.layers[2].shade, lum = 0.2126 * floor[0] + 0.7152 * floor[1] + 0.0722 * floor[2];
  document.documentElement.classList.add(lum > 0.45 ? 'floor-light' : 'floor-dark');

  window.BP = window.BP || {};
  window.BP.cloudSky = {
    scene: scene,
    spec: spec,
    RES: RES,
    MARGIN: MARGIN,
    H: H,
    base: base,
    cloudSea: cloudSea,
    puff: puff,
    mix: mix,
    hexOf: hexOf,
    rays: rays,
    rayField: rayField,
    birds: birds,
    frames: FRAMES,
    fps: FPS,
    drift: function (i, t) {
      var e = Math.min(1, Math.max(0, t / DRIFT_RAMP));
      return DRIFT_REACH[i] * Math.sin(t / DRIFT_PERIOD[i] * 2 * Math.PI) * e * e * (3 - 2 * e);
    },
    BASE_W: BASE_W
  };
})();
