/* Lab Visuals: organic chemistry practicals for the bench (custom experiments).
   Observations are the standard textbook results; melting/boiling points are literature values (±1 °C reading error). */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, K = PX.draw, N = PX.noise, esc = PX.esc;
  const btn = (id, label, primary, extra) => '<button type="button" class="btn-sm' + (primary ? ' primary' : '') + '" data-a="' + id + '"' + (extra || '') + '>' + label + '</button>';
  const sel = (id, label, opts, val) => '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ================================================================ drawing kit for the organic bench (local; scaled by the canvas size)
  // All motion is time based (S.t / dt), so it runs at the same speed at 60 and 120 Hz.
  const cl = (u) => Math.max(0, Math.min(1, u)), ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, span = (T, a, b) => cl((T - a) / (b - a));
  const TAU = Math.PI * 2, PHONE = () => typeof innerWidth === 'number' && innerWidth < 600;
  const rr = (g, x, y, ww, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, ww, hh, r); else g.rect(x, y, ww, hh); };
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   /* fixed pseudo-random numbers (grains, ice) */
  const lab = (g, w, txt, x, y, align, a, size) => { g.fillStyle = TH.text(a == null ? 0.8 : a); g.font = (size || Math.max(10, Math.min(13, w * 0.016))) + 'px Hanken Grotesk, sans-serif'; g.textAlign = align || 'left'; g.fillText(txt, x, y); };
  const glassFill = () => TH.pick('rgba(255,255,255,.05)', 'rgba(120,130,170,.08)');
  const bench = (g, w, h, yb) => { g.fillStyle = TH.pick('rgba(255,255,255,.035)', 'rgba(60,50,90,.07)'); g.fillRect(0, yb, w, h - yb); g.strokeStyle = TH.line(.2); g.lineWidth = 1; g.beginPath(); g.moveTo(0, yb); g.lineTo(w, yb); g.stroke(); };
  // Bunsen flame standing on (x, y): pale outer cone and the bright blue inner cone, flickering
  const flame = (g, x, y, fw, fh, t) => {
    if (fh < 1) return; const f = fh * (1 + 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37)), sway = Math.sin(t * 9) * fw * 0.15;
    g.fillStyle = 'rgba(90,140,255,.45)'; g.beginPath(); g.moveTo(x - fw, y); g.quadraticCurveTo(x - fw * 0.9, y - f * 0.6, x + sway, y - f); g.quadraticCurveTo(x + fw * 0.9, y - f * 0.6, x + fw, y); g.fill();
    g.fillStyle = 'rgba(170,210,255,.9)'; g.beginPath(); g.moveTo(x - fw * 0.5, y); g.quadraticCurveTo(x - fw * 0.3, y - f * 0.3, x, y - f * 0.45); g.quadraticCurveTo(x + fw * 0.3, y - f * 0.3, x + fw * 0.5, y); g.fill();
  };
  // Bunsen burner: barrel with the air-hole collar, heavy base, rubber gas tube
  const burner = (g, x, top, yb, bw) => {
    g.strokeStyle = TH.pick('#8a5a3c', '#a0522d'); g.lineWidth = Math.max(2, bw * 0.35); g.beginPath(); g.moveTo(x - bw * 1.6, yb - bw * 0.5); g.quadraticCurveTo(x - bw * 4, yb - bw * 0.3, x - bw * 6, yb); g.stroke(); g.lineWidth = 1;
    g.fillStyle = TH.pick('#6d7280', '#8f95a1'); g.fillRect(x - bw / 2, top, bw, yb - top);
    g.fillStyle = TH.pick('#4f535e', '#727884'); g.fillRect(x - bw * 0.68, top + (yb - top) * 0.62, bw * 1.36, Math.max(3, (yb - top) * 0.1));
    g.fillStyle = TH.pick('#4a4e59', '#6f7581'); rr(g, x - bw * 1.9, yb - Math.max(4, bw * 0.55), bw * 3.8, Math.max(4, bw * 0.55), 2); g.fill();
  };
  // retort stand: heavy base on the bench and the rod
  const stand = (g, x, top, yb, bw) => { g.fillStyle = TH.stand; rr(g, x - bw * 0.3, yb - 7, bw, 7, 2); g.fill(); g.fillStyle = TH.metal; g.fillRect(x - 2, top, 4, yb - top - 6); };
  // boss head on the rod and a clamp arm reaching to x1 (jaws of width jw around whatever is held there)
  const clamp = (g, x0, x1, y, jw) => {
    g.fillStyle = TH.stand; g.fillRect(x0 - 6, y - 6, 12, 12); g.fillStyle = TH.metal; g.fillRect(Math.min(x0, x1), y - 2, Math.abs(x1 - x0), 4);
    if (jw) { g.fillStyle = TH.pick('#7a6a8f', '#9b93ab'); g.fillRect(x1 - jw / 2 - 4, y - 7, 4, 14); g.fillRect(x1 + jw / 2, y - 7, 4, 14); g.fillStyle = TH.pick('#b9a27c', '#c8b28a'); g.fillRect(x1 - jw / 2 - 1, y - 6, 2, 12); g.fillRect(x1 + jw / 2 - 1, y - 6, 2, 12); }
  };
  // liquid-in-glass thermometer: stem from top to the bulb at bulbY; value T on a lo..hi scale; optional ticks
  const thermo = (g, x, top, bulbY, sw, T, lo, hi, opt) => {
    opt = opt || {}; const yLo = bulbY - sw * 1.3, yHi = top + sw * 0.8, Y = (v) => yLo - ((v - lo) / (hi - lo)) * (yLo - yHi), yT = Math.max(yHi, Math.min(yLo, Y(T)));
    g.fillStyle = TH.pick('rgba(255,255,255,.16)', 'rgba(255,255,255,.85)'); rr(g, x - sw / 2, top, sw, bulbY - top, sw / 2); g.fill(); g.strokeStyle = TH.line(.5); g.lineWidth = 1; g.stroke();
    const liq = opt.col || '#e53935'; g.fillStyle = liq; g.beginPath(); g.ellipse(x, bulbY, sw * 0.62, sw * 1.05, 0, 0, TAU); g.fill(); g.strokeStyle = TH.line(.45); g.stroke();
    g.fillRect(x - sw * 0.16, yT, sw * 0.32, bulbY - yT);
    if (opt.ticks) {
      g.strokeStyle = TH.pick('rgba(255,255,255,.5)', 'rgba(40,30,70,.55)'); g.beginPath();
      for (let v = lo; v <= hi + 1e-6; v += opt.ticks) { const y = Y(v); if (opt.minY != null && y > opt.minY) continue; const big = opt.lab && Math.abs(v / opt.lab - Math.round(v / opt.lab)) < 1e-6; g.moveTo(x + sw * 0.5, y); g.lineTo(x + sw * (big ? -0.1 : 0.2), y); }
      g.stroke();
      if (opt.lab) { g.fillStyle = TH.text(.6); g.font = Math.max(8, sw * 0.95) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'right'; for (let v = lo; v <= hi + 1e-6; v += opt.lab) { const y = Y(v); if (opt.minY != null && y > opt.minY) continue; g.fillText(String(v), x - sw * 0.75, y + 3); } }
    }
    return Y;
  };
  // conical (Erlenmeyer) flask, bottom centre (cx, yb); level = fraction of the body; opt.slope tilts the surface, opt.vortex dips it
  const flaskPath = (g, cx, yb, bw, bh) => {
    const nw = bw * 0.3, nh = bh * 0.26, r = bw * 0.06;
    g.beginPath(); g.moveTo(cx - nw / 2, yb - bh); g.lineTo(cx - nw / 2, yb - bh + nh); g.lineTo(cx - bw / 2 + r * 0.6, yb - r); g.quadraticCurveTo(cx - bw / 2, yb, cx - bw / 2 + r * 1.2, yb);
    g.lineTo(cx + bw / 2 - r * 1.2, yb); g.quadraticCurveTo(cx + bw / 2, yb, cx + bw / 2 - r * 0.6, yb - r); g.lineTo(cx + nw / 2, yb - bh + nh); g.lineTo(cx + nw / 2, yb - bh);
  };
  const surface = (g, x0, x1, y, slope, vortex, cx) => { for (let i = 0; i <= 16; i++) { const x = lerp(x0, x1, i / 16), d = Math.abs(x - cx) / ((x1 - x0) / 2); g.lineTo(x, y + slope * (x - cx) + vortex * Math.max(0, 1 - d) ** 2); } };
  const liquidIn = (g, pathFn, x0, x1, ytop, ybot, col, a, slope, vortex, cx) => {
    g.save(); pathFn(); g.clip(); g.fillStyle = K.rgba(col, a == null ? 0.85 : a); g.beginPath(); g.moveTo(x0, ybot + 2); surface(g, x0, x1, ytop, slope || 0, vortex || 0, cx); g.lineTo(x1, ybot + 2); g.closePath(); g.fill();
    g.strokeStyle = TH.hi(.35); g.beginPath(); g.moveTo(x0, ytop + (slope || 0) * (x0 - cx)); surface(g, x0, x1, ytop, slope || 0, vortex || 0, cx); g.stroke(); g.restore();
  };
  const flask = (g, cx, yb, bw, bh, col, level, opt) => {
    opt = opt || {}; const body = bh * 0.74, ly = yb - body * level;
    g.fillStyle = glassFill(); flaskPath(g, cx, yb, bw, bh); g.fill();
    if (level > 0) liquidIn(g, () => flaskPath(g, cx, yb, bw, bh), cx - bw, cx + bw, ly, yb, col, opt.a, opt.slope, opt.vortex, cx);
    if (opt.ppt) { g.save(); flaskPath(g, cx, yb, bw, bh); g.clip(); for (let i = 0; i < 46 * opt.ppt; i++) { const u = hash(i), v = hash(i + 50); g.fillStyle = K.rgba(opt.pptCol || '#f4f4f0', 0.95); g.fillRect(cx - bw * 0.42 + u * bw * 0.84, yb - 3 - v * Math.max(4, body * level * (opt.settle == null ? 0.25 : lerp(0.9, 0.2, opt.settle))), 3, 2.4); } g.restore(); }
    g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; flaskPath(g, cx, yb, bw, bh); g.stroke(); g.lineWidth = 1;
    g.strokeStyle = TH.hi(.18); g.beginPath(); g.moveTo(cx - bw * 0.3, yb - bh * 0.12); g.lineTo(cx - bw * 0.12, yb - bh * 0.6); g.stroke();
  };
  // beaker, bottom-left (x, yb): pouring lip, graduations
  const beakerPath = (g, x, yb, bw, bh) => { g.beginPath(); g.moveTo(x - 3, yb - bh); g.lineTo(x, yb - bh + 3); g.lineTo(x, yb); g.lineTo(x + bw, yb); g.lineTo(x + bw, yb - bh); };
  const beaker = (g, x, yb, bw, bh, col, level, opt) => {
    opt = opt || {}; g.fillStyle = glassFill(); beakerPath(g, x, yb, bw, bh); g.fill();
    if (level > 0) liquidIn(g, () => { g.beginPath(); g.rect(x, yb - bh, bw, bh); }, x, x + bw, yb - bh * level, yb, col, opt.a, opt.slope, opt.vortex, x + bw / 2);
    if (opt.turbid) { g.fillStyle = K.rgba(opt.pptCol || '#f4f4f0', 0.7 * opt.turbid); g.fillRect(x + 1, yb - bh * level + 2, bw - 2, bh * level - 2); }
    if (opt.ppt) { const ph = Math.max(3, bh * 0.08 * opt.ppt); g.fillStyle = K.rgba(opt.pptCol || '#f4f4f0', 0.95); g.beginPath(); g.moveTo(x + 1, yb); g.lineTo(x + 1, yb - ph * 0.6); g.quadraticCurveTo(x + bw / 2, yb - ph * 1.4, x + bw - 1, yb - ph * 0.6); g.lineTo(x + bw - 1, yb); g.fill(); }
    g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; beakerPath(g, x, yb, bw, bh); g.stroke(); g.lineWidth = 1;
    if (opt.grad !== false && bh > 30) { g.strokeStyle = TH.line(.3); g.beginPath(); for (let i = 1; i <= 4; i++) { const y = yb - bh * 0.18 * i; g.moveTo(x + bw * 0.1, y); g.lineTo(x + bw * (i % 2 ? 0.22 : 0.3), y); } g.stroke(); }
  };
  // Pasteur pipette (dropper) with its rubber teat, tip at (x, tipY); squeeze 0..1 pinches the teat
  const dropper = (g, x, tipY, len, squeeze, col) => {
    const bw = Math.max(4, len * 0.09), top = tipY - len;
    g.fillStyle = glassFill(); g.strokeStyle = TH.line(.6); g.beginPath(); g.moveTo(x - 1, tipY); g.lineTo(x - bw / 2, tipY - len * 0.45); g.lineTo(x - bw / 2, top + len * 0.18); g.lineTo(x + bw / 2, top + len * 0.18); g.lineTo(x + bw / 2, tipY - len * 0.45); g.lineTo(x + 1, tipY); g.closePath(); g.fill(); g.stroke();
    if (col) { g.fillStyle = K.rgba(col, 0.8); g.fillRect(x - bw / 2 + 1, tipY - len * 0.42, bw - 2, len * 0.18); }
    const tw = bw * (1.5 - 0.45 * (squeeze || 0)); g.fillStyle = TH.pick('#c2413a', '#d0503f'); rr(g, x - tw / 2, top - len * 0.02, tw, len * 0.22, tw / 2); g.fill();
  };
  // a falling drop from (x, y0) to y1, phase p 0..1 (returns true while it is in the air)
  const drop = (g, x, y0, y1, p, col) => { if (p < 0 || p > 1) return false; const y = y0 + (y1 - y0) * p * p; g.fillStyle = K.rgba(col || '#cfe6f5', 0.9); g.beginPath(); g.ellipse(x, y, 2.2, 3, 0, 0, TAU); g.fill(); return true; };
  // glass stirring rod held at an angle in a vessel, moving in small circles
  const rod = (g, x0, y0, x1, y1) => { g.strokeStyle = TH.pick('rgba(230,240,255,.75)', 'rgba(90,100,140,.7)'); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineWidth = 1; g.lineCap = 'butt'; };
  // ice-salt bath: a basin of iced water with ice cubes and salt grains
  const iceBath = (g, x, yb, bw, bh, t) => {
    g.fillStyle = TH.pick('rgba(190,220,255,.16)', 'rgba(150,190,240,.25)'); g.fillRect(x, yb - bh * 0.78, bw, bh * 0.78);
    for (let i = 0; i < 9; i++) { const u = hash(i + 7), cx = x + bw * (0.06 + 0.88 * ((i + 0.5) / 9)), cy = yb - bh * (0.1 + 0.62 * u) + Math.sin(t * 1.3 + i) * 1.2, s = Math.max(6, bw * 0.09); g.save(); g.translate(cx, cy); g.rotate(u * 0.8 - 0.4); g.fillStyle = TH.pick('rgba(235,245,255,.55)', 'rgba(255,255,255,.85)'); g.strokeStyle = TH.pick('rgba(255,255,255,.7)', 'rgba(120,150,200,.6)'); rr(g, -s / 2, -s / 2, s, s, 2); g.fill(); g.stroke(); g.restore(); }
    g.fillStyle = TH.pick('rgba(255,255,255,.6)', 'rgba(120,120,140,.5)'); for (let i = 0; i < 18; i++) g.fillRect(x + 3 + hash(i + 40) * (bw - 6), yb - 3 - hash(i + 60) * 6, 1.6, 1.6);
    g.strokeStyle = TH.line(.55); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 3, yb - bh); g.lineTo(x, yb - bh + 3); g.lineTo(x, yb); g.lineTo(x + bw, yb); g.lineTo(x + bw, yb - bh); g.stroke(); g.lineWidth = 1;
  };
  // hot plate / magnetic stirrer: cx centre, yb bench, top plate glows when on
  const hotplate = (g, cx, yb, pw, ph, heat) => {
    g.fillStyle = TH.pick('#3b2d55', '#8f8a9c'); rr(g, cx - pw / 2, yb - ph, pw, ph, 4); g.fill();
    const hot = cl(heat || 0); g.fillStyle = hot > 0.02 ? 'rgb(' + Math.round(lerp(TH.light ? 120 : 75, 235, hot)) + ',' + Math.round(lerp(TH.light ? 115 : 65, 90, hot)) + ',' + Math.round(lerp(TH.light ? 125 : 95, 50, hot)) + ')' : TH.pick('#4a3e63', '#77727f');
    g.fillRect(cx - pw * 0.46, yb - ph - 3, pw * 0.92, 4);
    g.fillStyle = TH.pick('#c9b8e6', '#5d5866'); for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(cx - pw * 0.25 + i * pw * 0.5, yb - ph * 0.45, Math.max(2.5, ph * 0.18), 0, TAU); g.fill(); }
    if (hot > 0.05) { g.fillStyle = '#ff6a3d'; g.beginPath(); g.arc(cx, yb - ph * 0.45, 2, 0, TAU); g.fill(); }
  };
  // Buchner funnel on a filter (Buchner) flask with a rubber cone, the side arm and the thick-walled vacuum tubing to the water pump
  const buchner = (g, cx, yb, s, o) => {
    o = o || {}; const fb = s * 0.62, fh = s * 0.62, neckY = yb - fh, fw = s * 0.62, fTop = neckY - s * 0.36, plateY = neckY - s * 0.1;
    // vacuum tubing from the side arm, leaving the picture towards the pump
    const armY = neckY + fh * 0.2, armX = cx + fb * 0.13 + s * 0.12;
    g.strokeStyle = TH.pick('#5a4a3a', '#6b5a48'); g.lineWidth = Math.max(4, s * 0.06); g.beginPath(); g.moveTo(armX, armY); g.bezierCurveTo(armX + s * 0.3, armY, armX + s * 0.2, yb - 4, (o.tubeTo || armX + s * 0.7), yb - 4); g.stroke(); g.lineWidth = 1;
    // flask (thick-walled conical) with the side arm
    flask(g, cx, yb, fb, fh, o.filtCol || '#dbe9f2', o.filtrate || 0, { a: 0.7 });
    g.strokeStyle = TH.line(.6); g.lineWidth = 2; g.beginPath(); g.moveTo(cx + fb * 0.15, armY - 2); g.lineTo(armX, armY - 2); g.moveTo(cx + fb * 0.15, armY + 3); g.lineTo(armX, armY + 3); g.stroke(); g.lineWidth = 1;
    // rubber cone (Gooch adapter)
    g.fillStyle = TH.pick('#3a3140', '#55505c'); g.beginPath(); g.moveTo(cx - fb * 0.2, neckY + 2); g.lineTo(cx + fb * 0.2, neckY + 2); g.lineTo(cx + fb * 0.13, neckY + s * 0.08); g.lineTo(cx - fb * 0.13, neckY + s * 0.08); g.fill();
    // porcelain funnel: cylindrical bowl above the flat perforated plate, short stem
    g.fillStyle = TH.pick('#e9e6df', '#f7f5f0'); g.strokeStyle = TH.line(.5);
    g.beginPath(); g.moveTo(cx - fw / 2, fTop); g.lineTo(cx - fw / 2, plateY - 2); g.lineTo(cx - fw * 0.12, neckY); g.lineTo(cx - fw * 0.06, neckY + s * 0.14); g.lineTo(cx + fw * 0.06, neckY + s * 0.14); g.lineTo(cx + fw * 0.12, neckY); g.lineTo(cx + fw / 2, plateY - 2); g.lineTo(cx + fw / 2, fTop); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = TH.pick('#a9a398', '#c9c3b6'); g.fillRect(cx - fw / 2 + 3, fTop + 2, fw - 6, plateY - fTop - 3);
    g.fillStyle = '#fbfbf8'; g.fillRect(cx - fw / 2 + 4, plateY - 4, fw - 8, 1.5);
    const ins = fw / 2 - 3; if (o.slurry > 0) { const ly = lerp(plateY - 3, fTop + 4, cl(o.slurry)); g.fillStyle = K.rgba(o.slurryCol || '#e8eef2', 0.85); g.fillRect(cx - ins, ly, ins * 2, plateY - 3 - ly); }
    if (o.cake > 0) { const ch = Math.max(2, s * 0.08 * o.cake); g.fillStyle = K.rgba(o.cakeCol || '#f6f6f2', 0.98); g.fillRect(cx - ins, plateY - 3 - ch, ins * 2, ch); g.fillStyle = 'rgba(160,160,150,.6)'; for (let i = 0; i < 24; i++) g.fillRect(cx - ins + hash(i) * (ins * 2 - 2), plateY - 3 - ch + hash(i + 9) * (ch - 1), 1.6, 1.2); g.strokeStyle = 'rgba(90,90,90,.35)'; g.strokeRect(cx - ins, plateY - 3 - ch, ins * 2, ch); }
    g.strokeStyle = TH.pick('rgba(80,70,90,.6)', 'rgba(80,70,90,.5)'); g.setLineDash([2, 3]); g.beginPath(); g.moveTo(cx - ins, plateY - 2); g.lineTo(cx + ins, plateY - 2); g.stroke(); g.setLineDash([]);
    if (o.drip) { const p = (o.t * 2.2) % 1; drop(g, cx, neckY + s * 0.15, yb - fh * 0.74 * (o.filtrate || 0) - 2, p, o.filtCol || '#dbe9f2'); }
    return { top: fTop, plateY, fw, neckY };
  };

  // ================================================================ identification of an organic compound
  // sol: [water, 5% NaOH, 5% NaHCO3, 5% HCl] as 's' soluble, 'p' partly/sparingly, 'i' insoluble, 'e' soluble with effervescence
  const ORG = {
    benzoic: { name: 'benzoic acid', state: 'White crystalline flakes; faint odour.', mp: 122, el: '', sol: 'pspi', t: { nahco3: 'Brisk effervescence (CO₂): a carboxylic acid.', fecl3: 'Buff (flesh-coloured) precipitate of iron(III) benzoate (after neutralising).' } },
    salicylic: { name: 'salicylic acid', state: 'White needles; odourless.', mp: 159, el: '', sol: 'pspi', t: { nahco3: 'Effervescence (CO₂): a carboxylic acid.', fecl3: 'Intense violet colour: a phenolic –OH.', br2: 'Bromine water decolourised; white precipitate.', kmno4: 'Decolourised slowly.', can: 'Brown precipitate (phenolic –OH).' } },
    oxalic: { name: 'oxalic acid dihydrate', state: 'Colourless crystals; odourless.', mp: 101, el: '', sol: 'ssss', t: { nahco3: 'Brisk effervescence (CO₂).', kmno4: 'Decolourised slowly (fast on warming with acid, with effervescence of CO₂).' } },
    cinnamic: { name: 'cinnamic acid', state: 'White crystals; faint balsamic odour.', mp: 133, el: '', sol: 'pspi', t: { fecl3: 'Buff precipitate (iron(III) salt of the carboxylic acid, after neutralising).', nahco3: 'Effervescence (CO₂): a carboxylic acid.', br2: 'Bromine water decolourised without a precipitate: C=C addition.', kmno4: 'Cold alkaline KMnO₄ decolourised, brown MnO₂ (Baeyer test): unsaturation.' } },
    phenol: { name: 'phenol', state: 'Colourless to pinkish deliquescent crystals; characteristic “carbolic” odour.', mp: 41, el: '', sol: 'psii', t: { fecl3: 'Violet colour: a phenol.', br2: 'Bromine water decolourised at once; white precipitate of 2,4,6-tribromophenol.', can: 'Brown/green-brown precipitate (phenol).', kmno4: 'Decolourised.', phthalein: 'Pink-red in NaOH: phenolphthalein formed.' } },
    naphthol: { name: 'β-naphthol (2-naphthol)', state: 'White to pinkish flakes; faint phenolic odour.', mp: 123, el: '', sol: 'isii', t: { fecl3: 'Green colour, then a white turbidity.', br2: 'Bromine water decolourised.', can: 'Brown precipitate (phenol).', kmno4: 'Decolourised.' } },
    resorcinol: { name: 'resorcinol', state: 'White crystals, turning pinkish; odourless.', mp: 110, el: '', sol: 'ssss', t: { fecl3: 'Blue-violet colour: a phenol.', br2: 'Bromine water decolourised; white precipitate.', can: 'Brown precipitate (phenol).', kmno4: 'Decolourised.', phthalein: 'Intense green fluorescence in NaOH: fluorescein formed (resorcinol).' } },
    acetanilide: { name: 'acetanilide', state: 'White shiny flakes; odourless.', mp: 114, el: 'N', sol: 'piii', t: { naohheat: 'No ammonia. On prolonged boiling, oily drops and the smell of aniline (amide hydrolysis to aniline + acetate).' } },
    benzamide: { name: 'benzamide', state: 'White crystals; odourless.', mp: 128, el: 'N', sol: 'piii', t: { naohheat: 'Ammonia evolved on warming (turns red litmus blue): a primary amide.' } },
    urea: { name: 'urea', state: 'White crystals; odourless.', mp: 133, el: 'N', sol: 'ssss', t: { naohheat: 'Ammonia evolved on warming.', biuret: 'Heated dry, then CuSO₄ + NaOH: violet colour (biuret).' } },
    glucose: { name: 'glucose', state: 'White crystalline powder; sweet taste (do not taste in the lab).', mp: 146, el: '', sol: 'ssss', t: { molisch: 'Violet ring at the junction (carbohydrate).', fehling: 'Red precipitate of Cu₂O: a reducing sugar.', tollens: 'Silver mirror.', kmno4: 'Decolourised.' }, note: 'chars on strong heating' },
    naphthalene: { name: 'naphthalene', state: 'White shiny flakes; strong mothball odour; sublimes.', mp: 80, el: '', sol: 'iiii', t: {} },
    dnb: { name: 'm-dinitrobenzene', state: 'Pale yellow needles; odourless.', mp: 90, el: 'N', sol: 'iiii', t: { nitro: 'Zn/NH₄Cl, then Tollens: grey-black precipitate (Mulliken–Barker): a nitro group. With acetone and NaOH: violet colour (Janovsky, typical of m-dinitro compounds).' } },
    sulfanilic: { name: 'sulfanilic acid', state: 'White to greyish crystals; odourless.', mp: 288, el: 'NS', sol: 'pspi', t: { nahco3: 'Slow effervescence: an acidic –SO₃H group.', azo: 'Diazotised, then coupled with alkaline β-naphthol: orange-red dye (a primary aromatic amine).' } },
    acetone: { name: 'acetone', liquid: true, state: 'Colourless mobile liquid; sweet, pungent odour.', bp: 56, el: '', sol: 'ssss', t: { dnp: 'Yellow-orange precipitate (2,4-DNP derivative): a carbonyl.', iodoform: 'Yellow precipitate of CHI₃ with an antiseptic smell: CH₃CO– group.' } },
    ethanol: { name: 'ethanol', liquid: true, state: 'Colourless liquid; characteristic spirit odour.', bp: 78, el: '', sol: 'ssss', t: { iodoform: 'Yellow precipitate of CHI₃: CH₃CH(OH)– group.', can: 'Red colour with ceric ammonium nitrate: an alcohol.' } },
    benzaldehyde: { name: 'benzaldehyde', liquid: true, state: 'Colourless to pale yellow oily liquid; bitter-almond odour.', bp: 178, el: '', sol: 'iiii', t: { dnp: 'Orange-red precipitate: a carbonyl.', tollens: 'Silver mirror: an aldehyde.', kmno4: 'Decolourised.' } },
    acetophenone: { name: 'acetophenone', liquid: true, state: 'Colourless liquid (solidifies at 20 °C); sweet, orange-blossom odour.', bp: 202, el: '', sol: 'iiii', t: { dnp: 'Orange precipitate: a carbonyl.', iodoform: 'Yellow precipitate of CHI₃: a methyl ketone.' } },
    aniline: { name: 'aniline', liquid: true, state: 'Colourless oily liquid that darkens to brown on standing; fishy amine odour.', bp: 184, el: 'N', sol: 'piis', t: { azo: 'Diazotised at 0–5 °C, then coupled with alkaline β-naphthol: brilliant orange-red dye (primary aromatic amine).', br2: 'Bromine water decolourised; white precipitate of 2,4,6-tribromoaniline.', carbylamine: 'Warmed with CHCl₃ and alcoholic KOH: offensive smell of phenyl isocyanide (primary amine). (Do in a fume cupboard.)', kmno4: 'Decolourised.' } },
    chlorobenzene: { name: 'chlorobenzene', liquid: true, state: 'Colourless liquid; faint almond-like odour; heavier than water.', bp: 132, el: 'Cl', sol: 'iiii', t: {} },
    nitrobenzene: { name: 'nitrobenzene', liquid: true, state: 'Pale yellow oily liquid; bitter-almond odour; heavier than water.', bp: 211, el: 'N', sol: 'iiii', t: { nitro: 'Zn/NH₄Cl, then Tollens: grey-black precipitate (Mulliken–Barker): a nitro group.' } },
  };
  // compounds that contain oxygen (for the element summary)
  const ORGO = { benzoic: 1, salicylic: 1, oxalic: 1, cinnamic: 1, phenol: 1, naphthol: 1, resorcinol: 1, acetanilide: 1, benzamide: 1, urea: 1, glucose: 1, dnb: 1, sulfanilic: 1, acetone: 1, ethanol: 1, benzaldehyde: 1, acetophenone: 1, nitrobenzene: 1 };
  const OT = [
    ['look', 'Preliminary', 'Appearance and odour'], ['mpbp', 'Preliminary', 'Melting or boiling point'], ['sol', 'Preliminary', 'Solubility (water, NaOH, NaHCO₃, HCl)'], ['lass', 'Preliminary', 'Lassaigne’s test (N, S, halogens)'],
    ['nahco3', 'Functional groups', 'NaHCO₃ solution'], ['fecl3', 'Functional groups', 'Neutral FeCl₃'], ['br2', 'Functional groups', 'Bromine water'], ['kmno4', 'Functional groups', 'Dilute KMnO₄ (Baeyer)'],
    ['dnp', 'Functional groups', '2,4-Dinitrophenylhydrazine'], ['tollens', 'Functional groups', 'Tollens’ reagent'], ['fehling', 'Functional groups', 'Fehling’s solution'], ['iodoform', 'Functional groups', 'Iodoform test (I₂ + NaOH)'],
    ['can', 'Functional groups', 'Ceric ammonium nitrate'], ['naohheat', 'Functional groups', 'Warm with NaOH (amide test)'], ['azo', 'Functional groups', 'Diazotisation + β-naphthol (azo dye)'], ['carbylamine', 'Functional groups', 'Carbylamine test'],
    ['nitro', 'Functional groups', 'Mulliken–Barker (nitro)'], ['molisch', 'Functional groups', 'Molisch’s test'], ['biuret', 'Functional groups', 'Biuret test'], ['phthalein', 'Functional groups', 'Phthalein test'],
  ];
  const NEG = { nahco3: 'No effervescence.', fecl3: 'No characteristic colour.', br2: 'Bromine colour remains.', kmno4: 'Purple colour remains.', dnp: 'No precipitate.', tollens: 'No silver mirror.', fehling: 'Blue colour remains; no red precipitate.', iodoform: 'No yellow precipitate.', can: 'No colour change (stays yellow).', naohheat: 'No ammonia evolved.', azo: 'No dye formed.', carbylamine: 'No offensive odour.', nitro: 'No black precipitate.', molisch: 'No violet ring.', biuret: 'No violet colour.', phthalein: 'No characteristic colour or fluorescence.' };
  // how each functional-group test looks in the tube: reagent colour, what a positive test shows, warming / flame / ice / layering
  const TV = {
    nahco3: { r: '#eef2f6', pos: { bub: 1 } },
    fecl3: { r: '#efd27a', pos: (id) => ({ benzoic: { ppt: '#d9a679', col: '#e8c890' }, cinnamic: { ppt: '#d9a679', col: '#e8c890' }, resorcinol: { col: '#4b3b9a' }, naphthol: { col: '#6a9a5a', turbid: '#f2f2f2' } }[id] || { col: '#7a2f9a' }) },
    br2: { r: '#e69a2e', pos: (id, txt) => (/precipitate/.test(txt) ? { col: '#f4f4f0', ppt: '#f6f6f2' } : { col: '#f4f4f0' }) },
    kmno4: { r: '#7b2a8f', pos: { col: '#e6dccb', ppt: '#7a5a32' } },
    dnp: { r: '#f2c35a', pos: (id) => ({ ppt: id === 'acetone' ? '#f5b52a' : '#e8741e' }) },
    tollens: { r: '#eef2f6', warm: 1, pos: { mirror: 1 } },
    fehling: { r: '#2f6fd8', warm: 1, pos: { col: '#7a9ab0', ppt: '#b8401c' } },
    iodoform: { r: '#c88a3a', pos: { col: '#f4ecd8', ppt: '#f2d64a' }, neg: { col: '#f2ecd8' } },
    can: { r: '#f2c94c', pos: (id) => (id === 'ethanol' ? { col: '#c0392b' } : { col: '#c9a24a', ppt: '#6a3f1e' }) },
    naohheat: { r: '#eef2f6', flame: 1, pos: (id) => (id === 'acetanilide' ? { oil: 1 } : { litmus: 1, vap: 1 }) },
    azo: { r: '#f0e6c8', ice: 1, pos: { ppt: '#e0602a', col: '#f0a060' } },
    carbylamine: { r: '#eef2f6', warm: 1, pos: { smell: 1 } },
    nitro: { r: '#eef2f6', warm: 1, pos: { ppt: '#33302e', col: '#c8c8c8' } },
    molisch: { r: '#eef2f6', layer: 1, pos: { ring: '#7a2f9a' } },
    biuret: { r: '#9cc0ef', pos: { col: '#8a4fc0' } },
    phthalein: { r: '#eef2f6', pos: (id) => (id === 'resorcinol' ? { col: '#d8f070', glow: 1 } : { col: '#e0457a' }) },
  };
  const SOLW = { s: 'soluble', p: 'sparingly soluble', i: 'insoluble', e: 'soluble with effervescence' };
  function orgObserve(id, test) {
    const o = ORG[id];
    if (test === 'look') return o.state;
    if (test === 'mpbp') return o.liquid ? 'Boils at ' + (o.bp - 0.5 + Math.random()).toFixed(0) + '–' + (o.bp + 1).toFixed(0) + ' °C.' : o.mp > 250 ? 'Does not melt below 280 °C; darkens and decomposes.' : 'Melts sharply at ' + (o.mp - 1).toFixed(0) + '–' + o.mp.toFixed(0) + ' °C.' + (o.note ? ' (' + o.note + ')' : '');
    if (test === 'sol') { const t = ['water', '5 % NaOH', '5 % NaHCO₃', '5 % HCl'], s = o.sol.split(''); if (o.t.nahco3 && s[2] === 's') s[2] = 'e'; return t.map((x, i) => x + ': ' + SOLW[s[i]]).join('; ') + '.' + (s[0] === 's' ? ' (Soluble in water, so solubility in the acid and base solutions says nothing about acidity: use the NaHCO₃ effervescence and functional-group tests.)' : ''); }
    if (test === 'lass') { const e = o.el; return 'Nitrogen: ' + (e.includes('N') ? 'Prussian-blue colour (present)' : 'no blue colour (absent)') + '. Sulfur: ' + (e.includes('S') ? 'violet with sodium nitroprusside; black PbS with lead acetate (present)' : 'no violet colour (absent)') + '. Halogen: ' + (e.includes('Cl') ? 'white precipitate with AgNO₃ after boiling with HNO₃, soluble in NH₃ (chlorine present)' : 'no precipitate with AgNO₃ (absent)') + '.'; }
    return o.t[test] || NEG[test];
  }
  PX.add({
    id: 'organic-id', area: 'Organic chemistry', title: 'Identify an organic compound', short: 'Lassaigne’s test, solubility, functional groups, mp/bp', get aspect() { return PHONE() ? 0.78 : 0.42; },
    steps: ['Start with the preliminary tests: appearance and odour, melting or boiling point, and solubility in water, NaOH, NaHCO₃ and HCl. Solubility classifies the compound: acids dissolve in NaOH (strong acids also in NaHCO₃), bases in HCl, neutral compounds in neither.', 'Lassaigne’s test: fuse with sodium so that N, S and halogens become NaCN, Na₂S and NaX, which are tested in the aqueous extract.', 'Then do only the functional-group tests that make sense for what you have found.', 'Finally compare your observations and the melting or boiling point with the candidates and name the compound.'],
    custom(api, S) {
      const st = (S.o = { id: pick(Object.keys(ORG)), log: [] });
      const render = () => {
        let grp = '', h = '';
        OT.forEach(([id, g, label]) => { if (g !== grp) { grp = g; h += '<p class="lbl" style="margin:8px 0 4px;width:100%;font-size:.72rem;letter-spacing:.1em;color:var(--faint);text-transform:uppercase;font-weight:700">' + g + '</p>'; } h += btn(id, label, false, st.log.some((x) => x.id === id) ? ' aria-pressed="true"' : ''); });
        api.$('actions').innerHTML = h + '<p style="width:100%;margin:6px 0 0"></p>' + btn('new', 'New unknown');
        api.table('Notebook (' + st.log.length + ' tests)', [{ k: 'label', label: 'Test' }, { k: 'obs', label: 'Observation' }], st.log);
      };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'new') { st.id = pick(Object.keys(ORG)); st.log = []; st.cur = null; render(); api.msg(''); return; }
        const t = OT.find((x) => x[0] === b.dataset.a), obs = orgObserve(st.id, t[0]); st.cur = { id: t[0], t0: S.t };
        if (!st.log.some((x) => x.id === t[0])) st.log.push({ id: t[0], label: t[2], obs });
        api.msg('<b>' + esc(t[2]) + ':</b> ' + esc(obs)); render();
      };
      const names = Object.keys(ORG).map((k) => ORG[k].name).sort();
      api.custom('<h4 class="lbl-sum" style="padding-top:14px">Your conclusion</h4><div class="answer-form">' + sel('oN', 'The compound is', [['', 'choose…']].concat(names.map((n) => [n, n])), '') + '<button type="button" class="btn-sm primary" id="oCheck">Check</button></div><div id="oVerdict"></div>');
      api.$('oCheck').onclick = () => {
        const v = api.$('oN').value, o = ORG[st.id]; if (!v) return;
        const ok = v === o.name, keyTests = Object.keys(o.t).map((k) => OT.find((x) => x[0] === k)[2] + ': ' + o.t[k]);
        api.$('oVerdict').innerHTML = '<div class="callout ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'Correct: ' : 'Not quite. It was ') + '<b>' + esc(o.name) + '</b>' + (o.liquid ? ' (b.p. ' + o.bp + ' °C)' : o.mp > 250 ? '' : ' (m.p. ' + o.mp + ' °C)') + '.</div><div class="work-lines">' + ['Elements: ' + ['C', 'H'].concat(ORGO[st.id] ? ['O'] : [], o.el.split('').filter(Boolean)).join(', '), 'Solubility: ' + orgObserve(st.id, 'sol')].concat(keyTests.length ? keyTests : ['No functional-group test is positive: a neutral hydrocarbon or aryl halide; the m.p./b.p. and Lassaigne’s test decide.']).map(esc).join('<br>') + '</div>';
      };
      render();
    },
    draw(g, w, h, s, c, S) {
      const st = S.o; if (!st) return; const o = ORG[st.id], cur = st.cur, ph = PHONE(), t = S.t, yb = h * 0.94;
      bench(g, w, h, yb);
      const T = cur ? t - cur.t0 : 99, test = cur ? cur.id : null, pos = test && !!o.t[test], txt = test ? (o.t[test] || '') : '';
      const mixC = (a, b, k) => { const p = C.hex2rgb(a), q = C.hex2rgb(b); return '#' + [0, 1, 2].map((i) => Math.round(lerp(p[i], q[i], cl(k))).toString(16).padStart(2, '0')).join(''); };
      const tw = Math.max(18, Math.min(w * 0.045, 34)), th = Math.min(h * 0.6, tw * 6.5);
      // a test tube with contents: o = { col, lvl, ppt, pptCol, turbid, bub, mirror, ring, lower, oil, glow }
      const tube = (x, top, ang, q) => {
        const bot = top + th; g.save(); g.translate(x, top); g.rotate(ang); g.translate(-x, -top);
        const path = () => { g.beginPath(); g.moveTo(x - tw / 2, top); g.lineTo(x - tw / 2, bot - tw / 2); g.arc(x, bot - tw / 2, tw / 2, Math.PI, 0, true); g.lineTo(x + tw / 2, top); };
        g.fillStyle = glassFill(); path(); g.fill(); g.save(); path(); g.clip();
        const ly = bot - th * (q.lvl || 0.3);
        if (q.lvl) { g.fillStyle = K.rgba(q.col || '#eef2f6', 0.85); g.fillRect(x - tw, ly, tw * 2, th); g.strokeStyle = TH.hi(.4); g.beginPath(); g.moveTo(x - tw, ly); g.lineTo(x + tw, ly); g.stroke(); }
        if (q.glow) { const gr = g.createRadialGradient(x, ly + th * 0.15, 1, x, ly + th * 0.15, tw * 1.5); gr.addColorStop(0, 'rgba(200,255,90,' + 0.7 * q.glow + ')'); gr.addColorStop(1, 'rgba(200,255,90,0)'); g.fillStyle = gr; g.fillRect(x - tw, ly, tw * 2, th); }
        if (q.lower) { g.fillStyle = K.rgba(q.lower, 0.85); g.fillRect(x - tw, bot - th * 0.12, tw * 2, th); if (q.ring) { g.fillStyle = K.rgba(q.ring, 0.95 * q.ringK); g.fillRect(x - tw, bot - th * 0.12 - 5, tw * 2, 8); } }
        if (q.turbid) { g.fillStyle = K.rgba(q.turbCol || '#f4f4f0', 0.65 * q.turbid); g.fillRect(x - tw, ly + 2, tw * 2, th); }
        if (q.ppt) { const pk = q.ppt, py = bot - th * 0.09 * pk; g.fillStyle = K.rgba(q.pptCol || '#f4f4f0', 0.95); g.beginPath(); g.moveTo(x - tw, bot); g.lineTo(x - tw, py + 2); g.quadraticCurveTo(x, py - 3, x + tw, py + 2); g.lineTo(x + tw, bot); g.fill(); for (let i = 0; i < 10 * pk; i++) { g.fillRect(x - tw * 0.4 + hash(i) * tw * 0.8, lerp(ly + 4, py, (t * 0.4 + hash(i + 3)) % 1), 2, 2); } }
        if (q.oil) { g.fillStyle = 'rgba(225,200,140,.9)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x - tw * 0.3 + i * tw * 0.15, ly + 3, 2 + (i % 2), 0, TAU); g.fill(); } }
        if (q.layerTop) { g.fillStyle = K.rgba(q.layerTop, 0.9); g.fillRect(x - tw, ly - th * 0.05, tw * 2, th * 0.05); }
        if (q.bub) for (let i = 0; i < 12 * q.bub; i++) { const p = (t * 1.5 + hash(i)) % 1; g.strokeStyle = TH.pick('rgba(255,255,255,.85)', 'rgba(60,90,140,.6)'); g.beginPath(); g.arc(x - tw * 0.35 + hash(i + 7) * tw * 0.7, lerp(bot - 4, ly + 2, p), 1.2 + hash(i + 2) * 1.6, 0, TAU); g.stroke(); }
        g.restore();
        if (q.mirror) { const gr = g.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0); gr.addColorStop(0, 'rgba(120,120,130,' + q.mirror + ')'); gr.addColorStop(0.35, 'rgba(235,235,240,' + q.mirror + ')'); gr.addColorStop(0.7, 'rgba(110,110,120,' + q.mirror + ')'); gr.addColorStop(1, 'rgba(200,200,210,' + q.mirror + ')'); g.fillStyle = gr; path(); g.save(); g.clip(); g.fillRect(x - tw, ly - 2, tw * 2, th); g.restore(); }
        g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; path(); g.stroke(); g.lineWidth = 1;
        if (q.holder) { g.fillStyle = TH.pick('#9b7a52', '#b08a5e'); g.fillRect(x + tw / 2, top + th * 0.12, tw * 2.6, 5); g.fillRect(x - tw / 2 - 3, top + th * 0.08, tw + 6, 6); g.fillStyle = TH.pick('#5b7fd6', '#6f93e8'); rr(g, x + tw * 2.4, top + th * 0.06, tw * 1.1, tw * 0.8, tw * 0.3); g.fill(); }
        if (q.litmus != null) { g.fillStyle = mixC('#d84a4a', '#3a64c8', q.litmus); g.fillRect(x - 2, top - th * 0.22, 5, th * 0.24); }
        g.restore();
      };
      const cx = w * (ph ? 0.4 : 0.36), top = yb - 6 - th;
      // wooden test-tube rack: base board and a top rail with holes (drawn in front of the tubes)
      const rackBack = (x0, x1) => { g.fillStyle = TH.pick('#7a5c3c', '#b08a5e'); g.fillRect(x0, yb - 6, x1 - x0, 6); g.fillRect(x0, yb - th * 0.5, 5, th * 0.5); g.fillRect(x1 - 5, yb - th * 0.5, 5, th * 0.5); };
      const rackFront = (x0, x1) => { g.fillStyle = TH.pick('#8a6a46', '#c49c6c'); g.fillRect(x0, yb - th * 0.5, x1 - x0, 8); };
      let cap = '', rk = null;
      if (!test) {
        rk = [cx - tw * 2, cx + tw * 2]; rackBack(rk[0], rk[1]); tube(cx, top, 0, { lvl: 0.18, col: o.liquid ? '#eef2f6' : '#f4f4f2' }); cap = 'Choose a test. A little of the unknown is in the test tube.';
      } else if (test === 'look') {
        const COLS = { dnb: '#f2e6a0', nitrobenzene: '#f0dc80', aniline: '#c9a26a', benzaldehyde: '#f4eccc', phenol: '#f5e0e0', naphthol: '#f5ecec', resorcinol: '#f6eeee', glucose: '#fafafa' }, col = COLS[st.id] || (o.liquid ? '#eef2f6' : '#f8f8f6');
        if (o.liquid) { rk = [cx - tw * 2, cx + tw * 2]; rackBack(rk[0], rk[1]); tube(cx, top, 0, { lvl: 0.35, col }); }
        else { const gw = Math.min(w * 0.22, 160); g.fillStyle = glassFill(); g.strokeStyle = TH.line(.6); g.beginPath(); g.ellipse(cx, yb - 8, gw / 2, gw * 0.1, 0, 0, Math.PI); g.fill(); g.stroke(); for (let i = 0; i < 40; i++) { g.fillStyle = K.rgba(col, 0.95); g.save(); g.translate(cx - gw * 0.28 + hash(i) * gw * 0.56, yb - 9 - hash(i + 4) * gw * 0.05); g.rotate(hash(i + 8) * 3); g.fillRect(-3, -1, st.id === 'dnb' || st.id === 'salicylic' ? 9 : 5, st.id === 'dnb' || st.id === 'salicylic' ? 1.5 : 3); g.restore(); } }
        cap = o.state;
      } else if (test === 'mpbp') {
        const bx = cx - w * 0.12, bw = w * 0.24, bh = h * 0.42, by = yb - bh, final = o.liquid ? o.bp : o.mp > 250 ? 280 : o.mp, Tn = lerp(25, final, ease(span(T, 0, 3.2)));
        g.fillStyle = TH.pick('#3b2d55', '#8f8a9c'); rr(g, bx, by, bw, bh, 8); g.fill(); g.fillStyle = '#0d0618'; rr(g, bx + bw * 0.08, by + bh * 0.12, bw * 0.5, bh * 0.25, 4); g.fill();
        g.fillStyle = '#7cf0b4'; g.font = '700 ' + Math.max(12, bh * 0.14) + 'px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(Tn.toFixed(1) + ' °C', bx + bw * 0.33, by + bh * 0.3);
        g.fillStyle = TH.pick('#1d1530', '#4a4252'); g.beginPath(); g.arc(bx + bw * 0.8, by + bh * 0.25, bh * 0.13, 0, TAU); g.fill(); g.strokeStyle = TH.metal; g.lineWidth = 3; g.stroke(); g.lineWidth = 1;
        const melted = T > 3.1; g.fillStyle = melted ? 'rgba(200,225,250,.7)' : '#f6f6f2'; g.fillRect(bx + bw * 0.8 - 2, by + bh * 0.2, 4, bh * (melted ? 0.06 : 0.1));
        lab(g, w, o.liquid ? 'heating block: fusion tube with an inverted capillary' : 'melting-point apparatus (capillary in a heated block)', bx + bw / 2, by - 8, 'center', 0.65);
        cap = orgObserve(st.id, 'mpbp');
      } else if (test === 'sol') {
        const names = ['water', 'NaOH', 'NaHCO₃', 'HCl'], sc = o.sol.split(''), shake = T < 1.6 ? Math.sin(t * 18) * 0.18 * (1 - T / 1.6) : 0, k = ease(span(T, 1.2, 3));
        if (o.t.nahco3 && sc[2] === 's') sc[2] = 'e';
        rk = [cx - tw * 6, cx + tw * 6]; rackBack(rk[0], rk[1]);
        const dense = st.id === 'chlorobenzene' || st.id === 'nitrobenzene';
        names.forEach((nm, i) => {
          const x = cx - tw * 4.5 + i * tw * 3, q = { lvl: 0.35, col: '#eef2f6' }, v = sc[i];
          if (v === 'i') { if (o.liquid) { if (dense) q.lower = '#efe2b4'; else q.layerTop = '#efe2b4'; } else { q.ppt = 1; q.pptCol = '#f6f6f2'; } }
          if (v === 'p') { q.turbid = 0.5 * k; q.ppt = 0.5; }
          if (v === 'e') q.bub = k;
          if (v === 's' || v === 'e') { if (!o.liquid && k < 1) { q.ppt = 1 - k; q.pptCol = '#f6f6f2'; } }
          tube(x, top, i % 2 ? -shake : shake, q); lab(g, w, nm, x, top - 6, 'center', 0.75);
        });
        cap = 'Shaken with each solvent: ' + orgObserve(st.id, 'sol');
      } else if (test === 'lass') {
        const bx = cx - w * 0.14, fx = bx, fy = yb - h * 0.2, el = o.el;
        burner(g, fx, fy, yb, Math.max(6, w * 0.012)); const fl = T < 2.4 ? 1 : 0; flame(g, fx, fy, Math.max(6, w * 0.012), h * 0.14 * fl, t);
        if (T < 2.8) { const glow = cl(T / 1.8), mv = ease(span(T, 2.2, 2.6)), ix = lerp(fx + 4, cx, mv), iy = lerp(fy - h * 0.1, yb - h * 0.08, mv); g.save(); g.translate(ix, iy); g.rotate(-0.5); g.fillStyle = 'rgb(' + Math.round(lerp(200, 255, glow)) + ',' + Math.round(lerp(210, 90, glow)) + ',' + Math.round(lerp(220, 40, glow)) + ')'; rr(g, -4, -h * 0.14, 8, h * 0.14, 4); g.fill(); g.strokeStyle = TH.line(.5); g.stroke(); g.fillStyle = TH.metal; g.fillRect(2, -h * 0.2, w * 0.1, 3); g.restore(); }
        const dw = Math.min(w * 0.14, 110); g.fillStyle = TH.pick('#e9e6df', '#f7f5f0'); g.beginPath(); g.ellipse(cx, yb - h * 0.05, dw / 2, h * 0.05, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(200,225,250,.6)'; g.fillRect(cx - dw * 0.42, yb - h * 0.055, dw * 0.84, 3);
        if (T > 2.5 && T < 3.6) for (let i = 0; i < 8; i++) { const p = (t * 1.4 + i / 8) % 1; g.fillStyle = 'rgba(230,235,240,' + 0.4 * (1 - p) + ')'; g.beginPath(); g.arc(cx - dw * 0.2 + hash(i) * dw * 0.4, yb - h * 0.07 - p * h * 0.2, 3 + p * 6, 0, TAU); g.fill(); }
        if (T > 2.6) for (let i = 0; i < 6; i++) { g.fillStyle = TH.line(.5); g.fillRect(cx - dw * 0.25 + hash(i + 20) * dw * 0.5, yb - h * 0.065, 4, 2); }
        const k = ease(span(T, 3.6, 5.2)), rx = cx + w * (ph ? 0.2 : 0.16);
        if (T > 3.4) rackBack(rx - tw * 1.5, rx + tw * 6.3);
        if (T > 3.4) [['N', el.includes('N') ? { col: mixC('#d8d890', '#1f3f9a', k), ppt: 0.6 * k, pptCol: '#1f3f9a' } : { col: '#d8d890' }], ['S', el.includes('S') ? { col: mixC('#eef2f6', '#7a2f9a', k) } : { col: '#eef2f6' }], ['X', el.includes('Cl') ? { col: '#eef2f6', turbid: k, ppt: 0.5 * k } : { col: '#eef2f6' }]].forEach((r, i) => { const x = rx + i * tw * 2.4; tube(x, top, 0, { lvl: 0.32, ...r[1] }); lab(g, w, r[0], x, top - 6, 'center', 0.8); });
        if (T > 3.4) rk = [rx - tw * 1.5, rx + tw * 6.3];
        cap = T < 2.2 ? 'Sodium fusion: the ignition tube with sodium and the compound is heated to red heat' : T < 3.4 ? 'Plunged red-hot into distilled water in a china dish: it cracks; boil and filter (the Lassaigne extract)' : 'Extract tested for N (FeSO₄, boil, H₂SO₄), S (sodium nitroprusside) and halogen (HNO₃, then AgNO₃)';
      } else {
        const V = TV[test], P = pos ? (typeof V.pos === 'function' ? V.pos(st.id, txt) : V.pos) : (V.neg || {}), k = ease(span(T, V.warm || V.flame ? 3.0 : 2.2, V.warm || V.flame ? 5.0 : 4.2));
        // the reagent bottle (dropping bottle) the reagent came from
        const RB = { nahco3: 'NaHCO₃ (5 %)', fecl3: 'neutral FeCl₃', br2: 'bromine water', kmno4: 'KMnO₄ (dil.)', dnp: '2,4-DNP reagent', tollens: 'Tollens’ reagent', fehling: 'Fehling’s A + B', iodoform: 'I₂ in KI, NaOH', can: 'ceric ammonium nitrate', naohheat: 'NaOH (10 %)', azo: 'NaNO₂ / HCl, β-naphthol', carbylamine: 'CHCl₃, alc. KOH', nitro: 'Zn, NH₄Cl; Tollens’', molisch: 'Molisch’s reagent', biuret: 'CuSO₄, NaOH', phthalein: 'phthalic anhydride' };
        if (!ph || w > 340) { const bx0 = w * 0.1, bH = th * 0.42, bW = bH * 0.5; g.fillStyle = TH.pick('#5a3a1c', '#7a4f26'); rr(g, bx0 - bW / 2, yb - bH, bW, bH * 0.85, 4); g.fill(); g.fillStyle = TH.pick('#1d1530', '#4a4252'); g.fillRect(bx0 - bW * 0.2, yb - bH * 1.05, bW * 0.4, bH * 0.22); g.fillStyle = K.rgba(V.r, 0.9); g.fillRect(bx0 - bW * 0.38, yb - bH * 0.5, bW * 0.76, bH * 0.3); lab(g, w, RB[test] || '', bx0, yb - bH * 1.05 - 8, 'center', 0.75); }
        const shake = T > 1.4 && T < 2.2 ? Math.sin(t * 20) * 0.2 : 0, bxw = cx + Math.max(tw * 5, w * 0.18), bw = tw * 4, bh = th * 0.5, wy = yb - h * 0.05 - 3, mv = V.warm ? ease(span(T, 2.2, 2.9)) : 0, held = V.flame ? ease(span(T, 2.0, 2.6)) : 0;
        if (V.warm) { hotplate(g, bxw, yb, bw * 1.3, h * 0.05, 0.6); g.fillStyle = TH.pick('rgba(140,180,240,.22)', 'rgba(120,160,220,.28)'); g.fillRect(bxw - bw / 2, wy - bh * 0.7, bw, bh * 0.7); for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; g.strokeStyle = 'rgba(220,225,235,' + 0.3 * (1 - p) + ')'; g.beginPath(); for (let j = 0; j < 6; j++) { const y = wy - bh - p * h * 0.15 - j * 3, x = bxw - bw * 0.3 + i * bw * 0.3 + Math.sin(j + t * 3) * 3; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
        if (V.ice) iceBath(g, cx - tw * 2, yb, tw * 4, th * 0.45, t);
        const fxB = cx + Math.max(tw * 4, w * 0.14); if (V.flame) { burner(g, fxB, yb - h * 0.16, yb, Math.max(6, w * 0.012)); flame(g, fxB, yb - h * 0.16, Math.max(6, w * 0.012), h * 0.13 * (T > 2.4 ? 1 : 0), t); }
        if (!V.ice) { rk = [cx - tw * 2, cx + tw * 2]; rackBack(rk[0], rk[1]); }
        const tx = lerp(cx, V.flame ? fxB - th * 0.62 : bxw, V.flame ? held : mv), top0 = V.ice ? yb - 4 - th : top, tTop = V.warm ? lerp(top0, wy - 4 - th, mv) - Math.sin(Math.PI * mv) * h * 0.12 : V.flame ? lerp(top0, yb - h * 0.27 - th * 0.73, held) : top0, tilt = V.flame ? -0.75 * held : 0;
        const col = P.col ? mixC(V.r, P.col, k) : V.r, q = { lvl: 0.32, col, holder: V.flame && held > 0.05 };
        if (P.ppt) { q.ppt = k; q.pptCol = P.ppt; q.turbid = k * 0.6 * (1 - span(T, 4.5, 6)); q.turbCol = P.ppt; }
        if (P.turbid) { q.turbid = k; q.turbCol = P.turbid; }
        if (P.bub) q.bub = 1 - span(T, 2.2, 7);
        if (P.mirror) q.mirror = 0.9 * k;
        if (P.oil) q.oil = k;
        if (P.glow) q.glow = k;
        if (V.layer) { q.lower = '#f4f4f4'; q.ring = P.ring || null; q.ringK = k; }
        if (V.flame) q.litmus = P.litmus ? k : 0;
        tube(tx, tTop, shake + tilt, q);
        if (V.warm) beaker(g, bxw - bw / 2, wy, bw, bh, '#cfe6f5', 0, { grad: false });
        if (T < 1.6) { const tipY = tTop - h * 0.04; dropper(g, cx, tipY, th * 0.55, Math.max(0, Math.sin(T * 6)), V.r); drop(g, cx, tipY + 2, tTop + th * 0.66, (T * 2) % 1, V.r); }
        if (V.layer && T > 1.6 && T < 2.4) { g.strokeStyle = 'rgba(240,240,240,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - tw * 0.4, top - h * 0.03); g.lineTo(cx - tw * 0.45, top + th * 0.8); g.stroke(); g.lineWidth = 1; }
        if (P.smell && k > 0.2) for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(150,190,90,' + 0.6 * k + ')'; g.beginPath(); for (let j = 0; j < 10; j++) { const y = tTop - j * 5 - 4, x = tx - 6 + i * 6 + Math.sin(j * 0.9 + t * 4 + i) * 4; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
        if ((P.vap || V.flame) && T > 2.4) for (let i = 0; i < 5; i++) { const p = (t * 0.8 + i / 5) % 1; g.fillStyle = 'rgba(225,230,240,' + 0.25 * (1 - p) + ')'; g.beginPath(); g.arc(tx - Math.sin(tilt) * th * 0.1 + i * 3 - 6, tTop - p * h * 0.12, 3 + p * 5, 0, TAU); g.fill(); }
        cap = (T < 1.6 ? 'Adding the reagent dropwise' : T < 2.2 ? 'Shaking the tube' : V.warm ? 'Warming in a hot-water bath' : V.flame ? 'Heating; moist red litmus paper held at the mouth' : V.layer ? 'Conc. H₂SO₄ poured carefully down the side: it forms a lower layer' : 'Watching for a change') + '. ' + (T > 3 ? orgObserve(st.id, test) : '');
      }
      if (rk) rackFront(rk[0], rk[1]);
      K.caption(cap);
    },
  });

  // ================================================================ melting and boiling points
  const MPS = { benzoic: ['benzoic acid', 122], naphthol: ['β-naphthol', 123], urea: ['urea', 133], cinnamic: ['cinnamic acid', 133] };
  const BPS = { acetone: ['acetone', 56], methanol: ['methanol', 65], ethanol: ['ethanol', 78], chlorobenzene: ['chlorobenzene', 132] };
  const SYN = { benzoic: ['benzoicacid', 'benzenecarboxylicacid'], naphthol: ['βnaphthol', 'betanaphthol', 'bnaphthol', '2naphthol', 'naphthalen2ol', '2hydroxynaphthalene'], urea: ['urea', 'carbamide'], cinnamic: ['cinnamicacid', '3phenylpropenoicacid', '3phenylprop2enoicacid', 'transcinnamicacid'], acetone: ['acetone', 'propanone', 'dimethylketone'], methanol: ['methanol', 'methylalcohol'], ethanol: ['ethanol', 'ethylalcohol'], chlorobenzene: ['chlorobenzene', 'phenylchloride'] };
  const nameOK = (v, key) => { const t = v.toLowerCase().replace(/[^a-zβ0-9]/g, ''); return SYN[key].some((x) => t === x || t === x.replace('acid', '')); };
  PX.add({
    id: 'mp-bp', area: 'Organic chemistry', title: 'Melting point and boiling point', short: 'Capillary melting point, mixed m.p., Siwoloboff b.p.', get aspect() { return PHONE() ? 0.85 : 0.55; },
    steps: ['Melting point: a little dry, powdered sample in a capillary sealed at one end, tied to the thermometer bulb in a Thiele tube (liquid paraffin). Heat quickly to about 15 °C below the expected m.p., then only 1–2 °C per minute.', 'Record the temperature when the first liquid appears and when the last solid disappears. A pure compound melts sharply (within 1–2 °C); impurities lower and broaden the range.', 'Mixed melting point: mix the unknown with an authentic sample. If they are the same compound the m.p. is unchanged; if different, it is depressed and broad.', 'Boiling point (Siwoloboff): a few drops in a fusion tube with an inverted capillary. Heat until a rapid stream of bubbles leaves the capillary, stop heating, and record the temperature at which bubbling stops and the liquid is sucked into the capillary: there the vapour pressure equals the atmospheric pressure.'],
    custom(api, S) {
      const st = (S.m = { mode: 'mp', unk: pick(Object.keys(MPS)), unkL: pick(Object.keys(BPS)), sample: 'unk', rate: 2, T: 95, run: 0, rec: [], phase: 0, heating: false, cool: false });
      const truthMp = () => { const u = MPS[st.unk][1]; if (st.sample === 'unk') return [u - 0.6, u + 0.4]; const same = st.sample === st.unk; return same ? [u - 0.6, u + 0.4] : [u - 11, u - 5]; };
      const render = () => {
        const sampleOpts = st.mode === 'mp' ? [['unk', 'unknown'], ...Object.keys(MPS).map((k) => [k, 'unknown + authentic ' + MPS[k][0] + ' (1 : 1)'])] : [['unkL', 'unknown liquid']];
        api.$('params').innerHTML = '<div class="two-col">' + sel('mMode', 'Measurement', [['mp', 'Melting point (Thiele tube)'], ['bp', 'Boiling point (Siwoloboff)']], st.mode) + sel('mS', 'Sample', sampleOpts, st.mode === 'mp' ? st.sample : 'unkL') + (st.mode === 'mp' ? sel('mR', 'Heating rate near the m.p.', [['2', '2 °C per minute (correct)'], ['10', '10 °C per minute (too fast)']], String(st.rate)) : '') + '</div>';
        api.$('actions').innerHTML = st.mode === 'mp' ? btn('heat', st.heating ? 'Pause heating' : 'Heat', true) + btn('start', 'First liquid appears') + btn('end', 'All melted') + btn('reset', 'New capillary') : btn('heat', st.heating ? 'Stop heating' : 'Heat', true) + btn('bpRec', 'Liquid enters the capillary') + btn('reset', 'Start again');
        api.table('Readings', [{ k: 'what', label: 'Sample' }, { k: 'r', label: 'Observed' }], st.rec);
        api.readouts([['Thermometer', st.T.toFixed(1) + ' °C'], ['Possible unknowns', st.mode === 'mp' ? Object.values(MPS).map((x) => x[0]).join(', ') : Object.values(BPS).map((x) => x[0] + ' (' + x[1] + ')').join(', ')]]);
      };
      const reset = () => { st.T = st.mode === 'mp' ? 95 : 40; st.heating = false; st.cool = false; st.phase = 0; st.s0 = null; render(); };
      api.$('params').oninput = (ev) => { if (ev.target.id === 'mMode') { st.mode = ev.target.value; reset(); } if (ev.target.id === 'mS') { st.sample = ev.target.value; reset(); } if (ev.target.id === 'mR') st.rate = +ev.target.value; };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
        if (a === 'reset') { reset(); api.msg(''); return; }
        if (a === 'heat') { if (st.mode === 'bp' && st.heating) { st.heating = false; st.cool = true; } else st.heating = !st.heating; render(); return; }
        const label = st.mode === 'mp' ? (st.sample === 'unk' ? 'unknown' : 'unknown + ' + MPS[st.sample][0]) : 'unknown liquid';
        if (a === 'start') { st.s0 = st.T; api.msg('First liquid noted at ' + st.T.toFixed(1) + ' °C.'); }
        if (a === 'end') { if (st.s0 == null) { api.msg('Note the start of melting first.', 'warn'); return; } st.rec.push({ what: label + (st.rate === 10 ? ' (fast heating)' : ''), r: st.s0.toFixed(1) + '–' + st.T.toFixed(1) + ' °C' }); st.heating = false; api.msg('Melting range ' + st.s0.toFixed(1) + '–' + st.T.toFixed(1) + ' °C recorded.'); st.s0 = null; }
        if (a === 'bpRec') { st.rec.push({ what: label, r: 'b.p. ' + st.T.toFixed(1) + ' °C' }); api.msg('Boiling point ' + st.T.toFixed(1) + ' °C recorded.'); }
        render(); answer();
      };
      const answer = () => {
        if (st.mode === 'mp') api.answer([{ id: 'n', label: 'The unknown solid is', text: true, accept: (v) => nameOK(v, st.unk), truthText: MPS[st.unk][0] + ' (m.p. ' + MPS[st.unk][1] + ' °C)' }], ['Two candidates melt at almost the same temperature, so the melting point alone cannot decide.', 'Mixed with the authentic sample of the same compound the m.p. is unchanged; mixed with the other it is lowered by several degrees and the range is broad (the second compound acts as an impurity).']);
        else api.answer([{ id: 'n', label: 'The unknown liquid is', text: true, accept: (v) => nameOK(v, st.unkL), truthText: BPS[st.unkL][0] + ' (b.p. ' + BPS[st.unkL][1] + ' °C)' }], ['The candidates boil at 56 (acetone), 65 (methanol), 78 (ethanol) and 132 °C (chlorobenzene): a careful Siwoloboff reading (±1 °C) separates them.', 'Liquids with boiling points within a few degrees of each other (e.g. ethyl acetate 77 °C and ethanol 78 °C) cannot be told apart this way: a chemical test is then needed.']);
      };
      S.mpTick = (dt) => {
        if (st.mode === 'mp') {
          if (st.heating) { const rate = st.T < MPS[st.unk][1] - 15 ? 60 : st.rate; st.T += (rate / 60) * dt * 20; }   // shown twenty times faster than real time
          if (st.heating && st.T > 160) st.heating = false;
        } else {
          const bp = BPS[st.unkL][1];
          if (st.heating) st.T += 0.8 * dt * 5; else if (st.cool) st.T -= 0.3 * dt * 5;
          if (st.T > bp + 25) st.heating = false;
          if (st.T < 25) st.cool = false;
        }
        if (Math.random() < 0.1) api.readouts([['Thermometer', st.T.toFixed(1) + ' °C'], ['Possible unknowns', st.mode === 'mp' ? Object.values(MPS).map((x) => x[0]).join(', ') : Object.values(BPS).map((x) => x[0] + ' (' + x[1] + ')').join(', ')]]);
      };
      S.mpState = () => {
        if (st.mode === 'mp') { const [a, b] = truthMp(), lag = 0.3 * (st.T < MPS[st.unk][1] - 15 ? 0 : st.rate), Ts = st.T - lag; return { melt: Math.max(0, Math.min(1, (Ts - a) / (b - a))), pre: cl(1 - (a - Ts) / 2) }; }
        const bp = BPS[st.unkL][1]; return { bubbles: st.T > bp ? Math.min(1, (st.T - bp) / 4) : 0, entered: !st.heating && st.cool && st.T < bp };
      };
      reset(); answer();
    },
    draw(g, w, h, s, c, S) {
      const st = S.m; if (!st) return; const dt = Math.min(0.1, S.t - (st.lt || S.t)); st.lt = S.t; S.mpTick && S.mpTick(dt); const ms = S.mpState();
      const LT = TH.light, ph = PHONE(), yb = h * 0.965, mp = st.mode === 'mp';
      // flame size follows the heating: strong while approaching, small near the m.p. (2 °C/min), medium if heated too fast
      const near = mp && st.T > MPS[st.unk][1] - 15, want = !st.heating ? 0 : !mp ? 0.9 : !near ? 1.25 : st.rate === 10 ? 0.85 : 0.5;
      st.hv = lerp(st.hv || 0, want, cl(dt * 3)); st.cp = ((st.cp || 0) + dt * (0.04 + 0.22 * st.hv)) % 1;
      bench(g, w, h, yb);
      // ---------- Thiele tube geometry
      const mx = w * (ph ? 0.29 : 0.25), tw = Math.max(16, Math.min(w * 0.05, 40)), top = h * 0.2, yU = h * 0.4, yL = h * 0.7, bot = h * 0.78, ax = mx + Math.max(40, w * 0.11), aw = Math.max(9, tw * 0.5), oilY = h * 0.3, r = aw * 1.6, ay = yU + (ax - mx) * 0.55;
      const OIL = LT ? '#f2e3b0' : '#4b3f27', OILHOT = LT ? '#f6dc95' : '#5c4a26';
      const rodX = mx - Math.max(34, w * 0.1); stand(g, rodX, h * 0.06, yb, Math.max(46, w * 0.12)); clamp(g, rodX, mx, top + h * 0.05, tw + 2);
      const armPath = () => { g.beginPath(); g.moveTo(mx + tw * 0.3, yU); g.lineTo(ax, ay); g.lineTo(ax, yL - r); g.quadraticCurveTo(ax, yL, ax - r, yL); g.lineTo(mx + tw * 0.3, yL); };
      g.lineJoin = 'round'; g.strokeStyle = TH.line(.55); g.lineWidth = aw + 3; armPath(); g.stroke();
      g.strokeStyle = st.hv > 0.1 ? OILHOT : OIL; g.lineWidth = aw - 1; armPath(); g.stroke();
      g.strokeStyle = TH.hi(.14); g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax - aw * 0.25, ay + aw); g.lineTo(ax - aw * 0.25, yL - r); g.stroke(); g.lineWidth = 1; g.lineJoin = 'miter';
      // main tube: oil up to oilY (above the upper junction), empty glass above
      const tubeIn = () => { g.beginPath(); g.moveTo(mx - tw / 2, top); g.lineTo(mx - tw / 2, bot - tw / 2); g.arc(mx, bot - tw / 2, tw / 2, Math.PI, 0, true); g.lineTo(mx + tw / 2, top); g.closePath(); };
      g.fillStyle = glassFill(); tubeIn(); g.fill();
      g.save(); tubeIn(); g.clip(); g.fillStyle = OIL; g.fillRect(mx - tw, oilY, tw * 2, bot); g.strokeStyle = TH.hi(.3); g.beginPath(); g.moveTo(mx - tw / 2, oilY); g.lineTo(mx + tw / 2, oilY); g.stroke(); g.restore();
      g.strokeStyle = TH.line(.55); g.lineWidth = 1.6; g.beginPath(); g.moveTo(mx - tw / 2, top); g.lineTo(mx - tw / 2, bot - tw / 2); g.arc(mx, bot - tw / 2, tw / 2, Math.PI, 0, true); g.lineTo(mx + tw / 2, yL + aw / 2);
      g.moveTo(mx + tw / 2, yL - aw / 2); g.lineTo(mx + tw / 2, yU + aw * 0.75); g.moveTo(mx + tw / 2, yU - aw * 0.6); g.lineTo(mx + tw / 2, top); g.stroke(); g.lineWidth = 1;
      // convection: oil heated at the bend rises up the arm, enters the main tube at the top junction and sinks past the thermometer bulb
      const loop = [[ax, yL - r * 0.4], [ax, ay + aw * 0.3], [mx + tw * 0.32, yU + aw * 0.1], [mx + tw * 0.25, yL - aw * 0.2], [ax - r, yL], [ax, yL - r * 0.4]];
      const segL = []; let tot = 0; for (let i = 1; i < loop.length; i++) { const l = Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]); segL.push(l); tot += l; }
      const at = (p) => { let d = p * tot; for (let i = 0; i < segL.length; i++) { if (d <= segL[i]) { const u = d / segL[i]; return [lerp(loop[i][0], loop[i + 1][0], u), lerp(loop[i][1], loop[i + 1][1], u)]; } d -= segL[i]; } return loop[0]; };
      for (let i = 0; i < 18; i++) { const p = (st.cp + i / 18) % 1, q = at(p), q2 = at((p + 0.012) % 1); g.strokeStyle = TH.hi(0.12 + 0.35 * cl(st.hv)); g.lineWidth = 1.4; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q2[0], q2[1]); g.stroke(); }
      g.lineWidth = 1;
      if (st.hv > 0.15) for (let i = 0; i < 3; i++) { const x0 = ax - aw * 0.3 + i * aw * 0.3; g.strokeStyle = 'rgba(255,190,120,' + 0.25 * st.hv + ')'; g.beginPath(); for (let k = 0; k <= 8; k++) { const y = yL - r * 0.2 - k * (yL - ay) * 0.06, x = x0 + Math.sin(k * 1.3 + S.t * 6 + i) * aw * 0.12; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      // flame at the bend of the side arm (never under the main tube)
      const bw = Math.max(6, w * 0.012), gap = Math.max(16, h * 0.05), fy = yL + aw / 2 + gap, hk = cl(st.hv * 5); burner(g, ax, fy, yb, bw); flame(g, ax, fy, bw * (0.55 + 0.45 * cl(st.hv)), gap * (1.0 + 0.25 * cl(st.hv)) * hk, S.t);
      // cork with a vent notch, thermometer through it, sample tube tied on with a rubber band above the oil
      const tx = mx - tw * 0.14, sw = Math.max(6, tw * 0.25), bulbY = yU + (yL - yU) * 0.42, tTop = h * 0.025;
      g.fillStyle = TH.pick('#9b7a52', '#b08a5e'); g.beginPath(); g.moveTo(mx - tw * 0.6, top - h * 0.035); g.lineTo(mx + tw * 0.6, top - h * 0.035); g.lineTo(mx + tw * 0.47, top + h * 0.03); g.lineTo(mx - tw * 0.47, top + h * 0.03); g.fill();
      g.fillStyle = TH.pick('#22123b', '#e7e3f0'); g.fillRect(mx + tw * 0.32, top - h * 0.035, tw * 0.14, h * 0.065);
      const Y = thermo(g, tx, tTop, bulbY, sw, st.T, 0, 260, { col: LT ? '#6c7280' : '#d4d8e2', ticks: 10 });
      if (!ph) { g.fillStyle = TH.text(.55); g.font = '10px Hanken Grotesk, sans-serif'; g.textAlign = 'right'; [50, 100, 150, 200, 250].forEach((v) => { const y = Y(v); if (Math.abs(y - top) > h * 0.045) g.fillText(String(v), mx - tw / 2 - 4, y + 3); }); }
      const capW = Math.max(3, tw * 0.13), ftW = Math.max(7, tw * 0.3), sx = tx + sw / 2 + (mp ? capW : ftW) / 2 + 1.5, capTop = oilY - h * 0.1, bandY = oilY - h * 0.045;
      let sy;
      if (mp) {
        const cb = bulbY + sw * 0.9, sh = Math.max(6, sw * 1.7), m = ms.melt;
        g.fillStyle = glassFill(); g.fillRect(sx - capW / 2, capTop, capW, cb - capTop);
        if (m < 1) { g.fillStyle = 'rgba(250,250,250,' + (0.95 - 0.5 * m) + ')'; g.fillRect(sx - capW / 2 + 0.5, cb - sh * (1 - 0.35 * m), capW - 1, sh * (1 - 0.35 * m)); }
        else { g.fillStyle = TH.pick('rgba(210,230,255,.45)', 'rgba(150,180,220,.5)'); g.fillRect(sx - capW / 2 + 0.5, cb - sh * 0.62, capW - 1, sh * 0.62); }
        g.strokeStyle = TH.line(.6); g.beginPath(); g.moveTo(sx - capW / 2, capTop); g.lineTo(sx - capW / 2, cb); g.lineTo(sx + capW / 2, cb); g.lineTo(sx + capW / 2, capTop); g.stroke();
        sy = cb - sh / 2;
      } else {
        const fb = bulbY + sw * 1.1, liqTop = bulbY - sw * 3.2;
        const ftPath = () => { g.beginPath(); g.moveTo(sx - ftW / 2, capTop); g.lineTo(sx - ftW / 2, fb - ftW / 2); g.arc(sx, fb - ftW / 2, ftW / 2, Math.PI, 0, true); g.lineTo(sx + ftW / 2, capTop); };
        g.fillStyle = glassFill(); ftPath(); g.fill(); g.save(); ftPath(); g.clip(); g.fillStyle = TH.pick('rgba(200,225,250,.55)', 'rgba(150,185,225,.6)'); g.fillRect(sx - ftW, liqTop, ftW * 2, fb); g.restore();
        g.strokeStyle = TH.line(.6); ftPath(); g.stroke();
        g.strokeStyle = TH.line(.5); g.strokeRect(sx - ftW * 0.17, liqTop - sw * 1.5, ftW * 0.34, fb - 2 - (liqTop - sw * 1.5));
        (st.bub || []).forEach((b) => { g.fillStyle = TH.pick('rgba(255,255,255,.85)', 'rgba(50,80,130,.6)'); g.beginPath(); g.arc(sx + ftW * 0.25, lerp(fb - 3, liqTop, b.p), 1.3, 0, TAU); g.fill(); });
        sy = (fb + liqTop) / 2;
      }
      g.fillStyle = TH.pick('#2a2230', '#4a4252'); rr(g, tx - sw / 2 - 2, bandY - 2.5, sw + (mp ? capW : ftW) + 6, 5, 2.5); g.fill();
      // ---------- digital read-out (an enlarged reading of the thermometer)
      const dw = Math.min(w * 0.28, 170); K.display(g, w, st.T.toFixed(1) + ' °C', w - dw - 12, 12, dw);
      // ---------- magnifier on the sample
      const R = Math.min(h * 0.32, w * 0.19), cx = w * (ph ? 0.74 : 0.72), cy = Math.min(Math.max(h * 0.52, 12 + 46 + R + 12), yb - R - 22);
      g.strokeStyle = TH.line(.25); g.setLineDash([3, 4]); g.beginPath(); g.moveTo(sx + 4, sy - 3); g.lineTo(cx - R * 0.7, cy - R * 0.71); g.moveTo(sx + 4, sy + 3); g.lineTo(cx - R * 0.7, cy + R * 0.71); g.stroke(); g.setLineDash([]);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); g.fillStyle = OIL; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      const gl = LT ? 'rgba(60,60,90,.55)' : 'rgba(255,255,255,.55)';
      // thermometer bulb in close-up
      const bx = cx - R * 0.45; g.fillStyle = LT ? '#8a909c' : '#c8ccd6'; g.fillRect(bx - R * 0.07, cy - R * 1.2, R * 0.14, R); g.beginPath(); g.ellipse(bx, cy + R * 0.15, R * 0.24, R * 0.5, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(bx - R * 0.09, cy + R * 0.02, R * 0.05, R * 0.25, 0, 0, TAU); g.fill();
      let state = '';
      if (mp) {
        const kx = cx + R * 0.1, kr = R * 0.12, kb = cy + R * 0.62, sh = R * 0.62, m = ms.melt, pre = ms.pre || 0;
        g.fillStyle = TH.pick('rgba(255,255,255,.06)', 'rgba(255,255,255,.35)'); g.fillRect(kx - kr, cy - R * 1.1, kr * 2, kb - cy + R * 1.1);
        const inner = () => { g.beginPath(); g.moveTo(kx - kr, cy - R * 1.2); g.lineTo(kx - kr, kb - kr); g.arc(kx, kb - kr, kr, Math.PI, 0, true); g.lineTo(kx + kr, cy - R * 1.2); g.closePath(); };
        g.save(); inner(); g.clip();
        const liqH = sh * 0.6 * cl(m), solH = sh * (1 - 0.06 * pre) * (1 - cl(m)) * (m > 0 ? 0.95 : 1), gap = (pre > 0.3 || m > 0) ? kr * 0.12 : 0;
        if (liqH > 0) { const ly = kb - liqH; g.fillStyle = TH.pick('rgba(215,232,255,.5)', 'rgba(170,195,230,.6)'); g.beginPath(); g.moveTo(kx - kr, kb + kr); g.lineTo(kx - kr, ly - kr * 0.25); g.quadraticCurveTo(kx, ly + kr * 0.35, kx + kr, ly - kr * 0.25); g.lineTo(kx + kr, kb + kr); g.fill(); g.strokeStyle = gl; g.beginPath(); g.moveTo(kx - kr, ly - kr * 0.25); g.quadraticCurveTo(kx, ly + kr * 0.35, kx + kr, ly - kr * 0.25); g.stroke(); }
        if (solH > 0.5) {
          const sb = kb - liqH * (m > 0 ? 0.85 : 0), st0 = sb - solH;
          g.fillStyle = 'rgba(250,250,248,' + (0.97 - 0.25 * cl(m)) + ')'; g.fillRect(kx - kr + gap, st0, 2 * (kr - gap), solH);
          for (let i = 0; i < 46; i++) { const u = hash(i), v = hash(i + 99); if (v * sh > solH) continue; g.fillStyle = i % 3 ? 'rgba(190,190,200,.75)' : 'rgba(150,150,165,.6)'; g.fillRect(kx - kr + gap + u * 2 * (kr - gap - 1.5), sb - v * sh, 2, 1.6); }
        }
        g.restore();
        g.strokeStyle = gl; g.lineWidth = 2; g.beginPath(); g.moveTo(kx - kr, cy - R * 1.2); g.lineTo(kx - kr, kb - kr); g.arc(kx, kb - kr, kr, Math.PI, 0, true); g.lineTo(kx + kr, cy - R * 1.2); g.stroke(); g.lineWidth = 1;
        state = m >= 1 ? 'clear liquid: completely melted' : m > 0 ? 'melting: liquid forms below the shrinking solid' : pre > 0.3 ? 'sintering: the solid shrinks from the wall' : 'opaque white solid';
      } else {
        const fx = cx + R * 0.12, fr = R * 0.3, fb = cy + R * 0.82, lt = cy - R * 0.15, kr = R * 0.075, kTop = cy - R * 0.62, kBot = fb - R * 0.12, ent = st.ent || 0;
        g.fillStyle = TH.pick('rgba(200,225,250,.4)', 'rgba(160,195,235,.55)'); g.beginPath(); g.moveTo(fx - fr, lt); g.lineTo(fx - fr, fb - fr); g.arc(fx, fb - fr, fr, Math.PI, 0, true); g.lineTo(fx + fr, lt); g.fill();
        g.strokeStyle = gl; g.lineWidth = 2; g.beginPath(); g.moveTo(fx - fr, cy - R * 1.2); g.lineTo(fx - fr, fb - fr); g.arc(fx, fb - fr, fr, Math.PI, 0, true); g.lineTo(fx + fr, cy - R * 1.2); g.stroke();
        g.strokeStyle = TH.hi(.4); g.lineWidth = 1; g.beginPath(); g.moveTo(fx - fr, lt); g.lineTo(fx + fr, lt); g.stroke();
        // inverted capillary: sealed end up, open end down in the liquid; trapped air (and vapour) inside
        g.fillStyle = TH.pick('#2a2238', '#fbfaff'); g.fillRect(fx - kr, kTop + kr, kr * 2, kBot - kTop - kr); g.beginPath(); g.arc(fx, kTop + kr, kr, Math.PI, 0); g.fill();
        if (ent > 0) { g.fillStyle = TH.pick('rgba(200,225,250,.6)', 'rgba(150,185,225,.75)'); const ey = lerp(kBot, kTop + kr * 2, ent * 0.85); g.fillRect(fx - kr + 1, ey, kr * 2 - 2, kBot - ey); }
        g.strokeStyle = gl; g.lineWidth = 2.2; g.beginPath(); g.moveTo(fx - kr, kBot); g.lineTo(fx - kr, kTop + kr); g.arc(fx, kTop + kr, kr, Math.PI, 0); g.lineTo(fx + kr, kBot); g.stroke(); g.lineWidth = 1;
        (st.bub || []).forEach((b) => { const y = lerp(kBot + 2, lt + 3, b.p), x = fx + lerp(0, kr * (1.9 + b.x * 1.2), cl(b.p * 6)) + Math.sin(b.p * 9 + b.x * 6) * kr * 0.25; g.strokeStyle = TH.pick('rgba(255,255,255,.85)', 'rgba(50,80,130,.7)'); g.fillStyle = TH.hi(.3); g.beginPath(); g.arc(x, y, kr * (0.45 + 0.35 * b.x), 0, TAU); g.fill(); g.stroke(); });
        const bp = BPS[st.unkL][1];
        state = ent > 0 ? 'bubbling stopped: liquid is drawn into the capillary' : ms.bubbles > 0.05 ? 'rapid, continuous stream of bubbles' : st.heating && st.T > bp - 25 ? 'a few slow bubbles (expanding air)' : st.cool ? 'cooling: bubbles slow down' : 'air trapped in the inverted capillary';
      }
      g.restore();
      g.strokeStyle = TH.line(.5); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); g.lineWidth = 1;
      if (ph) K.caption('Lens: ' + state); else lab(g, w, state, cx, Math.min(cy + R + 16, yb - 4), 'center', 0.85);
      if (!ph) { lab(g, w, 'magnified view', cx, cy - R - 6, 'center', 0.55); lab(g, w, 'liquid paraffin', ax + aw, ay - aw * 0.4, 'left', 0.6); lab(g, w, 'heat the side arm', ax + bw * 2.2, fy + h * 0.06, 'left', 0.6); }
      // ---------- bubbles: a slow trickle of expanding air before the b.p., a rapid stream above it
      if (!mp) {
        const bp = BPS[st.unkL][1], rate = ms.bubbles > 0 ? 3 + 14 * ms.bubbles : st.heating && st.T > bp - 25 ? 0.5 : 0;
        st.bub = (st.bub || []).filter((b) => (b.p += dt * b.v) < 1); st.bacc = (st.bacc || 0) + rate * dt;
        while (st.bacc >= 1) { st.bacc -= 1; st.bub.push({ p: 0, v: 0.6 + Math.random() * 0.3, x: Math.random() }); }
        st.ent = ms.entered ? Math.min(1, (st.ent || 0) + dt * 0.5) : 0;
      }
      K.caption(st.heating ? (mp ? (near ? 'Near the melting point: small flame, about ' + st.rate + ' °C per minute' + (st.rate === 10 ? ' (too fast: the thermometer lags behind the sample)' : '') : 'Heating quickly to about 15 °C below the expected m.p.') + '. Hot oil rises in the side arm and circulates down past the bulb.' : 'Heating the side arm: convection keeps the bath at one temperature.') : st.cool ? 'Flame removed: the bath cools slowly. Watch the capillary.' : 'Flame off.');
    },
  });

  // ================================================================ separation of a binary mixture
  // separating funnel (pear-shaped, Squibb type) inner outline in units of its length; liquids are levelled in the world frame,
  // so when the funnel is inverted the liquid runs to the stopper end, as it really does
  const bez = (a, b, c2, d, u) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c2 + u ** 3 * d;
  const SEPF = (() => { const P = [[-0.035, -0.4], [-0.035, -0.33]]; for (let i = 1; i <= 10; i++) { const u = i / 10; P.push([bez(-0.035, -0.08, -0.15, -0.13, u), bez(-0.33, -0.29, -0.2, -0.08, u)]); } P.push([-0.022, 0.22]); return P.concat(P.map((p) => [-p[0], p[1]]).reverse()); })();
  const polyArea = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
  const clipBelow = (P, Y) => { const out = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], pin = p[1] >= Y, qin = q[1] >= Y; if (pin) out.push(p); if (pin !== qin) { const u = (Y - p[1]) / (q[1] - p[1]); out.push([p[0] + u * (q[0] - p[0]), Y]); } } return out; };
  const levelFor = (P, A) => { let lo = Infinity, hi = -Infinity; P.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }); for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (polyArea(clipBelow(P, m)) > A) lo = m; else hi = m; } return (lo + hi) / 2; };
  let SEPA = null;
  const sepAreas = () => SEPA || (SEPA = (() => { const aq = polyArea(clipBelow(SEPF, 0.02)); return { aq, eth: polyArea(clipBelow(SEPF, -0.17)) - aq }; })());
  const SEP = {
    benzoic: { name: 'benzoic acid', kind: 'acid', mp: 122 }, naphthol: { name: 'β-naphthol', kind: 'phenol', mp: 123 }, toluidine: { name: 'p-toluidine', kind: 'base', mp: 44 }, naphthalene: { name: 'naphthalene', kind: 'neutral', mp: 80 },
  };
  const MIXES = [['benzoic', 'naphthalene'], ['naphthol', 'naphthalene'], ['toluidine', 'naphthalene'], ['benzoic', 'naphthol']];
  const extracts = { nahco3: ['acid'], naoh: ['acid', 'phenol'], hcl: ['base'] };
  const RNAME = { nahco3: '5 % NaHCO₃', naoh: '5 % NaOH', hcl: '5 % HCl' };
  PX.add({
    id: 'separation', area: 'Organic chemistry', title: 'Separation of a binary mixture', short: 'Acid–base extraction, recovery, purity by m.p.', get aspect() { return PHONE() ? 0.78 : 0.52; },
    steps: ['1.00 g of the mixture is dissolved in 30 mL diethyl ether and poured into a separating funnel that rests in an iron ring on a stand (stopcock closed, a beaker underneath).', 'Add the aqueous reagent and insert the stopper. Lift the funnel out, hold the stopper in with one hand and the stopcock with the other, and invert it. With the stem pointing up and away from everyone, open the stopcock to vent (ether vapour, and CO₂ with NaHCO₃). Shake for 10–20 s, venting often.', 'Put the funnel back in the ring and let the layers separate: ether ($\\rho = 0.71\\ \\text{g mL}^{-1}$) on top, water below, with a sharp interface. Take the stopper out first (otherwise the liquid will not run), then open the stopcock and run off the lower aqueous layer until the interface reaches the stopcock.', 'A carboxylic acid ($\\mathrm{p}K_\\mathrm{a} \\approx 4$) is turned into its water-soluble salt by NaHCO₃ or NaOH: $\\ce{RCOOH + HCO3- -> RCOO- + H2O + CO2 ^}$. A phenol ($\\mathrm{p}K_\\mathrm{a} \\approx 10$) reacts only with NaOH; an amine ($\\mathrm{p}K_\\mathrm{aH} \\approx 5$) with HCl: $\\ce{RNH2 + H+ -> RNH3+}$. Neutral compounds stay in the ether.', 'Recover each compound: add acid dropwise with stirring to the NaHCO₃/NaOH extract (or base to the HCl extract) so the free compound precipitates, e.g. $\\ce{RCOO- + H+ -> RCOOH v}$. Collect it on a Buchner funnel under suction and dry it. For the neutral compound, pour the ether out through the top of the funnel and evaporate it on a warm water bath (no flames anywhere near ether).', 'Check purity by melting point. Choose the reagent so that each extract contains only one compound.'],
    custom(api, S) {
      const st = (S.sp = {});
      const setup = () => { const m = pick(MIXES); st.a = m[0]; st.b = m[1]; st.fa = Number((0.35 + Math.random() * 0.3).toFixed(2)); st.ether = { [st.a]: st.fa, [st.b]: 1 - st.fa }; st.ext = []; st.out = []; render(); api.msg(''); api.answer(null); };
      const render = () => {
        api.$('actions').innerHTML = Object.keys(RNAME).map((r) => btn('x_' + r, 'Shake with ' + RNAME[r] + ', run off'), false).join('') + st.ext.map((e, i) => btn('r_' + i, 'Recover from extract ' + (i + 1) + ' (' + (e.r === 'hcl' ? 'add NaOH' : 'add HCl') + ')', false, e.done ? ' disabled' : '')).join('') + btn('evap', 'Evaporate the ether layer', false, st.evap ? ' disabled' : '') + btn('reset', 'New mixture');
        api.table('Products', [{ k: 'src', label: 'From' }, { k: 'm', label: 'mass / g', dp: 3 }, { k: 'mp', label: 'melting point' }], st.out);
        api.readouts([['Mixture', '1.00 g, two components'], ['Ether layer', Object.keys(st.ether).filter((k) => st.ether[k] > 0.005).length + ' compound(s) left']]);
      };
      const mpOf = (parts) => { const ks = Object.keys(parts).filter((k) => parts[k] > 0.002), tot = ks.reduce((a, k) => a + parts[k], 0); if (ks.length === 1) return SEP[ks[0]].mp - 1 + '–' + SEP[ks[0]].mp + ' °C (sharp)'; const main = ks.reduce((a, k) => (parts[k] > parts[a] ? k : a)), imp = 1 - parts[main] / tot; return (SEP[main].mp - 3 - imp * 40).toFixed(0) + '–' + (SEP[main].mp - 1 - imp * 15).toFixed(0) + ' °C (low, broad: impure)'; };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
        if (a === 'reset') { st.evap = false; st.seq = null; setup(); return; }
        if (a.startsWith('x_')) {
          const r = a.slice(2), took = {}; let any = false;
          Object.keys(st.ether).forEach((k) => { if (extracts[r].includes(SEP[k].kind) && st.ether[k] > 0) { const x = st.ether[k] * 0.93; took[k] = x; st.ether[k] -= x; any = true; } });
          st.ext.push({ r, parts: took, done: false }); st.seq = { kind: 'shake', t0: S.t, r, gas: r === 'nahco3' && any };
          api.msg('Extract ' + st.ext.length + ' (' + RNAME[r] + ') collected. ' + (any ? 'Something has passed into the aqueous layer.' : 'Nothing in the ether layer reacts with ' + RNAME[r] + ', so the extract contains no organic compound.'), any ? '' : 'warn');
        }
        if (a.startsWith('r_')) { const e = st.ext[+a.slice(2)], tot = Object.values(e.parts).reduce((x, y) => x + y, 0); e.done = true; st.seq = { kind: 'rec', t0: S.t, i: +a.slice(2), r: e.r, solid: tot >= 0.005 }; if (tot < 0.005) { api.msg('Nothing precipitates: this extract contained no organic compound.', 'warn'); } else { const m = tot * (0.9 + Math.random() * 0.05); st.out.push({ src: 'extract ' + (+a.slice(2) + 1) + ' (' + RNAME[e.r] + ')', m, mp: mpOf(e.parts), parts: e.parts }); api.msg('A solid precipitated, was filtered and dried.'); } }
        if (a === 'evap') { st.evap = true; st.seq = { kind: 'evap', t0: S.t }; const tot = Object.values(st.ether).reduce((x, y) => x + y, 0); st.out.push({ src: 'ether layer (neutral)', m: tot * 0.94, mp: mpOf(st.ether), parts: { ...st.ether } }); api.msg('The ether was evaporated (no flames nearby: ether is extremely flammable).'); }
        render();
        if (st.out.length >= 2) {
          const ka = SEP[st.a].name;
          api.answer([{ id: 'p', label: 'Percentage of ' + ka + ' in the mixture (from your recovered masses)', unit: '% w/w', truth: st.fa * 100, dp: 0, abs: true, tol: 6 }], () => [`The mixture was ${SEP[st.a].name} (${SEP[st.a].kind}) + ${SEP[st.b].name} (${SEP[st.b].kind}).`, `Correct choice: ${SEP[st.a].kind === 'acid' && SEP[st.b].kind === 'phenol' ? 'NaHCO₃ (takes only the carboxylic acid; NaOH would take both)' : SEP[st.a].kind === 'base' ? 'HCl (takes the amine)' : SEP[st.a].kind === 'phenol' ? 'NaOH (a phenol is too weak an acid for NaHCO₃)' : 'NaHCO₃ or NaOH'}.`, '% of ' + ka + ' $= \\dfrac{\\text{its recovered mass}}{\\text{total mass recovered}} \\times 100$ (some is always lost; using the sum of recovered masses corrects for this).']);
        }
      };
      setup();
    },
    draw(g, w, h, s, c, S) {
      const st = S.sp; if (!st) return; const LT = TH.light, ph = PHONE(), yb = h * 0.955, q = st.seq, T = q ? S.t - q.t0 : 0;
      bench(g, w, h, yb);
      const L = Math.min(h * 0.62, w * 0.5), fx0 = w * (ph ? 0.27 : 0.22), fy0 = yb - L * 0.86, rodX = fx0 - Math.max(40, w * 0.11), ringY = fy0 + L * 0.02;
      const AQ = '#cfe6f5', ETH = '#f1ead2', GLOVE = TH.pick('#5b7fd6', '#6f93e8');
      // ---------- where everything is at this moment (time-based sequences)
      let ang = 0, cx = fx0, cy = fy0, aq = 0, eth = st.evap ? 0 : 1, stopper = 1, cock = 0, mix = 0, hands = 0, vent = 0, pourIn = 0, drain = 0, cap = '', hideLast = false, recv = 0, shakeAmp = 0;
      let rec = null, ev = null;
      if (q && q.kind === 'shake') {
        hideLast = true; const lift = ease(span(T, 1.7, 2.5)) * (1 - ease(span(T, 5.3, 6.1)));
        pourIn = T < 1.4 ? span(T, 0.1, 1.3) : 0; aq = T < 1.4 ? ease(span(T, 0.2, 1.3)) : 1; stopper = T < 1.4 ? 0 : T < 7.6 ? 1 : 0;
        ang = -2.55 * lift; cx = fx0 + w * 0.07 * lift; cy = fy0 - L * 0.1 * lift; hands = lift;
        vent = Math.max(Math.sin(Math.PI * span(T, 2.5, 3.0)), Math.sin(Math.PI * span(T, 4.05, 4.35))); cock = vent > 0.05 ? 1 : 0;
        shakeAmp = T > 3.0 && T < 5.2 && !(T > 4.0 && T < 4.4) ? 1 : 0;
        mix = Math.max(ease(span(T, 3.0, 3.8)) * (1 - span(T, 6.0, 7.6)), 0); if (T > 7.6) mix = 0;
        if (T > 7.9 && T < 9.8) { cock = 1; drain = 1; }
        aq = T > 7.9 ? 1 - ease(span(T, 7.9, 9.7)) : aq; recv = T > 7.9 ? ease(span(T, 7.95, 9.8)) : 0;
        cap = T < 1.4 ? 'Pouring ' + RNAME[q.r] + ' into the funnel (stopcock closed)' : T < 1.7 ? 'Stopper in' : T < 2.5 ? 'Lift out of the ring and invert: one hand holds the stopper in, the other the stopcock' : T < 3.0 ? 'Vent: stem up and pointing away, open the stopcock' + (q.gas ? ' (CO₂ hisses out)' : '') : T < 5.2 ? 'Shake, venting now and then' : T < 6.1 ? 'Back into the ring' : T < 7.6 ? 'Layers separating: the interface becomes sharp' : T < 7.9 ? 'Stopper out before draining' : T < 9.8 ? 'Running off the lower (aqueous) layer' : 'Stopcock closed at the interface';
        if (T > 10.2) st.seq = null;
      } else if (q && q.kind === 'rec') { rec = q; if (T > 8.4) st.seq = null; }
      else if (q && q.kind === 'evap') {
        ev = q; const lift = ease(span(T, 0.1, 0.9)) * (1 - ease(span(T, 2.6, 3.3)));
        ang = 1.95 * lift; cx = fx0 + w * 0.05 * lift; cy = fy0 - L * 0.12 * lift; hands = lift; stopper = 0;
        eth = 1 - ease(span(T, 0.9, 2.4)); cap = T < 2.6 ? 'Pouring the ether layer out through the top of the funnel' : 'Evaporating the ether on a warm water bath (no flame anywhere near)';
        if (T > 7.2) st.seq = null;
      }
      if (shakeAmp) { const o = Math.sin(T * TAU * 3.2) * L * 0.035; cx += -Math.sin(ang) * o; cy += Math.cos(ang) * o; }
      // ---------- stand, iron ring (back half)
      stand(g, rodX, h * 0.06, yb, Math.max(50, w * 0.13));
      const rR = L * 0.105; g.strokeStyle = TH.pick('#8a8299', '#5d5866'); g.lineWidth = 3; g.beginPath(); g.ellipse(fx0, ringY, rR, rR * 0.28, 0, Math.PI, TAU); g.stroke(); g.lineWidth = 1; clamp(g, rodX, fx0 - rR, ringY, 0);
      // collecting beaker under the stem
      const cbw = Math.max(26, w * 0.075), cbh = L * 0.26, cbx = fx0 - cbw / 2;
      if (q && q.kind === 'shake') beaker(g, cbx, yb, cbw, cbh, AQ, 0.62 * recv, { grad: false });
      else beaker(g, cbx, yb, cbw, cbh, AQ, 0, { grad: false });
      // ---------- funnel liquids, levelled in the world frame whatever the angle
      const W = (p) => [cx + (p[0] * Math.cos(ang) - p[1] * Math.sin(ang)) * L, cy + (p[0] * Math.sin(ang) + p[1] * Math.cos(ang)) * L];
      const P = SEPF.map(W), A = sepAreas();
      const aArea = A.aq * aq * L * L, eArea = A.eth * eth * L * L, Y1 = aArea > 0 ? levelFor(P, aArea) : 1e9, Y2 = eArea + aArea > 0 ? levelFor(P, aArea + eArea) : 1e9;
      const fpath = () => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
      g.fillStyle = glassFill(); fpath(); g.fill();
      g.save(); fpath(); g.clip();
      if (Y2 < 1e8) {
        if (mix > 0.02) {
          g.fillStyle = K.rgba(lerp(0, 1, mix) > 0.5 ? '#e2e6e0' : ETH, 0.85); g.fillRect(0, Y2, w, h);
          g.fillStyle = K.rgba(AQ, 0.85 * (1 - mix)); g.fillRect(0, Y1, w, h);
          for (let i = 0; i < 60; i++) { const u = hash(i), v = hash(i + 300), y = lerp(Y2, Math.max(Y2 + 4, Math.min(h, P.reduce((m, p) => Math.max(m, p[1]), 0))), v) + Math.sin(S.t * 3 + i) * 2, x = lerp(Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), u);
            g.fillStyle = K.rgba(i % 2 ? AQ : '#fbf7ea', 0.9 * mix); g.beginPath(); g.arc(x, y, 1.5 + 2.5 * hash(i + 7), 0, TAU); g.fill(); }
        } else {
          g.fillStyle = K.rgba(ETH, 0.78); g.fillRect(0, Y2, w, h); if (Y1 < 1e8) { g.fillStyle = K.rgba(AQ, 0.9); g.fillRect(0, Y1, w, h); }
          g.strokeStyle = TH.hi(.45); g.beginPath(); g.moveTo(0, Y2); g.lineTo(w, Y2); g.stroke();
          if (Y1 < 1e8 && aq > 0.01) { g.strokeStyle = TH.pick('rgba(255,255,255,.8)', 'rgba(60,80,120,.6)'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, Y1); g.lineTo(w, Y1); g.stroke(); g.lineWidth = 1; }
        }
      }
      g.restore();
      // ---------- funnel glass, stopcock, stem and stopper, drawn in the funnel's own frame
      g.save(); g.translate(cx, cy); g.rotate(ang);
      g.strokeStyle = TH.line(.65); g.lineWidth = 1.8; g.beginPath(); SEPF.forEach((p, i) => { const x = p[0] * L, y = p[1] * L; if (i === SEPF.length / 2) { g.moveTo(x, y); } else if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      g.beginPath(); g.moveTo(-0.022 * L, 0.22 * L); g.lineTo(-0.012 * L, 0.48 * L); g.moveTo(0.022 * L, 0.22 * L); g.lineTo(0.012 * L, 0.48 * L); g.stroke(); g.lineWidth = 1;
      if (drain || (aq > 0.01 && !ang)) { g.fillStyle = K.rgba(AQ, 0.9); g.beginPath(); g.moveTo(-0.02 * L, 0.22 * L); g.lineTo(0.02 * L, 0.22 * L); g.lineTo(0.01 * L, drain ? 0.48 * L : 0.25 * L); g.lineTo(-0.01 * L, drain ? 0.48 * L : 0.25 * L); g.fill(); }
      g.strokeStyle = TH.hi(.2); g.beginPath(); g.moveTo(-0.09 * L, -0.2 * L); g.quadraticCurveTo(-0.11 * L, -0.1 * L, -0.07 * L, 0.02 * L); g.stroke();
      // PTFE stopcock: barrel across the stem; handle across the stem = closed, along it = open
      const ky = 0.3 * L; g.fillStyle = TH.pick('#e8e4ef', '#f4f2f7'); g.strokeStyle = TH.line(.5); rr(g, -0.045 * L, ky - 0.018 * L, 0.09 * L, 0.036 * L, 3); g.fill(); g.stroke();
      g.fillStyle = TH.pick('#3d6fd8', '#2f5fc4'); if (cock) { rr(g, 0.04 * L, ky - 0.05 * L, 0.03 * L, 0.1 * L, 2); } else { rr(g, 0.04 * L, ky - 0.014 * L, 0.1 * L, 0.028 * L, 2); } g.fill();
      if (stopper) { g.fillStyle = TH.pick('#dfe6f2', '#ffffff'); g.strokeStyle = TH.line(.5); rr(g, -0.04 * L, -0.43 * L, 0.08 * L, 0.06 * L, 3); g.fill(); g.stroke(); rr(g, -0.025 * L, -0.455 * L, 0.05 * L, 0.03 * L, 3); g.fill(); g.stroke(); }
      if (hands > 0.05) { g.globalAlpha = cl(hands * 2); g.fillStyle = GLOVE; rr(g, -0.08 * L, -0.47 * L, 0.16 * L, 0.09 * L, 0.04 * L); g.fill(); rr(g, -0.07 * L, ky - 0.04 * L, 0.14 * L, 0.08 * L, 0.035 * L); g.fill(); g.globalAlpha = 1; }
      g.restore();
      if (!stopper) { g.fillStyle = TH.pick('#dfe6f2', '#ffffff'); g.strokeStyle = TH.line(.5); rr(g, rodX + 14, yb - L * 0.04, L * 0.07, L * 0.04, 3); g.fill(); g.stroke(); }
      // front half of the ring over the funnel
      g.strokeStyle = TH.pick('#a59cb8', '#4a4652'); g.lineWidth = 3; g.beginPath(); g.ellipse(fx0, ringY, rR, rR * 0.28, 0, 0, Math.PI); g.stroke(); g.lineWidth = 1;
      // vapour vented from the stem tip
      if (vent > 0.02) { const tip = W([0, 0.5]); for (let i = 0; i < 7; i++) { const p = (S.t * 1.6 + i / 7) % 1, rad = 2 + p * (q && q.gas ? 14 : 8); g.fillStyle = 'rgba(220,225,235,' + 0.5 * vent * (1 - p) + ')'; g.beginPath(); g.arc(tip[0] + p * L * 0.12 * Math.sin(ang + 0.3 + i * 0.2) * -1, tip[1] - p * L * 0.1, rad, 0, TAU); g.fill(); } if (!ph) lab(g, w, q && q.gas ? 'CO₂ + ether vapour' : 'ether vapour', tip[0] + 10, tip[1] - L * 0.12, 'left', 0.7); }
      // stream while draining
      if (drain) { const tip = W([0, 0.48]), ly = yb - cbh * 0.62 * recv; g.strokeStyle = K.rgba(AQ, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(tip[0], ly); g.stroke(); g.lineWidth = 1; }
      // pouring the reagent in from a beaker through the neck
      if (pourIn > 0 && pourIn < 1) { const mouth = W([0, -0.4]); g.save(); g.translate(mouth[0] + L * 0.02, mouth[1] - L * 0.03); g.rotate(-1.9); beaker(g, 0, 0, cbw * 0.8, cbh * 0.75, AQ, 0.5 * (1 - pourIn), { grad: false }); g.restore(); g.strokeStyle = K.rgba(AQ, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(mouth[0] + 2, mouth[1] - L * 0.03); g.lineTo(mouth[0], cy); g.stroke(); g.lineWidth = 1; }
      // layer labels when at rest
      if (!q && !ph && eth > 0) { const yE = Math.min(Y2 + 14, fy0 + L * 0.12); lab(g, w, 'ether layer (on top, ρ 0.71)', fx0 + L * 0.16, yE, 'left', 0.65); }
      if (q && q.kind === 'shake' && T > 6.2 && T < 9.8 && !ph) { lab(g, w, 'ether (top)', fx0 + L * 0.16, Y2 + 12, 'left', 0.7); lab(g, w, 'aqueous (bottom)', fx0 + L * 0.16, Math.min(Y1 + 14, fy0 + L * 0.2), 'left', 0.7); }
      // ---------- extracts collected so far (the newest is still under the funnel while it is being run off)
      const xs = w * (ph ? 0.5 : 0.46), sp = w * (ph ? 0.09 : 0.06), ebw = Math.max(18, w * 0.045), ebh = L * 0.25, list = st.ext.map((e, i) => ({ e, i })).filter((x) => !(hideLast && x.i === st.ext.length - 1)).filter((x) => !(rec && x.i === rec.i)).slice(ph ? -2 : -4);
      list.forEach((x, k) => { const bx = xs + k * sp; beaker(g, bx, yb, ebw, ebh, AQ, x.e.done ? 0 : 0.55, { grad: false }); lab(g, w, (x.e.done ? '✓ ' : '') + (x.i + 1), bx + ebw / 2, yb - ebh - 5, 'center', 0.75); });
      if (list.length && !ph) lab(g, w, 'aqueous extracts', xs, yb - ebh - 22, 'left', 0.55);
      // ---------- recovery: acidify (or basify) the extract dropwise with stirring, then filter on the Buchner funnel under suction
      const bxS = w * (ph ? 0.88 : 0.86), bS = Math.min(w * (ph ? 0.2 : 0.15), L * 0.55), rbx = w * (ph ? 0.6 : 0.66), rbw = Math.max(30, w * 0.075), rbh = L * 0.32;
      let slurry = 0, cake = 0, filtr = 0, drip = false;
      if (rec) {
        const add = T < 3.2, solid = rec.solid, ppt = solid ? ease(span(T, 0.8, 3.0)) : 0, tilt = ease(span(T, 3.4, 4.0)) * (1 - ease(span(T, 5.6, 6.1)));
        const reag = rec.r === 'hcl' ? 'NaOH' : 'HCl';
        cap = T < 3.2 ? 'Extract ' + (rec.i + 1) + ': adding ' + (rec.r === 'hcl' ? '10 % NaOH' : 'conc. HCl') + ' dropwise with stirring' + (solid ? ': the free compound precipitates' : ': nothing precipitates') : solid ? (T < 6.1 ? 'Pouring onto the Buchner funnel (water pump on)' : 'Washing with a little cold water; air is drawn through to dry the solid') : 'No solid: nothing to filter';
        if (solid) { slurry = T > 3.7 && T < 6.6 ? (T < 5.4 ? ease(span(T, 3.7, 4.6)) : 1 - ease(span(T, 5.4, 6.6))) : 0; cake = ease(span(T, 4.2, 6.6)); filtr = ease(span(T, 4.0, 7.2)) * 0.45; drip = T > 4.0 && T < 7.6; }
        const lip0 = [rbx + rbw, yb - rbh], lip1 = [bxS - bS * 0.36, yb - bS * 1.2], lip = [lerp(lip0[0], lip1[0], tilt), lerp(lip0[1], lip1[1], tilt) - Math.sin(Math.PI * tilt) * L * 0.06], rot = tilt * 1.75, left = 1 - ease(span(T, 4.2, 5.6));
        g.save(); g.translate(lip[0], lip[1]); g.rotate(rot);
        const stirA = add ? T * 5 : 0; beaker(g, -rbw, rbh, rbw, rbh, '#dfe9f0', 0.55 * left * (tilt > 0.05 ? 0.6 : 1), { turbid: ppt * 0.8 * left, pptCol: '#f6f6f2', ppt: tilt > 0.05 ? 0 : ppt * 0.6, slope: -Math.tan(Math.min(rot, 1.2)), vortex: add ? 3 : 0 });
        if (add) rod(g, -rbw * 0.5 + Math.cos(stirA) * rbw * 0.2, rbh * 0.95 - Math.sin(stirA) * 2, -rbw * 0.3 + Math.cos(stirA) * rbw * 0.05, -rbh * 0.25);
        g.restore();
        if (tilt > 0.6 && solid && T > 4.0 && T < 5.6) { g.strokeStyle = 'rgba(235,238,235,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(lip[0] + 2, lip[1] + 2); g.lineTo(lip[0] + 3, yb - bS * 0.95); g.stroke(); g.lineWidth = 1; }
        if (add) { const dx = rbx + rbw * 0.3, tipY = yb - rbh - 8; dropper(g, dx, tipY, L * 0.22, Math.max(0, Math.sin(T * 5)), '#f4f4f4'); drop(g, dx, tipY + 2, yb - rbh * 0.55, (T * 2.5) % 1, '#e8eef6'); if (!ph) lab(g, w, reag, dx - 8, tipY - L * 0.2, 'right', 0.7); }
      }
      // evaporation of the neutral (ether) solution: conical flask on a warm water bath
      if (ev) {
        const T2 = T, hx = bxS, fbw = Math.max(30, w * 0.07), fbh = L * 0.34, lvl = T2 < 2.4 ? 0.5 * ease(span(T2, 0.9, 2.4)) : 0.5 * (1 - ease(span(T2, 3.6, 6.6)));
        const mPose = (() => { const a = 1.95, cxp = fx0 + w * 0.05, cyp = fy0 - L * 0.12; return [cxp + 0.4 * Math.sin(a) * L, cyp - 0.4 * Math.cos(a) * L]; })();
        hotplate(g, hx, yb, fbw * 2.4, L * 0.07, T2 > 3.4 ? 0.45 : 0);
        const wb = yb - L * 0.07 - 3; g.fillStyle = TH.pick('rgba(140,180,240,.2)', 'rgba(120,160,220,.25)'); g.fillRect(hx - fbw * 1.05, wb - fbh * 0.42, fbw * 2.1, fbh * 0.42); beaker(g, hx - fbw * 1.05, wb, fbw * 2.1, fbh * 0.55, '#cfe6f5', 0, { grad: false });
        const mv = ease(span(T2, 2.6, 3.4)), fxE = lerp(mPose[0] + fbw * 0.2, hx, mv), fyE = lerp(yb, wb - 2, mv) - Math.sin(Math.PI * mv) * L * 0.2;
        flask(g, fxE, fyE, fbw, fbh, ETH, lvl, { ppt: T2 > 4 ? ease(span(T2, 4, 6.6)) : 0, pptCol: '#f4f4ee', settle: 1 });
        if (!ph && T2 < 2.6) lab(g, w, 'ether solution', fxE + fbw * 0.6, yb - fbh * 0.3, 'left', 0.65);
        if (T2 > 3.5 && T2 < 6.8) for (let i = 0; i < 5; i++) { const p = (S.t * 0.6 + i / 5) % 1; g.strokeStyle = 'rgba(220,225,235,' + 0.35 * (1 - p) + ')'; g.beginPath(); for (let k = 0; k < 8; k++) { const y = wb - fbh - p * L * 0.3 - k * 3, x = fxE + Math.sin(k * 0.8 + S.t * 3 + i) * 4 + (i - 2) * 3; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
        if (T2 < 2.4 && T2 > 0.9) { const mouth = W([0, -0.4]); g.strokeStyle = K.rgba(ETH, 0.9); g.lineWidth = 2.5; g.beginPath(); g.moveTo(mouth[0], mouth[1]); g.quadraticCurveTo(mouth[0] + 3, mouth[1] + L * 0.05, fxE, yb - fbh * 0.95); g.stroke(); g.lineWidth = 1; }
      } else buchner(g, bxS, yb, bS, { slurry, cake, filtrate: filtr, drip, t: S.t, tubeTo: w + 4, cakeCol: '#f6f6f2', slurryCol: '#e9eef0' });
      if (!ev) lab(g, w, 'to the water pump →', w - 6, Math.min(h - 3, yb + 13), 'right', 0.5);
      K.caption(cap);
    },
  });

  // ================================================================ organic preparations
  const OPREP = {
    acetanilide: { name: 'Acetanilide (acetylation of aniline)', start: 'aniline', Ms: 93.13, rho: 1.022, unitIn: 'mL', Mp: 135.17, mp: 114, m0: 5.0,
      eq: '$\\ce{C6H5NH2 + (CH3CO)2O}$ $\\ce{->}$ $\\ce{C6H5NHCOCH3 + CH3COOH}$',
      steps: ['Mix the aniline with glacial acetic acid', 'Add acetic anhydride slowly with shaking (exothermic)', 'Warm on a water bath for 15 min', 'Pour into ice-cold water with stirring: white solid', 'Filter at the pump and wash with cold water', 'Recrystallise from hot water and dry'], cond: [['c1', 'Recrystallisation', [['ok', 'from hot water (charcoal if coloured)'], ['skip', 'skip: dry the crude product']]]], eff: { skip: [1.08, -5, 'Crude acetanilide still contains acetic acid and oxidised aniline: heavier, coloured, low m.p.'] } },
    pnitro: { name: 'p-Nitroacetanilide (nitration)', start: 'acetanilide', Ms: 135.17, unitIn: 'g', Mp: 180.16, mp: 215, m0: 3.0,
      eq: '$\\ce{C6H5NHCOCH3 + HNO3}$ $\\ce{->[H2SO4]}$ $\\ce{O2N-C6H4-NHCOCH3 + H2O}$ (mainly the para isomer; $\\ce{H2SO4}$ forms the $\\ce{NO2+}$ electrophile)',
      steps: ['Dissolve acetanilide in glacial acetic acid, then add conc. H₂SO₄', 'Cool the flask in an ice-salt bath to below 5 °C', 'Add the cold nitrating mixture (conc. HNO₃ + conc. H₂SO₄) dropwise with swirling', 'Stand at room temperature for 30 min', 'Pour onto crushed ice: pale yellow solid', 'Filter, wash well with cold water, recrystallise from ethanol'], cond: [['c1', 'Temperature during addition', [['ok', 'kept below 10 °C'], ['hot', 'allowed to rise to 40 °C']]]], eff: { hot: [0.7, -25, 'Above about 10 °C more ortho-isomer and dinitration products form and some amide is hydrolysed: low yield, low m.p.'] } },
    pbromo: { name: 'p-Bromoacetanilide (bromination)', start: 'acetanilide', Ms: 135.17, unitIn: 'g', Mp: 214.06, mp: 168, m0: 3.0,
      eq: '$\\ce{C6H5NHCOCH3 + Br2}$ $\\ce{->}$ $\\ce{Br-C6H4-NHCOCH3 + HBr}$ (para isomer)',
      steps: ['Dissolve acetanilide in glacial acetic acid', 'Add bromine in acetic acid dropwise with shaking (fume cupboard)', 'Stand 15 min at room temperature', 'Pour into water; add a little NaHSO₃ to remove excess bromine', 'Filter and wash with water', 'Recrystallise from ethanol and dry'], cond: [['c1', 'Bromine', [['ok', 'one equivalent'], ['ex', 'large excess']]]], eff: { ex: [1.0, -8, 'Excess bromine gives some dibromination; the product is yellowish and melts low.'] } },
    aspirin: { name: 'Aspirin (acetylation of salicylic acid)', start: 'salicylic acid', Ms: 138.12, unitIn: 'g', Mp: 180.16, mp: 135, m0: 2.0,
      eq: '$\\ce{HOC6H4COOH + (CH3CO)2O}$ $\\ce{->[H+]}$ $\\ce{CH3COOC6H4COOH + CH3COOH}$',
      steps: ['Mix salicylic acid with acetic anhydride', 'Add 2–3 drops of conc. H₂SO₄ (catalyst)', 'Warm at 60 °C for 15 min', 'Add cold water to destroy excess anhydride, cool in ice', 'Filter and wash with ice-cold water', 'Recrystallise (ethanol/water) and dry; test with FeCl₃'], cond: [['c1', 'Drying', [['ok', 'in air / desiccator'], ['oven', 'in an oven at 110 °C, moist']]]], eff: { oven: [0.85, -10, 'Moist aspirin hydrolyses back to salicylic acid when heated: lower yield, and FeCl₃ now gives a violet colour.'] } },
    benzoicacid: { name: 'Benzoic acid (hydrolysis of ethyl benzoate)', start: 'ethyl benzoate', Ms: 150.17, rho: 1.045, unitIn: 'mL', Mp: 122.12, mp: 122, m0: 3.0,
      eq: '$\\ce{C6H5COOC2H5 + NaOH}$ $\\ce{->}$ $\\ce{C6H5COONa + C2H5OH}$, then $\\ce{C6H5COONa + HCl}$ $\\ce{->}$ $\\ce{C6H5COOH v + NaCl}$',
      steps: ['Reflux the ester with 10 % NaOH for 45 min (until no oily drops remain)', 'Cool the solution', 'Acidify with conc. HCl: white benzoic acid precipitates', 'Cool in ice', 'Filter and wash with cold water', 'Recrystallise from hot water and dry'], cond: [['c1', 'Acidification', [['ok', 'until acidic to Congo red'], ['part', 'only until neutral']]]], eff: { part: [0.5, 0, 'At pH 7 most benzoic acid ($\\mathrm{p}K_\\mathrm{a} = 4.2$) stays in solution as benzoate: the solution must be clearly acidic.'] } },
    sudan: { name: '1-Phenylazo-2-naphthol (diazo coupling)', start: 'aniline', Ms: 93.13, rho: 1.022, unitIn: 'mL', Mp: 248.28, mp: 131, m0: 2.0,
      eq: '$\\ce{C6H5NH2 + HNO2 + HCl}$ $\\ce{->}$ $\\ce{C6H5N2+Cl- + 2H2O}$, then with β-naphthol in NaOH: $\\ce{C6H5N2+ + C10H7OH}$ $\\ce{->}$ $\\ce{C6H5-N=N-C10H6OH + H+}$',
      steps: ['Dissolve aniline in dilute HCl and cool to 0–5 °C', 'Add cold NaNO₂ solution dropwise (keep below 5 °C): benzenediazonium chloride', 'Dissolve β-naphthol in NaOH and cool in ice', 'Add the diazonium solution slowly to the naphthol solution with stirring: orange-red precipitate', 'Filter and wash with water', 'Recrystallise from ethanol and dry'], cond: [['c1', 'Diazotisation temperature', [['ok', '0–5 °C'], ['warm', 'room temperature (25 °C)']]]], eff: { warm: [0.45, -15, 'Above 5 °C the diazonium salt decomposes to phenol and N₂: little dye forms, and it is contaminated.'] } },
  };
  // how each step looks on the bench (visual only): scene per step, colours, temperatures, timers
  const OVIS = {
    acetanilide: { sc: ['mix', 'addswirl', 'wbath', 'pour', 'filter', 'recryst'], bottles: ['aniline', 'glacial AcOH', 'acetic anhydride'], c0: '#ecdcaa', c1: '#f0e6c8', add: '#f4f4f4', flash: '#ffffff', T: { addswirl: [25, 48], wbath: 85, solv: 100 }, time: { wbath: '15 min' }, solvN: 'water' },
    pnitro: { sc: ['mix', 'ice', 'addcold', 'stand', 'pour', 'filter'], bottles: ['acetanilide', 'glacial AcOH', 'conc. H₂SO₄', 'conc. HNO₃'], solid: true, c0: '#eef0f2', c1: '#f1e39a', badCol: '#e8c46a', add: '#f4f4f4', flash: '#f6e27a', T: { ice: 3, addcold: [4, 8], hot: 40 }, limit: 10, time: { stand: '30 min' } },
    pbromo: { sc: ['mix', 'addswirl', 'stand', 'pour', 'filter', 'recryst'], bottles: ['acetanilide', 'glacial AcOH', 'Br₂ in AcOH', 'NaHSO₃'], solid: true, c0: '#eef0f2', c1: '#f0b45a', badCol: '#d9772a', add: '#c85a17', flash: '#c85a17', T: { addswirl: [25, 29], solv: 78 }, time: { stand: '15 min' }, solvN: 'ethanol' },
    aspirin: { sc: ['mix', 'addswirl', 'wbath', 'icecool', 'filter', 'recryst'], bottles: ['salicylic acid', 'acetic anhydride', 'conc. H₂SO₄'], solid: true, drops: 3, c0: '#f2f2ee', c1: '#f4f4f0', add: '#f4f4f4', flash: '#ffffff', T: { addswirl: [25, 30], wbath: 60, solv: 78 }, time: { wbath: '15 min' }, solvN: 'ethanol, then water is added' },
    benzoicacid: { sc: ['reflux', 'cool', 'acidify', 'icecool', 'filter', 'recryst'], bottles: ['ethyl benzoate', '10 % NaOH', 'conc. HCl'], c0: '#eef2f4', c1: '#eef2f4', T: { reflux: 101, solv: 100 }, time: { reflux: '45 min' }, solvN: 'water' },
    sudan: { sc: ['ice', 'addcold', 'ice2', 'couple', 'filter', 'recryst'], bottles: ['aniline', 'dil. HCl', 'NaNO₂', 'β-naphthol', 'NaOH'], c0: '#eef0f2', c1: '#f5ecc0', add: '#f4f4f4', flash: '#ffffff', T: { ice: 2, addcold: [2, 4], hot: 25, solv: 78 }, limit: 5, solvN: 'ethanol' },
  };
  PX.add({
    id: 'organic-prep', area: 'Organic chemistry', title: 'Organic preparations', short: 'Acetylation, nitration, bromination, hydrolysis, diazo coupling', get aspect() { return PHONE() ? 0.8 : 0.5; },
    steps: ['Choose a preparation and the amount of starting material.', 'Carry out the steps in order (the buttons are shuffled) and choose the conditions. Watch the bench: additions are made dropwise while the flask is swirled, cold steps are done in an ice-salt bath with a thermometer in the reaction mixture, and the product is collected on a Buchner funnel under suction. Conditions matter: a wrong temperature or a skipped recrystallisation changes the yield and the purity.', 'Theoretical yield from the limiting reagent and the equation, using $n = \\dfrac{m}{M}$; then $\\%\\ \\text{yield} = \\dfrac{\\text{actual yield}}{\\text{theoretical yield}} \\times 100$.', 'Check purity by melting point against the literature value: an impure product melts low and over a wide range.'],
    custom(api, S) {
      const st = (S.op = { k: 'acetanilide', amt: null });
      const setup = () => { const d = OPREP[st.k]; st.amt = st.amt || d.m0; st.done = []; st.cond = {}; d.cond.forEach((c) => (st.cond[c[0]] = 'ok')); st.at0 = null; st.order = d.steps.map((x, i) => i).sort(() => Math.random() - 0.5); st.final = null; render(); api.msg(''); api.answer(null); };
      const render = () => {
        const d = OPREP[st.k];
        api.$('params').innerHTML = '<div class="two-col">' + sel('opK', 'Preparation', Object.keys(OPREP).map((k) => [k, OPREP[k].name]), st.k) + '<div class="field"><label for="opA">Amount of ' + d.start + ' <output>' + d.unitIn + '</output></label><input type="number" id="opA" step="0.1" min="0.5" max="20" value="' + st.amt + '"></div>' + d.cond.map((c) => sel('opC_' + c[0], c[1], c[2], st.cond[c[0]])).join('') + '</div><p class="sub">' + esc(d.eq) + '</p>';
        api.$('actions').innerHTML = st.order.map((i) => btn('s' + i, d.steps[i], false, st.done.includes(i) ? ' disabled' : '')).join('') + btn('reset', 'Start again');
        api.table('Procedure followed', [{ k: 'n', label: '#', dp: 0 }, { k: 'w', label: 'Step' }], st.done.map((i, n) => ({ n: n + 1, w: d.steps[i] })));
      };
      api.$('params').oninput = (ev) => { const id = ev.target.id; if (id === 'opK') { st.k = ev.target.value; st.amt = OPREP[st.k].m0; setup(); } else if (id === 'opA') { const v = parseFloat(ev.target.value); if (v > 0) st.amt = v; } else if (id.startsWith('opC_')) st.cond[id.slice(4)] = ev.target.value; };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const d = OPREP[st.k], a = b.dataset.a;
        if (a === 'reset') { setup(); return; }
        const i = +a.slice(1); if (i !== st.done.length) { api.msg('Not yet: think about what has to happen before “' + esc(d.steps[i]) + '”.', 'warn'); return; }
        st.done.push(i); st.at0 = S.t;
        if (st.done.length === d.steps.length) {
          const mol = d.unitIn === 'mL' ? (st.amt * d.rho) / d.Ms : st.amt / d.Ms, theo = mol * d.Mp;
          let f = 0.68 + Math.random() * 0.15, dmp = 0; const notes = [];
          Object.keys(st.cond).forEach((k) => { const e = d.eff[st.cond[k]]; if (e) { f *= e[0]; dmp += e[1]; notes.push(e[2]); } });
          const actual = Number((theo * f).toFixed(3)), mpA = d.mp + dmp - 1, mpB = d.mp + dmp + (dmp ? 3 : 0);
          st.final = { theo, actual };
          api.msg('Product: <b>' + actual.toFixed(3) + ' g</b>, m.p. ' + mpA + '–' + mpB + ' °C (literature ' + d.mp + ' °C).' + (notes.length ? '<br>' + notes.map(esc).join(' ') : ' Sharp m.p.: the product is pure.'), notes.length ? 'warn' : 'ok');
          api.answer([{ id: 'th', label: 'Theoretical yield', unit: 'g', truth: theo, dp: 3, tol: 0.02 }, { id: 'py', label: 'Percentage yield', unit: '%', truth: (actual / theo) * 100, dp: 1, abs: true, tol: 1 }],
            [d.eq, (d.unitIn === 'mL' ? 'mass of ' + d.start + ' $= ' + st.amt + '\\ \\text{mL} \\times ' + d.rho + '\\ \\text{g mL}^{-1} = ' + (st.amt * d.rho).toFixed(3) + '\\ \\text{g}$; ' : '') + 'moles of ' + d.start + ' $n = \\dfrac{m}{M} = \\dfrac{' + (d.unitIn === 'mL' ? st.amt * d.rho : st.amt).toFixed(3) + '}{' + d.Ms + '} = ' + mol.toFixed(5) + '\\ \\text{mol}$ (limiting reagent, 1 : 1)', 'theoretical yield $= ' + mol.toFixed(5) + '\\ \\text{mol} \\times ' + d.Mp + '\\ \\text{g mol}^{-1} = ' + theo.toFixed(3) + '\\ \\text{g}$', '$\\%\\ \\text{yield} = \\dfrac{' + actual.toFixed(3) + '}{' + theo.toFixed(3) + '} \\times 100 = ' + ((actual / theo) * 100).toFixed(1) + '\\,\\%$']);
        } else api.msg('Done: ' + esc(d.steps[i]) + '.');
        render();
      };
      setup();
    },
    draw(g, w, h, s, c, S) {
      const st = S.op; if (!st || !st.done) return; const d = OPREP[st.k], V = OVIS[st.k], n = st.done.length, ph = PHONE(), t = S.t, LT = TH.light;
      const yb = h * 0.93, Ts = st.at0 != null ? t - st.at0 : 99, u = cl(Ts / 4.8), cond = st.cond.c1, bad = cond !== 'ok';
      const prod = { acetanilide: '#f6f6f2', pnitro: '#f0e6a8', pbromo: '#f4f2ea', aspirin: '#f8f8f8', benzoicacid: '#fafafa', sudan: '#e0602a' }[st.k];
      const cx = w * (ph ? 0.36 : 0.4), fw = Math.min(w * (ph ? 0.2 : 0.14), h * 0.33), fh = fw * 1.3, sc = n ? V.sc[n - 1] : 'start';
      let temp = null, warn = '', cap = '';
      bench(g, w, h, yb);
      const mixC = (a, b, k) => { const p = C.hex2rgb(a), q = C.hex2rgb(b); return '#' + [0, 1, 2].map((i) => Math.round(lerp(p[i], q[i], cl(k))).toString(16).padStart(2, '0')).join(''); };
      // a conical flask that can be swirled; thermometer optional (drawn in the flask's frame so it moves with it)
      const sflask = (x, y0, col, lvl, on, o) => {
        o = o || {}; const a = on ? Math.sin(t * 7) * 0.085 * on : 0, ox = on ? Math.cos(t * 7) * fw * 0.035 * on : 0;
        g.save(); g.translate(x + ox, y0); g.rotate(a);
        flask(g, 0, 0, fw, fh, col, lvl, { slope: -Math.tan(a) * 0.8, vortex: on ? fh * 0.035 * on : 0, ppt: o.ppt, pptCol: o.pptCol, settle: o.settle });
        if (o.T != null) thermo(g, fw * 0.08, -fh * 1.3, -fh * 0.07, Math.max(4, fw * 0.055), o.T, -10, 110, { ticks: 10 });
        g.restore();
      };
      // drops from a Pasteur pipette above (x, tipY) landing on a surface at sy, with a local colour flash that spreads and fades
      const drip = (x, tipY, sy, rate, col, flashCol, n0) => {
        dropper(g, x, tipY, fh * 0.75, 0, col); const P = 1 / rate, k = Math.floor(Ts / P), lt = Ts - k * P, fd = Math.min(0.32, P * 0.6);
        if (n0 != null && k >= n0) return;
        g.fillStyle = TH.pick('#c2413a', '#d0503f'); if (lt < fd) drop(g, x, tipY + 2, sy, lt / fd, col);
        else if (flashCol) { const age = (lt - fd) / (P - fd); g.fillStyle = K.rgba(flashCol, 0.55 * (1 - age)); g.beginPath(); g.ellipse(x, sy + 2, fw * (0.06 + 0.25 * age), fw * (0.02 + 0.05 * age), 0, 0, TAU); g.fill(); }
      };
      const surfY = (y0, lvl) => y0 - fh * 0.74 * lvl;
      const clock = (x, y, r, k, txt) => { g.fillStyle = TH.pick('#f4f0fa', '#ffffff'); g.strokeStyle = TH.line(.55); g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 1; g.strokeStyle = '#333'; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); } g.stroke(); g.strokeStyle = '#c0264f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(k * TAU) * r * 0.75, y - Math.cos(k * TAU) * r * 0.75); g.stroke(); g.lineWidth = 1; lab(g, w, txt, x, y + r + 14, 'center', 0.7); };
      const bathX = cx - fw * 1.05, bathW = fw * 2.1, bathH = fh * 0.62;
      const C0 = V.c0, C1 = bad && V.badCol ? V.badCol : V.c1;
      if (sc === 'start') {
        const nb = V.bottles.length, x0 = w * 0.04, spc = Math.min(w * 0.085, (cx - fw * 0.9 - x0) / nb), bwid = spc * 0.72, bht = Math.min(h * 0.36, bwid * 3.2);
        V.bottles.forEach((nm, i) => { const bx = x0 + i * spc; g.fillStyle = nm.indexOf('conc') >= 0 || nm.indexOf('Br') >= 0 ? TH.pick('#5a3a1c', '#7a4f26') : TH.pick('#3a3550', '#b9b3c9'); rr(g, bx, yb - bht * 0.8, bwid, bht * 0.8, 4); g.fill(); g.fillRect(bx + bwid * 0.3, yb - bht * 0.92, bwid * 0.4, bht * 0.14); g.fillStyle = TH.pick('#1d1530', '#4a4252'); g.fillRect(bx + bwid * 0.25, yb - bht, bwid * 0.5, bht * 0.09);
          g.fillStyle = '#f6f2e8'; g.fillRect(bx + bwid * 0.12, yb - bht * 0.72, bwid * 0.76, bht * 0.6); g.save(); g.translate(bx + bwid * 0.5 + 3, yb - bht * 0.15); g.rotate(-Math.PI / 2); g.fillStyle = '#2b2236'; g.font = Math.max(8, Math.min(11, bwid * 0.42)) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'left'; g.fillText(nm, 0, 0); g.restore(); });
        sflask(cx, yb, C0, 0, 0);
        cap = 'Reagents and clean, dry glassware are ready. Choose the first step.';
      } else if (sc === 'mix') {
        const lvl = 0.35 * ease(span(u, 0.05, 0.5)), sw = span(u, 0.5, 0.62) * (1 - span(u, 0.95, 1)) * (u < 1 ? 1 : 0);
        sflask(cx, yb, C0, lvl, sw, { ppt: V.solid ? 1 - ease(span(u, 0.45, 0.95)) : 0, pptCol: '#f4f4f0', settle: 1 });
        if (u < 0.55) { const tilt = ease(span(u, 0, 0.1)) * (1 - ease(span(u, 0.47, 0.55))), cw = fw * 0.22, ch = fh * 1.2, lip = [cx - fw * 0.12, yb - fh - fh * 0.06]; g.save(); g.translate(lip[0], lip[1] - (1 - tilt) * fh * 0.2); g.rotate(tilt * 2.0); g.fillStyle = glassFill(); g.strokeStyle = TH.line(.6); g.fillRect(-cw, 0, cw, ch); g.strokeRect(-cw, 0, cw, ch); g.fillStyle = K.rgba(C0, 0.85); g.fillRect(-cw + 1, ch * (0.35 + 0.6 * span(u, 0.05, 0.5)), cw - 2, ch * (0.65 - 0.6 * span(u, 0.05, 0.5))); g.fillStyle = TH.line(.45); g.fillRect(-cw * 1.6, ch, cw * 2.2, 3); g.restore(); if (tilt > 0.8 && u < 0.5) { g.strokeStyle = K.rgba(C0, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(lip[0], lip[1]); g.lineTo(cx, surfY(yb, lvl)); g.stroke(); g.lineWidth = 1; } }
        cap = u < 0.5 ? 'Measuring the liquid in with a measuring cylinder' : 'Swirling to mix' + (V.solid ? ' and dissolve the solid' : '');
      } else if (sc === 'addswirl') {
        const T0 = V.T.addswirl, few = V.drops, lvl = 0.38 + 0.06 * u, col = mixC(C0, C1, u);
        temp = lerp(T0[0], T0[1], ease(u)); sflask(cx, yb, col, lvl, u < 1 ? 1 : 0, { T: temp });
        if (u < 1) drip(cx - fw * 0.075, yb - fh * 1.08, surfY(yb, lvl), few ? 1.2 : 2.6, V.add, V.flash, few);
        cap = few ? 'Adding ' + few + ' drops of conc. H₂SO₄ (catalyst) while swirling' : 'Adding the reagent dropwise from a Pasteur pipette while swirling the flask' + (T0[1] - T0[0] > 10 ? ': the mixture warms up (exothermic)' : '');
      } else if (sc === 'wbath') {
        const tgt = V.T.wbath; temp = lerp(25, tgt, ease(span(u, 0, 0.45))); hotplate(g, cx, yb, fw * 2.6, fh * 0.16, u < 1 ? 0.6 : 0.6);
        const top = yb - fh * 0.16 - 3; g.fillStyle = TH.pick('rgba(140,180,240,.22)', 'rgba(120,160,220,.28)'); g.fillRect(cx - fw * 1.05, top - fh * 0.45, fw * 2.1, fh * 0.45);
        sflask(cx, top - 2, C1, 0.4, 0);
        beaker(g, cx - fw * 1.05, top, fw * 2.1, fh * 0.75, '#cfe6f5', 0, { grad: false });
        thermo(g, cx + fw * 0.75, top - fh * 1.05, top - fh * 0.1, Math.max(4, fw * 0.05), temp, -10, 110, { ticks: 10 });
        if (temp > 55) for (let i = 0; i < 4; i++) { const p = (t * 0.5 + i / 4) % 1; g.strokeStyle = 'rgba(220,225,235,' + 0.3 * (1 - p) * cl((temp - 55) / 25) + ')'; g.beginPath(); for (let k = 0; k < 7; k++) { const y = top - fh * 0.5 - p * fh * 0.5 - k * 3, x = cx - fw * 0.75 + i * fw * 0.5 + Math.sin(k + t * 3 + i) * 3; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
        clock(w * (ph ? 0.85 : 0.75), h * 0.3, Math.min(h * 0.09, w * 0.05), u, V.time.wbath);
        cap = 'Warming on a water bath at ' + tgt + ' °C';
      } else if (sc === 'ice' || sc === 'addcold' || sc === 'icecool') {
        const warm = sc === 'addcold' && bad && st.k === 'sudan', lvl = sc === 'addcold' ? 0.4 + 0.06 * u : 0.4, Tice = V.T.ice;
        if (sc === 'ice') temp = lerp(25, Tice, ease(u));
        else if (sc === 'addcold') temp = bad ? lerp(V.T.addcold[0], V.T.hot, ease(span(u, 0.05, 0.8))) : V.T.addcold[0] + (V.T.addcold[1] - V.T.addcold[0]) * (0.5 + 0.5 * Math.sin(Ts * 2.4)) * cl(Ts * 2);
        else temp = lerp(20, 4, ease(u));
        const col = sc === 'addcold' ? (warm ? mixC(C0, '#a88a5a', u) : mixC(C0, C1, u)) : sc === 'icecool' ? C1 : C0;
        if (!warm) iceBath(g, bathX, yb, bathW, bathH, t);
        sflask(cx, yb - 2, col, lvl, u < 1 ? (sc === 'icecool' ? 0.4 : 0.8) : 0, { T: temp, ppt: sc === 'icecool' ? ease(u) : 0, pptCol: prod, settle: 0.5 });
        if (sc === 'addcold' && u < 1) drip(cx - fw * 0.075, yb - fh * 1.1, surfY(yb, lvl), bad && !warm ? 3.6 : 1.8, '#f2f2f2', V.flash);
        if (sc === 'icecool' && u < 0.3) drip(cx - fw * 0.075, yb - fh * 1.1, surfY(yb, lvl), 3, '#e8f0f8', null);
        if (warm) for (let i = 0; i < 9; i++) { const p = (t * 0.8 + i / 9) % 1; g.fillStyle = TH.hi(.7); g.beginPath(); g.arc(cx - fw * 0.25 + hash(i) * fw * 0.5, yb - 3 - p * fh * 0.28, 1.6, 0, TAU); g.fill(); }
        if (sc === 'addcold') { warn = temp > V.limit ? 'above ' + V.limit + ' °C!' : ''; if (!ph) lab(g, w, 'keep below ' + V.limit + ' °C', cx + fw * 0.6, yb - fh * 1.15, 'left', 0.65); }
        cap = sc === 'ice' ? 'Cooling in an ice-salt bath with a thermometer in the mixture' : sc === 'icecool' ? (st.k === 'aspirin' ? 'Cold water added; cooling in ice: crystals of product separate' : 'Cooling in ice so that more solid separates') : warm ? 'Diazotising at room temperature: the diazonium salt decomposes and N₂ bubbles off' : bad ? 'Added too fast: the temperature climbs past ' + V.limit + ' °C' : 'Adding dropwise with swirling; each drop warms the mixture a little and the ice bath pulls it back down';
      } else if (sc === 'stand') {
        sflask(cx, yb, C1, 0.46, 0); temp = 25; clock(w * (ph ? 0.82 : 0.7), h * 0.35, Math.min(h * 0.1, w * 0.055), u, V.time.stand);
        cap = 'Standing at room temperature to complete the reaction';
      } else if (sc === 'pour' || sc === 'couple' || sc === 'acidify') {
        // receiving beaker (crushed ice, or the cold naphthol solution, or the benzoate solution) with a stirring rod
        const bw2 = fw * 1.35, bh2 = fh * 0.9, lxC = Math.max(fw * 0.75, cx - fw * 1.9), bx = sc === 'pour' ? cx : sc === 'couple' ? Math.max(cx - bw2 / 2, lxC + fw + 4) : cx - bw2 / 2, inIce = sc === 'couple';
        if (inIce) iceBath(g, bx - fw * 0.3, yb, bw2 + fw * 0.6, bh2 * 0.6, t);
        const pk = sc === 'acidify' ? (bad ? 0.45 : 1) * ease(span(u, 0.1, 0.9)) : ease(span(u, 0.2, 0.85));
        const liq = sc === 'pour' ? (st.k === 'pbromo' ? mixC('#f0b45a', '#e8eef2', ease(span(u, 0.55, 0.95))) : '#e3eef4') : sc === 'couple' ? '#e8d8a8' : '#eef2f4';
        const stirA = t * 5; beaker(g, bx, yb - 1, bw2, bh2, liq, 0.5 + (sc === 'pour' ? 0.12 * span(u, 0.1, 0.6) : 0), { turbid: pk * 0.85, pptCol: prod, ppt: pk * 0.7, vortex: 3 });
        if (sc === 'pour') for (let i = 0; i < 6 * (1 - u); i++) { g.fillStyle = TH.pick('rgba(235,245,255,.6)', 'rgba(255,255,255,.85)'); rr(g, bx + bw2 * (0.15 + 0.12 * i), yb - bh2 * (0.38 + 0.08 * hash(i)), fw * 0.14, fw * 0.12, 2); g.fill(); }
        rod(g, bx + bw2 * 0.5 + Math.cos(stirA) * bw2 * 0.18, yb - bh2 * 0.08 - Math.sin(stirA) * 2, bx + bw2 * 0.72 + Math.cos(stirA) * bw2 * 0.05, yb - bh2 * 1.25);
        if (sc === 'pour') {
          const fx = cx - fw * 1.3, tilt = ease(span(u, 0, 0.12)) * (1 - ease(span(u, 0.55, 0.68))), lip0 = [fx + fw * 0.15, yb - fh], lip1 = [bx + bw2 * 0.25, yb - bh2 - fh * 0.12], lip = [lerp(lip0[0], lip1[0], tilt), lerp(lip0[1], lip1[1], tilt)], rot = tilt * 1.9, lv = 0.45 * (1 - ease(span(u, 0.12, 0.55)));
          g.save(); g.translate(lip[0], lip[1]); g.rotate(rot); g.translate(-fw * 0.15, fh); flask(g, 0, 0, fw, fh, C1, lv * (tilt > 0.1 ? 0.6 : 1), { slope: -Math.tan(Math.min(rot, 1.2)) }); g.restore();
          if (tilt > 0.85 && u < 0.55) { g.strokeStyle = K.rgba(C1, 0.9); g.lineWidth = 2.5; g.beginPath(); g.moveTo(lip[0] + 2, lip[1] + 2); g.lineTo(lip[0] + 3, yb - bh2 * 0.55); g.stroke(); g.lineWidth = 1; }
          if (st.k === 'pbromo' && u > 0.55 && u < 0.95) drip(bx + bw2 * 0.3, yb - bh2 - fh * 0.12, yb - bh2 * 0.6, 2.5, '#f2f2f2', null);
          cap = u < 0.55 ? 'Pouring the reaction mixture onto crushed ice with stirring' : st.k === 'pbromo' ? 'A little NaHSO₃ removes the excess bromine colour' : 'The crude product separates as a solid';
        } else if (sc === 'couple') {
          const lx = lxC; iceBath(g, lx - fw * 0.7, yb, fw * 1.4, fh * 0.5, t); g.save(); g.translate(lx, yb - 2); flask(g, 0, 0, fw * 0.8, fh * 0.8, '#f5ecc0', 0.4 * (1 - 0.8 * u)); g.restore();
          if (u < 1) drip(bx + bw2 * 0.3, yb - bh2 - fh * 0.1, yb - bh2 * 0.5, 2.2, '#f5ecc0', '#e0602a');
          temp = 4; cap = 'Adding the cold diazonium solution slowly to the alkaline β-naphthol with stirring: the orange-red dye forms where each drop lands';
          if (!ph) lab(g, w, 'diazonium salt', lx, yb - fh * 0.85, 'center', 0.65);
        } else {
          if (u < 1) drip(bx + bw2 * 0.3, yb - bh2 - fh * 0.1, yb - bh2 * 0.5, 2.5, '#f2f2f2', '#ffffff');
          // Congo red paper: red above pH 5, blue below pH 3
          const px = bx + bw2 + fw * 0.35, pcol = !bad && u > 0.7 ? '#2f4fb0' : '#d33a3a'; g.fillStyle = pcol; g.fillRect(px, yb - fh * 0.55, fw * 0.12, fh * 0.45); if (!ph) lab(g, w, 'Congo red paper', px + fw * 0.2, yb - fh * 0.3, 'left', 0.65);
          cap = 'Adding conc. HCl dropwise with stirring: white benzoic acid precipitates' + (bad ? '. Only neutral: the paper is still red and much benzoate stays dissolved' : u > 0.7 ? '. Congo red paper turns blue: the solution is clearly acidic' : '');
        }
      } else if (sc === 'reflux' || sc === 'cool') {
        const on = sc === 'reflux', rx = cx, rr0 = fw * 0.5, ry = yb - fh * 0.2 - rr0, rodX = rx - fw * 1.3;
        stand(g, rodX, h * 0.13, yb, fw * 1.4);
        if (on) { g.fillStyle = TH.pick('#4b4060', '#8a8499'); g.beginPath(); g.moveTo(rx - rr0 * 1.35, ry); g.quadraticCurveTo(rx - rr0 * 1.35, yb, rx, yb); g.quadraticCurveTo(rx + rr0 * 1.35, yb, rx + rr0 * 1.35, ry); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,110,50,' + (0.25 + 0.1 * Math.sin(t * 3)) + ')'; g.fillRect(rx - rr0 * 0.6, yb - fh * 0.08, rr0 * 1.2, 3); }
        else { g.fillStyle = TH.pick('#9b7a52', '#b08a5e'); g.beginPath(); g.ellipse(rx, yb - 3, rr0 * 0.7, 4, 0, 0, TAU); g.fill(); }
        const cy0 = on ? ry : yb - 6 - rr0, oily = on ? 1 - ease(u) : 0;
        g.fillStyle = glassFill(); g.beginPath(); g.arc(rx, cy0, rr0, 0, TAU); g.fill();
        g.save(); g.beginPath(); g.arc(rx, cy0, rr0, 0, TAU); g.clip(); g.fillStyle = K.rgba('#eef2f4', 0.85); g.fillRect(rx - rr0, cy0 - rr0 * 0.1, rr0 * 2, rr0 * 1.2);
        for (let i = 0; i < 7 * oily; i++) { g.fillStyle = 'rgba(240,220,150,.85)'; g.beginPath(); g.ellipse(rx - rr0 * 0.6 + i * rr0 * 0.2, cy0 - rr0 * 0.08, rr0 * 0.08, rr0 * 0.04, 0, 0, TAU); g.fill(); }
        if (on) for (let i = 0; i < 10; i++) { const p = (t * 1.6 + hash(i)) % 1; g.strokeStyle = TH.hi(.8); g.beginPath(); g.arc(rx - rr0 * 0.5 + hash(i + 3) * rr0, cy0 + rr0 * 0.9 - p * rr0, 1.5 + p * 1.5, 0, TAU); g.stroke(); }
        g.restore(); g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; g.beginPath(); g.arc(rx, cy0, rr0, -Math.PI / 2 + 0.25, -Math.PI / 2 - 0.25 + TAU); g.stroke(); const nk = rr0 * 0.24;
        g.beginPath(); g.moveTo(rx - nk, cy0 - rr0 + 1); g.lineTo(rx - nk, cy0 - rr0 - fh * 0.2); g.moveTo(rx + nk, cy0 - rr0 + 1); g.lineTo(rx + nk, cy0 - rr0 - fh * 0.2); g.stroke(); g.lineWidth = 1;
        if (on) {
          // Liebig condenser: cooling water in at the bottom, out at the top; condensate drips back (the reflux ring)
          const ct = h * 0.14, cb = cy0 - rr0 - fh * 0.2, jw = nk * 2.6;
          g.fillStyle = TH.pick('rgba(120,170,255,.22)', 'rgba(110,160,230,.28)'); g.fillRect(rx - jw, ct + (cb - ct) * 0.12, jw * 2, (cb - ct) * 0.76);
          g.strokeStyle = TH.line(.55); g.strokeRect(rx - jw, ct + (cb - ct) * 0.12, jw * 2, (cb - ct) * 0.76); g.beginPath(); g.moveTo(rx - nk, ct); g.lineTo(rx - nk, cb); g.moveTo(rx + nk, ct); g.lineTo(rx + nk, cb); g.stroke();
          g.strokeStyle = TH.pick('#5a4a3a', '#6b5a48'); g.lineWidth = Math.max(3, fw * 0.05); g.beginPath(); g.moveTo(rx + jw, ct + (cb - ct) * 0.8); g.quadraticCurveTo(rx + jw + fw * 0.6, ct + (cb - ct) * 0.85, rx + jw + fw * 0.9, yb - 3); g.moveTo(rx + jw, ct + (cb - ct) * 0.2); g.quadraticCurveTo(rx + jw + fw * 0.8, ct + (cb - ct) * 0.15, rx + jw + fw * 1.3, yb - 3); g.stroke(); g.lineWidth = 1;
          if (!ph) { lab(g, w, 'water in', rx + jw + fw * 0.95, yb - fh * 0.2, 'left', 0.6); lab(g, w, 'water out', rx + jw + fw * 0.6, ct + (cb - ct) * 0.12, 'left', 0.6); }
          for (let i = 0; i < 3; i++) { const p = (t * 1.2 + i / 3) % 1; drop(g, rx, cb - (cb - ct) * 0.35, cb + rr0 * 0.6, p, '#eef2f4'); }
          clamp(g, rodX, rx, ct + (cb - ct) * 0.5, jw * 2); clamp(g, rodX, rx, cy0 - rr0 - fh * 0.1, nk * 2);
          temp = lerp(25, V.T.reflux, ease(span(u, 0, 0.35))); clock(w * (ph ? 0.85 : 0.78), h * 0.3, Math.min(h * 0.09, w * 0.05), u, V.time.reflux);
          cap = 'Refluxing in a heating mantle: vapour condenses in the water-cooled condenser and runs back' + (oily > 0.1 ? '; oily drops of ester still float' : '; no oily drops left: hydrolysis complete');
        } else { temp = lerp(100, 28, ease(u)); clamp(g, rodX, rx, cy0 - rr0 - fh * 0.1, nk * 2); cap = 'Condenser removed; the clear solution of sodium benzoate cools'; }
      } else if (sc === 'ice2') {
        const lx = Math.max(fw * 0.75, cx - fw * 1.6); iceBath(g, lx - fw * 0.7, yb, fw * 1.4, fh * 0.5, t); g.save(); g.translate(lx, yb - 2); flask(g, 0, 0, fw * 0.8, fh * 0.8, '#f5ecc0', 0.4); g.restore(); if (!ph) lab(g, w, 'diazonium salt (0–5 °C)', lx, yb - fh * 0.85, 'center', 0.65);
        const bw2 = fw * 1.35, bh2 = fh * 0.9, bx = Math.max(cx + fw * 0.2, lx + fw + 4); iceBath(g, bx - fw * 0.3, yb, bw2 + fw * 0.6, bh2 * 0.6, t);
        beaker(g, bx, yb - 1, bw2, bh2, '#e8d8a8', 0.5, { ppt: 1 - ease(u), pptCol: '#f0ece0', vortex: u < 1 ? 3 : 0 }); temp = lerp(25, 4, ease(u));
        thermo(g, bx + bw2 * 0.7, yb - bh2 * 1.4, yb - bh2 * 0.15, Math.max(4, fw * 0.05), temp, -10, 110, { ticks: 10 });
        rod(g, bx + bw2 * 0.4 + Math.cos(t * 4) * bw2 * 0.12, yb - bh2 * 0.1, bx + bw2 * 0.3, yb - bh2 * 1.3);
        cap = 'β-Naphthol dissolving in NaOH (as the naphthoxide ion), cooled in ice';
      } else if (sc === 'filter') {
        const bxS = cx + fw * 1.1, bS = Math.min(h * 0.58, w * (ph ? 0.3 : 0.2)), slurry = u < 0.6 ? ease(span(u, 0.08, 0.3)) * (1 - ease(span(u, 0.3, 0.6))) : 0, cake = ease(span(u, 0.15, 0.6)), filt = 0.4 * ease(span(u, 0.1, 0.8));
        const tilt = ease(span(u, 0, 0.08)) * (1 - ease(span(u, 0.42, 0.5))), bw2 = fw * 1.1, bh2 = fh * 0.8, lip0 = [cx - fw * 1.6 + bw2, yb - bh2], lip1 = [bxS - bS * 0.36, yb - bS * 1.22], lip = [lerp(lip0[0], lip1[0], tilt), lerp(lip0[1], lip1[1], tilt) - Math.sin(Math.PI * tilt) * fh * 0.2], rot = tilt * 1.75;
        // wash bottle (polythene, bent nozzle) squirting ice-cold water over the cake
        const wx = bxS + bS * 0.75, wy = yb, wsh = u > 0.55 && u < 0.85 ? 1 : 0; g.fillStyle = TH.pick('rgba(235,240,250,.25)', 'rgba(255,255,255,.8)'); g.strokeStyle = TH.line(.5); rr(g, wx - fw * 0.22, wy - fh * 0.65, fw * 0.44, fh * 0.65, 6); g.fill(); g.stroke(); g.strokeStyle = TH.line(.6); g.lineWidth = 2; g.beginPath(); g.moveTo(wx, wy - fh * 0.65); g.lineTo(wx, wy - fh * 0.8); g.lineTo(wx - fw * 0.3, wy - fh * 0.92); g.stroke(); g.lineWidth = 1;
        const top = buchner(g, bxS, yb, bS, { slurry, cake, filtrate: filt, drip: u > 0.12 && u < 0.95, t, tubeTo: w + 4, cakeCol: prod, slurryCol: '#e9eef0' }).top;
        g.save(); g.translate(lip[0], lip[1]); g.rotate(rot); beaker(g, -bw2, bh2, bw2, bh2, '#e3eef4', 0.5 * (1 - ease(span(u, 0.1, 0.45))), { turbid: 0.8 * (1 - ease(span(u, 0.1, 0.45))), pptCol: prod, slope: -Math.tan(Math.min(rot, 1.2)) }); g.restore();
        if (tilt > 0.85) { g.strokeStyle = K.rgba(prod, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(lip[0] + 2, lip[1] + 2); g.lineTo(lip[0] + 3, top + 6); g.stroke(); g.lineWidth = 1; }
        if (wsh) { g.strokeStyle = 'rgba(160,200,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(wx - fw * 0.3, wy - fh * 0.92); g.quadraticCurveTo(bxS + bS * 0.1, top - fh * 0.15, bxS, top + 8); g.stroke(); g.lineWidth = 1; }
        if (!ph && w - (bxS + bS * 0.4) > 60) lab(g, w, 'to the water pump →', w - 6, Math.min(h - 3, yb + 13), 'right', 0.5);
        cap = u < 0.5 ? 'Filtering at the pump: pouring the suspension onto the Buchner funnel' : u < 0.85 ? 'Washing the crystals with a little ice-cold water' : 'Air is sucked through to dry the solid';
        if (st.k === 'pnitro' && u >= 0.85) cap += '; then it is recrystallised from ethanol';
      } else if (sc === 'recryst') {
        if (bad && st.k === 'acetanilide') {
          const gx = cx, gy = yb - 4, gw = fw * 1.4; g.fillStyle = glassFill(); g.strokeStyle = TH.line(.6); g.beginPath(); g.ellipse(gx, gy - 3, gw / 2, gw * 0.1, 0, 0, Math.PI); g.fill(); g.stroke();
          g.fillStyle = '#e2cf9e'; g.beginPath(); g.ellipse(gx, gy - 5, gw * 0.3, gw * 0.07, 0, Math.PI, TAU); g.fill();
          cap = 'Recrystallisation skipped: the crude, discoloured product is dried as it is';
        } else {
          const hot = u < 0.5, mv = ease(span(u, 0.45, 0.6)), fx = lerp(cx, cx + fw * 1.6, mv); hotplate(g, cx, yb, fw * 1.9, fh * 0.16, hot ? 0.75 : 0.1);
          const y0 = lerp(yb - fh * 0.16 - 3, yb, mv); temp = hot ? lerp(25, V.T.solv, ease(span(u, 0, 0.3))) : lerp(V.T.solv, 22, ease(span(u, 0.5, 1)));
          const dis = 1 - ease(span(u, 0.08, 0.4)), grow = ease(span(u, 0.62, 1));
          g.save(); g.translate(fx, y0); flask(g, 0, 0, fw, fh, V.solvC || '#eef2f6', 0.32, { ppt: dis, pptCol: bad ? '#e8dcb5' : prod, settle: 1 });
          if (hot && temp > V.T.solv - 4) for (let i = 0; i < 6; i++) { const p = (t * 1.5 + hash(i)) % 1; g.strokeStyle = TH.hi(.7); g.beginPath(); g.arc(-fw * 0.3 + hash(i + 4) * fw * 0.6, -3 - p * fh * 0.2, 1.4, 0, TAU); g.stroke(); }
          g.strokeStyle = K.rgba(prod === '#e0602a' ? prod : TH.light ? '#9aa3b5' : '#ffffff', 0.9); g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 26; i++) { const ln = fw * 0.08 * grow * (0.5 + hash(i + 70)), x = -fw * 0.36 + hash(i + 30) * fw * 0.72, y = -2 - hash(i + 50) * fh * 0.2, a = hash(i + 90) * Math.PI; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * ln, y - Math.abs(Math.sin(a)) * ln); } g.stroke(); g.lineWidth = 1;
          g.restore();
          cap = hot ? 'Dissolving the crude product in the minimum of hot ' + V.solvN : 'Cooling slowly: pure crystals grow, impurities stay in solution' + (st.k === 'aspirin' && bad ? '. Then dried moist in a 110 °C oven: some aspirin hydrolyses back to salicylic acid' : '');
        }
      }
      if (temp != null) { const dw = Math.min(w * 0.26, 150); K.display(g, w, temp.toFixed(0) + ' °C', w - dw - 10, 10, dw); if (warn) { g.fillStyle = '#ff5a6e'; g.font = '700 13px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText(warn, w - dw / 2 - 10, 72); } }
      if (ph) cap = 'Step ' + n + ' of ' + d.steps.length + (cap ? ': ' + cap : ''); else lab(g, w, d.name + ' · step ' + n + ' of ' + d.steps.length, 12, 20, 'left', 0.85, Math.max(11, Math.min(13, w * 0.017)));
      K.caption(cap);
    },
  });

  // ================================================================ chromatography: TLC and column
  // Three samples. Colourless compounds (the analgesics) need UV light or iodine to be seen; coloured ones
  // (leaf pigments, nitroanilines) are seen directly, and can be watched moving while the plate develops.
  // R_f = 1/(1 + k), k = k1 × 10^(1.8 (1 − φ)) × f, where φ is the eluent strength and f a polar-additive factor.
  const TSETS = {
    analgesic: {
      name: 'Analgesic tablet (colourless compounds)', unk: 'tablet', std: true, defE: 'ea', acidOpt: true,
      cmp: { aspirin: { name: 'aspirin', tag: 'A', k1: 1.0, acid: true, col: null, syn: ['aspirin', 'acetylsalicylic'] }, paracetamol: { name: 'paracetamol', tag: 'P', k1: 1.9, col: null, syn: ['paracetamol', 'acetaminophen', '4-acetamidophenol'] }, caffeine: { name: 'caffeine', tag: 'C', k1: 5.0, col: null, iodineWeak: true, syn: ['caffeine'] } },
      elu: { h1: ['hexane : ethyl acetate 1 : 1', 0.5, 1], h3: ['hexane : ethyl acetate 1 : 3', 0.75, 1], ea: ['ethyl acetate', 1, 1], eam: ['ethyl acetate : methanol 9 : 1', 1, 0.22] },
      pickMix: (ks) => { const t = ks.filter(() => Math.random() < 0.6); return t.length ? t : [pick(ks)]; },
    },
    pigments: {
      name: 'Spinach leaf extract (coloured pigments)', unk: 'leaf extract', std: false, defE: 'ha73', acidOpt: false,
      cmp: { carotene: { name: 'β-carotene', tag: '', k1: 0.015, col: '#f08a1c', syn: ['carotene'] }, pheo: { name: 'pheophytin a', tag: '', k1: 0.12, col: '#6f6b3a', syn: ['pheophytin'] }, chla: { name: 'chlorophyll a', tag: '', k1: 0.22, col: '#2f8a62', syn: ['chlorophylla', 'chlorophyll a'] }, chlb: { name: 'chlorophyll b', tag: '', k1: 0.35, col: '#8aab3a', syn: ['chlorophyllb', 'chlorophyll b'] }, lutein: { name: 'lutein (a xanthophyll)', tag: '', k1: 0.55, col: '#e6c22e', syn: ['lutein', 'xanthophyll'] } },
      elu: { ha91: ['hexane : acetone 9 : 1', 0.4, 1], ha73: ['hexane : acetone 7 : 3', 0.7, 1], ha55: ['hexane : acetone 1 : 1', 1, 1] },
      pickMix: (ks) => ks.slice(),
    },
    nitro: {
      name: 'Nitroanilines (yellow compounds)', unk: 'unknown', std: true, defE: 'h1', acidOpt: false,
      cmp: { ona: { name: 'o-nitroaniline', tag: 'o', k1: 0.09, col: '#e89a1e', syn: ['onitroaniline', '2nitroaniline', 'orthonitroaniline'] }, pna: { name: 'p-nitroaniline', tag: 'p', k1: 0.3, col: '#f0cf2a', syn: ['pnitroaniline', '4nitroaniline', 'paranitroaniline'] } },
      elu: { h4: ['hexane : ethyl acetate 4 : 1', 0.2, 1], h1: ['hexane : ethyl acetate 1 : 1', 0.5, 1], ea: ['ethyl acetate', 1, 1] },
      pickMix: (ks) => { const r = Math.random(); return r < 0.4 ? ['ona'] : r < 0.8 ? ['pna'] : ['ona', 'pna']; },
    },
  };
  PX.add({
    id: 'tlc', area: 'Organic chemistry', title: 'TLC and column chromatography', short: 'Rf values, identification, and how spots are made visible', aspect: 0.6,
    steps: ['Draw a light pencil line (never ink) 1 cm from the bottom of a silica gel plate and touch each sample onto it with a fine glass capillary, keeping the spots small.', 'Develop in a closed jar lined with filter paper (a wick) so that the air inside is saturated with eluent vapour. The eluent is only about 0.5 cm deep, below the start line. Take the plate out when the front is about 1 cm from the top and mark the front with a pencil at once.', 'Make the spots visible. Coloured compounds (leaf pigments, nitroanilines, dyes) are seen directly, even while the plate develops. Colourless compounds need help: under UV light (254 nm) the fluorescent indicator in the plate glows green and compounds that absorb UV show as dark spots; in an iodine chamber most organic compounds take up iodine and show brown spots (circle them in pencil: they fade).', 'Measure with the ruler beside the plate (0 = start line): click or tap the centre of each spot and the solvent front to place the measuring line (↑ ↓ keys fine-tune it), and note each distance.', '$R_f = \\dfrac{\\text{distance moved by spot}}{\\text{distance moved by solvent front}}$. Compounds held more strongly by the polar silica move less; a more polar eluent moves everything further. Aim for $R_f$ values between 0.2 and 0.8.', 'Column chromatography works on the same principle: the least strongly held compound comes off first.'],
    custom(api, S) {
      const st = (S.tl = { set: 'pigments', e: 'ha73', acid: false, run: 0, devd: false, mode: 'tlc', vis: null });
      const D = () => TSETS[st.set], kOf = (k) => { const d = D(), e = d.elu[st.e]; return d.cmp[k].k1 * Math.pow(10, 1.8 * (1 - e[1])) * e[2]; };
      st.rf = (k) => (1 / (1 + kOf(k))) * (1 + (st.jit ? st.jit[k] : 0));
      st.D = D; st.kOf = kOf;
      const setup = () => { const d = D(), ks = Object.keys(d.cmp); st.tab = d.pickMix(ks); st.jit = {}; ks.forEach((k) => (st.jit[k] = N(0.012))); newPlate(); };
      // measuring line: click or tap on the plate, or use the arrow keys, to line it up with a spot centre or the solvent front
      const cvs = api.$('bench');
      if (!cvs._tlcBound) {
        cvs._tlcBound = true; cvs.tabIndex = 0;
        const setY = (ev) => { const S2 = api.S; if (!S2.exp || S2.exp.id !== 'tlc' || !S2.tl || S2.tl.mode !== 'tlc') return; const r = cvs.getBoundingClientRect(); S2.tl.my = ev.clientY - r.top; };
        cvs.addEventListener('pointerdown', (ev) => { setY(ev); if (api.S.tl && api.S.tl.vis) { try { cvs.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } } });
        cvs.addEventListener('pointermove', (ev) => { if (cvs.hasPointerCapture && cvs.hasPointerCapture(ev.pointerId)) setY(ev); });
        cvs.addEventListener('keydown', (ev) => { const S2 = api.S; if (!S2.exp || S2.exp.id !== 'tlc' || !S2.tl || S2.tl.geo == null) return; const G = S2.tl.geo; if (S2.tl.my == null) S2.tl.my = G.start; if (ev.key === 'ArrowUp') { S2.tl.my -= G.cm * 0.05; ev.preventDefault(); } if (ev.key === 'ArrowDown') { S2.tl.my += G.cm * 0.05; ev.preventDefault(); } });
      }
      const lanesOf = () => { const d = D(); return (d.std ? Object.keys(d.cmp).map((k) => ({ ks: [k], label: d.cmp[k].tag })) : []).concat([{ ks: st.tab, label: d.unk }]); };
      st.lanesOf = lanesOf;
      const render = () => {
        const d = D();
        api.$('params').innerHTML = '<div class="two-col">' + sel('tS', 'Sample', Object.keys(TSETS).map((k) => [k, TSETS[k].name]), st.set) + sel('tM', 'Technique', [['tlc', 'Thin-layer chromatography'], ['col', 'Column chromatography (same sample)']], st.mode) + sel('tE', 'Eluent', Object.keys(d.elu).map((k) => [k, d.elu[k][0]]), st.e) + (d.acidOpt ? sel('tA', 'Additive', [['0', 'none'], ['1', '1 % acetic acid']], st.acid ? '1' : '0') : '') + '</div>';
        const marks = [['front', 'solvent front']].concat(d.std ? Object.keys(d.cmp).map((k) => [k, 'spot ' + d.cmp[k].tag + ' (' + d.cmp[k].name + ' standard)']) : []).concat([1, 2, 3, 4, 5].slice(0, d.std ? 3 : 5).map((n) => ['u' + n, d.unk + ' spot ' + n + (n === 1 ? ' (lowest)' : '')]));
        api.$('actions').innerHTML = (st.mode === 'tlc' ? btn('dev', 'Develop the plate', true) + btn('look', 'Look at the plate') + btn('uv', 'UV lamp (254 nm)') + btn('iodine', 'Iodine chamber') +
          (st.vis ? '<span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap"><select id="tW" aria-label="What the measuring line is on" style="min-height:44px;border-radius:12px;padding:8px 10px;background:var(--field);color:inherit;border:1px solid var(--line)">' + marks.map((x) => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '</select>' + btn('note', 'Note this distance') + '</span>' : '') : btn('col', 'Run the column', true)) + btn('reset', 'New sample');
      };
      const newPlate = () => { st.devd = false; st.run = 0; st.vis = null; st.my = null; st.meas = []; st.spotT = S.t; st.devT = null; st.doneT = null; api.answer(null); api.table('', [], []); api.msg(''); render(); };   /* a new eluent needs a new plate */
      const visible = (k, how) => { const c = D().cmp[k]; if (how === 'uv') return true; if (how === 'iodine') return !c.iodineWeak || 'weak'; return !!c.col; };
      st.visible = visible;
      const showAnswer = () => {
        const d = D();
        if (st.set === 'analgesic') api.answer([{ id: 'r', label: '$R_f$ of caffeine in this eluent', unit: '', truth: st.rf('caffeine'), dp: 2, abs: true, tol: 0.03 }, { id: 'c', label: 'Components of the tablet (names, comma-separated)', text: true, accept: (v) => { const s2 = v.toLowerCase().replace(/\b(no|not|without)\s+\w+/g, ''); return Object.keys(d.cmp).every((k) => d.cmp[k].syn.some((n) => s2.includes(n)) === st.tab.includes(k)); }, truthText: st.tab.map((k) => d.cmp[k].name).join(', ') }], work);
        else if (st.set === 'pigments') api.answer([{ id: 'r', label: '$R_f$ of chlorophyll a (the blue-green spot)', unit: '', truth: st.rf('chla'), dp: 2, abs: true, tol: 0.03 }, { id: 'f', label: 'Which pigment moves furthest?', text: true, accept: (v) => /carotene/i.test(v), truthText: 'β-carotene (an orange hydrocarbon with no polar groups)' }], work);
        else api.answer([{ id: 'r', label: '$R_f$ of p-nitroaniline in this eluent', unit: '', truth: st.rf('pna'), dp: 2, abs: true, tol: 0.03 }, { id: 'c', label: 'The unknown contains (o-, p-, or both)', text: true, accept: (v) => { const t = v.toLowerCase().replace(/[^a-z0-9]/g, ''), hasO = /(^|[^a-z])o($|[^a-z])|ortho|2nitro|onitro/.test(v.toLowerCase()) || t.includes('onitro') || t.includes('ortho'), hasP = /(^|[^a-z])p($|[^a-z])|para|4nitro|pnitro/.test(v.toLowerCase()) || t.includes('pnitro') || t.includes('para'), both = /both/.test(v.toLowerCase()); return (both || hasO) === st.tab.includes('ona') && (both || hasP) === st.tab.includes('pna'); }, truthText: st.tab.map((k) => d.cmp[k].name).join(' and ') }], work);
      };
      const work = () => { const d = D(); return ['solvent front = 8.00 cm from the start line'].concat(Object.keys(d.cmp).filter((k) => d.std || st.tab.includes(k)).map((k) => d.cmp[k].name + ': spot at ' + (8 * st.rf(k)).toFixed(2) + ' cm, so $R_f = \\dfrac{' + (8 * st.rf(k)).toFixed(2) + '\\ \\text{cm}}{8.00\\ \\text{cm}} = ' + st.rf(k).toFixed(2) + '$'),
        st.set === 'analgesic' ? ['Each tablet spot is matched to the standard with the same $R_f$ (same eluent, same plate); co-spotting confirms it.', 'Order of R_f on silica here: aspirin > paracetamol > caffeine.'] :
        st.set === 'pigments' ? ['Order (top to bottom): β-carotene (hydrocarbon, least polar) > pheophytin a (chlorophyll without Mg²⁺) > chlorophyll a > chlorophyll b (an extra –CHO group makes it more polar) > xanthophylls such as lutein (two –OH groups).'] :
        ['o-Nitroaniline runs higher than p-nitroaniline: its –NH₂ and –NO₂ groups are next to each other and form an intramolecular hydrogen bond, so they bind less to the silica. In the para isomer both groups are free to hydrogen-bond to the silica.']); };
      api.$('params').oninput = (ev) => {
        const id = ev.target.id;
        if (id === 'tS') { st.set = ev.target.value; st.e = TSETS[st.set].defE; st.acid = false; setup(); }
        if (id === 'tE') { st.e = ev.target.value; newPlate(); }
        if (id === 'tA') { st.acid = ev.target.value === '1'; newPlate(); }
        if (id === 'tM') { st.mode = ev.target.value; newPlate(); }
      };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, d = D();
        if (a === 'reset') { setup(); return; }
        if (a === 'dev') { st.devT = S.t; st.doneT = null; st.vis = null; st.my = null; st.meas = []; api.answer(null); api.table('', [], []); st.run = 0.001; st.devd = true; render(); api.msg(Object.values(d.cmp).some((c) => c.col) ? 'Developing: the coloured compounds can be seen moving up the plate.' : 'Developing… (nothing is visible yet: these compounds are colourless).'); }
        if (a === 'col') { st.run = 0.001; st.devT = S.t; api.msg('Eluting: the compound held least strongly by the silica comes off first.'); }
        if (a === 'look' || a === 'uv' || a === 'iodine') {
          if (!st.devd || st.run < 1) { api.msg('Develop the plate fully first, then mark the solvent front.', 'warn'); return; }
          const shown = st.tab.concat(d.std ? Object.keys(d.cmp) : []).filter((k) => visible(k, a));
          st.vis = shown.length ? a : null; st.visT = S.t; render();
          if (!shown.length) { api.msg('Nothing can be seen: these compounds are colourless. Use the UV lamp or the iodine chamber.', 'warn'); return; }
          const good = Object.keys(d.cmp).filter((k) => d.std || st.tab.includes(k)).every((k) => { const rf = st.rf(k); return rf > 0.1 && rf < 0.9; });
          const how = a === 'look' ? 'The coloured spots are visible in ordinary light.' : a === 'uv' ? 'Under 254 nm light the plate glows green and every compound that absorbs UV shows as a dark spot.' : 'In iodine vapour the compounds take up iodine and show as brown spots' + (Object.values(d.cmp).some((c) => c.iodineWeak) ? ' (caffeine only faintly)' : '') + '. Circle them in pencil: they fade as the iodine evaporates.';
          api.msg(how + ' Use the ruler (0 = start line): click or tap the centre of each spot and the front, then press “Note this distance”. $R_f = \\dfrac{\\text{spot distance}}{\\text{front distance}}$.' + (good ? '' : '<br><b>Note:</b> some spots are very close to the start or the front: try a different eluent so that $R_f$ lies between 0.2 and 0.8.') + (d.acidOpt && !st.acid ? '<br>The aspirin spot is streaked: adding acetic acid to the eluent sharpens it.' : ''), good ? 'ok' : 'warn');
          showAnswer();
        }
        if (a === 'note') {
          if (st.my == null || !st.geo) { api.msg('Click or tap on the plate first to place the measuring line.', 'warn'); return; }
          const dd = Math.max(0, Math.round(((st.geo.start - st.my) / st.geo.cm) / 0.05) * 0.05), sel2 = api.$('tW'), lab = sel2.options[sel2.selectedIndex].text;
          st.meas = st.meas.filter((x) => x.what !== lab); st.meas.push({ what: lab, d: dd });
          api.table('Your measurements (from the start line)', [{ k: 'what', label: 'Mark' }, { k: 'd', label: 'distance / cm', dp: 2 }], st.meas);
        }
      };
      setup();
    },
    draw(g, w, h, s, c, S) {
      const st = S.tl; if (!st || !st.D) return; const dt = Math.min(0.1, S.t - (st.lt || S.t)); st.lt = S.t;
      const tlc = st.mode === 'tlc', lowerU = tlc && st.devT != null ? cl((S.t - st.devT) / 1.2) : 1;
      if (st.run > 0 && st.run < 1 && lowerU >= 1) st.run = Math.min(1, st.run + dt * (tlc ? 0.3 : 0.4));
      if (tlc && st.devd && st.run >= 1 && st.doneT == null) st.doneT = S.t;
      const outU = !tlc || !st.devd ? 1 : st.doneT != null ? cl((S.t - st.doneT) / 1.1) : 0;
      const d = st.D();
      if (tlc) {
        const px = w * 0.32, pw = Math.min(w * 0.36, 300), pt = h * 0.05, pb = h * 0.95, start = pb - h * 0.08, frontFull = pt + h * 0.06, cm = (start - frontFull) / 8, frontY = start - (start - frontFull) * st.run;
        st.geo = { start, cm };
        g.canvas.style.touchAction = st.vis ? 'none' : '';   // while measuring, a finger drags the line instead of scrolling the page
        const room = w - (px + pw), rx0 = px + pw + 14, LT = TH.light, inJar = st.devd && outU < 1, visAge = st.visT != null ? S.t - st.visT : 99;
        if (st.vis === 'uv') { g.fillStyle = 'rgba(8,0,24,' + (LT ? 0.35 : 0.5) + ')'; g.fillRect(0, 0, w, h); }   /* UV viewing is done in the dark */
        // ---------- developing jar (lined with a filter-paper wick, about 0.5 cm of eluent, lid on)
        const jm = Math.max(12, pw * 0.14), jx0 = px - jm, jx1 = px + pw + jm, jt = pt - h * 0.015, jb = pb + h * 0.02, sy = pb - (pb - start) * 0.5;
        const jarBack = (x0, x1, t0, b0, sY, a) => {
          g.globalAlpha = a; g.fillStyle = glassFill(); g.fillRect(x0, t0, x1 - x0, b0 - t0);
          g.fillStyle = TH.pick('rgba(240,240,235,.5)', 'rgba(255,255,255,.95)'); g.fillRect(x0 + 3, t0 + (b0 - t0) * 0.08, x1 - x0 - 6, sY - t0 - (b0 - t0) * 0.08);
          g.fillStyle = 'rgba(140,180,230,.12)'; g.fillRect(x0 + 3, t0 + (b0 - t0) * 0.25, x1 - x0 - 6, sY - t0 - (b0 - t0) * 0.25);
          g.fillStyle = 'rgba(150,190,240,.35)'; g.fillRect(x0 + 1, sY, x1 - x0 - 2, b0 - sY); g.globalAlpha = 1;
        };
        const jarFront = (x0, x1, t0, b0, sY, a, lidDx) => {
          g.globalAlpha = a; g.fillStyle = 'rgba(150,190,240,.25)'; g.fillRect(x0 + 1, sY, x1 - x0 - 2, b0 - sY); g.strokeStyle = TH.hi(.5); g.beginPath(); g.moveTo(x0 + 1, sY); g.lineTo(x1 - 1, sY); g.stroke();
          g.strokeStyle = TH.line(.6); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, t0); g.lineTo(x0, b0); g.lineTo(x1, b0); g.lineTo(x1, t0); g.stroke(); g.lineWidth = 1;
          g.fillStyle = TH.pick('rgba(255,255,255,.18)', 'rgba(120,130,170,.25)'); g.strokeStyle = TH.line(.55); rr(g, x0 - 4 + lidDx, t0 - 7, x1 - x0 + 8, 7, 3); g.fill(); g.stroke();
          g.strokeStyle = TH.hi(.18); g.beginPath(); g.moveTo(x0 + 5, t0 + 10); g.lineTo(x0 + 5, b0 - 10); g.stroke(); g.globalAlpha = 1;
        };
        let offY = 0, jarA = 0, lidDx = 0;
        if (inJar) { jarA = 1 - ease(outU); offY = -(1 - ease(lowerU)) * h * 0.35 - Math.sin(Math.PI * cl(outU * 1.4)) * h * 0.1; lidDx = (lowerU < 1 ? Math.sin(Math.PI * lowerU) : 0) * (jx1 - jx0) * 0.6 + (outU > 0 ? Math.sin(Math.PI * outU) * (jx1 - jx0) * 0.6 : 0); jarBack(jx0, jx1, jt, jb, sy, jarA); }
        // ---------- the plate
        g.save(); g.translate(0, offY);
        g.fillStyle = st.vis === 'uv' ? '#86d98f' : st.vis === 'iodine' ? '#f1ead2' : '#eef1ee'; g.fillRect(px, pt, pw, pb - pt);
        if (st.vis === 'uv') { g.fillStyle = 'rgba(150,255,160,.25)'; g.fillRect(px - 3, pt - 3, pw + 6, pb - pt + 6); }
        if (st.run > 0 && st.run < 1) { g.fillStyle = 'rgba(120,180,255,.22)'; g.beginPath(); g.moveTo(px, pb); for (let i = 0; i <= 12; i++) { const x = px + pw * i / 12; g.lineTo(x, frontY + Math.sin(i * 1.7 + st.run * 9) * 1.2); } g.lineTo(px + pw, pb); g.closePath(); g.fill(); }
        g.strokeStyle = 'rgba(40,40,40,.65)'; g.beginPath(); g.moveTo(px, start); g.lineTo(px + pw, start); g.stroke();
        const mark = st.run >= 1 ? cl((outU - 0.55) / 0.4) : 0;
        if (mark > 0) { g.setLineDash([4, 3]); g.beginPath(); g.moveTo(px, frontY); g.lineTo(px + pw * mark, frontY); g.stroke(); g.setLineDash([]); if (mark >= 1) { g.fillStyle = '#333'; g.font = '10px Hanken Grotesk, sans-serif'; g.textAlign = 'right'; g.fillText('front', px + pw - 4, frontY - 4); } }
        const lanes = st.lanesOf(), n = lanes.length, spotAge = st.spotT != null ? S.t - st.spotT : 99, tLane = (i) => 0.4 + i * 0.9;
        lanes.forEach((ln, i) => {
          const lx = px + pw * ((i + 0.5) / n), sa = spotAge - tLane(i);
          if (sa < 0 && !st.devd) return;
          g.fillStyle = 'rgba(60,60,60,.5)'; g.beginPath(); g.arc(lx, start, 1.6, 0, 6.283); g.fill();          // pencil dot where it was spotted
          if (!st.devd && sa < 1.4) { g.fillStyle = 'rgba(120,140,170,' + 0.35 * (1 - sa / 1.4) + ')'; g.beginPath(); g.ellipse(lx, start, 7 * cl(sa * 4), 5 * cl(sa * 4), 0, 0, TAU); g.fill(); }   /* the spotting solvent evaporates */
          ln.ks.forEach((k) => {
            const cpd = d.cmp[k], dist = 8 * st.rf(k) * Math.min(1, st.run), y = start - cm * dist;
            // what is seen: coloured compounds always (also during development); others only under UV / iodine after development
            let col = null, alpha = 0.9;
            const fadeIn = cl(visAge / (st.vis === 'iodine' ? 1.6 : 0.4)), fade = st.vis === 'iodine' ? Math.max(0.5, 1 - Math.max(0, visAge - 2) / 120) : 1;
            if (st.vis === 'uv' && st.run >= 1) col = '#2a1e37';
            else if (st.vis === 'iodine' && st.run >= 1) { col = '#7a4a1e'; if (cpd.iodineWeak) alpha = 0.3; }
            if (cpd.col && (st.run > 0 || st.vis)) { col = st.vis === 'uv' && st.run >= 1 ? '#2a1e37' : cpd.col; alpha = 0.9; }
            else if (col) alpha *= fadeIn * fade;
            if (!st.devd && cpd.col) { col = cpd.col; alpha = 0.9 * cl(sa * 4); }
            if (!col) return;
            g.globalAlpha = alpha; g.fillStyle = col;
            if (cpd.acid && !st.acid) { g.globalAlpha = alpha * 0.5; g.fillRect(lx - 5, y, 10, Math.min(start - y, 40)); g.globalAlpha = alpha; }
            g.beginPath(); g.ellipse(lx, y, 6, 4, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
            if ((st.vis === 'uv' || st.vis === 'iodine') && st.run >= 1 && !cpd.col && visAge > 1.3) { g.strokeStyle = 'rgba(70,70,70,.75)'; g.beginPath(); g.ellipse(lx, y, 9, 6.5, 0, 0, TAU * cl((visAge - 1.3) / 0.6)); g.stroke(); }   /* circled in pencil */
          });
          g.fillStyle = '#333'; g.font = '11px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText(ln.label, lx, pb - 4);
        });
        g.restore();
        if (inJar) jarFront(jx0, jx1, jt, jb, sy, jarA, lidDx);
        // spotting: a fine glass capillary dips into each lane on the start line
        const spotEnd = tLane(n - 1) + 0.6;
        if (!st.devd && spotAge < spotEnd) {
          const i = Math.max(0, Math.min(n - 1, Math.floor((spotAge - 0.4 + 0.45) / 0.9))), sa = spotAge - tLane(i), lx = px + pw * ((i + 0.5) / n), down = sa < -0.45 ? 0 : sa < 0 ? ease((sa + 0.45) / 0.45) : sa < 0.25 ? 1 : 1 - ease((sa - 0.25) / 0.3);
          const tipY = start - (1 - down) * h * 0.15, len = h * 0.28;
          g.strokeStyle = TH.pick('rgba(230,240,255,.85)', 'rgba(70,80,120,.8)'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(lx, tipY); g.lineTo(lx + len * 0.25, tipY - len); g.stroke(); g.lineWidth = 1;
          const ln = lanes[i], lc = ln.ks.map((k) => d.cmp[k].col).find(Boolean) || '#bcd3ea'; g.strokeStyle = K.rgba(lc, 0.9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(lx + len * 0.02, tipY - len * 0.08); g.lineTo(lx + len * 0.07, tipY - len * 0.3); g.stroke(); g.lineWidth = 1;
        }
        // developing jar on the bench beside the plate before development
        if (!st.devd && room > 110) { const jw2 = Math.min(90, room * 0.5), jx = rx0 + 6, jh = h * 0.32; jarBack(jx, jx + jw2, pb - jh, pb, pb - jh * 0.12, 1); jarFront(jx, jx + jw2, pb - jh, pb, pb - jh * 0.12, 1, 0); lab(g, w, 'developing jar', jx + jw2 / 2, pb - jh - 14, 'center', 0.6); lab(g, w, '(wick, lid on)', jx + jw2 / 2, pb + 12 > h ? pb - jh - 2 : pb + 12, 'center', 0.5); }
        // ---------- ruler: 0 at the start line, mm divisions (beside the plate once it is out of the jar)
        if (!st.devd || outU >= 1) {
          const rx = px - 40; g.fillStyle = '#f4ecd2'; g.fillRect(rx, frontFull - cm * 0.6, 34, start - frontFull + cm * 1.0);
          g.strokeStyle = '#2b2b2b'; g.fillStyle = '#2b2b2b'; g.font = '10px Hanken Grotesk, sans-serif'; g.textAlign = 'left';
          for (let mm = 0; mm <= 85; mm++) { const y = start - (mm / 10) * cm, len = mm % 10 === 0 ? 14 : mm % 5 === 0 ? 10 : 6; if (cm < 18 && mm % 10 && mm % 5) continue; g.beginPath(); g.moveTo(rx + 34, y); g.lineTo(rx + 34 - len, y); g.stroke(); if (mm % 10 === 0) g.fillText(String(mm / 10), rx + 3, y + 3); }
          g.save(); g.translate(rx + 9, frontFull - cm * 0.35); g.fillText('cm', -6, 0); g.restore();
          // measuring line
          if (st.my != null && st.vis) {
            const y = Math.max(frontFull - cm * 0.5, Math.min(start + 2, st.my)), dd = Math.max(0, Math.round(((start - y) / cm) / 0.05) * 0.05);
            g.strokeStyle = '#e0336b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, y); g.lineTo(px + pw + 8, y); g.stroke(); g.lineWidth = 1;
            if (px + pw + 124 <= w) K.display(g, w, dd.toFixed(2) + ' cm', px + pw + 14, Math.max(8, y - 23), 110); else K.caption('Measuring line: ' + dd.toFixed(2) + ' cm from the start line');
          }
        }
        if (w >= 620) { if (d.std) K.label(g, w, Object.values(d.cmp).map((x) => x.tag + ' ' + x.name).join(' · '), rx0, h * 0.1); K.label(g, w, d.elu[st.e][0] + (st.acid ? ' + AcOH' : ''), rx0, h * 0.1 + 18); }
        // ---------- UV lamp (hand-held, 254 nm) shining on the plate; iodine chamber
        const lampY = w >= 620 ? h * 0.1 + 34 : h * 0.06;
        if (st.vis === 'uv' && room > 90) {
          const lw = Math.min(130, room - 24), lx = rx0, lh = Math.max(18, h * 0.06);
          const gr = g.createLinearGradient(lx, lampY + lh, px + pw * 0.5, h * 0.6); gr.addColorStop(0, 'rgba(160,90,255,.35)'); gr.addColorStop(1, 'rgba(160,90,255,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(lx + 4, lampY + lh); g.lineTo(lx + lw - 4, lampY + lh); g.lineTo(px + pw, pb); g.lineTo(px + pw * 0.2, pt + h * 0.2); g.closePath(); g.fill();
          g.fillStyle = TH.pick('#2b2a33', '#3d3b47'); rr(g, lx, lampY, lw, lh, 5); g.fill(); g.fillStyle = '#b48cff'; g.fillRect(lx + 6, lampY + lh - 5, lw - 12, 4);
          g.fillStyle = '#e8e4f4'; g.font = '700 ' + Math.max(9, Math.min(11, lh * 0.5)) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText('UV 254 nm', lx + lw / 2, lampY + lh * 0.55);
        }
        if (st.vis === 'iodine' && room > 90) {
          const jw2 = Math.min(80, room * 0.45), jx = rx0 + 6, jh = h * 0.26, b0 = pb;
          g.fillStyle = 'rgba(150,60,170,' + (0.18 + 0.05 * Math.sin(S.t * 2)) + ')'; g.fillRect(jx + 2, b0 - jh + 6, jw2 - 4, jh - 8);
          for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#3a2a4a' : '#5b3f6e'; g.fillRect(jx + 5 + hash(i) * (jw2 - 12), b0 - 6 - hash(i + 5) * 5, 4, 3); }
          g.strokeStyle = TH.line(.6); g.lineWidth = 2; g.beginPath(); g.moveTo(jx, b0 - jh); g.lineTo(jx, b0); g.lineTo(jx + jw2, b0); g.lineTo(jx + jw2, b0 - jh); g.stroke(); g.lineWidth = 1; g.fillStyle = TH.pick('rgba(255,255,255,.18)', 'rgba(120,130,170,.25)'); rr(g, jx - 3, b0 - jh - 6, jw2 + 6, 6, 3); g.fill();
          lab(g, w, 'iodine chamber', jx + jw2 / 2, b0 - jh - 12, 'center', 0.6);
        }
        K.caption(inJar ? (lowerU < 1 ? 'Lid off, plate lowered into the jar: the start line stays above the eluent' : st.run < 1 ? 'Lid on: the eluent rises up the plate by capillary action' : 'Plate out; marking the solvent front in pencil at once') : !st.devd && spotAge < spotEnd ? 'Spotting each sample on the pencil start line with a fine capillary' : st.vis === 'uv' ? 'Viewing under the UV lamp (254 nm) in the dark; spots circled in pencil.' : st.vis === 'iodine' ? 'After the iodine chamber: brown spots, circled in pencil before they fade.' : st.vis === 'look' ? 'Ordinary light.' : '');
      } else {
        // ---------- column: glass column clamped on a stand, sand / silica / sand, cotton plug, stopcock, fractions collected in test tubes
        const ph = PHONE(), yb = h * 0.96, cxc = w * (ph ? 0.38 : 0.4), cw = Math.max(26, Math.min(w * 0.06, 44)), top = h * 0.05, sTop = h * 0.22, sBot = h * 0.62, cBot = h * 0.66, tip = h * 0.73, rodX = cxc - Math.max(40, w * 0.12);
        bench(g, w, h, yb); stand(g, rodX, h * 0.03, yb, Math.max(50, w * 0.12)); clamp(g, rodX, cxc, h * 0.12, cw + 2);
        const fake = ['#9c6ad8', '#d86a9c', '#6a9cd8'], coloured = st.tab.some((k) => d.cmp[k].col);
        g.fillStyle = glassFill(); g.fillRect(cxc - cw / 2, top, cw, cBot - top);
        const headY = lerp(sTop - h * 0.12, sTop - h * 0.03, st.run); g.fillStyle = 'rgba(150,190,240,.25)'; g.fillRect(cxc - cw / 2 + 1, headY, cw - 2, sTop - headY);
        g.fillStyle = '#e2cf9e'; g.fillRect(cxc - cw / 2 + 1, sTop - h * 0.015, cw - 2, h * 0.015); g.fillStyle = '#ecebe4'; g.fillRect(cxc - cw / 2 + 1, sTop, cw - 2, sBot - sTop); g.fillStyle = '#e2cf9e'; g.fillRect(cxc - cw / 2 + 1, sBot, cw - 2, h * 0.015); g.fillStyle = '#fafafa'; g.fillRect(cxc - cw / 2 + 1, sBot + h * 0.015, cw - 2, cBot - sBot - h * 0.015);
        const band = (k, i) => { const v = 1 / (1 + st.kOf(k)), f = st.run * 2.4 * v; return { f, col: d.cmp[k].col || fake[i % 3] }; };
        st.tab.forEach((k, i) => { const b = band(k, i), y = sTop + (sBot - sTop) * Math.min(1.2, b.f); if (y < sBot) { g.fillStyle = K.rgba(b.col, 0.85); const bh = Math.max(6, (sBot - sTop) * (0.04 + 0.05 * b.f)); g.fillRect(cxc - cw / 2 + 1, y, cw - 2, bh); } });
        g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; g.beginPath(); g.moveTo(cxc - cw / 2, top); g.lineTo(cxc - cw / 2, cBot); g.lineTo(cxc - 3, cBot + h * 0.03); g.lineTo(cxc - 2, tip); g.moveTo(cxc + cw / 2, top); g.lineTo(cxc + cw / 2, cBot); g.lineTo(cxc + 3, cBot + h * 0.03); g.lineTo(cxc + 2, tip); g.stroke(); g.lineWidth = 1;
        g.fillStyle = TH.pick('#e8e4ef', '#f4f2f7'); rr(g, cxc - cw * 0.4, cBot + h * 0.035, cw * 0.8, h * 0.02, 3); g.fill(); g.fillStyle = TH.pick('#3d6fd8', '#2f5fc4'); g.fillRect(cxc - 2, cBot + h * 0.025, 4, h * 0.04);
        // fractions: one test tube per sixth of the run; a tube takes the colour of the band that was coming off then
        const nT = 6, tw = Math.max(10, Math.min(w * 0.03, 22)), tg = tw * 1.7, cur = Math.min(nT - 1, Math.floor(st.run * nT)), rackX = cxc - cur * tg;
        g.fillStyle = TH.stand; g.fillRect(rackX - tw, yb - h * 0.12, tg * nT, 5); g.fillRect(rackX - tw, yb - 5, tg * nT, 5);
        for (let i = 0; i < nT; i++) {
          const tx = rackX + i * tg, cols = st.tab.map((k, j) => ({ b: band(k, j), k })).filter((x) => { const a = 1 / (2.4 / (1 + st.kOf(x.k))), b2 = a * 1.12; return a < (i + 1) / nT && b2 > i / nT && st.run > i / nT; });
          const lvl = st.run <= i / nT ? 0 : Math.min(1, (st.run - i / nT) * nT) * 0.55;
          K.tube(g, tx, yb - h * 0.2, yb - 4, tw, cols.length ? (cols[0].b.col) : '#dbe8f3', lvl, {});
        }
        if (st.run > 0 && st.run < 1) drop(g, cxc, tip + 2, yb - h * 0.12, (S.t * 2.5) % 1, '#cfe2f5');
        if (!ph) { lab(g, w, 'eluent', cxc + cw / 2 + 8, headY + 4, 'left', 0.6); lab(g, w, 'sand', cxc + cw / 2 + 8, sTop + 10, 'left', 0.6); lab(g, w, 'silica gel', cxc + cw / 2 + 8, (sTop + sBot) / 2, 'left', 0.6); lab(g, w, 'cotton plug', cxc + cw / 2 + 8, sBot + h * 0.03, 'left', 0.6); lab(g, w, 'fractions', rackX + tg * nT + 4, yb - h * 0.1, 'left', 0.6); }
        if (w >= 620) K.label(g, w, st.tab.length + ' band' + (st.tab.length > 1 ? 's' : '') + (coloured ? ' (their own colours)' : ' (colourless: coloured here for clarity)'), w * 0.6, h * 0.12);
        K.caption('The band that moves fastest is the one held least strongly by the silica.' + (coloured ? ' With coloured compounds you can see each band and collect it separately.' : ' Collect fractions and check each by TLC against the standards.'));
      }
    },
  });

  // ================================================================ 1H NMR and IR interpretation
  const SPEC = {
    ethanol: { name: 'ethanol', f: 'C₂H₆O', C: 2, H: 6, nmr: [[1.22, 't', 3, 'CH₃ next to CH₂ (n + 1 = 3)'], [3.69, 'q', 2, 'CH₂ on oxygen: deshielded; next to CH₃ (quartet)'], [2.6, 'br s', 1, 'O–H: broad, position varies, exchanges with D₂O']], ir: [[3350, 0.9, 120, 'broad O–H stretch (hydrogen bonded)'], [2970, 0.6, 30, 'sp³ C–H stretch'], [1050, 0.8, 25, 'C–O stretch']] },
    ethylacetate: { name: 'ethyl acetate', f: 'C₄H₈O₂', C: 4, H: 8, nmr: [[1.26, 't', 3, 'CH₃ of the ethyl group'], [2.05, 's', 3, 'CH₃ on C=O: no neighbours, singlet'], [4.12, 'q', 2, 'OCH₂: strongly deshielded by the ester oxygen']], ir: [[2985, 0.5, 30, 'sp³ C–H'], [1742, 1, 18, 'ester C=O stretch (higher than ketones)'], [1240, 0.9, 30, 'C–O stretch of the ester']] },
    acetone: { name: 'acetone', f: 'C₃H₆O', C: 3, H: 6, nmr: [[2.17, 's', 6, 'two equivalent CH₃ next to C=O: one singlet']], ir: [[3000, 0.4, 30, 'C–H'], [1715, 1, 18, 'ketone C=O stretch'], [1220, 0.6, 25, 'C–C(=O)–C stretch']] },
    toluene: { name: 'toluene', f: 'C₇H₈', C: 7, H: 8, nmr: [[2.35, 's', 3, 'Ar–CH₃ (benzylic)'], [7.2, 'm', 5, 'five aromatic H (ring current deshields them)']], ir: [[3030, 0.3, 25, 'aromatic C–H (above 3000)'], [2920, 0.5, 25, 'sp³ C–H'], [1605, 0.6, 12, 'aromatic C=C'], [1495, 0.7, 12, 'aromatic C=C'], [730, 0.9, 15, 'C–H bend, monosubstituted ring']] },
    acetophenone: { name: 'acetophenone', f: 'C₈H₈O', C: 8, H: 8, nmr: [[2.6, 's', 3, 'CH₃ on C=O'], [7.45, 't', 2, 'meta H (appears as a triplet: two ortho-type neighbours)'], [7.56, 't', 1, 'para H (triplet)'], [7.96, 'd', 2, 'ortho H: deshielded by the C=O']], ir: [[3060, 0.25, 25, 'aromatic C–H (weak)'], [2925, 0.2, 25, 'C–H of CH₃'], [1685, 1, 18, 'conjugated ketone C=O (lower than 1715)'], [1600, 0.6, 12, 'aromatic C=C'], [1265, 0.8, 25, 'C–C(=O)']] },
    benzaldehyde: { name: 'benzaldehyde', f: 'C₇H₆O', C: 7, H: 6, nmr: [[10.0, 's', 1, 'CHO: aldehyde H, very deshielded'], [7.52, 't', 2, 'meta H (triplet)'], [7.62, 't', 1, 'para H (triplet)'], [7.87, 'd', 2, 'ortho H']], ir: [[3060, 0.25, 25, 'aromatic C–H (weak)'], [2820, 0.3, 15, 'aldehyde C–H (Fermi doublet, medium)'], [2730, 0.3, 15, 'aldehyde C–H (Fermi doublet, medium)'], [1700, 1, 18, 'conjugated aldehyde C=O']] },
    propanoic: { name: 'propanoic acid', f: 'C₃H₆O₂', C: 3, H: 6, nmr: [[1.16, 't', 3, 'CH₃'], [2.38, 'q', 2, 'CH₂ next to C=O'], [11.7, 'br s', 1, 'COOH: very deshielded, broad']], ir: [[3000, 0.9, 380, 'very broad O–H of a hydrogen-bonded acid dimer (2500–3300)'], [1715, 1, 20, 'acid C=O'], [1240, 0.7, 30, 'C–O']] },
    ipa: { name: '2-propanol', f: 'C₃H₈O', C: 3, H: 8, nmr: [[1.2, 'd', 6, 'two CH₃ split by one CH (doublet)'], [4.02, 'sept', 1, 'CH–O: six neighbours → septet'], [2.2, 'br s', 1, 'O–H']], ir: [[3350, 0.9, 120, 'broad O–H'], [2970, 0.6, 30, 'C–H'], [1130, 0.8, 25, 'C–O (secondary alcohol)']] },
    butanone: { name: 'butanone', f: 'C₄H₈O', C: 4, H: 8, nmr: [[1.06, 't', 3, 'CH₃ of the ethyl group'], [2.14, 's', 3, 'CH₃ on C=O'], [2.44, 'q', 2, 'CH₂ on C=O']], ir: [[2980, 0.5, 30, 'C–H'], [1715, 1, 18, 'ketone C=O'], [1170, 0.6, 25, 'C–C(=O)']] },
    ether: { name: 'diethyl ether', f: 'C₄H₁₀O', C: 4, H: 10, nmr: [[1.21, 't', 6, 'two equivalent CH₃'], [3.48, 'q', 4, 'two equivalent OCH₂']], ir: [[2975, 0.7, 30, 'C–H'], [1120, 1, 25, 'strong C–O–C stretch; no O–H and no C=O']] },
  };
  const MULT = { s: [1], d: [1, 1], t: [1, 2, 1], q: [1, 3, 3, 1], sept: [1, 6, 15, 20, 15, 6, 1], m: [1, 2, 3, 2, 1], 'br s': [1] };
  PX.add({
    id: 'nmr-ir', area: 'Spectra & computing', title: 'Interpreting ¹H NMR and IR spectra', short: 'Work out the structure from two spectra and the formula', aspect: 0.75,
    steps: ['Start with the molecular formula: the degree of unsaturation (double-bond equivalent) $\\text{DBE} = C - \\dfrac{H}{2} + \\dfrac{N}{2} + 1$ counts rings plus π bonds (halogens count as H; 4 or more suggests a benzene ring).', 'IR: look for the big diagnostic bands: broad O–H near 3300 (alcohol) or 2500–3300 (acid); C=O near 1700 (ester ≈ 1740, ketone ≈ 1715, conjugated ≈ 1685–1700); aldehyde C–H pair near 2720/2820; aromatic C–H above 3000. The fingerprint region below 1500 cm⁻¹ is used only to compare with a reference spectrum.', '¹H NMR: the chemical shift is measured from the TMS reference peak at 0 ppm, $\\delta = \\dfrac{\\nu - \\nu_{\\text{TMS}}}{\\nu_0}\\times 10^6$, so it does not depend on the spectrometer frequency $\\nu_0$. The number of signals = number of kinds of H; the integral gives the relative number of H; the shift shows the environment (alkyl 0.9–1.5, next to C=O 2–2.6, on O 3.3–4.2, aromatic 6.5–8, aldehyde 9.5–10, acid 10–12).', 'Splitting: a signal with $n$ equivalent neighbouring H is split into $n + 1$ lines (doublet, triplet, quartet …) with intensities from Pascal’s triangle; O–H usually shows no splitting.', 'Choose the structure and check the explanation of every peak.'],
    custom(api, S) {
      const st = (S.nm = { id: pick(Object.keys(SPEC)) });
      const render = () => {
        const d = SPEC[st.id];
        api.$('actions').innerHTML = btn('new', 'New unknown', true);
        api.readouts([['Molecular formula', d.f], ['IR bands to check', '3600–2500 · 1750–1680 · 1300–1000 cm⁻¹']]);
        const MN = { s: 'singlet', d: 'doublet', t: 'triplet', q: 'quartet', sept: 'septet', m: 'multiplet', 'br s': 'broad singlet' };
        api.table('¹H NMR peak list (read from the expanded spectrum)', [{ label: 'δ / ppm', f: (p) => p[0].toFixed(2) }, { label: 'multiplicity', f: (p) => MN[p[1]] }, { label: 'integration', f: (p) => p[2] + 'H' }], d.nmr.slice().sort((a, b) => b[0] - a[0]));
        api.custom('<h4 class="lbl-sum" style="padding-top:14px">Your answer</h4><div class="answer-form">' + sel('nmA', 'The compound is', [['', 'choose…']].concat(Object.keys(SPEC).map((k) => [k, SPEC[k].name])), '') + '<button type="button" class="btn-sm primary" id="nmC">Check</button></div><div id="nmV"></div>');
        api.$('nmC').onclick = () => {
          const v = api.$('nmA').value; if (!v) return; const ok = v === st.id;
          api.$('nmV').innerHTML = '<div class="callout ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'Correct: ' : 'Not this time. It is ') + '<b>' + esc(d.name) + '</b> (' + d.f + ').</div><div class="work-lines">' + ['$\\text{DBE} = C - \\dfrac{H}{2} + 1 = ' + d.C + ' - \\dfrac{' + d.H + '}{2} + 1 = ' + (d.C - d.H / 2 + 1) + '$' + (d.C - d.H / 2 + 1 >= 4 ? ' (a benzene ring)' : d.C - d.H / 2 + 1 === 1 ? ' (one ring or π bond, e.g. C=O)' : ' (saturated)')].concat(d.nmr.map((p) => '$\\delta$ ' + p[0].toFixed(2) + ' (' + p[1] + ', ' + p[2] + 'H): ' + p[3]), d.ir.map((p) => `IR ${p[0]} cm⁻¹: ${p[3]}`)).map(esc).join('<br>') + '</div>';
        };
      };
      api.$('actions').onclick = (ev) => { if (ev.target.closest('[data-a="new"]')) { st.id = pick(Object.keys(SPEC)); render(); } };
      render();
    },
    draw(g, w, h, s, c, S) {
      const st = S.nm; if (!st) return; const d = SPEC[st.id];
      // 1H NMR, 400 MHz: 12 -> 0 ppm, Lorentzian lines with first-order multiplets (J = 7 Hz)
      const L1 = 40, R1 = w - 16, T1 = 24, B1 = h * 0.46, X = (ppm) => R1 - ((ppm + 0.3) / 12.8) * (R1 - L1);
      g.fillStyle = TH.text(.85); g.font = '12px Hanken Grotesk, sans-serif'; g.textAlign = 'left'; g.fillText('¹H NMR (400 MHz, CDCl₃)', L1, 16);
      g.strokeStyle = TH.line(.25); g.beginPath(); g.moveTo(L1, B1); g.lineTo(R1, B1); g.stroke();
      g.textAlign = 'center'; g.font = '10px Hanken Grotesk, sans-serif'; for (let p = 0; p <= 12; p++) { g.fillText(String(p), X(p), B1 + 12); }
      g.fillText('δ / ppm', (L1 + R1) / 2, B1 + 24);
      // lines narrower than a pixel would be drawn at random heights, so every line is at least ~1 px wide;
      // heights then follow the number of protons (broad O–H / COOH signals are lower and wider, as in real spectra)
      const ppx = 12.8 / (R1 - L1), lines = [];
      const MOFF = [-2.6, -1.4, -0.5, 0.3, 1.1, 2.4];   /* a multiplet: unevenly spaced lines, not a clean n + 1 pattern */
      d.nmr.forEach((p) => { const pat = p[1] === 'm' ? [1, 2, 3, 3, 2, 1] : MULT[p[1]], tot = pat.reduce((a, b) => a + b, 0), J = 7 / 400, wdt = Math.max(p[1].startsWith('br') ? 0.06 : 0.004, ppx * 0.9); pat.forEach((r, i) => lines.push([p[0] + (p[1] === 'm' ? MOFF[i] : i - (pat.length - 1) / 2) * J, (p[2] * r) / tot, wdt])); });
      const tmsI = Math.min(...d.nmr.map((p) => p[2])) * 0.35; lines.push([0, tmsI, Math.max(0.004, ppx * 0.9)]);   /* TMS reference, 0.00 ppm */
      const yAt = (ppm) => lines.reduce((a, l) => a + (l[1] * (ppx * 0.9 / l[2])) / (1 + ((ppm - l[0]) / l[2]) ** 2), 0);
      const pk = (p) => { let m = 0; for (let k = -6; k <= 6; k++) m = Math.max(m, yAt(p[0] + k * 0.002)); return m; };
      const maxY = Math.max(...d.nmr.map(pk)) * 1.05, H = B1 - T1 - 48, Y = (v) => B1 - (v / maxY) * H;
      g.strokeStyle = TH.accent; g.lineWidth = 1.2; g.beginPath();
      for (let x = L1; x <= R1; x++) { let v = 0; for (let k = 0; k < 4; k++) v = Math.max(v, yAt(((R1 - x - k / 4) / (R1 - L1)) * 12.8 - 0.3)); x === L1 ? g.moveTo(x, Y(v)) : g.lineTo(x, Y(v)); }
      g.stroke(); g.lineWidth = 1;
      g.fillStyle = TH.text(.6); g.font = '10px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText('TMS', X(0), Math.max(T1 + 30, Y(yAt(0)) - 5));
      // integral trace (steps proportional to the number of H), as printed on a real spectrum
      const totH = d.nmr.reduce((a, p) => a + p[2], 0), IH = H * 0.45, ib = B1 - 6;
      g.strokeStyle = TH.light ? 'rgba(15,138,74,.75)' : 'rgba(124,240,180,.75)'; g.beginPath();
      for (let x = L1; x <= R1; x++) { const ppm = ((R1 - x) / (R1 - L1)) * 12.8 - 0.3; let cum = 0; d.nmr.forEach((p) => { const wd = p[1].startsWith('br') ? 0.08 : 0.03 + 0.012 * MULT[p[1]].length; cum += p[2] * (0.5 + Math.atan((p[0] - ppm) / wd) / Math.PI); }); const y = ib - (cum / totH) * IH; x === L1 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
      // labels: one row above the spectrum, spread sideways so they never overlap, each joined to its own peak
      g.font = '11px Hanken Grotesk, sans-serif'; g.textAlign = 'center';
      const lab = d.nmr.map((p) => ({ px: X(p[0]), top: Y(pk(p)), t: p[2] + 'H' })).sort((a, b) => a.px - b.px), rowY = T1 + 12;
      lab.forEach((l) => { l.w = g.measureText(l.t).width + 8; l.x = l.px; });
      for (let pass = 0; pass < 30; pass++) {          // push apart, then keep each cluster centred on its peaks
        let moved = false;
        for (let k = 1; k < lab.length; k++) { const need = (lab[k - 1].w + lab[k].w) / 2 + 3, gap = lab[k].x - lab[k - 1].x; if (gap < need) { const sh = (need - gap) / 2; lab[k - 1].x -= sh; lab[k].x += sh; moved = true; } }
        lab.forEach((l) => { l.x = Math.max(L1 + l.w / 2, Math.min(R1 - l.w / 2, l.x)); });
        if (!moved) break;
      }
      lab.forEach((l) => {
        g.strokeStyle = TH.light ? 'rgba(15,138,74,.5)' : 'rgba(124,240,180,.55)'; g.beginPath(); g.moveTo(l.x, rowY + 3); g.lineTo(l.x, rowY + 9); g.lineTo(l.px, Math.min(l.top - 3, rowY + 22)); g.lineTo(l.px, l.top - 3); g.stroke();
        g.fillStyle = TH.light ? '#ffffff' : '#0d0618'; g.fillRect(l.x - l.w / 2, rowY - 10, l.w, 13); g.fillStyle = TH.good; g.fillText(l.t, l.x, rowY);
      });
      // IR: 4000 -> 500 cm-1, % transmittance
      const T2 = Math.max(h * 0.58, B1 + 46), B2 = h - 26, X2 = (nu) => R1 - ((nu - 500) / 3500) * (R1 - L1);
      g.fillStyle = TH.text(.85); g.font = '12px Hanken Grotesk, sans-serif'; g.textAlign = 'left'; g.save(); g.translate(12, (T2 + B2) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.font = '10px Hanken Grotesk, sans-serif'; g.fillText('% T', 0, 0); g.restore(); g.textAlign = 'left'; g.font = '12px Hanken Grotesk, sans-serif'; g.fillText('IR (liquid film)', L1, T2 - 8);
      g.strokeStyle = TH.line(.25); g.strokeRect(L1, T2, R1 - L1, B2 - T2);
      g.textAlign = 'center'; g.font = '10px Hanken Grotesk, sans-serif'; for (let nu = 4000; nu >= 500; nu -= 500) g.fillText(String(nu), X2(nu), B2 + 12); g.fillText('wavenumber / cm⁻¹', (L1 + R1) / 2, B2 + 24);
      const tr = (nu) => { let a = 0.04 + 0.006 * Math.sin(nu / 37) + 0.005 * Math.sin(nu / 11.3 + 1) + 0.004 * Math.sin(nu / 5.7); d.ir.forEach((b) => (a += b[1] / (1 + ((nu - b[0]) / b[2]) ** 2))); (d.fp || (d.fp = (() => { const r = L.rng([...st.id].reduce((x, ch) => x * 31 + ch.charCodeAt(0), 7)); const out = [[1460, 0.3, 12]].concat(d.nmr.some((p) => p[2] % 3 === 0 && p[0] < 2.7) ? [[1375, 0.22, 10]] : []); /* CH₃ umbrella bend only when there is a CH₃ */ for (let k = 0; k < 5; k++) out.push([620 + r() * 780, 0.1 + r() * 0.25, 6 + r() * 10]); return out; })())).forEach((b) => (a += b[1] / (1 + ((nu - b[0]) / b[2]) ** 2))); return Math.pow(10, -Math.min(2, a)); };   // C–H bends near 1460/1375 plus compound-specific fingerprint bands
      g.strokeStyle = TH.light ? '#1f63c4' : '#7cb8f0'; g.beginPath(); for (let x = L1; x <= R1; x++) { const nu = 500 + ((R1 - x) / (R1 - L1)) * 3500, y = T2 + 4 + (1 - tr(nu)) * (B2 - T2 - 8); x === L1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    },
  });
})();
