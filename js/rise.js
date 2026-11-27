(function () {
  var S = window.BP && window.BP.cloudSky;
  var root = document.querySelector('[data-rise]');
  if (!S || !root) return;
  var me = document.currentScript, ROOT = me ? me.src.replace(/js\/rise\.js.*$/, '') : '';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fixed = root.getAttribute('data-rise') === 'fixed';
  var VIEW = S.H * S.RES, WIDE = 300, MAX_STEP = 0.05, BAND_ROWS = 260 / 14;
  var SPACE_FADE = 220, SIDE_FADE = 90, NIGHT_STARS = 0.0011, SUN_X = { wide: 0.17, narrow: 0.24 };
  var MOON_DROP = 20, MOON_RIGHT = 120;
  var DUSK = [[0, null], [0.4, 0x1C1440], [0.72, 0x2E1D52], [1, 0x45266A]];
  var SUNSET = [[0.12, S.spec.sky[0]], [0.36, S.spec.sky[1]], [0.6, S.spec.sky[2]], [0.8, S.spec.sky[3]], [1, S.spec.sky[4]]];
  var WARM = [S.rgb(0xFFE6B8), S.rgb(0xF2D6A8)];
  var BOX = { blackhole: [129, 65], giant: [86, 54], rust: [26, 26], 'moon-ice': [25, 25], 'moon-amber': [14, 14], crescent: [55, 58] };
  var LAYOUT = {
    wide: [['blackhole', 0.1, 100], ['giant', 0.76, 64], ['moon-amber', 0.26, 300], ['rust', 0.34, 400], ['moon-ice', 0.86, 340]],
    narrow: [['blackhole', 0.04, 66], ['rust', 0.08, 380], ['giant', 0.58, 410], ['moon-ice', 0.84, 640]]
  };
  var images = {};
  ['bg-wide', 'bg-narrow'].forEach(function (n) { images[n] = load(ROOT + 'assets/img/space/' + n + '.webp'); });
  Object.keys(BOX).forEach(function (n) { images[n] = load(ROOT + 'assets/img/space/' + n + '.png'); });
  function load(src) { var im = new Image(); im.onload = function () { if (ready()) paint(); }; im.src = src; return im; }
  function ready() { return Object.keys(images).every(function (n) { return images[n].complete && images[n].naturalWidth; }); }

  var sky = document.createElement('canvas');
  sky.className = 'rise-sky';
  sky.setAttribute('aria-hidden', 'true');
  root.appendChild(sky);
  var clouds = fixed ? [] : S.spec.layers.map(function () {
    var wrap = document.createElement('div'), cv = document.createElement('canvas');
    wrap.className = 'rise-cloud';
    cv.className = 'rise-px';
    wrap.appendChild(cv);
    root.appendChild(wrap);
    return { wrap: wrap, canvas: cv };
  });

  var state = { key: '' }, seam = null;

  function metrics() {
    var vh = document.documentElement.clientHeight || window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var k = Math.max(1, Math.round(vh * dpr / VIEW)), unit = k / dpr;
    var w = root.clientWidth || window.innerWidth;
    var h = fixed ? vh : Math.max(vh, root.clientHeight);
    return { unit: unit, cols: Math.ceil(w / unit), rows: Math.ceil(h / unit), dpr: dpr, k: k };
  }

  function layout() {
    var m = metrics(), key = m.unit + ':' + m.cols + ':' + m.rows;
    if (key === state.key) return;
    m.base = state.unit === m.unit && state.cols === m.cols && state.base ? Math.min(state.base, m.rows) : m.rows;
    state = m;
    state.key = key;
    paint();
  }

  function lin(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function gam(v) { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }
  function lab(c) {
    var r = lin(c[0]), g = lin(c[1]), b = lin(c[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function okMix(a, b, f) {
    var p = lab(a), q = lab(b), L = p[0] + (q[0] - p[0]) * f, A = p[1] + (q[1] - p[1]) * f, B = p[2] + (q[2] - p[2]) * f;
    var l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3), m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3), s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
    return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
  }

  function seamColor(im) {
    if (seam && seam.src === im.src) return seam.color;
    var c = document.createElement('canvas');
    c.width = im.naturalWidth; c.height = 1;
    var g = c.getContext('2d');
    g.drawImage(im, 0, im.naturalHeight - 1, im.naturalWidth, 1, 0, 0, im.naturalWidth, 1);
    var d = g.getImageData(0, 0, c.width, 1).data, sum = [0, 0, 0];
    for (var i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
    var n = d.length / 4;
    seam = { src: im.src, color: [sum[0] / n / 255, sum[1] / n / 255, sum[2] / n / 255] };
    return seam.color;
  }

  function faded(im, cols, rows) {
    var c = document.createElement('canvas');
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    var g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    if (rows > c.height) {
      var gy = g.createLinearGradient(0, c.height - SPACE_FADE, 0, c.height);
      gy.addColorStop(0, 'rgba(0,0,0,1)');
      gy.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gy;
      g.fillRect(0, 0, c.width, c.height);
    }
    if (cols > c.width) {
      var gx = g.createLinearGradient(0, 0, c.width, 0), f = SIDE_FADE / c.width;
      gx.addColorStop(0, 'rgba(0,0,0,0)');
      gx.addColorStop(f, 'rgba(0,0,0,1)');
      gx.addColorStop(1 - f, 'rgba(0,0,0,1)');
      gx.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gx;
      g.fillRect(0, 0, c.width, c.height);
    }
    return c;
  }

  function paint() {
    var m = state;
    if (!m.cols || !m.rows || !ready()) return;
    var cols = m.cols, rows = m.rows, wide = cols > WIDE, bg = images[wide ? 'bg-wide' : 'bg-narrow'];
    var base = fixed ? rows : m.base, extra = rows - base;
    var spaceEnd = Math.min(base, bg.naturalHeight), from = Math.max(0, spaceEnd - SPACE_FADE);
    var span = Math.max(1, base - from), tb = fixed ? 1 : Math.max(0.2, (base - Math.min(VIEW, base) - from) / span), J = Math.round(from + span * tb);
    var stops = DUSK.map(function (p) { return [p[0] * tb, p[1] === null ? seamColor(bg) : S.rgb(p[1])]; });
    if (!fixed) SUNSET.forEach(function (p) { stops.push([tb + (1 - tb) * p[0], S.rgb(p[1])]); });
    function pathAt(t) {
      for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) return okMix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
      return stops[stops.length - 1][1];
    }
    var cv = new S.Canvas(cols, rows), bands = Math.max(4, Math.round(span / BAND_ROWS));
    for (var y = 0; y < rows; y++) {
      var yb = y < J ? y : y < J + extra ? J : y - extra, flat = y >= J && y < J + extra;
      var u = Math.max(0, (yb - from) / span) * bands, low = Math.floor(u), f = flat ? 0 : u - low;
      var a = pathAt(Math.min(1, low / bands)), b = pathAt(Math.min(1, (low + 1) / bands));
      for (var x = 0; x < cols; x++) cv.put(x, y, f > S.th(x, yb) ? b : a);
    }
    if (!fixed) {
      var rnd = new S.Random(0x7111 + cols), nightEnd = from + span * tb, count = Math.round(cols * (nightEnd - from) * NIGHT_STARS);
      for (var i = 0; i < count; i++) {
        var sy = from + Math.floor(rnd.next() * (nightEnd - from)), sx = Math.floor(rnd.next() * cols);
        cv.put(sx, sy, WARM[i % 2], (0.3 + rnd.next() * 0.4) * (1 - (sy - from) / (nightEnd - from)));
      }
      var block = Math.min(VIEW, rows), sunX = Math.round(cols * (wide ? SUN_X.wide : SUN_X.narrow));
      S.sun(cv, sunX, rows - block + S.spec.sun.y * VIEW, S.spec.sun);
    }
    sky.width = cols; sky.height = rows;
    sky.style.width = cols * m.unit + 'px';
    sky.style.height = rows * m.unit + 'px';
    var g = sky.getContext('2d');
    g.putImageData(new ImageData(cv.px, cols, rows), 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(faded(bg, cols, rows), Math.floor((cols - bg.naturalWidth) / 2), 0);
    LAYOUT[wide ? 'wide' : 'narrow'].forEach(function (p) {
      var im = images[p[0]], px = Math.round(cols * p[1]), py = p[2];
      if (py + BOX[p[0]][1] < rows) g.drawImage(im, px, py);
    });
    var anchor = document.querySelector('[data-moon]');
    if (!fixed && anchor && wide) {
      var my = Math.round((anchor.getBoundingClientRect().top - root.getBoundingClientRect().top) / m.unit) + MOON_DROP;
      g.drawImage(images.crescent, cols - MOON_RIGHT, my);
    }
    var wsky = Math.ceil(cols / S.RES) + 1, shift = Math.floor((wsky * S.RES - cols) / 2);
    clouds.forEach(function (l, li) {
      var img = S.cloudSea(S.spec.layers[li], wsky).image(), c = l.canvas, u = m.unit;
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      l.wrap.style.top = (rows - Math.min(VIEW, rows)) * u + 'px';
      l.wrap.style.left = (-shift - S.MARGIN * S.RES) * u + 'px';
      c.style.width = img.width * u + 'px';
      c.style.height = img.height * u + 'px';
    });
  }

  var elapsed = 0, last = null, running = false;
  function tick(now) {
    if (last !== null) elapsed += Math.min(MAX_STEP, (now - last) / 1000);
    last = now;
    clouds.forEach(function (l, i) {
      var dx = Math.round(S.drift(i, elapsed) * S.RES * state.k) / state.dpr;
      l.wrap.style.transform = 'translate3d(' + dx + 'px,0,0)';
    });
    if (document.hidden) { running = false; last = null; return; }
    requestAnimationFrame(tick);
  }
  function start() {
    if (reduce || fixed || running) return;
    running = true;
    last = null;
    requestAnimationFrame(tick);
  }

  var timer = 0;
  function later() { clearTimeout(timer); timer = setTimeout(layout, 140); }
  window.addEventListener('resize', later);
  if (!fixed && window.ResizeObserver) new ResizeObserver(layout).observe(root);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  layout();
  start();
})();
