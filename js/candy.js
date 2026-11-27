(function () {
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
  function flowing(at, set) {
    var T = set || TONES, n = T.length, w = at % n;
    if (w < 0) w += n;
    var i = Math.floor(w), a = T[i % n], b = T[(i + 1) % n], f = w - i;
    return { light: mixRgb(a.light, b.light, f), base: mixRgb(a.base, b.base, f), deep: mixRgb(a.deep, b.deep, f) };
  }
  function css(c) { return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')'; }
  function shade(t, row) { return row < 2 ? t.light : (row === 2 ? t.base : t.deep); }

  function mixLinear(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }

  window.BP = window.BP || {};
  window.BP.candy = { tone: tone, mixRgb: mixRgb, TONES: TONES, FIRE: [tone([1, 0.784, 0.341], [1, 0.722, 0.149], [1, 0.349, 0.051]), tone([1, 0.722, 0.149], [1, 0.541, 0.239], [0.722, 0.059, 0.039])], flowing: flowing, css: css, shade: shade, mixLinear: mixLinear, FLOW_SPEED: 0.35 * 1.8, SPACING: 0.42, SAMPLES: 4, ROWS: [0, 0.25, 0.52, 0.78, 1] };
})();
