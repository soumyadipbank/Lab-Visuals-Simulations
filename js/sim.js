/* Lab Visuals: canvas simulation (beaker view, particle view, temperature graph, energy diagram). */
(function () {
  'use strict';
  const C = globalThis.Chem;
  const { CH, ION, MOL } = C;

  const W = 800, H = 500;
  const BX = 300, BW = 200, BTOP = 150, BBOT = 400, BH = BBOT - BTOP, BENCH = 462;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const WATER = '#cfe6f5';
  const rgba = (hex, a) => { const [r, g, b] = C.hex2rgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; };

  // ---------------------------------------------------------------- label helpers
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
  const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  function uni(s) {
    s = s.replace(/\((s|aq|l|g)\)$/, '');
    const m = s.match(/^(.*?)(?:\^(\d*[+-]))?$/);
    let base = m[1].replace(/([A-Za-z\)\]])(\d+)/g, (_, a, d) => a + d.split('').map((c) => SUB[c]).join(''));
    const ch = m[2] ? m[2].split('').map((c) => SUP[c] || c).join('') : '';
    return base + ch;
  }
  C.uni = uni;
  const hashHue = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
  const MOLCOL = { H2O: '#4fc3f7', H2: '#cfd8dc', O2: '#ef5350', CO2: '#9e9e9e', NH3: '#4db6ac', H2S: '#cddc39', SO2: '#ffb74d', NO: '#ffab91', NO2: '#a1521f', N2O: '#b39ddb', Br2: '#a0451c', I2: '#6a1b9a', HCl: '#66bb6a', S: '#f2e25a', C: '#212121' };
  function pcolor(label) {
    const clean = label.replace(/\((s|aq|l|g)\)$/, '').replace(/^solid /, '');
    for (const k in ION) if (ION[k].d === clean) return ION[k].pc;
    if (MOLCOL[clean]) return MOLCOL[clean];
    for (const id in CH) if (CH[id].f === clean && CH[id].color) return CH[id].color;
    const m = clean.match(/^[A-Z][a-z]?/);
    if (m && /^(Cu|Fe|Zn|Mg|Ca|Al|Ag|Pb|Na|K|Ba)$/.test(m[0])) {
      const key = m[0] === 'Fe' ? 'Fe2' : m[0];
      if (ION[key]) return ION[key].pc;
    }
    return 'hsl(' + hashHue(clean) + ',55%,58%)';
  }
  C.pcolor = pcolor;

  // ---------------------------------------------------------------- scenario helpers
  function kindOf(id, res) {
    const c = CH[id];
    if (id === 'heat') return 'heat';
    if (c.group === 'indicator') return 'drop';
    if (c.phase === 'g') return 'gas';
    if (c.metal) return 'metal';
    if ((res && res.solidIds && res.solidIds.includes(id)) || c.phase === 's') return 'solid';
    return 'liquid';
  }
  const VOL = { liquid: 0.36, drop: 0.015, metal: 0, solid: 0, gas: 0, heat: 0 };

  class Sim {
    constructor(cv) {
      this.cv = cv.beaker; this.tcv = cv.temp; this.ecv = cv.energy;
      this.ctx = this.cv.getContext('2d'); this.tctx = this.tcv.getContext('2d'); this.ectx = this.ecv.getContext('2d');
      this.view = 'beaker'; this.userSpeed = 1; this.dark = false;
      this.running = false; this.t = 0; this.last = 0; this.ids = []; this.res = null;
      this.onFrame = null;
      this.clock = 0; this.ripples = []; this.shocks = []; this.stir = 0; this.lastRip = 0; this.rodPhase = 0; this.vortex = 0; this.lastPourRip = 0;
      this.ptr = { x: -999, y: -999, in: false }; this.hoverGraph = null;
      const toLogical = (e) => { const r = this.cv.getBoundingClientRect(), c = this.crop || { x: 0, y: 0, w: W, h: H }; return { x: c.x + ((e.clientX - r.left) / r.width) * c.w, y: c.y + ((e.clientY - r.top) / r.height) * c.h }; };
      this.cv.style.touchAction = 'manipulation';
      this.cv.addEventListener('pointermove', (e) => { const q = toLogical(e); this.ptr.x = q.x; this.ptr.y = q.y; this.ptr.in = true; this.onPointerMove(q); });
      this.cv.addEventListener('pointerleave', () => { this.ptr.in = false; this.ptr.x = -999; this.cv.style.cursor = 'default'; });
      this.cv.addEventListener('pointerdown', (e) => { this.onPointerDown(toLogical(e)); });
      this.tcv.addEventListener('pointermove', (e) => { const r = this.tcv.getBoundingClientRect(); this.hoverGraph = ((e.clientX - r.left) / r.width) * 400; });
      this.tcv.addEventListener('pointerleave', () => { this.hoverGraph = null; });
      this.resize();
      new ResizeObserver(() => { this.resize(); }).observe(this.cv.parentElement);
      new ResizeObserver(() => { this.resize(); }).observe(this.tcv.parentElement);
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    // on narrow screens the scene is cropped to the interesting part so it can be drawn larger
    getCrop() {
      if (!this.narrow) return { x: 0, y: 0, w: W, h: H };
      return this.view === 'micro' ? { x: 30, y: 34, w: 540, h: 446 } : { x: 20, y: 80, w: 620, h: 420 };
    }

    setView(v) { this.view = v; this.resize(); this.needsDraw = true; }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.narrow = this.cv.getBoundingClientRect().width < 640;
      this.crop = this.getCrop();
      [[this.cv, this.crop.w, this.crop.h], [this.tcv, 400, 220], [this.ecv, 400, 220]].forEach(([c, lw, lh]) => {
        const r = c.getBoundingClientRect();
        const w = Math.max(10, r.width);
        c.width = Math.round(w * dpr); c.height = Math.round(w * (lh / lw) * dpr);
        c.style.height = (w * (lh / lw)) + 'px';
        c._s = (w * dpr) / lw;
        c._ox = c === this.cv ? this.crop.x : 0; c._oy = c === this.cv ? this.crop.y : 0;
      });
      this.needsDraw = true;
    }

    // ------------------------------------------------------------ load a scenario
    load(ids, res, opts) {
      opts = opts || {};
      this.ids = ids.slice();
      this.res = res;
      this.fx = res.fx || {};
      this.items = ids.map((id) => ({ id, chem: CH[id], kind: kindOf(id, res) }));
      this.pourItems = this.items.filter((i) => i.kind !== 'heat');
      this.hasHeat = this.items.some((i) => i.kind === 'heat');
      this.dry = !!this.fx.dry;
      this.PT = 1.0;
      this.tPour = this.pourItems.length * this.PT + (this.hasHeat ? 0.5 : 0);
      this.D = 11 / Math.max(0.12, this.fx.speed || 1);
      this.tEnd = this.tPour + this.D;
      this.tTotal = this.tEnd + 6;
      this.ph1 = res.ph1; this.ph0 = res.ph0;
      // a glass rod stirs the beaker while the reagents go in and for a while after (not for metal strips, floating metals, foam, flames or a dry crucible)
      const fx0 = this.fx, firstLiq = this.pourItems.findIndex((it) => it.kind === 'liquid');
      this.useRod = !this.dry && !fx0.metalStrip && !fx0.metalFloat && !fx0.foam && !fx0.burn && firstLiq >= 0;
      this.stirStart = this.pourItems.length > 1 ? (firstLiq + 0.75) * this.PT : this.tPour - 0.4;
      this.stirEnd = this.tPour + clamp(0.3 * this.D, 1.2, 3);
      this.computeColors();
      this.buildTemperature();
      this.buildParticles();
      this.buildMicro();
      this.t = 0; this.running = !!opts.autoplay; this.graph = []; this.lastGraph = -1; this.done = false; this.level = 0;
      this.needsDraw = true;
      this.updateState();
    }

    setPH(ph) { this.ph1 = ph; this.computeColors(); this.needsDraw = true; }

    computeColors() {
      const col = C.liquidColours(this.ids, this.res, this.ph0, this.ph1);
      this.c0 = col.c0; this.c1 = col.c1; this.indActive = col.indActive; this.indColor1 = col.indColor1;
      // colour of the liquid after the first k reagents are in (the mixture builds up pour by pour)
      const ids = this.pourItems.map((it) => it.id), part = { solidIds: this.res.solidIds, equation: this.res.equation, fx: {} };
      this.cStage = ids.map((_, k) => (k ? C.liquidColours(ids.slice(0, k), part, this.ph0, this.ph0).c0 : WATER));
      this.cStage.push(this.c0);
    }

    // how hard the glass rod is stirring at time t (0 to 1)
    stirAt(t) {
      if (!this.useRod) return 0;
      return smooth((t - this.stirStart) / 0.4) * (1 - smooth((t - this.stirEnd) / 0.5));
    }
    rodWeight() { return this.useRod && this.level > 0.06 ? Math.max(this.stirAt(this.t), this.stir) : 0; }
    entryOf(it) { return it && it.kind === 'drop' ? 352 : 378; }   /* where a reagent meets the liquid: under the bottle lip or the dropper tip */

    buildTemperature() {
      const fx = this.fx, res = this.res;
      this.T0 = 25;
      this.T1 = fx.Tpeak != null ? fx.Tpeak : this.T0 + (res.dT || 0);
      if (fx.boil && fx.Tpeak == null) this.T1 = 100;
      if (this.T1 > 100 && !fx.Tpeak) this.T1 = 100;
      const T = this.T1;
      this.tLo = T < 15 ? Math.floor((T - 10) / 10) * 10 : (T < 25 ? 10 : 0);
      this.tHi = T > 55 ? Math.ceil((T + 12) / 10) * 10 : 60;
      if (T > 150) this.tHi = Math.ceil((T + 20) / 100) * 100;
    }

    temperatureAt(t) {
      const x = (t - this.tPour) / this.D;
      const dT = this.T1 - this.T0;
      if (this.res.reacts === false && !this.hasHeat) return this.T0;
      if (x <= 0) return this.T0 + (this.hasHeat ? 0 : 0);
      if (x < 1) {
        const p = this.progress(t);
        return this.T0 + dT * (1 - Math.exp(-5 * p)) * (1 - 0.15 * p);
      }
      const k = (t - this.tEnd);
      return this.T0 + dT * (0.85 * Math.exp(-0.18 * k) + 0.15 * 0.55 * Math.exp(-0.05 * k) + 0.02);
    }

    progress(t) {
      const x = clamp((t - this.tPour) / this.D, 0, 1);
      if (this.res.reacts === false) return 0;
      return 1 - Math.pow(1 - x, 1.8);
    }

    // ------------------------------------------------------------ particles for the beaker
    buildParticles() {
      const fx = this.fx;
      this.bubbles = []; this.fumes = []; this.sparks = []; this.mist = [];
      this.pptP = [];
      if (fx.ppt) {
        const n = Math.round(140 * clamp(fx.ppt.amount || 0.8, 0.2, 1));
        for (let i = 0; i < n; i++) this.pptP.push({ x: rnd(BX + 12, BX + BW - 12), y: rnd(0, 1), thr: rnd(0.04, 0.75), vy: rnd(14, 30), s: rnd(1.4, 3.4), settled: false, ox: rnd(0, 6.28), sx: 0, sy: 0, started: false });
      }
      this.sedLayer = [];
      for (let i = 0; i < 40; i++) this.sedLayer.push(rnd(0.75, 1.25));
      this.sedLayer = this.sedLayer.map((v, i, a) => (a[Math.max(0, i - 1)] + v * 2 + a[Math.min(a.length - 1, i + 1)]) / 4);   // gentle mounds, not spikes
      // solid granules
      this.granules = [];
      this.items.forEach((it, idx) => {
        if (it.kind === 'solid' || (it.kind === 'metal' && (this.dry || !this.fx.metalStrip && !this.fx.metalFloat))) {
          const n = 46;
          for (let i = 0; i < n; i++) this.granules.push({ item: idx, x: rnd(-1, 1), y: Math.random(), r: rnd(2.4, 4.6), c: rnd(0.85, 1.12), vanish: Math.random() });
        }
      });
      // deposit branches (silver/lead trees)
      this.branches = [];
      if (fx.deposit && fx.deposit.tree) {
        for (let i = 0; i < 26; i++) this.branches.push({ y: rnd(0.05, 1), a: rnd(-1.2, 1.2) + (Math.random() < 0.5 ? Math.PI : 0), len: rnd(12, 34), side: Math.random() < 0.5 ? -1 : 1 });
      }
      // foam / column
      this.foam = [];
      if (fx.foam) for (let i = 0; i < 320; i++) this.foam.push({ u: rnd(-1, 1), v: Math.random(), r: rnd(3, 9) });
    }

    // ------------------------------------------------------------ particles for the micro view
    buildMicro() {
      const res = this.res;
      const MX0 = 40, MY0 = 56, MX1 = 560, MY1 = 450;
      this.mbox = [MX0, MY0, MX1, MY1];
      this.mp = [];
      let m = res.micro;
      if (!m || (!m.react.length && !m.prod.length && !m.spec.length)) {
        m = { react: [], prod: [], spec: this.items.filter((i) => i.kind !== 'heat').map((i) => ({ label: i.chem.f, n: 5 })) };
      }
      const totalR = m.react.reduce((a, e) => a + e.n, 0) || 1;
      const k = clamp(Math.round(16 / totalR), 1, 8);
      const mk = (e, role, i, count) => {
        const arr = [];
        for (let j = 0; j < count; j++) {
          arr.push({
            label: e.label, role, ph: e.ph || 'aq', color: pcolor(e.label), r: /\^|^[A-Z][a-z]?$/.test(e.label) ? 11 : 14,
            x: rnd(MX0 + 30, MX1 - 30), y: rnd(MY0 + 30, MY1 - 30), vx: rnd(-40, 40), vy: rnd(-40, 40), thr: 0, vis: role !== 'p', t0: 0, tx: 0, ty: 0, placed: false,
          });
        }
        return arr;
      };
      const R = [], P = [], S = [];
      m.react.forEach((e, i) => R.push(...mk(e, 'r', i, Math.max(1, Math.round(e.n * k)))));
      m.prod.forEach((e, i) => P.push(...mk(e, 'p', i, Math.max(1, Math.round(e.n * k)))));
      m.spec.forEach((e, i) => S.push(...mk(e, 's', i, Math.max(2, Math.round(e.n * Math.max(1, k * 0.8))))));
      // shuffle thresholds
      const thr = (arr) => { const idx = arr.map((_, i) => (i + 0.5) / arr.length); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } arr.forEach((p, i) => { p.thr = idx[i]; }); };
      thr(R); thr(P);
      // solids (precipitate, solid reactants) sit at the bottom as a lattice
      let gi = 0, ri = 0;
      P.forEach((p) => {
        if (p.ph === 's') { const col = gi % 7, row = Math.floor(gi / 7); p.tx = MX0 + 60 + col * 24 + (row % 2) * 12; p.ty = MY1 - 22 - row * 22; gi++; }
      });
      R.forEach((p) => {
        if (p.ph === 's') { const col = ri % 5, row = Math.floor(ri / 5); p.x = MX0 + 36 + col * 24 + (row % 2) * 12; p.y = MY1 - 22 - row * 22; p.vx = p.vy = 0; p.fixed = true; ri++; }
      });
      this.mp = R.concat(P, S);
      this.microR = R; this.microP = P;
      this.rings = [];
      this.legend = [];
      const seen = new Set();
      m.react.forEach((e) => { if (!seen.has(e.label + 'r')) { seen.add(e.label + 'r'); this.legend.push({ label: e.label, role: 'reactant', color: pcolor(e.label), ph: e.ph }); } });
      m.prod.forEach((e) => { if (!seen.has(e.label + 'p')) { seen.add(e.label + 'p'); this.legend.push({ label: e.label, role: 'product', color: pcolor(e.label), ph: e.ph }); } });
      m.spec.forEach((e) => { if (!seen.has(e.label + 's')) { seen.add(e.label + 's'); this.legend.push({ label: e.label, role: 'spectator', color: pcolor(e.label) }); } });
    }

    // ------------------------------------------------------------ controls
    play() { if (this.t >= this.tTotal - 0.01) this.restart(); this.running = true; }
    pause() { this.running = false; }
    restart() { this.t = 0; this.graph = []; this.lastGraph = -1; this.done = false; this.buildParticles(); this.buildMicro(); this.running = false; this.needsDraw = true; this.updateState(); }
    seek(t) {
      t = clamp(t, 0, this.tTotal);
      if (t < this.t) this.restart();
      const dt = 1 / 30;
      while (this.t < t - 1e-6) { const d = Math.min(dt, t - this.t); this.t += d; this.step(d); }
      this.updateState(); this.needsDraw = true;
    }

    updateState() {
      this.p = this.progress(this.t);
      this.T = this.temperatureAt(this.t);
      this.phase = this.t < this.tPour ? 'pour' : this.t < this.tEnd ? 'react' : 'done';
      if (this.onFrame) this.onFrame(this);
    }

    loop(now) {
      const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
      this.last = now;
      this.clock += dt;
      this.ripples = this.ripples.filter((r) => this.clock - r.t0 < 2.4);
      this.shocks = this.shocks.filter((r) => this.clock - r.t0 < 0.9);
      this.stir = Math.max(0, this.stir - dt * 0.55);
      if (this.res) this.rodPhase = (this.rodPhase || 0) + dt * 7 * this.rodWeight() * (this.running ? Math.min(2, this.userSpeed) : this.stir > 0.05 ? 1 : 0);
      if (this.running && this.res) {
        this.t += dt * this.userSpeed;
        if (this.t >= this.tTotal) { this.t = this.tTotal; this.running = false; this.done = true; }
        this.step(dt * this.userSpeed);
        this.updateState();
        this.needsDraw = true;
      } else if (this.res) {
        this.step(dt * 0.4, true);
        this.needsDraw = true;
      }
      if (this.needsDraw) { this.draw(); this.needsDraw = false; }
      requestAnimationFrame(this.loop);
    }

    // ------------------------------------------------------------ simulation step
    step(dt, idle) {
      const res = this.res, fx = this.fx, p = this.progress(this.t);
      if (!idle) this.computeLevel();
      const surf = this.surfaceY();
      // temperature trace
      if (!idle && this.t - this.lastGraph > 0.12) { this.graph.push([this.t, this.temperatureAt(this.t)]); this.lastGraph = this.t; }
      // bubbles
      if (!idle) {
        const gas = fx.gas;
        const env = p <= 0 ? 0 : (p < 0.1 ? p / 0.1 : 1 - (p - 0.1) / 0.9 * 0.82);
        let rate = (gas ? gas.rate : 0) * env;
        if (fx.boil) rate = Math.max(rate, this.phase !== 'pour' ? 0.9 : 0);
        if (fx.consumeLiquid) rate = 0;
        if (res.reacts && rate > 0 && !this.dry) {
          const n = rate * 55 * dt;
          let cnt = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
          while (cnt-- > 0) this.spawnBubble(gas || { color: null });
        }
        if (res.reacts && this.dry && gas && gas.rate > 0 && p > 0) {
          const n = gas.rate * env * 30 * dt;
          let cnt = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
          while (cnt-- > 0) this.fumes.push({ x: 400 + rnd(-30, 30), y: 340, vy: rnd(-40, -75), vx: rnd(-8, 8), a: 0.5, r: rnd(8, 16), c: gas.color || (gas.steam ? '#e8eef2' : '#d8dde2') });
        }
        // fumes above beaker
        if (fx.fumes && p > 0 && p < 0.95 && !(fx.fumes.late && p < 0.3)) {
          const n = (fx.fumes.amount || 0.5) * 18 * dt;
          let cnt = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
          while (cnt-- > 0) this.fumes.push({ x: this.dry ? 400 + rnd(-30, 30) : BX + rnd(20, BW - 20), y: this.dry ? 330 : BTOP - 4, vy: rnd(-26, -50), vx: rnd(-10, 10), a: rnd(0.25, 0.5), r: rnd(10, 22), c: fx.fumes.color });
        }
        if (fx.gas && fx.gas.color && p > 0.02 && p < 0.9 && !this.dry && Math.random() < 0.3 * dt * 60 * fx.gas.rate) {
          this.fumes.push({ x: BX + rnd(20, BW - 20), y: BTOP - 4, vy: rnd(-20, -40), vx: rnd(-8, 8), a: 0.4, r: rnd(10, 20), c: fx.gas.color });
        }
        if (fx.sparks && p > 0.02 && p < 0.9) {
          const n = 70 * dt;
          let cnt = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
          while (cnt-- > 0) { const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05); const sp = rnd(80, 220); this.sparks.push({ x: 400 + rnd(-25, 25), y: this.dry ? 345 : surf, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(0.4, 0.9), c: fx.glow || '#ffd27a' }); }
        }
      }
      // update bubbles
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.y -= b.vy * dt * (1 + this.stir * 0.8); b.x += Math.sin(this.t * 3 + b.ph) * 12 * dt + (Math.random() - 0.5) * this.stir * 60 * dt;
        if (b.y < surf) {
          if (Math.random() < 0.35) this.mist.push({ x: b.x, y: surf, vx: rnd(-20, 20), vy: rnd(-40, -20), life: 0.35, c: b.c });
          this.bubbles.splice(i, 1);
        }
      }
      for (let i = this.mist.length - 1; i >= 0; i--) { const m = this.mist[i]; m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 160 * dt; m.life -= dt; if (m.life <= 0) this.mist.splice(i, 1); }
      for (let i = this.fumes.length - 1; i >= 0; i--) { const f = this.fumes[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.r += 10 * dt; f.a -= 0.18 * dt; if (f.a <= 0 || f.y < -20) this.fumes.splice(i, 1); }
      for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 300 * dt; s.life -= dt; if (s.life <= 0) this.sparks.splice(i, 1); }
      // precipitate particles
      if (fx.ppt && !idle) {
        const bottom = BBOT - 3 - this.sedHeight(), rw = this.useRod ? this.stirAt(this.t) : 0;
        const ex = this.entryOf(this.pourItems[this.pourItems.length - 1]), spread = lerp(16, BW * 0.6, smooth(p / 0.35));
        this.pptP.forEach((q) => {
          if (this.stir > 0.02 && q.started) { q.x = clamp(q.x + (Math.random() - 0.5) * this.stir * 70 * dt, BX + 8, BX + BW - 8); if (!q.settled) q.y -= this.stir * 18 * dt; }
          if (p < q.thr) { q.started = false; q.settled = false; return; }
          if (!q.started) {   // a new bit of solid appears inside the growing cloud around the point where the reagent came in
            q.started = true; q.settled = false; q.vx = rnd(-28, 28);
            q.x = clamp(ex + rnd(-spread, spread), BX + 8, BX + BW - 8);
            q.y = clamp(surf + 4 + rnd(0, 1) * (14 + spread * 1.1), surf + 3, BBOT - 8);
          }
          if (fx.ppt.noSettle) { q.x += Math.sin(this.t * 1.3 + q.ox) * 6 * dt; q.y += Math.cos(this.t * 1.1 + q.ox) * 5 * dt; q.y = clamp(q.y, surf + 4, BBOT - 6); }
          else if (!q.settled) {
            q.x = clamp(q.x + (q.vx || 0) * dt + Math.sin(this.rodPhase * 0.5 + q.ox) * 45 * rw * dt, BX + 6, BX + BW - 6); q.vx = (q.vx || 0) * (1 - Math.min(1, 1.6 * dt));
            q.y += q.vy * dt * (1 - 0.85 * rw); if (q.y >= bottom) { q.settled = true; q.y = bottom; }
          }
        });
      }
      // micro particles
      this.stepMicro(dt, idle);
    }

    spawnBubble(gas) {
      const strip = this.fx.metalStrip && !this.fx.metalFloat;
      let x;
      if (strip) x = 392 + rnd(-8, 22);
      else if (this.granules.length) x = BX + BW / 2 + rnd(-60, 60);
      else x = rnd(BX + 14, BX + BW - 14);
      const y = strip ? rnd(BBOT - 110, BBOT - 10) : BBOT - rnd(4, 14);
      this.bubbles.push({ x, y, vy: rnd(40, 95), r: rnd(1.8, 4.6), ph: rnd(0, 6), c: gas.color });
    }

    sedHeight() {
      if (!this.fx.ppt || this.fx.ppt.noSettle) return 0;
      const n = this.pptP.length || 1;
      const st = this.pptP.filter((q) => q.settled).length;
      let h = (st / n) * 38 * clamp(this.fx.ppt.amount, 0.35, 1);
      if (this.fx.ppt.redissolve) h *= 1 - smooth((this.p - 0.55) / 0.3);
      return h;
    }

    surfaceY() {
      if (this.dry) return BBOT - 20;
      return BBOT - this.level * (BH - 26);
    }

    stepMicro(dt, idle) {
      const [x0, y0, x1, y1] = this.mbox;
      const p = this.p == null ? 0 : this.p;
      const vanished = [];
      this.mp.forEach((q) => {
        if (q.role === 'r') {
          if (!idle && q.vis && p >= q.thr) { q.vis = false; q.gone = this.t; this.rings.push({ x: q.x, y: q.y, t: this.t, c: q.color }); }
          if (idle === undefined) {}
          if (this.t < 0.01) q.vis = true;
          if (!q.vis && p < q.thr) q.vis = true;
        } else if (q.role === 'p') {
          const should = p >= q.thr && this.phase !== 'pour';
          if (should && !q.vis) {
            q.vis = true; q.placed = false;
            const src = this.microR.filter((r) => !r.vis);
            const s = src.length ? src[Math.floor(Math.random() * src.length)] : q;
            q.x = s.x; q.y = s.y; q.vx = rnd(-30, 30); q.vy = rnd(-30, 30);
            this.rings.push({ x: q.x, y: q.y, t: this.t, c: q.color, big: true });
          }
          if (!should) q.vis = false;
        }
        if (!q.vis || q.fixed) return;
        if (q.role === 'p' && q.ph === 's') {
          q.x += (q.tx - q.x) * Math.min(1, dt * 2.2); q.y += (q.ty - q.y) * Math.min(1, dt * 2.2);
          return;
        }
        const g = q.role === 'p' && q.ph === 'g';
        q.vx += rnd(-90, 90) * dt; q.vy += rnd(-90, 90) * dt + (g ? -60 * dt : 0);
        let cap = g ? 90 : 55;
        if (this.view === 'micro' && this.ptr.in) {
          const dx = q.x - this.ptr.x, dy = q.y - this.ptr.y, dd = Math.hypot(dx, dy);
          if (dd < 95 && dd > 0.1) { const f = (1 - dd / 95) * 900 * dt; q.vx += (dx / dd) * f; q.vy += (dy / dd) * f; cap = 170; }
        }
        if (q.boost > 0) { q.boost -= dt; cap = 320; }
        const sp = Math.hypot(q.vx, q.vy);
        if (sp > cap) { q.vx *= cap / sp; q.vy *= cap / sp; }
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.x < x0 + q.r) { q.x = x0 + q.r; q.vx = Math.abs(q.vx); }
        if (q.x > x1 - q.r) { q.x = x1 - q.r; q.vx = -Math.abs(q.vx); }
        if (q.y > y1 - q.r) { q.y = y1 - q.r; q.vy = -Math.abs(q.vy); }
        if (q.y < y0 + q.r) {
          if (g) { q.vis = false; q.escaped = true; q.thr = 2; }
          else { q.y = y0 + q.r; q.vy = Math.abs(q.vy); }
        }
      });
      this.rings = this.rings.filter((r) => this.t - r.t < 0.7 && this.t >= r.t);
    }

    // ============================================================ DRAWING
    draw() {
      if (!this.res) return;
      this.drawMain();
      this.drawTempGraph();
      this.drawEnergy();
    }

    scaleCtx(ctx, cv) { ctx.setTransform(cv._s, 0, 0, cv._s, -(cv._ox || 0) * cv._s, -(cv._oy || 0) * cv._s); }

    drawMain() {
      const ctx = this.ctx;
      this.scaleCtx(ctx, this.cv, W);
      ctx.clearRect(0, 0, W, H);
      this.drawBackground(ctx);
      if (this.view === 'micro') this.drawMicro(ctx);
      else this.drawBeakerView(ctx);
    }

    drawBackground(ctx) {
      const d = this.dark;
      const g = ctx.createLinearGradient(0, 0, 0, BENCH);
      g.addColorStop(0, d ? '#170a2b' : '#eef3f8'); g.addColorStop(1, d ? '#2b1450' : '#dfe8f1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (this.view === 'micro') { return; }
      // bench
      const b = ctx.createLinearGradient(0, BENCH, 0, H);
      b.addColorStop(0, d ? '#3b2360' : '#b7a58b'); b.addColorStop(1, d ? '#24123f' : '#9c8a70');
      ctx.fillStyle = b; ctx.fillRect(0, BENCH, W, H - BENCH);
      ctx.fillStyle = d ? '#c07cf0' : '#cdbb9f'; ctx.globalAlpha = d ? 0.55 : 1; ctx.fillRect(0, BENCH, W, 2); ctx.globalAlpha = 1; if (d) { const gl = ctx.createLinearGradient(0, BENCH - 40, 0, BENCH); gl.addColorStop(0, 'rgba(206,114,245,0)'); gl.addColorStop(1, 'rgba(206,114,245,.16)'); ctx.fillStyle = gl; ctx.fillRect(0, BENCH - 40, W, 40); }
    }

    // ---------------------------------------------------------- beaker view
    shelfPositions() {
      const n = this.pourItems.length;
      const xs = [];
      const span = Math.min(204, 70 * Math.max(0, n - 1));
      const start = 150 - span / 2;
      for (let i = 0; i < n; i++) xs.push(n === 1 ? 150 : start + (span * i) / (n - 1));
      return xs;
    }

    pourState(i) {
      const t = this.t - i * this.PT;
      if (t < 0) return { u: 0, stage: 'shelf' };
      if (t > this.PT) return { u: 1, stage: 'shelf' };
      return { u: t / this.PT, stage: 'active' };
    }

    // liquid level from what has been poured in so far
    computeLevel() {
      const fx = this.fx, p = this.p || 0;
      let tgt = 0;
      this.pourItems.forEach((it, i) => {
        const ps = this.pourState(i);
        const frac = smooth((ps.u - 0.35) / 0.35);
        const v = it.kind === 'liquid' ? (it.id === 'h2o' ? 1.4 : 1) * VOL.liquid : VOL[it.kind];
        tgt += v * frac;
      });
      if (this.dry) tgt = 0;
      if (fx.consumeLiquid) tgt *= 1 - 0.7 * p;
      this.level = clamp(tgt, 0, 0.82);
    }

    drawBeakerView(ctx) {
      this.computeLevel();
      this.vortex = this.rodWeight();

      this.drawAmbient(ctx);
      this.drawStand(ctx);
      this.drawBurner(ctx);
      if (this.dry) this.drawCrucible(ctx); else this.drawBeaker(ctx);
      this.drawThermometer(ctx);
      this.drawShelf(ctx);
      this.drawEffectsOver(ctx);
      this.drawTimerBadges(ctx);
    }

    drawStand(ctx) {
      const d = this.dark;
      if (!this.hasHeat && !this.dry) {   // a lab jack (scissor lift) holds the beaker at working height
        const y0 = 408, y1 = BENCH - 6, ym = (y0 + y1) / 2;
        ctx.fillStyle = d ? '#9aa3b0' : '#7c8591'; ctx.fillRect(316, 402, 168, 6); ctx.fillRect(322, y1, 156, 6);
        ctx.strokeStyle = d ? '#7b8594' : '#59616d'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(336, y0); ctx.lineTo(464, y1); ctx.moveTo(336, y1); ctx.lineTo(464, y0); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(336, ym); ctx.lineTo(500, ym); ctx.stroke();
        ctx.fillStyle = d ? '#c9b8e6' : '#5d6874'; ctx.beginPath(); ctx.arc(400, ym, 4, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.roundRect(500, ym - 6, 9, 12, 3); ctx.fill();
        ctx.lineCap = 'butt'; ctx.lineWidth = 1;
        return;
      }
      ctx.strokeStyle = d ? '#7b8594' : '#59616d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(322, 408); ctx.lineTo(300, BENCH); ctx.moveTo(478, 408); ctx.lineTo(500, BENCH); ctx.moveTo(400, 408); ctx.lineTo(400, BENCH - 8); ctx.stroke();
      ctx.fillStyle = d ? '#aab3c0' : '#8c95a1'; ctx.fillRect(312, 402, 176, 5);
      ctx.strokeStyle = d ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
      for (let x = 318; x < 486; x += 8) { ctx.beginPath(); ctx.moveTo(x, 402); ctx.lineTo(x, 407); ctx.stroke(); }
    }

    drawBurner(ctx) {
      if (!this.hasHeat) return;
      const d = this.dark;
      ctx.fillStyle = d ? '#6b7380' : '#5b6470';
      ctx.fillRect(392, 424, 16, 32);
      ctx.beginPath(); ctx.ellipse(400, 458, 34, 8, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = d ? '#8a94a3' : '#7a8493'; ctx.fillRect(384, 424, 32, 4);
      const on = this.t >= this.tPour - 0.2 && this.t < this.tTotal - 1;
      if (on) this.flame(ctx, 400, 424, 0.9 + 0.1 * Math.sin(this.t * 9), '#4a8bff', '#ffd27a', 1);
    }

    flame(ctx, x, y, s, c1, c2, a) {
      const wob = Math.sin(this.t * 17 + x) * 3;
      for (let k = 0; k < 2; k++) {
        const h = (k ? 26 : 42) * s, w = (k ? 7 : 12) * s;
        const g = ctx.createLinearGradient(0, y, 0, y - h);
        g.addColorStop(0, rgba(k ? c1 : c2, 0.95 * a)); g.addColorStop(1, rgba(k ? c1 : c2, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.quadraticCurveTo(x - w * 0.9, y - h * 0.55, x + wob * (k ? 0.3 : 1), y - h);
        ctx.quadraticCurveTo(x + w * 0.9, y - h * 0.55, x + w, y);
        ctx.closePath(); ctx.fill();
      }
    }

    glassPath(ctx) {
      ctx.beginPath();
      ctx.moveTo(BX, BTOP); ctx.lineTo(BX, BBOT - 16); ctx.quadraticCurveTo(BX, BBOT, BX + 16, BBOT);
      ctx.lineTo(BX + BW - 16, BBOT); ctx.quadraticCurveTo(BX + BW, BBOT, BX + BW, BBOT - 16); ctx.lineTo(BX + BW, BTOP);
    }

    waveAt(x, surf) {
      let y = surf + Math.sin(x * 0.045 + this.clock * 2.1) * 1.3 + Math.sin(x * 0.11 - this.clock * 3.2) * 0.8;
      if (this.vortex > 0.01) { const dx = (x - 400) / 52; y += this.vortex * (7 * Math.exp(-dx * dx) - 2.2 + Math.sin(x * 0.09 - this.rodPhase) * 0.9); }   /* stirring: the surface dips in the middle and climbs the walls */
      for (let i = 0; i < this.ripples.length; i++) {
        const r = this.ripples[i], a = this.clock - r.t0, dx = Math.abs(x - r.x);
        y += r.amp * 7 * Math.exp(-a * 1.6) * Math.sin(dx * 0.13 - a * 11) * Math.exp(-dx * 0.011);
      }
      return y;
    }

    liquidPath(ctx, surf) {
      ctx.beginPath(); ctx.moveTo(BX, BBOT); ctx.lineTo(BX, this.waveAt(BX, surf));
      for (let x = BX + 4; x <= BX + BW; x += 4) ctx.lineTo(x, this.waveAt(x, surf));
      ctx.lineTo(BX + BW, BBOT); ctx.closePath();
    }

    overBeaker(q) { return q.x > BX && q.x < BX + BW && q.y > BTOP - 10 && q.y < BBOT; }

    onPointerMove(q) {
      if (this.view === 'micro') { this.cv.style.cursor = 'crosshair'; return; }
      const over = this.overBeaker(q) && !this.dry;
      this.cv.style.cursor = over ? 'pointer' : 'default';
      if (over && this.level > 0.05 && q.y > this.surfaceY() - 10 && this.clock - this.lastRip > 0.14) {
        this.lastRip = this.clock; this.ripples.push({ x: q.x, t0: this.clock, amp: 0.35 });
      }
    }

    onPointerDown(q) {
      if (!this.res) return;
      if (this.view === 'micro') {
        this.shocks.push({ x: q.x, y: q.y, t0: this.clock });
        this.mp.forEach((m) => {
          if (!m.vis || m.fixed || (m.role === 'p' && m.ph === 's')) return;
          const dx = m.x - q.x, dy = m.y - q.y, dd = Math.hypot(dx, dy);
          if (dd < 200 && dd > 0.1) { const f = (1 - dd / 200) * 330; m.vx += (dx / dd) * f; m.vy += (dy / dd) * f; m.boost = 0.7; }
        });
        return;
      }
      if (!this.overBeaker(q) || this.dry) return;
      const surf = this.surfaceY();
      this.ripples.push({ x: clamp(q.x, BX + 10, BX + BW - 10), t0: this.clock, amp: 1.7 });
      this.stir = 1;
      if (this.level > 0.05) {
        for (let i = 0; i < 12; i++) this.bubbles.push({ x: q.x + rnd(-12, 12), y: Math.max(surf + 6, Math.min(BBOT - 6, q.y)) + rnd(0, 12), vy: rnd(60, 120), r: rnd(1.8, 4), ph: rnd(0, 6), c: null });
        // stirring lifts settled precipitate back into the liquid
        this.pptP.forEach((m) => { if (m.settled && Math.random() < 0.6) { m.settled = false; m.y = BBOT - rnd(10, 60); } });
      }
    }

    drawAmbient(ctx) {
      const T = this.T == null ? 25 : this.T, heat = clamp((T - 25) / 35, -1, 1), cy = this.dry ? 372 : BBOT - 80;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (this.level > 0.05 && !this.dry) {
        const col = this.liquidColorNow();
        const g = ctx.createRadialGradient(400, cy + 10, 10, 400, cy + 10, 260);
        g.addColorStop(0, rgba(col, 0.3 * Math.min(1, this.level * 1.7))); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.fillRect(100, 60, 600, 420);
      }
      if (heat > 0.04) {
        const g = ctx.createRadialGradient(400, cy, 10, 400, cy, 300);
        g.addColorStop(0, rgba('#ff8f6e', 0.34 * heat)); g.addColorStop(1, rgba('#ff8f6e', 0));
        ctx.fillStyle = g; ctx.fillRect(60, 40, 680, 440);
        /* heat shimmer only when the liquid is really hot (above about 45 °C); a few degrees of warming is invisible in a real beaker */
        const sh = clamp((T - 45) / 20, 0, 1);
        ctx.strokeStyle = rgba('#ffc8a0', 0.16 * sh); ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = 0; i < (sh > 0.02 ? 6 : 0); i++) {
          const bx = 330 + i * 28, off = (this.clock * 40 + i * 37) % 120;
          ctx.beginPath();
          for (let k = 0; k <= 8; k++) { const y = BTOP - 6 - off - k * 9, x = bx + Math.sin(k * 0.9 + this.clock * 3 + i) * 5; if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.stroke();
        }
      } else if (heat < -0.04) {
        const g = ctx.createRadialGradient(400, cy, 10, 400, cy, 300);
        g.addColorStop(0, rgba('#7ab8ff', 0.3 * -heat)); g.addColorStop(1, rgba('#7ab8ff', 0));
        ctx.fillStyle = g; ctx.fillRect(60, 40, 680, 440);
        ctx.strokeStyle = rgba('#dff0ff', 0.8 * -heat); ctx.lineWidth = 1.4;
        for (let i = 0; i < 16; i++) {
          const x = BX - 24 + ((i * 41) % (BW + 48)), y = BTOP + ((i * 59) % 250), a = 0.35 + 0.65 * Math.abs(Math.sin(this.clock * 2.2 + i)), r = 2 + (i % 3) * 1.6;
          ctx.globalAlpha = a * -heat;
          ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    liquidColorNow() {
      const p = this.p;
      let c = this.c0;
      if (this.res.reacts !== false || this.indActive) c = C.absMix(this.c0, this.c1, smooth(p * 1.25));
      return c;
    }

    drawBeaker(ctx) {
      const fx = this.fx, p = this.p, surf = this.surfaceY();
      const d = this.dark;
      // back glass tint
      ctx.save();
      this.glassPath(ctx); ctx.lineTo(BX, BTOP); ctx.closePath();
      ctx.fillStyle = d ? 'rgba(180,210,240,.06)' : 'rgba(200,225,245,.25)'; ctx.fill();
      ctx.clip();
      // liquid
      if (this.level > 0.005) {
        // the new colour spreads out from where the reagent goes in, then fills the beaker
        const sp = this.spreadColours(surf);
        const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r);
        g.addColorStop(0, rgba(sp.b, 0.86)); g.addColorStop(0.55, rgba(sp.b, 0.86)); g.addColorStop(1, rgba(sp.a, 0.86));
        ctx.fillStyle = g; this.liquidPath(ctx, surf); ctx.fill();
        const dg = ctx.createLinearGradient(0, surf, 0, BBOT);   /* deeper liquid looks a little darker */
        dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(10,20,40,.1)');
        ctx.fillStyle = dg; this.liquidPath(ctx, surf); ctx.fill();
        // milky cloud for suspended precipitate: it starts where the reagent comes in and billows out
        if (fx.ppt) {
          let cloud;
          if (fx.ppt.noSettle) cloud = clamp(fx.ppt.amount, 0, 1) * 0.55 * smooth(p * 2);
          else { const n = this.pptP.length || 1; const susp = this.pptP.filter((q) => q.started && !q.settled).length / n; cloud = Math.max(susp * 0.75, 0.2 * smooth(p * 1.5)) * clamp(fx.ppt.amount + 0.2, 0, 1); }   /* fine particles keep the liquid milky long after most has settled */
          if (fx.ppt.redissolve) cloud *= 1 - smooth((p - 0.55) / 0.3);
          if (cloud > 0.01) {
            const r = lerp(30, 340, smooth(p / 0.3)), cg = ctx.createRadialGradient(sp.x, sp.y + 10, 0, sp.x, sp.y + 10, r);
            cg.addColorStop(0, rgba(fx.ppt.color, Math.min(0.92, cloud * 1.35))); cg.addColorStop(0.6, rgba(fx.ppt.color, cloud)); cg.addColorStop(1, rgba(fx.ppt.color, cloud * (0.15 + 0.85 * smooth(p / 0.3))));
            ctx.fillStyle = cg; this.liquidPath(ctx, surf); ctx.fill();
          }
        }
        // surface shine
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let x = BX; x <= BX + BW; x += 4) { const y = this.waveAt(x, surf); if (x === BX) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      }
      // sediment
      const sh = this.sedHeight();
      if (sh > 0.5) {
        // shaded so that even a white precipitate stands out against a pale liquid
        const sg = ctx.createLinearGradient(0, BBOT - sh - 4, 0, BBOT);
        sg.addColorStop(0, rgba(C.mix(fx.ppt.color, '#ffffff', 0.25), 1)); sg.addColorStop(1, rgba(C.mix(fx.ppt.color, '#5a6478', 0.32), 1));
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.moveTo(BX, BBOT);
        const n = this.sedLayer.length, top = [];
        for (let i = 0; i <= n; i++) { const x = BX + (BW * i) / n; const y = BBOT - 2 - sh * this.sedLayer[Math.min(i, n - 1)]; top.push([x, y]); }
        const curve = (move) => { if (move) ctx.moveTo(top[0][0], top[0][1]); else ctx.lineTo(top[0][0], top[0][1]); for (let i = 1; i < top.length - 1; i++) { const mx = (top[i][0] + top[i + 1][0]) / 2, my = (top[i][1] + top[i + 1][1]) / 2; ctx.quadraticCurveTo(top[i][0], top[i][1], mx, my); } ctx.lineTo(top[top.length - 1][0], top[top.length - 1][1]); };
        ctx.beginPath(); ctx.moveTo(BX, BBOT); ctx.lineTo(top[0][0], top[0][1]); curve(); ctx.lineTo(BX + BW, BBOT); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(40,50,72,.5)'; ctx.lineWidth = 1.4; ctx.beginPath(); curve(true); ctx.stroke();
        // curdy lumps along the top of the layer, each with a light top and a shadowed underside
        for (let i = 1; i < top.length - 1; i += 2) { const x = top[i][0], y = top[i][1] + 1.5, r = 2.2 + (i % 3) * 0.8; ctx.fillStyle = rgba(C.mix(fx.ppt.color, '#5a6478', 0.3), 0.9); ctx.beginPath(); ctx.arc(x + 0.8, y + 1.2, r, 0, 6.3); ctx.fill(); ctx.fillStyle = rgba(C.mix(fx.ppt.color, '#ffffff', 0.3), 1); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); }
      }
      // suspended ppt particles
      if (fx.ppt) {
        const fade = fx.ppt.redissolve ? 1 - smooth((p - 0.55) / 0.3) : 1;
        ctx.fillStyle = rgba(fx.ppt.color, 0.9 * fade); ctx.strokeStyle = 'rgba(40,55,85,' + (0.3 * fade) + ')'; ctx.lineWidth = 0.8;
        this.pptP.forEach((q) => {   /* each bit of precipitate is a small irregular floc, not a bead */
          if (!q.started || q.settled || fade <= 0.02) return;
          ctx.beginPath();
          for (let k = 0; k < 3; k++) { const ox = Math.cos(q.ox + k * 2.1) * q.s * 0.85, oy = Math.sin(q.ox * 1.7 + k * 2.1) * q.s * 0.6, r = q.s * (0.75 + 0.15 * k); ctx.moveTo(q.x + ox + r, q.y + oy); ctx.arc(q.x + ox, q.y + oy, r, 0, 6.3); }
          ctx.fill(); ctx.stroke();
        });
      }
      // solid granules
      this.drawGranules(ctx);
      // metal pieces
      this.drawMetals(ctx, surf);
      // bubbles
      this.bubbles.forEach((b) => {
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.3);
        ctx.fillStyle = b.c ? rgba(b.c, 0.55) : 'rgba(255,255,255,.45)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.8; ctx.stroke();
      });
      // brisk effervescence: a ring of tiny bubbles (froth) gathers on the surface
      const gasR = fx.gas && this.res.reacts && !fx.consumeLiquid ? fx.gas.rate * (p <= 0 ? 0 : p < 0.1 ? p / 0.1 : 1 - ((p - 0.1) / 0.9) * 0.82) : 0;
      if (gasR > 0.15 && this.level > 0.05) {
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.7;
        const nf = Math.round(46 * Math.min(1, gasR));
        for (let i = 0; i < nf; i++) { const x = BX + 6 + ((i * 37.3) % (BW - 12)), r = 1.4 + ((i * 7) % 5) * 0.45, y = this.waveAt(x, surf) - r * 0.6 + Math.sin(this.clock * 9 + i * 1.7) * 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.stroke(); }
      }
      // hot liquid: water condenses as a fog on the cooler glass above it
      const steamK = this.steamAmount();
      if (steamK > 0.02) {
        const fg = ctx.createLinearGradient(0, BTOP, 0, surf);
        fg.addColorStop(0, 'rgba(235,242,250,' + (0.05 * steamK) + ')'); fg.addColorStop(1, 'rgba(235,242,250,' + (0.32 * steamK) + ')');
        ctx.fillStyle = fg; ctx.fillRect(BX, BTOP, BW, surf - BTOP);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * steamK) + ')';
        for (let i = 0; i < 18; i++) { const y = BTOP + 8 + ((i * 47) % Math.max(10, surf - BTOP - 12)), x = i % 2 ? BX + 4 + (i % 3) : BX + BW - 5 - (i % 3); ctx.beginPath(); ctx.arc(x, y, 1.3 + (i % 3) * 0.5, 0, 6.3); ctx.fill(); }
      }
      // gas flowing in (CO2 into limewater) through a delivery tube
      if (fx.gasIn && this.t >= this.tPour - 0.6) {
        const tx = BX + BW * 0.62, d2 = this.dark;
        ctx.strokeStyle = d2 ? 'rgba(210,230,250,.75)' : 'rgba(70,100,130,.75)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx, BBOT - 10); ctx.lineTo(tx, BTOP - 70); ctx.stroke();
        ctx.strokeStyle = d2 ? 'rgba(23,10,43,.9)' : 'rgba(238,243,248,.9)'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'butt';
      }
      if (fx.gasIn && this.phase !== 'pour' && p < 0.95) {
        for (let i = 0; i < 6; i++) {
          const k = (this.t * 1.6 + i / 6) % 1;
          ctx.beginPath(); ctx.arc(BX + BW * 0.62 + Math.sin(k * 9 + i) * 4, BBOT - 6 - k * (BBOT - surf - 6), 2.6 + (1 - k), 0, 6.3);
          ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
        }
      }
      ctx.restore();
      this.drawRod(ctx, surf);
      // boiling shimmer
      if (fx.boil && this.phase !== 'pour') {
        for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(BX + 40 + i * 60, surf + 2, 8 + 3 * Math.sin(this.t * 8 + i), Math.PI, 2 * Math.PI); ctx.stroke(); }
      }
      // glass outline and highlights
      ctx.strokeStyle = d ? 'rgba(210,230,250,.75)' : 'rgba(70,100,130,.75)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      this.glassPath(ctx); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(BX - 8, BTOP - 5); ctx.lineTo(BX + 2, BTOP); ctx.moveTo(BX + BW + 8, BTOP - 5); ctx.lineTo(BX + BW - 2, BTOP); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(BX + 12, BTOP + 18); ctx.lineTo(BX + 12, BBOT - 40); ctx.stroke();
      // graduation marks
      ctx.strokeStyle = d ? 'rgba(220,235,255,.55)' : 'rgba(40,70,100,.5)'; ctx.lineWidth = 1.5; ctx.fillStyle = ctx.strokeStyle; ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'left';
      [[0.25, '50'], [0.5, '100'], [0.75, '150']].forEach(([f, l]) => { const y = BBOT - f * (BH - 26); ctx.beginPath(); ctx.moveTo(BX + BW - 20, y); ctx.lineTo(BX + BW - 4, y); ctx.stroke(); ctx.fillText(l, BX + BW - 42, y + 3); });
      // a cold beaker: dew condenses on the outside below the liquid line, and below 0 °C it freezes to frost
      const T = this.T == null ? 25 : this.T, dew = clamp((18 - T) / 10, 0, 1), frost = clamp((2 - T) / 10, 0, 1);
      if (dew > 0.02 && this.level > 0.05) {
        for (let i = 0; i < 34; i++) {
          const side = i % 2 ? 1 : -1, y = surf + 6 + ((i * 53) % Math.max(8, BBOT - surf - 10)), x = side > 0 ? BX + BW + 2.5 : BX - 2.5, r = 1.6 + (i % 4) * 0.55;
          ctx.fillStyle = 'rgba(200,225,250,' + (0.7 * dew) + ')'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r, 0, 0, 6.3); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * dew) + ')'; ctx.beginPath(); ctx.arc(x - 0.4, y - r * 0.35, r * 0.3, 0, 6.3); ctx.fill();
        }
      }
      if (frost > 0.02) {
        ctx.strokeStyle = 'rgba(240,248,255,' + (0.9 * frost) + ')'; ctx.lineWidth = 4 + 3 * frost;
        ctx.beginPath(); ctx.moveTo(BX - 2, BBOT - 70 * frost); ctx.lineTo(BX - 2, BBOT - 14); ctx.quadraticCurveTo(BX - 2, BBOT + 2, BX + 14, BBOT + 2); ctx.lineTo(BX + BW - 14, BBOT + 2); ctx.quadraticCurveTo(BX + BW + 2, BBOT + 2, BX + BW + 2, BBOT - 14); ctx.lineTo(BX + BW + 2, BBOT - 70 * frost); ctx.stroke();
        ctx.lineWidth = 1;
      }
    }

    // colours for the liquid: a (far from the inflow), b (near it), spreading over radius r from (x, y)
    spreadColours(surf) {
      const n = this.pourItems.length, y = surf + 8;
      if (this.phase === 'pour' && n) {
        let i = 0;
        for (let k = 0; k < n; k++) if (this.t >= k * this.PT + this.PT * 0.38) i = k;
        const u = clamp((this.t - i * this.PT) / this.PT, 0, 1), f = smooth((u - 0.38) / 0.62);
        const b = this.cStage[i + 1], a = i === 0 ? b : this.cStage[i];
        return { a, b, x: this.entryOf(this.pourItems[i]), y, r: lerp(12, 330, f) };
      }
      const p = this.p, x = this.entryOf(this.pourItems[n - 1]);
      if (this.res.reacts === false && !this.indActive) return { a: this.c0, b: this.c0, x, y, r: 300 };
      return { a: C.absMix(this.c0, this.c1, smooth(p * 1.25)), b: C.absMix(this.c0, this.c1, smooth(Math.min(1, p * 3))), x, y, r: lerp(26, 340, smooth(p * 1.6)) };
    }

    steamAmount() {
      if (this.dry || this.level < 0.05) return 0;
      const T = this.T == null ? 25 : this.T;
      return Math.max(clamp((T - 40) / 35, 0, 1), this.fx.boil && this.phase !== 'pour' ? 1 : 0);
    }

    // the glass stirring rod: rests against the rim, circles through the liquid while stirring (bent by refraction below the surface)
    drawRod(ctx, surf) {
      if (!this.useRod) return;
      const w = this.rodWeight(), k = smooth(w * 1.6), th = this.rodPhase, R = 46, d = this.dark;
      const tx = lerp(BX + 44, 400 + R * Math.cos(th), k), ty = lerp(BBOT - 7, BBOT - 24 + 6 * Math.sin(th), k);
      const hx = lerp(BX - 4, 414 + 0.3 * R * Math.cos(th), k), hy = lerp(BTOP - 62, BTOP - 80, k);
      const glass = d ? 'rgba(215,235,255,.8)' : 'rgba(105,135,165,.85)';
      const seg = (x0, y0, x1, y1, a) => {
        ctx.globalAlpha = a; ctx.lineCap = 'round';
        ctx.strokeStyle = glass; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x0 - 1.2, y0); ctx.lineTo(x1 - 1.2, y1); ctx.stroke();
        ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      };
      const wet = this.level > 0.02 && surf < ty;
      if (!wet) { seg(hx, hy, tx, ty, 1); return; }
      const s = clamp((surf - hy) / (ty - hy), 0, 1), sx = lerp(hx, tx, s), shift = (tx - hx) * 0.18 + 3;   /* the part under water looks displaced */
      seg(hx, hy, sx, surf, 1);
      seg(sx + shift * 0.15, surf + 1, tx + shift, ty, 0.6);
    }

    drawGranules(ctx) {
      const fx = this.fx, p = this.p;
      this.granules.forEach((gr) => {
        const it = this.items[gr.item];
        const ps = this.pourState(this.pourItems.indexOf(it));
        const pr = this.pourItems.indexOf(it) < 0 ? 1 : (ps.stage === 'shelf' && ps.u === 0 ? 0 : smooth((ps.u - 0.35) / 0.3));
        if (pr <= 0.01 || gr.vanish > pr + 0.001 && pr < 1) return;
        const consume = fx.solidConsume != null ? fx.solidConsume : 1;
        // consumed granules disappear as the reaction progresses
        if (it.kind === 'solid' || this.dry) {
          if (p * consume > gr.vanish && consume > 0 && this.res.reacts) return;
        }
        let col = it.chem.color || '#cccccc';
        if (fx.solidFrom && (it.kind === 'solid' || it.kind === 'metal')) col = fx.solidFrom;
        if (fx.solidEnd && (it.kind === 'solid' || it.kind === 'metal')) col = C.mix(col, fx.solidEnd, smooth(p * 1.5));
        const base = this.dry ? 396 : BBOT - 3;
        const w = this.dry ? 34 : 82;
        const cx = this.dry ? 400 : BX + BW / 2;
        const pile = this.dry ? 16 : 20;
        const hx = gr.x * w, hy = (1 - Math.abs(gr.x) * 0.7) * gr.y * pile;
        ctx.fillStyle = col; ctx.globalAlpha = 0.95;
        ctx.beginPath(); ctx.arc(cx + hx + (it.kind === 'metal' ? 0 : 0), base - 3 - hy, gr.r * (this.dry ? 1.1 : 1), 0, 6.3); ctx.fill();
        ctx.globalAlpha = 1;
      });
    }

    drawMetals(ctx, surf) {
      const fx = this.fx, p = this.p;
      let k = 0;
      this.items.forEach((it, idx) => {
        if (it.kind !== 'metal' || this.dry) return;
        const pi = this.pourItems.indexOf(it);
        const ps = this.pourState(pi);
        const inBeaker = ps.u > 0.4 || this.t >= (pi + 1) * this.PT;
        if (!inBeaker) return;
        const M = C.METAL[it.chem.metal];
        const consume = this.res.reacts ? 0.75 : 0;
        const fall = smooth((ps.u - 0.4) / 0.2);
        if (fx.metalFloat) {
          const r = 11 * (1 - 0.85 * p * (this.res.reacts ? 1 : 0));
          if (r < 0.8) return;
          const cx = BX + BW / 2 + Math.sin(this.t * 2.1 + k) * 55 * smooth(p * 6) * (1 - p * 0.3);
          const cy = surf - 4 + (1 - fall) * -30 + Math.sin(this.t * 7) * 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3); ctx.fillStyle = M.color; ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.3, 0, 6.3); ctx.fill();
          if (fx.burn && p > 0.02 && p < 0.9) this.flame(ctx, cx, cy - r * 0.4, 0.5 + 0.2 * Math.sin(this.t * 11), fx.burn.color, fx.burn.color, 0.8);
        } else if (fx.metalStrip || true) {
          const frac = 1 - consume * p;
          const sx = 380 + k * 34, h = 130 * frac, w = it.chem.metal === 'mg' ? 8 : 15;
          const top = BBOT - 4 - h;
          const y = lerp(top - 100, top, fall);
          ctx.save();
          let col = M.color;
          ctx.fillStyle = col;
          if (it.chem.metal === 'mg') { ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); for (let j = 0; j <= 12; j++) { const yy = y + (h * j) / 12; const xx = sx + 7 + Math.sin(j * 1.1) * 5; if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); } ctx.stroke(); }
          else { ctx.fillRect(sx, y, w, h + (BBOT - 4 - top - h) * 0); }
          if (fx.deposit && p > 0) {
            ctx.fillStyle = rgba(fx.deposit.color, smooth(p * 1.5) * 0.95);
            if (it.chem.metal === 'mg') { ctx.fillRect(sx + 3, y, 8, h); } else ctx.fillRect(sx - 2, y, w + 4, h);
            ctx.strokeStyle = rgba(fx.deposit.color, smooth(p * 1.5)); ctx.lineWidth = 1.8;
            this.branches.forEach((b) => {
              const grow = clamp(p * 1.4 - b.y * 0.4, 0, 1);
              if (grow <= 0) return;
              const bx = sx + (b.side > 0 ? w : 0), by = y + b.y * h;
              ctx.beginPath(); ctx.moveTo(bx, by);
              const ex = bx + b.side * b.len * grow, ey = by + Math.sin(b.a) * b.len * 0.6 * grow;
              ctx.lineTo(ex, ey); ctx.lineTo(ex + b.side * 5 * grow, ey - 7 * grow); ctx.moveTo(ex, ey); ctx.lineTo(ex + b.side * 5 * grow, ey + 6 * grow); ctx.stroke();
            });
          }
          ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(sx + 2, y, 3, h);
          ctx.restore();
        }
        k++;
      });
      // burning on top for liquids (ethanol)
      if (fx.burn && !fx.metalFloat && this.phase !== 'pour' && p < 0.95) {
        for (let i = 0; i < 5; i++) this.flame(ctx, BX + 40 + i * 30, surf - 1, (0.7 + 0.25 * Math.sin(this.t * 9 + i * 2)) * fx.burn.size * 1.3, fx.burn.color, '#d6ebff', 0.7);
      }
    }

    drawCrucible(ctx) {
      const fx = this.fx, p = this.p, d = this.dark;
      ctx.beginPath(); ctx.moveTo(336, 346); ctx.lineTo(464, 346); ctx.lineTo(440, 398); ctx.lineTo(360, 398); ctx.closePath();
      ctx.fillStyle = d ? '#d5cfc3' : '#ece6da'; ctx.fill(); ctx.strokeStyle = '#a89f8e'; ctx.lineWidth = 3; ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.moveTo(340, 350); ctx.lineTo(460, 350); ctx.lineTo(437, 394); ctx.lineTo(363, 394); ctx.closePath(); ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(330, 350, 140, 50);
      this.drawGranules(ctx);
      ctx.restore();
      if (fx.glow && p > 0.1) {
        const g = ctx.createRadialGradient(400, 372, 4, 400, 372, 60);
        g.addColorStop(0, rgba(fx.glow, 0.9 * (1 - p * 0.5))); g.addColorStop(1, rgba(fx.glow, 0));
        ctx.fillStyle = g; ctx.fillRect(330, 310, 140, 120);
      }
      if (fx.burn && p > 0.02 && p < 0.95) this.flame(ctx, 400, 350, 1, fx.burn.color, '#fff', 0.8);
    }

    // digital thermometer: a steel probe in the liquid, its cable running to the meter on the bench
    drawThermometer(ctx) {
      const d = this.dark;
      const tip = this.dry ? [452, 366] : [BX + BW - 36, BBOT - 16], top = this.dry ? [508, 290] : [BX + BW + 2, BTOP - 64];
      const hdl = [lerp(top[0], tip[0], 0.16), lerp(top[1], tip[1], 0.16)];
      // cable
      ctx.strokeStyle = d ? '#3a3f4a' : '#4a505a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.bezierCurveTo(top[0] + 26, top[1] - 26, 610, 300, 586, 402); ctx.stroke();
      // probe: steel stem, black handle
      ctx.strokeStyle = d ? '#c3ccd8' : '#8a94a2'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(hdl[0], hdl[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      ctx.strokeStyle = d ? '#20242c' : '#2c313a'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(hdl[0], hdl[1]); ctx.stroke();
      ctx.lineCap = 'butt'; ctx.lineWidth = 1;
      // meter
      const T = this.T == null ? 25 : this.T, hot = T > 27, cold = T < 23;
      ctx.fillStyle = d ? '#2d2540' : '#4a5260'; ctx.beginPath(); ctx.roundRect(538, 398, 96, 62, 9); ctx.fill();
      ctx.strokeStyle = d ? 'rgba(206,114,245,.55)' : 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#0b1410'; ctx.beginPath(); ctx.roundRect(545, 405, 82, 30, 5); ctx.fill();
      ctx.fillStyle = hot ? '#ff8a6e' : cold ? '#7ab8ff' : '#7cf0b4'; ctx.font = '700 15px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center';
      const arrow = T > this.T0 + 0.6 ? '▲' : T < this.T0 - 0.6 ? '▼' : '';
      ctx.fillText((T > 150 ? Math.round(T) + '' : T.toFixed(1)) + '°C', 581, 425);
      if (arrow) { ctx.font = '700 9px system-ui, sans-serif'; ctx.fillText(arrow, 621, 416); }
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '600 9px system-ui, sans-serif'; ctx.fillText('THERMOMETER', 586, 450);
    }

    drawShelf(ctx) {
      const xs = this.shelfPositions();
      this.pourItems.forEach((it, i) => {
        const ps = this.pourState(i);
        const sx = xs[i];
        this.drawBottle(ctx, it, sx, ps, i);
      });
      if (this.hasHeat) {
        ctx.fillStyle = this.dark ? '#f5c26b' : '#c5701b'; ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Bunsen burner', 400, 482);
      }
    }

    bottleDims(it) {
      switch (it.kind) {
        case 'solid': case 'metal': return { w: 56, h: 62, neck: 18 };
        case 'gas': return { w: 40, h: 110, neck: 12 };
        case 'drop': return { w: 28, h: 50, neck: 10 };
        default: return { w: 46, h: 88, neck: 14 };
      }
    }

    // indicator: an amber dropper bottle; its Pasteur pipette is lifted over the beaker and a few drops are squeezed in
    drawDropper(ctx, it, sx, ps) {
      const d = this.dark, dm = this.bottleDims(it), base = BENCH - 8, top = base - dm.h + 12;
      ctx.fillStyle = d ? 'rgba(170,95,35,.8)' : 'rgba(150,80,25,.85)'; ctx.strokeStyle = d ? 'rgba(255,220,180,.6)' : 'rgba(90,50,20,.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx - 5, top - 8); ctx.lineTo(sx - 5, top - 2); ctx.lineTo(sx - dm.w / 2, top + 6); ctx.lineTo(sx - dm.w / 2, base); ctx.lineTo(sx + dm.w / 2, base); ctx.lineTo(sx + dm.w / 2, top + 6); ctx.lineTo(sx + 5, top - 2); ctx.lineTo(sx + 5, top - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - dm.w / 2 + 3, top + 14, dm.w - 6, 12); ctx.fillStyle = '#1d2733'; ctx.font = '700 7px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(it.chem.f, sx, top + 23);
      const u = ps.stage === 'active' ? ps.u : 0, mv = ps.stage !== 'active' ? 0 : u < 0.22 ? smooth(u / 0.22) : u > 0.8 ? 1 - smooth((u - 0.8) / 0.18) : 1;
      const home = [sx, top - 30], work = [this.entryOf(it), BTOP - 62];
      const px = lerp(home[0], work[0], mv), py = lerp(home[1], work[1], mv) - Math.sin(Math.PI * mv) * 40;
      const surf = this.surfaceY(), tipY = py + 74, drops = [0.36, 0.5, 0.64];
      let squeeze = 0;
      drops.forEach((ud, j) => {
        squeeze = Math.max(squeeze, 1 - Math.min(1, Math.abs(u - ud) / 0.05));
        const a = (u - ud) / 0.1;
        if (ps.stage === 'active' && a > 0 && a < 1) {
          const col = C.indColor(it.id, this.ph0 == null ? 7 : this.ph0) || '#e9f2f8';
          ctx.fillStyle = rgba(col, 0.95); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.ellipse(work[0], lerp(tipY + 3, surf, a * a), 2.4, 3.2, 0, 0, 6.3); ctx.fill(); ctx.stroke();
        }
        if (ps.stage === 'active' && a >= 1 && a < 1.6 && this.dropRip !== it.id + j && this.level > 0.03) { this.dropRip = it.id + j; this.ripples.push({ x: work[0], t0: this.clock, amp: 0.6 }); }
      });
      // the pipette: glass tube with a narrow tip, red rubber teat on top
      ctx.strokeStyle = d ? 'rgba(215,235,255,.85)' : 'rgba(90,120,150,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py + 14); ctx.lineTo(px, py + 58); ctx.stroke();
      ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px, py + 58); ctx.lineTo(px, tipY); ctx.stroke(); ctx.lineCap = 'butt';
      const bw = 6.5 * (1 - 0.4 * squeeze);
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.ellipse(px, py + 4, bw, 11, 0, 0, 6.3); ctx.fill(); ctx.fillRect(px - 4.5, py + 10, 9, 6);
      if (squeeze > 0.05) { ctx.fillStyle = d ? '#e8d0b8' : '#d9b896'; ctx.beginPath(); ctx.ellipse(px - bw - 3, py + 4, 3.5, 6, 0, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + bw + 3, py + 4, 3.5, 6, 0, 0, 6.3); ctx.fill(); }   /* finger and thumb */
      ctx.lineWidth = 1;
      ctx.fillStyle = d ? '#e6d6fa' : '#3c4756'; ctx.font = '10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
      nameLines(it.chem.name.replace(/ \(.*\)/, ''), 12).forEach((ln, k) => ctx.fillText(ln, sx, BENCH + 15 + k * 12));
    }

    drawBottle(ctx, it, sx, ps, idx) {
      if (it.kind === 'drop') { this.drawDropper(ctx, it, sx, ps); return; }
      const dm = this.bottleDims(it);
      const shelfY = BENCH - dm.h - 8; // mouth y when standing
      const d = this.dark;
      // pour pose
      const mouthTarget = { x: BX + BW * 0.28, y: BTOP - 38 };
      let mx = sx, my = shelfY, tilt = 0, streaming = false;
      if (ps.stage === 'active') {
        const u = ps.u;
        const mv = u < 0.25 ? smooth(u / 0.25) : u > 0.8 ? 1 - smooth((u - 0.8) / 0.2) : 1;
        const tl = u < 0.25 ? 0 : u < 0.4 ? smooth((u - 0.25) / 0.15) : u < 0.7 ? 1 : 1 - smooth((u - 0.7) / 0.12);
        mx = lerp(sx, mouthTarget.x, mv); my = lerp(shelfY, mouthTarget.y, mv); tilt = tl * (it.kind === 'gas' ? 0.9 : 1.75);
        streaming = u > 0.38 && u < 0.72;
      }
      // content colour
      let col = it.chem.color;
      if (it.kind === 'liquid') col = it.chem.color || WATER;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(tilt);
      // body
      const body = (fill) => { ctx.fillStyle = fill; ctx.strokeStyle = d ? 'rgba(220,235,255,.75)' : 'rgba(70,100,130,.8)'; ctx.lineWidth = 2; };
      body(d ? 'rgba(200,225,250,.12)' : 'rgba(255,255,255,.55)');
      ctx.beginPath();
      ctx.moveTo(-dm.neck / 2, 0); ctx.lineTo(-dm.neck / 2, 8); ctx.lineTo(-dm.w / 2, 16); ctx.lineTo(-dm.w / 2, dm.h - 4); ctx.quadraticCurveTo(-dm.w / 2, dm.h, -dm.w / 2 + 6, dm.h);
      ctx.lineTo(dm.w / 2 - 6, dm.h); ctx.quadraticCurveTo(dm.w / 2, dm.h, dm.w / 2, dm.h - 4); ctx.lineTo(dm.w / 2, 16); ctx.lineTo(dm.neck / 2, 8); ctx.lineTo(dm.neck / 2, 0);
      ctx.fill(); ctx.stroke();
      // contents
      ctx.save(); ctx.clip();
      const fillH = (dm.h - 18) * (it.kind === 'liquid' ? 0.72 : it.kind === 'gas' ? 1 : 0.4);
      if (it.kind === 'liquid') { ctx.fillStyle = rgba(col, 0.8); ctx.fillRect(-dm.w / 2, dm.h - fillH, dm.w, fillH); }
      else if (it.kind === 'drop') { ctx.fillStyle = rgba(col || '#999999', 0.85); ctx.fillRect(-dm.w / 2, dm.h - fillH * 1.1, dm.w, fillH * 1.2); }
      else if (it.kind === 'gas') { ctx.fillStyle = rgba(it.id === 'o2' ? '#ff8a80' : '#b0bec5', 0.18); ctx.fillRect(-dm.w / 2, 10, dm.w, dm.h); }
      else if (it.kind === 'metal') {
        const M = C.METAL[it.chem.metal];
        ctx.fillStyle = M.color;
        for (let j = 0; j < 4; j++) { ctx.save(); ctx.translate(-14 + j * 10, dm.h - 12 - (j % 2) * 3); ctx.rotate(-0.35 + j * 0.25); ctx.fillRect(-3, -14, 6, 26); ctx.restore(); }
        if (it.id === 'na' || it.id === 'k') { ctx.fillStyle = 'rgba(210,190,120,.35)'; ctx.fillRect(-dm.w / 2, dm.h - 24, dm.w, 24); }
      } else {
        ctx.fillStyle = col || '#ddd';
        ctx.beginPath(); ctx.moveTo(-dm.w / 2, dm.h); ctx.quadraticCurveTo(0, dm.h - 26, dm.w / 2, dm.h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let j = 0; j < 14; j++) { ctx.fillRect(rnd(-dm.w / 2, dm.w / 2) | 0, dm.h - 4 - ((j * 7) % 14), 2, 2); }
      }
      ctx.restore();
      // label
      if (it.kind !== 'drop') {
        ctx.fillStyle = d ? '#e8eef5' : '#ffffff';
        const lw = dm.w - 8, ly = it.kind === 'gas' ? 40 : 30, lh = 22;
        ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.roundRect(-lw / 2, ly, lw, lh, 4); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#1d2733'; ctx.textAlign = 'center';
        const lbl = uni(it.chem.f.split('·')[0]);
        let fs = 11;
        ctx.font = '700 ' + fs + 'px system-ui, sans-serif';
        while (fs > 7 && ctx.measureText(lbl).width > lw - 4) { fs -= 0.5; ctx.font = '700 ' + fs + 'px system-ui, sans-serif'; }
        ctx.fillText(lbl, 0, ly + 15);
      }
      // cap
      if (ps.stage !== 'active') { ctx.fillStyle = d ? '#6a7480' : '#5d6874'; ctx.fillRect(-dm.neck / 2 - 2, -6, dm.neck + 4, 6); }
      ctx.restore();
      // name under bottle when on shelf
      if (ps.stage !== 'active' || ps.u < 0.1 || ps.u > 0.9) {
        ctx.fillStyle = d ? '#e6d6fa' : '#3c4756'; ctx.font = '10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
        const lines = nameLines(it.chem.name.replace(/ \(.*\)/, ''), 12);
        lines.forEach((ln, k) => ctx.fillText(ln, sx, BENCH + 15 + k * 12));
      }
      // liquid: one continuous stream that curves off the lip and falls almost straight down, splashing where it lands
      if (streaming && it.kind === 'liquid') {
        const u = ps.u, head = smooth((u - 0.38) / 0.07), tail = smooth((u - 0.64) / 0.08);
        const x0 = mx + 4, y0 = my + 4, x1 = mx + 22, y1 = Math.max(this.surfaceY(), BTOP + 10) + 2;
        const ya = lerp(y0, y1, tail), yb = lerp(y0, y1, head);
        const xAt = (yy) => { const fr = clamp((yy - y0) / (y1 - y0), 0, 1); return x0 + (x1 - x0) * Math.sqrt(fr) + Math.sin(yy * 0.13 + this.clock * 24) * 0.7 * fr; };
        const sc = col ? rgba(col, 0.85) : (this.dark ? 'rgba(170,210,240,.75)' : 'rgba(120,175,215,.8)');
        [[sc, 4.6, 0], ['rgba(255,255,255,.55)', 1.2, -1]].forEach(([c, lw, off]) => {
          ctx.strokeStyle = c; ctx.lineWidth = lw * (1 - 0.35 * tail); ctx.lineCap = 'round'; ctx.beginPath();
          for (let k = 0; k <= 14; k++) { const yy = lerp(ya, yb, k / 14), xx = xAt(yy) + off; if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
          ctx.stroke();
        });
        ctx.lineCap = 'butt'; ctx.lineWidth = 1;
        if (head > 0.98 && tail < 0.6 && this.level > 0.02) {
          ctx.fillStyle = sc;
          for (let k = 0; k < 5; k++) { const f = (this.clock * 3.1 + k / 5) % 1, side = k % 2 ? 1 : -1; ctx.beginPath(); ctx.arc(x1 + side * (4 + 14 * f), y1 - 10 * Math.sin(Math.PI * f), 1.5, 0, 6.3); ctx.fill(); }
          if (this.running && this.clock - this.lastPourRip > 0.16) { this.lastPourRip = this.clock; this.ripples.push({ x: x1, t0: this.clock, amp: 0.5 }); }
        }
      } else if (streaming) {
        const sc = it.kind === 'liquid' ? (col ? rgba(col, 0.85) : 'rgba(150,200,235,.85)') : it.kind === 'gas' ? 'rgba(220,230,240,.55)' : (it.chem.color || '#ccc');
        const mouthX = mx + Math.cos(tilt) * 0 + Math.sin(tilt) * 0, mouthY = my;
        const tx = BX + BW / 2 - 20, ty = this.dry ? 352 : Math.max(this.surfaceY(), BTOP + 10);
        const n = it.kind === 'liquid' ? 16 : 11;
        for (let j = 0; j < n; j++) {
          const f = ((this.t * 2.4 + j / n) % 1);
          const px = lerp(mouthX + 8, tx, f), py = mouthY + 6 + (ty - mouthY - 6) * f * f;
          ctx.beginPath(); ctx.arc(px, py, it.kind === 'liquid' ? 3 : it.kind === 'gas' ? 4 : 2.6, 0, 6.3); ctx.fillStyle = sc; ctx.fill();
        }
      }
    }

    drawEffectsOver(ctx) {
      const fx = this.fx, p = this.p;
      // steam: soft white wisps rise off hot liquid and spread as they cool
      const sk = this.steamAmount();
      if (sk > 0.02) {
        const surf = this.surfaceY(), rgb = this.dark ? '240,244,252' : '150,162,180';
        for (let i = 0; i < 14; i++) {
          const ph = (this.clock * 0.28 + i / 14) % 1, x = BX + 30 + ((i * 61) % (BW - 60)) + Math.sin(ph * 6 + i) * 16 * ph, y = surf - 4 - ph * (surf - BTOP + 150);
          const r = 8 + ph * 26, a = sk * (this.dark ? 0.3 : 0.38) * Math.sin(Math.PI * Math.min(1, ph * 1.25));
          if (a <= 0.005) continue;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
        }
      }
      // foam / carbon column rising out of the beaker
      if (fx.foam && p > 0) {
        const lvl = smooth(Math.min(1, p / 0.8)) * (fx.foam.height || 1);
        const carbon = fx.foam.color === '#161616';
        const surf0 = this.dry ? 380 : Math.min(this.surfaceY(), BBOT - 20);
        const colWide = carbon ? 36 : 70;
        const topY = BTOP - 140;
        const maxH = (surf0 - topY) * lvl;
        ctx.save();
        if (carbon) {
          ctx.fillStyle = '#161616';
          ctx.beginPath(); ctx.roundRect(400 - colWide, surf0 - maxH, colWide * 2, maxH + 6, 18); ctx.fill();
        }
        this.foam.forEach((f) => {
          if (f.v > 1) return;
          const y = surf0 - f.v * maxH + Math.sin(this.t * 3 + f.u * 5) * 1.5;
          if (f.v * maxH < 4) return;
          const wdt = colWide + (carbon ? 8 : 0) + Math.sin(f.v * 8) * 5;
          ctx.beginPath(); ctx.arc(400 + f.u * wdt, y, f.r, 0, 6.3);
          ctx.fillStyle = fx.foam.color; ctx.fill();
          ctx.strokeStyle = carbon ? 'rgba(255,255,255,.12)' : 'rgba(120,150,180,.7)'; ctx.lineWidth = 1; ctx.stroke();
        });
        ctx.restore();
      }
      // fumes
      this.fumes.forEach((f) => { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.3); ctx.fillStyle = rgba(f.c || '#dddddd', clamp(f.a, 0, 1) * 0.55); ctx.fill(); });
      this.mist.forEach((m) => { ctx.beginPath(); ctx.arc(m.x, m.y, 1.6, 0, 6.3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); });
      // flash glow: dim the room a little, then a very bright core
      if (fx.flash && p > 0.02 && p < 0.97) {
        const k = Math.sin(clamp(p, 0, 1) * Math.PI) * (0.8 + 0.2 * Math.sin(this.t * 40));
        const cy = this.dry ? 350 : BTOP + 60;
        if (!this.dark) { ctx.fillStyle = 'rgba(8,12,22,' + (0.42 * k) + ')'; ctx.fillRect(0, 0, W, H); }
        const g = ctx.createRadialGradient(400, cy, 4, 400, cy, 280);
        g.addColorStop(0, rgba('#ffffff', 1 * k * fx.flash.power)); g.addColorStop(0.12, rgba(fx.flash.color, 0.85 * k)); g.addColorStop(0.4, rgba(fx.flash.color, 0.28 * k)); g.addColorStop(1, rgba(fx.flash.color, 0));
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }
      this.sparks.forEach((s) => { ctx.strokeStyle = rgba(s.c, clamp(s.life * 1.6, 0, 1)); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke(); });
    }

    drawTimerBadges(ctx) {
      const res = this.res;
      if (res.timelapse) {
        ctx.fillStyle = this.dark ? 'rgba(255,200,120,.2)' : 'rgba(200,110,20,.15)';
        ctx.beginPath(); ctx.roundRect(12, 12, 190, 26, 13); ctx.fill();
        ctx.fillStyle = this.dark ? '#ffd9a0' : '#a85a10'; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('⏩ Time-lapse (real: days)', 26, 30);
      }
      if (this.phase === 'pour' && this.t > 0) {
        ctx.fillStyle = this.dark ? '#e6d6fa' : '#3b4a5c'; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('Adding reagents…', 28, res.timelapse ? 132 : 104);
      }
    }

    // ---------------------------------------------------------- particle view
    drawMicro(ctx) {
      const [x0, y0, x1, y1] = this.mbox, d = this.dark, p = this.p;
      ctx.fillStyle = d ? '#12081f' : '#fbfdff';
      ctx.strokeStyle = d ? '#5a3a85' : '#b5c4d6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = d ? '#bba8d6' : '#5a6b7e'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(this.narrow ? 'Particle view (greatly magnified)' : 'Particle view (a tiny region of the mixture, greatly magnified)', x0, y0 - 12);
      // solvent tint
      const col = this.liquidColorNow();
      ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 14); ctx.clip();
      ctx.fillStyle = rgba(col, 0.16); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      // solvent water molecules (tiny)
      ctx.fillStyle = d ? 'rgba(120,170,230,.18)' : 'rgba(90,150,220,.14)';
      for (let i = 0; i < 60; i++) { const xx = x0 + ((i * 97) % (x1 - x0)), yy = y0 + ((i * 53 + Math.sin(this.t + i) * 4) % (y1 - y0)); ctx.beginPath(); ctx.arc(xx, yy, 3, 0, 6.3); ctx.fill(); }
      // draw particles
      this.mp.forEach((q) => {
        if (!q.vis) return;
        ctx.globalAlpha = q.role === 's' ? 0.75 : 1;
        ctx.save();
        if (this.narrow) { ctx.translate(q.x, q.y); ctx.scale(1.45, 1.45); ctx.translate(-q.x, -q.y); }
        if (q.ph === 's' && q.role !== 's') {
          ctx.fillStyle = q.color; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.rect(q.x - 10, q.y - 10, 20, 20); ctx.fill(); ctx.stroke();
          ctx.fillStyle = this.labelColor(q.color); ctx.font = '600 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(uni(q.label).slice(0, 5), q.x, q.y + 3);
        } else {
          const g = ctx.createRadialGradient(q.x - q.r * 0.35, q.y - q.r * 0.35, 1, q.x, q.y, q.r);
          g.addColorStop(0, '#ffffffaa'); g.addColorStop(0.25, q.color); g.addColorStop(1, q.color);
          ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.3); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(q.x - q.r * 0.3, q.y - q.r * 0.35, q.r * 0.4, 0, 6.3); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.3); ctx.stroke();
          const lbl = uni(q.label);
          ctx.fillStyle = this.labelColor(q.color); ctx.font = '700 ' + (lbl.length > 3 ? 8 : 9.5) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(lbl.length > 6 ? lbl.slice(0, 5) + '…' : lbl, q.x, q.y + 3.2);
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      });
      this.rings.forEach((r) => {
        const k = (this.t - r.t) / 0.7;
        ctx.strokeStyle = rgba('#ffd54a', 1 - k); ctx.lineWidth = 2.5 * (1 - k);
        ctx.beginPath(); ctx.arc(r.x, r.y, 10 + k * (r.big ? 34 : 22), 0, 6.3); ctx.stroke();
      });
      // cursor halo and shockwaves
      if (this.ptr.in && this.ptr.x > x0 && this.ptr.x < x1 && this.ptr.y > y0 && this.ptr.y < y1) {
        const hg = ctx.createRadialGradient(this.ptr.x, this.ptr.y, 4, this.ptr.x, this.ptr.y, 95);
        hg.addColorStop(0, 'rgba(254,166,208,.22)'); hg.addColorStop(1, 'rgba(254,166,208,0)');
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(this.ptr.x, this.ptr.y, 95, 0, 6.3); ctx.fill();
      }
      this.shocks.forEach((sw) => {
        const k = (this.clock - sw.t0) / 0.9;
        ctx.strokeStyle = 'rgba(254,166,208,' + (0.8 * (1 - k)) + ')'; ctx.lineWidth = 3 * (1 - k) + 0.5;
        ctx.beginPath(); ctx.arc(sw.x, sw.y, 12 + k * 220, 0, 6.3); ctx.stroke();
      });
      ctx.restore();
      ctx.fillStyle = 'rgba(246,232,255,.55)'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(this.narrow ? 'Tap to send a shockwave.' : 'Move the cursor to push particles. Click for a shockwave.', x0 + 10, this.narrow ? y0 + 18 : y1 - 10);
      // legend
      if (!this.narrow) {
      let ly = y0 + 6;
      ctx.textAlign = 'left';
      ctx.fillStyle = d ? '#e6d6fa' : '#33414f'; ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText('Key', 584, ly + 10); ly += 26;
      this.legend.forEach((e) => {
        if (ly > y1 - 6) return;
        if (e.ph === 's') { ctx.fillStyle = e.color; ctx.fillRect(586, ly - 8, 14, 14); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.strokeRect(586, ly - 8, 14, 14); }
        else { ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(593, ly - 1, 7, 0, 6.3); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.stroke(); }
        ctx.fillStyle = d ? '#f6e8ff' : '#26323f'; ctx.font = '600 12px system-ui, sans-serif'; ctx.fillText(uni(e.label), 608, ly + 3);
        ctx.fillStyle = d ? '#9a86b8' : '#6b7b8d'; ctx.font = '11px system-ui, sans-serif';
        const tag = e.role + (e.ph === 's' ? ' (solid)' : e.ph === 'g' ? ' (gas)' : '');
        ctx.fillText(tag, 608, ly + 16);
        ly += 36;
      });
      if (ly < y1 - 40) {
        ctx.fillStyle = d ? '#9a86b8' : '#6b7b8d'; ctx.font = '11px system-ui, sans-serif';
        wrapText(ctx, 'Spectator ions do not take part in the reaction: they are there before and after.', 584, ly + 8, 196, 14);
      }
      }
      // progress ring text
      ctx.fillStyle = d ? '#bba8d6' : '#5a6b7e'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(this.res.reacts === false ? 'No new substance forms' : 'Reaction progress: ' + Math.round(p * 100) + '%', x0, y1 + 24);
    }

    labelColor(hex) {
      if (!hex || hex[0] !== '#') return '#10202e';
      const [r, g, b] = C.hex2rgb(hex);
      return (r * 0.299 + g * 0.587 + b * 0.114) > 150 ? '#10202e' : '#ffffff';
    }

    // ---------------------------------------------------------- temperature graph
    drawTempGraph() {
      const ctx = this.tctx, cv = this.tcv, d = this.dark;
      ctx.setTransform(cv._s, 0, 0, cv._s, 0, 0);
      ctx.clearRect(0, 0, 400, 220);
      const L = 44, R = 388, T = 20, B = 184;
      ctx.fillStyle = d ? '#bba8d6' : '#5a6b7e'; ctx.font = '11px system-ui, sans-serif';
      const lo = this.tLo, hi = this.tHi;
      ctx.strokeStyle = d ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)'; ctx.lineWidth = 1; ctx.textAlign = 'right';
      for (let i = 0; i <= 4; i++) { const y = B - ((B - T) * i) / 4; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); ctx.fillText(Math.round(lo + ((hi - lo) * i) / 4) + '', L - 6, y + 4); }
      ctx.textAlign = 'center';
      const tt = this.tTotal;
      for (let i = 0; i <= 4; i++) { const x = L + ((R - L) * i) / 4; ctx.fillText(Math.round((tt * i) / 4) + '', x, B + 15); }
      ctx.fillText('time (illustrative seconds)', (L + R) / 2, B + 31);
      ctx.save(); ctx.translate(12, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Temperature (°C)', 0, 0); ctx.restore();
      // initial T dashed
      const yOf = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
      const xOf = (t) => L + (t / tt) * (R - L);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = d ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.moveTo(L, yOf(25)); ctx.lineTo(R, yOf(25)); ctx.stroke(); ctx.setLineDash([]);
      // mixing zone shading
      ctx.fillStyle = d ? 'rgba(120,170,230,.12)' : 'rgba(90,150,220,.1)'; ctx.fillRect(L, T, xOf(this.tPour) - L, B - T);
      ctx.fillStyle = d ? '#bba8d6' : '#6b7b8d'; ctx.textAlign = 'left'; ctx.font = '10px system-ui, sans-serif'; ctx.fillText('adding', L + 3, T + 11);
      // trace
      if (this.graph.length > 1) {
        const exo = this.T1 >= this.T0;
        ctx.strokeStyle = exo ? '#e5533d' : '#2f86e0'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
        ctx.beginPath();
        this.graph.forEach(([t, v], i) => { const x = xOf(t), y = yOf(clamp(v, lo, hi)); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.stroke();
        const last = this.graph[this.graph.length - 1];
        ctx.fillStyle = exo ? '#e5533d' : '#2f86e0'; ctx.beginPath(); ctx.arc(xOf(last[0]), yOf(clamp(last[1], lo, hi)), 4.5, 0, 6.3); ctx.fill();
      } else {
        ctx.fillStyle = d ? '#9a86b8' : '#8696a8'; ctx.textAlign = 'center'; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('Press Mix to start recording', (L + R) / 2, (T + B) / 2);
      }
      // hover read-out
      const hx = this.hoverGraph;
      if (hx != null && hx >= L && hx <= R) {
        const t = ((hx - L) / (R - L)) * tt;
        ctx.strokeStyle = 'rgba(246,232,255,.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(hx, T); ctx.lineTo(hx, B); ctx.stroke(); ctx.setLineDash([]);
        const known = t <= this.t;
        const v = this.temperatureAt(t);
        if (known) { ctx.fillStyle = '#fea6d0'; ctx.beginPath(); ctx.arc(hx, yOf(clamp(v, lo, hi)), 4, 0, 6.3); ctx.fill(); }
        const label = known ? t.toFixed(1) + ' s · ' + v.toFixed(1) + ' °C' : t.toFixed(1) + ' s · not reached yet';
        ctx.font = '600 11px system-ui, sans-serif';
        const tw = ctx.measureText(label).width + 14, bx = Math.min(R - tw, Math.max(L, hx - tw / 2));
        ctx.fillStyle = 'rgba(14,6,24,.9)'; ctx.strokeStyle = 'rgba(206,114,245,.6)';
        ctx.beginPath(); ctx.roundRect(bx, T - 2, tw, 20, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f6e8ff'; ctx.textAlign = 'left'; ctx.fillText(label, bx + 7, T + 12);
      }
    }

    // ---------------------------------------------------------- energy profile
    drawEnergy() {
      const ctx = this.ectx, cv = this.ecv, d = this.dark, res = this.res;
      ctx.setTransform(cv._s, 0, 0, cv._s, 0, 0);
      ctx.clearRect(0, 0, 400, 220);
      const L = 34, R = 388, yR = 112;
      const dh = res.dh;
      const dy = dh == null ? 0 : clamp(dh * 0.17, -62, 62);
      const yP = yR - dy;  // higher enthalpy is up
      const ea = 54;
      const yTS = Math.min(yR, yP) - ea;
      const f = (x) => {
        const s = smooth((x - 0.32) / 0.36);
        const hump = Math.exp(-Math.pow((x - 0.5) / 0.14, 2));
        return yR + (yP - yR) * s - (yR + (yP - yR) * s - yTS) * hump * (res.reacts === false ? 0 : 1);
      };
      const X = (x) => L + x * (R - L - 30) + 6;
      ctx.fillStyle = d ? '#bba8d6' : '#5a6b7e'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.save(); ctx.translate(11, 108); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('Enthalpy, H', 0, 0); ctx.restore();
      ctx.strokeStyle = d ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(L - 2, 18); ctx.lineTo(L - 2, 196); ctx.lineTo(R, 196); ctx.stroke();
      // levels
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(L, yR); ctx.lineTo(R, yR); ctx.stroke(); ctx.setLineDash([]);
      // catalysed curve
      if (res.catalyst) {
        ctx.strokeStyle = '#2faa8d'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) { const x = i / 60; const s = smooth((x - 0.32) / 0.36); const hump = Math.exp(-Math.pow((x - 0.5) / 0.14, 2)); const y0 = yR + (yP - yR) * s; const yy = y0 - (y0 - (Math.min(yR, yP) - ea * 0.5)) * hump; if (i === 0) ctx.moveTo(X(x), yy); else ctx.lineTo(X(x), yy); }
        ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#2faa8d'; ctx.textAlign = 'left'; ctx.fillText('with catalyst (lower Eₐ)', X(0.55), yTS + 20 + 12);
      }
      const exo = res.heat === 'exo';
      const col = res.dh == null ? (d ? '#bba8d6' : '#6b7b8d') : exo ? '#e5533d' : res.heat === 'endo' ? '#2f86e0' : '#8a8f98';
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const x = i / 80; const y = f(x); if (i === 0) ctx.moveTo(X(x), y); else ctx.lineTo(X(x), y); }
      ctx.stroke();
      // labels
      ctx.fillStyle = d ? '#f6e8ff' : '#2a3441'; ctx.font = '600 11.5px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Reactants', X(0.0), yR + 18);
      ctx.textAlign = 'right'; ctx.fillText('Products', X(1.0) + 20, yP + 20);
      // delta H arrow
      if (res.dh != null && Math.abs(yP - yR) > 3) {
        const ax = X(0.9);
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(ax, yR); ctx.lineTo(ax, yP); ctx.stroke();
        const dirY = yP > yR ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(ax, yP); ctx.lineTo(ax - 4, yP - 7 * dirY); ctx.lineTo(ax + 4, yP - 7 * dirY); ctx.closePath(); ctx.fill();
        ctx.textAlign = 'right'; ctx.font = '700 11.5px system-ui, sans-serif';
        ctx.fillText('ΔH = ' + (res.dh > 0 ? '+' : '−') .replace('−', res.dh < 0 ? '−' : '') + Math.abs(res.dh) + ' kJ', ax - 6, Math.min(yR, yP) - 8);
      } else if (res.dh == null) {
        ctx.textAlign = 'right'; ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = d ? '#bba8d6' : '#6b7b8d';
        ctx.fillText('ΔH: not tabulated here (qualitative)', X(1) + 20, 22);   // top right: the axis title sits at the bottom
      }
      // Ea
      if (res.reacts !== false) {
        ctx.strokeStyle = d ? '#d8c8f0' : '#44505f'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(X(0.5), yR); ctx.lineTo(X(0.5), yTS); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = d ? '#d8c8f0' : '#44505f'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('Eₐ (not to scale)', X(0.5) + 5, yTS + 14);
      }
      // marker
      const p = this.p == null ? 0 : this.p;
      const mx = X(p), my = f(p);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx, my, 6, 0, 6.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = d ? '#bba8d6' : '#6b7b8d'; ctx.font = '10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Reaction progress →', (L + R) / 2, 212);
    }
  }

  function nameLines(name, max) {
    if (name.length <= max) return [name];
    const words = name.split(' ');
    let a = '', b = '';
    words.forEach((w) => { if (!b && (a + ' ' + w).trim().length <= max) a = (a + ' ' + w).trim(); else b = (b + ' ' + w).trim(); });
    if (!a) { a = name.slice(0, max - 1) + '…'; b = ''; }
    if (b.length > max) b = b.slice(0, max - 1) + '…';
    return b ? [a, b] : [a];
  }

  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    words.forEach((w) => {
      const test = line + w + ' ';
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w + ' '; y += lh; } else line = test;
    });
    ctx.fillText(line, x, y);
  }

  C.Sim = Sim;
})();
