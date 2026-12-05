/* Lab Visuals: colorimetry / spectrophotometry simulator (Beer-Lambert law).
   The bench shows the real routine: standards made from the stock with a burette in 50 mL volumetric flasks, made up to
   the mark with a wash bottle and inverted to mix; the cuvette rinsed, filled, wiped and placed in the cell holder of a
   spectrophotometer (cut-away view: lamp, grating monochromator, exit slit, cuvette, detector) whose display gives A and %T. */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const level = (window.LevelInfo && LevelInfo.level) || 'bsc', rank = { '11': 1, '12': 1, school: 1, bsc: 2 };
  const q = new URLSearchParams(location.search);
  const cv = $('bench'), g = cv.getContext('2d');
  const STOCK = 1.0e-3, FLASK = 50, VOLS = [1, 2, 3, 4, 5, 6, 8, 10];
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const EXPS = [
    { id: 'kmno4', level: '12', sp: 'KMnO4', title: 'Beer’s law with KMnO₄', short: 'Calibration line and an unknown', unis: [], hint: 'purple, absorbs green light', unk: [0.5e-4, 1.6e-4],
      extra: 'KMnO₄ is purple because it absorbs green light: its strongest visible band is at about 525 nm, with a second peak near 545 nm. On a filter colorimeter use the green filter.' },
    { id: 'k2cr2o7', level: 'bsc', sp: 'K2Cr2O7', title: 'Beer’s law with K₂Cr₂O₇', short: 'A different λmax and a different ε', unis: [], hint: 'orange, absorbs blue and violet light', unk: [0.5e-4, 1.6e-4],
      extra: 'Make all K₂Cr₂O₇ solutions (stock, standards and unknown) in dilute acid (e.g. 0.005 M H₂SO₄): in neutral water the $\\ce{Cr2O7^2- + H2O <=> 2HCrO4-}$ and $\\ce{HCrO4- <=> CrO4^2- + H+}$ balance shifts on dilution and Beer’s law appears to fail. Acidified dichromate absorbs most strongly at 350 nm in the near UV (UV-visible spectrophotometer, quartz or UV-grade cuvette). A filter colorimeter can only use the weak visible band near 440 nm (blue filter), where ε is about 8 times smaller.' },
  ];
  const list = EXPS.filter((e) => rank[level] >= rank[e.level]);
  const S = { exp: null, lam: 400, rows: [], unk: null, unkC: 0, scan: null, analysis: null, cur: { label: 'blank', c: 0 }, shownA: 0, anim: null, made: [], bur: 0, tt: 0, last: 0, note: '' };
  const STEPS = [
    'The stock solution is $1.00 \\times 10^{-3}$ M. Make each standard in a 50.0 mL volumetric flask: run $V$ mL of stock from a burette into the flask, add distilled water from a wash bottle to just below the mark, then dropwise until the bottom of the meniscus sits on the mark, stopper and invert about ten times to mix. From $M_1V_1 = M_2V_2$: $c = \\dfrac{V \\times 1.00 \\times 10^{-3}}{50.0}$ M.',
    'Blank first: fill a clean cuvette about ¾ full with distilled water (the solvent), wipe the clear faces with a tissue, hold it only by the frosted sides and put it in the cell holder with the clear faces in the light path. The instrument is set to $A = 0$ (100 %T) with the blank.',
    'Press “Scan the spectrum” to run the middle standard across 300–700 nm, and read the wavelength of maximum absorbance (λmax). Measure at λmax: the line is steepest and most sensitive there, and a small error in the wavelength setting matters least.',
    'For each standard rinse the cuvette twice with a little of the solution, fill it ¾ full, wipe it and read $A$. Measure at least 4 standards (5 or more is better), from the most dilute up (try 1 to 10 mL of stock), then the unknown, all at λmax. Stay below $A \\approx 1.5$: very dark solutions deviate from Beer’s law.',
    'Beer-Lambert law: $A = \\log_{10}\\dfrac{I_0}{I} = \\varepsilon c l$ and $\\%T = 100 \\cdot 10^{-A}$. Press “Fit the line”: the slope of $A$ against $c$ is $\\varepsilon l$ (here $l = 1$ cm), and the unknown follows from $c = \\dfrac{A - b}{\\text{slope}}$, where $b$ is the intercept.'];

  function wl2rgb(w) { let r = 0, g2 = 0, b = 0; if (w >= 380 && w < 440) { r = -(w - 440) / 60; b = 1; } else if (w < 490) { g2 = (w - 440) / 50; b = 1; } else if (w < 510) { g2 = 1; b = -(w - 510) / 20; } else if (w < 580) { r = (w - 510) / 70; g2 = 1; } else if (w < 645) { r = 1; g2 = -(w - 645) / 65; } else if (w <= 700) r = 1; const f = w < 420 ? 0.35 + (0.65 * (w - 380)) / 40 : w > 680 ? 0.35 + (0.65 * (700 - w)) / 20 : 1; if (w < 380 || w > 700) return [150, 120, 190]; return [r, g2, b].map((x) => Math.round(255 * Math.pow(Math.max(0, x) * Math.max(0.35, f), 0.8))); }
  const meas = (c, lam) => L.absorbance(S.exp.sp, c, lam, Math.random);

  /* ------------------------------------------------------------ bench animation sequences (seconds of real time) */
  const SEQ = {
    std: [['D', 0.9], ['M', 0.8], ['I', 1.0], ['F', 0.75], ['W', 0.4], ['T', 0.7], ['S', 0.5], ['Z', 0.3]],
    unk: [['F', 0.75], ['W', 0.4], ['T', 0.7], ['S', 0.5], ['Z', 0.3]],
    blank: [['F', 0.7], ['W', 0.4], ['T', 0.7], ['S', 0.5], ['Z', 0.3]],
  };
  function startAnim(kind, c, v, label) {
    if (S.anim) finishAnim(S.anim);   /* a new sample cut the last sequence short: that standard is still made */
    S.anim = reduce ? null : { kind, c, v, label, t0: S.tt, seq: SEQ[kind], total: SEQ[kind].reduce((a, p) => a + p[1], 0) };
    if (!S.anim) finishAnim({ kind, v });
  }
  function finishAnim(a) {
    if (a.kind === 'std') { if (S.made.indexOf(a.v) < 0) { S.made.push(a.v); S.made.sort((x, y) => x - y); } S.bur += a.v; if (S.bur > 40) S.bur = 0; }
    S.anim = null;
  }
  function phase() {
    const a = S.anim; if (!a) return null;
    let t = S.tt - a.t0; if (t >= a.total) { finishAnim(a); return null; }
    for (const p of a.seq) { if (t < p[1]) return { n: p[0], u: t / p[1] }; t -= p[1]; }
    return null;
  }

  function pick(id) {
    S.exp = list.find((x) => x.id === id) || list[0]; const e = S.exp;
    S.rows = []; S.analysis = null; S.scan = null; S.lam = 400; S.cur = { label: 'blank', c: 0 }; S.anim = null; S.made = []; S.bur = 0; S.note = '';
    S.unkC = Math.round((e.unk[0] + Math.random() * (e.unk[1] - e.unk[0])) / 1e-6) * 1e-6;
    $('expTitle').textContent = e.title; $('expSub').textContent = e.short;
    $('steps').innerHTML = STEPS.concat(e.extra ? [e.extra] : []).map((s) => '<li>' + esc(s) + '</li>').join('');
    $('expList').querySelectorAll('.exp-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === e.id)));
    $('chartBox').hidden = true; $('answerBox').innerHTML = ''; $('msg').innerHTML = '';
    $('params').innerHTML = '<div class="field"><label for="lam">Wavelength <output id="lamO">' + S.lam + ' nm</output></label><input type="range" id="lam" min="300" max="700" step="1" value="' + S.lam + '"></div><div class="field"><span class="lbl">Standard: volume of stock in a 50 mL flask</span><div class="btn-row" id="vols">' + VOLS.map((v) => '<button type="button" class="btn-sm" data-v="' + v + '">' + v + ' mL</button>').join('') + '</div></div>';
    $('params').oninput = (ev) => { if (ev.target.id === 'lam') { S.lam = +ev.target.value; $('lamO').textContent = S.lam + ' nm'; } };
    $('params').onclick = (ev) => { const b = ev.target.closest('[data-v]'); if (!b) return; const v = +b.dataset.v, c = (v * STOCK) / FLASK; S.cur = { label: v + ' mL standard', c }; const A = meas(c, S.lam); S.rows.push({ kind: 'std', c, A, lam: S.lam, label: v + ' mL' }); S.shownA = A; startAnim('std', c, v); S.note = 'A = ' + A.toFixed(3) + ' for the ' + v + ' mL standard at ' + S.lam + ' nm'; render(); };
    $('actions').innerHTML = '<button type="button" class="btn-sm" id="blank">Measure blank</button><button type="button" class="btn-sm" id="unk">Measure the unknown</button><button type="button" class="btn-sm primary" id="scan">Scan the spectrum</button><button type="button" class="btn-sm primary" id="fit">Fit the line</button><button type="button" class="btn-sm" id="clear">Clear</button>';
    history.replaceState(null, '', '?level=' + level + '&exp=' + e.id); render();
    if (window.Theory) Theory.mount(e.id);
  }
  function render() {
    $('readouts').innerHTML = '<div class="big-read"><span>Wavelength</span><b>' + S.lam + ' nm</b></div><div class="big-read"><span>Absorbance</span><b>' + S.shownA.toFixed(3) + '</b></div><div class="big-read"><span>Transmittance</span><b>' + (100 * Math.pow(10, -S.shownA)).toFixed(1) + ' %T</b></div><div class="big-read"><span>Cuvette</span><b style="font-size:1.1rem">' + esc(S.cur.label) + '</b></div>';
    const r = S.rows;
    $('trialsBox').innerHTML = r.length ? '<h4 class="lbl-sum" style="padding-top:14px">Observation table</h4><div style="max-height:220px;overflow:auto"><table class="data-table"><thead><tr><th>Sample</th><th>λ / nm</th><th>c / 10⁻⁴ M</th><th>A</th></tr></thead><tbody>' + r.map((x) => '<tr><td>' + esc(x.label) + '</td><td>' + x.lam + '</td><td>' + (x.kind === 'unk' ? '?' : (x.c / 1e-4).toFixed(2)) + '</td><td>' + x.A.toFixed(3) + '</td></tr>').join('') + '</tbody></table></div>' : '';
  }
  function scan() {
    const c = (5 * STOCK) / FLASK, pts = []; for (let w = 300; w <= 700; w += 5) pts.push([w, meas(c, w)]);
    S.scan = pts; $('chartBox').hidden = false; $('chartTitle').textContent = 'Absorption spectrum of the 5 mL standard';
    Chart.draw($('chart'), { series: [{ pts, color: '#ce72f5', line: true, dots: false }], xmin: 300, xmax: 700, xLabel: 'wavelength / nm', yLabel: 'absorbance', ymin: 0 });
    $('msg').innerHTML = '<div class="callout">Look for the highest peak, then set the wavelength slider there. (Spectrum tip: use the tallest peak that lies in your instrument’s range.)</div>';
  }
  function fit() {
    const m = $('msg'), lm = L.lambdaMax(S.exp.sp), unk = S.rows.filter((x) => x.kind === 'unk').pop(), lastStd = S.rows.filter((x) => x.kind === 'std').pop(), refLam = unk ? unk.lam : lastStd ? lastStd.lam : null, std = S.rows.filter((x) => x.kind === 'std' && Math.abs(x.lam - refLam) < 1);   /* standards measured at the same wavelength as the unknown */
    if (std.length < 4) { m.innerHTML = '<div class="callout warn">Measure at least 4 standards at the same wavelength.</div>'; return; }
    const lam = std[0].lam, f = L.linreg(std.map((x) => x.c), std.map((x) => x.A));
    if (!unk || Math.abs(unk.lam - lam) > 1) { m.innerHTML = '<div class="callout warn">Measure the unknown at the same wavelength as the standards (' + lam + ' nm).</div>'; return; }
    const cx = (unk.A - f.b) / f.m, eps = f.m, sgn = f.b < 0 ? '- ' : '+ ';
    S.analysis = { eps, cx, lam, lines: [
      'Fit of $A$ against $c$ at ' + lam + ' nm: $A = ' + f.m.toFixed(0) + '\\,c ' + sgn + Math.abs(f.b).toFixed(4) + '$ ($r^2 = ' + f.r2.toFixed(4) + '$)',
      'Beer-Lambert: slope $= \\varepsilon l$, so $\\varepsilon = \\dfrac{\\text{slope}}{l} = \\dfrac{' + f.m.toFixed(0) + '}{1\\ \\text{cm}} = ' + f.m.toFixed(0) + '$ L mol$^{-1}$ cm$^{-1}$',
      'unknown: $c = \\dfrac{A - b}{\\text{slope}} = \\dfrac{' + unk.A.toFixed(3) + ' - (' + f.b.toFixed(4) + ')}{' + f.m.toFixed(0) + '} = ' + (cx / 1e-4).toFixed(2) + ' \\times 10^{-4}$ M'] };
    const off = Math.abs(lam - lm) > 15 ? ' Your wavelength is ' + Math.abs(lam - lm).toFixed(0) + ' nm away from λmax: the slope is lower than it could be.' : '';
    m.innerHTML = '<div class="callout ok">Best straight line through your standards: <b>$A = ' + f.m.toFixed(0) + '\\,c ' + sgn + Math.abs(f.b).toFixed(4) + '$</b> (c in mol L⁻¹, $r^2 = ' + f.r2.toFixed(4) + '$). From it, find ε (path length $l = 1$ cm, slope $= \\varepsilon l$) and the concentration of the unknown ($A = ' + unk.A.toFixed(3) + '$).' + off + '</div>';
    $('chartBox').hidden = false; $('chartTitle').textContent = 'Calibration line at ' + lam + ' nm';
    const xmax = Math.max(...std.map((x) => x.c), cx) * 1.15;
    Chart.draw($('chart'), { series: [{ pts: [[0, f.b], [xmax, f.m * xmax + f.b]], color: '#7cf0b4', line: true }, { pts: std.map((x) => [x.c, x.A]), color: '#ce72f5', dots: true }, { pts: [[0, unk.A]], color: '#ffcb83', dots: true, r: 5 }], xmin: 0, xmax, ymin: 0, xLabel: 'c / mol L⁻¹', yLabel: 'absorbance', hlines: [{ y: unk.A }] });
    $('answerBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Your result</h4><div class="answer-form"><div class="field"><label for="ans0">Unknown concentration <output>× 10⁻⁴ M</output></label><input type="number" step="any" id="ans0" inputmode="decimal"></div><div class="field"><label for="ans1">ε at your wavelength <output>L mol⁻¹ cm⁻¹</output></label><input type="number" step="any" id="ans1" inputmode="decimal"></div><button type="button" class="btn-sm primary" id="check">Check</button><button type="button" class="btn-sm" id="worked" hidden>Show working</button></div><div id="verdict"></div><div id="workedOut"></div>';
    let tries = 0, revealed = false;
    $('check').onclick = () => {
      const a = parseFloat($('ans0').value), b = parseFloat($('ans1').value), t0 = S.unkC / 1e-4, t1 = L.epsAt(S.exp.sp, lam);
      if (!isFinite(a) || !isFinite(b)) { $('verdict').innerHTML = '<div class="callout warn">Enter both values first.</div>'; return; }
      tries++; const ea = (Math.abs(a - t0) / t0) * 100, eb = (Math.abs(b - t1) / t1) * 100; revealed = revealed || (ea <= 5 && eb <= 8) || tries >= 3;
      const one = (lbl, v, tr, e, tol, dp, unit) => '<div class="callout ' + (e <= tol ? 'ok' : 'bad') + '"><b>' + lbl + ':</b> ' + (e <= tol ? 'within the accepted range.' : 'outside the accepted range: check the slope, the units (× 10⁻⁴ M) and the intercept.') + (revealed ? ' The true value is ' + tr.toFixed(dp) + ' ' + unit + ' (your error ' + e.toFixed(1) + ' %).' : '') + '</div>';
      $('verdict').innerHTML = one('Unknown concentration', a, t0, ea, 5, 2, '× 10⁻⁴ M') + one('ε', b, t1, eb, 8, 0, 'L mol⁻¹ cm⁻¹') + (revealed ? '' : '<div class="callout">' + (3 - tries) + ' more tr' + (3 - tries === 1 ? 'y' : 'ies') + ' before the answers are shown.</div>');
      if (revealed) $('worked').hidden = false;
    };
    $('worked').onclick = () => { $('workedOut').innerHTML = '<div class="work-lines">' + S.analysis.lines.map(esc).join('<br>') + '</div>'; };
  }

  /* ------------------------------------------------------------ drawing helpers */
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rotP = (p, px, py, a) => { const c = Math.cos(a), s = Math.sin(a); return [px + p[0] * c - p[1] * s, py + p[0] * s + p[1] * c]; };
  function clipBelow(poly, y) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], r = poly[(i + 1) % poly.length], pin = p[1] >= y, rin = r[1] >= y;
      if (pin) out.push(p);
      if (pin !== rin) { const k = (y - p[1]) / (r[1] - p[1]); out.push([p[0] + k * (r[0] - p[0]), y]); }
    }
    return out;
  }
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const r = p[(i + 1) % p.length]; a += p[i][0] * r[1] - r[0] * p[i][1]; } return Math.abs(a) / 2; };
  function levelFor(poly, A) {
    let lo = Infinity, hi = -Infinity; poly.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    if (A <= 0) return hi;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (area(clipBelow(poly, mid)) > A) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  const path = (poly, close) => { g.beginPath(); poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
  function fillBelow(poly, y, fill) { g.save(); path(poly, true); g.clip(); g.fillStyle = fill; let x0 = Infinity, x1 = -Infinity, y1 = -Infinity; poly.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); g.fillRect(x0 - 2, y, x1 - x0 + 4, y1 - y + 2); g.restore(); }
  const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  const label = (txt, x, y, f, align, col) => { g.fillStyle = col || TH.text(.8); g.font = f + 'px Hanken Grotesk, sans-serif'; g.textAlign = align || 'center'; g.fillText(txt, x, y); };

  /* colour of a solution as the eye sees it (strongest visible band); only for the drawing */
  function solCol(c, a) {
    if (c <= 0) return TH.light ? 'rgba(160,200,230,' + 0.4 * (a || 1) + ')' : 'rgba(200,230,245,' + 0.3 * (a || 1) + ')';
    const sp = S.exp.sp, sc = C.hex2rgb(L.SPECIES[sp].color); let ev = 0; for (let x = 400; x <= 700; x += 10) ev = Math.max(ev, L.epsAt(sp, x));
    const k = 1 - Math.pow(10, -ev * c * 2);
    return 'rgba(' + sc.join(',') + ',' + ((0.14 + k * 0.84) * (a || 1)).toFixed(3) + ')';
  }

  /* 50 mL volumetric flask, local coordinates: origin at the middle of the flat bottom, upright */
  function flaskPoly(s) {
    const R = 20 * s, c = 0.9 * R, n = 4.5 * s, H = 100 * s, d = Math.asin(n / R), pts = [[-n, -H]];
    for (let i = 0; i <= 26; i++) { const ph = -d - (i / 26) * (2 * Math.PI - 2 * d); pts.push([R * Math.sin(ph), Math.min(0, -c - R * Math.cos(ph))]); }
    pts.push([n, -H]); return pts;
  }
  const markArea = {};
  /* draw a flask: base point (x, y), turned by ang about the bulb centre; vol in mL (50 = to the mark); layer = mL of undiluted stock still lying at the bottom */
  function flask(x, y, s, ang, vol, col, opts) {
    opts = opts || {};
    const loc = flaskPoly(s), R = 20 * s, c = 0.9 * R, H = 100 * s, mk = 84 * s, key = s.toFixed(3);
    if (!markArea[key]) markArea[key] = area(clipBelow(loc, -mk));
    const piv = [x, y - c], wp = loc.map((p) => rotP([p[0], p[1] + c], piv[0], piv[1], ang));
    if (vol > 0.05) {
      fillBelow(wp, levelFor(wp, markArea[key] * Math.min(1.08, vol / 50)), opts.layerCol && opts.layer < vol ? solCol(0) : col);
      if (opts.layerCol && opts.layer > 0 && opts.layer < vol) fillBelow(wp, levelFor(wp, markArea[key] * (opts.layer / 50)), opts.layerCol);
    }
    g.fillStyle = TH.hi(.05); path(wp, true); g.fill();
    g.strokeStyle = TH.line(.6); g.lineWidth = Math.max(1, 1.4 * s); path(wp, false); g.stroke(); g.lineWidth = 1;
    const m1 = rotP([-4.5 * s, -mk + c], piv[0], piv[1], ang), m2 = rotP([4.5 * s, -mk + c], piv[0], piv[1], ang);
    g.strokeStyle = TH.line(.75); g.beginPath(); g.moveTo(m1[0], m1[1]); g.lineTo(m2[0], m2[1]); g.stroke();
    const h1 = rotP([-R * 0.62, R * 0.15], piv[0], piv[1], ang), hc = rotP([-R * 0.7, -R * 0.55], piv[0], piv[1], ang), h2 = rotP([-R * 0.25, -R * 0.78], piv[0], piv[1], ang);
    g.strokeStyle = TH.hi(.3); g.lineWidth = 2 * s; g.beginPath(); g.moveTo(h1[0], h1[1]); g.quadraticCurveTo(hc[0], hc[1], h2[0], h2[1]); g.stroke(); g.lineWidth = 1;
    if (opts.stopper) { const st = [[-5.5 * s, -H - 9 * s], [5.5 * s, -H - 9 * s], [4.5 * s, -H + 3 * s], [-4.5 * s, -H + 3 * s]].map((p) => rotP([p[0], p[1] + c], piv[0], piv[1], ang)); g.fillStyle = TH.pick('#bfb6d2', '#a29bb4'); path(st, true); g.fill(); }
    return { mouth: rotP([0, -H + c], piv[0], piv[1], ang) };
  }
  function cuvette(x, bot, U, lvl, col) {
    const cw = 13 * U, ch = 40 * U;
    if (lvl > 0) { g.fillStyle = col; g.fillRect(x - cw / 2 + 1.5 * U, bot - 1.5 * U - (ch - 3 * U) * lvl, cw - 3 * U, (ch - 3 * U) * lvl); }
    g.fillStyle = TH.hi(.07); g.fillRect(x - cw / 2, bot - ch, cw, ch);
    g.fillStyle = TH.pick('rgba(255,255,255,.28)', 'rgba(120,110,140,.25)'); g.fillRect(x - cw / 2, bot - ch, 2.5 * U, ch); g.fillRect(x + cw / 2 - 2.5 * U, bot - ch, 2.5 * U, ch);   /* frosted sides */
    g.strokeStyle = TH.line(.65); g.strokeRect(x - cw / 2, bot - ch, cw, ch);
  }
  function washBottle(x, by, U, squeeze) {   /* by = the bottom of the bottle */
    const bw = 24 * U * (1 - 0.08 * squeeze), bh = 44 * U;
    g.fillStyle = TH.pick('rgba(235,240,250,.32)', 'rgba(255,255,255,.75)'); g.strokeStyle = TH.line(.5); rr(x - bw / 2, by - bh, bw, bh, 6 * U); g.fill(); g.stroke();
    g.fillStyle = TH.light ? 'rgba(160,200,230,.45)' : 'rgba(200,230,245,.28)'; rr(x - bw / 2 + 2, by - bh * 0.62, bw - 4, bh * 0.62 - 2, 5 * U); g.fill();
    g.fillStyle = '#3c78c8'; g.fillRect(x - 5 * U, by - bh - 6 * U, 10 * U, 6 * U);
    g.strokeStyle = TH.pick('#d6e6f5', '#5a6a80'); g.lineWidth = 2 * U; g.beginPath(); g.moveTo(x, by - bh - 6 * U); g.lineTo(x, by - bh - 16 * U); g.quadraticCurveTo(x, by - bh - 21 * U, x - 6 * U, by - bh - 19 * U); g.lineTo(x - 16 * U, by - bh - 12 * U); g.stroke(); g.lineWidth = 1;
    return [x - 16 * U, by - bh - 12 * U];   /* nozzle tip */
  }
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 760, h = Math.round(w * (w < 560 ? 1.12 : 0.5));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    return { w, h, dpr };
  }

  function frame(now) {
    const { w, h, dpr } = size(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    now = now || performance.now(); const dt = S.last ? Math.min(0.05, Math.max(0, (now - S.last) / 1000)) : 0.016; S.last = now; S.tt += dt;
    TH.bg(g, w, h);
    const narrow = w < 560, U = narrow ? w / 420 : Math.min(w / 760, h / 380), f = Math.max(10, 11 * U), fs = Math.max(9, 10 * U);
    const sp = S.exp.sp, ph = phase(), A = S.anim ? S.anim : null, rgb = wl2rgb(S.lam);

    /* layout */
    const by = h * (narrow ? 0.93 : 0.9);
    const ins = narrow ? { x0: w * 0.03, x1: w * 0.97, y0: h * 0.07, y1: h * 0.52 } : { x0: w * 0.45, x1: w * 0.985, y0: h * 0.17, y1: by };
    const insW = ins.x1 - ins.x0, insH = ins.y1 - ins.y0;
    const wx0 = ins.x0 + 10 * U, wx1 = ins.x1 - 10 * U, wy0 = ins.y0 + 24 * U, wy1 = ins.y0 + insH * 0.6, W = wx1 - wx0, my = (wy0 + wy1) / 2 + 4 * U;
    const lampX = wx0 + W * 0.06, mx0 = wx0 + W * 0.13, mx1 = wx0 + W * 0.37, holdX = wx0 + W * 0.56, dx0 = wx0 + W * 0.74, dx1 = wx0 + W * 0.97;
    const bx = w * (narrow ? 0.11 : 0.075), fsc = 0.85 * U, base = by - 4 * U, cuvX = bx + 72 * U, washX = w * (narrow ? 0.42 : 0.215);
    const rack0 = w * (narrow ? 0.52 : 0.255), rack1 = narrow ? w * 0.97 : ins.x0 - 8 * U, slot = (rack1 - rack0) / 9;

    /* bench (in the narrow view the instrument stands at the back of the bench) */
    const benchTop = narrow ? ins.y1 : by;
    g.fillStyle = TH.tint(.05); g.fillRect(0, benchTop, w, h - benchTop);
    g.fillStyle = TH.tint(.05); g.fillRect(0, by, w, h - by); g.strokeStyle = TH.line(.3); g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke();

    /* ---------------- spectrophotometer */
    g.fillStyle = TH.pick('#cbc4d8', '#dcd7e6'); g.strokeStyle = TH.line(.5); rr(ins.x0, ins.y0, insW, insH, 10 * U); g.fill(); g.stroke();
    g.fillStyle = '#3a3450'; g.font = '600 ' + fs + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'left';
    g.fillText(narrow ? 'spectrophotometer (cut-away)' : 'UV-visible spectrophotometer (cut-away view)', ins.x0 + 12 * U, ins.y0 + 16 * U);
    /* sample compartment lid on top, hinged on its left */
    let lidOpen = 0; if (ph) lidOpen = ph.n === 'T' ? ease((ph.u - 0.4) / 0.6) : ph.n === 'S' ? 1 : ph.n === 'Z' ? 1 - ease(ph.u) : 0;
    g.save(); g.translate(holdX - 16 * U, ins.y0); g.rotate(-1.2 * lidOpen); g.fillStyle = '#4a4458'; rr(0, -6 * U, 32 * U, 6 * U, 2 * U); g.fill(); g.restore();
    /* cut-away window */
    g.fillStyle = '#0d0618'; rr(wx0, wy0, W, wy1 - wy0, 6 * U); g.fill(); g.strokeStyle = 'rgba(90,80,110,.9)'; g.stroke();
    /* lamp with reflector and filament */
    const glow = g.createRadialGradient(lampX, my, 1, lampX, my, 16 * U); glow.addColorStop(0, 'rgba(255,240,190,.95)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(lampX, my, 16 * U, 0, 6.283); g.fill();
    g.strokeStyle = '#8a8296'; g.lineWidth = 2 * U; g.beginPath(); g.arc(lampX + 2 * U, my, 13 * U, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); g.lineWidth = 1;
    g.strokeStyle = '#ffd36b'; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(lampX - 3 * U + i * U, my + (i % 2 ? -2 : 2) * U); g.stroke();
    /* white beam to the monochromator */
    const wb = g.createLinearGradient(lampX, 0, mx0, 0); wb.addColorStop(0, 'rgba(255,245,215,.85)'); wb.addColorStop(1, 'rgba(255,245,215,.45)'); g.fillStyle = wb; g.fillRect(lampX + 6 * U, my - 2.5 * U, mx0 - lampX - 6 * U, 5 * U);
    /* monochromator: the grating spreads the light into a spectrum; the exit slit passes one wavelength */
    const gx = mx0 + (mx1 - mx0) * 0.3, mh = Math.min(wy1 - wy0 - 26 * U, 70 * U);
    g.strokeStyle = 'rgba(160,150,185,.8)'; g.strokeRect(mx0, my - mh / 2, mx1 - mx0, mh);
    g.save(); g.beginPath(); g.rect(mx0, my - mh / 2, mx1 - mx0, mh); g.clip();
    g.fillStyle = 'rgba(255,245,215,.45)'; g.fillRect(mx0, my - 2 * U, gx - mx0, 4 * U);
    for (let lw = 390; lw <= 700; lw += 10) { const c3 = wl2rgb(lw), yy = my + (lw - S.lam) * 0.22 * U; g.strokeStyle = 'rgba(' + c3.join(',') + ',.55)'; g.lineWidth = 2 * U; g.beginPath(); g.moveTo(gx, my); g.lineTo(mx1, yy); g.stroke(); }
    g.restore(); g.lineWidth = 1;
    g.save(); g.translate(gx, my); g.rotate(0.5); g.fillStyle = '#9aa4b8'; g.fillRect(-2 * U, -9 * U, 4 * U, 18 * U); g.strokeStyle = 'rgba(255,255,255,.5)'; for (let i = -8; i <= 8; i += 2) { g.beginPath(); g.moveTo(-2 * U, i * U); g.lineTo(2 * U, i * U); g.stroke(); } g.restore();
    /* exit slit */
    g.fillStyle = '#4a4458'; g.fillRect(mx1 + 3 * U, my - mh / 2, 4 * U, mh / 2 - 3.5 * U); g.fillRect(mx1 + 3 * U, my + 3.5 * U, 4 * U, mh / 2 - 3.5 * U);
    /* monochromatic beam to the cuvette */
    const uv = S.lam < 390;
    g.fillStyle = 'rgba(' + rgb.join(',') + ',' + (uv ? 0.35 : 0.95) + ')'; g.fillRect(mx1 + 7 * U, my - 2.5 * U, holdX - 9 * U - mx1 - 7 * U, 5 * U);
    /* cell holder and the cuvette in the light path */
    const inHolder = !A || (ph && (ph.n === 'Z')), cBot = my + 16 * U, cur = A && ph && ph.n === 'Z' ? { c: A.c } : S.cur;
    const Ttr = inHolder ? Math.pow(10, -L.absorbance(sp, cur.c, S.lam, null)) : 1;
    g.fillStyle = 'rgba(' + rgb.join(',') + ',' + (uv ? 0.35 : Math.max(0.04, Ttr * 0.95)).toFixed(3) + ')'; g.fillRect(holdX + 9 * U, my - 2.5 * U, dx0 - holdX - 9 * U, 5 * U);
    g.fillStyle = '#3a3546'; g.fillRect(holdX - 12 * U, my - 8 * U, 24 * U, 5 * U); g.fillRect(holdX - 12 * U, my + 3 * U, 24 * U, cBot - my - 1 * U); g.fillRect(holdX - 12 * U, cBot + 2 * U, 24 * U, 4 * U);
    if (inHolder) { cuvette(holdX, cBot, U, 0.75, solCol(cur.c)); g.fillStyle = 'rgba(' + rgb.join(',') + ',' + (uv ? 0.2 : 0.5) + ')'; g.fillRect(holdX - 6.5 * U, my - 2.5 * U, 13 * U, 5 * U); }
    if (uv) label(narrow ? 'UV' : 'UV (invisible)', (mx1 + holdX) / 2 + 2 * U, my - 7 * U, Math.max(8, 8.5 * U), 'center', 'rgba(235,225,250,.7)');
    /* detector with the reading (labels inside the dark window) */
    const showA = A ? '-.---' : S.shownA.toFixed(3);
    g.fillStyle = '#0d0618'; g.strokeStyle = 'rgba(206,114,245,.7)'; g.fillRect(dx0, my - 34 * U, dx1 - dx0, 68 * U); g.strokeRect(dx0, my - 34 * U, dx1 - dx0, 68 * U);
    g.fillStyle = '#4b4f5a'; g.fillRect(dx0 - 3 * U, my - 6 * U, 3 * U, 12 * U);
    g.fillStyle = '#7cf0b4'; g.font = '700 ' + Math.max(9, Math.min(w * 0.028, (dx1 - dx0 - 8) / 4.6)) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.fillText(showA, (dx0 + dx1) / 2, my + 6 * U);   /* absorbance, fitted to the detector box */
    g.fillStyle = 'rgba(235,225,250,.85)'; g.font = Math.max(10, 10.5 * U) + 'px Hanken Grotesk, sans-serif'; g.fillText(S.lam + ' nm', (dx0 + dx1) / 2, my - 18 * U); g.fillText('A', (dx0 + dx1) / 2, my + 24 * U);   /* inside the dark detector window */
    const lc = 'rgba(235,225,250,.72)', ly = wy1 - 5 * U;
    label('lamp', lampX, ly, fs, 'center', lc); label(narrow ? 'grating' : 'grating monochromator', (mx0 + mx1) / 2, ly, fs, 'center', lc);
    label('cuvette, 1 cm', holdX, ly, fs, 'center', lc); label('detector', (dx0 + dx1) / 2, ly, fs, 'center', lc);
    /* control panel: display, wavelength knob, zero (blank) key */
    const py0 = wy1 + 8 * U, py1 = ins.y1 - 8 * U, pH = py1 - py0, lcdW = insW * 0.44, lcdH = Math.min(pH, 54 * U);
    g.fillStyle = '#18241d'; rr(ins.x0 + 12 * U, py0, lcdW, lcdH, 5 * U); g.fill(); g.strokeStyle = '#555066'; g.stroke();
    const T100 = A ? '--.-' : (100 * Math.pow(10, -S.shownA)).toFixed(1);
    g.fillStyle = '#9ff5c0'; g.textAlign = 'left'; g.font = '700 ' + Math.max(11, Math.min(lcdH * 0.4, 19 * U)) + 'px ui-monospace, Menlo, monospace'; g.fillText('A  ' + showA, ins.x0 + 20 * U, py0 + lcdH * 0.46);
    g.font = '600 ' + Math.max(9, Math.min(lcdH * 0.26, 11 * U)) + 'px ui-monospace, Menlo, monospace'; g.fillText('%T ' + T100 + '   ' + S.lam + ' nm', ins.x0 + 20 * U, py0 + lcdH * 0.84);
    const kx = ins.x0 + 12 * U + lcdW + (insW - lcdW - 24 * U) * 0.32, ky = py0 + lcdH / 2, kr = Math.min(lcdH * 0.42, 20 * U), ka = -2.36 + ((S.lam - 300) / 400) * 4.71;
    g.fillStyle = '#4a4458'; g.beginPath(); g.arc(kx, ky, kr, 0, 6.283); g.fill(); g.fillStyle = '#6a6478'; g.beginPath(); g.arc(kx, ky, kr * 0.72, 0, 6.283); g.fill();
    g.strokeStyle = '#f2eefa'; g.lineWidth = 2 * U; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + Math.sin(ka) * kr * 0.8, ky - Math.cos(ka) * kr * 0.8); g.stroke(); g.lineWidth = 1;
    label('λ', kx + kr + 5 * U, ky + 4 * U, fs, 'left', '#3a3450');
    const zx = ins.x0 + 12 * U + lcdW + (insW - lcdW - 24 * U) * 0.68, zw = Math.min(64 * U, (insW - lcdW) * 0.34);
    g.fillStyle = (A && A.kind === 'blank' && ph && ph.n === 'Z') ? '#7cf0b4' : '#5a5468'; rr(zx - zw / 2, ky - 9 * U, zw, 18 * U, 4 * U); g.fill();
    label(narrow ? 'zero' : '0 A / 100 %T', zx, ky + 3.5 * U, Math.max(8, 8.5 * U), 'center', '#f2eefa');

    /* ---------------- preparation: burette on a stand over a volumetric flask */
    g.fillStyle = TH.stand; g.fillRect(bx - 46 * U, base, 76 * U, 4 * U); g.fillRect(bx - 26 * U, h * (narrow ? 0.54 : 0.03), 4 * U, base - h * (narrow ? 0.54 : 0.03));
    const bt = h * (narrow ? 0.55 : 0.05), tipY = base - 100 * fsc - 6 * U, sc = tipY - 12 * U, bw = 9 * U, gr0 = bt + 8 * U, gr1 = sc - 8 * U;
    g.fillStyle = TH.metal; g.fillRect(bx - 24 * U, bt + 26 * U, 20 * U, 4 * U); g.fillRect(bx - 7 * U, bt + 23 * U, 4 * U, 10 * U);
    let used = S.bur, open = 0;
    if (A && A.kind === 'std' && ph && ph.n === 'D') { used = S.bur + A.v * ease(ph.u); open = ph.u < 0.9 ? 1 : 0; }
    const lvY = gr0 + (used / 50) * (gr1 - gr0);
    g.fillStyle = solCol(STOCK); g.fillRect(bx - bw / 2 + 1.5, lvY, bw - 3, sc - lvY); g.fillRect(bx - 1.2 * U, sc, 2.4 * U, tipY - sc);
    g.strokeStyle = TH.line(.6); g.strokeRect(bx - bw / 2, bt, bw, sc - bt);
    g.beginPath(); g.moveTo(bx - 2 * U, sc + 4 * U); g.lineTo(bx - 1 * U, tipY); g.lineTo(bx + 1 * U, tipY); g.lineTo(bx + 2 * U, sc + 4 * U); g.stroke();
    g.strokeStyle = TH.line(.4); for (let v = 0; v <= 50; v += 5) { const yy = gr0 + (v / 50) * (gr1 - gr0); g.beginPath(); g.moveTo(bx - bw / 2, yy); g.lineTo(bx - bw / 2 + (v % 10 ? 3 : 5) * U, yy); g.stroke(); }
    const sa = open * Math.PI / 2; g.fillStyle = '#e8e4ef'; g.fillRect(bx - 3 * U, sc - 1 * U, 6 * U, 6 * U);
    g.fillStyle = TH.pick('#7a6a9a', '#5b4f78'); g.fillRect(bx - 8 * U * Math.abs(Math.cos(sa)) - 1.5 * U * Math.abs(Math.sin(sa)), sc + 2 * U - 1.5 * U * Math.abs(Math.cos(sa)) - 8 * U * Math.abs(Math.sin(sa)), 16 * U * Math.abs(Math.cos(sa)) + 3 * U * Math.abs(Math.sin(sa)), 3 * U * Math.abs(Math.cos(sa)) + 16 * U * Math.abs(Math.sin(sa)));
    label('stock', bx + 8 * U, bt + 10 * U, fs, 'left');

    /* the working flask (or the unknown flask brought over), and the cuvette being filled */
    let fx = bx, fy = base, fang = 0, fvol = 0, fcol = solCol(0), stopper = false, layer = 0, layerCol = null, fl = null;
    const showUnkAtWork = A && A.kind === 'unk';
    if (A && A.kind === 'std' && ph) {
      const cf = A.c;
      if (ph.n === 'D') { fvol = A.v * ease(ph.u); fcol = solCol(STOCK); }
      else if (ph.n === 'M') { fvol = A.v + (50 - A.v) * ease((ph.u - 0.2) / 0.75); layer = A.v; layerCol = solCol(STOCK, 0.9); fcol = solCol(cf * 0.5); }
      else { fvol = 50; fcol = solCol(cf); stopper = ph.n === 'I'; }
      if (ph.n === 'I') {   /* lift it clear of the burette, invert twice, put it back */
        const k = ph.u < 0.15 ? ease(ph.u / 0.15) : ph.u > 0.85 ? 1 - ease((ph.u - 0.85) / 0.15) : 1, ui = Math.max(0, Math.min(1, (ph.u - 0.15) / 0.7));
        fx = bx + 44 * U * k; fy = base - 66 * U * k; fang = Math.PI * (1 - Math.cos(ui * 4 * Math.PI)) / 2;
        if (ui < 0.15) { fcol = solCol(A.c * 0.6); layer = A.v; layerCol = solCol(STOCK, 0.9 * (1 - ui / 0.15)); }
      }
    }
    if (showUnkAtWork) { fvol = 50; fcol = solCol(S.unkC); stopper = !ph || ph.n !== 'F'; }
    /* pouring into the cuvette */
    let cuvLvl = 0, cuvC = A ? A.c : 0, cuvPos = null;
    const cuvTop = by - 40 * U;
    if (A && ph && ph.n === 'F') {
      cuvPos = [cuvX, by]; cuvLvl = 0.75 * ease((ph.u - 0.25) / 0.65);
      if (A.kind !== 'blank') {
        const kk = ph.u < 0.22 ? ease(ph.u / 0.22) : ph.u > 0.9 ? 1 - ease((ph.u - 0.9) / 0.1) : 1, th = 1.75 * kk, rl = 70 * fsc;
        const mouthOff = [rl * Math.sin(th), -rl * Math.cos(th)], pv = [cuvX - 2 * U - mouthOff[0], cuvTop - 10 * U - mouthOff[1]], rest = [bx, base - 0.9 * 20 * fsc];
        fx = rest[0] + (pv[0] - rest[0]) * kk; fy = rest[1] + (pv[1] - rest[1]) * kk + 0.9 * 20 * fsc; fang = th; fvol = 50 - 4 * ease(ph.u);
      }
    } else if (A && ph && (ph.n === 'W')) { cuvPos = [cuvX, by]; cuvLvl = 0.75; }
    else if (A && ph && ph.n === 'T') { const k = ease(ph.u); cuvPos = [cuvX + (holdX - cuvX) * k, by + (ins.y0 - 4 * U - by) * k - Math.sin(k * Math.PI) * 30 * U]; cuvLvl = 0.75; }
    else if (A && ph && ph.n === 'S') { cuvPos = [holdX, ins.y0 - 4 * U + (cBot - ins.y0 + 4 * U) * ease(ph.u)]; cuvLvl = 0.75; }
    if (A && A.kind === 'blank') fvol = 0;
    fl = flask(fx, fy, fsc, fang, A && A.kind === 'blank' ? 0 : (A ? fvol : 0), fcol, { stopper, layer, layerCol });
    if (A && ph && ph.n === 'D' && open) { g.strokeStyle = solCol(STOCK); g.lineWidth = 1.6 * U; g.setLineDash([3 * U, 3 * U]); g.lineDashOffset = -S.tt * 60; g.beginPath(); g.moveTo(bx, tipY); g.lineTo(bx, base - 30 * fsc); g.stroke(); g.setLineDash([]); g.lineWidth = 1; }
    if (A && ph && ph.n === 'F' && A.kind !== 'blank' && ph.u > 0.22 && ph.u < 0.9) { g.strokeStyle = fcol; g.lineWidth = 2.2 * U; g.beginPath(); g.moveTo(fl.mouth[0], fl.mouth[1]); g.quadraticCurveTo(cuvX, fl.mouth[1], cuvX, by - 3 * U - 37 * U * cuvLvl); g.stroke(); g.lineWidth = 1; }

    /* wash bottle: makes the standard up to the mark, or fills the cuvette with water for the blank */
    let wx = washX, wlift = 0, squeeze = 0, squirtTo = null;
    if (A && ph && ((A.kind === 'std' && ph.n === 'M') || (A.kind === 'blank' && ph.n === 'F'))) {
      const tgt = A.kind === 'std' ? [bx + 2 * U, base - 100 * fsc - 2 * U] : [cuvX, cuvTop], k = ph.u < 0.2 ? ease(ph.u / 0.2) : ph.u > 0.85 ? 1 - ease((ph.u - 0.85) / 0.15) : 1;
      const atX = tgt[0] + 30 * U; wx = washX + (atX - washX) * k; wlift = Math.max(0, (by - 56 * U) - (tgt[1] - 12 * U)) * k; squeeze = ph.u > 0.2 && ph.u < 0.85 ? 1 : 0;
      if (squeeze) squirtTo = tgt;
    }
    const nz = washBottle(wx, by - wlift, U, squeeze);
    if (squirtTo) { g.strokeStyle = TH.light ? 'rgba(120,170,215,.8)' : 'rgba(200,230,250,.8)'; g.lineWidth = 1.6 * U; g.beginPath(); g.moveTo(nz[0], nz[1]); g.quadraticCurveTo(nz[0] - 8 * U, nz[1] - 6 * U, squirtTo[0], squirtTo[1]); g.stroke(); g.lineWidth = 1; }

    /* rack of finished standards and the unknown */
    for (let i = 0; i < 9; i++) {
      const x = rack0 + slot * (i + 0.5), isUnk = i === 8, v = S.made[i];
      if (isUnk) { if (!showUnkAtWork) flask(x, by, 0.38 * U, 0, 50, solCol(S.unkC), { stopper: true }); label('?', x, by + f * 1.05, fs, 'center'); continue; }
      if (v == null) continue;
      flask(x, by, 0.38 * U, 0, 50, solCol((v * STOCK) / FLASK), { stopper: true }); label(String(v), x, by + f * 1.05, fs, 'center', TH.text(.65));
    }
    if (!narrow && S.made.length) label('standards (mL of stock), unknown', (rack0 + rack1) / 2, by - 72 * U, fs, 'center', TH.text(.6));

    /* the cuvette on its way, and the tissue */
    if (cuvPos) {
      cuvette(cuvPos[0], cuvPos[1], U, cuvLvl, solCol(cuvC));
      if (ph.n === 'W') { const yy = cuvPos[1] - 34 * U + Math.abs(Math.sin(ph.u * Math.PI * 3)) * 22 * U; g.fillStyle = 'rgba(250,250,252,.92)'; g.strokeStyle = TH.line(.3); rr(cuvPos[0] + 4 * U, yy, 11 * U, 15 * U, 2 * U); g.fill(); g.stroke(); }
    }

    /* caption */
    let cap = S.note || 'Make a standard, or measure the blank or the unknown';
    if (A && ph) {
      const who = A.kind === 'blank' ? 'distilled water' : A.kind === 'unk' ? 'the unknown' : 'the solution';
      cap = { D: 'Run ' + (A.v || 0).toFixed(1) + ' mL of stock from the burette into a 50 mL flask', M: 'Make up to the mark with distilled water', I: 'Stopper and invert the flask to mix', F: A.kind === 'blank' ? 'Fill a clean cuvette ¾ full with distilled water' : 'Rinse the cuvette with ' + who + ', then fill it ¾ full', W: 'Wipe the clear faces with a tissue', T: 'Hold it by the frosted sides; open the lid', S: 'Clear faces in the light path; close the lid', Z: 'Reading…' }[ph.n];
    }
    label(cap, narrow ? w / 2 : 12, by + (h - by) * 0.72, f, narrow ? 'center' : 'left', TH.text(.85));
    requestAnimationFrame(frame);
  }

  function init() {
    $('expCount').textContent = '(' + list.length + ')';
    $('expList').innerHTML = list.map((e) => '<button type="button" class="exp-btn" data-id="' + e.id + '" aria-pressed="false"><b>' + e.title + '</b><span>' + e.short + '</span></button>').join('');
    const nl = EXPS.length - list.length; if (nl > 0) { const n = $('levelNote'); n.hidden = false; n.innerHTML = nl + ' more experiment opens at the <a href="bsc.html?level=bsc" style="color:var(--pink)">Bachelors (BSc / BS) level</a>.'; }
    const LV = window.LevelInfo && LevelInfo.LV[level], lk = $('crumbLevel'); if (lk && LV) { lk.textContent = LV.name; lk.href = LV.page + '?level=' + level; }
    if (innerWidth < 900) $('expDetails').open = false;
    $('expList').addEventListener('click', (ev) => { const b = ev.target.closest('.exp-btn'); if (b) { pick(b.dataset.id); if (innerWidth < 900) { $('expDetails').open = false; $('work').scrollIntoView({ behavior: 'smooth' }); } } });
    $('actions').addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'blank') { S.cur = { label: 'blank (water)', c: 0 }; S.shownA = meas(0, S.lam); S.rows.push({ kind: 'blank', c: 0, A: S.shownA, lam: S.lam, label: 'blank' }); startAnim('blank', 0); S.note = 'Blank in the light path at ' + S.lam + ' nm: A = ' + S.shownA.toFixed(3) + ' (zero set)'; render(); }
      else if (b.id === 'unk') { S.cur = { label: 'unknown', c: S.unkC }; S.shownA = meas(S.unkC, S.lam); S.rows.push({ kind: 'unk', c: S.unkC, A: S.shownA, lam: S.lam, label: 'unknown' }); startAnim('unk', S.unkC); S.note = 'A = ' + S.shownA.toFixed(3) + ' for the unknown at ' + S.lam + ' nm'; render(); }
      else if (b.id === 'scan') scan(); else if (b.id === 'fit') fit();
      else if (b.id === 'clear') { S.rows = []; S.analysis = null; S.shownA = 0; S.cur = { label: 'blank', c: 0 }; S.anim = null; S.made = []; S.bur = 0; S.note = ''; $('chartBox').hidden = true; $('answerBox').innerHTML = ''; $('msg').innerHTML = ''; render(); }
    });
    pick(q.get('exp') || list[0].id); requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
