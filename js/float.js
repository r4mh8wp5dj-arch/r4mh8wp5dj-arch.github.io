(function () {
  var S = window.BP && window.BP.cloudSky, I = window.BP && window.BP.iso;
  var host = document.querySelector('[data-drift]');
  if (!S || !I || !host) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas');
  cv.className = 'drift-cv';
  host.appendChild(cv);
  var ctx = cv.getContext('2d');
  var L = S.spec.layers, LIGHT = [1, 1, 1];
  var tints = [
    [S.mix(L[0].top, LIGHT, 0.25), S.mix(L[0].mid, LIGHT, 0.25), S.mix(L[0].shade, LIGHT, 0.25)],
    [L[1].top, L[1].mid, L[1].shade],
    [L[2].top, L[2].mid, L[2].shade]
  ];
  var VIEW = I.view(Math.PI / 4 - 0.22, 0.6);
  var clouds = [], pieces = [], W = 0, H = 0, dpr = 1, k = 1, seed = 7;

  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function build() {
    var r = host.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    k = Math.max(2, Math.round(Math.max(H, 520) / 520 * 2 * dpr));
    seed = 7;
    clouds = [];
    var count = Math.max(5, Math.round(W / 170));
    for (var i = 0; i < count; i++) {
      var depth = i % 3, t = tints[depth], w = 18 + depth * 8 + Math.floor(rand() * 10);
      var img = S.puff(w, 11 + i * 37, t[0], t[1], t[2]).image();
      clouds.push({ img: img, depth: depth, x: rand(), y: rand(), speed: (0.004 + depth * 0.003) * (rand() < 0.5 ? 1 : -1) });
    }
    clouds.sort(function (a, b) { return a.depth - b.depth; });
    pieces = [];
    var wide = W > 760, n = wide ? 8 : 5;
    for (var j = 0; j < n; j++) {
      var shape = I.randomShape(rand), side = j % 2 === 0;
      var lane = wide ? (side ? 0.03 + rand() * 0.2 : 0.77 + rand() * 0.2) : (side ? 0.02 + rand() * 0.16 : 0.82 + rand() * 0.16);
      pieces.push({ cells: shape.cells, c: Math.floor(rand() * 6), x: lane, y: rand(), size: (wide ? 18 : 12) + rand() * (wide ? 12 : 6), spin: (rand() - 0.5) * 0.25, yaw: rand() * 6.28, rise: 0.012 + rand() * 0.012, bob: rand() * 6.28 });
    }
  }

  function draw(t) {
    var y0 = window.scrollY;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = false;
    clouds.forEach(function (c) {
      var cw = c.img.width * k, ch = c.img.height * k, span = cv.width + cw;
      var x = ((c.x * span + t * c.speed * cv.width) % span + span) % span - cw;
      var par = 0.15 + c.depth * 0.18, sh = cv.height + ch;
      var y = ((c.y * sh - y0 * par * dpr) % sh + sh) % sh - ch;
      ctx.drawImage(c.img, Math.round(x), Math.round(y), cw, ch);
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pieces.forEach(function (p) {
      var span = H + p.size * 4;
      var y = ((p.y * span - t * p.rise * H - y0 * 0.35) % span + span) % span - p.size * 2;
      var x = p.x * W + Math.sin(t * 0.4 + p.bob) * 8;
      var M = I.mul(VIEW, I.rotY(p.yaw + t * p.spin));
      var items = p.cells.map(function (q) { return { x: q[0], y: q[1], z: q[2] || 0, c: p.c, k: 0.94 }; });
      I.cubes(ctx, items, { M: M, s: p.size, x: x, y: y, pivot: [1, 0.5, 0.5] });
    });
  }

  var elapsed = 0, last = null, running = false;
  function frame(now) {
    if (last !== null) elapsed += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(elapsed);
    if (document.hidden) { running = false; last = null; return; }
    requestAnimationFrame(frame);
  }
  function start() {
    if (reduce) { draw(0); return; }
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  }
  var timer = 0;
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(function () { build(); draw(elapsed); }, 150); });
  if (reduce) window.addEventListener('scroll', function () { draw(0); }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  build();
  start();
})();
