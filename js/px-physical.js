/* Lab Visuals: physical chemistry practicals for the bench. Constants are textbook values near 25 C (approximate, labelled in the theory).
   Every bench is drawn as the real apparatus (conductivity meter with a dip cell on a magnetic stirrer, pH meter with a combination electrode,
   spectrophotometer, Ostwald viscometer in a thermostat, stalagmometer on a lab jack, burette titration, separating funnel) and each reading
   is acted out on the bench before its value appears on the instrument. Animations run on the frame clock S.t / S.anim.t (frame-rate independent). */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, K = PX.draw, N = PX.noise, R = PX.round;
  const T0 = 298.15;

  // ================================================================ local drawing kit (glassware, instruments, motion helpers)
  const cl = (u) => Math.max(0, Math.min(1, u)), ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, span = (T, a, b) => cl((T - a) / (b - a));
  const phone = () => { const d = typeof document !== 'undefined' && document.documentElement; return !!d && (d.clientWidth || 999) < 600; };
  const UNIT = (w, h) => Math.min(w, h * 1.7);   /* size unit for apparatus widths: keeps proportions on tall phone canvases */
  const FS = (w) => Math.max(10, Math.min(13, w * 0.017));
  const RR = (g, x, y, ww, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, ww, hh, r); else g.rect(x, y, ww, hh); };
  const txt = (g, w, s, x, y, align, a, size) => { g.fillStyle = TH.text(a == null ? 0.78 : a); g.font = (size || FS(w)) + 'px Hanken Grotesk, sans-serif'; g.textAlign = align || 'center'; g.fillText(s, x, y); };
  const glassLine = (g, a, lw) => { g.strokeStyle = TH.line(a == null ? 0.62 : a); g.lineWidth = lw || 1.6; };
  const texEx = (x, d) => { const p = x.toExponential(d).split('e'); return p[0] + '\\times10^{' + (+p[1]) + '}'; };
  const ASPECT = { get aspect() { return phone() ? 0.92 : 0.56; } };
  const aspect = () => ASPECT.aspect;
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

  // messages that belong to a reading are shown when the bench animation has finished, not before
  const later = (S, dur, msg, kind, wait) => { S._pxPend = { at: S.t + dur, msg, kind }; return '<span data-pend></span>' + (wait || 'Working at the bench…'); };
  const flush = (S) => {
    const p = S._pxPend; if (!p || S.t < p.at) return; S._pxPend = null;
    const m = typeof document !== 'undefined' && document.getElementById('msg'); if (m && m.querySelector('[data-pend]')) PX.api.msg(p.msg, p.kind);
  };

  // polygons: vessels are outlined as point lists so that the liquid can stay level however the vessel is tilted
  const polyArea = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
  const clipBelow = (P, y) => {   /* part of the polygon below the level y (screen y grows downwards) */
    const out = []; out.surf = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ia = a[1] >= y, ib = b[1] >= y;
      if (ia) out.push(a);
      if (ia !== ib) { const t = (y - a[1]) / (b[1] - a[1]), p = [a[0] + t * (b[0] - a[0]), y]; out.push(p); out.surf.push(p); }
    }
    return out;
  };
  const levelFor = (P, frac) => {
    let lo = Infinity, hi = -Infinity; P.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    const A = polyArea(P) * frac;
    for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (polyArea(clipBelow(P, mid)) > A) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  const rot = (P, a, cx, cy) => { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
  const place = (P, x, y, a) => { const c = Math.cos(a || 0), s = Math.sin(a || 0); return P.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]); };
  const polyPath = (g, P, open) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (!open) g.closePath(); };
  // liquid filling `frac` of the vessel polygon, its surface level in the world (tilt = slosh of the surface); returns the liquid polygon
  const liquid = (g, P, frac, fill, tilt) => {
    if (frac <= 0.001) return null;
    let cx = 0, cy = 0; P.forEach((p) => { cx += p[0] / P.length; cy += p[1] / P.length; });
    const Q = tilt ? rot(P, -tilt, cx, cy) : P, lv = levelFor(Q, Math.min(0.999, frac));
    let Lq = clipBelow(Q, lv); const surf = Lq.surf;
    if (tilt) { Lq = rot(Lq, tilt, cx, cy); Lq.surf = rot(surf, tilt, cx, cy); } else Lq.surf = surf;
    if (fill) { g.fillStyle = fill; polyPath(g, Lq); g.fill(); }
    if (Lq.surf.length >= 2) { g.strokeStyle = TH.hi(.45); g.lineWidth = 1; g.beginPath(); g.moveTo(Lq.surf[0][0], Lq.surf[0][1]); g.lineTo(Lq.surf[1][0], Lq.surf[1][1]); g.stroke(); }
    return Lq;
  };

  const bench = (g, w, h, yb) => {
    g.fillStyle = TH.pick('rgba(255,255,255,.035)', 'rgba(70,60,110,.07)'); g.fillRect(0, yb, w, h - yb);
    g.strokeStyle = TH.line(.2); g.lineWidth = 1; g.beginPath(); g.moveTo(0, yb + 0.5); g.lineTo(w, yb + 0.5); g.stroke();
  };
  const stand = (g, x, yb, top, u, side) => {   /* retort stand: heavy base plate and rod; side -1 puts the base to the left */
    const bw = u * 0.14, bh = Math.max(5, u * 0.013), x0 = side < 0 ? x - bw * 0.8 : x - bw * 0.2;
    g.fillStyle = TH.stand; RR(g, x0, yb - bh, bw, bh, 2); g.fill(); g.strokeStyle = TH.line(.25); g.lineWidth = 1; g.stroke();
    g.fillStyle = TH.metal; g.fillRect(x - 2, top, 4, yb - bh - top); g.strokeStyle = TH.line(.25); g.strokeRect(x - 2, top, 4, yb - bh - top);
  };
  const clamp = (g, x, y, x2, half) => {   /* boss head on the rod at x, arm to x2, cork-lined jaws round a tube of half-width `half` */
    g.fillStyle = TH.metal; g.fillRect(Math.min(x, x2), y - 1.7, Math.abs(x2 - x), 3.4);
    g.fillStyle = TH.stand; RR(g, x - 6, y - 6, 12, 12, 2); g.fill(); g.strokeStyle = TH.line(.3); g.lineWidth = 1; g.stroke();
    g.fillStyle = TH.pick('#7a6a92', '#8e879e'); g.fillRect(x2 - half - 4, y - 7, 4, 14); g.fillRect(x2 + half, y - 7, 4, 14);
    g.fillStyle = '#c9a77a'; g.fillRect(x2 - half - 1.5, y - 6, 1.5, 12); g.fillRect(x2 + half, y - 6, 1.5, 12);
  };
  const stirrer = (g, cx, yb, sw, sh, o) => {   /* magnetic stirrer / hot plate; returns the y of its top plate */
    o = o || {}; const top = yb - sh, heat = o.heat || 0;
    g.fillStyle = TH.pick('#3a2b57', '#d9d4e3'); RR(g, cx - sw / 2, top + sh * 0.12, sw, sh * 0.88, 5); g.fill(); g.strokeStyle = TH.line(.3); g.lineWidth = 1; g.stroke();
    g.fillStyle = heat > 0.02 ? 'rgb(' + Math.round(lerp(225, 255, heat)) + ',' + Math.round(lerp(222, 110, heat)) + ',' + Math.round(lerp(228, 60, heat)) + ')' : TH.pick('#d8d3e0', '#f3f1f7');
    RR(g, cx - sw * 0.46, top, sw * 0.92, Math.max(3, sh * 0.16), 3); g.fill(); g.stroke();
    const kr = Math.max(3.5, sh * 0.17), ky = top + sh * 0.6;
    [-0.3, 0.3].forEach((f, i) => {
      const kx = cx + sw * f, a = -2.3 + (i ? heat : (o.speed == null ? 0.5 : o.speed)) * 3.6;
      g.fillStyle = TH.pick('#1a1226', '#5c566b'); g.beginPath(); g.arc(kx, ky, kr, 0, 6.283); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + Math.cos(a) * kr * 0.8, ky + Math.sin(a) * kr * 0.8); g.stroke();
    });
    if (o.on) { g.fillStyle = '#4dff8a'; g.beginPath(); g.arc(cx - kr * 0.6, ky, Math.max(1.6, sh * 0.05), 0, 6.283); g.fill(); }
    if (heat > 0.05) { g.fillStyle = '#ff6a3d'; g.beginPath(); g.arc(cx + kr * 0.6, ky, Math.max(1.6, sh * 0.05), 0, 6.283); g.fill(); }
    g.lineWidth = 1; return top;
  };
  const stirBar = (g, cx, y, len, ang) => {   /* PTFE stir bar seen side-on while it spins */
    const l = Math.max(len * 0.24, Math.abs(Math.cos(ang)) * len), th = Math.max(3, len * 0.2);
    g.fillStyle = '#f6f6fa'; RR(g, cx - l / 2, y - th, l, th, th / 2); g.fill(); g.strokeStyle = 'rgba(80,80,100,.55)'; g.lineWidth = 0.8; g.stroke(); g.lineWidth = 1;
  };
  const beaker = (g, cx, by, bw, bh, col, lev, o) => {   /* glass beaker with spout and graduations; o.behind / o.inside draw immersed things */
    o = o || {}; const x0 = cx - bw / 2, x1 = cx + bw / 2, top = by - bh, r = Math.min(7, bw * 0.08);
    const inner = () => { g.beginPath(); g.moveTo(x0, top); g.lineTo(x0, by - r); g.quadraticCurveTo(x0, by, x0 + r, by); g.lineTo(x1 - r, by); g.quadraticCurveTo(x1, by, x1, by - r); g.lineTo(x1, top); g.closePath(); };
    g.fillStyle = TH.tint(.05); inner(); g.fill();
    const ly = lev > 0 ? by - bh * lev : by, v = o.vortex || 0;
    if (o.behind) o.behind(ly);
    if (lev > 0) {
      g.save(); inner(); g.clip();
      g.fillStyle = K.rgba(col, o.alpha == null ? 0.8 : o.alpha); g.beginPath(); g.moveTo(x0 - 2, ly - v * 0.4); g.quadraticCurveTo(cx, ly + v * 1.4, x1 + 2, ly - v * 0.4); g.lineTo(x1 + 2, by + 2); g.lineTo(x0 - 2, by + 2); g.closePath(); g.fill();
      g.strokeStyle = TH.hi(.4); g.lineWidth = 1; g.beginPath(); g.moveTo(x0, ly - v * 0.4); g.quadraticCurveTo(cx, ly + v * 1.4, x1, ly - v * 0.4); g.stroke();
      if (o.inside) o.inside(ly);
      g.restore();
    }
    glassLine(g, .6, 1.7); g.beginPath(); g.moveTo(x0 - bw * 0.06, top - 2); g.quadraticCurveTo(x0, top, x0, top + 4); g.lineTo(x0, by - r); g.quadraticCurveTo(x0, by, x0 + r, by); g.lineTo(x1 - r, by); g.quadraticCurveTo(x1, by, x1, by - r); g.lineTo(x1, top); g.lineTo(x1 + 2, top - 1.5); g.stroke();
    g.strokeStyle = TH.line(.35); g.lineWidth = 1; for (let i = 1; i <= 4; i++) { const yy = by - bh * 0.17 * i; g.beginPath(); g.moveTo(x0 + bw * 0.08, yy); g.lineTo(x0 + bw * (i % 2 ? 0.16 : 0.24), yy); g.stroke(); }
    g.strokeStyle = TH.hi(.16); g.lineWidth = 2; g.beginPath(); g.moveTo(x1 - bw * 0.1, top + bh * 0.12); g.lineTo(x1 - bw * 0.1, by - bh * 0.15); g.stroke(); g.lineWidth = 1;
    if (o.label) sticker(g, o.label, cx - bw * 0.2, by - bh * 0.3, bw * 0.56);
    return ly;
  };
  const sticker = (g, s, cx, y, maxw) => {   /* white label stuck on glassware */
    const fz = Math.max(9, Math.min(12, maxw * 0.16)); g.font = '600 ' + fz + 'px Hanken Grotesk, sans-serif';
    const tw = Math.min(maxw, g.measureText(s).width + 8), hh = fz + 5;
    g.fillStyle = '#fbfbf4'; g.fillRect(cx - tw / 2, y - hh / 2, tw, hh); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.8; g.strokeRect(cx - tw / 2, y - hh / 2, tw, hh);
    g.fillStyle = '#2a2140'; g.textAlign = 'center'; g.fillText(s, cx, y + fz * 0.36, tw - 4); g.lineWidth = 1;
  };
  const meter = (g, x, y, mw, mh, main, unit, sub, keys, o) => {   /* bench-top meter with an LCD; returns the cable socket */
    o = o || {};
    g.fillStyle = TH.pick('#2c1f47', '#e7e3ef'); g.strokeStyle = TH.line(.4); g.lineWidth = 1.2; RR(g, x, y, mw, mh, 8); g.fill(); g.stroke();
    const dx = x + mw * 0.07, dy = y + mh * 0.1, dw = mw * 0.86, dh = mh * 0.5;
    g.fillStyle = '#0d0618'; RR(g, dx, dy, dw, dh, 4); g.fill();
    const fz = Math.max(11, Math.min(dh * 0.5, (dw * 0.7) / Math.max(3, main.length * 0.62)));
    g.fillStyle = o.dim ? 'rgba(124,240,180,.45)' : '#7cf0b4'; g.font = '700 ' + fz + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'right'; g.fillText(main, dx + dw * 0.74, dy + dh * 0.58);
    g.font = Math.max(8, fz * 0.42) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.fillText(unit, dx + dw * 0.77, dy + dh * 0.58);
    if (sub) { g.fillStyle = 'rgba(124,240,180,.75)'; g.font = Math.max(8, Math.min(11, fz * 0.36)) + 'px ui-monospace, Menlo, monospace'; g.fillText(sub, dx + 4, dy + dh * 0.9, dw - 8); }
    const kk = keys || [], gap = mw * 0.04, kw = (dw - (kk.length - 1) * gap) / Math.max(1, kk.length), ky = y + mh * 0.7, khh = mh * 0.18;
    kk.forEach((k, i) => {
      const kx = dx + i * (kw + gap); g.fillStyle = TH.pick('#46356a', '#cfc8dc'); RR(g, kx, ky, kw, khh, 3); g.fill();
      g.fillStyle = TH.text(.8); g.font = '600 ' + Math.max(8, Math.min(11, khh * 0.55)) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText(k, kx + kw / 2, ky + khh * 0.68, kw - 2);
    });
    if (o.title) txt(g, 600, o.title, x + mw / 2, y - 6, 'center', .6, Math.max(9, Math.min(11, mw * 0.07)));
    const sxk = o.right ? x + mw - 1 : x - 3; g.fillStyle = TH.pick('#120c1c', '#46405a'); g.fillRect(sxk, y + mh * 0.25, 4, 8);
    return [o.right ? x + mw + 2 : x - 2, y + mh * 0.25 + 4];
  };
  const cable = (g, x1, y1, x2, y2, sag) => { const d = x2 > x1 ? 1 : -1; g.strokeStyle = TH.pick('#5d4d7c', '#3a3448'); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x1, y1); g.bezierCurveTo(x1, y1 - sag, x2 - d * sag, y2, x2, y2); g.stroke(); g.lineWidth = 1; };
  const dipCell = (g, cx, top, bot, cw) => {   /* conductivity dip cell: two platinised platinum plates inside an open glass bell */
    const capH = cw * 1.3, bell = Math.min((bot - top) * 0.32, cw * 2.6);
    g.fillStyle = TH.pick('#151020', '#3a3446'); RR(g, cx - cw * 0.42, top, cw * 0.84, capH, 3); g.fill();
    g.fillStyle = TH.tint(.12); g.fillRect(cx - cw * 0.26, top + capH, cw * 0.52, bot - bell - top - capH);
    glassLine(g, .55, 1.2); g.strokeRect(cx - cw * 0.26, top + capH, cw * 0.52, bot - bell - top - capH);
    g.strokeStyle = TH.line(.4); g.lineWidth = 1; g.beginPath(); g.moveTo(cx - cw * 0.1, top + capH); g.lineTo(cx - cw * 0.1, bot - bell * 0.7); g.moveTo(cx + cw * 0.1, top + capH); g.lineTo(cx + cw * 0.1, bot - bell * 0.7); g.stroke();
    g.fillStyle = TH.tint(.1); RR(g, cx - cw * 0.5, bot - bell, cw, bell, 3); g.fill(); glassLine(g, .6, 1.3); g.stroke();
    g.fillStyle = '#2c2d33'; g.fillRect(cx - cw * 0.34, bot - bell * 0.75, cw * 0.15, bell * 0.62); g.fillRect(cx + cw * 0.19, bot - bell * 0.75, cw * 0.15, bell * 0.62);
    g.lineWidth = 1;
  };
  const phElectrode = (g, cx, top, bot, ew) => {   /* glass combination electrode: glass bulb, inner Ag/AgCl wire, KCl reference with side junction and fill hole */
    const capH = ew * 1.2, br = ew * 0.36, ey = bot - br * 2.2, by = top + capH;
    g.fillStyle = TH.pick('#151020', '#3a3446'); RR(g, cx - ew * 0.45, top, ew * 0.9, capH, 3); g.fill();
    g.fillStyle = 'rgba(214,232,250,.3)'; g.beginPath(); g.moveTo(cx - ew * 0.4, by); g.lineTo(cx - ew * 0.4, ey); g.lineTo(cx - br * 0.7, bot - br * 1.2); g.lineTo(cx - br * 0.7, bot - br); g.arc(cx, bot - br, br * 0.7 + 0.01, Math.PI, 0, true); g.lineTo(cx + br * 0.7, bot - br * 1.2); g.lineTo(cx + ew * 0.4, ey); g.lineTo(cx + ew * 0.4, by); g.closePath(); g.fill();
    glassLine(g, .6, 1.2); g.stroke();
    g.strokeStyle = TH.line(.35); g.lineWidth = 1; g.beginPath(); g.moveTo(cx - ew * 0.13, by); g.lineTo(cx - ew * 0.13, bot - br * 1.6); g.moveTo(cx + ew * 0.13, by); g.lineTo(cx + ew * 0.13, bot - br * 1.6); g.stroke();
    g.strokeStyle = '#b9bfca'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, by); g.lineTo(cx, bot - br * 0.9); g.stroke();
    g.fillStyle = 'rgba(160,200,255,.45)'; g.beginPath(); g.arc(cx, bot - br, br * 0.7, 0, 6.283); g.fill();
    g.fillStyle = '#7a6448'; g.fillRect(cx + ew * 0.4 - 2.5, ey - ew * 0.6, 2.5, ew * 0.4);
    g.fillStyle = TH.pick('#1d1530', '#4a4458'); g.fillRect(cx + ew * 0.4 - 1, by + ew * 0.5, 3, ew * 0.45);
    g.lineWidth = 1;
  };
  const stopwatch = (g, cx, cy, r, sec, run, t) => {   /* digital stopwatch */
    g.fillStyle = TH.metal; g.fillRect(cx - r * 0.14, cy - r * 1.22, r * 0.28, r * 0.26); g.fillRect(cx - r * 0.05, cy - r * 1.32, r * 0.1, r * 0.12);
    g.save(); g.translate(cx, cy); g.rotate(-0.75); g.fillRect(-r * 0.08, -r * 1.12, r * 0.16, r * 0.18); g.restore();
    g.fillStyle = TH.pick('#3a2c55', '#cdc7d8'); g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill(); g.strokeStyle = TH.line(.45); g.lineWidth = 1.5; g.stroke();
    g.fillStyle = TH.pick('#241a36', '#efedf3'); g.beginPath(); g.arc(cx, cy, r * 0.86, 0, 6.283); g.fill();
    g.fillStyle = '#c6d4a6'; RR(g, cx - r * 0.7, cy - r * 0.3, r * 1.4, r * 0.6, 3); g.fill();
    const m = Math.floor(sec / 60), s = sec - m * 60;
    g.fillStyle = '#1f2a12'; g.font = '700 ' + Math.max(9, r * 0.38) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'center';
    g.fillText(String(m).padStart(2, '0') + ':' + (s < 10 ? '0' : '') + s.toFixed(1), cx, cy + r * 0.14, r * 1.32);
    if (run && (t * 2) % 1 < 0.5) { g.fillStyle = '#1f2a12'; g.beginPath(); g.arc(cx + r * 0.55, cy - r * 0.42, Math.max(1.5, r * 0.06), 0, 6.283); g.fill(); }
    g.lineWidth = 1;
  };
  const rubberBulb = (g, x, y, s, sq) => {   /* pipette filler bulb, stem ending at (x, y) */
    g.fillStyle = '#c62f3a'; g.beginPath(); g.ellipse(x, y - s * 1.05, s * 0.55 * (1 - 0.35 * (sq || 0)), s * 0.68, 0, 0, 6.283); g.fill();
    g.fillRect(x - s * 0.15, y - s * 0.45, s * 0.3, s * 0.45);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x - s * 0.2, y - s * 1.25, s * 0.12, s * 0.22, 0, 0, 6.283); g.fill();
  };
  const thermo = (g, x, top, bot, T, t0, t1, tw) => {   /* glass thermometer with a red spirit column */
    tw = tw || 6; g.fillStyle = 'rgba(250,250,255,.9)'; RR(g, x - tw / 2, top, tw, bot - top, tw / 2); g.fill(); g.strokeStyle = TH.line(.45); g.lineWidth = 1; g.stroke();
    g.fillStyle = '#d32f2f'; g.beginPath(); g.arc(x, bot - tw * 0.4, tw * 0.62, 0, 6.283); g.fill();
    const f = cl((T - t0) / (t1 - t0)), cy = bot - tw - (bot - top - tw * 2) * f; g.fillRect(x - tw * 0.16, cy, tw * 0.32, bot - tw * 0.4 - cy);
    g.strokeStyle = 'rgba(40,40,60,.55)'; for (let v = Math.ceil(t0 / 10) * 10; v <= t1; v += 10) { const yy = bot - tw - (bot - top - tw * 2) * ((v - t0) / (t1 - t0)); g.beginPath(); g.moveTo(x - tw / 2, yy); g.lineTo(x - tw * 0.1, yy); g.stroke(); }
  };
  const washBottle = (g, x, by, s, ang, squeeze) => {   /* polythene wash bottle (base centre x, by); returns the nozzle tip */
    g.save(); g.translate(x, by); g.rotate(ang || 0);
    const bw = s * (0.9 - 0.12 * (squeeze || 0)), bh = s * 1.5;
    g.fillStyle = TH.pick('rgba(235,240,250,.35)', 'rgba(255,255,255,.75)'); RR(g, -bw / 2, -bh, bw, bh, s * 0.18); g.fill(); g.strokeStyle = TH.line(.5); g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(190,220,245,.45)'; RR(g, -bw / 2 + 2, -bh * 0.62, bw - 4, bh * 0.62 - 2, s * 0.12); g.fill();
    g.fillStyle = '#e1e4ea'; g.fillRect(-s * 0.22, -bh - s * 0.22, s * 0.44, s * 0.24);
    g.strokeStyle = TH.pick('#e8ebf2', '#9aa0ad'); g.lineWidth = Math.max(2, s * 0.08); g.beginPath(); g.moveTo(0, -bh - s * 0.22); g.lineTo(0, -bh - s * 0.55); g.quadraticCurveTo(0, -bh - s * 0.7, s * 0.25, -bh - s * 0.62); g.lineTo(s * 0.62, -bh - s * 0.42); g.stroke();
    g.restore(); g.lineWidth = 1;
    const c = Math.cos(ang || 0), sn = Math.sin(ang || 0), px = s * 0.62, py = -bh - s * 0.42;
    return [x + px * c - py * sn, by + px * sn + py * c];
  };
  const burette = (g, w, x, top, y50, bw, read, open, col) => {   /* burette on a 0-50 mL scale; returns the tip y */
    const s0 = top + bw * 1.5, sc = (v) => s0 + (y50 - s0) * (v / 50), bot = y50 + bw * 1.3;
    g.fillStyle = TH.tint(.07); g.fillRect(x - bw / 2, top, bw, bot - top);
    const ly = sc(read); g.fillStyle = K.rgba(col || '#dcecf8', .7); g.fillRect(x - bw / 2 + 1, ly, bw - 2, bot - ly);
    g.strokeStyle = TH.line(.75); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - bw / 2 + 1, ly - 1.5); g.quadraticCurveTo(x, ly + 2.5, x + bw / 2 - 1, ly - 1.5); g.stroke();
    for (let v = 0; v <= 50; v++) { const yy = sc(v), big = v % 5 === 0; g.strokeStyle = TH.line(big ? .55 : .28); g.lineWidth = 1; g.beginPath(); g.moveTo(x - bw / 2, yy); g.lineTo(x - bw / 2 + bw * (big ? 0.6 : 0.32), yy); g.stroke(); }
    if (bw >= 8) for (let v = 0; v <= 50; v += 10) txt(g, w, String(v), x - bw / 2 - 3, sc(v) + 3, 'right', .5, Math.max(8, bw * 0.75));
    glassLine(g, .6, 1.4); g.strokeRect(x - bw / 2, top, bw, bot - top);
    const sy = bot + bw * 0.6, tip = sy + bw * 2.4;
    g.fillStyle = TH.tint(.12); g.beginPath(); g.moveTo(x - bw * 0.32, bot); g.lineTo(x - bw * 0.22, sy); g.lineTo(x - 1.3, tip); g.lineTo(x + 1.3, tip); g.lineTo(x + bw * 0.22, sy); g.lineTo(x + bw * 0.32, bot); g.fill(); glassLine(g, .55, 1.2); g.stroke();
    g.fillStyle = K.rgba(col || '#dcecf8', .6); g.fillRect(x - 1, sy, 2, tip - sy - 1);
    g.fillStyle = TH.tint(.25); g.beginPath(); g.ellipse(x, sy, bw * 0.7, bw * 0.38, 0, 0, 6.283); g.fill(); glassLine(g, .55, 1.2); g.stroke();
    g.save(); g.translate(x, sy); g.rotate(open ? Math.PI / 2 : 0); g.fillStyle = '#efeee6'; RR(g, -bw * 1.25, -bw * 0.16, bw * 2.5, bw * 0.32, bw * 0.12); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.8; g.stroke(); g.restore();
    g.lineWidth = 1; return tip;
  };
  const conicalPoly = (fw, fh) => { const nw = fw * 0.3, sh = fh * 0.7; return [[-nw / 2, -fh], [-nw / 2, -sh], [-fw / 2, -fh * 0.06], [-fw / 2 + fh * 0.05, 0], [fw / 2 - fh * 0.05, 0], [fw / 2, -fh * 0.06], [nw / 2, -sh], [nw / 2, -fh]]; };
  const vessel = (g, P, a) => { g.fillStyle = TH.tint(.05); polyPath(g, P); g.fill(); return () => { glassLine(g, .6, 1.6); polyPath(g, P, true); g.stroke(); g.lineWidth = 1; }; };
  const tile = (g, cx, yb, tw) => { const th = Math.max(3, tw * 0.05); g.fillStyle = '#f7f6fa'; g.fillRect(cx - tw / 2, yb - th, tw, th); g.strokeStyle = TH.line(.3); g.lineWidth = 1; g.strokeRect(cx - tw / 2, yb - th, tw, th); return yb - th; };
  const pipette = (g, x, tip, len, pw, fill, col, bulbSq) => {   /* bulb (volumetric) pipette held vertically with a filler on top; fill 0..1 */
    const top = tip - len, b0 = tip - len * 0.62, b1 = tip - len * 0.3, bwd = pw * 2.4;
    const outline = () => { g.beginPath(); g.moveTo(x - pw / 2, top); g.lineTo(x - pw / 2, b0); g.quadraticCurveTo(x - bwd / 2, b0 + 4, x - bwd / 2, (b0 + b1) / 2); g.quadraticCurveTo(x - bwd / 2, b1 - 4, x - pw / 2, b1); g.lineTo(x - 1, tip); g.lineTo(x + 1, tip); g.lineTo(x + pw / 2, b1); g.quadraticCurveTo(x + bwd / 2, b1 - 4, x + bwd / 2, (b0 + b1) / 2); g.quadraticCurveTo(x + bwd / 2, b0 + 4, x + pw / 2, b0); g.lineTo(x + pw / 2, top); };
    g.fillStyle = TH.tint(.08); outline(); g.fill();
    if (fill > 0) { const ly = lerp(tip, top + len * 0.12, fill); g.save(); outline(); g.clip(); g.fillStyle = K.rgba(col, .75); g.fillRect(x - bwd, ly, bwd * 2, tip - ly + 2); g.restore(); }
    glassLine(g, .6, 1.1); outline(); g.stroke();
    g.strokeStyle = TH.pick('rgba(255,203,131,.9)', 'rgba(163,93,0,.9)'); g.beginPath(); g.moveTo(x - pw, top + len * 0.12); g.lineTo(x + pw, top + len * 0.12); g.stroke();
    rubberBulb(g, x, top + 2, Math.max(7, pw * 2.2), bulbSq); g.lineWidth = 1;
  };
  const drop = (g, x, y, r, col) => { g.fillStyle = K.rgba(col, .95); g.beginPath(); g.moveTo(x, y - r * 1.5); g.quadraticCurveTo(x + r, y - r * 0.2, x, y + r); g.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.5); g.fill(); };

  // ---------------------------------------------------------------- conductivity bench (used by Ostwald and CMC)
  // magnetic stirrer + beaker, dip cell held by a clamp, conductivity meter with temperature compensation; a reading = rinse, immerse, wait for a steady value
  function condScene(g, w, h, S, o) {
    const yb = h * 0.9, u = UNIT(w, h), cx = w * 0.4, sw = u * 0.26, sh = Math.max(16, h * 0.085);
    bench(g, w, h, yb);
    const an = S.anim && S.anim.kind === 'cond' ? S.anim : null, T = an ? an.t : 99;
    const pt = stirrer(g, cx, yb, sw, sh, { on: true, speed: 0.45 });
    const bw = u * 0.17 * (o.jacket ? 0.85 : 1), bh = h * 0.36, wx = cx + u * 0.19, wbw = u * 0.085, wbh = h * 0.13;
    // cell position: raised -> over the waste beaker for rinsing -> back -> lowered into the stirred solution
    const lowB = pt - bh * 0.16, highB = pt - bh - h * 0.03, rinseB = yb - wbh - h * 0.02, cx0 = cx + bw * 0.2;
    let ccx = cx0, cb = lowB, rinse = 0;
    if (an) {
      if (T < 0.5) cb = lerp(lowB, highB, ease(T / 0.5));
      else if (T < 0.9) { cb = highB; ccx = lerp(cx0, wx, ease((T - 0.5) / 0.4)); }
      else if (T < 2.0) { ccx = wx; cb = lerp(highB, rinseB, ease(span(T, 0.9, 1.15))); rinse = span(T, 1.1, 1.3) * (1 - span(T, 1.8, 1.95)); if (T > 1.85) cb = lerp(rinseB, highB, ease(span(T, 1.85, 2.0))); }
      else if (T < 2.4) { cb = highB; ccx = lerp(wx, cx0, ease((T - 2.0) / 0.4)); }
      else cb = lerp(highB, lowB, ease(span(T, 2.4, 2.9)));
    }
    const cw = Math.max(9, u * 0.026), cLen = bh * 0.95, ctop = cb - cLen;
    // stand and clamp holding the cell
    const sx = cx - sw * 0.62; stand(g, sx, yb, h * 0.08, u, -1); clamp(g, sx, ctop + cw * 2.2, ccx, cw * 0.28);
    // waste beaker for the rinsings
    beaker(g, wx, yb, wbw, wbh, '#dbe9f3', 0.25 + 0.15 * span(T, 1.1, 1.9), { alpha: 0.35 });
    // the jacketed cell: thermostat water circulates between the walls
    if (o.jacket) {
      const jw = bw * 1.3, jx0 = cx - jw / 2;
      g.fillStyle = K.rgba('#7fb8e8', TH.light ? 0.35 : 0.25); RR(g, jx0, pt - bh * 1.02, jw, bh * 1.02, 6); g.fill(); glassLine(g, .5, 1.5); g.stroke();
      g.strokeStyle = TH.pick('#6c86b8', '#5a74a8'); g.lineWidth = 4;
      g.beginPath(); g.moveTo(jx0, pt - bh * 0.2); g.lineTo(jx0 - u * 0.04, pt - bh * 0.2); g.quadraticCurveTo(jx0 - u * 0.08, pt - bh * 0.2, jx0 - u * 0.09, yb); g.stroke();
      g.beginPath(); g.moveTo(jx0, pt - bh * 0.85); g.lineTo(jx0 - u * 0.03, pt - bh * 0.85); g.quadraticCurveTo(jx0 - u * 0.12, pt - bh * 0.85, jx0 - u * 0.13, yb); g.stroke(); g.lineWidth = 1;
      const fl = (S.t * 0.6) % 1; g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(jx0 + 3, lerp(pt - 4, pt - bh * 0.95, fl), 1.6, 0, 6.283); g.fill();
    }
    const by = pt - (o.jacket ? bh * 0.05 : 0), bhh = o.jacket ? bh * 0.92 : bh;
    const ang = S.t * 15, vort = h * 0.012;
    beaker(g, cx, by, bw, bhh, o.col, 0.62, {
      alpha: 0.42, vortex: vort, label: o.label,
      behind: () => { if (!an || ccx === cx0) dipCell(g, ccx, ctop, cb, cw); },
      inside: (ly) => {
        stirBar(g, cx, by - 2, bw * 0.32, ang);
        if (o.foam) for (let i = 0; i < 9; i++) { const fx = cx - bw * 0.42 + rnd(i, 1) * bw * 0.84, fr = 1.5 + rnd(i, 2) * 2.5 * o.foam; g.strokeStyle = TH.hi(.55); g.lineWidth = 0.8; g.beginPath(); g.arc(fx + Math.sin(S.t * 2 + i) * 2, ly - vort * 0.2 + (Math.abs(fx - cx) < bw * 0.15 ? vort : 0), fr, 0, 6.283); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 5; i++) { const a2 = S.t * 3 + i * 1.3, rr = bw * (0.12 + 0.07 * i); g.fillRect(cx + Math.cos(a2) * rr, ly + 6 + ((by - ly - 10) * i) / 5, 1.5, 1.5); }
      },
    });
    if (an && ccx !== cx0) dipCell(g, ccx, ctop, cb, cw);
    // rinsing with distilled water from the wash bottle
    const restX = Math.max(w * 0.05, sx - u * 0.2), lift = rinse > 0 ? 1 : 0;
    const bx = lift ? lerp(restX, ccx + u * 0.1, 1) : restX, bby = lift ? cb - bh * 0.2 : yb, bAng = lift ? -1.05 : 0;
    if (!phone() || lift) {
      const tip = washBottle(g, bx, bby, Math.max(14, u * 0.045), bAng, rinse);
      if (rinse > 0.05) {
        g.strokeStyle = 'rgba(190,225,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo((tip[0] + ccx) / 2, tip[1] - h * 0.02, ccx + cw * 0.4, cb - cLen * 0.55); g.stroke(); g.lineWidth = 1;
        for (let i = 0; i < 3; i++) { const ph = (S.t * 3 + i / 3) % 1; drop(g, ccx + (i - 1) * 3, lerp(cb + 3, yb - wbh * 0.3, ph * ph), 2, '#cfe6ff'); }
      }
    }
    // meter
    const mw = Math.min(w * 0.3, 240), mh = Math.max(70, h * 0.34), mx = w - mw - w * 0.03, my = yb - mh;
    let main = '- - -', dim = false;
    if (an) { if (T > 2.9 && o.value != null) { const k = span(T, 2.9, 4.3), v = o.value * (1 - 0.09 * Math.exp(-k * 4)) + Math.sin(S.t * 13) * o.value * 0.004 * (1 - k); main = v.toFixed(o.dp); } else { main = '- - -'; dim = true; } }
    else if (o.value != null) main = o.value.toFixed(o.dp);
    const sock = meter(g, mx, my, mw, mh, main, 'µS/cm', (o.T == null ? 25 : o.T).toFixed(1) + ' °C  ATC', ['CAL', 'READ', 'MODE'], { dim, title: 'conductivity meter' });
    cable(g, ccx, ctop + 2, sock[0], sock[1], h * 0.12);
    if (an) K.caption(T < 0.9 ? 'Lifting the dip cell out' : T < 2.0 ? 'Rinsing the cell with distilled water, then with the solution, over the waste beaker' : T < 2.9 ? 'Cell back into the gently stirred solution (plates fully covered, no air bubbles)' : 'Waiting for a steady reading');
  }

  // ================================================================ Ostwald's dilution law
  const KA_AC = 1.75e-5, LAM0_AC = 390.7, KW_COND = 2.0;   /* S cm2/mol, water uS/cm */
  PX.add({
    id: 'ostwald', area: 'Electrochemistry & conductance', title: 'Ka of acetic acid: Ostwald’s dilution law', short: 'Conductance of a weak acid at several dilutions', get aspect() { return aspect(); },
    steps: ['Calibrate the conductivity meter with 0.0100 M KCl ($\\kappa = 1413\\ \\mu\\text{S cm}^{-1}$ at 25 °C). Then measure the distilled water: its κ is subtracted from every reading.',
      'Start with 0.100 M acetic acid. Before each reading rinse the dip cell with distilled water and then with the solution, immerse it so the platinum plates are covered, stir gently and wait for a steady value. Halve the concentration each time (25 mL made up to 50 mL) down to about 0.003 M.',
      'Molar conductivity: $\\Lambda_m = \\dfrac{1000\\,\\kappa}{c}$ ($\\kappa$ in S cm$^{-1}$, $c$ in mol L$^{-1}$, $\\Lambda_m$ in S cm$^2$ mol$^{-1}$). For a weak electrolyte $\\Lambda_m^\\circ$ cannot be found by extrapolating to zero concentration, so it comes from Kohlrausch’s law: $\\Lambda_m^\\circ(\\ce{CH3COOH})$ $= \\Lambda_m^\\circ(\\ce{HCl}) + \\Lambda_m^\\circ(\\ce{CH3COONa})$ $- \\Lambda_m^\\circ(\\ce{NaCl})$ $= 426.2 + 91.0 - 126.5 = 390.7$ S cm² mol⁻¹ at 25 °C.',
      'For $\\ce{CH3COOH <=> CH3COO- + H+}$ at each dilution: $\\alpha = \\dfrac{\\Lambda_m}{\\Lambda_m^\\circ}$ and (Ostwald’s dilution law) $K_a = \\dfrac{c\\,\\alpha^2}{1-\\alpha}$. $K_a$ should stay constant while α grows on dilution. The Ostwald plot checks the law: $\\dfrac{1}{\\Lambda_m} = \\dfrac{1}{\\Lambda_m^\\circ} + \\dfrac{c\\,\\Lambda_m}{K_a(\\Lambda_m^\\circ)^2}$, a straight line of slope $\\dfrac{1}{K_a(\\Lambda_m^\\circ)^2}$.'],
    controls: [{ id: 'c', label: 'Concentration', type: 'select', val: '0.1', opts: [['0', 'distilled water'], ['0.1', '0.1000 M'], ['0.05', '0.0500 M'], ['0.025', '0.0250 M'], ['0.0125', '0.0125 M'], ['0.00625', '0.00625 M'], ['0.003125', '0.003125 M']] }],
    begin: () => ({ Ka: KA_AC * (1 + N(0.02)), L0: LAM0_AC }),
    kappa: (s, c) => { if (!c) return KW_COND; const a = (-s.Ka + Math.sqrt(s.Ka * s.Ka + 4 * s.Ka * c)) / (2 * c); return a * c * s.L0 * 1000 + KW_COND; },   /* uS/cm */
    measure(s, c) { const conc = parseFloat(c.c), k = this.kappa(s, conc) * (1 + N(0.004)); return { row: { c: conc, k: Number(k.toFixed(conc ? 1 : 2)) }, anim: { dur: 4.4, kind: 'cond' } }; },
    cols: [{ k: 'c', label: 'c / mol L⁻¹', dp: 5 }, { k: 'k', label: 'κ / µS cm⁻¹', dp: 1 }],
    sortRows: (a, b) => b.c - a.c,
    analyse(rows, s) {
      const w = rows.find((r) => r.c === 0); if (!w) return { err: 'Measure the distilled water first, so that its conductivity can be subtracted.' };
      const d = rows.filter((r) => r.c > 0); if (d.length < 4) return { err: 'Measure at least 4 concentrations.' };
      const L0 = LAM0_AC, pts = d.map((r) => { const kap = (r.k - w.k) * 1e-6, lam = (1000 * kap) / r.c, a = lam / L0; return { c: r.c, k: r.k, lam, a, Ka: (r.c * a * a) / (1 - a), x: r.c * lam, y: 1 / lam }; });
      const Ka = pts.reduce((t, p) => t + p.Ka, 0) / pts.length, f = L.linreg(pts.map((p) => p.x), pts.map((p) => p.y)), xm = Math.max(...pts.map((p) => p.x)) * 1.1;
      return { summary: 'Molar conductivities (water subtracted), $\\Lambda_m$ / S cm² mol⁻¹: ' + pts.map((p) => `${p.c} M → <b>${p.lam.toFixed(2)}</b>`).join(', ') + '. With $\\Lambda_m^\\circ = 390.7$ S cm² mol⁻¹ (Kohlrausch) work out $\\alpha = \\Lambda_m/\\Lambda_m^\\circ$ and $K_a = \\dfrac{c\\alpha^2}{1-\\alpha}$ for each, and their mean. (Ostwald plot shown: slope ' + f.m.toExponential(3) + ', intercept ' + f.b.toExponential(3) + '.)', meas: { Ka },
        chart: { title: 'Ostwald plot: 1/Λm against cΛm (slope = 1/(Ka Λm°²))', series: [{ pts: [[0, f.b], [xm, f.m * xm + f.b]], color: '#7cf0b4', line: true }, { pts: pts.map((p) => [p.x, p.y]), color: '#ce72f5', dots: true }], xmin: 0, xmax: xm, ymin: 0, xLabel: 'cΛm / S cm² L⁻¹', yLabel: '1/Λm / mol S⁻¹ cm⁻²' },
        lines: [`κ(water) = ${w.k} µS/cm is subtracted from every reading; $\\Lambda_m^\\circ = 390.7$ S cm² mol⁻¹ (Kohlrausch)`].concat(pts.map((p) => `$c = ${p.c}$ M: $\\Lambda_m = \\dfrac{1000 \\times ${((p.k - w.k)).toFixed(1)}\\times10^{-6}}{${p.c}} = ${p.lam.toFixed(2)}$, $\\alpha = \\dfrac{${p.lam.toFixed(2)}}{390.7} = ${p.a.toFixed(4)}$, $K_a = \\dfrac{c\\alpha^2}{1-\\alpha} = ${texEx(p.Ka, 3)}$`), [`mean $K_a = ${texEx(Ka, 3)}$; from the slope of the Ostwald plot $K_a = \\dfrac{1}{\\text{slope}\\times(\\Lambda_m^\\circ)^2} = ${texEx(1 / (f.m * L0 * L0), 3)}$`, 'Extrapolating 1/Λm to cΛm = 0 to get Λm° is very sensitive to small errors, which is why Λm° of a weak electrolyte is taken from Kohlrausch’s law.']) };
    },
    report: (s) => [{ id: 'ka', label: '$K_a$ of acetic acid', unit: '× 10⁻⁵', truth: s.Ka / 1e-5, dp: 2, tol: 0.06 }],
    readouts: (s, c, S) => [['Cell', 'κ meter'], ['Last reading', S.last ? S.last.k + ' µS/cm' : '—']],
    draw(g, w, h, s, c, S) {
      const conc = parseFloat(c.c), cur = S.last && S.last.c === conc ? S.last.k : null;
      condScene(g, w, h, S, { col: '#cfe6f5', label: conc ? conc + ' M HOAc' : 'dist. water', value: cur, dp: conc ? 1 : 2 });
      if (!S.anim) K.caption((conc ? conc + ' M acetic acid' : 'distilled water') + (cur == null ? ': press Take a reading' : ''));
    },
  });

  // ---------------------------------------------------------------- pH meter station: calibrated with buffers once, then reads the sample
  const CAL = {};
  const CALBUF = [['7.00', 7.0, '#e9d65a'], ['4.00', 4.0, '#ef7f8e']];
  function phStation(g, w, h, S, key, o) {   /* o: {mx, mw, xs: [cal7, cal4, sample], sample: {col, pH, label}, bw, bh} */
    const yb = h * 0.9, u = UNIT(w, h);
    if (CAL[key] == null) CAL[key] = S.t;
    const T = S.t - CAL[key], CALT = 5.2;
    // beakers: the two calibration buffers (colour-coded) and the sample
    const sbw = o.bw * 0.7, sbh = o.bh * 0.62;
    const tops = [];
    CALBUF.forEach((b, i) => { beaker(g, o.xs[i], yb, sbw, sbh, b[2], 0.6, { alpha: 0.55, label: b[0] }); tops.push(yb - sbh); });
    const ox = [o.xs[0] + sbw * 0.17, o.xs[1] + sbw * 0.17, o.xs[2] + o.bw * 0.2];
    // electrode route: pH 7 buffer -> rinse -> pH 4 buffer -> sample
    const ew = Math.max(7, u * 0.02), eh = h * 0.34, lowS = yb - o.bh * 0.12, lowC = yb - sbh * 0.15, up = yb - Math.max(o.bh, sbh) - h * 0.05;
    let ex = ox[2], eb = lowS, val = o.sample.pH, cal = null;
    if (T < CALT) {
      const hop = (a, b, u2) => [lerp(a, b, ease(u2)), lerp(lowC, up, Math.sin(Math.PI * cl(u2)))];
      if (T < 0.4) { ex = ox[0]; eb = lerp(up, lowC, ease(T / 0.4)); }
      else if (T < 2.0) { ex = ox[0]; eb = lowC; cal = 0; }
      else if (T < 2.6) { const p = hop(ox[0], ox[1], (T - 2.0) / 0.6); ex = p[0]; eb = p[1]; }
      else if (T < 4.2) { ex = ox[1]; eb = lowC; cal = 1; }
      else { const p = hop(ox[1], ox[2], (T - 4.2) / 1.0); ex = p[0]; eb = p[1] + (lowS - lowC) * ease((T - 4.2) / 1.0); }
      if (cal != null) val = CALBUF[cal][1] + (cal ? 0.6 : -0.4) * Math.exp(-(T - (cal ? 2.6 : 0.4)) * 3);
      else val = null;
    }
    const etop = eb - eh;
    const rodX = o.mx + o.mw + u * 0.025; stand(g, rodX, yb, h * 0.12, u * 0.45, 1); clamp(g, rodX, etop + ew * 2, ex, ew * 0.45);
    const inSample = T >= CALT || (T > 5.0);
    beaker(g, o.xs[2], yb, o.bw, o.bh, o.sample.col, 0.6, { alpha: o.sample.alpha == null ? 0.75 : o.sample.alpha, label: o.sample.label, behind: () => { if (inSample) phElectrode(g, ex, etop, eb, ew); } });
    if (!inSample) phElectrode(g, ex, etop, eb, ew);
    const mh = Math.max(64, h * 0.3), my = yb - mh;
    const sock = meter(g, o.mx, my, o.mw, mh, val == null ? '- . - -' : val.toFixed(2), 'pH', cal != null ? 'CAL ' + CALBUF[cal][0] + (cal ? '  slope 98.6 %' : '') : T < CALT ? 'rinse' : '25.0 °C  ATC', ['CAL', 'READ'], { title: 'pH meter', dim: val == null, right: true });
    cable(g, ex, etop + 2, sock[0], sock[1], h * 0.1);
    return T < CALT ? (T < 2.6 ? 'Calibrating the pH meter: electrode in pH 7.00 buffer' : T < 4.2 ? 'Calibrating: pH 4.00 buffer (two-point calibration sets the slope)' : 'Rinse the electrode with distilled water, then into the solution') : null;
  }

  // ---------------------------------------------------------------- spectrophotometer
  function spectro(g, w, h, x0, x1, yb, o) {   /* o: {lam, A (text), lid 0 closed..1 open, beam 0..1, Aval, cuv: {col, lev} | null} ; returns the cuvette slot */
    const bw = x1 - x0, bh = Math.min(h * 0.4, bw * 0.62), top = yb - bh, u = UNIT(w, h);
    g.fillStyle = TH.pick('#2c1f47', '#e7e3ef'); g.strokeStyle = TH.line(.4); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, top + bh * 0.08); g.quadraticCurveTo(x0, top, x0 + 8, top); g.lineTo(x1 - bw * 0.42, top); g.lineTo(x1 - 6, top + bh * 0.34); g.quadraticCurveTo(x1, top + bh * 0.36, x1, top + bh * 0.42); g.lineTo(x1, yb); g.closePath(); g.fill(); g.stroke();
    // display + keypad on the sloping front
    const dx = x1 - bw * 0.4, dy = top + bh * 0.4, dw = bw * 0.36, dh = bh * 0.26;
    g.fillStyle = '#0d0618'; RR(g, dx, dy, dw, dh, 4); g.fill();
    const fz = Math.max(10, Math.min(dh * 0.42, dw / 5.2));
    g.fillStyle = '#7cf0b4'; g.font = '700 ' + fz + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'right'; g.fillText(o.A, dx + dw - 5, dy + dh * 0.82, dw - 8);
    g.font = Math.max(8, fz * 0.55) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.fillText(o.lam + ' nm', dx + 4, dy + dh * 0.36, dw - 8);
    for (let i = 0; i < 6; i++) { g.fillStyle = TH.pick('#46356a', '#cfc8dc'); RR(g, dx + (i % 3) * dw * 0.34, dy + dh * 1.18 + Math.floor(i / 3) * bh * 0.11, dw * 0.3, bh * 0.08, 2); g.fill(); }
    // cut-away of the optics: lamp -> grating -> slit -> cuvette -> detector
    const wx = x0 + bw * 0.05, wy = top + bh * 0.38, ww = bw * 0.48, wh = bh * 0.5;
    g.fillStyle = TH.pick('#0d0618', '#2a2238'); RR(g, wx, wy, ww, wh, 5); g.fill();
    const ly = wy + wh * 0.55, beamC = o.lam === 444 ? '#5b7cff' : o.lam === 515 ? '#3fdc6a' : '#ff8a3a', cxs = wx + ww * 0.68;
    g.fillStyle = 'rgba(255,230,150,' + (0.5 + 0.5 * (o.beam || 0.3)) + ')'; g.beginPath(); g.arc(wx + ww * 0.08, wy + wh * 0.25, Math.max(3, wh * 0.09), 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ww * 0.08, wy + wh * 0.25); g.lineTo(wx + ww * 0.3, wy + wh * 0.25); g.stroke();
    g.fillStyle = '#9aa0b8'; g.save(); g.translate(wx + ww * 0.32, wy + wh * 0.4); g.rotate(0.6); g.fillRect(-2, -wh * 0.18, 4, wh * 0.36); g.restore();
    const bI = o.beam || 0;
    if (bI > 0.02) {
      g.strokeStyle = K.rgba(beamC, 0.9 * bI); g.lineWidth = 3; g.beginPath(); g.moveTo(wx + ww * 0.32, wy + wh * 0.4); g.lineTo(wx + ww * 0.44, ly); g.lineTo(cxs - 6, ly); g.stroke();
      const tr = Math.pow(10, -(o.Aval || 0)); g.strokeStyle = K.rgba(beamC, 0.9 * bI * Math.max(0.08, tr)); g.beginPath(); g.moveTo(cxs + 6, ly); g.lineTo(wx + ww * 0.92, ly); g.stroke(); g.lineWidth = 1;
    }
    g.fillStyle = '#556'; g.fillRect(wx + ww * 0.45, ly - wh * 0.18, 2, wh * 0.12); g.fillRect(wx + ww * 0.45, ly + wh * 0.06, 2, wh * 0.12);
    if (o.cuv && o.lid < 0.98 && o.inSlot) { g.fillStyle = K.rgba(o.cuv.col, .8); g.fillRect(cxs - 5, ly - wh * 0.22, 10, wh * 0.4); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect(cxs - 6, ly - wh * 0.25, 12, wh * 0.46);
    g.fillStyle = '#334'; g.fillRect(wx + ww * 0.92, ly - wh * 0.12, ww * 0.05, wh * 0.24);
    if (!phone()) txt(g, w, 'inside: lamp, grating, cell, detector', wx + ww / 2, wy + wh + Math.max(10, FS(w) * 0.95), 'center', .5, Math.max(8, FS(w) * 0.72));
    // sample compartment and lid on the top
    const slotX = x0 + bw * 0.34, slotW = Math.max(16, u * 0.05);
    g.fillStyle = TH.pick('#120c1c', '#bdb6c9'); g.fillRect(slotX - slotW / 2, top - 1, slotW, 4);
    g.save(); g.translate(slotX - slotW * 0.9, top); g.rotate(-1.35 * (o.lid || 0));
    g.fillStyle = TH.pick('#3d2d60', '#d2ccdc'); RR(g, 0, -bh * 0.07, slotW * 1.8, bh * 0.07, 3); g.fill(); g.strokeStyle = TH.line(.4); g.stroke(); g.restore();
    txt(g, w, 'spectrophotometer', (x0 + x1) / 2, yb + Math.max(11, FS(w)) + 1, 'center', .55, Math.max(9, FS(w) * 0.85));
    return { x: slotX, y: top, sw: slotW };
  }
  const cuvette = (g, cx, by, cw, ch, col, lev) => {   /* 1 cm cuvette: two clear windows, frosted sides */
    g.fillStyle = TH.tint(.1); g.fillRect(cx - cw / 2, by - ch, cw, ch);
    if (lev > 0) { g.fillStyle = K.rgba(col, .85); g.fillRect(cx - cw / 2 + 1, by - ch * 0.9 * lev, cw - 2, ch * 0.9 * lev - 1); }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cx - cw / 2, by - ch, cw * 0.18, ch); g.fillRect(cx + cw / 2 - cw * 0.18, by - ch, cw * 0.18, ch);
    glassLine(g, .6, 1.1); g.strokeRect(cx - cw / 2, by - ch, cw, ch); g.lineWidth = 1;
  };

  // ================================================================ pK of an indicator (bromocresol green)
  const PK_BCG = 4.68;
  const bcg = { acid: { 444: 0.62, 515: 0.21, 617: 0.02 }, base: { 444: 0.12, 515: 0.21, 617: 1.05 } };   /* absorbances at the total indicator concentration used */
  PX.add({
    id: 'indicator-pk', area: 'Colorimetry', title: 'pK of bromocresol green (colorimetric)', short: 'Absorbance of the indicator in buffers of known pH', get aspect() { return aspect(); },
    steps: ['Bromocresol green is a weak acid: $\\ce{HIn <=> H+ + In-}$. HIn is yellow ($\\lambda_{max} \\approx 444$ nm); In⁻ is blue ($\\lambda_{max} \\approx 617$ nm). The same amount of indicator is pipetted into every solution.',
      'Calibrate the pH meter with pH 7.00 and pH 4.00 buffers, then check the pH of each acetate buffer with the glass combination electrode (rinse it with distilled water between solutions).',
      'Zero the spectrophotometer with a blank. Fill a 1 cm cuvette about ¾ full (hold it by the frosted sides), close the lid and read $A$. Measure the fully acid form (0.1 M HCl) and the fully basic form (0.01 M NaOH), then the buffers.',
      'Use 617 nm, where only In⁻ absorbs strongly. At 515 nm (the isosbestic point) $A$ does not change with pH. By Beer–Lambert ($A = \\varepsilon c l$) the absorbance is a weighted sum of the two forms, so $\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]} = \\dfrac{A - A_{\\mathrm{HIn}}}{A_{\\mathrm{In^-}} - A}$ and $\\mathrm{p}K_a = \\mathrm{pH} - \\log\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]}$.',
      'Plotting $\\log\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]}$ against pH gives a line of slope 1 that crosses zero at $\\mathrm{pH} = \\mathrm{p}K_a$.'],
    controls: [{ id: 'sol', label: 'Solution', type: 'select', val: '4.6', opts: [['acid', '0.1 M HCl (all HIn)'], ['base', '0.01 M NaOH (all In⁻)'], ['3.8', 'buffer pH 3.80'], ['4.2', 'buffer pH 4.20'], ['4.6', 'buffer pH 4.60'], ['5.0', 'buffer pH 5.00'], ['5.4', 'buffer pH 5.40'], ['5.8', 'buffer pH 5.80']] }, { id: 'lam', label: 'Wavelength', type: 'select', val: '617', opts: [['444', '444 nm (HIn peak)'], ['515', '515 nm (isosbestic)'], ['617', '617 nm (In⁻ peak)']] }],
    begin: () => ({ pK: PK_BCG + N(0.03) }),
    frac: (s, sol) => (sol === 'acid' ? 0 : sol === 'base' ? 1 : 1 / (1 + Math.pow(10, s.pK - parseFloat(sol)))),
    measure(s, c) { const f = this.frac(s, c.sol), l = c.lam, A = bcg.acid[l] * (1 - f) + bcg.base[l] * f + N(0.003); return { row: { sol: c.sol, lam: +l, A: Number(Math.max(0, A).toFixed(3)) }, anim: { dur: 4.4, kind: 'spec' } }; },
    cols: [{ label: 'Solution', f: (r) => (r.sol === 'acid' ? 'HCl (HIn)' : r.sol === 'base' ? 'NaOH (In⁻)' : 'pH ' + r.sol) }, { k: 'lam', label: 'λ / nm', dp: 0 }, { k: 'A', label: 'A', dp: 3 }],
    analyse(rows) {
      const at = rows.filter((r) => r.lam === 617), a = at.find((r) => r.sol === 'acid'), b = at.find((r) => r.sol === 'base');
      if (!a || !b) return { err: 'At 617 nm, measure the HCl and NaOH solutions too: they give A(HIn) and A(In⁻).' };
      const bu = at.filter((r) => r.sol !== 'acid' && r.sol !== 'base' && r.A > a.A + 0.02 && r.A < b.A - 0.02); if (bu.length < 3) return { err: 'Measure at least 3 buffers at 617 nm.' };
      const pts = bu.map((r) => [parseFloat(r.sol), Math.log10((r.A - a.A) / (b.A - r.A))]), f = L.linreg(pts.map((p) => p[0]), pts.map((p) => p[1])), pK = -f.b / f.m;
      return { summary: `Best straight line: <b>log([In⁻]/[HIn]) = ${f.m.toFixed(3)} pH ${f.b < 0 ? '−' : '+'} ${Math.abs(f.b).toFixed(3)}</b> (slope should be close to 1). The $\\mathrm{p}K_a$ is the pH where the line crosses zero.`, meas: { pK },
        chart: { title: 'log[In⁻]/[HIn] against pH', series: [{ pts: [[3.6, f.m * 3.6 + f.b], [6, f.m * 6 + f.b]], color: '#7cf0b4', line: true }, { pts, color: '#ce72f5', dots: true }], xmin: 3.6, xmax: 6, xLabel: 'pH', yLabel: 'log [In⁻]/[HIn]', hlines: [{ y: 0 }] },
        lines: [`$A_{\\mathrm{HIn}} = ${a.A.toFixed(3)}$, $A_{\\mathrm{In^-}} = ${b.A.toFixed(3)}$ at 617 nm`].concat(bu.map((r) => { const q = (r.A - a.A) / (b.A - r.A); return `pH ${r.sol}: $\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]} = \\dfrac{${r.A.toFixed(3)} - ${a.A.toFixed(3)}}{${b.A.toFixed(3)} - ${r.A.toFixed(3)}} = ${q.toFixed(3)}$ → $\\mathrm{p}K_a = ${r.sol} - \\log ${q.toFixed(3)} = ${(parseFloat(r.sol) - Math.log10(q)).toFixed(2)}$`; }), [`line: $\\log\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]} = ${f.m.toFixed(3)}\\,\\mathrm{pH} ${f.b >= 0 ? '+' : '-'} ${Math.abs(f.b).toFixed(3)}$; it crosses zero at $\\mathrm{pH} = ${pK.toFixed(2)} = \\mathrm{p}K_a$`]) };
    },
    report: (s) => [{ id: 'pk', label: '$\\mathrm{p}K_a$ of bromocresol green', unit: '', truth: s.pK, dp: 2, abs: true, tol: 0.08 }],
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h), f = this.frac(s, c.sol), col = C.absMix('#e6c72c', '#2f6fd6', f);
      bench(g, w, h, yb);
      const mx = w * 0.02, mw = Math.min(w * 0.19, 160), sx0 = w * 0.6, sx1 = w * 0.98;
      const reg0 = mx + mw + u * 0.1, reg1 = sx0 - u * 0.05, bw = Math.max(26, u * 0.085), bh = h * 0.24;
      const xs = [reg0 + (reg1 - reg0) * 0.06, reg0 + (reg1 - reg0) * 0.26, reg0 + (reg1 - reg0) * 0.58], cuvX = reg0 + (reg1 - reg0) * 0.93;
      const pHv = c.sol === 'acid' ? 1.08 : c.sol === 'base' ? 11.98 : parseFloat(c.sol) + 0.004;
      const capPh = phStation(g, w, h, S, 'indicator-pk', { mx, mw, xs, bw, bh, sample: { col, pH: pHv, label: c.sol === 'acid' ? 'HCl' : c.sol === 'base' ? 'NaOH' : 'pH ' + c.sol } });
      // the reading: Pasteur pipette fills the cuvette, cuvette goes into the cell holder, lid closes, the beam passes, the lid opens
      const an = S.anim && S.anim.kind === 'spec' ? S.anim : null, T = an ? an.t : 99, cur = S.last && S.last.sol === c.sol && S.last.lam === +c.lam ? S.last : null;
      let lid = 1, beam = 0, cuvLev = 0.75, inSlot = true, cpos = null, Atxt = cur ? 'A ' + cur.A.toFixed(3) : 'A -.---';
      const cw = Math.max(10, u * 0.03), ch = cw * 2.6;
      if (an) {
        if (T < 1.3) { inSlot = false; cuvLev = 0.75 * span(T, 0.8, 1.25); }
        else if (T < 2.1) { inSlot = false; cpos = ease((T - 1.3) / 0.8); }
        lid = T < 2.1 ? 1 : T < 2.4 ? 1 - ease((T - 2.1) / 0.3) : T < 3.7 ? 0 : ease((T - 3.7) / 0.4);
        beam = T > 2.4 && T < 3.7 ? 1 : 0;
        Atxt = T < 2.6 ? 'A -.---' : T < 3.6 ? 'A ' + (cur ? (cur.A + (1 - span(T, 2.6, 3.4)) * 0.05 * Math.sin(S.t * 20)).toFixed(3) : '-.---') : Atxt;
      }
      const slot = spectro(g, w, h, sx0, sx1, yb, { lam: +c.lam, A: Atxt, lid, beam, Aval: cur ? cur.A : 0, cuv: { col }, inSlot: inSlot && cpos == null });
      // cuvette: in the rack on the bench, travelling, or standing in the holder (top sticks out while the lid is open)
      const rackY = yb - Math.max(4, h * 0.015);
      g.fillStyle = TH.stand; g.fillRect(cuvX - cw * 0.9, rackY, cw * 1.8, yb - rackY);
      if (!inSlot || cpos != null) {
        let x = cuvX, b = rackY;
        if (cpos != null) { x = lerp(cuvX, slot.x, cpos); b = lerp(rackY, slot.y + ch * 0.55, cpos) - Math.sin(Math.PI * cpos) * h * 0.12; }
        cuvette(g, x, b, cw, ch, col, cuvLev);
      } else if (lid > 0.02) {
        g.save(); g.beginPath(); g.rect(slot.x - cw, slot.y - ch, cw * 2, ch); g.clip(); cuvette(g, slot.x, slot.y + ch * 0.55, cw, ch, col, 0.75); g.restore();
      }
      if (an && T < 1.3) {   /* Pasteur pipette with teat: draw from the beaker, deliver into the cuvette */
        const k = ease(span(T, 0.55, 0.8)), px = lerp(xs[2], cuvX, k), pb = T < 0.55 ? lerp(yb - bh * 0.25, yb - bh - h * 0.05, ease(span(T, 0.3, 0.55))) : T < 0.8 ? yb - bh - h * 0.05 : lerp(yb - bh - h * 0.05, rackY - ch * 0.7, ease(span(T, 0.8, 0.9)));
        const pl = h * 0.22, pf = T < 0.35 ? 0 : T < 0.8 ? 0.7 : 0.7 * (1 - span(T, 0.8, 1.25));
        g.fillStyle = TH.tint(.1); g.fillRect(px - 2.5, pb - pl, 5, pl * 0.75); g.beginPath(); g.moveTo(px - 2.5, pb - pl * 0.25); g.lineTo(px - 1, pb); g.lineTo(px + 1, pb); g.lineTo(px + 2.5, pb - pl * 0.25); g.fill();
        if (pf > 0) { g.fillStyle = K.rgba(col, .85); g.fillRect(px - 1.5, pb - pl * 0.6 * pf, 3, pl * 0.6 * pf); }
        glassLine(g, .6, 1); g.strokeRect(px - 2.5, pb - pl, 5, pl * 0.75);
        g.fillStyle = '#c62f3a'; RR(g, px - 4, pb - pl - h * 0.05, 8, h * 0.05, 4); g.fill();
      }
      flush(S);
      if (an) K.caption(T < 1.3 ? 'Pasteur pipette: fill the cuvette about ¾ full' : T < 2.1 ? 'Cuvette into the cell holder (hold it by the frosted sides)' : T < 2.4 ? 'Close the lid' : T < 3.7 ? 'Reading A at ' + c.lam + ' nm' : 'Done');
      else K.caption(capPh || ((c.sol === 'acid' ? 'all HIn (yellow)' : c.sol === 'base' ? 'all In⁻ (blue)' : 'buffer pH ' + c.sol) + ' · ' + c.lam + ' nm'));
    },
  });

  // ================================================================ pH of a buffer by colour matching
  const IND = { mr: { name: 'methyl red', pK: 5.0, a: '#e0303a', b: '#f2c230', range: '4.4–6.2' }, btb: { name: 'bromothymol blue', pK: 7.1, a: '#e6c72c', b: '#2a55c8', range: '6.0–7.6' }, pr: { name: 'phenol red', pK: 7.9, a: '#f0c12c', b: '#d0204a', range: '6.8–8.4' } };
  const indCol = (ind, pH) => C.absMix(IND[ind].a, IND[ind].b, 1 / (1 + Math.pow(10, IND[ind].pK - pH)));
  const STD = []; for (let p = 4.6; p <= 8.21; p += 0.2) STD.push(Number(p.toFixed(1)));
  PX.add({
    id: 'buffer-ph', area: 'Colorimetry', title: 'pH of an unknown buffer by colour matching', short: 'Compare with standard buffers and the right indicator', get aspect() { return aspect(); },
    steps: ['Choose an indicator whose colour changes in the right pH region (look at the unknown first: if it is at one extreme colour, the indicator is unsuitable).',
      'The standard buffers are mixtures of a weak acid and its salt (acetate or phosphate), with $\\mathrm{pH} = \\mathrm{p}K_a + \\log\\dfrac{[\\ce{A-}]}{[\\ce{HA}]}$ (Henderson–Hasselbalch). Their pH is checked with a pH meter calibrated with pH 7.00 and 4.00 buffers.',
      'Put equal volumes of the unknown and of a standard into matched test tubes and add the same number of drops of indicator to each. Shake to mix.',
      'Compare the tubes side by side against a white card. The indicator is itself a weak acid, $\\mathrm{pH} = \\mathrm{p}K_{\\mathrm{In}} + \\log\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]}$, so equal colours mean equal pH. The unknown has the pH of the standard it matches (or lies between two neighbours).',
      'Each indicator only works within about ±1 unit of its $\\mathrm{p}K_{\\mathrm{In}}$: methyl red 4.4–6.2, bromothymol blue 6.0–7.6, phenol red 6.8–8.4.'],
    controls: [{ id: 'ind', label: 'Indicator', type: 'select', val: 'btb', opts: Object.keys(IND).map((k) => [k, IND[k].name + ' (' + IND[k].range + ')']) }, { id: 'std', label: 'Standard buffer to compare', type: 'select', val: '7', opts: STD.map((p) => [String(p), 'pH ' + p.toFixed(1)]) }],
    begin: () => ({ pH: Number((5.0 + Math.random() * 2.9).toFixed(2)) }),
    measureLabel: 'Record this comparison',
    measure(s, c) { return { row: { ind: IND[c.ind].name, std: +c.std }, anim: { dur: 1.8, kind: 'look' }, msg: 'Noted. Judge by eye: is the unknown (left) more like the acid colour, the base colour, or the same as the standard (right)?' }; },
    onControl(s, c, S, id) { S.anim = { t: 0, dur: id === 'ind' ? 3.2 : 1.8, kind: 'ind', both: id === 'ind' }; },
    cols: [{ k: 'ind', label: 'Indicator' }, { k: 'std', label: 'Standard pH compared', dp: 1 }],
    analyse(rows, s) { if (rows.length < 2) return { err: 'Compare with at least two standards before you decide.' }; return { summary: 'Enter the pH you judge the unknown to have.', meas: {}, lines: ['The best estimate is the pH of the standard that matches, or halfway between two neighbours that bracket the unknown.', 'A visual match is usually good to about ±0.2 pH unit, and only near the middle of the indicator’s range, where $\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]}$ is between about 0.1 and 10.'] }; },
    analyseLabel: 'I have decided',
    report: (s) => [{ id: 'ph', label: 'pH of the unknown buffer', unit: '', truth: s.pH, dp: 2, abs: true, tol: 0.25 }],
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h), std = +c.std;
      bench(g, w, h, yb);
      const mx = w * 0.02, mw = Math.min(w * 0.17, 150), reg0 = mx + mw + u * 0.1, reg1 = w * 0.47, bw = Math.max(26, u * 0.08), bh = h * 0.24;
      const xs = [reg0 + (reg1 - reg0) * 0.08, reg0 + (reg1 - reg0) * 0.34, reg0 + (reg1 - reg0) * 0.78];
      const capPh = phStation(g, w, h, S, 'buffer-ph', { mx, mw, xs, bw, bh, sample: { col: '#dbe9f3', alpha: 0.4, pH: std + 0.003, label: 'pH ' + std.toFixed(1) } });
      // comparator: white card behind two matched tubes in a rack, dropper bottle of indicator
      const an = S.anim, T = an ? an.t : 99, kind = an ? an.kind : '';
      const cx0 = w * 0.56, cx1 = w * 0.92, cardTop = yb - h * 0.7, tx = [lerp(cx0, cx1, 0.32), lerp(cx0, cx1, 0.62)], tw = Math.max(15, u * 0.045), tl = h * 0.42;
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(cx0 + 4, cardTop + 4, cx1 - cx0 - w * 0.06, h * 0.6); g.fillStyle = '#fbfbf7'; g.fillRect(cx0, cardTop, cx1 - cx0 - w * 0.06, h * 0.6); g.strokeStyle = TH.line(.3); g.strokeRect(cx0, cardTop, cx1 - cx0 - w * 0.06, h * 0.6);
      const rackY = yb - h * 0.16;
      g.fillStyle = TH.pick('#7a5a3a', '#b48a5e'); g.fillRect(cx0 - w * 0.01, rackY, cx1 - cx0 - w * 0.04, Math.max(5, h * 0.025)); g.fillRect(cx0, rackY, 4, yb - rackY); g.fillRect(cx1 - w * 0.06, rackY, 4, yb - rackY); g.fillRect(cx0 - w * 0.01, yb - 5, cx1 - cx0 - w * 0.04, 5);
      const cols = [indCol(c.ind, s.pH), indCol(c.ind, std)];
      const lift = kind === 'look' ? Math.sin(Math.PI * span(T, 0, 1.8)) * h * 0.08 : 0;
      for (let i = 0; i < 2; i++) {
        let dev = 1, shake = 0;
        if (kind === 'ind' && (an.both || i === 1)) {   /* the indicator drop lands at the top and the colour spreads down; then the tube is shaken */
          const t0 = an.both ? i * 1.5 : 0, k = T - t0;
          dev = k < 0.3 ? 0 : span(k, 0.3, 1.2); shake = k > 1.0 && k < 1.5 ? Math.sin(k * 40) * 0.08 : 0;
          if (k < 0) dev = 0;
        }
        const bot = yb - 6 - lift, top = bot - tl, x = tx[i], ly = bot - tl * 0.62;
        g.save(); g.translate(x, bot); g.rotate(shake); g.translate(-x, -bot);
        const path = () => { g.beginPath(); g.moveTo(x - tw / 2, top); g.lineTo(x - tw / 2, bot - tw / 2); g.arc(x, bot - tw / 2, tw / 2, Math.PI, 0, true); g.lineTo(x + tw / 2, top); };
        g.fillStyle = TH.tint(.06); path(); g.fill();
        g.save(); path(); g.clip();
        g.fillStyle = 'rgba(225,238,248,.55)'; g.fillRect(x - tw, ly, tw * 2, bot - ly + 2);
        if (dev > 0) { const front = lerp(ly, bot + 2, dev), gr = g.createLinearGradient(0, front - tl * 0.12, 0, front); gr.addColorStop(0, K.rgba(cols[i], .9)); gr.addColorStop(1, K.rgba(cols[i], dev >= 1 ? .9 : 0)); g.fillStyle = gr; g.fillRect(x - tw, ly, tw * 2, front - ly + (dev >= 1 ? tl : 0)); }
        g.strokeStyle = TH.hi(.5); g.beginPath(); g.moveTo(x - tw / 2, ly); g.lineTo(x + tw / 2, ly); g.stroke();
        g.restore(); glassLine(g, .6, 1.6); path(); g.stroke(); g.lineWidth = 1;
        g.restore();
        g.fillStyle = '#2a2140'; g.font = '600 ' + Math.max(9, FS(w) * 0.9) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText(i ? 'pH ' + std.toFixed(1) : 'unknown', x, top - 6);
      }
      // dropper bottle; during 'ind' the dropper hovers over the tube receiving the drops
      const dbx = cx1 - w * 0.015, dbs = Math.max(12, u * 0.035);
      g.fillStyle = 'rgba(150,80,20,.75)'; RR(g, dbx - dbs * 0.5, yb - dbs * 1.6, dbs, dbs * 1.6, 3); g.fill(); g.fillStyle = '#222'; g.fillRect(dbx - dbs * 0.25, yb - dbs * 1.9, dbs * 0.5, dbs * 0.3);
      sticker(g, IND[c.ind].name.split(' ')[0], dbx, yb - dbs * 0.8, dbs * 1.2);
      if (kind === 'ind') {
        const which = an.both ? (T < 1.5 ? 0 : 1) : 1, k = an.both ? T - which * 1.5 : T, out = k < 1.0;
        const ddx = out ? tx[which] : dbx, ddy = out ? yb - 6 - tl - h * 0.08 : yb - dbs * 1.9;
        if (out) {
          g.fillStyle = TH.tint(.15); g.fillRect(ddx - 2.5, ddy - h * 0.09, 5, h * 0.09); glassLine(g, .55, 1); g.strokeRect(ddx - 2.5, ddy - h * 0.09, 5, h * 0.09);
          g.fillStyle = '#2a2a2a'; RR(g, ddx - 4, ddy - h * 0.13, 8, h * 0.045, 3); g.fill();
          const ph = (k * 3) % 1; if (k > 0.05 && k < 0.95) drop(g, ddx, lerp(ddy + 3, yb - 6 - tl * 0.62, ph * ph), 2.2, IND[c.ind].a);
        }
      }
      if (kind === 'look') K.caption('Both tubes held up side by side against the white card');
      else if (kind === 'ind') K.caption('Adding ' + IND[c.ind].name + ' (same number of drops) and shaking');
      else K.caption(capPh || ('Indicator: ' + IND[c.ind].name + '. Left: unknown buffer; right: standard pH ' + std.toFixed(1) + '.'));
    },
  });

  // ================================================================ viscosity (Ostwald viscometer)
  const LIQ = { water: { name: 'water', eta: 0.890, rho: 0.997, B: 1960 }, ethanol: { name: 'ethanol', eta: 1.074, rho: 0.785, B: 1690 }, methanol: { name: 'methanol', eta: 0.544, rho: 0.787, B: 1240 }, acetone: { name: 'acetone', eta: 0.306, rho: 0.785, B: 780 }, gly20: { name: '20 % glycerol (w/w)', eta: 1.54, rho: 1.045, B: 2150 }, gly40: { name: '40 % glycerol (w/w)', eta: 3.18, rho: 1.096, B: 2450 }, suc10: { name: '10 % sucrose (w/w)', eta: 1.17, rho: 1.036, B: 2050 } };
  const ETA_W = [[20, 1.002], [25, 0.890], [30, 0.797], [35, 0.719], [40, 0.653]];   /* mPa s, water (literature) */
  const etaAt = (l, T) => (l === 'water' ? PX.interp(ETA_W, T) : LIQ[l].eta * Math.exp(LIQ[l].B * (1 / (T + 273.15) - 1 / T0)));
  const tank = (g, w, h, x0, x1, top, bot, t) => {   /* glass-walled thermostat bath; returns the water surface y */
    const ws = top + (bot - top) * 0.07;
    const gr = g.createLinearGradient(0, ws, 0, bot); gr.addColorStop(0, K.rgba('#8ec5ee', TH.light ? 0.32 : 0.2)); gr.addColorStop(1, K.rgba('#5f9fd6', TH.light ? 0.42 : 0.3));
    g.fillStyle = gr; g.fillRect(x0, ws, x1 - x0, bot - ws);
    g.strokeStyle = TH.hi(.35); g.lineWidth = 1; g.beginPath(); for (let x = x0; x <= x1; x += 4) { const y = ws + Math.sin(x * 0.09 + t * 2.2) * 1.1; x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    return ws;
  };
  const tankGlass = (g, x0, x1, top, bot, ws) => {
    g.fillStyle = K.rgba('#8ec5ee', 0.08); g.fillRect(x0, ws, x1 - x0, bot - ws);
    glassLine(g, .55, 2); g.strokeRect(x0, top, x1 - x0, bot - top); g.fillStyle = TH.stand; g.fillRect(x0 - 3, bot - 4, x1 - x0 + 6, 4); g.lineWidth = 1;
  };
  const circulator = (g, w, x, top, ws, bot, T, t, u) => {   /* immersion thermostat: controller head on the rim, heater coil and stirrer in the water */
    const hw = Math.max(26, u * 0.085), hh = Math.max(22, (bot - top) * 0.12);
    g.fillStyle = TH.metal; g.fillRect(x - 2, top, 4, bot - top - (bot - top) * 0.08);
    g.strokeStyle = '#c96a3a'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 10; i++) { const y = ws + (bot - ws) * (0.35 + i * 0.045); g.lineTo(x + (i % 2 ? 6 : -6), y); } g.stroke(); g.lineWidth = 1;
    const py = bot - (bot - top) * 0.08, pw = 9 * Math.abs(Math.cos(t * 18)); g.fillStyle = TH.metal; g.fillRect(x - pw, py - 2, pw * 2, 4);
    g.fillStyle = TH.pick('#2c1f47', '#dcd7e6'); RR(g, x - hw / 2, top - hh, hw, hh, 4); g.fill(); g.strokeStyle = TH.line(.4); g.stroke();
    g.fillStyle = '#0d0618'; RR(g, x - hw * 0.4, top - hh * 0.8, hw * 0.8, hh * 0.5, 2); g.fill();
    g.fillStyle = '#ff9a6a'; g.font = '700 ' + Math.max(8, hh * 0.34) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.fillText(T.toFixed(1) + '°', x, top - hh * 0.44, hw * 0.76);
  };
  // left arm: wide-ish tube -> timing bulb (marks above and below) -> capillary -> U-bend -> reservoir bulb on the wide right arm
  const viscoGeo = (w, h, u, vx) => {
    const gap = u * 0.085, G = { vx, gap, vx2: vx + gap, yTop: h * 0.12, yB: h * 0.36, bh: h * 0.065, brx: Math.max(8, u * 0.024), tw: Math.max(4, u * 0.011), cw: Math.max(2.4, u * 0.006), yC: h * 0.74, rrx: Math.max(11, u * 0.036), rry: h * 0.065, tw2: Math.max(6, u * 0.016) };
    G.yU = G.yB - G.bh - h * 0.025; G.yL = G.yB + G.bh + h * 0.022; G.yRc = G.yC - G.rry * 1.2; G.yRest = G.yRc + G.rry * 0.2;
    // cross-section (width) of the left arm at height y; used to move the meniscus by volume, so it slows in the wide part of the bulb
    G.wid = (y) => { if (y < G.yB - G.bh) return G.tw; if (y <= G.yB + G.bh) { const q = (y - G.yB) / G.bh; return Math.max(G.tw, 2 * G.brx * Math.sqrt(Math.max(0, 1 - q * q))); } if (y < G.yB + G.bh + h * 0.01) return G.tw; return G.cw; };
    G.vol = (y1, y2) => { let v = 0; const n = 60, d = (y2 - y1) / n; for (let i = 0; i < n; i++) { const ww = G.wid(y1 + (i + 0.5) * d); v += ww * ww * d; } return v; };
    G.yAtFrac = (ya, yb2, f) => { const tot = G.vol(ya, yb2), tgt = f * tot; let lo = ya, hi = yb2; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (G.vol(ya, m) < tgt) lo = m; else hi = m; } return (lo + hi) / 2; };
    return G;
  };
  function drawVisco(g, G, yM, yRL, col, h) {
    const { vx, vx2, yTop, yB, bh, brx, tw, cw, yC, rrx, rry, tw2, yRc } = G, liq = K.rgba(col, .85);
    // liquid
    g.fillStyle = liq;
    const yBt = yB - bh, yBb = yB + bh;
    if (yM < yBt) g.fillRect(vx - tw / 2, Math.max(yM, yTop), tw, yBt - Math.max(yM, yTop) + 2);
    if (yM < yBb) { g.save(); g.beginPath(); g.ellipse(vx, yB, brx - 1, bh - 1, 0, 0, 6.283); g.clip(); g.fillRect(vx - brx, Math.max(yM, yBt), 2 * brx, yBb - Math.max(yM, yBt) + 1); g.restore(); }
    const ys = Math.max(yM, yBb - 2); g.fillRect(vx - cw / 2, ys, cw, yC - ys + 1);
    g.strokeStyle = liq; g.lineWidth = cw; g.beginPath(); g.arc((vx + vx2) / 2, yC, (vx2 - vx) / 2, Math.PI, 0, true); g.stroke(); g.lineWidth = 1;
    g.fillRect(vx2 - cw / 2, yRc + rry * 0.8, cw, yC - yRc - rry * 0.8 + 1);
    g.save(); g.beginPath(); g.ellipse(vx2, yRc, rrx - 1, rry - 1, 0, 0, 6.283); g.clip(); g.fillRect(vx2 - rrx, yRL, 2 * rrx, rry * 2); g.restore();
    if (yRL < yRc - rry) g.fillRect(vx2 - tw2 / 2, yRL, tw2, yRc - rry - yRL + 2);
    // meniscus in the left arm
    g.strokeStyle = TH.line(.85); g.lineWidth = 1.2; const mwid = G.wid(yM) / 2; g.beginPath(); g.moveTo(vx - mwid, yM - 1); g.quadraticCurveTo(vx, yM + 2, vx + mwid, yM - 1); g.stroke();
    // glass outline
    glassLine(g, .62, 1.3);
    const vt = (x, y1, y2, r) => { g.beginPath(); g.moveTo(x - r, y1); g.lineTo(x - r, y2); g.moveTo(x + r, y1); g.lineTo(x + r, y2); g.stroke(); };
    const eb = (x, y, rx, ry, r) => { const d = Math.asin(Math.min(1, r / rx)); g.beginPath(); g.ellipse(x, y, rx, ry, 0, -Math.PI / 2 + d, Math.PI / 2 - d); g.stroke(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI / 2 + d, Math.PI * 1.5 - d); g.stroke(); };
    const oy = (rx, ry, r) => ry * Math.sqrt(1 - (r / rx) * (r / rx));
    vt(vx, yTop, yB - oy(brx, bh, tw / 2), tw / 2); eb(vx, yB, brx, bh, tw / 2);
    vt(vx, yB + oy(brx, bh, tw / 2), yB + bh + h * 0.01, tw / 2);
    g.beginPath(); g.moveTo(vx - tw / 2, yB + bh + h * 0.01); g.lineTo(vx - cw / 2 - 1.2, yB + bh + h * 0.02); g.moveTo(vx + tw / 2, yB + bh + h * 0.01); g.lineTo(vx + cw / 2 + 1.2, yB + bh + h * 0.02); g.stroke();
    vt(vx, yB + bh + h * 0.02, yC, cw / 2 + 1.2);
    const rc = (vx2 - vx) / 2; g.beginPath(); g.arc(vx + rc, yC, rc + cw / 2 + 1.2, Math.PI, 0, true); g.stroke(); g.beginPath(); g.arc(vx + rc, yC, Math.max(1, rc - cw / 2 - 1.2), Math.PI, 0, true); g.stroke();
    vt(vx2, yRc + oy(rrx, rry, cw / 2 + 1.2), yC, cw / 2 + 1.2); eb(vx2, yRc, rrx, rry, tw2 / 2);
    vt(vx2, yTop + h * 0.03, yRc - oy(rrx, rry, tw2 / 2), tw2 / 2);
    // etched timing marks
    g.strokeStyle = TH.pick('rgba(255,203,131,.95)', 'rgba(163,93,0,.95)'); g.lineWidth = 1.6;
    [G.yU, G.yL].forEach((y) => { g.beginPath(); g.moveTo(vx - tw / 2 - 5, y); g.lineTo(vx + tw / 2 + 5, y); g.stroke(); });
    g.lineWidth = 1;
  }
  PX.add({
    id: 'viscosity', area: 'Physical properties & equilibria', title: 'Viscosity with an Ostwald viscometer', short: 'Relative viscosity from flow times', get aspect() { return aspect(); },
    steps: ['Clamp the clean, dry viscometer vertically in a thermostat bath and let it reach the bath temperature (about 10 min). Pipette a fixed volume (e.g. 10.0 mL) of liquid into the wide arm.',
      'With a pipette bulb on the narrow arm, suck the liquid up through the capillary until it is above the upper mark. Remove the bulb and let it flow back: start the stopwatch as the meniscus passes the upper mark and stop it at the lower mark.',
      'Repeat until the times agree within about 0.2 s, then do the same with water at the same temperature in the same viscometer.',
      'Poiseuille: $\\eta = \\dfrac{\\pi r^4 P t}{8 V l}$, and the driving pressure is $P = h\\rho g$. For the same viscometer and volume everything except ρ and t cancels: $$\\dfrac{\\eta_1}{\\eta_2} = \\dfrac{\\rho_1 t_1}{\\rho_2 t_2}\\qquad\\text{so}\\qquad \\eta = \\eta_{\\text{water}}\\times\\dfrac{\\rho\\,t}{\\rho_{\\text{water}}\\,t_{\\text{water}}}$$',
      'Densities (g mL⁻¹, 25 °C, taken as constant over this range): water 0.997, ethanol 0.785, methanol 0.787, acetone 0.785, 20 % glycerol 1.045, 40 % glycerol 1.096, 10 % sucrose 1.036. η(water) / mPa s: 1.002 (20 °C), 0.890 (25 °C), 0.797 (30 °C), 0.719 (35 °C), 0.653 (40 °C).'],
    controls: [{ id: 'liq', label: 'Liquid', type: 'select', val: 'water', opts: Object.keys(LIQ).map((k) => [k, LIQ[k].name]) }, { id: 'T', label: 'Thermostat', min: 20, max: 40, step: 5, val: 25, unit: '°C' }],
    begin: () => { const keys = Object.keys(LIQ).filter((k) => k !== 'water'); return { target: keys[Math.floor(Math.random() * keys.length)], Kv: 100 / (0.890 / 0.997) }; },
    measureLabel: 'Time the flow',
    measure(s, c, S) {
      const t = (s.Kv * etaAt(c.liq, c.T)) / LIQ[c.liq].rho + N(0.15), F = Math.max(3.5, Math.min(8, t / 24)), dur = 2.4 + F + 1.0;
      return { row: { liq: c.liq, name: LIQ[c.liq].name, T: c.T, t: Number(t.toFixed(1)) }, anim: { dur, kind: 'flow', F }, msg: later(S, dur, 'Flow time ' + t.toFixed(1) + ' s (' + LIQ[c.liq].name + ', ' + c.T + ' °C).', '', 'Timing the flow…') };
    },
    cols: [{ k: 'name', label: 'Liquid' }, { k: 'T', label: 'T / °C', dp: 0 }, { k: 't', label: 'flow time / s', dp: 1 }],
    analyse(rows, s) {
      const tgt = rows.filter((r) => r.liq === s.target), T = tgt.length ? tgt[tgt.length - 1].T : null;
      if (tgt.length < 2) return { err: 'Time your assigned liquid (' + LIQ[s.target].name + ') at least twice at the same temperature.' };
      const tw = rows.filter((r) => r.liq === 'water' && r.T === T); if (!tw.length) return { err: 'Time water at the same temperature (' + T + ' °C) as well.' };
      const mt = tgt.filter((r) => r.T === T).reduce((a, r) => a + r.t, 0) / tgt.filter((r) => r.T === T).length, mw = tw.reduce((a, r) => a + r.t, 0) / tw.length;
      const ew = etaAt('water', T), eta = (ew * LIQ[s.target].rho * mt) / (LIQ.water.rho * mw);
      return { summary: `Mean flow times at ${T} °C: ${LIQ[s.target].name} <b>${mt.toFixed(1)} s</b>, water <b>${mw.toFixed(1)} s</b>. Now calculate η from $\\eta = \\eta_{\\text{water}}\\dfrac{\\rho\\,t}{\\rho_{\\text{water}}\\,t_{\\text{water}}}$.`, meas: { eta, T },
        lines: [`mean $t$(${LIQ[s.target].name}) = ${mt.toFixed(1)} s, mean $t$(water) = ${mw.toFixed(1)} s at ${T} °C`, `$\\eta_{\\text{water}}$(${T} °C) = ${ew.toFixed(3)} mPa s`, `$\\eta = ${ew.toFixed(3)} \\times \\dfrac{${LIQ[s.target].rho} \\times ${mt.toFixed(1)}}{${LIQ.water.rho} \\times ${mw.toFixed(1)}} = ${eta.toFixed(3)}$ mPa s`] };
    },
    report: (s, a) => [{ id: 'eta', label: 'Viscosity of ' + LIQ[s.target].name + (a && a.meas ? ' at ' + a.meas.T + ' °C' : ''), unit: 'mPa s', truth: etaAt(s.target, a && a.meas ? a.meas.T : 25), dp: 3, tol: 0.04 }],
    readouts: (s) => [['Your liquid', LIQ[s.target].name], ['Reference', 'water']],
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h), ph = phone();
      bench(g, w, h, yb);
      const tx0 = w * (ph ? 0.04 : 0.14), tx1 = w * (ph ? 0.66 : 0.6), ttop = h * 0.2, ws = tank(g, w, h, tx0, tx1, ttop, yb, S.t);
      circulator(g, w, tx0 + Math.max(18, u * 0.05), ttop, ws, yb, c.T, S.t, u);
      const G = viscoGeo(w, h, u, (tx0 + tx1) / 2 - u * 0.02);
      // where the liquid is
      const an = S.anim && S.anim.kind === 'flow' ? S.anim : null, T = an ? an.t : 99, cur = S.last;
      const yAbove = G.yU - h * 0.045, sucked = G.vol(yAbove, G.yRest), vAt = (y) => G.vol(y, G.yRest);
      let yM = G.yRest, bulbOn = 0, sq = 0, watch = cur ? cur.t : 0, run = false, cap = '';
      if (an) {
        const F = an.F, t1 = 1.6, t2 = 2.0, t3 = 2.4, t4 = t3 + F;
        if (T < t1) { bulbOn = 1; sq = T < 0.35 ? ease(T / 0.35) : 1 - ease(span(T, 0.35, 0.6)); yM = G.yAtFrac(yAbove, G.yRest, 1 - ease(span(T, 0.45, t1))); cap = 'Pipette bulb on the narrow arm: liquid sucked up through the capillary past the upper mark'; watch = 0; }
        else if (T < t2) { bulbOn = 1 - span(T, t1, t2); yM = yAbove; cap = 'Bulb removed: the liquid starts to fall'; watch = 0; }
        else if (T < t3) { yM = lerp(yAbove, G.yU, span(T, t2, t3)); cap = 'Meniscus approaching the upper mark'; watch = 0; }
        else if (T < t4) { const f = span(T, t3, t4); yM = G.yAtFrac(G.yU, G.yL, f); watch = (cur ? cur.t : 0) * f; run = true; cap = 'Stopwatch running: meniscus falling from the upper to the lower mark (time-lapse; the real flow takes ' + (cur ? cur.t.toFixed(0) : '') + ' s)'; }
        else { yM = lerp(G.yL, G.yRest, ease(span(T, t4, an.dur))); cap = 'Stopped at the lower mark'; }
      }
      const yRL = G.yRc - G.rry * 0.2 + (G.rry * 0.75) * cl(vAt(yM) / sucked);
      const col = c.liq.startsWith('gly') ? '#e3ecf4' : c.liq === 'suc10' ? '#efe9d6' : '#d4e8f7';
      // stand and clamp hold the wide arm above the bath
      const sx = tx1 + u * 0.06; stand(g, sx, yb, h * 0.03, u, 1); clamp(g, sx, h * 0.17, G.vx2, G.tw2 / 2 + 0.5);
      drawVisco(g, G, yM, yRL, col, h);
      if (bulbOn > 0) { g.globalAlpha = bulbOn; g.fillStyle = '#8a2a2a'; g.fillRect(G.vx - G.tw / 2 - 1, G.yTop - h * 0.03, G.tw + 2, h * 0.035); rubberBulb(g, G.vx, G.yTop - h * 0.03, Math.max(9, u * 0.026), sq); g.globalAlpha = 1; }
      tankGlass(g, tx0, tx1, ttop, yb, ws);
      txt(g, w, 'upper mark', G.vx - G.tw / 2 - 8, G.yU + 4, 'right', .65, Math.max(9, FS(w) * 0.85));
      txt(g, w, 'lower mark', G.vx - G.tw / 2 - 8, G.yL + 4, 'right', .65, Math.max(9, FS(w) * 0.85));
      // stopwatch on the bench
      const r = Math.min(u * 0.075, h * 0.1), swx = ph ? w * 0.84 : w * 0.82; stopwatch(g, swx, yb - r * 1.1, r, watch, run, S.t);
      if (!ph) txt(g, w, 'stopwatch', swx, yb - r * 2.55, 'center', .6);
      K.caption(an ? cap : LIQ[c.liq].name + ' in the viscometer, thermostat at ' + c.T + ' °C');
      flush(S);
    },
  });

  // ================================================================ surface tension (stalagmometer, drop-number method)
  const ST = { water: { name: 'water', g: 71.97, rho: 0.997, dg: -0.155 }, ethanol: { name: 'ethanol', g: 21.97, rho: 0.785, dg: -0.083 }, methanol: { name: 'methanol', g: 22.07, rho: 0.787, dg: -0.077 }, acetone: { name: 'acetone', g: 23.0, rho: 0.785, dg: -0.112 }, chcl3: { name: 'chloroform', g: 26.7, rho: 1.479, dg: -0.130 }, hexane: { name: 'n-hexane', g: 17.9, rho: 0.655, dg: -0.102 } };
  const gamma = (l, T) => ST[l].g + ST[l].dg * (T - 25);
  PX.add({
    id: 'surface-tension', area: 'Physical properties & equilibria', title: 'Surface tension with a stalagmometer', short: 'Drop-number method, relative to water', get aspect() { return aspect(); },
    steps: ['Clamp the clean stalagmometer vertically. Raise a beaker of the liquid (on a lab jack) until the flat tip dips in, and suck the liquid up with a pipette bulb above the upper mark. Close the screw clip on the rubber tube and lower the beaker.',
      'Open the clip just enough for the drops to form slowly (no faster than about 20 drops per minute, so each drop reaches its full size). Count the drops while the meniscus falls from the upper to the lower mark, estimating the fraction of the last drop.',
      'Repeat for concordant counts, then do the same with water, the reference, at the same temperature.',
      'A drop falls when its weight overcomes the surface tension holding it round the tip (Tate’s law: $mg \\propto 2\\pi r\\gamma$). The same volume $V$ gives $n$ drops, each of mass $\\dfrac{\\rho V}{n}$, so $\\gamma \\propto \\dfrac{\\rho}{n}$ and $$\\dfrac{\\gamma_1}{\\gamma_2} = \\dfrac{\\rho_1 n_2}{\\rho_2 n_1}\\qquad \\gamma = \\gamma_{\\text{water}}\\times\\dfrac{n_{\\text{water}}\\,\\rho}{n\\,\\rho_{\\text{water}}}$$',
      'γ(water) / mN m⁻¹: 72.75 (20 °C), 71.97 (25 °C), 71.20 (30 °C). Densities (g mL⁻¹, taken as constant): water 0.997, ethanol 0.785, methanol 0.787, acetone 0.785, chloroform 1.479, n-hexane 0.655.'],
    controls: [{ id: 'liq', label: 'Liquid', type: 'select', val: 'water', opts: Object.keys(ST).map((k) => [k, ST[k].name]) }, { id: 'T', label: 'Temperature', min: 20, max: 35, step: 5, val: 25, unit: '°C' }],
    begin: () => { const keys = Object.keys(ST).filter((k) => k !== 'water'); return { target: keys[Math.floor(Math.random() * keys.length)], n0: 28.4 }; },
    measureLabel: 'Count the drops',
    measure(s, c, S) {
      const n = s.n0 * (ST[c.liq].rho / 0.997) * (71.97 / gamma(c.liq, c.T)) + N(0.25);   /* Tate: n ∝ ρ/γ */
      const D = Math.max(4.5, Math.min(9, n * 0.16)), dur = 2.3 + D + 0.8;
      return { row: { liq: c.liq, name: ST[c.liq].name, T: c.T, n: Number(n.toFixed(1)) }, anim: { dur, kind: 'drops', n, D }, msg: later(S, dur, 'Counted ' + n.toFixed(1) + ' drops.', '', 'Counting the drops…') };
    },
    cols: [{ k: 'name', label: 'Liquid' }, { k: 'T', label: 'T / °C', dp: 0 }, { k: 'n', label: 'number of drops', dp: 1 }],
    analyse(rows, s) {
      const tg = rows.filter((r) => r.liq === s.target); if (!tg.length) return { err: 'Count the drops for your liquid (' + ST[s.target].name + ').' };
      const T = tg[tg.length - 1].T, tw = rows.filter((r) => r.liq === 'water' && r.T === T); if (!tw.length) return { err: 'Count water at the same temperature too.' };
      const n = tg.filter((r) => r.T === T).reduce((a, r) => a + r.n, 0) / tg.filter((r) => r.T === T).length, nw = tw.reduce((a, r) => a + r.n, 0) / tw.length;
      const gw = gamma('water', T), gx = (gw * nw * ST[s.target].rho) / (n * ST.water.rho);
      return { summary: `Mean drop numbers at ${T} °C: ${ST[s.target].name} <b>${n.toFixed(1)}</b>, water <b>${nw.toFixed(1)}</b>. Now calculate γ from $\\gamma = \\gamma_{\\text{water}}\\dfrac{n_{\\text{water}}\\,\\rho}{n\\,\\rho_{\\text{water}}}$.`, meas: { T },
        lines: [`$n$(${ST[s.target].name}) = ${n.toFixed(1)}, $n$(water) = ${nw.toFixed(1)}`, `$\\gamma_{\\text{water}}$(${T} °C) = ${gw.toFixed(2)} mN m⁻¹`, `$\\gamma = ${gw.toFixed(2)} \\times \\dfrac{${nw.toFixed(1)} \\times ${ST[s.target].rho}}{${n.toFixed(1)} \\times ${ST.water.rho}} = ${gx.toFixed(1)}$ mN m⁻¹`] };
    },
    report: (s, a) => [{ id: 'g', label: 'Surface tension of ' + ST[s.target].name, unit: 'mN m⁻¹', truth: gamma(s.target, a && a.meas ? a.meas.T : 25), dp: 1, tol: 0.05 }],
    readouts: (s) => [['Your liquid', ST[s.target].name], ['Reference', 'water']],
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h), x = w * 0.42;
      bench(g, w, h, yb);
      const an = S.anim && S.anim.kind === 'drops' ? S.anim : null, T = an ? an.t : 99;
      const yTop = h * 0.1, tw = Math.max(4, u * 0.011), yB = h * 0.33, bh = h * 0.1, brx = Math.max(10, u * 0.032), yU = yB - bh - h * 0.03, yL = yB + bh + h * 0.025, tipY = h * 0.6, cw = Math.max(2.4, u * 0.006), tipW = Math.max(7, u * 0.022);
      const col = c.liq === 'chcl3' ? '#e9edf5' : '#cfe6f5';
      // the meniscus by volume (slow in the wide bulb), the jack height, the drops
      const wid = (y) => { if (y < yB - bh || y > yB + bh) return tw; const q = (y - yB) / bh; return Math.max(tw, 2 * brx * Math.sqrt(1 - q * q)); };
      const vol = (a, b) => { let v = 0; const n = 50, d = (b - a) / n; for (let i = 0; i < n; i++) { const ww = wid(a + (i + 0.5) * d); v += ww * ww * d; } return v; };
      const yAt = (a, b, f) => { const tot = vol(a, b); let lo = a, hi = b; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (vol(a, m) < f * tot) lo = m; else hi = m; } return (lo + hi) / 2; };
      const yAbove = yU - h * 0.035, yEmpty = yL + h * 0.03;
      let yM = yEmpty, jack = 0, bulb = 0, sq = 0, count = S.last && S.last.liq === c.liq ? S.last.n.toFixed(1) : '0', dropK = -1, phase = 0, period = 1, cap = '';
      if (an) {
        const D = an.D, c0 = 2.3, c1 = c0 + D;
        jack = T < 0.5 ? ease(T / 0.5) : T < 1.6 ? 1 : 1 - ease(span(T, 1.6, 2.0));
        bulb = T < 1.6 ? 1 : 1 - span(T, 1.6, 1.9); sq = T < 0.7 ? ease(span(T, 0.45, 0.7)) : 1 - ease(span(T, 0.7, 0.95));
        if (T < 0.75) { yM = tipY; cap = 'Beaker raised on the lab jack until the tip dips into the liquid'; }
        else if (T < 1.6) { yM = lerp(tipY, yAbove, ease(span(T, 0.75, 1.55))); cap = 'Liquid sucked up past the upper mark; screw clip closed'; }
        else if (T < c0) { yM = lerp(yAbove, yU, span(T, 1.9, c0)); cap = 'Clip opened a little: drops form slowly at the flat tip'; }
        else if (T < c1) { yM = yAt(yU, yL, span(T, c0, c1)); cap = 'Counting drops while the meniscus falls from the upper to the lower mark (time-lapse)'; }
        else { yM = lerp(yL, yEmpty, span(T, c1, an.dur)); cap = 'Lower mark reached: estimate the fraction of the last drop'; }
        period = D / an.n;
        if (T > 1.9) { const tt = T - 1.9; dropK = Math.floor(tt / period); phase = (tt / period) % 1; }
        if (T >= c0 && T < c1) count = String(Math.floor(an.n * span(T, c0, c1))); else if (T < c0) count = '0'; else count = an.n.toFixed(1);
        if (T >= c1) dropK = -1;
      }
      // lab jack + beaker
      const bkw = u * 0.13, bkh = h * 0.17, platLow = yb - h * 0.06, platHigh = tipY - h * 0.03 + bkh * 0.45, plat = lerp(platLow, platHigh, jack), jw = bkw * 1.25;
      g.strokeStyle = TH.metal; g.lineWidth = 2; g.beginPath(); g.moveTo(x - jw / 2, yb - 3); g.lineTo(x + jw / 2, plat + 3); g.moveTo(x + jw / 2, yb - 3); g.lineTo(x - jw / 2, plat + 3); g.stroke(); g.lineWidth = 1;
      g.fillStyle = TH.stand; g.fillRect(x - jw / 2 - 3, plat, jw + 6, 4); g.fillRect(x - jw / 2 - 3, yb - 4, jw + 6, 4);
      const sx = x - u * 0.16; stand(g, sx, yb, h * 0.02, u, -1);
      clamp(g, sx, yTop + h * 0.035, x, tw / 2 + 0.5); clamp(g, sx, (yL + tipY) / 2, x, cw / 2 + 1.5);
      const splash = an && dropK >= 0 ? phase : -1;
      beaker(g, x, plat, bkw, bkh, col, 0.45 + (an ? 0.02 * span(T, 1.9, an.dur) : 0), { alpha: .7, inside: (ly) => { if (splash >= 0 && splash < 0.35 && dropK > 0) { const rr = 3 + splash * 30; g.strokeStyle = TH.hi(.6 * (1 - splash / 0.35)); g.beginPath(); g.ellipse(x, ly + 1, rr, rr * 0.25, 0, 0, 6.283); g.stroke(); } } });
      // liquid in the stalagmometer
      g.fillStyle = K.rgba(col, .88);
      if (yM < yB - bh) g.fillRect(x - tw / 2, yM, tw, yB - bh - yM + 1);
      if (yM < yB + bh) { g.save(); g.beginPath(); g.ellipse(x, yB, brx - 1, bh - 1, 0, 0, 6.283); g.clip(); g.fillRect(x - brx, Math.max(yM, yB - bh), 2 * brx, yB + bh - Math.max(yM, yB - bh) + 1); g.restore(); }
      if (yM < tipY) g.fillRect(x - cw / 2, Math.max(yM, yB + bh - 2), cw, tipY - Math.max(yM, yB + bh - 2));
      g.strokeStyle = TH.line(.85); g.lineWidth = 1.2; const mw2 = wid(yM) / 2; if (yM < tipY) { g.beginPath(); g.moveTo(x - mw2, yM - 1); g.quadraticCurveTo(x, yM + 2, x + mw2, yM - 1); g.stroke(); }
      // glass: tube, bulb, capillary, flat ground tip
      glassLine(g, .62, 1.3);
      const oy = bh * Math.sqrt(1 - Math.pow(tw / 2 / brx, 2)), d = Math.asin(tw / 2 / brx);
      g.beginPath(); g.moveTo(x - tw / 2, yTop); g.lineTo(x - tw / 2, yB - oy); g.moveTo(x + tw / 2, yTop); g.lineTo(x + tw / 2, yB - oy); g.stroke();
      g.beginPath(); g.ellipse(x, yB, brx, bh, 0, -Math.PI / 2 + d, Math.PI / 2 - d); g.stroke(); g.beginPath(); g.ellipse(x, yB, brx, bh, 0, Math.PI / 2 + d, Math.PI * 1.5 - d); g.stroke();
      g.beginPath(); g.moveTo(x - tw / 2, yB + oy); g.lineTo(x - cw / 2 - 1.5, yB + bh + h * 0.015); g.lineTo(x - cw / 2 - 1.5, tipY - h * 0.02); g.lineTo(x - tipW / 2, tipY - h * 0.008); g.lineTo(x - tipW / 2, tipY); g.lineTo(x + tipW / 2, tipY); g.lineTo(x + tipW / 2, tipY - h * 0.008); g.lineTo(x + cw / 2 + 1.5, tipY - h * 0.02); g.lineTo(x + cw / 2 + 1.5, yB + bh + h * 0.015); g.lineTo(x + tw / 2, yB + oy); g.stroke();
      g.strokeStyle = TH.pick('rgba(255,203,131,.95)', 'rgba(163,93,0,.95)'); g.lineWidth = 1.6; [yU, yL].forEach((y) => { g.beginPath(); g.moveTo(x - tw / 2 - 5, y); g.lineTo(x + tw / 2 + 5, y); g.stroke(); }); g.lineWidth = 1;
      // rubber tube with screw clip (controls the drip rate); bulb on top while filling
      g.fillStyle = '#7a2a2a'; g.fillRect(x - tw / 2 - 1.5, yTop - h * 0.05, tw + 3, h * 0.055);
      g.fillStyle = TH.metal; g.fillRect(x - tw * 1.4, yTop - h * 0.03, tw * 2.8, 3); g.fillRect(x + tw * 1.2, yTop - h * 0.045, 3, h * 0.03);
      if (bulb > 0) { g.globalAlpha = bulb; rubberBulb(g, x, yTop - h * 0.05, Math.max(9, u * 0.026), sq); g.globalAlpha = 1; }
      // drops: a pendant drop grows at the tip, necks and falls; size depends on γ/ρ (more drops = smaller drops)
      if (an && dropK >= 0) {
        const rmax = Math.max(3, u * 0.012) * Math.cbrt(28.4 / an.n);
        if (phase < 0.85) { const r = rmax * Math.cbrt(phase / 0.85), neck = phase > 0.65 ? (phase - 0.65) * rmax * 2 : 0; g.fillStyle = K.rgba(col, .92); g.beginPath(); g.ellipse(x, tipY + r * 0.95 + neck, Math.max(tipW / 2 * 0.9, r), r + neck * 0.3, 0, 0, 6.283); g.fill(); g.strokeStyle = TH.line(.5); g.stroke(); }
        const surf = plat - bkh * 0.47, fall = (k) => { const tt = (phase + (dropK - k)) * period - 0.85 * period; return tt > 0 ? tipY + rmax + 0.5 * 9.8 * 400 * tt * tt * (h / 400) : null; };
        for (let k = dropK; k >= Math.max(0, dropK - 4); k--) { const y = fall(k); if (y != null && y < surf) { g.fillStyle = K.rgba(col, .92); g.beginPath(); g.arc(x, y, rmax, 0, 6.283); g.fill(); g.strokeStyle = TH.line(.5); g.stroke(); } }
      }
      K.display(g, w, count + ' drops', w - Math.min(w * 0.3, 190) - 12, 12, Math.min(w * 0.3, 190));
      txt(g, w, 'upper mark', x + brx + 8, yU + 4, 'left', .65, Math.max(9, FS(w) * 0.85)); txt(g, w, 'lower mark', x + brx + 8, yL + 4, 'left', .65, Math.max(9, FS(w) * 0.85));
      K.caption(an ? cap : ST[c.liq].name + ', ' + c.T + ' °C');
      flush(S);
    },
  });

  // ================================================================ solubility product of potassium hydrogen tartrate
  const KSP_KHT = 1.10e-3, DH_KHT = 50000;
  let kspF = 1;   /* this sample's factor (a different batch of KHTa / water each time) */
  const kspAt = (T) => KSP_KHT * kspF * Math.exp((-DH_KHT / 8.314) * (1 / (T + 273.15) - 1 / T0));
  const solub = (T, cK) => { const k = kspAt(T); return (-cK + Math.sqrt(cK * cK + 4 * k)) / 2; };
  PX.add({
    id: 'ksp-khta', area: 'Physical properties & equilibria', title: 'Solubility product of potassium hydrogen tartrate', short: 'Common-ion effect and temperature', get aspect() { return aspect(); },
    steps: ['$\\ce{KHC4H4O6(s) <=> K+(aq) + HC4H4O6-(aq)}$. Stir excess solid KHTa with water (or KCl solution) in a flask held in a water bath at a fixed temperature until saturated (about 30 min), then let the solid settle.',
      'Filter quickly through a dry filter paper in a funnel warmed to the same temperature, into a dry flask (otherwise solid crystallises out or dissolves).',
      'Pipette 25.00 mL of the filtrate into a conical flask, add 2 drops of phenolphthalein and titrate with 0.0500 M NaOH, swirling, to the first permanent pale pink: $\\ce{HC4H4O6- + OH- -> C4H4O6^2- + H2O}$.',
      'Solubility $s = \\dfrac{c_{\\ce{NaOH}}\\,V_{\\ce{NaOH}}}{25.00}$. With added KCl (concentration $c_K$): $K_{sp} = [\\ce{K+}][\\ce{HC4H4O6-}] = s\\,(s + c_K)$, so the common ion lowers $s$.',
      'Repeat at other temperatures. van ’t Hoff: $\\ln K_{sp} = -\\dfrac{\\Delta H_{sol}}{R}\\cdot\\dfrac{1}{T} + \\dfrac{\\Delta S_{sol}}{R}$; without KCl $K_{sp} = s^2$, so $\\ln s$ against $1/T$ has slope $-\\dfrac{\\Delta H_{sol}}{2R}$.'],
    controls: [{ id: 'k', label: 'KCl added', type: 'select', val: '0', opts: [['0', 'none (water)'], ['0.01', '0.010 M KCl'], ['0.02', '0.020 M KCl'], ['0.04', '0.040 M KCl']] }, { id: 'T', label: 'Temperature', min: 20, max: 40, step: 5, val: 25, unit: '°C' }],
    begin: () => { kspF = 1 + N(0.04); return { f: kspF }; },
    measureLabel: 'Saturate, filter and titrate',
    measure(s, c, S) { const sol = solub(c.T, +c.k), V = R((sol * 25) / 0.05 + N(0.05), 0.05); return { row: { k: +c.k, T: c.T, V: Number(V.toFixed(2)) }, anim: { dur: 10.5, kind: 'khta', V }, msg: later(S, 10.5, 'Titre: ' + V.toFixed(2) + ' mL of 0.0500 M NaOH for 25.0 mL of saturated solution.', '', 'Saturating, filtering and titrating…') }; },
    cols: [{ k: 'k', label: '[KCl] / M', dp: 3 }, { k: 'T', label: 'T / °C', dp: 0 }, { k: 'V', label: 'NaOH titre / mL', dp: 2 }],
    analyse(rows) {
      const r25 = rows.filter((r) => r.T === 25); if (!r25.length) return { err: 'Do at least one titration at 25 °C.' };
      const ksp = (r) => { const s = (0.05 * r.V) / 25; return s * (s + r.k); };
      const k25 = r25.reduce((a, r) => a + ksp(r), 0) / r25.length, Ts = [...new Set(rows.filter((r) => r.k === 0).map((r) => r.T))];
      const lines = rows.map((r) => `${r.T} °C, KCl ${r.k} M: $s = \\dfrac{0.0500 \\times ${r.V.toFixed(2)}}{25.0} = ${((0.05 * r.V) / 25).toFixed(4)}$ M, $K_{sp} = s(s + ${r.k}) = ${texEx(ksp(r), 3)}$`);
      let chart = null, dH = null;
      if (Ts.length >= 3) {
        const pts = Ts.map((T) => { const rs = rows.filter((r) => r.k === 0 && r.T === T); return [1 / (T + 273.15), Math.log(rs.reduce((a, r) => a + (0.05 * r.V) / 25, 0) / rs.length)]; }), f = L.linreg(pts.map((p) => p[0]), pts.map((p) => p[1]));
        dH = (-2 * f.m * 8.314) / 1000; lines.push(`$\\ln s$ against $1/T$: slope ${f.m.toFixed(0)} K $= -\\dfrac{\\Delta H}{2R}$, so $\\Delta H_{sol} = -2 \\times 8.314 \\times (${f.m.toFixed(0)}) = ${dH.toFixed(1)}$ kJ/mol`);
        chart = { title: 'ln s against 1/T (no KCl)', series: [{ pts, color: '#ce72f5', dots: true }, { pts: pts.map((p) => [p[0], f.m * p[0] + f.b]), color: '#7cf0b4', line: true }], xmin: Math.min(...pts.map((p) => p[0])) * 0.998, xmax: Math.max(...pts.map((p) => p[0])) * 1.002, xLabel: '1/T / K⁻¹', yLabel: 'ln (s / M)' };
      }
      return { summary: 'Mean titres: ' + [...new Set(rows.map((r) => r.T + '|' + r.k))].map((key) => { const [T, k] = key.split('|'), rr = rows.filter((r) => r.T === +T && r.k === +k); return `${T} °C, KCl ${k} M: <b>${(rr.reduce((a, r) => a + r.V, 0) / rr.length).toFixed(2)} mL</b>`; }).join('; ') + '. Calculate $s$ and $K_{sp}$' + (dH != null ? '; the plot of $\\ln s$ against $1/T$ (no KCl) has slope $-\\dfrac{\\Delta H}{2R}$, because $K_{sp} = s^2$ there.' : '. Measure at three temperatures without KCl for ΔH.'), meas: { k25, dH }, chart, lines };
    },
    report: (s, a) => [{ id: 'k', label: '$K_{sp}$ at 25 °C', unit: '× 10⁻³', truth: (KSP_KHT * s.f) / 1e-3, dp: 2, tol: 0.08 }].concat(a && a.meas && a.meas.dH != null ? [{ id: 'h', label: '$\\Delta H$ of solution', unit: 'kJ/mol', truth: DH_KHT / 1000, dp: 0, tol: 0.15 }] : []),
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h);
      bench(g, w, h, yb);
      const an = S.anim && S.anim.kind === 'khta' ? S.anim : null, T = an ? an.t : 99, Vf = an ? an.V : S.last ? S.last.V : 0, done = !!S.last;
      { const tt = an ? span(T, 6.6, 9.8) : 0, rd = an ? (T < 6.6 ? 0 : Vf * (1 - Math.pow(1 - tt, 1.6))) : done ? Vf : 0; K.display(g, w, rd.toFixed(2) + ' mL', 12, 12, Math.min(w * 0.28, 170)); }   /* drawn first: the flask may pass in front of it */
      // --- station 1: water bath (beaker of water on a stirrer hot plate) with the flask of KHTa suspension
      const bx = w * 0.17, sw = u * 0.24, sh = Math.max(15, h * 0.08), heat = c.T > 26 ? 0.25 + (c.T - 25) / 30 : 0;
      const pt = stirrer(g, bx, yb, sw, sh, { on: true, heat, speed: an && T < 2.6 ? 0.8 : 0.4 });
      const bbw = u * 0.2, bbh = h * 0.36, fw = bbw * 0.58, fh = bbh * 1.05;
      const sx = bx + sw * 0.58; stand(g, sx, yb, h * 0.1, u * 0.8, 1);
      // flask path: in the bath -> lifted -> tilted over the filter funnel -> back
      const fx = w * 0.45, funTop = h * 0.44, fhome = [bx, pt - 2];
      let fpos = fhome, fang = 0, pour = 0;
      if (an && T > 3.0 && T < 5.6) {
        const k = ease(span(T, 3.0, 3.6)) * (1 - ease(span(T, 4.95, 5.6))), aP = 1.9, mouth = [fx - u * 0.01, funTop - h * 0.035], tgt = [mouth[0] - fh * Math.sin(aP), mouth[1] + fh * Math.cos(aP)];
        fpos = [lerp(fhome[0], tgt[0], k), lerp(fhome[1], tgt[1], k) - Math.sin(Math.PI * k) * h * 0.05]; fang = aP * ease(span(T, 3.45, 4.0)) * (1 - ease(span(T, 4.75, 5.15))); pour = T > 3.95 && T < 4.8 ? 1 : 0;
      }
      const stirring = !an || T < 2.6, settle = an ? span(T, 2.6, 3.0) : 0;
      const bathCol = '#a8d0f0';
      beaker(g, bx, pt, bbw, bbh, bathCol, 0.72, { alpha: 0.35 });
      const fP = place(conicalPoly(fw, fh), fpos[0], fpos[1], fang);
      const fin = vessel(g, fP);
      const swirlT = stirring ? Math.sin(S.t * 6) * 0.06 : 0;
      liquid(g, fP, 0.32 - (an ? 0.12 * span(T, 3.95, 4.8) : 0), K.rgba('#eef3f8', .75), swirlT);
      // undissolved KHTa: stirred up while stirring, settled at the bottom afterwards
      g.save(); polyPath(g, fP); g.clip();
      const ca = Math.cos(fang), sa = Math.sin(fang);
      for (let i = 0; i < 30; i++) {
        const lx = (rnd(i, 1) - 0.5) * fw * 0.75, ly0 = -fh * 0.06 - rnd(i, 2) * fh * 0.22, ly1 = -2 - rnd(i, 3) * fh * 0.04;
        const sw2 = stirring ? Math.sin(S.t * 5 + i) * fw * 0.08 : 0, ly = lerp(stirring ? ly0 : ly0, ly1, stirring ? 0 : (an ? settle : 1)), lxx = lx * (stirring ? 1 : 0.8) + sw2;
        g.fillStyle = '#ffffff'; g.fillRect(fpos[0] + lxx * ca - ly * sa - 1.5, fpos[1] + lxx * sa + ly * ca - 1.5, 3, 3);
      }
      g.restore();
      if (fang < 0.05) stirBar(g, fpos[0], fpos[1] - 2, fw * 0.35, S.t * 12);
      fin();
      if (fang < 0.05) clamp(g, sx, fpos[1] - fh * 0.85, fpos[0], fw * 0.16);
      if (pour) { const m = [(fP[0][0] + fP[fP.length - 1][0]) / 2, (fP[0][1] + fP[fP.length - 1][1]) / 2], wob = Math.sin(S.t * 30) * 0.8; g.strokeStyle = 'rgba(220,236,250,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(m[0], m[1]); g.quadraticCurveTo(m[0] + 3, m[1] + 8, fx + wob, funTop + h * 0.04); g.stroke(); g.lineWidth = 1; }
      thermo(g, bx - bbw * 0.32, pt - bbh * 1.15, pt - bbh * 0.1, c.T, 0, 100, Math.max(5, u * 0.012));
      txt(g, w, c.T + ' °C', bx - bbw * 0.32, pt - bbh * 1.15 - 5, 'center', .8);
      // --- station 2: filter funnel with a folded paper over a dry conical flask
      const rfw = u * 0.11, rfh = h * 0.22, rP = place(conicalPoly(rfw, rfh), fx, yb), rfin = vessel(g, rP);
      const filt = an ? 0.3 * span(T, 4.0, 5.4) * (1 - 0.55 * span(T, 5.8, 6.4)) : done ? 0.15 : 0;
      liquid(g, rP, filt, K.rgba('#eef3f8', .7));
      rfin();
      const fnw = u * 0.09, fnh = h * 0.1, fnY = funTop;
      g.fillStyle = TH.tint(.08); g.beginPath(); g.moveTo(fx - fnw / 2, fnY); g.lineTo(fx + fnw / 2, fnY); g.lineTo(fx + 2.5, fnY + fnh); g.lineTo(fx + 2.5, yb - rfh * 0.75); g.lineTo(fx - 2.5, yb - rfh * 0.75); g.lineTo(fx - 2.5, fnY + fnh); g.closePath(); g.fill(); glassLine(g, .6, 1.4); g.stroke();
      g.fillStyle = 'rgba(250,250,250,.92)'; g.beginPath(); g.moveTo(fx - fnw * 0.42, fnY + 2); g.lineTo(fx + fnw * 0.42, fnY + 2); g.lineTo(fx, fnY + fnh * 0.95); g.closePath(); g.fill(); g.strokeStyle = 'rgba(150,150,160,.6)'; g.stroke();
      if (an && T > 4.0 && T < 5.5) { const ph = (S.t * 3) % 1; drop(g, fx, lerp(fnY + fnh + 6, yb - rfh * 0.3, ph * ph), 2, '#dcecf8'); }
      // --- station 3: burette on its stand over a conical flask on a white tile
      const tx = w * 0.78, btop = h * 0.04, y50 = h * 0.5, bw = Math.max(7, u * 0.02);
      stand(g, tx - u * 0.07, yb, h * 0.03, u * 0.8, -1); clamp(g, tx - u * 0.07, btop + h * 0.08, tx, bw / 2 + 0.5);
      let read = done ? Vf : 0, open = false, titr = 0;
      if (an) { titr = span(T, 6.6, 9.8); read = Vf * (1 - Math.pow(1 - titr, 1.6)); open = T > 6.6 && T < 9.8; if (T < 6.6) read = 0; }
      const tipY = burette(g, w, tx, btop, y50, bw, read, open, '#e6f0fa');
      const tY = tile(g, tx, yb, u * 0.16), tfw = u * 0.12, tfh = h * 0.26;
      const swirl = an && T > 6.6 && T < 9.9 ? 1 : 0, sa2 = swirl ? Math.sin(S.t * 9) * 0.045 : 0, off = an ? (T < 6.3 ? u * 0.13 : lerp(u * 0.13, 0, ease(span(T, 6.3, 6.6)))) : 0, sdx = (swirl ? Math.cos(S.t * 9) * tfw * 0.06 : 0) + off;
      const tP = place(conicalPoly(tfw, tfh), tx + sdx, tY, sa2), tfin = vessel(g, tP);
      const aliq = an ? (T < 6.1 ? (T < 5.9 ? 0 : span(T, 5.9, 6.1)) : 1) : done ? 1 : 0;
      const endPink = an ? span(T, 9.6, 9.9) : done ? 1 : 0;
      const baseCol = C.absMix('#eef3f8', '#f39bc4', 0.55 * endPink);
      const Lq = liquid(g, tP, 0.22 * aliq + 0.02 * titr, K.rgba(baseCol, .8), swirl ? -sa2 * 1.5 : 0);
      if (Lq && swirl) {   /* local pink where each NaOH drop lands, swirled away (lasts longer near the end point) */
        const ph = (S.t * 2.2) % 1, life = lerp(0.35, 0.9, titr), a = ph < life ? (1 - ph / life) * 0.8 : 0;
        if (a > 0) { g.save(); polyPath(g, Lq); g.clip(); const gx = tx + sdx + Math.sin(S.t * 9) * tfw * 0.15, gy = Lq.surf.length ? Lq.surf[0][1] + 4 : tY - tfh * 0.15, rg = g.createRadialGradient(gx, gy, 0, gx, gy, tfw * 0.35); rg.addColorStop(0, 'rgba(236,72,153,' + a + ')'); rg.addColorStop(1, 'rgba(236,72,153,0)'); g.fillStyle = rg; g.fillRect(tx - tfw, tY - tfh, tfw * 2, tfh); g.restore(); }
      }
      tfin();
      if (open) { const ph = (S.t * 2.2) % 1; drop(g, tx, lerp(tipY + 3, tY - tfh * 0.2, ph * ph), 2.2, '#dcecf8'); }
      // --- the 25.00 mL pipette moves the filtrate aliquot to the titration flask
      if (an && T > 5.0 && T < 6.3) {
        const k = ease(span(T, 5.35, 5.85)), pl = h * 0.4, ptip = lerp(yb - rfh * 0.1, tY - tfh * 0.55, k) - Math.sin(Math.PI * k) * h * 0.08, ppx = lerp(fx + rfw * 0.02, tx + sdx, k);
        const fillP = T < 5.35 ? span(T, 5.0, 5.3) : 1 - span(T, 5.9, 6.2);
        pipette(g, ppx, ptip, pl, Math.max(4, u * 0.011), fillP, '#eef3f8', T < 5.1 ? 1 : 0);
      }
      let cap = 'Saturated KHTa' + (+c.k ? ' in ' + c.k + ' M KCl' : ' in water') + ' with excess solid, stirred in the bath at ' + c.T + ' °C';
      if (an) cap = T < 2.6 ? 'Stirring excess KHTa at ' + c.T + ' °C until saturated (about 30 min, time-lapse)' : T < 3.0 ? 'Stirrer off: the excess solid settles' : T < 5.6 ? 'Decanting the clear solution through a dry, warmed filter paper' : T < 6.4 ? 'Pipetting 25.00 mL of filtrate; 2 drops of phenolphthalein' : T < 9.8 ? 'Titrating with 0.0500 M NaOH, swirling: the pink flash fades more slowly near the end point' : 'End point: first permanent pale pink';
      K.caption(cap);
      flush(S);
    },
  });

  // ================================================================ critical micelle concentration of SDS (conductometric)
  PX.add({
    id: 'cmc', area: 'Physical properties & equilibria', title: 'Critical micelle concentration of SDS', short: 'Conductivity against concentration: find the break', get aspect() { return aspect(); },
    steps: ['Make SDS (sodium dodecyl sulfate) solutions from about 1 to 20 mM by diluting a stock. Measure the conductivity of each in a jacketed beaker kept at the set temperature by circulating thermostat water.',
      'Stir slowly (SDS foams, and bubbles on the cell plates give low readings); rinse the dip cell with the next solution and wait for a steady value.',
      'Below the CMC each SDS adds a Na⁺ and a DS⁻ ion. Above it, new surfactant goes into micelles: the large micelle moves slowly and binds many Na⁺ counter-ions, so κ rises much more slowly.',
      'Plot κ against $c$: two straight lines, $\\kappa = S_1 c + b_1$ below and $\\kappa = S_2 c + b_2$ above. The CMC is where they cross: $c_{\\text{CMC}} = \\dfrac{b_2 - b_1}{S_1 - S_2}$.',
      'The ratio of the slopes, $\\dfrac{S_2}{S_1}$, estimates the fraction of counter-ions that stay free, $1 - \\beta$.'],
    controls: [{ id: 'c', label: 'SDS concentration', min: 1, max: 20, step: 0.5, val: 2, unit: 'mM', dp: 1 }, { id: 'T', label: 'Temperature', min: 15, max: 40, step: 5, val: 25, unit: '°C' }],
    begin: () => ({ cmc25: 8.2 * (1 + N(0.02)), s1: 72, s2: 28 }),
    cmc: (s, T) => s.cmc25 * (1 + 0.0006 * (T - 25) * (T - 25)),
    kap: (s, c, T) => { const cm = PX.byId.cmc.cmc(s, T), f = 1 + 0.021 * (T - 25); return (2 + (c < cm ? s.s1 * c : s.s1 * cm + s.s2 * (c - cm))) * f; },
    measure(s, c) { const k = this.kap(s, c.c, c.T) * (1 + N(0.004)); return { row: { c: c.c, T: c.T, k: Number(k.toFixed(1)) }, anim: { dur: 4.4, kind: 'cond' } }; },
    cols: [{ k: 'c', label: 'c / mM', dp: 1 }, { k: 'T', label: 'T / °C', dp: 0 }, { k: 'k', label: 'κ / µS cm⁻¹', dp: 1 }],
    sortRows: (a, b) => a.c - b.c,
    analyse(rows) {
      const cnt = {}; rows.forEach((x) => (cnt[x.T] = (cnt[x.T] || 0) + 1)); const T = rows.length ? +Object.keys(cnt).sort((p, q) => cnt[q] - cnt[p])[0] : 25, r = rows.filter((x) => x.T === T).sort((a, b) => a.c - b.c);
      if (r.length < 8) return { err: 'Measure at least 8 concentrations (at the same temperature), spread over 1–20 mM.' };
      const f = PX.twoLines(r.map((x) => x.c), r.map((x) => x.k));
      if (f && (f.f2.m / f.f1.m > 0.8 || r.filter((x) => x.c < f.x).length < 3 || r.filter((x) => x.c > f.x).length < 3)) return { err: 'No clear break in your data yet: you need at least 3 points well below and 3 well above the change of slope. Spread your concentrations over 1–20 mM.' };
      if (!f) return { err: 'Could not find two straight lines. Add more points on both sides of the break.' };
      const xm = 21;
      return { summary: `Two straight lines through your points (${T} °C), with $c$ in mM: below the break <b>κ = ${f.f1.m.toFixed(2)} c + ${f.f1.b.toFixed(1)}</b>; above it <b>κ = ${f.f2.m.toFixed(2)} c + ${f.f2.b.toFixed(1)}</b>. The CMC is where they cross.`, meas: { cmc: f.x, T },
        chart: { title: 'κ against [SDS]', series: [{ pts: [[0, f.f1.b], [f.x, f.f1.m * f.x + f.f1.b]], color: '#7cf0b4', line: true }, { pts: [[f.x, f.f2.m * f.x + f.f2.b], [xm, f.f2.m * xm + f.f2.b]], color: '#7cf0b4', line: true }, { pts: r.map((x) => [x.c, x.k]), color: '#ce72f5', dots: true }], xmin: 0, xmax: xm, xLabel: '[SDS] / mM', yLabel: 'κ / µS cm⁻¹' },
        lines: [`below the CMC: $\\kappa = ${f.f1.m.toFixed(1)}\\,c + ${f.f1.b.toFixed(1)}$`, `above the CMC: $\\kappa = ${f.f2.m.toFixed(1)}\\,c + ${f.f2.b.toFixed(1)}$`, `the lines cross at $c = \\dfrac{${f.f2.b.toFixed(1)} - ${f.f1.b.toFixed(1)}}{${f.f1.m.toFixed(1)} - ${f.f2.m.toFixed(1)}} = ${f.x.toFixed(2)}$ mM = CMC`, `degree of counter-ion binding $\\beta \\approx 1 - \\dfrac{S_2}{S_1} = ${(1 - f.f2.m / f.f1.m).toFixed(2)}$`] };
    },
    report: (s, a) => [{ id: 'cmc', label: 'CMC of SDS' + (a && a.meas ? ' at ' + a.meas.T + ' °C' : ''), unit: 'mM', truth: PX.byId.cmc.cmc(s, a && a.meas ? a.meas.T : 25), dp: 2, tol: 0.06 }],
    draw(g, w, h, s, c, S) {
      const cur = S.last && S.last.c === c.c && S.last.T === c.T ? S.last.k : null;
      /* micelles are not visible in a real cell: no hint where the CMC is (the foam grows with c, as it does in the lab) */
      condScene(g, w, h, S, { col: '#dbeaf3', label: c.c.toFixed(1) + ' mM SDS', value: cur, dp: 1, T: c.T, jacket: true, foam: 0.4 + 0.6 * (c.c / 20) });
      if (!S.anim) K.caption(c.c.toFixed(1) + ' mM SDS in the jacketed cell at ' + c.T + ' °C' + (cur == null ? ': press Take a reading' : ''));
    },
  });

  // ================================================================ phenol-water mutual solubility
  // miscibility temperature (C) against wt % phenol, from literature data; UCST 66.8 C near 34 %
  const BIN = [[8.4, 20], [9.2, 30], [10.0, 40], [11.8, 50], [14.0, 56], [16.8, 60], [22, 64], [28, 66.2], [34, 66.8], [40, 66.4], [44, 66], [50, 64], [55, 60], [59, 56], [62.6, 50], [66, 40], [69, 30], [72, 20]];
  const tMis = (w) => (w < 8.4 || w > 72 ? null : PX.interp(BIN, w));
  PX.add({
    id: 'phenol-water', area: 'Physical properties & equilibria', title: 'Phenol–water phase diagram', short: 'Miscibility temperatures and the critical solution temperature', get aspect() { return aspect(); },
    steps: ['Weigh phenol into a boiling tube and add water to give a known weight %. (Phenol is corrosive and toxic: gloves, fume cupboard, no skin contact.) Fit a cork carrying a thermometer and a ring (loop) stirrer, and clamp the tube in a beaker water bath.',
      'Heat the bath slowly while moving the stirrer up and down all the time. The milky (turbid) mixture becomes clear when it turns into one phase: note the temperature at which the turbidity just disappears.',
      'Raise the tube out of the bath and let it cool, still stirring. Note the temperature at which the turbidity just reappears. Take the mean as the miscibility temperature, $T_m = \\dfrac{T_{\\text{clear}} + T_{\\text{turbid}}}{2}$.',
      'Repeat for about 10 compositions from 10 to 70 %. Plot $T_m$ against composition: the maximum is the upper critical solution temperature (UCST). For this two-component system at constant pressure the phase rule gives $F = C - P + 1 = 1$ in the two-phase region.'],
    controls: [{ id: 'w', label: 'Phenol in the mixture', min: 5, max: 80, step: 2.5, val: 30, unit: '% w/w', dp: 1 }],
    begin: () => ({ dT: N(0.3) }),
    measureLabel: 'Heat, then cool',
    measure(s, c, S) {
      const tm = tMis(c.w);
      if (tm == null) return { msg: 'At ' + c.w + ' % the mixture is one clear phase at every temperature from room temperature up: phenol and water are fully miscible at this composition. Try between about 10 and 70 %.', kind: 'warn' };
      const t1 = tm + s.dT + 0.4 + N(0.15), t2 = tm + s.dT - 0.4 + N(0.15);
      return { row: { w: c.w, t1: Number(t1.toFixed(1)), t2: Number(t2.toFixed(1)), t: Number(((t1 + t2) / 2).toFixed(1)) }, anim: { dur: 8, kind: 'heat', tm, t1, t2 }, msg: later(S, 8, 'Clear at ' + t1.toFixed(1) + ' °C on heating; turbid again at ' + t2.toFixed(1) + ' °C on cooling.', '', 'Heating slowly with stirring…') };
    },
    cols: [{ k: 'w', label: 'phenol / % w/w', dp: 1 }, { k: 't1', label: 'clears at / °C', dp: 1 }, { k: 't2', label: 'turbid at / °C', dp: 1 }, { k: 't', label: 'mean / °C', dp: 1 }],
    sortRows: (a, b) => a.w - b.w,
    analyse(rows) {
      if (rows.length < 7) return { err: 'Measure at least 7 compositions spread across 10–70 %.' };
      const r = rows.slice().sort((a, b) => a.w - b.w), top = r.reduce((a, b) => (b.t > a.t ? b : a));
      // fit a parabola through the points near the top for the maximum
      const near = r.filter((x) => x.t > top.t - 4); let ucst = top.t, wc = top.w;
      if (near.length >= 3) { const X = near.map((x) => [1, x.w, x.w * x.w]), b = L.ols(X, near.map((x) => x.t)); if (b && b[2] < 0) { wc = -b[1] / (2 * b[2]); ucst = b[0] + b[1] * wc + b[2] * wc * wc; } }
      return { summary: 'Your phase diagram is plotted. Read the highest point of the curve: its temperature is the UCST and its composition is the critical composition.', meas: { ucst, wc },
        chart: { title: 'Phase diagram: temperature against composition', series: [{ pts: r.map((x) => [x.w, x.t]), color: '#ce72f5', dots: true, line: true }], xmin: 0, xmax: 80, ymin: 10, ymax: 75, xLabel: 'phenol / % w/w', yLabel: 'T / °C' },
        lines: ['Inside the curve (below it): two liquid layers (one rich in water, one rich in phenol). Outside: one phase.', `parabola through the top points, $T = a + bw + cw^2$, has its maximum at $w = -\\dfrac{b}{2c} = ${wc.toFixed(1)}$ % phenol, $T = ${ucst.toFixed(1)}$ °C`, 'Above the UCST phenol and water mix in all proportions.'] };
    },
    report: (s) => [{ id: 'u', label: 'Critical solution temperature', unit: '°C', truth: 66.8 + s.dT, dp: 1, abs: true, tol: 1.5 }, { id: 'w', label: 'Critical composition', unit: '% phenol', truth: 34, dp: 0, abs: true, tol: 5 }],
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h), tm = tMis(c.w), an = S.anim && S.anim.kind === 'heat' ? S.anim : null, T = an ? an.t : 99;
      bench(g, w, h, yb);
      // temperature programme: slow heating (slower near the transition), tube lifted out, cooling with stirring, tube back
      let Tt = 25, lift = 0, heat = 0, stir = !!an, cap = '';
      if (an) {
        const hi = an.t1 + 1.5, lo = an.t2 - 1.5, st = Math.min(25, lo - 2);
        if (T < 3.6) { const k = span(T, 0.2, 3.6); Tt = lerp(st, hi, 1 - Math.pow(1 - k, 2)); heat = 1; cap = 'Heating the bath slowly, stirring all the time'; }
        else if (T < 4.2) { Tt = hi; lift = ease((T - 3.6) / 0.6); cap = 'Tube raised out of the bath to cool'; }
        else if (T < 7.2) { const k = span(T, 4.2, 7.2); Tt = lerp(hi, lo, 1 - Math.pow(1 - k, 1.6)); lift = 1; cap = 'Cooling with stirring: watch for the first cloudiness'; }
        else { Tt = lo; lift = 1 - ease((T - 7.2) / 0.6); cap = 'Back into the bath'; }
        if (T < 3.6 && Tt > an.t1 - 0.6) cap = Tt >= an.t1 ? 'Clear: one phase (note T)' : 'Turbidity fading…';
        if (T >= 4.2 && T < 7.2 && Tt <= an.t2) cap = 'Turbid again: two phases (note T)';
      }
      // turbidity: on heating it clears over the last ~0.6 °C up to t1; on cooling it reappears quickly below t2
      let turb = 0;
      if (tm != null) {
        if (an) turb = T < 4.0 ? cl((an.t1 - Tt) / 0.6) : cl((an.t2 - Tt) / 0.25);
        else turb = 25 < tm + s.dT ? 1 : 0;
      }
      // hot plate and beaker water bath
      const bx = w * 0.42, sw = u * 0.3, sh = Math.max(16, h * 0.085), pt = stirrer(g, bx, yb, sw, sh, { heat: heat * 0.8, on: false });
      const bbw = u * 0.26, bbh = h * 0.34, bathT = an ? (T < 3.6 ? Tt + 1.5 : Tt + 3) : 25, wsY = pt - bbh * 0.78;
      const tw = Math.max(20, u * 0.065), tBot0 = wsY + h * 0.16, tl = h * 0.44, dy = -lift * (tBot0 - wsY + h * 0.02), tBot = tBot0 + dy, tTop = tBot - tl;
      const sx = bx - bbw * 0.5 - u * 0.08; stand(g, sx, yb, h * 0.04, u, -1);
      beaker(g, bx, pt, bbw, bbh, '#a8d0f0', 0.78, { alpha: 0.32, inside: (ly) => {
        if (bathT > 55) for (let i = 0; i < 10; i++) { const ph = (S.t * (0.5 + rnd(i, 1)) + rnd(i, 2)) % 1; g.strokeStyle = TH.hi(.5); g.beginPath(); g.arc(bx - bbw * 0.45 + rnd(i, 3) * bbw * 0.9, lerp(pt - 3, ly + 2, ph), 1.2 + rnd(i, 4), 0, 6.283); g.stroke(); }
      } });
      // the boiling tube with the phenol-water mixture
      const tube = () => { g.beginPath(); g.moveTo(bx - tw / 2, tTop); g.lineTo(bx - tw / 2, tBot - tw / 2); g.arc(bx, tBot - tw / 2, tw / 2, Math.PI, 0, true); g.lineTo(bx + tw / 2, tTop); };
      g.fillStyle = TH.tint(.08); tube(); g.fill();
      const ly = tBot - tl * 0.3;
      g.save(); tube(); g.clip();
      if (tm != null && turb > 0 && !an && !stir) {   /* standing at room temperature: two clear layers, the denser phenol-rich one below (lever rule) */
        const fl = cl((c.w - 8.8) / (70.5 - 8.8)), iy = lerp(tBot, ly, fl);
        g.fillStyle = TH.pick('rgba(232,238,246,.55)', 'rgba(205,215,228,.6)'); g.fillRect(bx - tw, ly, tw * 2, iy - ly); g.fillStyle = TH.pick('rgba(246,226,190,.8)', 'rgba(226,196,140,.8)'); g.fillRect(bx - tw, iy, tw * 2, tBot - iy + 2);
        g.strokeStyle = TH.line(.6); g.beginPath(); g.moveTo(bx - tw / 2, iy); g.quadraticCurveTo(bx, iy + 2, bx + tw / 2, iy); g.stroke();
      } else {
        g.fillStyle = TH.pick('rgba(240,236,224,.45)', 'rgba(205,215,228,.55)'); g.fillRect(bx - tw, ly, tw * 2, tBot - ly + 2);
        if (turb > 0) { g.fillStyle = TH.pick('rgba(250,246,240,', 'rgba(208,200,186,') + (0.9 * turb) + ')'; g.fillRect(bx - tw, ly, tw * 2, tBot - ly + 2); for (let i = 0; i < 14 * turb; i++) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(bx - tw * 0.4 + rnd(i, 1) * tw * 0.8, ly + 3 + ((rnd(i, 2) * (tBot - ly - 6) + S.t * 8 * (rnd(i, 3) - 0.5)) % (tBot - ly - 6) + (tBot - ly - 6)) % (tBot - ly - 6), 1 + rnd(i, 4) * 1.2, 0, 6.283); g.fill(); } }
      }
      g.strokeStyle = TH.hi(.45); g.beginPath(); g.moveTo(bx - tw / 2, ly); g.lineTo(bx + tw / 2, ly); g.stroke();
      g.restore();
      // thermometer and ring stirrer through the cork
      thermo(g, bx - tw * 0.2, tTop - h * 0.05, tBot - tw * 0.35, Tt, 0, 110, Math.max(4, tw * 0.16));
      const sy = stir ? Math.sin(S.t * 7) * (tl * 0.1) : 0, rx = bx + tw * 0.18;
      g.strokeStyle = TH.metal; g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, tTop - h * 0.06 + sy); g.lineTo(rx, tBot - tw * 0.7 + sy); g.stroke();
      g.beginPath(); g.ellipse(bx, tBot - tw * 0.7 + sy, tw * 0.38, tw * 0.1, 0, 0, 6.283); g.stroke(); g.lineWidth = 1;
      g.fillStyle = '#b58a5a'; g.fillRect(bx - tw / 2 - 1, tTop - 4, tw + 2, 8);
      glassLine(g, .62, 1.7); tube(); g.stroke(); g.lineWidth = 1;
      clamp(g, sx, tTop + h * 0.06, bx, tw / 2);
      K.display(g, w, Tt.toFixed(1) + ' °C', w - Math.min(w * 0.3, 190) - 12, 12, Math.min(w * 0.3, 190));
      txt(g, w, 'thermometer in the tube', w - Math.min(w * 0.3, 190) / 2 - 12, 74, 'center', .6, Math.max(9, FS(w) * 0.85));
      const state = tm == null ? 'one phase (clear)' : turb > 0.5 ? (an ? 'turbid: two phases' : 'two layers at room temperature') : 'one phase (clear)';
      K.caption(an ? cap : c.w.toFixed(1) + ' % phenol: ' + state);
      flush(S);
    },
  });

  // ================================================================ distribution law: Cu2+ + NH3
  const KD = 0.040;
  // separating funnel outline (pear-shaped body, neck at the top), local coords in units of H, origin at the body centre
  const funnelPoly = (H) => {
    const n = 0.06, pts = [], R0 = (s) => (1 - s) * n + s * 0.03 + 0.25 * Math.sin(Math.PI * Math.pow(s, 0.62));
    pts.push([-n * H, -0.64 * H]);
    for (let i = 0; i <= 24; i++) { const s = i / 24, y = -0.5 + 0.92 * s; pts.push([-R0(s) * H, y * H]); }
    for (let i = 24; i >= 0; i--) { const s = i / 24, y = -0.5 + 0.92 * s; pts.push([R0(s) * H, y * H]); }
    pts.push([n * H, -0.64 * H]);
    return pts;
  };
  PX.add({
    id: 'distribution', area: 'Physical properties & equilibria', title: 'Distribution law: formula of the copper–ammine complex', short: 'NH₃ between water and chloroform', get aspect() { return aspect(); },
    steps: ['Part 1: put 25 mL aqueous NH₃ and 25 mL CHCl₃ in a stoppered separating funnel (or bottle). Invert, open the tap to release the vapour pressure, close and shake; vent and shake again, then leave in the thermostat for the layers to separate. CHCl₃ (1.48 g mL⁻¹) is the lower layer.',
      'Pipette 10.0 mL of the lower CHCl₃ layer (blow gently while the tip passes through the aqueous layer), add water and titrate with 0.0200 M HCl; titrate 5.0 mL of the upper aqueous layer with 0.500 M HCl (methyl orange): $\\ce{NH3 + HCl -> NH4Cl}$. Then $K_D = \\dfrac{[\\ce{NH3}]_{org}}{[\\ce{NH3}]_{aq}}$.',
      'Part 2: repeat with the aqueous layer also containing 0.0500 M CuSO₄ (deep blue $\\ce{[Cu(NH3)4]^2+}$). Ammonia bound in the complex, $\\ce{Cu^2+} + n\\,\\ce{NH3} \\rightleftharpoons \\ce{[Cu(NH3)_{n}]^2+}$, cannot enter the CHCl₃, but titrating the aqueous layer measures free + bound NH₃.',
      'Free aqueous NH₃: $[\\ce{NH3}]_{free} = \\dfrac{[\\ce{NH3}]_{org}}{K_D}$. Bound = total aqueous − free. Then $n = \\dfrac{[\\ce{NH3}]_{bound}}{[\\ce{Cu^2+}]}$.'],
    controls: [{ id: 'cu', label: 'Aqueous layer', type: 'select', val: '0', opts: [['0', 'Part 1: NH₃ only'], ['0.05', 'Part 2: NH₃ + 0.0500 M CuSO₄']] }, { id: 'n0', label: 'NH₃ added (initial, aqueous)', min: 0.6, max: 1.4, step: 0.1, val: 1, unit: 'M', dp: 1 }],
    begin: () => ({ KD: KD * (1 + N(0.03)) }),
    measureLabel: 'Shake, separate and titrate both layers',
    measure(s, c) {
      const cu = +c.cu, free = (c.n0 - 4 * cu) / (1 + s.KD), org = s.KD * free, aqT = free + 4 * cu;
      const Vo = R((org * 10) / 0.02 + N(0.04), 0.05), Va = R((aqT * 5) / 0.5 + N(0.04), 0.05);
      return { row: { cu, n0: c.n0, Vo: Number(Vo.toFixed(2)), Va: Number(Va.toFixed(2)) }, anim: { dur: 9.6, kind: 'shake' } };
    },
    cols: [{ label: 'Cu²⁺ / M', f: (r) => r.cu.toFixed(4) }, { k: 'n0', label: 'NH₃ added / M', dp: 1 }, { k: 'Vo', label: 'org. layer titre (10 mL, 0.02 M HCl) / mL', dp: 2 }, { k: 'Va', label: 'aq. layer titre (5 mL, 0.5 M HCl) / mL', dp: 2 }],
    analyse(rows) {
      const p1 = rows.filter((r) => r.cu === 0), p2 = rows.filter((r) => r.cu > 0); if (!p1.length || !p2.length) return { err: 'Do both parts: NH₃ alone, and NH₃ with CuSO₄.' };
      const kd = p1.reduce((a, r) => a + ((r.Vo * 0.02) / 10) / ((r.Va * 0.5) / 5), 0) / p1.length;
      const ns = p2.map((r) => { const org = (r.Vo * 0.02) / 10, free = org / kd, tot = (r.Va * 0.5) / 5; return (tot - free) / r.cu; }), n = ns.reduce((a, b) => a + b, 0) / ns.length;
      return { summary: 'Mean titres: ' + [['NH₃ only', p1], ['with Cu²⁺', p2]].map(([t, rr]) => `${t}: organic layer <b>${(rr.reduce((a, r) => a + r.Vo, 0) / rr.length).toFixed(2)} mL</b>, aqueous layer <b>${(rr.reduce((a, r) => a + r.Va, 0) / rr.length).toFixed(2)} mL</b>`).join('; ') + '. Now calculate $K_D$ and $n$.', meas: { kd, n },
        lines: p1.map((r) => `Part 1: $[\\ce{NH3}]_{org} = \\dfrac{0.0200 \\times ${r.Vo}}{10.0} = ${((r.Vo * 0.02) / 10).toFixed(5)}$ M; $[\\ce{NH3}]_{aq} = \\dfrac{0.500 \\times ${r.Va}}{5.0} = ${((r.Va * 0.5) / 5).toFixed(4)}$ M`).concat([`$K_D = \\dfrac{[\\ce{NH3}]_{org}}{[\\ce{NH3}]_{aq}} = ${kd.toFixed(4)}$`], p2.map((r, i) => { const org = (r.Vo * 0.02) / 10, free = org / kd, tot = (r.Va * 0.5) / 5; return `Part 2: free aq NH₃ $= \\dfrac{${org.toFixed(5)}}{${kd.toFixed(4)}} = ${free.toFixed(4)}$ M; total aq $= ${tot.toFixed(4)}$ M; bound $= ${(tot - free).toFixed(4)}$ M; $n = \\dfrac{${(tot - free).toFixed(4)}}{0.0500} = ${ns[i].toFixed(2)}$`; })) };
    },
    report: (s) => [{ id: 'kd', label: 'Distribution coefficient $K_D$ (CHCl₃/water)', unit: '', truth: s.KD, dp: 4, tol: 0.08 }, { id: 'n', label: '$n$ in $\\ce{[Cu(NH3)_{n}]^2+}$', unit: '', truth: 4, dp: 0, abs: true, tol: 0.35 }],
    draw(g, w, h, s, c, S) {
      const yb = h * 0.9, u = UNIT(w, h), ph = phone();
      bench(g, w, h, yb);
      const an = S.anim && S.anim.kind === 'shake' ? S.anim : null, T = an ? an.t : 99;
      const H = Math.min(h * 0.46, u * 0.5), home = [w * (ph ? 0.36 : 0.34), h * 0.42], shakeAt = [w * (ph ? 0.44 : 0.52), h * 0.47], INV = Math.PI * 0.7;
      // pose of the funnel
      let pos = home, ang = 0, mix = 0, vent = 0, open = false, stopper = true, cap = '';
      if (an) {
        if (T < 0.8) { const k = ease(T / 0.8); pos = [lerp(home[0], shakeAt[0], k), lerp(home[1], shakeAt[1], k) - Math.sin(Math.PI * k) * h * 0.05]; ang = INV * k; cap = 'Stopper held in, funnel inverted (stem pointing up and away)'; }
        else if (T < 4.6) {
          pos = shakeAt; ang = INV;
          const venting = (T > 0.8 && T < 1.4) || (T > 2.8 && T < 3.3);
          open = venting; vent = venting ? Math.sin(Math.PI * ((T > 2.8 ? T - 2.8 : T - 0.8) / (T > 2.8 ? 0.5 : 0.6))) : 0;
          if (!venting) { const k = Math.sin(S.t * 26); pos = [shakeAt[0] + Math.cos(ang - Math.PI / 2) * k * H * 0.05, shakeAt[1] + Math.sin(ang - Math.PI / 2) * k * H * 0.05]; ang += k * 0.08; }
          mix = ease(span(T, 1.4, 2.4));
          cap = venting ? 'Venting: tap opened to release the vapour pressure' : 'Shaking vigorously: the layers mix into an emulsion';
        } else if (T < 5.4) { const k = ease((T - 4.6) / 0.8); pos = [lerp(shakeAt[0], home[0], k), lerp(shakeAt[1], home[1], k) - Math.sin(Math.PI * k) * h * 0.05]; ang = INV * (1 - k); mix = 1; cap = 'Back in the ring, stopper out'; stopper = T < 5.2; }
        else { mix = 1 - ease(span(T, 5.4, 7.0)); stopper = false; cap = T < 7.0 ? 'Leaving the layers to separate' : 'Pipetting the lower CHCl₃ layer (blow gently through the aqueous layer)'; }
        if (T > 8.6) cap = 'Aliquot into a flask with water and methyl orange, ready to titrate with HCl';
      }
      // ring stand and catch beaker
      const sx = home[0] - H * 0.42; stand(g, sx, yb, h * 0.08, u, -1);
      const ringY = home[1] + 0.3 * H, rs = 0.8 / 0.92, ringR = H * ((1 - rs) * 0.06 + rs * 0.03 + 0.25 * Math.sin(Math.PI * Math.pow(rs, 0.62)));
      g.fillStyle = TH.metal; g.fillRect(sx, ringY - 1.5, home[0] - ringR - sx, 3); g.fillStyle = TH.stand; RR(g, sx - 6, ringY - 6, 12, 12, 2); g.fill();
      beaker(g, home[0], yb, u * 0.12, h * 0.13, '#dfe9f2', 0.12, { alpha: 0.3 });
      // funnel body and layers
      const P = place(funnelPoly(H), pos[0], pos[1], ang);
      g.fillStyle = TH.tint(.06); polyPath(g, P); g.fill();
      const blue = +c.cu > 0, upC = blue ? K.rgba('#2b4fd1', .82) : K.rgba('#cfe3f4', .55), loC = K.rgba('#eef0f6', .6), mixC = blue ? K.rgba(C.absMix('#2b4fd1', '#eef0f6', 0.45), .8) : K.rgba('#dfe8f2', .7);
      const LL = liquid(g, P, 0.24, mix < 1 ? loC : null), LT = liquid(g, P, 0.46, null);
      if (LT) {
        if (mix < 1 && LL) {   /* upper layer = full liquid minus the lower layer */
          g.save(); polyPath(g, LT); g.clip(); g.fillStyle = upC; polyPath(g, LT); g.fill(); g.fillStyle = loC; polyPath(g, LL); g.fill();
          if (LL.surf.length >= 2) { g.strokeStyle = TH.line(.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(LL.surf[0][0], LL.surf[0][1]); g.lineTo(LL.surf[1][0], LL.surf[1][1]); g.stroke(); g.lineWidth = 1; }
          g.restore();
        }
        if (mix > 0) {
          g.save(); polyPath(g, LT); g.clip(); g.globalAlpha = mix; g.fillStyle = mixC; polyPath(g, LT); g.fill(); g.globalAlpha = 1;
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; LT.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
          for (let i = 0; i < 40; i++) {   /* droplets of each phase in the other; while settling the aqueous ones rise and the CHCl3 ones sink */
            const up = i % 2 === 0, drift = an && T > 5.4 ? span(T, 5.4, 7.0) * (y1 - y0) * (up ? -0.6 : 0.6) : Math.sin(S.t * 8 + i) * 3;
            g.fillStyle = up ? (blue ? 'rgba(60,100,230,' + 0.8 * mix + ')' : 'rgba(200,225,245,' + 0.8 * mix + ')') : 'rgba(250,250,255,' + 0.85 * mix + ')';
            g.beginPath(); g.arc(lerp(x0, x1, rnd(i, 1)), lerp(y0, y1, rnd(i, 2)) + drift, 1.2 + rnd(i, 3) * 2.2, 0, 6.283); g.fill();
          }
          g.restore();
        }
      }
      glassLine(g, .62, 1.6); polyPath(g, P, true); g.stroke(); g.lineWidth = 1;
      // stem and stopcock (local coords below the body), stopper on the neck
      const tr = (lx, ly) => [pos[0] + lx * Math.cos(ang) - ly * Math.sin(ang), pos[1] + lx * Math.sin(ang) + ly * Math.cos(ang)];
      g.save(); g.translate(pos[0], pos[1]); g.rotate(ang);
      g.fillStyle = TH.tint(.15); g.fillRect(-0.03 * H, 0.42 * H, 0.06 * H, 0.06 * H); g.beginPath(); g.moveTo(-0.022 * H, 0.52 * H); g.lineTo(-0.012 * H, 0.86 * H); g.lineTo(0.012 * H, 0.86 * H); g.lineTo(0.022 * H, 0.52 * H); g.fill(); glassLine(g, .6, 1.2); g.stroke(); g.strokeRect(-0.03 * H, 0.42 * H, 0.06 * H, 0.06 * H);
      g.fillStyle = TH.tint(.25); g.beginPath(); g.ellipse(0, 0.5 * H, 0.06 * H, 0.03 * H, 0, 0, 6.283); g.fill(); g.stroke();
      g.save(); g.translate(0, 0.5 * H); g.rotate(open ? Math.PI / 2 : 0); g.fillStyle = '#efeee6'; RR(g, -0.11 * H, -0.014 * H, 0.22 * H, 0.028 * H, 3); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.8; g.stroke(); g.restore();
      if (stopper) { g.fillStyle = TH.pick('rgba(245,245,250,.85)', 'rgba(255,255,255,.95)'); RR(g, -0.075 * H, -0.72 * H, 0.15 * H, 0.1 * H, 3); g.fill(); g.strokeStyle = TH.line(.5); g.lineWidth = 1; g.stroke(); }
      g.restore(); g.lineWidth = 1;
      if (!stopper && an) { g.fillStyle = TH.pick('rgba(245,245,250,.85)', 'rgba(255,255,255,.95)'); RR(g, home[0] + u * 0.08, yb - 0.1 * H, 0.15 * H, 0.1 * H, 3); g.fill(); g.strokeStyle = TH.line(.5); g.stroke(); }
      if (vent > 0.02) { const tip = tr(0, 0.88 * H); for (let i = 0; i < 6; i++) { const k = (S.t * 2 + i / 6) % 1; g.fillStyle = TH.pick('rgba(235,235,245,', 'rgba(110,100,140,') + (0.5 * vent * (1 - k)) + ')'; g.beginPath(); g.arc(tip[0] + Math.cos(ang + Math.PI / 2) * k * H * 0.25 + Math.sin(i * 2.1) * 4, tip[1] + Math.sin(ang + Math.PI / 2) * k * H * 0.25, 3 + k * 8, 0, 6.283); g.fill(); } }
      // iron ring in front of the funnel (only when the funnel sits in it)
      if (!an || T > 5.3) { g.strokeStyle = TH.metal; g.lineWidth = 2.5; g.beginPath(); g.ellipse(home[0], ringY, ringR + 3, ringR * 0.25, 0, 0, Math.PI); g.stroke(); g.lineWidth = 1; }
      // titration flask with methyl orange on a white tile
      const fx = w * (ph ? 0.84 : 0.8), tY = tile(g, fx, yb, u * 0.15), fw = u * 0.11, fhh = h * 0.22, fP = place(conicalPoly(fw, fhh), fx, tY), ffin = vessel(g, fP);
      const got = an ? span(T, 9.0, 9.5) : S.last ? 1 : 0;
      liquid(g, fP, 0.18 + 0.06 * got, K.rgba('#f2c23a', .7)); ffin();
      txt(g, w, 'methyl orange', fx, tY - fhh - 6, 'center', .6, Math.max(9, FS(w) * 0.85));
      // pipette for the lower layer
      if (an && T > 7.0) {
        const pl = h * 0.5, pw = Math.max(4, u * 0.011), lowY = LL && LL.length ? LL.reduce((a, p) => a + p[1], 0) / LL.length : home[1] + 0.2 * H;
        let px = home[0], tip = lerp(home[1] - 0.8 * H, lowY, ease(span(T, 7.0, 7.6))), fill = 0.7 * span(T, 7.7, 8.2), bubbles = T > 7.15 && T < 7.55;
        if (T > 8.2) { tip = lerp(lowY, home[1] - 0.8 * H, ease(span(T, 8.2, 8.6))); }
        if (T > 8.6) { const k = ease(span(T, 8.6, 9.0)); px = lerp(home[0], fx, k); tip = lerp(home[1] - 0.8 * H, tY - fhh * 0.5, k) - Math.sin(Math.PI * k) * h * 0.06; fill = 0.7 * (1 - span(T, 9.0, 9.5)); }
        pipette(g, px, tip, pl, pw, fill, '#eef0f6', bubbles ? 1 : 0);
        if (bubbles) for (let i = 0; i < 3; i++) { const k = (S.t * 3 + i / 3) % 1; g.strokeStyle = TH.hi(.7); g.beginPath(); g.arc(px + Math.sin(i * 3) * 3, tip - k * H * 0.12, 1.8, 0, 6.283); g.stroke(); }
      }
      if (!an || T > 5.3) { const lx = home[0] + H * 0.36; txt(g, w, blue ? 'aqueous + [Cu(NH₃)₄]²⁺' : 'aqueous NH₃ (upper)', lx, home[1] - 0.12 * H, 'left', .75, Math.max(9, FS(w) * 0.85)); txt(g, w, 'CHCl₃ (lower)', lx, home[1] + 0.2 * H, 'left', .75, Math.max(9, FS(w) * 0.85)); }
      K.caption(an ? cap : 'Upper layer: water' + (blue ? ' with deep-blue [Cu(NH₃)₄]²⁺' : '') + '. Lower layer: chloroform (denser, 1.48 g/mL).');
    },
  });
})();
