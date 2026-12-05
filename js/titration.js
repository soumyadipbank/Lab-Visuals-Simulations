/* Lab Visuals: titration simulator UI (bench canvas, burette, trial table, answer check) */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, T = C.Titr, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const level = (window.LevelInfo && LevelInfo.level) || 'bsc';
  const q = new URLSearchParams(location.search);
  const TOL = { indicator: 0.02, indicator2: 0.05, conductometric: 0.06, potentiometric: 0.04 };
  const cv = $('bench'), g = cv.getContext('2d');
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // V = volume asked for, Vd = volume that has left the burette (the reading), Vf = volume that has reached the flask
  const S = { exp: null, sess: null, V: 0, Vd: 0, Vf: 0, queue: 0, drops: [], blooms: [], ripples: [], bead: 0, emitT: 0, marks: [], shown: null, trials: [], pts: [], opts: {}, recorded: {}, run: 0, t: 0, graded: false, lastRead: '',
    sw: 0, ph: 0, lastAct: -9, cock: 0, bar: 0, temp: null, heatT: null, away: false, anims: [], vis: {} };

  const list = T.forLevel(level);
  const hexRgb = (h) => C.hex2rgb(h);
  const WATER = '#cfe6f5';
  const DROP = 0.05;                 // mL per drop
  const GEO = {};                    // bench geometry, updated every frame
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  function clearFlow() { S.V = 0; S.Vd = 0; S.Vf = 0; S.queue = 0; S.drops = []; S.blooms = []; S.ripples = []; S.bead = 0; S.marks = []; S.run = 0; S.anims = []; S.vis = {}; S.heatT = null; S.away = false; S.temp = null; }
  function pick(id) {
    const e = (list.find((x) => x.id === id)) || list[0];
    S.exp = e; S.sess = e.make(L.rng((Math.random() * 1e9) | 0)); clearFlow(); S.pts = []; S.recorded = {}; S.graded = false;
    S.pi = 0; S.trialsBy = (S.sess.parts || [0]).map(() => []); S.trials = S.trialsBy[0];
    S.opts = { ph: e.mode === 'indicator2', mo: false, ind: (e.indicators && e.indicators[0]) || null, heat: false, starch: false, meter: false, formol: false };
    S.shown = null; hotStart(); refresh(true);
    history.replaceState(null, '', '?level=' + level + '&exp=' + e.id);
  }
  function fresh() { // new trial, same unknown
    clearFlow(); S.recorded = {}; S.pts = []; S.shown = null; S.opts.heat = false; S.opts.starch = false; S.opts.formol = false; S.opts.meter = false; S.graded = false; S.analysis = null;
    if (S.exp.mode === 'indicator2') { S.opts.ph = true; S.opts.mo = false; }
    hotStart(); refresh(false);
  }
  // the saponified oil is titrated straight from the reflux, still hot
  function hotStart() { if (S.exp.id === 'sap-value') S.temp = 72; }
  const ctx = () => ({ ind: S.opts.ind, ph: S.opts.ph, mo: S.opts.mo, starch: S.opts.starch, heated: S.opts.heat, formol: S.opts.formol });
  // what the flask looks like: a reagent that is still on its way (in the dropper) has not changed the colour yet
  const visCtx = () => Object.assign(ctx(), S.vis);
  // a multi-part experiment (e.g. blank + sample, or two different titrations) keeps one session per part
  const P = () => (S.sess.parts ? S.sess.parts[S.pi] : S.sess);
  const cur = () => P().state(S.Vf, ctx());
  const reading = () => Math.round(S.Vd / 0.05) * 0.05;
  const busy = () => S.queue > 1e-9 || S.drops.length > 0 || S.run;

  function add(dv) {
    const room = 50 - S.V; if (room <= 0) return;
    dv = Math.min(dv, room); S.V += dv; S.queue += dv; S.marks.push(S.V);
  }
  // a reading is logged once all the titrant of one addition has reached the flask
  function logPoint() {
    const st = cur(), e = S.exp;
    if (e.mode === 'conductometric' || e.mode === 'potentiometric') {
      const y = e.mode === 'conductometric' ? st.kappa : st.E + (P().noiseV ? L.gauss(Math.random) * P().noiseV : 0);
      S.pts.push([+S.Vf.toFixed(3), y]);
    } else if (S.opts.meter && st.pH != null) S.pts.push([+S.Vf.toFixed(3), st.pH]);
    refresh(false);
  }
  const cdist = (a, b) => { if (!a || !b) return a || b ? 99 : 0; const A = hexRgb(a), B = hexRgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
  // titrant arriving: the spot where it lands is briefly richer in titrant than the bulk, so near the end point
  // the indicator changes colour there first and the colour swirls away (slowly, the closer you are)
  function land(vol, x) {
    const before = cur();
    S.Vf = Math.min(S.Vd, S.Vf + vol);
    const vc = visCtx(), bulk = P().state(S.Vf, vc), local = P().state(S.Vf + 1.2, vc), lx = x - (GEO.vx || 0);
    S.ripples.push({ x: lx, r: 2, a: 1 });
    let col = null, life = 0.7;
    if (bulk.flash) { col = bulk.flash.c; life = bulk.flash.slow ? 2.2 : 0.9; }
    else if (cdist(local.colour, bulk.colour) > 14) { col = local.colour || WATER; const near = 1 - Math.min(1, Math.abs(cdist(local.colour, bulk.colour) - 14) / 200); life = 0.6 + near * 0.9; }
    if (col && S.blooms.length < 18) S.blooms.push({ x: lx, col, age: 0, life });
    return before;
  }
  // a reagent drop (indicator, starch, formalin) reaches the liquid: its colour develops from that spot
  function landReagent(d) {
    const lx = d.x - (GEO.vx || 0);
    S.ripples.push({ x: lx, r: 2, a: 1 });
    if (d.last) delete S.vis[d.key];
    const c = P().state(S.Vf, Object.assign(ctx(), S.vis)).colour;
    if (S.blooms.length < 18) S.blooms.push({ x: lx, col: c || d.col || WATER, age: 0, life: d.last ? 1.6 : 1.1 });
  }
  function physics(dt) {
    const G = GEO; if (!G.tipY) return;
    const held = S.away;   /* the flask is on the burner: nothing may leave the burette */
    // hold-to-run: the stopcock is fully open, a steady stream
    if (S.run && S.V < 50 && !held) { const v = Math.min(1.4 * dt, 50 - S.V); S.V += v; S.Vd += v; S.Vf = S.Vd; S.emitT += dt; if (S.emitT > 0.12) { S.emitT = 0; land(0, G.cx + (Math.random() - 0.5) * 4); } }
    else if (S.queue > 1e-9 && !held) {
      if (S.queue > 0.6) {              // a large addition runs out as a stream, the last few drops fall one by one
        const v = Math.min(S.queue - 0.3, 3.5 * dt); S.queue -= v; S.Vd += v; S.Vf += v; S.stream = 1; S.emitT += dt;
        if (S.emitT > 0.1) { S.emitT = 0; land(0, G.cx); }
      } else {                          // the last part falls drop by drop: a bead swells at the tip and breaks away
        S.stream = 0;
        S.bead = Math.min(1, S.bead + dt * (5 + S.queue * 14));   // drops come faster while the stopcock is opened wider
        if (S.bead >= 1) { const v = Math.min(DROP, S.queue); S.queue -= v; S.Vd += v; S.bead = 0; S.drops.push({ x: G.cx + (Math.random() - 0.5) * 1.2, y: G.tipY + 4, vy: 40, vol: v }); if (S.queue < 1e-9) S.queue = 0; }
      }
    } else { S.stream = 0; if (!S.queue) S.bead = Math.max(0, S.bead - dt * 4); }
    for (let i = S.drops.length - 1; i >= 0; i--) {
      const d = S.drops[i]; d.vy += 1700 * dt; d.y += d.vy * dt;
      if (d.y >= G.surfY) { S.drops.splice(i, 1); if (d.key) landReagent(d); else land(d.vol, d.x); }
    }
    S.ripples.forEach((r) => { r.r += dt * 50; r.a -= dt * 1.6; }); S.ripples = S.ripples.filter((r) => r.a > 0);
    S.blooms.forEach((b) => (b.age += dt)); S.blooms = S.blooms.filter((b) => b.age < b.life);
    if (!busy() && S.Vf < S.Vd) S.Vf = S.Vd;
    while (S.marks.length && S.Vf >= S.marks[0] - 1e-6) { S.marks.shift(); logPoint(); }
    const rd = reading().toFixed(2); if (rd !== S.lastRead) { S.lastRead = rd; readouts(); }
    // stopcock: closed (handle across the jet), a little open for drops, fully open (handle along the jet) for a stream
    const want = held ? 0 : (S.run || S.stream) ? Math.PI / 2 : S.queue > 1e-9 ? 0.5 : 0;
    S.cock += (want - S.cock) * Math.min(1, dt * 12);
  }

  // ------------------------------------------------------------ what is on the bench for this experiment
  const DARK_TITRANT = { '#a21caf': 1, '#a0521c': 1 };   /* KMnO₄ and I₂ are too dark to see the bottom of the meniscus */
  function vesselKind() {
    const m = S.exp.mode;
    if (m === 'conductometric') return 'cond';
    if (m === 'potentiometric') return 'pot';
    return S.opts.meter ? 'ph' : 'flask';
  }
  const needsHeat = () => !!(S.exp.needsHeat || P().needsHeat);
  function bottleLabels() {
    const id = S.exp.id, p = P(), tc = p.titrantColour, o = [];
    if (S.exp.mode === 'indicator2') o.push('phenolphthalein', 'methyl orange');
    else if (S.opts.ind === 'mo') o.push('methyl orange');
    else if (S.opts.ind === 'phph' || (p.state(0, ctx()).pH != null && S.exp.mode === 'indicator')) o.push('phenolphthalein');
    if (tc === '#a21caf') o.push('dil. H₂SO₄');
    if (tc === '#f28c28' && S.exp.mode === 'indicator') o.push('diphenylamine', 'H₃PO₄');
    if (S.exp.needsStarch || p.needsStarch || id === 'vitc') o.push('starch');
    if (id === 'edta-hardness' || (id === 'edta-camg' && S.pi === 0)) o.push('buffer pH 10', 'EBT');
    if (id === 'edta-camg' && S.pi === 1) o.push('NaOH', 'murexide');
    if (p.needsFormol) o.push('formalin');
    return o.slice(0, 3);
  }

  // ------------------------------------------------------------ rendering of the bench
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 760, h = Math.round(w * (w < 560 ? 0.95 : 0.62));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    return { w, h, dpr };
  }
  const rgbStr = (c, a) => { const r = hexRgb(c); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + (a == null ? 1 : a) + ')'; };
  const rrect = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  const font = (px, wt) => (wt || '') + ' ' + Math.round(px) + 'px Hanken Grotesk, system-ui, sans-serif';

  function layout(w, h) {
    const G = GEO, narrow = w < 560;
    G.w = w; G.h = h; G.narrow = narrow;
    G.benchY = h * 0.91;
    G.baseTh = Math.max(5, h * 0.022);                       // cast-iron base of the retort stand
    G.tileTh = Math.max(3, h * 0.011);                       // white glazed tile
    G.bx = w * (narrow ? 0.52 : 0.5);
    G.bw = clamp(w * 0.03, 11, 24);                          // burette bore
    G.baseY = G.benchY - G.baseTh - G.tileTh;                // the flask stands on the tile
    G.fh = h * (narrow ? 0.27 : 0.3); G.fw = G.fh * 0.62; G.neckW = G.fw * 0.36; G.neckL = G.fh * 0.25;
    G.tipY = G.baseY - G.fh + G.neckL * 0.55;                // the jet reaches about 1 cm into the neck
    G.scY = G.tipY - h * 0.07;                               // stopcock
    G.z50 = G.scY - h * 0.045; G.z0 = h * 0.085; G.top = h * 0.03;
    G.rodX = G.bx + Math.max(G.fw * 0.85, w * 0.12);
    G.rodW = Math.max(4, w * 0.008);
    G.clampY = G.z0 + (G.z50 - G.z0) * 0.05;
    G.plateL = G.bx - G.fw * 1.05; G.plateR = G.rodX + Math.max(14, w * 0.035);
    // magnetic stirrer + beaker (meter titrations)
    G.stH = Math.max(14, h * 0.065); G.stY = G.benchY - G.baseTh - G.stH;
    G.bkH = G.stY - G.tipY - 5; G.bkW = G.bkH * 0.82;
    // burner, tripod and gauze to the left (KMnO₄ / oxalate)
    G.hx = G.bx - Math.max(w * 0.27, G.fw * 1.9); G.gY = G.benchY - h * 0.12;
    // magnifier for the reading
    G.lr = Math.min(w * 0.1, h * 0.14); G.lx = 10 + G.lr; G.ly = 10 + G.lr + (narrow ? 0 : h * 0.02);
  }

  function drawBench(G) {
    const { w, h } = G, y = G.benchY;
    const bg = g.createLinearGradient(0, y, 0, h);
    bg.addColorStop(0, TH.pick('#3a2656', '#d6cfe2')); bg.addColorStop(1, TH.pick('#24163a', '#c3bad3'));
    g.fillStyle = bg; g.fillRect(0, y, w, h - y);
    g.fillStyle = TH.hi(TH.light ? 0.7 : 0.12); g.fillRect(0, y, w, 1.5);
  }
  function drawStand(G) {
    // heavy base plate, rod, boss head and a burette clamp with rubber-lined jaws
    const y = G.benchY - G.baseTh;
    const pg = g.createLinearGradient(0, y, 0, G.benchY); pg.addColorStop(0, TH.pick('#5b4a78', '#9b94ab')); pg.addColorStop(1, TH.pick('#2f2244', '#6f6880'));
    g.fillStyle = pg; rrect(G.plateL, y, G.plateR - G.plateL, G.baseTh, 2); g.fill();
    const rg = g.createLinearGradient(G.rodX - G.rodW / 2, 0, G.rodX + G.rodW / 2, 0);
    rg.addColorStop(0, TH.pick('#8f86a6', '#8b8598')); rg.addColorStop(0.45, TH.pick('#e6e0f2', '#f3f1f7')); rg.addColorStop(1, TH.pick('#6b6284', '#6f6a7e'));
    g.fillStyle = rg; g.fillRect(G.rodX - G.rodW / 2, G.top - 4, G.rodW, y - G.top + 4);
  }
  function drawClamp(G, y, toX, jawH) {
    const bh = Math.max(8, G.bw * 0.75), arm = Math.max(3, G.bw * 0.22);
    g.fillStyle = TH.stand; rrect(G.rodX - bh * 0.6, y - bh / 2, bh * 1.2, bh, 2); g.fill();                 // boss head
    g.fillStyle = TH.metal; g.beginPath(); g.arc(G.rodX + bh * 0.75, y, bh * 0.22, 0, TAU); g.fill();       // thumbscrew
    g.fillStyle = TH.pick('#9d93b5', '#8d879a'); g.fillRect(toX, y - arm / 2, G.rodX - bh * 0.6 - toX, arm);
    return { arm, bh, jawH };
  }

  // ---- burette
  function drawBurette(G, tcol) {
    const bx = G.bx, bw = G.bw, x0 = bx - bw / 2, x1 = bx + bw / 2, sw = Math.max(3.4, bw * 0.34), sr = Math.max(4.5, bw * 0.42);
    const tap = G.z50 + (G.scY - sr - G.z50) * 0.55, jetY = G.scY + sr;
    const lev = G.z0 + (G.z50 - G.z0) * (S.Vd / 50), mh = bw * 0.16;
    G.lev = lev;
    const liq = tcol ? rgbStr(tcol, 0.9) : TH.pick('rgba(190,225,250,.32)', 'rgba(110,160,205,.28)');
    const glass = TH.tint(TH.light ? 0.06 : 0.07);
    // glass body
    g.fillStyle = glass; g.fillRect(x0, G.top, bw, G.z50 - G.top);
    g.beginPath(); g.moveTo(x0, G.z50); g.lineTo(bx - sw / 2, tap); g.lineTo(bx - sw / 2, G.scY); g.lineTo(bx + sw / 2, G.scY); g.lineTo(bx + sw / 2, tap); g.lineTo(x1, G.z50); g.fill();
    // liquid: column with a concave meniscus, the taper, the stem and the jet (the jet is filled: no air bubble)
    g.fillStyle = liq;
    g.beginPath(); g.moveTo(x0 + 1.5, lev - mh); g.quadraticCurveTo(bx, lev + mh, x1 - 1.5, lev - mh); g.lineTo(x1 - 1.5, G.z50); g.lineTo(bx + sw / 2 - 1, tap); g.lineTo(bx + sw / 2 - 1, G.scY); g.lineTo(bx - sw / 2 + 1, G.scY); g.lineTo(bx - sw / 2 + 1, tap); g.lineTo(x0 + 1.5, G.z50); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(bx - sw / 2 + 1, jetY); g.lineTo(bx - 0.9, G.tipY); g.lineTo(bx + 0.9, G.tipY); g.lineTo(bx + sw / 2 - 1, jetY); g.fill();
    // the meniscus shows as a dark curved band
    g.strokeStyle = tcol ? rgbStr(C.absAdd(tcol, tcol, 0.6), 0.95) : TH.pick('rgba(255,255,255,.75)', 'rgba(40,70,110,.75)'); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x0 + 1.5, lev - mh); g.quadraticCurveTo(bx, lev + mh, x1 - 1.5, lev - mh); g.stroke();
    // graduations: 0 at the top, every 1 mL, longer every 5 mL, rings every 10 mL
    const pxml = (G.z50 - G.z0) / 50, every = pxml * 5 > 15 ? 5 : 10, fs = clamp(G.w * 0.0135, 8, 11);
    g.strokeStyle = TH.line(0.7); g.lineWidth = 0.9; g.fillStyle = TH.text(0.8); g.font = font(fs, '600'); g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let v = 0; v <= 50; v++) {
      const y = G.z0 + pxml * v, ten = v % 10 === 0, five = v % 5 === 0;
      if (pxml < 2.2 && !five) continue;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(ten ? x1 : x0 + bw * (five ? 0.62 : 0.34), y); g.stroke();
      if (v % every === 0) g.fillText(String(v), x0 - 3, y);
    }
    g.font = font(fs * 0.85); g.textAlign = 'center'; g.fillText('mL', bx, G.top + (G.z0 - G.top) * 0.42);
    g.textBaseline = 'alphabetic';
    // outline and a highlight down the left side of the glass
    g.strokeStyle = TH.line(0.55); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x0, G.top); g.lineTo(x0, G.z50); g.lineTo(bx - sw / 2, tap); g.lineTo(bx - sw / 2, G.scY - sr); g.moveTo(x1, G.top); g.lineTo(x1, G.z50); g.lineTo(bx + sw / 2, tap); g.lineTo(bx + sw / 2, G.scY - sr); g.stroke();
    g.beginPath(); g.moveTo(bx - sw / 2, jetY); g.lineTo(bx - 1.2, G.tipY); g.lineTo(bx + 1.2, G.tipY); g.lineTo(bx + sw / 2, jetY); g.stroke();
    g.beginPath(); g.ellipse(bx, G.top, bw / 2 + 1, Math.max(1.5, bw * 0.12), 0, 0, TAU); g.stroke();
    g.fillStyle = TH.hi(TH.light ? 0.5 : 0.18); g.fillRect(x0 + bw * 0.14, G.top + 4, Math.max(1.5, bw * 0.12), G.z50 - G.top - 8);
    // PTFE stopcock: the key is seen end-on; its handle lies across the jet when closed and turns in line with it to open
    g.fillStyle = TH.pick('#e9e6f0', '#f7f6fa'); g.strokeStyle = TH.line(0.6); g.lineWidth = 1;
    g.beginPath(); g.arc(bx, G.scY, sr, 0, TAU); g.fill(); g.stroke();
    g.save(); g.translate(bx, G.scY); g.rotate(S.cock);
    g.fillStyle = S.cock > 0.15 ? liq : TH.pick('#bdb6cc', '#c9c4d4'); g.fillRect(-sr * 0.8, -Math.max(1, sr * 0.2), sr * 1.6, Math.max(2, sr * 0.4));   // bore
    const hl = bw * 1.7, hw2 = Math.max(4, bw * 0.34);
    g.fillStyle = TH.pick('#f1eef7', '#ffffff'); g.strokeStyle = TH.line(0.6);
    rrect(-sr - hl, -hw2 / 2, hl, hw2, hw2 / 2); g.fill(); g.stroke();
    g.fillStyle = TH.pick('#cfc8dc', '#d9d5e1'); rrect(-sr - hl, -hw2 / 2, hl * 0.32, hw2, hw2 / 2); g.fill();
    g.restore();
  }

  // ---- magnifier: the scale around the meniscus, read with the eye level with it
  function drawLoupe(G, tcol) {
    const r = G.lr, cx = G.lx, cy = G.ly, span = 2.2, pxml = (2 * r) / span, v = S.Vd, dark = !!(tcol && DARK_TITRANT[tcol]);
    const tw = r * 0.95, tx0 = cx - tw * 0.2, tx1 = tx0 + tw, mh = r * 0.2;
    // eye level: an eye beside the meniscus and a dashed sight line
    const ex = G.bx - G.bw / 2 - Math.max(30, G.w * 0.065), ey = G.lev - (dark ? G.bw * 0.16 : 0);
    g.strokeStyle = TH.line(0.45); g.setLineDash([3, 3]); g.beginPath(); g.moveTo(ex + 8, ey); g.lineTo(G.bx + G.bw / 2 + 4, ey); g.stroke(); g.setLineDash([]);
    g.fillStyle = TH.text(0.85); g.beginPath(); g.moveTo(ex - 8, ey); g.quadraticCurveTo(ex, ey - 7, ex + 8, ey); g.quadraticCurveTo(ex, ey + 7, ex - 8, ey); g.fill();
    g.fillStyle = TH.pick('#1a0f2c', '#ffffff'); g.beginPath(); g.arc(ex + 1, ey, 2.6, 0, TAU); g.fill();
    // leader from the lens to the meniscus
    g.strokeStyle = TH.line(0.25); g.lineWidth = 1; g.beginPath(); g.moveTo(cx + r * 0.95, cy + r * 0.3); g.lineTo(G.bx - G.bw / 2 - 2, G.lev); g.stroke();
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
    g.fillStyle = TH.pick('#1c1030', '#fbfaff'); g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    g.fillStyle = TH.tint(0.08); g.fillRect(tx0, cy - r, tw, 2 * r);
    const liq = tcol ? rgbStr(tcol, dark ? 0.97 : 0.85) : TH.pick('rgba(190,225,250,.35)', 'rgba(110,160,205,.3)');
    // normally the bottom of the meniscus is on the reading; for a dark solution the top edge is read instead
    const yb = dark ? cy + mh : cy;
    g.fillStyle = liq; g.beginPath(); g.moveTo(tx0, yb - mh); g.quadraticCurveTo(tx0 + tw / 2, yb + mh, tx1, yb - mh); g.lineTo(tx1, cy + r); g.lineTo(tx0, cy + r); g.fill();
    g.strokeStyle = tcol ? rgbStr(C.absAdd(tcol, tcol, 0.6)) : TH.pick('rgba(255,255,255,.8)', 'rgba(40,70,110,.8)'); g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx0, yb - mh); g.quadraticCurveTo(tx0 + tw / 2, yb + mh, tx1, yb - mh); g.stroke();
    const fs = clamp(r * 0.2, 8, 13);
    g.strokeStyle = TH.line(0.85); g.fillStyle = TH.text(0.95); g.font = font(fs, '700'); g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let k = Math.floor((v - span / 2) * 10); k <= Math.ceil((v + span / 2) * 10); k++) {
      if (k < 0 || k > 500) continue;
      const y = cy + (k / 10 - v) * pxml, whole = k % 10 === 0, half = k % 5 === 0;
      g.beginPath(); g.moveTo(tx0, y); g.lineTo(tx0 + tw * (whole ? 0.55 : half ? 0.38 : 0.22), y); g.stroke();
      if (whole) g.fillText(String(k / 10), tx0 - 4, y);
    }
    g.strokeStyle = TH.pick('rgba(255,120,150,.9)', 'rgba(200,30,70,.85)'); g.setLineDash([4, 3]); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.stroke(); g.setLineDash([]);
    g.restore();
    g.strokeStyle = TH.metal; g.lineWidth = Math.max(2.5, r * 0.07); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.lineWidth = 1;
    g.fillStyle = TH.text(0.7); g.font = font(clamp(r * 0.17, 8, 11.5), '600'); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(dark ? 'dark: read the top edge' : 'read the bottom of the', cx, cy + r + fs + 3);
    g.fillText(dark ? 'of the meniscus' : 'meniscus at eye level', cx, cy + r + fs * 2 + 4);
  }

  // ---- conical flask (local coordinates: origin at the centre of the base, y up is negative)
  function flaskPath(G) {
    const R = G.fw / 2, r = G.neckW / 2, sh = -(G.fh - G.neckL), top = -G.fh, cr = R * 0.2;
    g.beginPath();
    g.moveTo(-r, top); g.lineTo(-r, sh + G.neckL * 0.05);
    g.quadraticCurveTo(-r, sh + G.neckL * 0.25, -r - (R - r) * 0.1, sh + (G.fh - G.neckL) * 0.1);
    g.lineTo(-R + cr * 0.35, -cr); g.quadraticCurveTo(-R, 0, -R + cr, 0);
    g.lineTo(R - cr, 0); g.quadraticCurveTo(R, 0, R - cr * 0.35, -cr);
    g.lineTo(r + (R - r) * 0.1, sh + (G.fh - G.neckL) * 0.1);
    g.quadraticCurveTo(r, sh + G.neckL * 0.25, r, sh + G.neckL * 0.05); g.lineTo(r, top);
  }
  const flaskHalfW = (G, y) => { const R = G.fw / 2, r = G.neckW / 2, H = G.fh - G.neckL; return y >= H ? r : R - (R - r) * (y / H); };
  // conductometric / potentiometric cell: a tall-form beaker with a pouring lip
  function beakerPath(G) {
    const W = G.bkW / 2, H = G.bkH, rr = W * 0.12;
    g.beginPath(); g.moveTo(-W - 3, -H); g.lineTo(-W, -H + 3); g.lineTo(-W, -rr); g.quadraticCurveTo(-W, 0, -W + rr, 0); g.lineTo(W - rr, 0); g.quadraticCurveTo(W, 0, W, -rr); g.lineTo(W, -H);
  }

  // the liquid in a vessel: body with depth shading, a tilted surface with a small vortex, the colour flashes and ripples
  function drawLiquid(G, V, col) {
    const yl = V.yl, hw = V.hw(yl), tilt = V.tilt, ry = Math.max(1.4, hw * 0.13), spin = V.spin, k = V.vortex;
    const alpha = col === WATER ? TH.pick(0.42, 0.5) : 0.9;
    g.save(); V.path(G); g.closePath(); g.clip();
    g.save(); g.translate(0, -yl); g.rotate(tilt);
    const lg = g.createLinearGradient(0, 0, 0, yl + 4);
    lg.addColorStop(0, rgbStr(col, alpha * 0.9)); lg.addColorStop(1, rgbStr(C.absAdd(col, col, 0.45), Math.min(1, alpha + 0.05)));
    g.fillStyle = lg; g.fillRect(-G.w, 0, G.w * 2, G.h);
    // colour flash where the titrant lands, dragged round by the swirl and spreading as it fades
    S.blooms.forEach((b) => {
      const f = b.age / b.life, a0 = Math.asin(clamp(b.x / (hw * 0.9), -1, 1));
      for (let j = 0; j < 4; j++) {
        const ang = a0 + (b.age - j * 0.07) * spin, px = Math.sin(ang) * hw * (0.25 + 0.5 * f), py = ry * 0.6 + f * yl * 0.5 + Math.cos(ang) * ry * 0.5;
        const rad = hw * (0.1 + 0.45 * f) * (1 - j * 0.15), al = 0.85 * Math.pow(1 - f, 1.2) * (1 - j * 0.22);
        const rg = g.createRadialGradient(px, py, 0.5, px, py, rad);
        rg.addColorStop(0, rgbStr(b.col, al)); rg.addColorStop(1, rgbStr(b.col, 0));
        g.fillStyle = rg; g.beginPath(); g.ellipse(px, py, rad * 1.5, rad * 0.7, 0, 0, TAU); g.fill();
      }
    });
    // surface seen slightly from above, with a little vortex while it is swirled or stirred
    g.fillStyle = rgbStr(C.absMix(col, '#ffffff', 0.35), Math.min(1, alpha * 0.85));
    g.beginPath(); g.ellipse(0, 0, hw + 2, ry, 0, 0, TAU); g.fill();
    if (k > 0.03) {
      const vx = Math.sin(spin * S.t * 0.15) * hw * 0.06 * k;
      const vw = hw * 0.32 * k, vd = Math.min(yl * 0.45, hw * 0.55) * k;
      g.fillStyle = rgbStr(C.absMix(col, '#ffffff', 0.15), Math.min(1, alpha * 0.9)); g.beginPath(); g.moveTo(vx - vw, 0); g.quadraticCurveTo(vx - vw * 0.15, vd * 0.2, vx, vd); g.quadraticCurveTo(vx + vw * 0.15, vd * 0.2, vx + vw, 0); g.closePath(); g.fill();
      g.strokeStyle = TH.hi(0.5 * k); g.beginPath(); g.moveTo(vx - vw, 0); g.quadraticCurveTo(vx - vw * 0.15, vd * 0.2, vx, vd); g.stroke();
      g.fillStyle = rgbStr(C.absAdd(col, col, 0.5), Math.min(1, alpha * 0.8)); g.beginPath(); g.ellipse(vx, 0, vw, ry * 0.55 * k, 0, 0, TAU); g.fill();
      g.strokeStyle = TH.hi(0.45 * k); g.lineWidth = 1;
      for (let j = 0; j < 2; j++) { const a = S.t * spin + j * Math.PI; g.beginPath(); g.ellipse(vx, 0, hw * (0.45 + 0.2 * j), ry * (0.65 + 0.2 * j), 0, a, a + 1.6); g.stroke(); }
    }
    g.strokeStyle = TH.line(0.6);
    S.ripples.forEach((rp) => { g.globalAlpha = Math.max(0, rp.a); g.beginPath(); g.ellipse(rp.x, 0, Math.min(rp.r, hw), Math.min(rp.r, hw) * 0.22, 0, 0, TAU); g.stroke(); });
    g.globalAlpha = 1;
    g.restore(); g.restore();
  }
  function drawGlass(G, path) {
    g.fillStyle = TH.tint(TH.light ? 0.05 : 0.06); path(G); g.closePath(); g.fill();
    g.strokeStyle = TH.line(0.6); g.lineWidth = 1.6; path(G); g.stroke(); g.lineWidth = 1;
  }
  function flaskDetails(G) {
    const r = G.neckW / 2, top = -G.fh, R = G.fw / 2, H = G.fh - G.neckL;
    g.strokeStyle = TH.line(0.6); g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, top, r + 1.5, Math.max(1.3, r * 0.18), 0, 0, TAU); g.stroke(); g.lineWidth = 1;
    // highlight on the glass and the white enamel volume marks
    g.strokeStyle = TH.hi(TH.light ? 0.7 : 0.28); g.lineWidth = Math.max(1.5, G.fw * 0.03);
    g.beginPath(); g.moveTo(-R * 0.72, -H * 0.12); g.lineTo(-r - (R - r) * 0.25, -H * 0.8); g.stroke(); g.lineWidth = 1;
    g.strokeStyle = TH.pick('rgba(255,255,255,.55)', 'rgba(255,255,255,.95)'); g.fillStyle = g.strokeStyle;
    [0.3, 0.52, 0.72].forEach((f) => { const hw = flaskHalfW(G, f * H); g.beginPath(); g.moveTo(hw * 0.35, -f * H); g.lineTo(hw * 0.62, -f * H); g.stroke(); });
    g.fillStyle = TH.pick('rgba(255,255,255,.25)', 'rgba(255,255,255,.85)'); rrect(-R * 0.3, -H * 0.5, R * 0.42, H * 0.12, 2); g.fill();
  }
  function drawThermometer(G, yl) {
    // a glass thermometer leaning in the neck, its bulb in the hot liquid
    const top = -G.fh, r = G.neckW / 2, x1 = -r * 0.35, y1 = top - G.fh * 0.2, x2 = -G.fw * 0.2, y2 = -Math.max(4, yl * 0.45);
    const len = Math.hypot(x2 - x1, y2 - y1), tw = Math.max(2.6, G.fw * 0.045);
    g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
    g.fillStyle = TH.pick('rgba(255,255,255,.16)', 'rgba(255,255,255,.85)'); g.strokeStyle = TH.line(0.55); rrect(-tw / 2, 0, tw, len, tw / 2); g.fill(); g.stroke();
    const t = S.temp == null ? 25 : S.temp, col = clamp((t - 0) / 110, 0, 1);
    g.fillStyle = '#d32f2f'; g.fillRect(-tw * 0.18, len * (1 - 0.15 - col * 0.8), tw * 0.36, len * (0.15 + col * 0.8));
    g.beginPath(); g.arc(0, len, tw * 0.62, 0, TAU); g.fill();
    g.restore();
    g.fillStyle = TH.text(0.9); g.font = font(clamp(G.w * 0.016, 9, 12), '700'); g.textAlign = 'right';
    g.fillText(Math.round(t) + ' °C', x1 - tw - 2, y1 + 4);
  }
  function drawSteam(x, y, G, k) {
    for (let i = 0; i < 3; i++) {
      const p = (S.t * 0.45 + i / 3) % 1, a = 0.28 * (1 - p) * k;
      g.fillStyle = TH.pick('rgba(255,255,255,' + a.toFixed(3) + ')', 'rgba(120,115,145,' + (a * 0.8).toFixed(3) + ')');
      g.beginPath(); g.ellipse(x + Math.sin(S.t * 1.7 + i * 2.1) * G.neckW * 0.5 * p, y - p * G.h * 0.12, G.neckW * (0.25 + 0.5 * p), G.neckW * (0.18 + 0.3 * p), 0, 0, TAU); g.fill();
    }
  }
  function drawTile(G) {
    const tw = G.fw * 1.55, x = G.bx - tw / 2, y = G.baseY;
    g.fillStyle = '#f4f3f1'; g.fillRect(x, y, tw, G.tileTh);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + G.tileTh - 1, tw, 1);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x, y, tw, 1);
  }
  // Bunsen burner, tripod and wire gauze
  function drawBurner(G, on) {
    const x = G.hx, gw = G.fw * 1.25, gy = G.gY, legH = G.benchY - gy;
    g.strokeStyle = TH.pick('#9a91b2', '#6f6880'); g.lineWidth = Math.max(2, G.w * 0.004);
    g.beginPath(); g.moveTo(x - gw * 0.42, gy); g.lineTo(x - gw * 0.55, G.benchY); g.moveTo(x + gw * 0.42, gy); g.lineTo(x + gw * 0.55, G.benchY); g.moveTo(x, gy); g.lineTo(x + gw * 0.08, G.benchY - legH * 0.05); g.stroke();
    g.lineWidth = Math.max(2.5, G.h * 0.008); g.beginPath(); g.moveTo(x - gw * 0.48, gy); g.lineTo(x + gw * 0.48, gy); g.stroke(); g.lineWidth = 1;
    // gauze: wire mesh with a ceramic centre
    g.strokeStyle = TH.pick('rgba(220,210,240,.7)', 'rgba(80,75,95,.8)'); g.beginPath(); g.moveTo(x - gw * 0.5, gy - 2); g.lineTo(x + gw * 0.5, gy - 2); g.stroke();
    g.fillStyle = TH.pick('#d9d3e3', '#efece8'); g.fillRect(x - gw * 0.2, gy - 3.5, gw * 0.4, 2.5);
    // burner: base, barrel with air hole collar, rubber tube
    const bh = legH * 0.62, bwid = Math.max(6, G.fw * 0.13);
    g.fillStyle = TH.pick('#8d84a6', '#7c768a'); rrect(x - bwid * 1.8, G.benchY - bwid * 0.7, bwid * 3.6, bwid * 0.7, 2); g.fill();
    g.fillStyle = TH.metal; g.fillRect(x - bwid / 2, G.benchY - bh, bwid, bh - bwid * 0.5);
    g.fillStyle = TH.stand; g.fillRect(x - bwid * 0.7, G.benchY - bh * 0.35, bwid * 1.4, bwid * 0.8);
    g.strokeStyle = TH.pick('#c0503c', '#b5462f'); g.lineWidth = Math.max(2, bwid * 0.4); g.beginPath(); g.moveTo(x - bwid * 1.8, G.benchY - bwid * 0.4); g.quadraticCurveTo(x - gw, G.benchY - 2, x - gw * 1.3, G.benchY - 1); g.stroke(); g.lineWidth = 1;
    if (on) {   // a roaring blue flame with a pale inner cone
      const fy = G.benchY - bh, fh2 = (fy - gy) * (0.92 + Math.sin(S.t * 23) * 0.04);
      const fg = g.createLinearGradient(0, fy, 0, fy - fh2); fg.addColorStop(0, 'rgba(90,140,255,.85)'); fg.addColorStop(1, 'rgba(150,110,255,.25)');
      g.fillStyle = fg; g.beginPath(); g.moveTo(x - bwid * 0.6, fy); g.quadraticCurveTo(x - bwid * 0.9, fy - fh2 * 0.6, x + Math.sin(S.t * 17) * 1.5, fy - fh2); g.quadraticCurveTo(x + bwid * 0.9, fy - fh2 * 0.6, x + bwid * 0.6, fy); g.fill();
      g.fillStyle = 'rgba(170,230,255,.8)'; g.beginPath(); g.moveTo(x - bwid * 0.35, fy); g.quadraticCurveTo(x, fy - fh2 * 0.75, x + bwid * 0.35, fy); g.fill();
    }
  }
  function drawStirrer(G, on) {
    const W = G.bkW * 1.45, x = G.bx - W / 2, y = G.stY;
    const sg = g.createLinearGradient(0, y, 0, y + G.stH); sg.addColorStop(0, TH.pick('#e7e3ee', '#f8f7fb')); sg.addColorStop(1, TH.pick('#b3abc4', '#d2cdda'));
    g.fillStyle = sg; rrect(x, y, W, G.stH, 4); g.fill(); g.strokeStyle = TH.line(0.35); g.stroke();
    g.fillStyle = TH.pick('#cfc9da', '#e2dfe8'); g.fillRect(x + W * 0.06, y - 2, W * 0.88, 3);
    g.fillStyle = '#3a3548'; [0.22, 0.78].forEach((f) => { g.beginPath(); g.arc(x + W * f, y + G.stH * 0.55, G.stH * 0.22, 0, TAU); g.fill(); });
    g.fillStyle = on ? '#35d07f' : '#555'; g.beginPath(); g.arc(x + W * 0.5, y + G.stH * 0.55, Math.max(1.8, G.stH * 0.08), 0, TAU); g.fill();
  }
  function drawStirBar(G) {
    // PTFE bar spinning on the bottom: from the side it looks longer and shorter as it turns
    const L = G.bkW * 0.5, th = Math.max(3.5, G.bkW * 0.085), a = S.bar, len = Math.max(th, Math.abs(Math.cos(a)) * L);
    g.fillStyle = '#f5f5f7'; g.strokeStyle = 'rgba(0,0,0,.25)'; rrect(-len / 2, -th - 1.5, len, th, th / 2); g.fill(); g.stroke();
  }
  function drawMeter(G, kind, st) {
    const mw = Math.min(G.w - G.rodX - 16, Math.max(96, G.w * 0.24)), mh = Math.max(46, Math.min(G.h * 0.2, mw * 0.62)), x = G.w - mw - 8, y = G.benchY - mh;
    const bgm = g.createLinearGradient(0, y, 0, y + mh); bgm.addColorStop(0, TH.pick('#e9e6ef', '#fbfbfd')); bgm.addColorStop(1, TH.pick('#b9b2c9', '#d6d2de'));
    g.fillStyle = bgm; rrect(x, y, mw, mh, 6); g.fill(); g.strokeStyle = TH.line(0.35); g.stroke();
    const dx = x + mw * 0.08, dy = y + mh * 0.12, dw = mw * 0.84, dh = mh * 0.46;
    g.fillStyle = '#0f1d17'; rrect(dx, dy, dw, dh, 3); g.fill();
    const val = kind === 'cond' ? st.kappa.toFixed(2) : kind === 'pot' ? st.E.toFixed(3) : st.pH.toFixed(2), unit = kind === 'cond' ? 'mS/cm' : kind === 'pot' ? 'V' : 'pH';
    g.font = font(dh * 0.28, '700'); const uw = g.measureText(unit).width;
    g.fillStyle = '#7cf0b4'; g.textAlign = 'left'; g.fillText(unit, dx + dw - uw - 5, dy + dh * 0.74);
    let fsv = dh * 0.62; g.font = '700 ' + Math.round(fsv) + 'px ui-monospace, Menlo, monospace';
    const vw = g.measureText(val).width, room = dw - uw - 14; if (vw > room) { fsv *= room / vw; g.font = '700 ' + Math.round(fsv) + 'px ui-monospace, Menlo, monospace'; }
    g.textAlign = 'right'; g.fillText(val, dx + dw - uw - 9, dy + dh * 0.76);
    g.fillStyle = '#4b4560'; g.textAlign = 'center'; g.font = font(clamp(mh * 0.14, 7.5, 11), '700');
    g.fillText(kind === 'cond' ? 'conductivity meter' : kind === 'pot' ? 'mV meter (vs SCE)' : 'pH meter', x + mw / 2, y + mh * 0.78);
    g.fillStyle = '#6a6380'; [0.2, 0.8].forEach((f) => { g.beginPath(); g.arc(x + mw * f, y + mh * 0.9, Math.max(2, mh * 0.045), 0, TAU); g.fill(); });
    return { x, y: y + mh * 0.3 };
  }
  // electrodes hang from a second clamp on the rod; each is drawn in world coordinates
  function electrode(x, yTop, yBot, type) {
    const ew = Math.max(5, GEO.bkW * 0.11);
    if (type === 'cond') {   /* dip cell: glass tube, open bell with two platinised platinum plates */
      g.fillStyle = TH.pick('rgba(225,235,255,.3)', 'rgba(255,255,255,.8)'); g.strokeStyle = TH.line(0.8);
      g.fillRect(x - ew / 2, yTop, ew, yBot - yTop - ew * 1.6); g.strokeRect(x - ew / 2, yTop, ew, yBot - yTop - ew * 1.6);
      g.beginPath(); g.rect(x - ew, yBot - ew * 1.8, ew * 2, ew * 1.8); g.fill(); g.stroke();
      g.fillStyle = '#2b2b2b'; g.fillRect(x - ew * 0.65, yBot - ew * 1.4, ew * 0.18, ew * 1.2); g.fillRect(x + ew * 0.47, yBot - ew * 1.4, ew * 0.18, ew * 1.2);
    } else if (type === 'ph') {   /* combination glass electrode with a thin glass bulb */
      g.fillStyle = TH.pick('rgba(225,235,255,.3)', 'rgba(255,255,255,.8)'); g.strokeStyle = TH.line(0.8);
      g.fillRect(x - ew / 2, yTop, ew, yBot - yTop - ew * 0.5); g.strokeRect(x - ew / 2, yTop, ew, yBot - yTop - ew * 0.5);
      g.beginPath(); g.arc(x, yBot - ew * 0.5, ew * 0.55, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = '#9a9aa5'; g.beginPath(); g.moveTo(x, yTop + 4); g.lineTo(x, yBot - ew * 0.5); g.stroke();
    } else if (type === 'sce') {   /* calomel reference: Hg / Hg₂Cl₂ paste in an inner tube, saturated KCl with crystals, porous frit */
      g.fillStyle = TH.pick('rgba(225,235,255,.3)', 'rgba(255,255,255,.8)'); g.strokeStyle = TH.line(0.8);
      g.fillRect(x - ew / 2, yTop, ew, yBot - yTop); g.strokeRect(x - ew / 2, yTop, ew, yBot - yTop);
      g.fillStyle = '#b9b9c2'; g.fillRect(x - ew * 0.15, yTop + (yBot - yTop) * 0.25, ew * 0.3, (yBot - yTop) * 0.3);
      g.fillStyle = '#eeeeee'; g.fillRect(x - ew * 0.15, yTop + (yBot - yTop) * 0.55, ew * 0.3, (yBot - yTop) * 0.1);
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) g.fillRect(x - ew * 0.35 + i * ew * 0.18, yBot - ew * 0.9, 2, 2);
      g.fillStyle = '#c9b79a'; g.fillRect(x - ew * 0.15, yBot - 2, ew * 0.3, 3);
    } else {   /* platinum or silver indicator electrode: glass stem and a bright metal tip */
      g.fillStyle = TH.pick('rgba(225,235,255,.3)', 'rgba(255,255,255,.8)'); g.strokeStyle = TH.line(0.8);
      g.fillRect(x - ew * 0.35, yTop, ew * 0.7, yBot - yTop - ew); g.strokeRect(x - ew * 0.35, yTop, ew * 0.7, yBot - yTop - ew);
      g.fillStyle = type === 'ag' ? '#d8dbe2' : '#c5c8cf'; g.fillRect(x - (type === 'ag' ? 1.5 : ew * 0.3), yBot - ew, type === 'ag' ? 3 : ew * 0.6, ew);
    }
    g.fillStyle = '#2f2b3a'; g.fillRect(x - ew * 0.45, yTop - 5, ew * 0.9, 6);   // cap
  }
  function cable(x1, y1, x2, y2) {
    g.strokeStyle = TH.pick('#9d93b5', '#3d384a'); g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x1, y1); g.bezierCurveTo(x1, Math.min(y1, y2) - GEO.h * 0.1, x2 - GEO.w * 0.06, y2 - GEO.h * 0.08, x2, y2); g.stroke(); g.lineWidth = 1;
  }
  function drawBottles(G, labels) {
    // reagent bottles at the back of the bench: wash bottle and labelled dropper bottles
    const x0 = G.rodX + Math.max(14, G.w * 0.04), room = G.w - x0 - 8;
    if (room < 50) return;
    const bh = Math.min(G.h * 0.13, room * 0.5), bw = bh * 0.55, y = G.benchY;
    // wash bottle (distilled water)
    const wx = x0 + bw * 0.6;
    g.fillStyle = TH.pick('rgba(255,255,255,.22)', 'rgba(255,255,255,.85)'); g.strokeStyle = TH.line(0.45);
    rrect(wx - bw * 0.55, y - bh, bw * 1.1, bh, bw * 0.3); g.fill(); g.stroke();
    g.fillStyle = 'rgba(190,225,250,.35)'; rrect(wx - bw * 0.5, y - bh * 0.6, bw, bh * 0.6, bw * 0.25); g.fill();
    g.strokeStyle = TH.line(0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(wx, y - bh); g.lineTo(wx, y - bh * 1.18); g.quadraticCurveTo(wx, y - bh * 1.3, wx - bw * 0.7, y - bh * 1.22); g.stroke(); g.lineWidth = 1;
    let x = wx + bw * 1.2;
    const fs = clamp(G.w * 0.0125, 7.5, 10.5);
    labels.forEach((lab) => {
      const w2 = Math.max(bw * 0.8, Math.min(bh * 0.8, room * 0.25));
      if (x + w2 > G.w - 6) return;
      g.fillStyle = TH.pick('#6b4a2a', '#8a5a2b'); rrect(x, y - bh * 0.72, w2, bh * 0.72, 3); g.fill();         // amber glass
      g.fillStyle = '#2f2b3a'; g.fillRect(x + w2 * 0.3, y - bh * 0.86, w2 * 0.4, bh * 0.14);
      g.fillStyle = '#f4efe3'; g.fillRect(x + 1.5, y - bh * 0.5, w2 - 3, bh * 0.28);
      g.save(); g.translate(x + w2 / 2, y - bh * 0.36); g.fillStyle = '#2b2238'; g.font = font(fs, '700'); g.textAlign = 'center'; g.textBaseline = 'middle';
      let words = lab.split(' '); const tw = g.measureText(lab).width;
      if (words.length === 1 && tw > w2 - 4 && lab.length > 9) { const k = Math.ceil(lab.length / 2); words = [lab.slice(0, k) + '-', lab.slice(k)]; }
      if (tw > w2 - 4 && words.length > 1) { g.font = font(fs * 0.9, '700'); const l2 = words.slice(1).join(' '), sc2 = Math.min(1, (w2 - 4) / Math.max(g.measureText(words[0]).width, g.measureText(l2).width)); g.scale(sc2, 1); g.fillText(words[0], 0, -fs * 0.5); g.fillText(l2, 0, fs * 0.5); }
      else { const sc = Math.min(1, (w2 - 4) / tw); g.scale(sc, 1); g.fillText(lab, 0, 0); }
      g.restore(); g.textBaseline = 'alphabetic';
      x += w2 + 6;
    });
  }
  // a Pasteur pipette (dropper) or a measuring cylinder bringing a reagent to the flask
  function drawReagentTool(G, a) {
    const k = a.t, tool = a.type, vx = GEO.vx, neckTop = GEO.vy - G.fh;
    const tx = vx - G.neckW * 0.12 - Math.max(5, G.neckW * 0.2), inT = 0.55, out = a.dur - 0.5;
    const f = k < inT ? ease(k / inT) : k > out ? 1 - ease((k - out) / 0.5) : 1;
    if (tool === 'dropper') {
      const len = G.fh * 0.75, ty = lerp(G.h * 0.05, neckTop - 6, f), x = lerp(G.w * 0.18, tx, f);
      const sq = k > inT && k < out ? Math.abs(Math.sin((k - inT) * 7)) : 0;
      g.fillStyle = TH.pick('rgba(255,255,255,.18)', 'rgba(255,255,255,.85)'); g.strokeStyle = TH.line(0.6);
      g.beginPath(); g.moveTo(x - 1, ty); g.lineTo(x - 3, ty - len * 0.35); g.lineTo(x - 4, ty - len * 0.8); g.lineTo(x + 4, ty - len * 0.8); g.lineTo(x + 3, ty - len * 0.35); g.lineTo(x + 1, ty); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = rgbStr(a.col, 0.9); g.fillRect(x - 2.5, ty - len * 0.5, 5, len * 0.15);
      g.fillStyle = '#c62f3b'; g.beginPath(); g.ellipse(x, ty - len * 0.92, 6 * (1 - sq * 0.35), len * 0.13, 0, 0, TAU); g.fill();   // rubber teat being squeezed
      return { x, y: ty };
    }
    // 10 mL measuring cylinder tipped to pour
    const ch = G.fh * 0.7, cw = ch * 0.22, tip = k > inT && k < out ? ease((k - inT) / 0.35) : 0, ang = 0.25 * f + 1.65 * tip;
    const px = lerp(G.w * 0.12, vx - G.neckW * 0.45, f), py = lerp(G.h * 0.1, neckTop - 5, f);
    g.save(); g.translate(px, py); g.rotate(ang);
    g.fillStyle = TH.pick('rgba(255,255,255,.18)', 'rgba(255,255,255,.85)'); g.strokeStyle = TH.line(0.6);
    g.fillRect(-cw / 2, 0, cw, ch); g.strokeRect(-cw / 2, 0, cw, ch);
    const fill = k > inT && k < out ? 1 - (k - inT) / (out - inT) : k <= inT ? 1 : 0;
    g.fillStyle = rgbStr(a.col, 0.75); if (tip > 0.4) g.fillRect(cw / 2 - 1 - (cw - 2) * 0.6 * fill, 1, (cw - 2) * 0.6 * fill, ch - 2); else g.fillRect(-cw / 2 + 1, ch * (1 - 0.55 * fill), cw - 2, ch * 0.55 * fill);
    g.restore();
    return { x: px, y: py, pouring: k > inT + 0.3 && k < out - 0.1 };
  }

  // electrodes, holder arm, cables and meter for the meter titrations. 'back' is drawn behind the burette,
  // 'mid' just before the beaker so that the liquid covers the immersed part
  function instruments(G, kind, layer) {
    const ex = G.bkW * 0.27, top = G.stY - G.bkH - G.h * 0.09, bot = G.stY - G.bkH * 0.1, agcl = S.exp.id === 'potent-agcl';
    const types = kind === 'cond' ? ['cond'] : kind === 'ph' ? ['ph'] : agcl ? ['ag', 'sce'] : ['pt', 'sce'];
    const sb = G.bkW * 0.55, sbh = G.bkH * 0.6, sy = G.benchY, refX = G.plateL - sb * 0.75;
    const xs = types.length === 1 ? [G.bx + ex] : agcl ? [G.bx + ex, refX] : [G.bx - ex, G.bx + ex];
    const ybs = types.map((t) => (t === 'sce' && agcl ? sy - sbh * 0.15 : bot));
    const tops = types.map((t) => (t === 'sce' && agcl ? sy - sbh - G.h * 0.08 : top));
    if (layer === 'back') {
      const m = drawMeter(G, kind, cur());
      const held = xs.filter((x, i) => !(agcl && i === 1));
      const armY = top - 4; g.fillStyle = TH.pick('#9d93b5', '#8d879a'); g.fillRect(Math.min(...held) - 4, armY - 2, G.rodX - Math.min(...held) + 4, 3.5);
      g.fillStyle = TH.stand; rrect(G.rodX - 5, armY - 5, 10, 9, 2); g.fill();
      types.forEach((t, i) => cable(xs[i], tops[i] - 5, m.x, m.y + i * 6));
      return;
    }
    if (agcl) {   /* the calomel electrode stands in its own beaker of saturated KCl, joined by a KNO₃–agar salt bridge so no chloride leaks in */
      g.fillStyle = TH.tint(0.06); g.strokeStyle = TH.line(0.55); g.fillRect(refX - sb / 2, sy - sbh, sb, sbh);
      const bx1 = refX + sb * 0.22, bx2 = G.bx - ex, byTop = G.stY - G.bkH - G.h * 0.035;
      g.strokeStyle = TH.pick('rgba(240,235,250,.75)', 'rgba(90,85,110,.8)'); g.lineWidth = Math.max(4, G.bkW * 0.08); g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(bx1, sy - sbh * 0.2); g.lineTo(bx1, byTop); g.lineTo(bx2, byTop); g.lineTo(bx2, G.stY - G.bkH * 0.18); g.stroke(); g.lineWidth = 1; g.lineCap = 'butt'; g.lineJoin = 'miter';
      g.fillStyle = TH.text(0.75); g.font = font(clamp(G.w * 0.012, 7.5, 10), '600'); g.textAlign = 'center'; g.fillText('KNO₃ bridge', (bx1 + bx2) / 2, byTop - 6);
    }
    types.forEach((t, i) => electrode(xs[i], tops[i], ybs[i], t));
    if (agcl) {
      g.fillStyle = TH.pick('rgba(190,225,250,.3)', 'rgba(110,160,205,.28)'); g.fillRect(refX - sb / 2 + 1, sy - sbh * 0.62, sb - 2, sbh * 0.62 - 1);
      g.strokeStyle = TH.line(0.55); g.lineWidth = 1.4; g.beginPath(); g.moveTo(refX - sb / 2, sy - sbh); g.lineTo(refX - sb / 2, sy); g.lineTo(refX + sb / 2, sy); g.lineTo(refX + sb / 2, sy - sbh); g.stroke(); g.lineWidth = 1;
    }
  }

  let lastT = 0;
  function draw(now) {
    const { w, h, dpr } = size(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dt = Math.min(0.05, lastT ? (now - lastT) / 1000 : 0.016); lastT = now; S.t += dt;
    layout(w, h); const G = GEO;
    const kind = vesselKind(), flask = kind === 'flask', p = P(), tcol = p.titrantColour, heat = needsHeat();
    G.cx = G.bx;
    // ---- motion state
    if (busy() || S.anims.length) S.lastAct = S.t;
    const swTarget = flask && !S.away && S.t - S.lastAct < 1.8 && !reduce ? 1 : 0;
    S.sw += (swTarget - S.sw) * Math.min(1, dt * 3);
    S.ph += dt * TAU * 1.4;
    S.bar += dt * TAU * (reduce ? 0.6 : 2.1);
    // heating sequence: carry the flask to the gauze, heat to about 65 °C, bring it back to the tile
    let hx = G.bx, hy = G.baseY, flame = false;
    if (S.heatT != null) {
      S.heatT += dt; const t = S.heatT, gyF = G.gY - 3.5;
      if (t < 0.9) { const f = ease(t / 0.9); hx = lerp(G.bx, G.hx, f); hy = lerp(G.baseY, gyF, f) - Math.sin(f * Math.PI) * h * 0.08; }
      else if (t < 3.6) { hx = G.hx; hy = gyF; flame = true; S.temp = lerp(S.temp == null ? 25 : S.temp, 68, Math.min(1, dt * 1.6)); }
      else if (t < 4.5) { const f = ease((t - 3.6) / 0.9); hx = lerp(G.hx, G.bx, f); hy = lerp(gyF, G.baseY, f) - Math.sin(f * Math.PI) * h * 0.08; }
      else S.heatT = null;
      if (S.temp == null) S.temp = 25;
    }
    S.away = S.heatT != null;
    if (S.temp != null && !S.away) {   /* cools slowly on the tile (minutes), quickly once the heat is switched off */
      const slow = S.opts.heat || S.exp.id === 'sap-value';
      S.temp += (25 - S.temp) * Math.min(1, dt * (slow ? 1 / 600 : 1 / 6));
      if (!S.opts.heat && S.temp < 32) S.temp = null;
    }
    // reagent tools
    if (!flask && S.anims.length) { S.anims = []; S.vis = {}; }
    if (S.anims.length) {
      const a = S.anims[0]; a.t += dt;
      if (a.type === 'dropper') { while (a.sent < a.n && a.t > 0.75 + a.sent * 0.4) { a.sent++; S.drops.push({ x: (a.px || G.bx) , y: (a.py || G.tipY) + 4, vy: 30, vol: 0, key: a.key, col: a.col, last: a.sent === a.n }); } }
      if (a.t >= a.dur) { S.anims.shift(); if (a.type === 'cylinder') { delete S.vis[a.key]; S.blooms.push({ x: -G.neckW * 0.2, col: P().state(S.Vf, visCtx()).colour || WATER, age: 0, life: 1.6 }); } }
    }
    // ---- vessel geometry and swirl
    const sw = S.sw, amp = G.neckW * 0.16 * sw, th = 0.055 * sw;
    const V = {};
    if (flask) {
      V.x = hx + (S.away ? 0 : Math.cos(S.ph) * amp); V.rot = S.away ? 0 : Math.sin(S.ph) * th;
      V.y = hy - Math.abs(Math.sin(V.rot)) * G.fw * 0.5; V.path = flaskPath; V.hw = (y) => flaskHalfW(G, y);
      const cap = (p.aliquot || 25) > 100 ? 500 : 250, vol = (p.aliquot || 25) + 10 + S.Vf;
      V.yl = (G.fh - G.neckL) * clamp(0.17 + 0.8 * vol / (cap * 1.2), 0.1, 0.7);
      V.tilt = -V.rot + Math.cos(S.ph + 0.9) * 0.06 * sw; V.spin = 2 + 5 * sw; V.vortex = sw;
    } else {
      V.x = G.bx; V.y = G.stY; V.rot = 0; V.path = beakerPath; V.hw = () => G.bkW / 2;
      const vol = kind === 'cond' ? (p.cellV || 100) + S.Vf : (p.aliquot || 25) + 50 + S.Vf;
      V.yl = G.bkH * clamp(vol / 230, 0.2, 0.85); V.tilt = 0; V.spin = reduce ? 1.5 : 5; V.vortex = reduce ? 0.3 : 0.75;
    }
    G.vx = V.x; G.vy = V.y; G.surfY = V.y - V.yl;
    physics(dt);
    // ---- colour of the contents (follows the flask with a short mixing lag)
    const target = p.state(S.Vf, visCtx()).colour || WATER;
    S.shown = S.shown ? C.absMix(S.shown, target, Math.min(1, dt * (flask ? 2 + 3 * sw : 4))) : target;

    // ---- paint, back to front
    TH.bg(g, w, h);
    drawBench(G);
    if (flask) drawBottles(G, bottleLabels());
    drawStand(G);
    if (heat) drawBurner(G, flame);
    if (flask) drawTile(G); else drawStirrer(G, true);
    if (!flask) instruments(G, kind, 'back');
    drawClamp(G, G.clampY, G.bx + G.bw / 2, G.bw);
    drawBurette(G, tcol);
    // burette clamp jaws (rubber-lined) over the glass
    g.fillStyle = TH.pick('#b55a5a', '#a54848'); const jh = Math.max(10, G.bw * 0.9);
    rrect(G.bx - G.bw / 2 - 3, G.clampY - jh / 2, 3.5, jh, 1.5); g.fill(); rrect(G.bx + G.bw / 2 - 0.5, G.clampY - jh / 2, 3.5, jh, 1.5); g.fill();
    g.fillStyle = TH.pick('#9d93b5', '#8d879a'); g.fillRect(G.bx - G.bw / 2 - 4, G.clampY - jh / 2 - 2, G.bw + 8, 2.5); g.fillRect(G.bx - G.bw / 2 - 4, G.clampY + jh / 2 - 0.5, G.bw + 8, 2.5);
    const dropCol = tcol ? rgbStr(tcol, 0.95) : TH.pick('rgba(215,238,252,.9)', 'rgba(120,170,215,.85)');
    // bead hanging at the tip, falling drops, stream
    if (S.bead > 0.05) { const r = 1.3 + S.bead * Math.max(2.2, G.bw * 0.16); g.fillStyle = dropCol; g.beginPath(); g.ellipse(G.bx, G.tipY + r * 0.9, r * 0.85, r, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(G.bx - r * 0.3, G.tipY + r * 0.6, r * 0.25, 0, TAU); g.fill(); }
    S.drops.forEach((d) => { const st = Math.min(2.2, 1 + d.vy / 900), rr = d.key ? 2.4 : Math.max(2.2, G.bw * 0.15); g.fillStyle = d.key ? rgbStr(d.col, 0.9) : dropCol; g.beginPath(); g.ellipse(d.x, d.y, rr / Math.sqrt(st), rr * st, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(d.x - 0.8, d.y - 1.2, 0.8, 0, TAU); g.fill(); });
    if ((S.run || S.stream) && !S.away) { const wob = Math.sin(S.t * 40) * 0.5; g.fillStyle = dropCol; g.fillRect(G.bx - 1.3 + wob, G.tipY, 2.6, G.surfY - G.tipY + 2); }

    // ---- the vessel (flask swirled by hand, or a beaker stirred magnetically)
    if (!flask) instruments(G, kind, 'mid');
    g.save(); g.translate(V.x, V.y);
    if (flask) { const pv = -G.fh * 0.82; g.translate(0, pv); g.rotate(V.rot); g.translate(0, -pv); }
    drawGlass(G, V.path);
    if (!flask) { g.save(); V.path(G); g.closePath(); g.clip(); drawStirBar(G); g.restore(); }
    drawLiquid(G, V, S.shown || WATER);
    if (!flask) { g.save(); V.path(G); g.closePath(); g.clip(); g.globalAlpha = 0.55; drawStirBar(G); g.globalAlpha = 1; g.restore(); }
    g.strokeStyle = TH.line(0.6); g.lineWidth = 1.6; V.path(G); g.stroke(); g.lineWidth = 1;
    if (flask) { flaskDetails(G); if (S.temp != null && heat && S.away) drawThermometer(G, V.yl); }   /* the thermometer comes out before the flask goes back under the burette */
    else { g.strokeStyle = TH.pick('rgba(255,255,255,.5)', 'rgba(255,255,255,.95)'); [0.3, 0.5, 0.7].forEach((f) => { g.beginPath(); g.moveTo(-G.bkW * 0.42, -G.bkH * f); g.lineTo(-G.bkW * 0.3, -G.bkH * f); g.stroke(); }); }
    g.restore();
    if (flask && S.temp != null && S.temp > 45) drawSteam(V.x, V.y - G.fh - 2, G, clamp((S.temp - 45) / 20, 0, 1));
    if (flask && S.temp != null && !S.away && S.temp > 35) { g.fillStyle = TH.warm; g.font = font(clamp(w * 0.014, 8.5, 11), '700'); g.textAlign = 'right'; g.fillText('hot: ' + Math.round(S.temp) + ' °C', V.x - G.fw * 0.55, V.y - G.fh * 0.12); }
    if (flask && heat && S.temp == null && !S.opts.heat) {   /* a reminder that cold oxalate titrations go wrong */
      g.fillStyle = TH.text(0.6); g.font = font(clamp(w * 0.014, 8.5, 11), '600'); g.textAlign = 'center'; g.fillText('cold: heat to 60–70 °C first', G.hx, G.gY - G.fh * 0.25);
    }

    // reagent being added (dropper / cylinder)
    if (S.anims.length) {
      const a = S.anims[0], pos = drawReagentTool(G, a); a.px = pos.x; a.py = pos.y;
      if (pos.pouring) { g.strokeStyle = rgbStr(a.col, 0.8); g.lineWidth = 2.2; g.beginPath(); g.moveTo(pos.x + 1, pos.y + 1); g.quadraticCurveTo(G.vx - G.neckW * 0.2, pos.y + 4, G.vx - G.neckW * 0.2, G.surfY); g.stroke(); g.lineWidth = 1; }
    }
    drawLoupe(G, tcol);
    const capTxt = 'Burette: ' + p.titrant + ' · ' + (flask ? 'Flask: ' : 'Beaker: ') + p.flask, cap = $('benchCap'); if (cap && cap.textContent !== capTxt) cap.textContent = capTxt;
    requestAnimationFrame(draw);
  }
  // start a reagent addition: the colour changes only when the reagent reaches the liquid
  function addReagent(key, oldVal, type, col) {
    if (vesselKind() !== 'flask') return;
    if (!(key in S.vis)) S.vis[key] = oldVal;
    S.anims.push(type === 'cylinder' ? { type, key, col, t: 0, dur: 2.6 } : { type: 'dropper', key, col, t: 0, dur: 2.2, n: 2, sent: 0 });
  }

  // ------------------------------------------------------------ controls
  function readouts() {
    const st = cur();
    $('readouts').innerHTML = '<div class="big-read"><span>Burette reading</span><b>' + reading().toFixed(2) + ' mL</b></div>' +
      '<div class="big-read"><span>Trials recorded</span><b>' + S.trials.length + '</b></div>' +
      (S.opts.meter && st.pH != null ? '<div class="big-read"><span>pH meter</span><b>' + st.pH.toFixed(2) + '</b></div>' : '');
  }
  function partTabs() {
    const ps = S.sess.parts, el = $('parts');
    if (!ps) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = '<span class="lbl" style="font-size:.74rem;letter-spacing:.1em;text-transform:uppercase;color:var(--faint);font-weight:700;align-self:center">Part</span>' +
      ps.map((p, i) => '<button type="button" class="btn-sm" data-part="' + i + '" aria-pressed="' + (i === S.pi) + '">' + esc(p.label) + (S.trialsBy[i].length ? ' ✓' : '') + '</button>').join('');
  }
  function optBtns() {
    const e = S.exp, o = [];
    const b = (id, label, on) => '<button type="button" class="btn-sm" data-opt="' + id + '" aria-pressed="' + !!on + '">' + label + '</button>';
    if (e.mode === 'indicator' && e.indicators && e.indicators.length > 1) e.indicators.forEach((i) => o.push('<button type="button" class="btn-sm" data-ind="' + i + '" aria-pressed="' + (S.opts.ind === i) + '">' + (i === 'phph' ? 'Phenolphthalein' : 'Methyl orange') + '</button>'));
    if (e.mode === 'indicator2') { o.push(b('ph', 'Phenolphthalein', S.opts.ph)); o.push(b('mo', 'Methyl orange', S.opts.mo)); }
    if (e.needsHeat || P().needsHeat) o.push(b('heat', 'Heat to 60–70 °C', S.opts.heat));
    if (e.needsStarch || P().needsStarch) o.push(b('starch', 'Add starch', S.opts.starch));
    if (P().needsFormol) o.push(b('formol', 'Add neutralised formalin', S.opts.formol));
    if (e.mode.startsWith('indicator') && P().state(0, ctx()).pH != null) o.push(b('meter', 'pH meter', S.opts.meter));   /* only for acid–base titrations */
    $('opts').innerHTML = o.join('');
  }
  function actions() {
    const e = S.exp; let h = '';
    if (e.mode === 'indicator') h += '<button type="button" class="btn-sm primary" id="rec">Record titre</button>';
    else if (e.mode === 'indicator2') {
      h += '<button type="button" class="btn-sm primary" id="rec1">Record 1st end point</button><button type="button" class="btn-sm primary" id="rec2">Record 2nd end point</button>';
    } else h += '<button type="button" class="btn-sm primary" id="analyse">Analyse the curve</button>';
    h += '<button type="button" class="btn-sm" id="newTrial">' + (e.mode === 'indicator' || e.mode === 'indicator2' ? 'Refill and new trial' : 'Start again') + '</button><button type="button" class="btn-sm" id="newUnknown">New unknown</button>';
    $('actions').innerHTML = h;
  }

  function trialsUI() {
    const e = S.exp;
    if (e.mode === 'indicator') {
      if (!S.trials.length) { $('trialsBox').innerHTML = ''; return; }
      const t = S.trials, last = t.slice(-2);
      const conc = t.length >= 2 && Math.abs(last[0] - last[1]) <= 0.101;
      const rows = t.map((v, i) => '<tr class="' + (conc && i >= t.length - 2 ? 'good' : '') + '"><td>Trial ' + (i + 1) + '</td><td>0.00</td><td>' + v.toFixed(2) + '</td><td>' + v.toFixed(2) + '</td></tr>').join('');
      $('trialsBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Observation table' + (S.sess.parts ? ': ' + esc(P().label) : '') + '</h4><table class="data-table"><thead><tr><th>Trial</th><th>Initial / mL</th><th>Final / mL</th><th>Titre / mL</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (S.sess.parts ? '<p class="sub" style="margin:4px 0">' + S.sess.parts.map((p, i) => esc(p.label) + ': ' + (S.trialsBy[i].length ? meanOf(S.trialsBy[i]).toFixed(2) + ' mL' : 'not done yet')).join(' · ') + '</p>' : '') +
        (conc ? '<div class="callout ok">Concordant: your last two titres agree within 0.1 mL. Mean titre = <b>' + ((last[0] + last[1]) / 2).toFixed(2) + ' mL</b>.</div>' : '<div class="callout">' + (t.length < 2 ? 'The first trial is a rough one. Repeat more carefully near the end point (use single drops).' : 'Not concordant yet. Repeat until two titres agree within 0.1 mL.') + '</div>');
    } else if (e.mode === 'indicator2') {
      const r = S.trials;
      if (!r.length) { $('trialsBox').innerHTML = ''; return; }
      const rows = r.map((x, i) => '<tr><td>Trial ' + (i + 1) + '</td><td>' + x[0].toFixed(2) + '</td><td>' + x[1].toFixed(2) + '</td></tr>').join('');
      const l = r.slice(-2), conc = r.length >= 2 && Math.abs(l[0][0] - l[1][0]) <= 0.101 && Math.abs(l[0][1] - l[1][1]) <= 0.101;
      $('trialsBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Observation table</h4><table class="data-table"><thead><tr><th>Trial</th><th>V₁ (phenolphthalein) / mL</th><th>V₂ total (methyl orange) / mL</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (conc ? '<div class="callout ok">Concordant. Mean V₁ = <b>' + ((l[0][0] + l[1][0]) / 2).toFixed(2) + '</b> mL, V₂ = <b>' + ((l[0][1] + l[1][1]) / 2).toFixed(2) + '</b> mL.</div>' : '<div class="callout">Repeat until two trials agree.</div>');
    } else {
      $('trialsBox').innerHTML = S.pts.length ? '<h4 class="lbl-sum" style="padding-top:14px">Observation table <small>(' + S.pts.length + ' readings)</small></h4><div style="max-height:210px;overflow:auto"><table class="data-table"><thead><tr><th>V / mL</th><th>' + (e.mode === 'conductometric' ? 'κ / mS cm⁻¹' : 'E vs SCE / V') + '</th></tr></thead><tbody>' + S.pts.map((p) => '<tr><td>' + p[0].toFixed(2) + '</td><td>' + (e.mode === 'conductometric' ? p[1].toFixed(3) : p[1].toFixed(3)) + '</td></tr>').join('') + '</tbody></table></div>' : '';
    }
  }

  function chart() {
    const e = S.exp, box = $('chartBox');
    const show = e.mode === 'conductometric' || e.mode === 'potentiometric' || (S.opts.meter && S.pts.length);
    box.hidden = !show; if (!show) return;
    $('chartTitle').textContent = e.mode === 'conductometric' ? 'Conductivity vs volume of NaOH' : e.mode === 'potentiometric' ? 'Cell potential vs volume of titrant' : 'pH vs volume of titrant';
    const series = [{ pts: S.pts.slice().sort((a, b) => a[0] - b[0]), color: '#ce72f5', dots: true, line: S.opts.meter || e.mode === 'potentiometric' }];
    const vl = [];
    if (S.graded && S.analysis) S.analysis.forEach((a) => vl.push({ x: a, label: a.toFixed(1) + ' mL', color: '#7cf0b4' }));
    Chart.draw($('chart'), { series, xmin: 0, xmax: P().vmax, xLabel: 'volume added / mL', yLabel: e.mode === 'conductometric' ? 'κ / mS cm⁻¹' : e.mode === 'potentiometric' ? 'E / V' : 'pH', vlines: vl, ymin: e.mode.startsWith('indicator') ? 0 : undefined, ymax: e.mode.startsWith('indicator') ? 14 : undefined });
  }

  function answerUI(meas) {
    const e = S.exp, s = S.sess;
    if (!meas) { $('answerBox').innerHTML = ''; return; }
    const fields = s.report.map((r, i) => '<div class="field"><label for="ans' + i + '">' + esc(r.label) + ' <output>' + esc(r.unit) + '</output></label><input type="number" step="any" id="ans' + i + '" inputmode="decimal" placeholder="your answer"></div>').join('');
    $('answerBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Your calculation</h4><p class="sub" style="margin:0 0 6px">Calculate from your own readings, then check.</p><div class="answer-form">' + fields + '<button type="button" class="btn-sm primary" id="check">Check</button><button type="button" class="btn-sm" id="worked">Show worked solution</button></div><div id="verdict"></div><div id="workedOut"></div>';
    let tries = 0, revealed = false; $('worked').hidden = true;
    $('check').onclick = () => {
      const vals = s.report.map((rep, i) => parseFloat($('ans' + i).value));
      if (vals.some((v) => !isFinite(v))) { $('verdict').innerHTML = '<div class="callout warn">Enter every value first.</div>'; return; }
      tries++;
      const res = s.report.map((rep, i) => { const tol = rep.tol || TOL[e.mode] || 0.03, err = rep.abs ? Math.abs(vals[i] - rep.truth) : (Math.abs(vals[i] - rep.truth) / Math.abs(rep.truth)) * 100; return { rep, err, good: rep.abs ? err <= tol : err <= tol * 100 }; });
      revealed = revealed || res.every((x) => x.good) || tries >= 3;
      $('verdict').innerHTML = res.map((x) => '<div class="callout ' + (x.good ? 'ok' : 'bad') + '"><b>' + esc(x.rep.label) + ':</b> ' + (x.good ? 'within the acceptable range.' : 'outside the acceptable range. Check your titre, the mole ratio and the units.') + (revealed ? ' The prepared value is ' + x.rep.truth.toFixed(x.rep.dp) + (x.rep.unit ? ' ' + esc(x.rep.unit) : '') + (x.rep.abs ? '' : ' (your error ' + x.err.toFixed(1) + ' %)') + '.' : '') + '</div>').join('') +
        (revealed ? '' : '<div class="callout">' + (3 - tries) + ' more tr' + (3 - tries === 1 ? 'y' : 'ies') + ' before the answer and the worked solution are shown.</div>');
      if (revealed) $('worked').hidden = false;
    };
    $('worked').onclick = () => { const r = s.solve(meas); $('workedOut').innerHTML = '<div class="work-lines">' + r.lines.map((l) => '<div style="margin:3px 0">' + esc(l) + '</div>').join('') + '</div>'; };
  }

  // ------------------------------------------------------------ analysis
  const meanOf = (t) => (t.length < 2 ? t[t.length - 1] : (t[t.length - 1] + t[t.length - 2]) / 2);
  function meanTrials() {
    const e = S.exp, t = S.trials;
    if (S.sess.parts) return S.trialsBy.every((x) => x.length) ? { t: S.trialsBy.map(meanOf) } : null;
    if (e.mode === 'indicator') { if (t.length < 2) return t.length ? { t: t[t.length - 1] } : null; const l = t.slice(-2); return { t: (l[0] + l[1]) / 2 }; }
    if (e.mode === 'indicator2') { if (!t.length) return null; const l = t.slice(-2); return { t1: l.reduce((a, b) => a + b[0], 0) / l.length, t2: l.reduce((a, b) => a + b[1], 0) / l.length }; }
    return null;
  }
  function interp(pts, x) { for (let i = 1; i < pts.length; i++) if (pts[i - 1][0] <= x && pts[i][0] >= x) { const a = pts[i - 1], b = pts[i], f = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + f * (b[1] - a[1]); } return NaN; }
  function analyse() {
    const e = S.exp, pts = S.pts.slice().sort((a, b) => a[0] - b[0]), m = $('msg');
    if (pts.length < 8) { m.innerHTML = '<div class="callout warn">Take at least 8 readings first, and go well past the end point.</div>'; return; }
    if (e.mode === 'potentiometric') {
      let best = -1, bi = -1;
      for (let i = 1; i < pts.length; i++) { const d = Math.abs((pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0])); if (d > best) { best = d; bi = i; } }   /* the potential may rise (Fe²⁺/Cr₂O₇²⁻) or fall (Ag⁺/Cl⁻) */
      const veq = (pts[bi][0] + pts[bi - 1][0]) / 2;
      if (best < 0.03) { m.innerHTML = '<div class="callout warn">No sharp jump yet. Keep adding titrant past the end point.</div>'; return; }
      const meas = { veq, eHalf: interp(pts, veq / 2), eEq: interp(pts, veq) };
      if (e.id === 'potent-agcl') { meas.eEq = (pts[bi][1] + pts[bi - 1][1]) / 2; }
      if (isNaN(meas.eHalf)) { m.innerHTML = '<div class="callout warn">Your readings do not cover half the end-point volume. Start again with small steps from the beginning.</div>'; return; }
      S.graded = true; S.analysis = [veq]; S.meas = meas;
      m.innerHTML = '<div class="callout ok">Largest $\\left|\\Delta E/\\Delta V\\right|$ (' + best.toFixed(2) + ' V per mL) lies between ' + pts[bi - 1][0].toFixed(2) + ' and ' + pts[bi][0].toFixed(2) + ' mL. End point ≈ <b>' + veq.toFixed(2) + ' mL</b>. Smaller steps around it give a sharper value.</div>';
      answerUI(meas); chart(); return;
    }
    const nb = e.id === 'conduct-mix' ? 2 : 1;
    const need = (nb + 1) * 3;
    if (pts.length < need + 3) { m.innerHTML = '<div class="callout warn">Add more readings: you need points on every straight section of the graph.</div>'; return; }
    const V0c = P().cellV || 100, kc = pts.map((p) => (p[1] * (V0c + p[0])) / V0c);   /* dilution correction κ′ = κ (V₀ + v)/V₀ keeps the branches straight */
    const f = T.fitBreaks(pts.map((p) => p[0]), kc, nb);
    if (!f) { m.innerHTML = '<div class="callout warn">Could not fit straight lines through these readings. Take more points after the end point.</div>'; return; }
    S.graded = true; S.analysis = f.breaks;
    const meas = nb === 2 ? { v1: f.breaks[0], v2: f.breaks[1] } : { v: f.breaks[0] };
    S.meas = meas;
    m.innerHTML = '<div class="callout ok">After correcting for dilution, $\\kappa_\\text{corr} = \\kappa\\,\\dfrac{V_0 + v}{V_0}$ with $V_0 = ' + V0c + '$ mL, straight-line fits meet at <b>' + f.breaks.map((b) => b.toFixed(2)).join(' mL</b> and <b>') + ' mL</b>. Those are your end points.</div>';
    answerUI(meas); chart();
  }

  // ------------------------------------------------------------ wiring
  function refresh(full) {
    if (full) {
      const e = S.exp;
      $('expTitle').textContent = e.title; $('expSub').textContent = e.short;
      $('steps').innerHTML = e.steps.map((s) => '<li>' + esc(s) + '</li>').join('');
      $('expList').querySelectorAll('.exp-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === e.id)));
      actions(); $('msg').innerHTML = ''; $('answerBox').innerHTML = ''; S.analysis = null;
      if (window.Theory) Theory.mount(e.id);
    }
    partTabs(); optBtns(); readouts(); trialsUI(); chart();
  }

  const IND_COL = { phph: '#eef0f6', mo: '#f08a24' };
  function init() {
    if (!list.length) return;
    $('expCount').textContent = '(' + list.length + ')';
    $('expList').innerHTML = list.map((e) => '<button type="button" class="exp-btn" data-id="' + e.id + '" aria-pressed="false"><b>' + esc(e.title) + '</b><span>' + esc(e.short) + '</span></button>').join('');
    const nl = T.EXPS.length - list.length;
    if (nl > 0) { const n = $('levelNote'); n.hidden = false; n.innerHTML = nl + ' more titrations (iodometry, EDTA, conductometric, potentiometric…) open at the <a href="bsc.html?level=bsc" style="color:var(--pink)">Bachelors (BSc / BS) level</a>.'; }
    const lk = $('crumbLevel'); const LV = window.LevelInfo && LevelInfo.LV[level]; if (lk && LV) { lk.textContent = LV.name; lk.href = LV.page + '?level=' + level; }
    if (innerWidth < 900) $('expDetails').open = false;
    $('expList').addEventListener('click', (e) => { const b = e.target.closest('.exp-btn'); if (b) { pick(b.dataset.id); if (innerWidth < 900) { $('expDetails').open = false; $('work').scrollIntoView({ behavior: 'smooth' }); } } });
    $('dose').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) add(parseFloat(b.dataset.v)); });
    const hold = $('hold');
    const stop = () => { if (S.run) { S.run = 0; S.marks.push(S.V); } };
    const go = (ev) => { ev.preventDefault(); S.run = 1; };
    hold.addEventListener('pointerdown', go); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => hold.addEventListener(n, stop));
    hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); add(0.5); } });
    $('parts').addEventListener('click', (e) => {
      const b = e.target.closest('[data-part]'); if (!b) return;
      S.trialsBy[S.pi] = S.trials; S.pi = +b.dataset.part; S.trials = S.trialsBy[S.pi];
      fresh(); $('msg').innerHTML = '<div class="callout">' + esc(P().label) + ': ' + esc(P().flask) + '. Burette: ' + esc(P().titrant) + '.</div>';
    });
    $('opts').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ind) { const old = S.opts.ind; S.opts.ind = b.dataset.ind; if (old !== S.opts.ind) addReagent('ind', old, 'dropper', IND_COL[S.opts.ind] || '#eeeeee'); }
      else if (b.dataset.opt) {
        const k = b.dataset.opt, old = S.opts[k]; S.opts[k] = !S.opts[k];
        if (k === 'meter' && S.opts.meter) S.pts = []; if (k === 'meter' && !S.opts.meter) S.pts = S.pts.filter(() => false);
        if (S.opts[k]) {
          if (k === 'starch') addReagent('starch', old, 'dropper', '#f1efe6');
          else if (k === 'mo') addReagent('mo', old, 'dropper', IND_COL.mo);
          else if (k === 'ph') addReagent('ph', old, 'dropper', IND_COL.phph);
          else if (k === 'formol') addReagent('formol', old, 'cylinder', '#eef2f6');
          else if (k === 'heat' && vesselKind() === 'flask') { S.heatT = 0; S.temp = S.temp == null ? 25 : S.temp; }
        } else delete S.vis[k];
      }
      refresh(false);
    });
    $('actions').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const m = $('msg');
      if (b.id === 'newTrial') { fresh(); m.innerHTML = ''; }
      else if (b.id === 'newUnknown') pick(S.exp.id);
      else if (b.id === 'rec') {
        const v = reading();
        if (v < 0.5) { m.innerHTML = '<div class="callout warn">Add titrant first.</div>'; return; }
        S.trials.push(v); m.innerHTML = '<div class="callout">Titre recorded: ' + v.toFixed(2) + ' mL. Press “Refill and new trial” to repeat.</div>';
        const mm = meanTrials();
        if (S.sess.parts) { answerUI(mm); if (!mm) m.innerHTML += '<div class="callout">Now do the other part of the experiment (buttons above the burette controls).</div>'; }
        else if (S.trials.length >= 2 && Math.abs(S.trials[S.trials.length - 1] - S.trials[S.trials.length - 2]) <= 0.101) answerUI(mm); else answerUI(S.trials.length ? mm : null);
        refresh(false);
      } else if (b.id === 'rec1') { S.recorded.v1 = reading(); m.innerHTML = '<div class="callout">First end point recorded at ' + S.recorded.v1.toFixed(2) + ' mL. Now add methyl orange and continue.</div>'; if (!S.opts.mo) { S.opts.mo = true; addReagent('mo', false, 'dropper', IND_COL.mo); } refresh(false); }
      else if (b.id === 'rec2') {
        if (S.recorded.v1 == null) { m.innerHTML = '<div class="callout warn">Record the first end point first.</div>'; return; }
        S.trials.push([S.recorded.v1, reading()]); S.recorded = {}; m.innerHTML = '<div class="callout">Trial recorded. Press “Refill and new trial” to repeat.</div>'; answerUI(meanTrials()); refresh(false);
      } else if (b.id === 'analyse') analyse();
    });
    // keyboard shortcuts for the dose buttons
    addEventListener('keydown', (e) => { if (e.target.matches('input, select, textarea')) return; if (e.key === 'd') add(0.05); else if (e.key === 'm') add(0.5); else if (e.key === 'M') add(1); });
    addEventListener('resize', () => chart());
    pick(q.get('exp') || list[0].id);
    if (q.has('debug')) window.__titr = S;   // used by the automated screenshot tests
    requestAnimationFrame(draw);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
