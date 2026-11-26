(function () {
  var C = window.BP && window.BP.candy;
  if (!C) return;
  var me = document.currentScript, ROOT = me ? me.src.replace(/js\/score\.js.*$/, '') : '';
  var ART = 4, PAD = { top: 4, left: 4, bottom: 14, right: 8 }, TEXT_H = 42, TRACKING = 2, DROP_ALPHA = 0.32;
  var ADVANCE = [21.75, 15.5, 21.25, 21, 21.25, 21, 21.25, 19.75, 22, 21.25];
  var LAYERS = ['drop', 'body', 'face', 'gloss'];
  var glyphs = ADVANCE.map(function (adv, d) {
    var img = {};
    LAYERS.forEach(function (k) { var im = new Image(); im.src = ROOT + 'assets/img/score/d' + d + '-' + k + '.webp'; img[k] = im; });
    return { adv: adv, img: img };
  });
  var work = document.createElement('canvas'), fill = document.createElement('canvas');

  function ready() {
    return glyphs.every(function (g) { return LAYERS.every(function (k) { return g.img[k].complete && g.img[k].naturalWidth; }); });
  }

  function layout(text) {
    var x = 0, placed = [];
    for (var i = 0; i < text.length; i++) {
      var d = text.charCodeAt(i) - 48;
      if (d < 0 || d > 9) continue;
      placed.push({ g: glyphs[d], x: x });
      x += glyphs[d].adv + TRACKING;
    }
    var w = Math.max(0, x - TRACKING);
    return { placed: placed, text: w, w: w + PAD.left + PAD.right, h: TEXT_H + PAD.top + PAD.bottom };
  }

  function row(g, L, layer, s) {
    L.placed.forEach(function (p) {
      var im = p.g.img[layer];
      g.drawImage(im, p.x * s, 0, im.naturalWidth / ART * s, im.naturalHeight / ART * s);
    });
  }

  function size(c, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }

  function flowFill(L, s, phase, W, H) {
    size(fill, W, H);
    var g = fill.getContext('2d'), span = Math.max(1, L.placed.length) * C.SPACING;
    var cols = Math.max(2, Math.ceil(span * C.SAMPLES) + 1), picked = [];
    for (var c = 0; c < cols; c++) picked.push(C.flowing(phase - span * c / (cols - 1)));
    var x0 = PAD.left * s, x1 = (PAD.left + L.text) * s, top = PAD.top * s, th = TEXT_H * s, R = C.ROWS;
    for (var y = 0; y < H; y++) {
      var v = Math.max(0, Math.min(1, (y + 0.5 - top) / th)), k = 0;
      while (k < R.length - 2 && v > R[k + 1]) k++;
      var f = (v - R[k]) / (R[k + 1] - R[k]), gr = g.createLinearGradient(x0, 0, Math.max(x0 + 1, x1), 0);
      picked.forEach(function (t, i) { gr.addColorStop(i / (cols - 1), C.css(C.mixLinear(C.shade(t, k), C.shade(t, k + 1), f))); });
      g.fillStyle = gr;
      g.fillRect(0, y, W, 1);
    }
    var deep = g.createLinearGradient(x0, 0, Math.max(x0 + 1, x1), 0);
    picked.forEach(function (t, i) { deep.addColorStop(i / (cols - 1), C.css(t.deep)); });
    return deep;
  }

  function draw(target, text, opts) {
    if (!ready()) return false;
    opts = opts || {};
    var L = layout(text), s = opts.unit || 1, W = Math.ceil(L.w * s), H = Math.ceil(L.h * s);
    if (!W || !H) return false;
    size(work, W, H);
    var w = work.getContext('2d');
    var deep = flowFill(L, s, opts.phase || 0, W, H);
    var g = target;
    g.save();
    g.translate(opts.x || 0, opts.y || 0);
    if (!opts.center) g.translate(W / 2, H / 2);
    if (opts.scale) g.scale(opts.scale, opts.scale);
    g.translate(-W / 2, -H / 2);
    g.imageSmoothingQuality = w.imageSmoothingQuality = 'high';
    g.globalAlpha = DROP_ALPHA;
    row(g, L, 'drop', s);
    g.globalAlpha = 1;

    w.globalCompositeOperation = 'source-over';
    w.clearRect(0, 0, W, H);
    row(w, L, 'body', s);
    w.globalCompositeOperation = 'source-in';
    w.fillStyle = deep;
    w.fillRect(0, 0, W, H);
    w.globalCompositeOperation = 'multiply';
    row(w, L, 'body', s);
    w.globalCompositeOperation = 'destination-in';
    row(w, L, 'body', s);
    w.globalCompositeOperation = 'source-over';
    g.drawImage(work, 0, 0);

    w.clearRect(0, 0, W, H);
    row(w, L, 'face', s);
    w.globalCompositeOperation = 'source-in';
    w.drawImage(fill, 0, 0);
    w.globalCompositeOperation = 'source-over';
    g.drawImage(work, 0, 0);
    row(g, L, 'gloss', s);
    g.restore();
    return true;
  }

  window.BP = window.BP || {};
  window.BP.score = { draw: draw, layout: layout, ready: ready, PAD: PAD, TEXT_H: TEXT_H, FLOW_SPEED: C.FLOW_SPEED };
})();
