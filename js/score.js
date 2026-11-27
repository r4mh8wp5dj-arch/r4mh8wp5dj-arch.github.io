(function () {
  var C = window.BP && window.BP.candy;
  if (!C) return;
  var me = document.currentScript, ROOT = me ? me.src.replace(/js\/score\.js.*$/, '') : '';
  var DROP_ALPHA = 0.32, LAYERS = ['drop', 'body', 'face', 'gloss'];
  var work = document.createElement('canvas'), fill = document.createElement('canvas'), mask = document.createElement('canvas');
  var DIGITS = { '0': 21.75, '1': 15.5, '2': 21.25, '3': 21, '4': 21.25, '5': 21, '6': 21.25, '7': 19.75, '8': 22, '9': 21.25, '+': 22 };
  var WORDS = { 67: 29.333, 72: 34, 65: 29.667, 73: 16, 78: 34.667, 120: 26.333, 48: 29, 49: 20.667, 50: 28.333, 51: 28, 52: 28.333, 53: 28, 54: 28.333, 55: 26.333, 56: 29.333, 57: 28.333, 33: 15, 90: 27.333, 304: 16, 82: 30.667, 79: 31, 70: 26, 69: 27, 83: 28.333, 68: 31.333 };

  function size(c, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }

  function font(def) {
    var glyphs = {};
    Object.keys(def.advance).forEach(function (key) {
      var img = {};
      LAYERS.forEach(function (k) { var im = new Image(); im.src = ROOT + def.dir + def.file(key) + '-' + k + '.webp'; img[k] = im; });
      glyphs[key] = { adv: def.advance[key], img: img };
    });
    var PAD = def.pad, TEXT_H = def.textH, TRACKING = def.tracking, ART = def.art;

    function ready() {
      return Object.keys(glyphs).every(function (n) { return LAYERS.every(function (k) { return glyphs[n].img[k].complete && glyphs[n].img[k].naturalWidth; }); });
    }

    function layout(text) {
      var x = 0, placed = [];
      for (var i = 0; i < text.length; i++) {
        if (text[i] === ' ') { x += def.space + TRACKING; continue; }
        var g = glyphs[def.key(text[i])];
        if (!g) continue;
        placed.push({ g: g, x: x });
        x += g.adv + TRACKING;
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

    function flowFill(L, s, phase, W, H, tones, spacing) {
      size(fill, W, H);
      var g = fill.getContext('2d'), span = Math.max(1, L.placed.length) * (spacing || C.SPACING);
      var cols = Math.max(2, Math.ceil(span * C.SAMPLES) + 1), picked = [];
      for (var c = 0; c < cols; c++) picked.push(C.flowing(phase - span * c / (cols - 1), tones));
      var x0 = PAD.left * s, x1 = (PAD.left + L.text) * s, top = PAD.top * s, th = TEXT_H * s, R = C.ROWS;
      var step = Math.max(1, Math.ceil(H / 48));
      for (var y = 0; y < H; y += step) {
        var v = Math.max(0, Math.min(1, (y + step / 2 - top) / th)), k = 0;
        while (k < R.length - 2 && v > R[k + 1]) k++;
        var f = (v - R[k]) / (R[k + 1] - R[k]), gr = g.createLinearGradient(x0, 0, Math.max(x0 + 1, x1), 0);
        picked.forEach(function (t, i) { gr.addColorStop(i / (cols - 1), C.css(C.mixLinear(C.shade(t, k), C.shade(t, k + 1), f))); });
        g.fillStyle = gr;
        g.fillRect(0, y, W, step);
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
      var deep = flowFill(L, s, opts.phase || 0, W, H, opts.tones, opts.spacing);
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
      size(mask, W, H);
      var m = mask.getContext('2d');
      m.clearRect(0, 0, W, H);
      row(m, L, 'body', s);
      w.globalCompositeOperation = 'destination-in';
      w.drawImage(mask, 0, 0);
      w.globalCompositeOperation = 'source-over';
      g.drawImage(work, 0, 0);

      w.clearRect(0, 0, W, H);
      row(w, L, 'face', s);
      w.globalCompositeOperation = 'source-in';
      w.drawImage(fill, 0, 0);
      if (opts.sweep) {
        w.globalCompositeOperation = 'source-atop';
        opts.sweep.forEach(function (p) {
          var bw = H * 0.8, x = -bw * 2 + (W + bw * 3) * p, gr = w.createLinearGradient(x, 0, x + bw, 0);
          [[0, 0], [0.26, 0.18], [0.5, 0.55], [0.74, 0.18], [1, 0]].forEach(function (q) { gr.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')'); });
          w.save(); w.translate(x + bw / 2, H / 2); w.rotate(18 * Math.PI / 180); w.translate(-(x + bw / 2), -H / 2);
          w.fillStyle = gr; w.fillRect(x, -H / 2, bw, H * 2); w.restore();
        });
      }
      w.globalCompositeOperation = 'source-over';
      g.drawImage(work, 0, 0);
      row(g, L, 'gloss', s);
      g.restore();
      return true;
    }

    return { draw: draw, layout: layout, ready: ready, PAD: PAD, TEXT_H: TEXT_H, SIZE: def.size, FLOW_SPEED: C.FLOW_SPEED };
  }

  var digits = font({ dir: 'assets/img/score/', advance: DIGITS, art: 4, size: 33, pad: { top: 4, left: 4, bottom: 14, right: 8 }, textH: 42, tracking: 2, space: 33 * 0.28,
    key: function (ch) { return ch; }, file: function (k) { return 'd' + (k === '+' ? 'plus' : k); } });
  var words = font({ dir: 'assets/img/word/', advance: WORDS, art: 3, size: 44, pad: { top: 6, left: 6, bottom: 19, right: 11 }, textH: 56, tracking: 2 * 44 / 33, space: 44 * 0.28,
    key: function (ch) { return ch.charCodeAt(0); }, file: function (k) { return 'w' + k; } });

  window.BP = window.BP || {};
  window.BP.score = digits;
  window.BP.words = words;
})();
