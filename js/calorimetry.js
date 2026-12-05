/* Lab Visuals: calorimetry simulator (heat of neutralisation, heat of solution, cooling correction).
   The bench shows a coffee-cup calorimeter as used in teaching labs: two nested polystyrene cups standing in a beaker for
   support, a lid with holes for a 0.1 °C thermometer, a ring stirrer and the pouring hole, a measuring cylinder (or a
   weighing boat for the solid) and a stopwatch. Readings are taken every 30 s with continuous stirring. */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const level = (window.LevelInfo && LevelInfo.level) || 'bsc', rank = { '11': 1, '12': 1, school: 1, bsc: 2 };
  const q = new URLSearchParams(location.search);
  const cv = $('bench'), g = cv.getContext('2d');
  const CP = 4.18, TM = 120;   /* J/(g K), mixing time in s */
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const POUR = 2.8, CAL = 4.4;  /* seconds of real time for the pour and the calibration animations */

  const WSTEP = 'Find the water equivalent $W$ of the calorimeter first (method of mixtures): 50.0 mL of cold water in the cups, 50.0 mL of warm water poured in, stir, read the steady temperature. Heat lost by the warm water = heat gained by the cold water and the calorimeter, so $W = \\dfrac{m_2\\,(T_2 - T_3)}{T_3 - T_1} - m_1$. Press “Show how W was found” to watch it.';
  const EXPS = [
    { id: 'neutral', level: '11', title: 'Heat of neutralisation: HCl + NaOH', short: 'Strong acid with strong base', unis: [], kind: 'neut', sys: { acid: '1.0 M HCl', base: '1.0 M NaOH' }, dH: -57.3, n: 0.05, m: 100,
      steps: [WSTEP,
        'Measure 50.0 mL of 1.0 M HCl into the dry calorimeter (two nested polystyrene cups standing in a beaker, closed with a lid). Measure 50.0 mL of 1.0 M NaOH into a measuring cylinder and record its temperature too (rinse and dry the thermometer between them): both solutions should be at the same temperature.',
        'Stir gently all the time with the ring stirrer. Start the stopwatch and read the thermometer every 30 s for 2 minutes. At $t = 120$ s press “Mix now”: the NaOH is poured in quickly through the hole in the lid. Keep stirring and reading every 30 s until 15 minutes.',
        'Plot $T$ against $t$. Extend the line before mixing forwards and the cooling line after mixing back to $t = 120$ s. The vertical gap between them at 120 s is the corrected $\\Delta T$.',
        'Heat released: $q = (m\\,c + W c)\\,\\Delta T = (m + W)\\,c\\,\\Delta T$, with $m = 100$ g (both solutions), $c = 4.18$ J g$^{-1}$ K$^{-1}$ and $W$ the water equivalent in g. Then $\\Delta H = -\\dfrac{q}{n}$, where $n = 0.0500$ mol of water is formed: $\\ce{H+ + OH- -> H2O}$.'] },
    { id: 'weak', level: 'bsc', title: 'Heat of neutralisation: CH₃COOH + NaOH', short: 'Weak acid: part of the heat goes into ionisation', unis: [], kind: 'neut', sys: { acid: '1.0 M CH₃COOH', base: '1.0 M NaOH' }, dH: -55.2, n: 0.05, m: 100,
      steps: [WSTEP,
        'Same procedure as for HCl: 50.0 mL of 1.0 M acetic acid in the calorimeter, 50.0 mL of 1.0 M NaOH poured in from a measuring cylinder at $t = 120$ s, stirring all the time and reading every 30 s. Acetic acid is only partly ionised, so some of the energy is used to ionise it: $\\ce{CH3COOH + OH- -> CH3COO- + H2O}$.',
        'Find $\\Delta T$ by extrapolation, then $q = (m + W)\\,c\\,\\Delta T$ and $\\Delta H = -\\dfrac{q}{n}$. Compare with the strong acid value (about −57 kJ/mol): $\\Delta H_{\\text{ion}} \\approx \\Delta H_{\\text{weak}} - \\Delta H_{\\text{strong}}$ is the enthalpy of ionisation of acetic acid.'] },
    { id: 'solution', level: 'bsc', title: 'Heat of solution (choose a salt)', short: 'Dissolving can absorb or release heat', unis: [], kind: 'sol', n: 0, m: 0,
      salts: [['NH4NO3', 'NH₄NO₃ (5.00 g)', 25.7, 5.0, 80.04], ['KNO3', 'KNO₃ (5.00 g)', 34.9, 5.0, 101.1], ['NaOH', 'NaOH (2.00 g)', -44.5, 2.0, 40.0], ['CaCl2', 'anhydrous CaCl₂ (3.00 g)', -81.3, 3.0, 110.98]],
      steps: [WSTEP,
        'Put 100.0 mL of distilled water in the calorimeter. Weigh the solid into a weighing boat and keep it ready (powdered, so that it dissolves quickly).',
        'Stir and read the temperature every 30 s for 2 minutes, then at $t = 120$ s tip the solid in through the hole in the lid and keep stirring until it has all dissolved. Read every 30 s to 15 minutes.',
        'Extrapolate the cooling (or warming) line back to $t = 120$ s as before. $q = (m + W)\\,c\\,\\Delta T$ with $m$ = mass of water + solid, $n = \\dfrac{\\text{mass of solid}}{M}$ and $\\Delta H_{\\text{sol}} = -\\dfrac{q}{n}$ (a positive answer means the solution cooled).'] },
  ];
  const list = EXPS.filter((e) => rank[level] >= rank[e.level]);
  const S = { exp: null, salt: 0, W: 12, cal: null, model: null, t: 0, rows: [], mixed: false, analysis: null, tt: 0, vt: 0, last: 0, anim: null, calAnim: null, parts: null };

  /* calibration run by the method of mixtures; W follows from the (rounded) readings, so the student can repeat the sum */
  function makeW() {
    const T1 = Math.round((22.5 + Math.random() * 2.5) * 10) / 10, T2 = Math.round((T1 + 16 + Math.random() * 6) * 10) / 10, Wt = 8 + Math.random() * 8;
    const T3 = Math.round(((50 * T2 + (50 + Wt) * T1) / (100 + Wt)) * 10) / 10;
    S.cal = { T1, T2, T3 }; S.W = Math.round(((50 * (T2 - T3)) / (T3 - T1) - 50) * 10) / 10;
  }
  function setup() {
    const e = S.exp; if (S.W == null) makeW();   /* the calorimeter (and its W) stays the same when only the solid changes */
    let dH = e.dH, n = e.n, m = e.m;
    if (e.kind === 'sol') { const s = e.salts[S.salt]; dH = s[2]; n = s[3] / s[4]; m = 100 + s[3]; }
    dH *= 1 + L.gauss(Math.random) * 0.015;   /* this sample's own value, near the literature value */
    const dT = (-dH * n * 1000) / (m * CP + S.W * CP);
    S.model = { dH, n, m, dT, T0: 24.6 + Math.round(Math.random() * 8) / 10, kLoss: 0.0007 + Math.random() * 0.0005 };
    S.model.curve = L.calorimeter(S.model.T0, dT, 12, S.model.kLoss, S.model.T0 - 0.0, 1200, 1);
    S.vt = 0; S.anim = null; S.calAnim = null; S.parts = null;
  }
  const tempAt = (t) => { const m = S.model; if (t < TM) return m.T0 + Math.sin(t / 40) * 0.01; const c = m.curve[Math.round(t - TM)]; return c ? c[1] : m.curve[m.curve.length - 1][1]; };
  const reading = (t) => Math.round((tempAt(t) + L.gauss(Math.random) * 0.03) * 10) / 10;

  function wInfo() {
    return '<p class="sub" style="margin:4px 0">Water equivalent of the calorimeter: <b>' + S.W.toFixed(1) + ' g</b> (from the calibration run by the method of mixtures). <button type="button" class="btn-sm" id="calW">Show how W was found</button></p>';
  }
  function showCal() {
    const k = S.cal, d1 = k.T2 - k.T3, d2 = k.T3 - k.T1;
    S.calAnim = { t0: S.tt };
    $('msg').innerHTML = '<div class="callout">Calibration (method of mixtures): $m_1 = 50.0$ g of water at $T_1 = ' + k.T1.toFixed(1) + '$ °C in the calorimeter, $m_2 = 50.0$ g of warm water at $T_2 = ' + k.T2.toFixed(1) + '$ °C poured in, steady temperature after stirring $T_3 = ' + k.T3.toFixed(1) + '$ °C.<br>Heat lost by the warm water = heat gained by the cold water and the calorimeter: $m_2\\,c\\,(T_2 - T_3) = (m_1 + W)\\,c\\,(T_3 - T_1)$<br>$W = \\dfrac{50.0 \\times ' + d1.toFixed(1) + '}{' + d2.toFixed(1) + '} - 50.0 = ' + S.W.toFixed(1) + '$ g</div>';
  }

  function pick(id) {
    S.exp = list.find((x) => x.id === id) || list[0]; S.salt = 0; S.rows = []; S.t = 0; S.mixed = false; S.analysis = null; S.W = null; setup();
    const e = S.exp; $('expTitle').textContent = e.title; $('expSub').textContent = e.short;
    $('steps').innerHTML = e.steps.map((s) => '<li>' + esc(s) + '</li>').join('');
    $('expList').querySelectorAll('.exp-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === e.id)));
    $('chartBox').hidden = true; $('answerBox').innerHTML = ''; $('msg').innerHTML = '';
    let p = ''; if (e.kind === 'sol') p = '<div class="field"><label for="saltSel">Solid</label><select id="saltSel">' + e.salts.map((s, i) => '<option value="' + i + '">' + s[1] + '</option>').join('') + '</select></div>';
    p += '<div id="wInfo">' + wInfo() + '</div>';
    $('params').innerHTML = p; if ($('saltSel')) $('saltSel').onchange = (ev) => { S.salt = +ev.target.value; S.rows = []; S.t = 0; S.mixed = false; S.analysis = null; setup(); render(); $('chartBox').hidden = true; $('answerBox').innerHTML = ''; };
    $('params').onclick = (ev) => { if (ev.target.closest('#calW')) showCal(); };
    history.replaceState(null, '', '?level=' + level + '&exp=' + e.id); render();
    if (window.Theory) Theory.mount(e.id);
  }
  function render() {
    const e = S.exp;
    $('readouts').innerHTML = '<div class="big-read"><span>Time</span><b>' + S.t + ' s</b></div><div class="big-read"><span>Thermometer</span><b>' + (S.rows.length ? S.rows[S.rows.length - 1].T.toFixed(1) : tempReadout()) + ' °C</b></div><div class="big-read"><span>Readings</span><b>' + S.rows.length + '</b></div>';
    const done = S.t > 900;
    $('actions').innerHTML = '<button type="button" class="btn-sm primary" id="read"' + (done ? ' disabled' : '') + '>Read thermometer (+30 s)</button>' + (S.mixed ? '' : '<button type="button" class="btn-sm" id="mix"' + (S.t < TM ? ' disabled title="Take readings until t = 120 s first"' : '') + '>' + (e.kind === 'sol' ? 'Add the solid now' : 'Mix now') + '</button>') + '<button type="button" class="btn-sm" id="auto">Auto-run to 15 min</button><button type="button" class="btn-sm" id="analyse">Plot and extrapolate</button><button type="button" class="btn-sm" id="again">Start again</button>';
    const r = S.rows;
    $('trialsBox').innerHTML = r.length ? '<h4 class="lbl-sum" style="padding-top:14px">Observation table</h4><div style="max-height:220px;overflow:auto"><table class="data-table"><thead><tr><th>t / s</th><th>T / °C</th></tr></thead><tbody>' + r.map((x) => '<tr><td>' + x.t + '</td><td>' + x.T.toFixed(1) + '</td></tr>').join('') + '</tbody></table></div>' : '';
  }
  const tempReadout = () => (S.model ? S.model.T0.toFixed(1) : '—');
  function step() {
    if (S.t > 900) return;
    if (S.t >= TM && !S.mixed) { $('msg').innerHTML = '<div class="callout warn">You passed t = 120 s without mixing. Press “Mix now”: the temperature changes only after mixing.</div>'; return; }
    S.rows.push({ t: S.t, T: reading(S.t) }); S.t += 30; $('msg').innerHTML = '';
  }
  function startMix() {
    S.mixed = true; S.anim = reduce ? null : { t0: S.tt };
    S.parts = []; for (let i = 0; i < 34; i++) S.parts.push({ dx: Math.random() * 2 - 1, delay: Math.random() * 1.1, s: 0.6 + Math.random() * 0.8, life: 2.5 + Math.random() * 3 });
  }
  function analyse() {
    const m = $('msg'), r = S.rows, pre = r.filter((x) => x.t < TM), post = r.filter((x) => x.t >= TM + 90);
    if (pre.length < 3 || post.length < 4) { m.innerHTML = '<div class="callout warn">Take readings before mixing (at least 3) and for several minutes after (at least 4 readings from 210 s on).</div>'; return; }
    const f1 = L.linreg(pre.map((x) => x.t), pre.map((x) => x.T)), f2 = L.linreg(post.map((x) => x.t), post.map((x) => x.T));
    const Ta = f1.m * TM + f1.b, Tb = f2.m * TM + f2.b, dT = Tb - Ta, M = S.model;
    const kJ = (-(M.m * CP + S.W * CP) * dT) / (M.n * 1000);
    const ext = dT >= 0 ? Math.max(...r.map((x) => x.T)) : Math.min(...r.map((x) => x.T)), raw = Math.abs(ext - Ta);
    const qJ = (M.m * CP + S.W * CP) * Math.abs(dT);
    S.analysis = { dT, kJ, lines: [
      'T before mixing, extrapolated to 120 s: $T_a = ' + Ta.toFixed(2) + '$ °C',
      'T after mixing, cooling line extrapolated back to 120 s: $T_b = ' + Tb.toFixed(2) + '$ °C',
      'corrected $\\Delta T = T_b - T_a = ' + dT.toFixed(2) + '$ K (the ' + (dT >= 0 ? 'highest' : 'lowest') + ' reading alone would give ' + raw.toFixed(2) + ' K, which is too small because heat was already being exchanged with the surroundings)',
      'heat ' + (dT >= 0 ? 'released' : 'absorbed') + ': $q = (m + W)\\,c\\,|\\Delta T| = (' + M.m + ' + ' + S.W.toFixed(1) + ') \\times 4.18 \\times ' + Math.abs(dT).toFixed(2) + ' = ' + qJ.toFixed(0) + '$ J',
      '$n = ' + M.n.toFixed(4) + '$ mol, so $\\Delta H = -\\dfrac{q}{n} = ' + (dT >= 0 ? '-' : '+') + Math.abs(kJ).toFixed(1) + '$ kJ/mol (' + (dT >= 0 ? 'temperature rose: exothermic' : 'temperature fell: endothermic') + ')'] };
    const eq = (f) => '$T = ' + f.m.toFixed(5) + '\\,t ' + (f.b < 0 ? '- ' : '+ ') + Math.abs(f.b).toFixed(2) + '$';
    m.innerHTML = '<div class="callout ok">Best straight lines (green) through your readings:<br>before mixing: <b>' + eq(f1) + '</b><br>after mixing (from 210 s): <b>' + eq(f2) + '</b><br>Put $t = 120$ s into both lines; the difference is the corrected $\\Delta T$. Then $q = (m + W)\\,c\\,\\Delta T$ and $\\Delta H = -\\dfrac{q}{n}$.</div>';
    $('chartBox').hidden = false; $('chartTitle').textContent = 'Temperature against time';
    Chart.draw($('chart'), { series: [{ pts: r.map((x) => [x.t, x.T]), color: '#ce72f5', dots: true, line: true }, { pts: [[0, f1.b], [TM, Ta]], color: '#7cf0b4', line: true }, { pts: [[TM, Tb], [900, f2.m * 900 + f2.b]], color: '#7cf0b4', line: true }], xmin: 0, xmax: 900, xLabel: 't / s', yLabel: 'T / °C', vlines: [{ x: TM, label: 'mixing', color: '#ffcb83' }] });
    const truth = M.dH;
    let tries = 0, revealed = false;
    $('answerBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Your result</h4><div class="answer-form"><div class="field"><label for="ans0">ΔH <output>kJ/mol</output></label><input type="number" step="any" id="ans0" inputmode="decimal" placeholder="with sign"></div><button type="button" class="btn-sm primary" id="check">Check</button><button type="button" class="btn-sm" id="worked" hidden>Show working</button></div><div id="verdict"></div><div id="workedOut"></div>';
    $('check').onclick = () => {
      const v = parseFloat($('ans0').value), vd = $('verdict'); if (!isFinite(v)) { vd.innerHTML = '<div class="callout warn">Enter a number first.</div>'; return; }
      tries++; const err = (Math.abs(v - truth) / Math.abs(truth)) * 100, ok = err <= 6; revealed = revealed || ok || tries >= 3;
      let msg = ok ? 'Within the expected range.' : Math.sign(v) !== Math.sign(truth) ? 'The sign is wrong: ' + (truth < 0 ? 'the temperature rose, so heat was released and ΔH is negative.' : 'the temperature fell, so heat was absorbed and ΔH is positive.') : 'Outside the expected range. Check ΔT (did you extrapolate both lines to 120 s?), the total mass, the water equivalent and the number of moles.';
      if (revealed) msg += ' The value for this sample is ' + truth.toFixed(1) + ' kJ/mol (your error ' + err.toFixed(1) + ' %).'; else msg += ' (' + (3 - tries) + ' more tr' + (3 - tries === 1 ? 'y' : 'ies') + ' before the answer is shown.)';
      vd.innerHTML = '<div class="callout ' + (ok ? 'ok' : 'bad') + '">' + msg + '</div>';
      if (revealed) $('worked').hidden = false;
    };
    $('worked').onclick = () => { $('workedOut').innerHTML = '<div class="work-lines">' + S.analysis.lines.map(esc).join('<br>') + '</div>'; };
  }

  /* ------------------------------------------------------------------ drawing helpers */
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const rotP = (p, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0], dy = p[1]; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
  function clipBelow(poly, y) {   /* the part of a polygon with canvas y >= level */
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], r = poly[(i + 1) % poly.length], pin = p[1] >= y, rin = r[1] >= y;
      if (pin) out.push(p);
      if (pin !== rin) { const k = (y - p[1]) / (r[1] - p[1]); out.push([p[0] + k * (r[0] - p[0]), y]); }
    }
    return out;
  }
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const r = p[(i + 1) % p.length]; a += p[i][0] * r[1] - r[0] * p[i][1]; } return Math.abs(a) / 2; };
  function levelFor(poly, A) {   /* the horizontal liquid level that holds area A inside a (tilted) vessel */
    let lo = Infinity, hi = -Infinity; poly.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    if (A <= 0) return hi;
    for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (area(clipBelow(poly, mid)) > A) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  const path = (poly, close) => { g.beginPath(); poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
  function fillLiquid(poly, y, fill) { g.save(); path(poly, true); g.clip(); g.fillStyle = fill; let x0 = Infinity, x1 = -Infinity, y1 = -Infinity; poly.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); g.fillRect(x0 - 2, y, x1 - x0 + 4, y1 - y + 2); g.restore(); }
  const label = (txt, x, y, f, align, a) => { g.fillStyle = TH.text(a == null ? 0.82 : a); g.font = f + 'px Hanken Grotesk, sans-serif'; g.textAlign = align || 'center'; g.fillText(txt, x, y); };
  const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  const water = (hot, a) => { const base = TH.light ? [150, 200, 235] : [190, 225, 245], tgt = hot >= 0 ? [255, 190, 150] : [150, 190, 255], k = Math.min(1, Math.abs(hot)) * 0.35; return 'rgba(' + base.map((v, i) => Math.round(v + (tgt[i] - v) * k)).join(',') + ',' + a + ')'; };

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 760, h = Math.round(w * (w < 560 ? 0.95 : 0.5));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    return { w, h, dpr };
  }

  function stopwatch(x, y, r, t, U, f) {
    g.fillStyle = TH.stand; g.fillRect(x - 4 * U, y - r - 9 * U, 8 * U, 7 * U); g.fillRect(x - 2 * U, y - r - 3 * U, 4 * U, 4 * U);
    g.fillStyle = TH.pick('#2b2140', '#5d566e'); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.fillStyle = '#f7f5ef'; g.beginPath(); g.arc(x, y, r * 0.86, 0, 6.283); g.fill();
    g.strokeStyle = '#3a3450';
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, l = i % 5 ? 0.07 : 0.15; g.lineWidth = i % 5 ? 0.8 : 1.6; g.beginPath(); g.moveTo(x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82); g.lineTo(x + Math.sin(a) * r * (0.82 - l), y - Math.cos(a) * r * (0.82 - l)); g.stroke(); }
    const mm = Math.floor(t / 60), ss = Math.floor(t % 60);
    const a = ((t % 60) / 60) * 6.283; g.strokeStyle = '#d32f2f'; g.lineWidth = 1.6 * U; g.beginPath(); g.moveTo(x - Math.sin(a) * r * 0.12, y + Math.cos(a) * r * 0.12); g.lineTo(x + Math.sin(a) * r * 0.74, y - Math.cos(a) * r * 0.74); g.stroke();
    g.fillStyle = '#d32f2f'; g.beginPath(); g.arc(x, y, 2.4 * U, 0, 6.283); g.fill(); g.lineWidth = 1;
    const fs = Math.max(9, r * 0.27), lw = fs * 3.2, lh = fs * 1.35;   /* digital window over the lower half of the dial */
    g.fillStyle = '#26303a'; rr(x - lw / 2, y + r * 0.3, lw, lh, 3); g.fill();
    g.fillStyle = '#b8f0c8'; g.font = '700 ' + fs + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'center';
    g.fillText(String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0'), x, y + r * 0.3 + lh * 0.78);
  }

  function magnifier(x, y, bw, bh, T, U, f) {
    g.fillStyle = TH.pick('rgba(13,6,24,.88)', 'rgba(255,255,255,.92)'); g.strokeStyle = TH.line(.45); rr(x, y, bw, bh, 10 * U); g.fill(); g.stroke();
    const sx = x + 10 * U, sw = 34 * U, top = y + 8 * U, bot = y + bh - 8 * U, mid = (top + bot) / 2, k = (bot - top) / 2.4;   /* 2.4 °C visible */
    g.save(); g.beginPath(); g.rect(sx, top, sw, bot - top); g.clip();
    g.fillStyle = '#fbfaf5'; g.fillRect(sx, top, sw, bot - top);
    g.fillStyle = '#d32f2f'; g.fillRect(sx + sw * 0.62, mid, 4 * U, bot - mid);
    g.strokeStyle = '#2a2438'; g.fillStyle = '#2a2438'; g.font = '600 ' + Math.max(8, 8.5 * U) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'left';
    const lo = Math.floor((T - 1.4) * 10), hi = Math.ceil((T + 1.4) * 10);
    for (let i = lo; i <= hi; i++) {
      const yy = mid - (i / 10 - T) * k, big = i % 10 === 0, half = i % 5 === 0;
      g.lineWidth = big ? 1.4 : 0.8; g.beginPath(); g.moveTo(sx + sw * 0.6, yy); g.lineTo(sx + sw * 0.6 - (big ? 12 : half ? 8 : 5) * U, yy); g.stroke();
      if (big) g.fillText(String(i / 10), sx + 1.5 * U, yy - 2 * U);
    }
    g.restore(); g.strokeStyle = 'rgba(120,110,140,.8)'; g.strokeRect(sx, top, sw, bot - top);
    g.strokeStyle = TH.warm; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx + sw + 2 * U, mid); g.lineTo(sx + sw + 9 * U, mid); g.stroke(); g.lineWidth = 1;
    const tx = sx + sw + 12 * U;
    g.fillStyle = TH.good; g.font = '700 ' + Math.max(14, 19 * U) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.fillText(T.toFixed(1) + ' °C', tx, mid + 6 * U);
    label(bw < 160 * U ? 'magnified' : 'thermometer, magnified', tx, top + f * 0.9, Math.max(9, f * 0.85), 'left', 0.7);
    label('read to 0.1 °C', tx, bot - 2 * U, Math.max(9, f * 0.85), 'left', 0.7);
  }

  function frame(now) {
    const { w, h, dpr } = size(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    now = now || performance.now(); const dt = S.last ? Math.min(0.05, Math.max(0, (now - S.last) / 1000)) : 0.016; S.last = now; S.tt += dt;
    TH.bg(g, w, h);
    if (!S.model) { requestAnimationFrame(frame); return; }
    const e = S.exp, narrow = w < 560, U = narrow ? w / 420 : Math.min(w / 760, h / 380), f = Math.max(10, 11 * U);

    /* animation clocks */
    const pourT = S.anim ? S.tt - S.anim.t0 : null; if (pourT != null && pourT > POUR + 3.5) S.anim = null;
    const calT = S.calAnim ? S.tt - S.calAnim.t0 : null; if (calT != null && calT > CAL) S.calAnim = null;
    const cap = S.anim && pourT < POUR ? TM : S.t;
    if (reduce) S.vt = cap; else if (S.vt < cap) S.vt = Math.min(cap, S.vt + Math.max(24, (cap - S.vt) * 1.6) * dt); else if (S.vt > cap) S.vt = cap;
    const cal = S.calAnim ? S.cal : null;

    /* layout */
    const by = h * 0.86, cx = w * (narrow ? 0.46 : 0.47);
    const bw = 150 * U, bh = 168 * U, cupTop = by - bh - 6 * U, cupBot = by - 6 * U, tw = 122 * U, bw2 = 90 * U, lidY = cupTop - 9 * U;
    const inBot = cupBot - 9 * U, inTop = cupTop, Hi = inBot - inTop;
    const holeX = cx + 44 * U, tx = cx - 18 * U, tTop = Math.max(h * 0.04, lidY - 170 * U), tBulb = cupBot - 16 * U;

    /* bench */
    g.fillStyle = TH.tint(.07); g.fillRect(0, by, w, h - by); g.strokeStyle = TH.line(.3); g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke();

    /* temperature shown by the thermometer */
    let T = tempAt(S.vt);
    if (cal) { const k = calT < 1.6 ? 0 : 1 - Math.exp(-(calT - 1.6) / 0.55); T = cal.T1 + (cal.T3 - cal.T1) * k; }
    const hot = cal ? (T - cal.T1) / 10 : (T - S.model.T0) / 5;

    /* volumes in the calorimeter and the cylinder */
    const P = cal ? calT - 0.2 : pourT;    /* time into the pour */
    const pouring = P != null && P > 0.8 && P < 2.1, poured = P == null ? 1 : ease((P - 0.8) / 1.3);
    let cupV, cylV;
    if (cal) { cupV = 50 + 50 * poured; cylV = 50 * (1 - poured); }
    else if (e.kind === 'sol') { cupV = 100; cylV = 0; }
    else if (S.mixed) { cupV = S.anim ? 50 + 50 * poured : 100; cylV = S.anim ? 50 * (1 - poured) : 0; }
    else { cupV = 50; cylV = 50; }

    /* stirrer motion: continuous gentle up-and-down stirring */
    const stirA = reduce ? 0 : 26 * U * (0.5 - 0.5 * Math.cos(S.tt * 2 * Math.PI * 1.05));

    /* calorimeter: two nested polystyrene cups (cut away) in a support beaker */
    const cupPoly = [[cx - tw / 2, cupTop], [cx - bw2 / 2, cupBot], [cx + bw2 / 2, cupBot], [cx + tw / 2, cupTop]];
    const inset = (d, db) => [[cx - tw / 2 + d, cupTop], [cx - bw2 / 2 + d * 0.95, cupBot - db], [cx + bw2 / 2 - d * 0.95, cupBot - db], [cx + tw / 2 - d, cupTop]];
    g.fillStyle = '#f3f0e8'; path(cupPoly, true); g.fill();
    g.strokeStyle = 'rgba(150,140,120,.55)'; path(inset(5 * U, 4.5 * U), false); g.stroke();
    const inner = inset(10 * U, 9 * U);
    g.fillStyle = TH.pick('#d9d3c4', '#e4dfd2'); path(inner, true); g.fill();
    g.strokeStyle = 'rgba(120,110,90,.6)'; path(cupPoly, true); g.stroke();
    /* foam texture */
    g.fillStyle = 'rgba(160,150,130,.18)';
    for (let i = 0; i < 26; i++) { const yy = cupTop + ((i * 37) % 100) / 100 * (cupBot - cupTop), side = i % 2 ? 1 : -1, xx = cx + side * (tw / 2 - (tw - bw2) / 2 * ((yy - cupTop) / (cupBot - cupTop)) - 4 * U); g.beginPath(); g.arc(xx, yy, 1.2 * U, 0, 6.283); g.fill(); }
    /* liquid */
    const lvl = inBot - Hi * (cupV / 132), wob = reduce ? 0 : 1.3 * U;
    g.save(); path(inner, true); g.clip();
    g.fillStyle = water(hot, 0.62); g.beginPath(); g.moveTo(cx - tw, inBot + 2);
    for (let xx = cx - tw / 2; xx <= cx + tw / 2; xx += 4 * U) g.lineTo(xx, lvl + Math.sin(xx * 0.08 / U + S.tt * 6) * wob * (stirA > 0 ? 1 : 0));
    g.lineTo(cx + tw, inBot + 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(cx - tw / 2, lvl); g.lineTo(cx + tw / 2, lvl); g.stroke();
    /* the solid: crystals falling, sinking and dissolving */
    if (!cal && e.kind === 'sol' && S.mixed && S.parts) {
      const tl = S.anim ? pourT : 99;
      S.parts.forEach((p) => {
        const t = tl - 0.9 - p.delay; if (t < 0) return;
        const xx = holeX + p.dx * 6 * U - p.dx * Math.min(t, 1.2) * 14 * U, yFall = lidY + 0.5 * 900 * U * t * t;
        const tLand = Math.sqrt((2 * (lvl - lidY)) / (900 * U)), yy = t < tLand ? yFall : Math.min(inBot - 2 * U, lvl + (t - tLand) * 40 * U), left = 1 - Math.max(0, t - tLand) / p.life;
        const drift = t > tLand ? -(10 + 14 * Math.abs(p.dx)) * U * Math.min(t - tLand, 2.5) : 0;
        if (left <= 0) return; g.fillStyle = 'rgba(250,250,250,.95)'; g.fillRect(xx + drift - 1.6 * U * p.s, yy - 1.6 * U * p.s, 3.2 * U * p.s * left + 0.6, 3.2 * U * p.s * left + 0.6);
      });
    }
    g.restore();

    /* thermometer (0.1 °C graduations), bulb in the liquid */
    const y0 = lidY - 12 * U, y50 = tTop + 16 * U, yAt = (v) => y0 - ((v - 0) / 50) * (y0 - y50);
    g.fillStyle = 'rgba(255,255,255,.88)'; rr(tx - 4.5 * U, tTop, 9 * U, tBulb - tTop, 4.5 * U); g.fill(); g.strokeStyle = TH.line(.45); g.stroke();
    g.fillStyle = '#d32f2f'; g.beginPath(); g.ellipse(tx, tBulb - 4 * U, 4.2 * U, 8 * U, 0, 0, 6.283); g.fill();
    const yT = yAt(T); g.fillRect(tx - 1.3 * U, yT, 2.6 * U, tBulb - 6 * U - yT);
    g.strokeStyle = 'rgba(40,36,56,.75)';
    for (let v = 0; v <= 50; v++) { const yy = yAt(v); if (yy < tTop + 6 * U) break; g.lineWidth = v % 5 ? 0.6 : 1; g.beginPath(); g.moveTo(tx + 4.5 * U, yy); g.lineTo(tx + (v % 5 ? 2 : 0.5) * U, yy); g.stroke(); }
    g.lineWidth = 1; g.fillStyle = TH.text(.7); g.font = Math.max(8, 8 * U) + 'px ui-monospace, Menlo, monospace'; g.textAlign = 'right';
    for (let v = 10; v <= 50; v += 10) { const yy = yAt(v); if (yy > tTop + 6 * U) g.fillText(String(v), tx - 6 * U, yy + 3 * U); }

    /* ring stirrer: a wire ring round the thermometer, moved up and down */
    const ringY = inBot - 8 * U - stirA, rx = 22 * U, sxr = cx - 4 * U + rx, handleY = lidY - 62 * U - stirA;
    g.strokeStyle = '#6f6880'; g.lineWidth = 1.8 * U;
    g.beginPath(); g.ellipse(cx - 4 * U, ringY, rx, 4.5 * U, 0, 0, 6.283); g.stroke();
    g.strokeStyle = TH.pick('#a49cba', '#6f6880'); g.beginPath(); g.moveTo(sxr, ringY); g.lineTo(sxr, handleY); g.stroke();
    g.beginPath(); g.ellipse(sxr, handleY - 5 * U, 5 * U, 5 * U, 0, 0, 6.283); g.stroke(); g.lineWidth = 1;

    /* lid with holes for the thermometer, the stirrer and pouring */
    g.fillStyle = '#ece8dd'; g.strokeStyle = 'rgba(120,110,90,.7)';
    const lx0 = cx - tw / 2 - 5 * U, lx1 = cx + tw / 2 + 5 * U, hw = 8 * U;
    g.fillRect(lx0, lidY, holeX - hw - lx0, 9 * U); g.strokeRect(lx0, lidY, holeX - hw - lx0, 9 * U);
    g.fillRect(holeX + hw, lidY, lx1 - holeX - hw, 9 * U); g.strokeRect(holeX + hw, lidY, lx1 - holeX - hw, 9 * U);
    g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(tx - 4.5 * U, lidY - 1, 9 * U, 11 * U);
    g.strokeStyle = TH.pick('#a49cba', '#6f6880'); g.lineWidth = 1.8 * U; g.beginPath(); g.moveTo(sxr, lidY - 2); g.lineTo(sxr, lidY + 11 * U); g.stroke(); g.lineWidth = 1;

    /* support beaker (glass, in front) */
    const bx0 = cx - bw / 2, bTop = by - bh;
    g.fillStyle = TH.hi(.06); g.fillRect(bx0, bTop, bw, bh);
    g.strokeStyle = TH.line(.6); g.lineWidth = 2; g.beginPath(); g.moveTo(bx0 - 5 * U, bTop - 4 * U); g.lineTo(bx0, bTop + 2 * U); g.lineTo(bx0, by - 3 * U); g.quadraticCurveTo(bx0, by, bx0 + 4 * U, by); g.lineTo(bx0 + bw - 4 * U, by); g.quadraticCurveTo(bx0 + bw, by, bx0 + bw, by - 3 * U); g.lineTo(bx0 + bw, bTop); g.stroke(); g.lineWidth = 1;
    g.strokeStyle = TH.line(.3); for (let i = 1; i <= 3; i++) { const yy = by - (bh * i) / 4; g.beginPath(); g.moveTo(bx0 + 6 * U, yy); g.lineTo(bx0 + 20 * U, yy); g.stroke(); }
    g.strokeStyle = TH.hi(.25); g.lineWidth = 3 * U; g.beginPath(); g.moveTo(bx0 + 6 * U, bTop + 12 * U); g.lineTo(bx0 + 6 * U, by - 16 * U); g.stroke(); g.lineWidth = 1;

    /* the second reagent: measuring cylinder (or weighing boat with the solid) */
    const restX = w * (narrow ? 0.84 : 0.8);
    if (cal || e.kind !== 'sol') {
      const r = 15 * U, H = (narrow ? 150 : 168) * U, foot = 5 * U, restC = [restX, by - foot - H / 2];
      const mouthLocal = [-r, -H / 2], a1 = -1.78, mv = rotP(mouthLocal, 0, 0, a1), pourC = [holeX + 6 * U - mv[0], lidY - 14 * U - mv[1]];
      let cC = restC, ang = 0;
      if (P != null && P > 0 && P < POUR) {
        const k = P < 0.8 ? ease(P / 0.8) : P < 2.1 ? 1 : 1 - ease((P - 2.1) / 0.7);
        cC = [restC[0] + (pourC[0] - restC[0]) * k, restC[1] + (pourC[1] - restC[1]) * k - Math.sin(k * Math.PI) * 18 * U]; ang = a1 * k;
      }
      const local = [[-r, -H / 2], [-r, H / 2], [r, H / 2], [r, -H / 2]], poly = local.map((p) => rotP(p, cC[0], cC[1], ang));
      const innerL = [[-r + 2 * U, -H / 2], [-r + 2 * U, H / 2 - 4 * U], [r - 2 * U, H / 2 - 4 * U], [r - 2 * U, -H / 2]].map((p) => rotP(p, cC[0], cC[1], ang));
      const gradH = H - 20 * U, full = (2 * r - 4 * U) * gradH;
      if (cylV > 0.2) fillLiquid(innerL, levelFor(innerL, full * (cylV / 100)), cal ? 'rgba(255,200,170,.6)' : water(0, 0.6));
      g.fillStyle = TH.hi(.05); path(poly, true); g.fill(); g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; path(poly, false); g.stroke(); g.lineWidth = 1;
      /* spout and foot */
      const sp = [rotP([-r - 4 * U, -H / 2 - 2 * U], cC[0], cC[1], ang), rotP([-r, -H / 2 + 5 * U], cC[0], cC[1], ang)];
      g.strokeStyle = TH.line(.6); g.beginPath(); g.moveTo(poly[0][0], poly[0][1]); g.lineTo(sp[0][0], sp[0][1]); g.stroke();
      const ft = [[-r - 9 * U, H / 2], [r + 9 * U, H / 2], [r + 9 * U, H / 2 + foot], [-r - 9 * U, H / 2 + foot]].map((p) => rotP(p, cC[0], cC[1], ang));
      g.fillStyle = TH.tint(.25); path(ft, true); g.fill(); g.strokeStyle = TH.line(.5); g.stroke();
      g.strokeStyle = TH.line(.45);
      for (let v = 10; v <= 100; v += 10) { const yy = H / 2 - 4 * U - (v / 100) * gradH, a = rotP([-r + 2 * U, yy], cC[0], cC[1], ang), b = rotP([v % 50 ? -r + 8 * U : -r + 13 * U, yy], cC[0], cC[1], ang); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      if (pouring && cylV > 0.3) {
        const m0 = rotP([-r - 4 * U, -H / 2 - 2 * U], cC[0], cC[1], ang);
        g.strokeStyle = cal ? 'rgba(255,200,170,.75)' : water(0, 0.8); g.lineWidth = 3.2 * U; g.beginPath(); g.moveTo(m0[0], m0[1]); g.quadraticCurveTo(holeX, m0[1] + 2 * U, holeX, lvl); g.stroke(); g.lineWidth = 1;
      }
    } else {
      /* weighing boat with the powdered solid */
      const bwid = 46 * U, bht = 12 * U, restC = [restX, by - bht / 2 - 1], pourC = [holeX + bwid * 0.42, lidY - 26 * U], a1 = -0.75;
      let cC = restC, ang = 0;
      if (S.anim && pourT < POUR) { const k = pourT < 0.8 ? ease(pourT / 0.8) : pourT < 2.1 ? 1 : 1 - ease((pourT - 2.1) / 0.7); cC = [restC[0] + (pourC[0] - restC[0]) * k, restC[1] + (pourC[1] - restC[1]) * k - Math.sin(k * Math.PI) * 14 * U]; ang = a1 * k; }
      const boat = [[-bwid / 2, -bht / 2], [-bwid / 2 + 6 * U, bht / 2], [bwid / 2 - 6 * U, bht / 2], [bwid / 2, -bht / 2]].map((p) => rotP(p, cC[0], cC[1], ang));
      const heap = S.mixed ? (S.anim ? 1 - ease((pourT - 0.8) / 1.2) : 0) : 1;
      if (heap > 0.02) { g.fillStyle = 'rgba(250,250,250,.95)'; g.beginPath(); const hp = [[-bwid * 0.35, bht / 2 - 2 * U], [0, bht / 2 - 2 * U - 12 * U * heap], [bwid * 0.35, bht / 2 - 2 * U]].map((p) => rotP(p, cC[0], cC[1], ang)); g.moveTo(hp[0][0], hp[0][1]); g.quadraticCurveTo(hp[1][0], hp[1][1] - 6 * U * heap, hp[2][0], hp[2][1]); g.fill(); }
      g.fillStyle = TH.pick('rgba(255,255,255,.18)', 'rgba(255,255,255,.7)'); path(boat, true); g.fill(); g.strokeStyle = TH.line(.6); g.stroke();
    }

    /* stopwatch and magnified thermometer scale */
    const swr = (narrow ? 34 : 40) * U, swx = narrow ? w * 0.12 : w * 0.16;
    stopwatch(swx, by - swr - 4 * U, swr, cal ? calT * 45 : S.vt, U, f);
    magnifier(8 * U, 8 * U, (narrow ? 140 : 176) * U, (narrow ? 92 : 104) * U, T, U, f);

    /* labels */
    label('thermometer', tx + 9 * U, tTop + 10 * U, Math.max(9, f * 0.9), 'left', 0.7);
    label('ring stirrer', sxr + 9 * U, lidY - 72 * U, Math.max(9, f * 0.9), 'left', 0.7);
    if (!narrow) label('lid', lx0 - 5 * U, lidY + 8 * U, Math.max(9, f * 0.9), 'right', 0.7);
    const l1 = by + (h - by) * 0.38, l2 = by + (h - by) * 0.78;
    label('stopwatch', swx, l1, f, 'center', 0.75);
    const what = cal ? '50.0 mL cold water' : e.kind === 'sol' ? '100.0 mL water' : '50.0 mL ' + e.sys.acid;
    label(narrow ? 'calorimeter' : 'calorimeter: 2 polystyrene cups in a beaker, ' + what, cx, l1, f, 'center', 0.75);
    const r2 = cal ? '50.0 mL warm water' : e.kind === 'sol' ? e.salts[S.salt][1].replace(/\s*\(.*\)/, '') : (S.mixed && !S.anim ? 'cylinder (emptied)' : '50.0 mL ' + e.sys.base);
    label(narrow ? r2.replace('50.0 mL ', '').replace(' (emptied)', '') : r2, restX, l1, f, narrow ? 'center' : 'center', 0.75);
    let st;
    if (cal) st = calT < 0.9 ? 'Calibration: cold water in the cups at T₁ = ' + cal.T1.toFixed(1) + ' °C' : calT < 2.4 ? 'Pouring 50.0 mL of warm water (T₂ = ' + cal.T2.toFixed(1) + ' °C) through the lid' : 'Stirring: steady temperature T₃ = ' + cal.T3.toFixed(1) + ' °C';
    else if (S.anim && pourT < POUR) st = e.kind === 'sol' ? 'Tipping the weighed solid in through the hole in the lid at t = 120 s' : 'Pouring the ' + e.sys.base + ' in quickly at t = 120 s';
    else if (S.mixed) st = S.t > 900 ? 'Finished: 15 minutes of readings. Plot and extrapolate.' : (e.kind === 'sol' ? 'Solid added at t = 120 s; stirring, reading every 30 s' : 'Mixed at t = 120 s; stirring, reading every 30 s');
    else st = S.t >= TM ? 'Ready to mix (t = 120 s)' : 'Before mixing: stirring, baseline reading every 30 s';
    label(st, narrow ? w / 2 : 12, l2, f, narrow ? 'center' : 'left', 0.85);
    requestAnimationFrame(frame);
  }

  function init() {
    $('expCount').textContent = '(' + list.length + ')';
    $('expList').innerHTML = list.map((e) => '<button type="button" class="exp-btn" data-id="' + e.id + '" aria-pressed="false"><b>' + e.title + '</b><span>' + e.short + '</span></button>').join('');
    const nl = EXPS.length - list.length; if (nl > 0) { const n = $('levelNote'); n.hidden = false; n.innerHTML = nl + ' more calorimetry experiments open at the <a href="bsc.html?level=bsc" style="color:var(--pink)">Bachelors (BSc / BS) level</a>.'; }
    const LV = window.LevelInfo && LevelInfo.LV[level], lk = $('crumbLevel'); if (lk && LV) { lk.textContent = LV.name; lk.href = LV.page + '?level=' + level; }
    if (innerWidth < 900) $('expDetails').open = false;
    $('expList').addEventListener('click', (ev) => { const b = ev.target.closest('.exp-btn'); if (b) { pick(b.dataset.id); if (innerWidth < 900) { $('expDetails').open = false; $('work').scrollIntoView({ behavior: 'smooth' }); } } });
    $('actions').addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b || b.disabled) return;
      if (b.id === 'read') { step(); render(); }
      else if (b.id === 'mix') { startMix(); render(); $('msg').innerHTML = '<div class="callout">' + (S.exp.kind === 'sol' ? 'Solid added through the hole in the lid. Keep stirring until it has dissolved, and keep taking readings.' : 'Poured in quickly at t = 120 s and the lid hole closed. Keep stirring and keep taking readings.') + '</div>'; }
      else if (b.id === 'auto') { if (S.t < TM) { while (S.t < TM) step(); } if (!S.mixed) startMix(); while (S.t <= 900) step(); render(); }
      else if (b.id === 'analyse') analyse();
      else if (b.id === 'again') pick(S.exp.id);
    });
    pick(q.get('exp') || list[0].id); requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
