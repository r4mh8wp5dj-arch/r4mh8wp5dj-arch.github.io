(function (g) {
  var HEX = ['#E84D3D', '#3D70D9', '#4DB06E', '#F2B03B', '#A854C9', '#2EB5C4'];
  var RGB = HEX.map(function (h) {
    return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)];
  });
  var LIGHT = norm([-0.55, 0.8, 0.5]);
  var cache = {};

  var CORNERS = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]];
  var FACES = [
    { v: [4, 5, 6, 7], n: [0, 1, 0], uv: [4, 5, 7, 6] },
    { v: [0, 3, 2, 1], n: [0, -1, 0], uv: [0, 1, 3, 2] },
    { v: [1, 2, 6, 5], n: [1, 0, 0], uv: [5, 6, 1, 2] },
    { v: [0, 4, 7, 3], n: [-1, 0, 0], uv: [7, 4, 3, 0] },
    { v: [3, 7, 6, 2], n: [0, 0, 1], uv: [7, 6, 3, 2] },
    { v: [0, 1, 5, 4], n: [0, 0, -1], uv: [5, 4, 1, 0] }
  ];
  var RR = (function () {
    function ring(ins, rad, seg) {
      var out = [], lo = ins + rad, hi = 1 - ins - rad;
      [[hi, lo, -0.5], [hi, hi, 0], [lo, hi, 0.5], [lo, lo, 1]].forEach(function (c) {
        for (var i = 0; i <= seg; i++) {
          var a = (c[2] + i / seg * 0.5) * Math.PI;
          out.push([c[0] + Math.cos(a) * rad, c[1] + Math.sin(a) * rad]);
        }
      });
      return out;
    }
    return { outer: ring(0.1, 0.16, 4), inner: ring(0.13, 0.13, 4), face: ring(0.055, 0.14, 4), ghost: ring(0.012, 0.15, 4) };
  })();
  function mixRgb(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function pathUV(ctx, map, ring) {
    ctx.beginPath();
    ring.forEach(function (q, i) { var m = map(q[0], q[1]); if (i) ctx.lineTo(m[0], m[1]); else ctx.moveTo(m[0], m[1]); });
    ctx.closePath();
  }
  function convexHull(p) {
    var pts = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), lo = [], hi = [];
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    pts.forEach(function (q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (var i = pts.length - 1; i >= 0; i--) { var q = pts[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    hi.pop(); lo.pop();
    return lo.concat(hi);
  }
  function roundPath(ctx, pts, r) {
    ctx.beginPath();
    roundTo(ctx, pts, r);
  }
  function roundTo(ctx, pts, r) {
    for (var i = 0; i < pts.length; i++) {
      var p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length];
      var d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
      var r1 = Math.min(r, d1 / 2) / d1, r2 = Math.min(r, d2 / 2) / d2;
      var a = [p1[0] + (p0[0] - p1[0]) * r1, p1[1] + (p0[1] - p1[1]) * r1], b = [p1[0] + (p2[0] - p1[0]) * r2, p1[1] + (p2[1] - p1[1]) * r2];
      if (i) ctx.lineTo(a[0], a[1]); else ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(p1[0], p1[1], b[0], b[1]);
    }
    ctx.closePath();
  }
  function shadeRgb(rgb, k, add) { return rgb.map(function (c) { return Math.max(0, Math.min(255, (c + (add || 0)) * k)); }); }
  var RING_LUT = [0, 33, 50, 65, 77, 88, 98, 108, 117, 126, 135, 143, 150, 158, 165, 172, 178, 184, 190, 196, 202, 207, 212, 217, 221, 225, 229, 233, 236, 239, 242, 245, 247, 249, 251, 251], RING_STEP = 0.02875, RING_SAT = 0.93;
  function ringOut(c) {
    var l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return c.map(function (v) {
      var x = Math.max(0, l + (v - l) * RING_SAT) / RING_STEP, i = Math.floor(x);
      return i >= RING_LUT.length - 1 ? RING_LUT[RING_LUT.length - 1] : RING_LUT[i] + (RING_LUT[i + 1] - RING_LUT[i]) * (x - i);
    });
  }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }

  var SHAPES = {
    single: [[[0, 0, 0]]],
    domino: [[[0, 0, 0], [1, 0, 0]], [[0, 0, 0], [0, 1, 0]]],
    three: [[[0, 0, 0], [1, 0, 0], [2, 0, 0]]],
    ell: [[[0, 0, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 0], [0, 1, 0], [1, 0, 0]]],
    square: [[[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]]],
    tee: [[[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 0, 1]]]
  };
  var WEIGHTS = [['single', 0.05], ['domino', 0.2], ['three', 0.25], ['ell', 0.25], ['square', 0.15], ['tee', 0.1]];

  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }

  function mul(A, B) {
    var r = new Array(9);
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
    }
    return r;
  }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }
  function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
  function view(yaw, elev) { return mul(rotX(elev), rotY(yaw)); }
  function tf(M, x, y, z) {
    return [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z];
  }

  function tone(rgb, b, key) {
    var k = key + '|' + Math.round(b * 60);
    var hit = cache[k];
    if (hit) return hit;
    var out = rgb.map(function (c) {
      return Math.round(b <= 1 ? c * b : c + (255 - c) * Math.min(1, (b - 1) * 1.2));
    });
    return (cache[k] = 'rgb(' + out[0] + ',' + out[1] + ',' + out[2] + ')');
  }

  function faceLight(M) {
    return FACES.map(function (f) {
      var n = tf(M, f.n[0], f.n[1], f.n[2]);
      var d = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
      return { vis: n[2] > 0.001, b: 0.6 + 0.58 * Math.max(0, d), top: f.n[1] === 1 };
    });
  }

  function cubes(ctx, items, cam) {
    var M = cam.M, s = cam.s, ox = cam.x, oy = cam.y, P = cam.pivot || [0, 0, 0];
    var fl = faceLight(M);
    var list = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var k = it.k == null ? 1 : it.k;
      var cx = it.x + 0.5 - P[0], cy = it.y + 0.5 - P[1], cz = it.z + 0.5 - P[2];
      var c = tf(M, cx, cy, cz);
      var sq = it.sq || 0;
      list.push({ it: it, k: k, h: 1 - sq, w: 1 + sq * 0.55, cx: cx, cy: cy, cz: cz, d: c[2] });
    }
    list.sort(function (a, b) { return a.d - b.d; });
    var lw = Math.max(0.6, s * 0.035), ghostDone = false;
    function corners(e) {
      var out = new Array(8);
      for (var q = 0; q < 8; q++) {
        var C = CORNERS[q];
        var v = tf(M, e.cx + (C[0] - 0.5) * e.k * e.w, e.cy + (C[1] - 0.5) * e.k * e.h - (1 - e.h) * 0.5 * e.k, e.cz + (C[2] - 0.5) * e.k * e.w);
        out[q] = [ox + v[0] * s, oy - v[1] * s];
      }
      return out;
    }
    function quadMap(P4) {
      return function (u, v) {
        return [P4[0][0] + (P4[1][0] - P4[0][0]) * u + (P4[2][0] - P4[0][0]) * v + (P4[3][0] - P4[1][0] - P4[2][0] + P4[0][0]) * u * v,
                P4[0][1] + (P4[1][1] - P4[0][1]) * u + (P4[2][1] - P4[0][1]) * v + (P4[3][1] - P4[1][1] - P4[2][1] + P4[0][1]) * u * v];
      };
    }
    function ghosts() {
      var groups = {};
      list.forEach(function (g) {
        if (!g.it.flat || s * g.k < 14) return;
        var rgb = g.it.rgb || RGB[g.it.c], gk = rgb.join(',');
        (groups[gk] = groups[gk] || { rgb: rgb, a: g.it.a == null ? 1 : g.it.a, cells: [] }).cells.push(g);
      });
      Object.keys(groups).forEach(function (gk) {
        var G = groups[gk], hull = new Path2D(), shades = [];
        G.cells.forEach(function (g) {
          var P8 = corners(g);
          roundTo(hull, convexHull(P8), s * g.k * 0.13);
          hull.closePath();
          for (var f = 0; f < 6; f++) {
            if (!fl[f].vis || (g.it.hide && g.it.hide[f])) continue;
            var U = FACES[f].uv;
            shades.push({ top: fl[f].top, b: fl[f].b, map: quadMap([P8[U[0]], P8[U[1]], P8[U[2]], P8[U[3]]]) });
          }
        });
        ctx.globalAlpha = G.a;
        ctx.fillStyle = css(G.rgb);
        ctx.fill(hull);
        ctx.save();
        ctx.clip(hull);
        shades.forEach(function (f) {
          pathUV(ctx, f.map, RR.ghost);
          var lit = Math.max(0, Math.min(1, (f.b - 0.6) / 0.58));
          ctx.fillStyle = f.top ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,' + (0.32 - 0.26 * lit).toFixed(3) + ')';
          ctx.fill();
          pathUV(ctx, f.map, RR.outer);
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = Math.max(0.6, s * 0.025);
          ctx.stroke();
        });
        ctx.restore();
      });
    }
    ctx.lineJoin = 'round';
    for (var n = 0; n < list.length; n++) {
      var e = list[n], it2 = e.it;
      var pts = corners(e);
      if (it2.custom) { ctx.globalAlpha = 1; it2.custom(ctx); continue; }
      var rgb = it2.rgb || RGB[it2.c];
      var key = it2.rgb ? it2.rgb.join(',') : it2.c;
      ctx.globalAlpha = it2.a == null ? 1 : it2.a;
      var small = it2.lo || s * e.k < 14, glow = (it2.f || 0) * 0.9;
      if (it2.flat && !small) {
        if (!ghostDone) { ghostDone = true; ghosts(); }
        continue;
      }
      if (it2.flat || small) {
        for (var f0 = 0; f0 < 6; f0++) {
          if (!fl[f0].vis || (it2.hide && it2.hide[f0])) continue;
          var V0 = FACES[f0].v;
          ctx.beginPath();
          ctx.moveTo(pts[V0[0]][0], pts[V0[0]][1]);
          for (var j0 = 1; j0 < 4; j0++) ctx.lineTo(pts[V0[j0]][0], pts[V0[j0]][1]);
          ctx.closePath();
          ctx.fillStyle = it2.flat ? 'rgb(' + rgb.join(',') + ')' : tone(rgb, fl[f0].b + glow, key);
          ctx.fill();
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        continue;
      }
      var hull = convexHull(pts), px = s * e.k;
      roundPath(ctx, hull, px * 0.13);
      ctx.fillStyle = css(mixRgb(shadeRgb(rgb, 1.0 + glow), [255, 255, 255], 0.1));
      ctx.fill();
      for (var f = 0; f < 6; f++) {
        if (!fl[f].vis || (it2.hide && it2.hide[f])) continue;
        var U = FACES[f].uv, P00 = pts[U[0]], P10 = pts[U[1]], P01 = pts[U[2]], P11 = pts[U[3]];
        var map = function (u, v) {
          return [P00[0] + (P10[0] - P00[0]) * u + (P01[0] - P00[0]) * v + (P11[0] - P10[0] - P01[0] + P00[0]) * u * v,
                  P00[1] + (P10[1] - P00[1]) * u + (P01[1] - P00[1]) * v + (P11[1] - P10[1] - P01[1] + P00[1]) * u * v];
        };
        var lit = (fl[f].top ? 1.06 : 0.8 + 0.2 * Math.max(0, Math.min(1, (fl[f].b - 0.6) / 0.58))) + glow;
        var up = map(0.5, 0.07), dn = map(0.5, 0.93);
        var gr = ctx.createLinearGradient(up[0], up[1], dn[0], dn[1]);
        if (fl[f].top) {
          gr.addColorStop(0, css(shadeRgb(rgb, lit, 34)));
          gr.addColorStop(1, css(shadeRgb(rgb, lit, 8)));
        } else {
          gr.addColorStop(0, css(shadeRgb(rgb, lit, 18)));
          gr.addColorStop(0.55, css(shadeRgb(rgb, lit)));
          gr.addColorStop(1, css(shadeRgb(rgb, lit * 0.9)));
        }
        pathUV(ctx, map, RR.face);
        ctx.fillStyle = gr;
        ctx.fill();
        var side = Math.min(Math.hypot(P10[0] - P00[0], P10[1] - P00[1]), Math.hypot(P01[0] - P00[0], P01[1] - P00[1]));
        pathUV(ctx, map, RR.outer);
        ctx.strokeStyle = 'rgba(255,255,255,' + (fl[f].top ? 0.34 : 0.2) + ')';
        ctx.lineWidth = Math.max(0.6, side * 0.03);
        ctx.stroke();
        if (fl[f].top) {
          var a0 = map(0.2, 0.16), a1 = map(0.55, 0.16), a2 = map(0.55, 0.24), a3 = map(0.2, 0.24);
          ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.lineTo(a3[0], a3[1]); ctx.closePath();
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function project(cam, x, y, z) {
    var P = cam.pivot || [0, 0, 0];
    var v = tf(cam.M, x - P[0], y - P[1], z - P[2]);
    return [cam.x + v[0] * cam.s, cam.y - v[1] * cam.s, v[2]];
  }

  function unproject(cam, sx, sy, h) {
    var M = cam.M, P = cam.pivot || [0, 0, 0];
    var vx = (sx - cam.x) / cam.s, vy = -(sy - cam.y) / cam.s;
    var t = (h - P[1] - M[1] * vx - M[4] * vy) / M[7];
    return [M[0] * vx + M[3] * vy + M[6] * t + P[0], M[2] * vx + M[5] * vy + M[8] * t + P[2]];
  }

  function poly(ctx, cam, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = project(cam, pts[i][0], pts[i][1], pts[i][2]);
      if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    }
    ctx.closePath();
  }

  function rr(half, r, y, c, seg) {
    var pts = [], corners = [[half - r, half - r, 0], [-(half - r), half - r, 0.5], [-(half - r), -(half - r), 1], [half - r, -(half - r), 1.5]];
    corners.forEach(function (k) {
      for (var i = 0; i <= seg; i++) {
        var a = (k[2] + i / seg * 0.5) * Math.PI;
        pts.push([c + k[0] + Math.cos(a) * r, y, c + k[1] + Math.sin(a) * r]);
      }
    });
    return pts;
  }

  function path(ctx, cam, pts, close) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = project(cam, pts[i][0], pts[i][1], pts[i][2]);
      if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    }
    if (close !== false) ctx.closePath();
  }

  var PLATE = [61, 68, 84];
  function shade(rgb, b) { return 'rgb(' + rgb.map(function (c) { return Math.round(Math.min(255, c * b)); }).join(',') + ')'; }

  var FLOOR = (function () {
    var tint = [0.0627, 0.0902, 0.1647], ref = 0.83;
    function lv(l) { return tint.map(function (v) { return Math.min(255, v * l / ref * 255); }); }
    return { gap: lv(0.46), center: lv(0.72), edge: lv(0.94), vignette: 0.28, size: 0.94, chamfer: 0.14, texel: 128 };
  })();
  var floorCache = {};
  function floorTexture(n) {
    if (floorCache[n]) return floorCache[n];
    var cell = FLOOR.texel, cv = document.createElement('canvas');
    cv.width = cv.height = cell * n;
    var g = cv.getContext('2d'), gap = (1 - FLOOR.size) / 2 * cell, r = FLOOR.chamfer * cell, w = cell - gap * 2;
    g.fillStyle = css(FLOOR.gap);
    g.fillRect(0, 0, cv.width, cv.height);
    for (var x = 0; x < n; x++) for (var z = 0; z < n; z++) {
      var x0 = x * cell + gap, z0 = z * cell + gap, cx = x0 + w / 2, cz = z0 + w / 2;
      g.beginPath();
      g.moveTo(x0 + r, z0);
      g.arcTo(x0 + w, z0, x0 + w, z0 + w, r);
      g.arcTo(x0 + w, z0 + w, x0, z0 + w, r);
      g.arcTo(x0, z0 + w, x0, z0, r);
      g.arcTo(x0, z0, x0 + w, z0, r);
      g.closePath();
      var gr = g.createRadialGradient(cx, cz, 0, cx, cz, Math.hypot(w, w) / 2);
      gr.addColorStop(0, css(FLOOR.center));
      gr.addColorStop(1, css(FLOOR.edge));
      g.fillStyle = gr;
      g.fill();
    }
    var half = cv.width / 2, v = g.createRadialGradient(half, half, 0, half, half, cv.width * 0.72);
    v.addColorStop(0.55, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,' + FLOOR.vignette + ')');
    g.fillStyle = v;
    g.fillRect(0, 0, cv.width, cv.height);
    floorCache[n] = cv;
    return cv;
  }

  function plate(ctx, cam, o) {
    o = o || {};
    var n = o.n || 4, c = n / 2, s = cam.s;
    var outer = c + 0.35, open = c + 0.02, rimY = 0.02, botY = -0.5;
    ctx.save();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = s * 0.9;
    ctx.shadowOffsetX = 10000 * (ctx.getTransform ? ctx.getTransform().a : 1);
    ctx.translate(-10000, 0);
    path(ctx, cam, rr(outer * 1.02, 0.5, botY - 0.2, c, 6));
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.restore();

    var top = rr(outer, 0.16, rimY, c, 5), bot = rr(outer - 0.12, 0.14, botY, c, 5);
    for (var i = 0; i < top.length; i++) {
      var j = (i + 1) % top.length;
      var nx = (top[i][0] + top[j][0]) / 2 - c, nz = (top[i][2] + top[j][2]) / 2 - c;
      var nv = tf(cam.M, nx, 0, nz);
      if (nv[2] <= 0) continue;
      var len = Math.hypot(nv[0], nv[2]) || 1;
      path(ctx, cam, [top[i], top[j], bot[j], bot[i]]);
      ctx.fillStyle = shade(PLATE, 0.62 - 0.18 * nv[0] / len);
      ctx.fill();
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    path(ctx, cam, top);
    ctx.fillStyle = shade(PLATE, 1.08);
    ctx.fill();
    path(ctx, cam, rr(open, 0.04, rimY, c, 2));
    ctx.fillStyle = css(FLOOR.gap);
    ctx.fill();
    var p0 = project(cam, 0, 0, 0), px = project(cam, n, 0, 0), pz = project(cam, 0, 0, n), tex = floorTexture(n);
    ctx.save();
    ctx.transform((px[0] - p0[0]) / tex.width, (px[1] - p0[1]) / tex.width, (pz[0] - p0[0]) / tex.height, (pz[1] - p0[1]) / tex.height, p0[0], p0[1]);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tex, 0, 0);
    ctx.restore();

    ring(ctx, cam, o);
    ctx.restore();
  }

  var RING = { width: 0.17, corner: 0.17, segments: 12, wave: 0.14, rest: [[10, 61, 145], [20, 80, 184], [30, 99, 214], [46, 123, 240]] };
  function ringPoints(o) {
    var n = o.n || 4, c = n / 2, half = c + 0.02 + 0.005 + RING.width / 2;
    var pts = rr(half, RING.corner, 0.025, c, 10), acc = [0];
    for (var i = 1; i <= pts.length; i++) {
      var a = pts[i - 1], b = pts[i % pts.length];
      acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]));
    }
    return { pts: pts, acc: acc, len: acc[acc.length - 1] };
  }

  function ring(ctx, cam, o) {
    var bright = o.bright == null ? 1 : o.bright, flow = o.flow || 0, gray = o.gray || 0, chase = o.chase || 0, flash = o.flash || 0, fx = o.fx;
    var pal = o.palette || RING.rest, R = ringPoints(o), pts = R.pts, N = 360, GT = [0.46, 0.47, 0.49];
    if (o.gold) bright = 1.15 + 0.25 * (0.5 - 0.5 * Math.cos((o.breathe || 0) * 2 * Math.PI));
    function at(d) {
      for (var i = 1; i < R.acc.length; i++) {
        if (d <= R.acc[i]) {
          var f = (d - R.acc[i - 1]) / (R.acc[i] - R.acc[i - 1] || 1), a = pts[i - 1], b = pts[i % pts.length];
          return [a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f];
        }
      }
      return pts[0];
    }
    function fr(v) { return v - Math.floor(v); }
    function sm(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
    function colorAt(u) {
      var along = fr(u - flow), x = along * RING.segments, i = Math.floor(x), f = x - i;
      var bl = f * f * (3 - 2 * f), a = pal[i % 4], b = pal[(i + 1) % 4];
      var w = (1 - RING.wave + RING.wave * (0.5 + 0.5 * Math.cos(2 * Math.PI * f))) * bright;
      var c = [0, 1, 2].map(function (k) { var v = (a[k] + (b[k] - a[k]) * bl) / 255; return (v + (GT[k] - v) * gray) * w; });
      if (fx) {
        var p = fr(along * 2 - (o.fxT || 0) * 0.14) * fx.length, fi = Math.floor(p) % fx.length, fj = (fi + 1) % fx.length, ff = p - Math.floor(p);
        c = [0, 1, 2].map(function (k) { var v = fx[fi][k] + (fx[fj][k] - fx[fi][k]) * ff; return v + (GT[k] - v) * gray; });
      }
      if (chase) {
        var cb = fr((u - (o.chasePhase || 0)) * 2), tail = sm(0.8333, 1, cb), comet = Math.max(tail * tail, 1 - sm(0, 0.025, cb)) * chase;
        c = [1, 0.93 + 0.07 * comet, 0.75 + 0.25 * comet].map(function (v, k) { return c[k] + (v - c[k]) * comet; });
      }
      if (flash) c = c.map(function (v) { return v + (1 - v) * flash; });
      return ringOut(c);
    }
    var sp = [];
    for (var k = 0; k <= N; k++) { var p = at(k / N * R.len); sp.push(project(cam, p[0], p[1], p[2])); }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.4, cam.s * RING.width);
    for (var j = 0; j < N; j++) {
      ctx.beginPath();
      ctx.moveTo(sp[j][0], sp[j][1]);
      ctx.lineTo(sp[j + 1][0], sp[j + 1][1]);
      ctx.strokeStyle = css(colorAt((j + 0.5) / N));
      ctx.stroke();
    }
    ctx.restore();
  }


  function fitCam(M, w, h, n, y0, y1, pad, pivot) {
    var b = [1e9, -1e9, 1e9, -1e9], lo = -0.4, hi = n + 0.4;
    [lo, hi].forEach(function (x) { [y0, y1].forEach(function (y) { [lo, hi].forEach(function (z) {
      var v = tf(M, x - pivot[0], y - pivot[1], z - pivot[2]);
      b[0] = Math.min(b[0], v[0]); b[1] = Math.max(b[1], v[0]); b[2] = Math.min(b[2], v[1]); b[3] = Math.max(b[3], v[1]);
    }); }); });
    var s = Math.min(w * (1 - pad) / (b[1] - b[0]), h * (1 - pad) / (b[3] - b[2]));
    return { M: M, s: s, x: w / 2 - (b[0] + b[1]) / 2 * s, y: h / 2 + (b[2] + b[3]) / 2 * s, pivot: pivot };
  }

  function rotCells(cells) {
    var r = cells.map(function (c) { return [c[2], c[1], -c[0]]; });
    var mx = Math.min.apply(null, r.map(function (c) { return c[0]; }));
    var mz = Math.min.apply(null, r.map(function (c) { return c[2]; }));
    return r.map(function (c) { return [c[0] - mx, c[1], c[2] - mz]; });
  }

  function randomShape(rand) {
    rand = rand || Math.random;
    var t = rand(), acc = 0, cat = 'tee';
    for (var i = 0; i < WEIGHTS.length; i++) {
      acc += WEIGHTS[i][1];
      if (t < acc) { cat = WEIGHTS[i][0]; break; }
    }
    var bases = SHAPES[cat];
    var cells = bases[Math.floor(rand() * bases.length)];
    var turns = Math.floor(rand() * 4);
    for (var k = 0; k < turns; k++) cells = rotCells(cells);
    return { cat: cat, cells: cells };
  }

  function fit(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, ctx: ctx };
  }

  function visible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { cb(e.isIntersecting); });
    }, { rootMargin: '120px' }).observe(el);
  }

  g.BP = g.BP || {};
  g.BP.iso = {
    HEX: HEX, RGB: RGB, SHAPES: SHAPES,
    mul: mul, rotX: rotX, rotY: rotY, rotZ: rotZ, view: view, tf: tf,
    cubes: cubes, project: project, unproject: unproject, poly: poly,
    plate: plate, ring: RING, fitCam: fitCam, faces: FACES, rotCells: rotCells, randomShape: randomShape,
    fit: fit, visible: visible,
    reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches
  };
})(window);
