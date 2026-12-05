/* Lab Visuals: inorganic preparations, gravimetry and spreadsheet computations for the bench (custom experiments). */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, K = PX.draw, N = PX.noise, esc = PX.esc;
  const btn = (id, label, primary, extra) => '<button type="button" class="btn-sm' + (primary ? ' primary' : '') + '" data-a="' + id + '"' + (extra || '') + '>' + label + '</button>';
  const sel = (id, label, opts, val) => '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';

  // ================================================================ gravimetry
  const GRAV = {
    ni: { name: 'Ni(II) as Ni(DMG)₂', ppt: 'nickel dimethylglyoximate', col: '#d12a4f', Mp: 288.91, Ma: 58.69, sample: 'sol', unit: 'g/L Ni', dry: 'Dry at 110–120 °C', cru: 'sintered-glass crucible (porosity G4)',
      conds: [['ph', 'Medium', [['ok', 'slightly ammoniacal (pH 7–9)'], ['acid', 'acidic (pH 2)']]], ['ex', 'DMG added', [['ok', 'slight excess of 1 % alcoholic DMG'], ['big', 'large excess of alcoholic DMG']]], ['t', 'Temperature', [['ok', 'hot, 70–80 °C, then cool'], ['boil', 'boiling for a long time']]]],
      effect: { acid: [-0.6, 'In acid the DMG stays protonated, so most nickel is not precipitated (the result is far too low).'], big: [0.03, 'A large excess of DMG crystallises from the alcohol-water mixture with the precipitate (result too high).'], boil: [-0.025, 'Long boiling evaporates the alcohol and some of the complex is lost or decomposed.'] } },
    cl: { name: 'Chloride as AgCl', ppt: 'silver chloride', col: '#f2f2f2', Mp: 143.32, Ma: 35.45, sample: 'solid', unit: '% Cl', dry: 'Dry at 130–150 °C', cru: 'sintered-glass crucible (porosity G4)',
      conds: [['acid', 'Acidify with', [['ok', 'dilute HNO₃'], ['none', 'nothing (neutral solution)']]], ['light', 'Light', [['ok', 'work in subdued light'], ['sun', 'leave in bright daylight']]], ['dig', 'Before filtering', [['ok', 'heat to coagulate, stand in the dark'], ['now', 'filter immediately (colloidal)']]]],
      effect: { none: [0.012, 'In neutral solution other anions (carbonate, phosphate) also precipitate with Ag⁺ (result too high).'], sun: [0.015, 'Light decomposes AgCl. While excess Ag⁺ is still present (before filtering) the chlorine released forms more AgCl and the result is high; after filtering, mass is lost instead. Either way the solid turns violet-grey and the result is wrong.'], now: [-0.025, 'Colloidal AgCl passes through the filter (result too low).'] } },
    so4: { name: 'Sulfate as BaSO₄', ppt: 'barium sulfate', col: '#fafafa', Mp: 233.39, Ma: 96.06, sample: 'solid', unit: '% SO₄', dry: 'Ignite at 800 °C', cru: 'porcelain crucible; the precipitate is collected on ashless filter paper, which is charred off before ignition (sintered glass cannot stand 800 °C)',
      conds: [['acid', 'Solution', [['ok', 'hot, slightly acid (dilute HCl)'], ['cold', 'cold and neutral']]], ['add', 'BaCl₂ addition', [['ok', 'hot, dropwise with stirring'], ['fast', 'all at once']]], ['dig', 'Digestion', [['ok', 'keep hot for 1 h (digest)'], ['now', 'filter immediately']]]],
      effect: { cold: [0.02, 'From cold neutral solution BaCO₃/Ba₃(PO₄)₂ can co-precipitate and fine crystals form (results high and hard to filter).'], fast: [0.02, 'Fast addition gives high supersaturation: tiny crystals that trap (occlude) BaCl₂ (result high).'], now: [-0.025, 'Without digestion the fine particles do not grow and some pass through the filter (result low).'] } },
  };
  PX.add({
    id: 'gravimetry', area: 'Inorganic preparations & gravimetry', title: 'Gravimetric estimation (Ni–DMG, chloride, sulfate)', short: 'Precipitate, filter, dry to constant mass, calculate', aspect: 0.52,
    steps: ['Choose the estimation and the conditions. Correct conditions give a pure, filterable precipitate of known composition; wrong ones cause errors that you will see in the result.', 'Heat the empty crucible (sintered glass for Ni–DMG and AgCl; porcelain for BaSO₄, which is ignited), cool it in a desiccator and weigh. Repeat until two weighings agree within 0.0003 g (constant mass).', 'Precipitate, filter through the crucible and wash. Dry (or ignite), cool and weigh, again until constant mass.', 'Analyte = mass of precipitate × gravimetric factor (M_analyte / M_precipitate).'],
    begin: () => ({}),
    custom(api, S) {
      const st = (S.g = { a: 'ni', cond: {}, crucible: Number((18 + Math.random() * 6).toFixed(4)), w: [], stage: 0, n: 0 });
      const setup = () => {
        const d = GRAV[st.a]; st.cond = {}; d.conds.forEach((c) => (st.cond[c[0]] = 'ok'));
        st.trueAmt = d.sample === 'sol' ? Number((1.2 + Math.random() * 1.4).toFixed(3)) : Number((30 + Math.random() * 25).toFixed(2)); // g/L Ni or % analyte
        st.sm = d.sample === 'sol' ? 25.0 : Number((0.28 + Math.random() * 0.12).toFixed(4));
        st.w = []; st.stage = 0; st.n = 0; st.pptMass = null; st.seq = null; st.loc = 'des'; st.lastM = null;
        render();
      };
      const render = () => {
        const d = GRAV[st.a];
        $p('params').innerHTML = '<div class="two-col">' + sel('gA', 'Estimation', Object.keys(GRAV).map((k) => [k, GRAV[k].name]), st.a) + d.conds.map((c) => sel('gC_' + c[0], c[1], c[2], st.cond[c[0]])).join('') + '</div><p class="sub">Sample: ' + (d.sample === 'sol' ? '25.0 mL of the Ni²⁺ solution' : st.sm.toFixed(4) + ' g of the salt') + '. ' + d.dry + ' in a ' + d.cru + '.</p>';
        const off = (k) => (st.seq || st.stage !== k ? ' disabled' : '');   /* buttons wait while the bench animation runs */
        $p('actions').innerHTML = btn('cru', 'Heat, cool, weigh empty crucible', st.stage === 0, off(0)) + btn('ppt', 'Precipitate, filter, wash', st.stage === 1, off(1)) + btn('dry', d.dry.split(' ')[0] + ', cool, weigh', st.stage === 2, off(2)) + btn('reset', 'Start again');
        api.table('Weighings', [{ k: 'what', label: 'Weighing' }, { k: 'm', label: 'mass / g', dp: 4 }], st.w);
        api.readouts([['Sample', d.sample === 'sol' ? '25.0 mL' : st.sm.toFixed(4) + ' g'], ['Precipitate', d.ppt]]);
      };
      const $p = api.$;
      st.rerender = render;   /* the drawing calls this when a bench sequence ends */
      const constant = (stage) => { const r = st.w.filter((x) => x.stage === stage); return r.length >= 2 && Math.abs(r[r.length - 1].m - r[r.length - 2].m) <= 0.0003; };
      const finish = () => {
        const d = GRAV[st.a], massPpt = st.w.filter((x) => x.stage === 2).pop().m - st.w.filter((x) => x.stage === 0).pop().m, f = d.Ma / d.Mp;
        const work = () => [`mass of ${d.ppt} = ${massPpt.toFixed(4)} g`, `gravimetric factor = ${d.Ma} / ${d.Mp} = ${f.toFixed(4)}`, d.sample === 'sol' ? `Ni in 25.0 mL = ${massPpt.toFixed(4)} × ${f.toFixed(4)} = ${(massPpt * f).toFixed(4)} g → ${((massPpt * f) / 0.025).toFixed(3)} g/L` : `analyte = ${massPpt.toFixed(4)} × ${f.toFixed(4)} = ${(massPpt * f).toFixed(4)} g → ${((massPpt * f) / st.sm * 100).toFixed(2)} % of ${st.sm.toFixed(4)} g`];
        const used = st.used || st.cond, errs = Object.keys(used).filter((k) => used[k] !== 'ok').map((k) => d.effect[used[k]][1]);
        api.msg('Constant mass reached. Precipitate = ' + massPpt.toFixed(4) + ' g.' + (errs.length ? '<br><b>Conditions used:</b> ' + errs.join(' ') : ' The conditions were correct.'), errs.length ? 'warn' : 'ok');
        api.answer([{ id: 'x', label: d.sample === 'sol' ? 'Nickel in the solution' : d.unit.replace('% ', '') + ' in the sample', unit: d.unit, truth: st.trueAmt, dp: d.sample === 'sol' ? 3 : 2, tol: 0.008 }], work);
      };
      api.$('params').oninput = (ev) => { if (ev.target.id === 'gA') { st.a = ev.target.value; setup(); } else if (ev.target.id.startsWith('gC_')) { st.cond[ev.target.id.slice(3)] = ev.target.value; } };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const d = GRAV[st.a];
        if (b.dataset.a === 'reset') { setup(); api.msg(''); api.answer(null); return; }
        // every action plays on the bench first; the weighing appears in the table when the crucible reaches the balance
        const ign = st.a === 'so4', target = ign ? 800 : st.a === 'ni' ? 115 : 140;
        const start = (kind, o) => { st.seq = { kind, t0: S.t, from: st.loc, ...o }; };
        if (b.dataset.a === 'cru') {
          const n = st.w.filter((x) => x.stage === 0).length, m = st.crucible + 0.0015 * Math.pow(0.18, n) + N(0.00008);
          api.msg(ign ? 'Igniting the empty crucible over the burner…' : 'Heating the empty crucible in the oven…');
          start('cycle', { dur: 6.6, ign, target, wet: 0, char: false, m, onDone: () => {
            st.w.push({ stage: 0, what: 'empty crucible, heating ' + (n + 1), m }); st.lastM = m;
            if (constant(0)) { st.stage = 1; api.msg('Constant mass: the crucible is ready.', 'ok'); } else api.msg('Not yet constant: heat, cool and weigh again.');
          } });
        }
        if (b.dataset.a === 'ppt') {
          st.used = { ...st.cond }; let rel = 0; Object.keys(st.used).forEach((k) => { if (st.used[k] !== 'ok') rel += d.effect[st.used[k]][0]; });
          const analyteG = d.sample === 'sol' ? st.trueAmt * 0.025 : (st.trueAmt / 100) * st.sm;
          st.pptMass = (analyteG / (d.Ma / d.Mp)) * (1 + rel) * (1 - 0.002 * Math.random());
          api.msg('Precipitating ' + d.ppt + '…');
          start('ppt', { dur: 7.6, onDone: () => { st.stage = 2; api.msg('The ' + d.ppt + ' was precipitated, collected ' + (ign ? 'on ashless filter paper, folded into the crucible' : 'in the crucible') + ' and washed.'); } });
        }
        if (b.dataset.a === 'dry') {
          const n = st.w.filter((x) => x.stage === 2).length, m = st.crucible + st.pptMass + 0.012 * Math.pow(0.15, n) + N(0.00008);
          api.msg(ign ? (n ? 'Igniting again…' : 'Charring the paper, then igniting the precipitate…') : 'Drying the precipitate in the oven…');
          start('cycle', { dur: 6.6, ign, target, wet: Math.pow(0.15, n), char: ign && n === 0, ppt: true, m, onDone: () => {
            st.w.push({ stage: 2, what: 'crucible + precipitate, ' + (n + 1), m }); st.lastM = m;
            if (constant(2)) { st.stage = 3; finish(); } else api.msg('Not yet constant mass: water is still being lost. Heat, cool and weigh again.');
          } });
        }
        render();
      };
      setup();
    },
    draw(g, w, h, s, c, S) {
      const st = S.g; if (!st) return; const d = GRAV[st.a], ign = st.a === 'so4', LT = TH.light;
      const yb = h * 0.9, cw = Math.max(15, w * 0.045), ch = cw * 0.85;
      const cl = (u) => Math.max(0, Math.min(1, u)), ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
      const span = (T, a, b) => cl((T - a) / (b - a));
      // stations (x, y = where the crucible's base sits)
      const POS = { heat: ign ? [w * 0.13, h * 0.62] : [w * 0.13, h * 0.745], des: [w * 0.34, h * 0.72], bal: [w * 0.535, h * 0.745], filt: ign ? [w * 0.65, yb] : [w * 0.9, h * 0.56] };
      const BK = { x: w * 0.74, y: h * 0.835, bw: w * 0.075, bh: h * 0.24 };   /* beaker on the hot plate */
      const sol = st.a === 'ni' ? '#a8d8a0' : '#dbe9f2';

      // ---------- where everything is at this moment
      const q = st.seq, T = q ? S.t - q.t0 : 0;
      let pos = POS[st.loc] || POS.des, moving = false, hot = 0, heatOn = 0, desOpen = 0, plate = 0, drops = 0, cloud = 0, settle = 0;
      let tilt = 0, flow = 0, left = st.stage >= 2 ? 0 : 1, inCru = st.stage >= 2 ? 1 : 0, inPaper = 0, filtrate = st.stage >= 2 ? 1 : 0, paperFly = -1;
      let weighU = -1, steam = 0, smoke = 0, ovenT = 25, cap = '';
      const path = (a, b, u) => { const e = ease(u); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(Math.PI * e) * h * 0.16]; };
      if (q && q.kind === 'cycle') {
        const A = POS[q.from] || POS.des;
        if (T < 0.7) { pos = path(A, POS.heat, T / 0.7); moving = true; cap = 'Tongs: crucible to the ' + (q.ign ? 'burner' : 'oven'); }
        else if (T < 3.1) {
          pos = POS.heat; heatOn = ease(span(T, 0.7, 1.2));
          const k = span(T, 0.7, 3.1);
          if (q.ign) { hot = ease(span(T, 0.9, 1.9)) * (q.char ? ease(span(T, 1.6, 2.6)) : 1); smoke = q.char ? Math.sin(Math.PI * span(T, 0.8, 2.2)) : 0; }
          steam = q.ppt && !q.ign ? q.wet * (1 - 0.6 * k) : q.ppt && q.ign && !q.char ? q.wet * 0.6 * (1 - k) : 0;
          cap = q.ign ? (smoke > 0.15 ? 'Charring the filter paper off (lid ajar, gentle flame)' : 'Igniting at about ' + q.target + ' °C: the crucible glows red') : 'Heating in the drying oven at ' + q.target + ' °C' + (steam > 0.05 ? ': water leaves the precipitate' : '');
        } else if (T < 3.8) { pos = path(POS.heat, POS.des, (T - 3.1) / 0.7); moving = true; desOpen = 1; cap = 'Hot crucible into the desiccator'; }
        else if (T < 5.2) { pos = POS.des; desOpen = T < 4.0 ? 1 : 0; cap = 'Cooling in the desiccator (dry air over silica gel): a hot crucible would weigh low'; }
        else if (T < 5.8) { pos = path(POS.des, POS.bal, (T - 5.2) / 0.6); moving = true; desOpen = T < 5.45 ? 1 : 0; cap = 'Cooled crucible to the balance'; }
        else { pos = POS.bal; weighU = span(T, 5.8, 6.4); cap = 'Weighing…'; }
        if (q.ign && T >= 3.1) hot = Math.exp(-(T - 3.1) / 0.6);
        heatOn = T < 3.1 ? heatOn : Math.max(0, 1 - (T - 3.1) / 0.4);
        ovenT = lerp(25, q.target, ease(span(T, 0.7, 1.6))) - (T > 3.1 ? (q.target - 25) * ease(span(T, 3.1, 6)) : 0);
      } else if (q && q.kind === 'ppt') {
        const A = POS[q.from] || POS.des;
        plate = ease(span(T, 0.5, 1.0)) * (1 - span(T, 6.4, 7.0));
        if (T < 0.7) { pos = path(A, POS.filt, T / 0.7); moving = true; cap = ign ? 'Clean crucible aside; filter funnel with ashless paper ready' : 'Crucible into the adapter on the suction flask'; }
        else pos = POS.filt;
        left = 1; inCru = 0; filtrate = 0;
        drops = T > 0.9 && T < 3.0 ? 1 : 0;
        cloud = ease(span(T, 1.0, 3.0)); settle = ease(span(T, 2.6, 3.6));
        if (T >= 0.7 && T < 3.6) cap = 'Hot solution: adding ' + (st.a === 'ni' ? 'alcoholic DMG' : st.a === 'cl' ? 'AgNO₃' : 'BaCl₂') + ' dropwise with stirring';
        if (T >= 3.0 && T < 3.6) cap = st.a === 'ni' ? 'Scarlet Ni(DMG)₂ settles' : st.a === 'cl' ? 'Curdy AgCl coagulates in the hot solution' : 'Digesting: the fine BaSO₄ crystals grow';
        tilt = ease(span(T, 3.6, 4.1)) * (1 - ease(span(T, 6.3, 6.9)));
        flow = T > 4.1 && T < 6.1 ? 1 : 0;
        const fk = ease(span(T, 4.1, 6.1));
        left = 1 - fk; filtrate = fk;
        if (ign) { inPaper = fk; if (T > 6.9) { inPaper = 0; } paperFly = T >= 6.9 ? span(T, 6.9, 7.5) : -1; inCru = T >= 7.5 ? 1 : 0; }
        else inCru = fk;
        if (T >= 3.6 && T < 6.1) cap = ign ? 'Filtering through ashless filter paper' : 'Filtering under suction through the sintered crucible';
        if (T >= 5.6 && T < 6.3) cap = 'Washing the precipitate' + (st.a === 'cl' ? ' with dilute HNO₃' : st.a === 'so4' ? ' with hot water until free of chloride' : ' with hot water');
        if (ign && T >= 6.9) cap = 'Paper with the precipitate folded into the crucible';
      }
      if (q && T >= q.dur) {   // sequence finished: settle the state, then report
        st.loc = q.kind === 'cycle' ? 'bal' : 'filt'; st.seq = null; q.onDone(); S.g === st && st.rerender && st.rerender();
      }
      K.caption(cap);

      // ---------- heater: drying oven (Ni, Cl) or tripod + pipeclay triangle + Bunsen burner (BaSO₄)
      const hx = w * 0.13;
      if (!ign) {
        const ox = w * 0.03, ow = w * 0.2, oy = h * 0.3;
        g.fillStyle = LT ? '#d9d4e2' : '#2c1f45'; g.fillRect(ox, oy, ow, yb - oy);
        g.fillStyle = LT ? '#eeeaf4' : '#170d29'; g.fillRect(ox + w * 0.015, oy + h * 0.08, ow - w * 0.03, yb - oy - h * 0.1);
        if (heatOn > 0) { const gl = g.createLinearGradient(0, yb - h * 0.02, 0, oy + h * 0.08); gl.addColorStop(0, 'rgba(255,120,40,' + (0.28 * heatOn) + ')'); gl.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gl; g.fillRect(ox + w * 0.015, oy + h * 0.08, ow - w * 0.03, yb - oy - h * 0.1); }
        g.strokeStyle = heatOn > 0.05 ? 'rgba(255,' + Math.round(lerp(90, 140, heatOn)) + ',40,' + (0.4 + 0.6 * heatOn) + ')' : TH.line(.35); g.lineWidth = 2; g.beginPath();
        for (let i = 0; i <= 12; i++) { const x = ox + w * 0.025 + (i / 12) * (ow - w * 0.05), y = yb - h * 0.045 + (i % 2 ? -h * 0.015 : 0); i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke(); g.lineWidth = 1;
        g.strokeStyle = TH.line(.5); g.beginPath(); g.moveTo(ox + w * 0.015, POS.heat[1]); g.lineTo(ox + ow - w * 0.015, POS.heat[1]); g.stroke();   /* wire shelf */
        if (heatOn > 0.2) for (let i = 0; i < 5; i++) {   /* faint heat haze rising from the element */
          const p0 = (S.t * 0.5 + i / 5) % 1, x0 = ox + w * 0.03 + (i / 4) * (ow - w * 0.06), y0 = yb - h * 0.07 - p0 * h * 0.3;
          g.strokeStyle = 'rgba(255,150,80,' + (0.18 * heatOn * Math.sin(Math.PI * p0)) + ')'; g.beginPath();
          for (let y = 0; y < h * 0.06; y += 3) { const x = x0 + Math.sin(y * 0.35 + S.t * 5 + i) * 2; y ? g.lineTo(x, y0 - y) : g.moveTo(x, y0); }
          g.stroke();
        }
        g.strokeStyle = TH.line(.45); g.strokeRect(ox, oy, ow, yb - oy);
        const dh = Math.max(15, h * 0.06); g.fillStyle = '#0d0618'; g.fillRect(ox + w * 0.03, oy + h * 0.012, ow - w * 0.06, dh);
        g.fillStyle = '#7cf0b4'; g.font = '700 ' + Math.round(dh * 0.68) + 'px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(Math.round(ovenT) + ' °C', hx, oy + h * 0.012 + dh * 0.76);
      } else {
        const ty = h * 0.6, tr = cw * 0.95;
        g.strokeStyle = LT ? '#5d5866' : '#8a8299'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - tr * 1.6, yb); g.lineTo(hx - tr, ty); g.moveTo(hx + tr * 1.6, yb); g.lineTo(hx + tr, ty); g.stroke();
        g.lineWidth = 2; g.beginPath(); g.moveTo(hx - tr * 1.15, ty); g.lineTo(hx + tr * 1.15, ty); g.stroke();
        // Bunsen burner
        const by = h * 0.77, bwid = Math.max(6, cw * 0.32);
        g.fillStyle = LT ? '#8f95a1' : '#6d7280'; g.fillRect(hx - bwid / 2, by, bwid, yb - by); g.fillRect(hx - bwid * 1.8, yb - h * 0.02, bwid * 3.6, h * 0.02);
        if (heatOn > 0.02) {
          const fl = (h * 0.14) * heatOn * (1 + 0.05 * Math.sin(S.t * 23)), fw = bwid * 0.9;
          g.fillStyle = 'rgba(90,140,255,' + (0.45 * heatOn) + ')'; g.beginPath(); g.moveTo(hx - fw, by); g.quadraticCurveTo(hx - fw * 0.9, by - fl * 0.6, hx, by - fl); g.quadraticCurveTo(hx + fw * 0.9, by - fl * 0.6, hx + fw, by); g.fill();
          g.fillStyle = 'rgba(170,210,255,' + (0.85 * heatOn) + ')'; g.beginPath(); g.moveTo(hx - fw * 0.5, by); g.quadraticCurveTo(hx - fw * 0.3, by - fl * 0.3, hx, by - fl * 0.45); g.quadraticCurveTo(hx + fw * 0.3, by - fl * 0.3, hx + fw * 0.5, by); g.fill();
        }
      }

      // ---------- desiccator with silica gel
      const dx = POS.des[0], dw = w * 0.13, rimY = h * 0.5, plY = POS.des[1];
      g.fillStyle = TH.tint(.07); g.strokeStyle = TH.line(.5); g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(dx - dw / 2, rimY); g.lineTo(dx - dw * 0.4, plY); g.lineTo(dx - dw * 0.33, plY + h * 0.03); g.lineTo(dx - dw * 0.4, yb); g.lineTo(dx + dw * 0.4, yb); g.lineTo(dx + dw * 0.33, plY + h * 0.03); g.lineTo(dx + dw * 0.4, plY); g.lineTo(dx + dw / 2, rimY); g.fill(); g.stroke();
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? '#3f6fd8' : '#5b86e6'; g.beginPath(); g.arc(dx - dw * 0.32 + (i % 8) * dw * 0.09, yb - h * 0.025 - Math.floor(i / 8) * h * 0.03, Math.max(2, w * 0.005), 0, 6.283); g.fill(); }
      g.strokeStyle = TH.line(.6); g.setLineDash([3, 3]); g.beginPath(); g.moveTo(dx - dw * 0.4, plY); g.lineTo(dx + dw * 0.4, plY); g.stroke(); g.setLineDash([]);
      const lidX = dx + desOpen * dw * 0.55, lidY = rimY - desOpen * h * 0.04;
      g.fillStyle = TH.tint(.1); g.strokeStyle = TH.line(.55); g.beginPath(); g.moveTo(lidX - dw * 0.54, lidY); g.quadraticCurveTo(lidX, lidY - h * 0.16, lidX + dw * 0.54, lidY); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(lidX, lidY - h * 0.085, Math.max(3, w * 0.007), 0, 6.283); g.stroke(); g.lineWidth = 1;

      // ---------- balance (reads only while the crucible sits on the pan)
      const bx = POS.bal[0], onPan = !moving && pos === POS.bal;
      g.fillStyle = TH.stand; g.fillRect(bx - w * 0.085, h * 0.8, w * 0.17, yb - h * 0.8); g.fillRect(bx - 3, POS.bal[1], 6, h * 0.8 - POS.bal[1]);
      g.fillStyle = TH.metal; g.fillRect(bx - w * 0.05, POS.bal[1], w * 0.1, h * 0.008);
      let shown = 0; if (onPan) shown = weighU >= 0 && q ? q.m + (1 - weighU) * Math.sin(S.t * 31) * 0.004 : st.lastM || 0;
      g.fillStyle = '#0d0618'; g.fillRect(bx - w * 0.07, h * 0.815, w * 0.14, h * 0.07);
      g.fillStyle = '#7cf0b4'; g.font = '700 ' + Math.min(Math.max(10, w * 0.02), (w * 0.14) / 6.3) + 'px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(shown.toFixed(4) + ' g', bx, h * 0.862);

      // ---------- hot plate, beaker, dropper
      g.fillStyle = LT ? '#8f8a9c' : '#3b2d55'; g.fillRect(BK.x - w * 0.055, BK.y + h * 0.008, w * 0.11, yb - BK.y - h * 0.008);
      g.fillStyle = plate > 0.02 ? 'rgb(' + Math.round(lerp(LT ? 120 : 70, 255, plate)) + ',' + Math.round(lerp(LT ? 115 : 60, 90, plate)) + ',' + Math.round(lerp(LT ? 125 : 90, 40, plate)) + ')' : (LT ? '#77727f' : '#463a5e'); g.fillRect(BK.x - w * 0.05, BK.y, w * 0.1, h * 0.012);
      // the beaker: tilts over the crucible / funnel while pouring
      const tgt = ign ? [w * 0.9, h * 0.5] : [POS.filt[0], POS.filt[1] - ch];
      const ang = tilt * 1.15, lipX = (BK.bw / 2) * Math.cos(ang) + BK.bh * Math.sin(ang), lipY = (BK.bw / 2) * Math.sin(ang) - BK.bh * Math.cos(ang);
      const pv = [lerp(BK.x, tgt[0] - lipX - 3, tilt), lerp(BK.y, tgt[1] - h * 0.08 - lipY, tilt)];
      const bpath = () => { g.beginPath(); g.moveTo(-BK.bw / 2, -BK.bh); g.lineTo(-BK.bw / 2, 0); g.lineTo(BK.bw / 2, 0); g.lineTo(BK.bw / 2, -BK.bh); };
      g.save(); g.translate(pv[0], pv[1]); g.rotate(ang); bpath(); g.closePath(); g.save(); g.clip(); g.rotate(-ang);
      const lv = 0.55 * (0.15 + 0.85 * left), surf = -BK.bh * lv * (1 - tilt * 0.55);
      if (left > 0.01) { g.fillStyle = K.rgba(sol, 0.85); g.fillRect(-BK.bw * 1.5, surf, BK.bw * 3, BK.bh * 1.5); }
      const np = Math.round(46 * cloud * (left > 0.01 ? Math.max(0.15, left) : 0)), psz = st.a === 'so4' ? 2 : st.a === 'cl' ? 3.6 : 2.8;
      const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < np; i++) {
        const rx = rnd(i, 1) - 0.5, ry = rnd(i, 2), heap = (1 - Math.abs(rx) * 1.6) * rnd(i, 3);   /* settled solid piles up in the middle */
        const drift = Math.sin(S.t * 1.3 + i) * 1.5 * (1 - settle);
        const y0 = surf + 3 + ry * (-surf - 6), y1 = -2 - Math.max(0, heap) * BK.bh * 0.12, yy = lerp(y0, y1, settle);
        g.fillStyle = K.rgba(d.col, 0.92); g.beginPath(); g.arc(rx * BK.bw * 0.85 + drift, Math.max(surf + psz, yy - psz / 2), psz * (0.7 + 0.5 * rnd(i, 4)), 0, 6.283); g.fill();
        if (st.a !== 'ni') { g.strokeStyle = 'rgba(60,70,90,.35)'; g.lineWidth = 0.7; g.stroke(); g.lineWidth = 1; }   /* white solids need an edge to show in a pale solution */
      }
      g.restore(); g.strokeStyle = TH.line(.6); g.lineWidth = 1.8; bpath(); g.stroke(); g.lineWidth = 1; g.restore();
      if (flow) {   // stream from the lip into the crucible / funnel
        const lx = pv[0] + lipX, ly = pv[1] + lipY, wob = Math.sin(S.t * 30) * 0.7;
        g.strokeStyle = K.rgba(sol, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx + 4, ly + 6, tgt[0] + wob, tgt[1] + 2); g.stroke(); g.lineWidth = 1;
      }
      if (drops) {
        const tx = BK.x, top = h * 0.12, tip = h * 0.38;
        g.fillStyle = TH.tint(.12); g.fillRect(tx - 4, top, 8, tip - top - 8); g.strokeStyle = TH.line(.55); g.strokeRect(tx - 4, top, 8, tip - top - 8);
        g.fillStyle = TH.metal; g.beginPath(); g.moveTo(tx - 4, tip - 8); g.lineTo(tx + 4, tip - 8); g.lineTo(tx + 1, tip); g.lineTo(tx - 1, tip); g.fill();
        const ph = (S.t * 2.4) % 1, sy = BK.y - BK.bh * 0.55 * (0.15 + 0.85 * left);
        g.fillStyle = 'rgba(215,235,250,.95)'; g.beginPath(); g.ellipse(tx, lerp(tip + 3, sy, ph * ph), 2.2, 3, 0, 0, 6.283); g.fill();
        K.label(g, w, st.a === 'ni' ? 'DMG' : st.a === 'cl' ? 'AgNO₃' : 'BaCl₂', tx + 8, top + 12, Math.max(9, w * 0.014));
      }

      // ---------- filtration: suction flask + crucible adapter (Ni, Cl) or funnel with ashless paper (BaSO₄)
      const fx = w * 0.9, nk = h * (ign ? 0.68 : 0.6), fwid = w * 0.085;
      const flask = () => { g.beginPath(); g.moveTo(fx - fwid * 0.18, nk); g.lineTo(fx - fwid * 0.18, nk + h * 0.06); g.lineTo(fx - fwid / 2, yb); g.lineTo(fx + fwid / 2, yb); g.lineTo(fx + fwid * 0.18, nk + h * 0.06); g.lineTo(fx + fwid * 0.18, nk); };
      g.save(); flask(); g.closePath(); g.clip(); if (filtrate > 0) { g.fillStyle = K.rgba(st.a === 'ni' ? '#cfe8c8' : '#e3eef5', 0.85); g.fillRect(fx - fwid, yb - (yb - nk) * 0.35 * filtrate, fwid * 2, yb); } g.restore();
      g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; flask(); g.stroke(); g.lineWidth = 1;
      if (!ign) {
        g.strokeStyle = TH.line(.55); g.lineWidth = 3; g.beginPath(); g.moveTo(fx + fwid * 0.18, nk + h * 0.03); g.lineTo(fx + fwid * 0.48, nk + h * 0.03); g.stroke(); g.lineWidth = 1;   /* side arm to the pump */
        g.fillStyle = LT ? '#5a5560' : '#2a2230'; g.fillRect(fx - fwid * 0.26, POS.filt[1], fwid * 0.52, nk - POS.filt[1] + 2);   /* rubber adapter */
        if (flow) for (let i = 0; i < 3; i++) { const p2 = (S.t * 1.5 + i / 3) % 1; g.fillStyle = K.rgba(sol, 0.8); g.beginPath(); g.arc(fx, nk + p2 * (yb - nk) * 0.6, 1.6, 0, 6.283); g.fill(); }
      } else {
        const ft = h * 0.5, fb = h * 0.6, frw = w * 0.05;
        const fun = () => { g.beginPath(); g.moveTo(fx - frw, ft); g.lineTo(fx - 2.5, fb); g.lineTo(fx - 2.5, nk + h * 0.04); g.lineTo(fx + 2.5, nk + h * 0.04); g.lineTo(fx + 2.5, fb); g.lineTo(fx + frw, ft); };
        g.fillStyle = TH.tint(.1); fun(); g.fill(); g.strokeStyle = TH.line(.6); g.lineWidth = 1.6; fun(); g.stroke(); g.lineWidth = 1;
        if (st.stage < 2 && paperFly < 0 && !(q && q.kind === 'ppt' && T >= 6.9)) { g.fillStyle = 'rgba(240,236,226,.92)'; g.beginPath(); g.moveTo(fx - frw * 0.82, ft + 2); g.lineTo(fx, fb - 2); g.lineTo(fx + frw * 0.82, ft + 2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(160,150,130,.8)'; g.stroke(); }
        if (inPaper > 0) { g.fillStyle = K.rgba(d.col, 0.95); g.beginPath(); g.moveTo(fx - frw * 0.35 * inPaper, fb - 3 - (fb - ft) * 0.35 * inPaper); g.lineTo(fx, fb - 3); g.lineTo(fx + frw * 0.35 * inPaper, fb - 3 - (fb - ft) * 0.35 * inPaper); g.fill(); }
        if (flow) for (let i = 0; i < 3; i++) { const p2 = (S.t * 1.5 + i / 3) % 1; g.fillStyle = K.rgba(sol, 0.8); g.beginPath(); g.arc(fx, fb + p2 * (yb - fb) * 0.7, 1.6, 0, 6.283); g.fill(); }
        if (paperFly >= 0 && paperFly < 1) {   // the folded paper cone travels into the crucible
          const pp = path([fx, ft + h * 0.04], [POS.filt[0], POS.filt[1] - ch * 0.6], paperFly);
          g.fillStyle = '#ece8dc'; g.beginPath(); g.moveTo(pp[0] - cw * 0.35, pp[1] - ch * 0.4); g.lineTo(pp[0], pp[1] + ch * 0.3); g.lineTo(pp[0] + cw * 0.35, pp[1] - ch * 0.4); g.fill();
          g.fillStyle = K.rgba(d.col, 1); g.fillRect(pp[0] - cw * 0.15, pp[1] - ch * 0.2, cw * 0.3, ch * 0.25);
        }
      }

      // ---------- the crucible (drawn last, it travels between stations)
      const [cx, cy] = pos;
      const cpath = () => { g.beginPath(); g.moveTo(cx - cw / 2, cy - ch); g.lineTo(cx - cw * 0.32, cy); g.lineTo(cx + cw * 0.32, cy); g.lineTo(cx + cw / 2, cy - ch); g.closePath(); };
      if (hot > 0.02) { const rg = g.createRadialGradient(cx, cy - ch / 2, 2, cx, cy - ch / 2, cw * 1.6); rg.addColorStop(0, 'rgba(255,120,40,' + (0.55 * hot) + ')'); rg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = rg; g.fillRect(cx - cw * 1.7, cy - ch / 2 - cw * 1.7, cw * 3.4, cw * 3.4); }
      g.fillStyle = ign ? '#efece4' : 'rgba(205,228,238,.6)'; cpath(); g.fill();
      g.save(); cpath(); g.clip();
      if (!ign) { g.fillStyle = 'rgba(150,150,140,.85)'; g.fillRect(cx - cw, cy - ch * 0.3, cw * 2, ch * 0.12); }   /* sintered-glass disc */
      if (inCru > 0) {
        const base = ign ? cy : cy - ch * 0.3, hh = ch * 0.34 * inCru;
        g.fillStyle = K.rgba(ign && st.stage < 3 && q && q.char && smoke > 0.1 ? '#3a3530' : d.col, 1); g.fillRect(cx - cw, base - hh, cw * 2, hh);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(cx - cw, base - hh, cw * 2, Math.max(1.5, hh * 0.18));   /* shaded top so a white solid shows in a white crucible */
        if (ign && st.stage < 2 && q && q.kind === 'ppt') { g.fillStyle = '#ece8dc'; g.fillRect(cx - cw, base - hh - 2, cw * 2, 2); }
      }
      if (hot > 0.02) { g.fillStyle = 'rgba(255,' + Math.round(lerp(150, 70, hot)) + ',30,' + (0.75 * hot) + ')'; g.fillRect(cx - cw, cy - ch - 2, cw * 2, ch + 4); }
      g.restore();
      g.strokeStyle = ign ? (LT ? '#9c9588' : '#cfc8b8') : TH.line(.7); g.lineWidth = 1.5; cpath(); g.stroke(); g.lineWidth = 1;
      if (moving) { g.strokeStyle = LT ? '#6d7280' : '#aab0bc'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - cw * 0.45, cy - ch * 0.75); g.lineTo(cx + cw * 0.9, cy - ch * 2.6); g.lineTo(cx + cw * 0.45, cy - ch * 0.75); g.stroke(); g.lineWidth = 1; }
      if (steam > 0.02) for (let i = 0; i < 3; i++) { const p3 = (S.t * 0.7 + i / 3) % 1; g.strokeStyle = (LT ? 'rgba(90,100,130,' : 'rgba(230,235,250,') + (0.55 * steam * (1 - p3)) + ')'; g.lineWidth = 1.5; g.beginPath(); for (let y = 0; y < h * 0.09; y += 3) { const x = cx - cw * 0.25 + i * cw * 0.25 + Math.sin(y * 0.3 + S.t * 4 + i * 2) * 2.5; y ? g.lineTo(x, cy - ch - p3 * h * 0.06 - y) : g.moveTo(x, cy - ch - p3 * h * 0.06); } g.stroke(); g.lineWidth = 1; }
      if (smoke > 0.02) for (let i = 0; i < 6; i++) { const p4 = (S.t * 0.6 + i / 6) % 1; g.fillStyle = 'rgba(70,65,60,' + (0.45 * smoke * (1 - p4)) + ')'; g.beginPath(); g.arc(cx + Math.sin(i * 2.1 + S.t) * cw * 0.4, cy - ch - p4 * h * 0.16, 3 + p4 * 7, 0, 6.283); g.fill(); }

      // ---------- station names
      g.fillStyle = TH.text(.6); g.font = Math.max(9, w * 0.013) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'center';
      g.fillText(ign ? 'burner' : 'oven', hx, h * 0.965); g.fillText('desiccator', dx, h * 0.965); g.fillText('balance', bx, h * 0.965); g.fillText('hot plate', BK.x, h * 0.965); g.fillText(ign ? 'funnel' : 'suction flask', fx, h * 0.965);
      K.label(g, w, d.name, 12, 20);
    },
  });

  // ================================================================ preparation of coordination complexes
  const PREP = {
    cuam: { name: 'Tetraamminecopper(II) sulfate monohydrate', f: '[Cu(NH₃)₄]SO₄·H₂O', start: 'CuSO₄·5H₂O', Ms: 249.69, Mp: 245.75, m0: 2.5, cols: ['#7fb8ee', '#7fb8ee', '#2b4fd1', '#2b4fd1', '#1f3ab0', '#1f3ab0'],
      steps: ['Dissolve the CuSO₄·5H₂O in the minimum of water (about 4 mL)', 'Add conc. NH₃ dropwise: a pale blue precipitate forms, then dissolves to a deep-blue solution', 'Add 8 mL ethanol slowly down the side (it forms a layer)', 'Stand in ice for 30 min: dark blue crystals form', 'Filter with suction and wash with a little ethanol', 'Dry in air on filter paper and weigh'],
      traps: [['heat', 'Dry the crystals in an oven at 110 °C', 0.35, 'Heating drives off NH₃: the deep-blue complex decomposes back to a pale blue/green copper salt.'], ['water', 'Wash the crystals with water', 0.3, 'The complex is very soluble in water: washing with water dissolves much of the product. Ethanol is used because it does not dissolve it.']] },
    feox: { name: 'Potassium trioxalatoferrate(III) trihydrate', f: 'K₃[Fe(C₂O₄)₃]·3H₂O', start: 'Fe(NH₄)₂(SO₄)₂·6H₂O', Ms: 392.14, Mp: 491.24, m0: 5.0, cols: ['#d8e6c8', '#e6cf47', '#7a4a1e', '#7fd16a', '#5fcf55', '#5fcf55'], cryst: 5,
      steps: ['Dissolve the ferrous ammonium sulfate in warm water with a few drops of dilute H₂SO₄', 'Add oxalic acid solution and heat: yellow FeC₂O₄ precipitates; decant and wash', 'Add K₂C₂O₄ solution, warm to 40 °C, add 3 % H₂O₂ slowly ($\\ce{Fe^2+ -> Fe^3+}$; some brown Fe(OH)₃ forms)', 'Boil briefly, add more oxalic acid until the solution becomes clear bright green', 'Add ethanol, cool in the dark: green crystals form', 'Filter, wash with ethanol, dry in the dark and weigh'],
      traps: [['light', 'Leave the crystals in sunlight to dry', 0.25, 'The complex is photosensitive: light reduces Fe(III) to Fe(II) and oxidises oxalate to CO₂ (the basis of ferrioxalate actinometry). The crystals turn yellow-brown.'], ['hot', 'Add the H₂O₂ to a boiling solution', 0.2, 'H₂O₂ decomposes at high temperature before it can oxidise the iron, so oxidation is incomplete.']] },
    niam: { name: 'Hexaamminenickel(II) chloride', f: '[Ni(NH₃)₆]Cl₂', start: 'NiCl₂·6H₂O', Ms: 237.69, Mp: 231.78, m0: 2.5, cols: ['#7fcf7a', '#7fcf7a', '#8f6ad8', '#8f6ad8', '#7b5bd0', '#7b5bd0'],
      steps: ['Dissolve the NiCl₂·6H₂O in the minimum of water', 'Add conc. NH₃ slowly with stirring: the green solution turns blue-violet', 'Add a cold NH₃/NH₄Cl solution (common ion: lowers the solubility)', 'Cool in ice for 15 min: violet crystals form', 'Filter, wash with conc. NH₃, then ethanol', 'Dry in air and weigh'],
      traps: [['water', 'Wash the crystals with water', 0.35, 'Water dissolves the complex and, without excess NH₃, it begins to lose ammonia ligands.'], ['heat', 'Dry in an oven at 110 °C', 0.3, 'The complex loses NH₃ on heating and turns green.']] },
    cuacac: { name: 'Bis(acetylacetonato)copper(II)', f: 'Cu(acac)₂', start: 'CuSO₄·5H₂O', Ms: 249.69, Mp: 261.76, m0: 2.0, cols: ['#7fb8ee', '#7fb8ee', '#6a8ec8', '#6a8ec8', '#5a78b0', '#5a78b0'],
      steps: ['Dissolve the CuSO₄·5H₂O in water', 'Add acetylacetone dissolved in methanol', 'Add sodium acetate solution slowly with stirring (it removes the H⁺ released, so acac⁻ can bind)', 'Stir 15 min and cool: blue-grey crystals separate', 'Filter and wash with water', 'Dry in air and weigh'],
      traps: [['acid', 'Skip the sodium acetate', 0.6, 'Without a base the H⁺ released ($\\ce{Cu^2+ + 2Hacac <=> Cu(acac)2 + 2H+}$) keeps the equilibrium to the left: little product forms.']] },
  };
  // the bench sequence for every step: a list of actions, each changing the state of the beaker (see SCENE below)
  const A = {
    water: (lev) => ({ k: 'water', dur: 1.6, lev }),
    solid: (col, cap) => ({ k: 'solid', dur: 2.2, col, cap }),
    stir: (o) => ({ k: 'stir', dur: 2.6, ...o }),
    drops: (o) => ({ k: 'drops', dur: 1 + o.n * 0.42, ...o }),
    cyl: (o) => ({ k: 'cyl', dur: 2.6, ...o }),
    heat: (mode, T, dur, cap) => ({ k: 'heat', dur: dur || 1.2, mode, T, cap }),
    move: (to) => ({ k: 'move', dur: 1.1, to }),
    settle: (cap) => ({ k: 'settle', dur: 1.6, cap }),
    decant: () => ({ k: 'decant', dur: 2.8 }),
    cool: (o) => ({ k: 'cool', dur: 4.4, ...o }),
    filter: () => ({ k: 'filter', dur: 4.4 }),
    wash: (name) => ({ k: 'wash', dur: 1.9, name }),
    weigh: (cap) => ({ k: 'weigh', dur: 3.6, cap }),
  };
  const EtOH = '#eef3f7';
  const SCENE = {
    cuam: [
      [A.water(0.16), A.solid('#2f6fd0', 'Tipping in the weighed blue CuSO₄·5H₂O crystals with a spatula'), A.stir({ to: '#4f93e0', pile: 0, cap: 'Stirring with a glass rod until all the crystals dissolve' })],
      [A.drops({ name: 'conc. NH₃', n: 8, dl: 0.1, to: '#1f3ab0', ppt: { col: '#9cc8f0', peak: 0.85, redis: true }, cap: 'In the fume cupboard: conc. NH₃ added dropwise with stirring. A pale blue Cu(OH)₂ cloud forms where each drop lands, then dissolves to deep-blue [Cu(NH₃)₄]²⁺' })],
      [A.cyl({ name: 'ethanol', rcol: EtOH, dl: 0.17, layer: true, cap: 'Ethanol run slowly down the side of the beaker: it floats on the blue solution as a separate layer' })],
      [A.move('ice'), A.cool({ min: 30, col: '#1d2f8f', shape: 'needle', cap: 'Standing in ice (time-lapse): dark blue needles grow where the layers mix and sink to the bottom' })],
      [A.filter(), A.wash('ethanol')],
      [A.weigh('Dried in air on filter paper, then weighed on a tared watch glass')],
    ],
    feox: [
      [A.heat('bath', 50, 1.2, 'Warming water on a water bath'), A.water(0.18), A.drops({ name: 'dil. H₂SO₄', n: 3, dl: 0.01, cap: 'A few drops of dilute H₂SO₄ stop the Fe²⁺ from hydrolysing' }), A.solid('#cfe3c0', 'Pale green ferrous ammonium sulfate crystals added with a spatula'), A.stir({ to: '#dfead0', pile: 0, cap: 'Stirring in the warm water until the crystals dissolve' })],
      [A.cyl({ name: 'oxalic acid', rcol: EtOH, dl: 0.16, to: '#e9e6c6' }), A.heat('plate', 96, 1, 'Heating to boiling on the hot plate'), A.stir({ to: '#f0eccc', ppt: { col: '#e6cf47', to: 0.9 }, cap: 'Yellow iron(II) oxalate, FeC₂O₄, precipitates in the hot solution' }), A.heat(null, 30, 0.6, 'Hot plate off'), A.settle('Letting the yellow FeC₂O₄ settle'), A.decant()],
      [A.heat('bath', 40, 1.2, 'Water bath at 40 °C'), A.cyl({ name: 'K₂C₂O₄', rcol: EtOH, dl: 0.15, to: '#f2edc8' }), A.drops({ name: '3 % H₂O₂', n: 8, dl: 0.06, to: '#8a7a3a', ppt: { col: '#7a4a1e', peak: 0.6 }, cap: 'At 40 °C, 3 % H₂O₂ added slowly with stirring: Fe²⁺ is oxidised to Fe³⁺ and some brown Fe(OH)₃ forms' })],
      [A.heat('plate', 100, 1.6, 'Boiling briefly on the hot plate'), A.drops({ name: 'oxalic acid', n: 6, dl: 0.04, to: '#5fcf55', ppt: { to: 0 }, cap: 'More oxalic acid, drop by drop, until the brown solid dissolves: clear bright green [Fe(C₂O₄)₃]³⁻' })],
      [A.heat(null, 30, 0.6, 'Hot plate off'), A.cyl({ name: 'ethanol', rcol: EtOH, dl: 0.12, to: '#6fd065' }), A.move('ice'), A.cool({ min: 30, col: '#2fa84a', shape: 'prism', dark: true, cap: 'Wrapped in foil to keep out light and cooled in ice (time-lapse): emerald green crystals grow' })],
      [A.filter(), A.wash('ethanol'), A.weigh('Dried in the dark, then weighed on a tared watch glass')],
    ],
    niam: [
      [A.water(0.15), A.solid('#3f9a4a', 'Tipping in the green NiCl₂·6H₂O crystals with a spatula'), A.stir({ to: '#7fcf7a', pile: 0, cap: 'Stirring with a glass rod until the crystals dissolve' })],
      [A.drops({ name: 'conc. NH₃', n: 8, dl: 0.12, to: '#8f6ad8', cap: 'Conc. NH₃ added slowly with stirring (fume cupboard): green [Ni(H₂O)₆]²⁺ turns blue-violet [Ni(NH₃)₆]²⁺ from where each drop lands' })],
      [A.cyl({ name: 'NH₃/NH₄Cl', rcol: EtOH, dl: 0.14, to: '#9a7ae0', cap: 'Cold NH₃/NH₄Cl solution added: the extra ions lower the solubility of the complex (common-ion effect)' })],
      [A.move('ice'), A.cool({ min: 15, col: '#7b5bd0', shape: 'oct', cap: 'Cooling in ice (time-lapse): violet octahedral crystals form' })],
      [A.filter(), A.wash('conc. NH₃'), A.wash('ethanol')],
      [A.weigh('Dried in air, then weighed on a tared watch glass')],
    ],
    cuacac: [
      [A.water(0.17), A.solid('#2f6fd0', 'Tipping in the blue CuSO₄·5H₂O crystals with a spatula'), A.stir({ to: '#7fb8ee', pile: 0, cap: 'Stirring with a glass rod until the crystals dissolve' })],
      [A.cyl({ name: 'acac in MeOH', rcol: '#f3e9b0', dl: 0.12, to: '#6f9ad0' })],
      [A.drops({ name: 'NaOAc', n: 8, dl: 0.08, to: '#7fa6cc', ppt: { col: '#5a78b0', peak: 0.7 }, cap: 'Sodium acetate added slowly with stirring: blue-grey Cu(acac)₂ separates' })],
      [A.move('ice'), A.cool({ min: 15, col: '#55709e', shape: 'plate', stir: true, cap: 'Stirred for 15 min in ice (time-lapse): the blue-grey crystals separate' })],
      [A.filter(), A.wash('water')],
      [A.weigh('Dried in air, then weighed on a tared watch glass')],
    ],
  };
  const BADCOL = { cuam_heat: '#8fb8a8', feox_light: '#b8962e', niam_heat: '#7fcf7a' };   /* what a trap does to the colour of the product */
  const WAT = '#dfe9f2';
  const cl01 = (u) => Math.max(0, Math.min(1, u)), ease = (u) => { u = cl01(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u, span = (T, a, b) => cl01((T - a) / (b - a));
  const fresh = () => ({ loc: 'plate', lev: 0, col: WAT, colB: null, spr: 0, ex: 0, pile: 0, pileCol: '#2f6fd0', src: 1, ppt: 0, pptCol: '#ffffff', pptSet: 0, layer: 0, layerLev: 0, layerCol: EtOH,
    cryst: 0, crystCol: '#2244aa', shape: 'needle', cake: 0, cakeCol: '#2244aa', wg: 0, T: 22, heat: null, dark: 0, filt: 0, waste: 0, flashes: [] });
  const colTo = (s, to, f, ex) => { if (!to) return; if (f >= 1) { s.col = to; s.colB = null; } else if (f > 0) { s.colB = to; s.spr = f; s.ex = ex; } };
  const dropTimes = (n) => Array.from({ length: n }, (_, j) => 0.12 + (0.78 * (j + 0.5)) / n);
  // the state of the bench at fraction f of action a (s is the state when a starts; it is changed in place)
  function apply(s, a, f) {
    s.flashes = [];
    if (a.k === 'water') { s.lev += a.lev * ease(span(f, 0.2, 0.85)); }
    else if (a.k === 'solid') { s.pileCol = a.col; s.pile = ease(span(f, 0.3, 0.9)); s.src = 1 - s.pile; }
    else if (a.k === 'stir') {
      if (a.pile != null) s.pile *= 1 - ease(span(f, 0.05, 0.8));
      colTo(s, a.to, ease(span(f, 0.1, 0.95)), 0);
      if (a.ppt) { s.pptCol = a.ppt.col; s.ppt = lerp(s.ppt, a.ppt.to, ease(span(f, 0.15, 0.85))); s.pptSet = 0; }
    } else if (a.k === 'drops') {
      const ts = dropTimes(a.n), dur = a.dur;
      let q = 0; ts.forEach((t0) => { const age = (f - t0) * dur - 0.14; if (age > 0) { q += Math.min(1, age / 0.5); if (age < 1.6) s.flashes.push(age); } });
      q /= a.n; s.lev += (a.dl || 0) * q;
      if (a.ppt && a.ppt.redis) { s.pptCol = a.ppt.col; s.ppt = a.ppt.peak * (q < 0.4 ? q / 0.4 : 1 - (q - 0.4) / 0.6); s.pptSet = 0; colTo(s, a.to, ease(span(q, 0.4, 1)), -0.18); }
      else {
        if (a.ppt && a.ppt.col) { s.pptCol = s.ppt > 0.02 ? C.mix(s.pptCol, a.ppt.col, Math.min(1, q * 1.5)) : a.ppt.col; s.ppt = lerp(s.ppt, a.ppt.peak, q); s.pptSet = s.pptSet * (1 - q); }
        if (a.ppt && a.ppt.to === 0) s.ppt *= 1 - q;
        colTo(s, a.to, ease(q), -0.18);
      }
      s.flashCol = a.ppt && a.ppt.col ? a.ppt.col : a.to || '#eef3f7';
    } else if (a.k === 'cyl') {
      const q = ease(span(f, 0.35, 0.78));
      if (a.layer) { s.layer = q > 0 ? 1 : s.layer; s.layerCol = a.rcol; s.layerLev = a.dl * q; }
      else { s.lev += a.dl * q; colTo(s, a.to, ease(span(f, 0.4, 1)), -0.3); }
    } else if (a.k === 'heat') {
      s.T = lerp(s.T, a.T, ease(f)); if (a.mode || f > 0.5) s.heat = a.mode;
    } else if (a.k === 'move') { if (f >= 1) s.loc = a.to; if (a.to !== 'plate') s.heat = null; }
    else if (a.k === 'settle') s.pptSet = ease(f);
    else if (a.k === 'decant') { s.lev *= 1 - 0.7 * ease(span(f, 0.3, 0.78)); s.waste = Math.max(s.waste, ease(span(f, 0.3, 0.78))); }
    else if (a.k === 'cool') {
      s.T = lerp(s.T, 4, ease(span(f, 0, 0.5))); s.crystCol = a.col; s.shape = a.shape; s.cryst = ease(span(f, 0.12, 1)); s.ppt *= 1 - ease(f);
      s.layer *= 1 - 0.7 * ease(f); if (a.dark) s.dark = ease(span(f, 0, 0.15));
    } else if (a.k === 'filter') {
      const q = ease(span(f, 0.3, 0.78));
      s.cakeCol = s.crystCol; s.cake = q; s.filt = ease(span(f, 0.4, 0.9)); s.dark *= 1 - ease(span(f, 0, 0.1));
      s.lev *= 1 - q; s.cryst *= 1 - q; s.layerLev *= 1 - q; if (f >= 1) { s.loc = 'plate'; s.layer = 0; s.T = 22; s.heat = null; }
    } else if (a.k === 'wash') s.filt = Math.min(1.25, s.filt + 0.1 * ease(f));
    else if (a.k === 'weigh') { s.wg = ease(span(f, 0.08, 0.7)); s.cake = 1 - s.wg; }
    return s;
  }
  // state after `n` finished steps, plus the running action of step n (if any)
  function benchState(k, done, T) {
    const sc = SCENE[k], s = fresh();
    let act = null, f = 0;
    for (let i = 0; i < done; i++) {
      const last = i === done - 1;
      let t = T == null ? Infinity : T;
      for (const a of sc[i]) {
        if (last && t < a.dur) { act = a; f = Math.max(0, t / a.dur); apply(s, a, f); return { s, act, f }; }
        apply(s, a, 1); if (last) t -= a.dur;
      }
    }
    s.flashes = [];
    return { s, act, f };
  }

  PX.add({
    id: 'complex-prep', area: 'Inorganic preparations & gravimetry', title: 'Preparation of coordination complexes', short: 'Do the steps in order, find the % yield', aspect: 0.5,
    steps: ['Choose a complex and the mass of starting material.', 'Do the steps in the correct order (the buttons are shuffled). Watch each one on the bench: dissolving and stirring, dropwise addition, crystallising in ice, suction filtration on a Büchner funnel, weighing. Avoid the traps: each one is a common mistake.', 'Theoretical yield: all four preparations are 1 : 1 in the metal, so $n_{\\text{product}} = n_{\\text{start}} = \\dfrac{m_{\\text{start}}}{M_{\\text{start}}}$ and $m_{\\text{theoretical}} = n_{\\text{product}} \\times M_{\\text{product}}$.', '$\\%\\ \\text{yield} = \\dfrac{m_{\\text{actual}}}{m_{\\text{theoretical}}} \\times 100$'],
    custom(api, S) {
      const st = (S.p = { k: 'cuam', done: [], pen: 1, notes: [], m: null, eff: 0.72 + Math.random() * 0.14, t0: null });
      const setup = () => { const d = PREP[st.k]; st.done = []; st.pen = 1; st.notes = []; st.m = st.m || d.m0; st.order = d.steps.map((x, i) => i).sort(() => Math.random() - 0.5); st.final = null; st.t0 = null; st.trap = null; render(); api.msg(''); api.answer(null); };
      const render = () => {
        const d = PREP[st.k];
        const fit = (id) => { const e = api.$(id); if (e) { e.style.width = '100%'; e.style.maxWidth = '100%'; e.parentElement.style.minWidth = '0'; } };   /* long option names must not widen the page on phones */
        api.$('params').innerHTML = '<div class="two-col">' + sel('cK', 'Complex', Object.keys(PREP).map((k) => [k, PREP[k].f + ': ' + PREP[k].name]), st.k) + '<div class="field"><label for="cM">Mass of ' + d.start + ' <output>g</output></label><input type="number" id="cM" step="0.01" min="0.5" max="10" value="' + st.m + '"></div></div>';
        fit('cK');
        api.$('actions').innerHTML = st.order.map((i) => btn('s' + i, d.steps[i], false, st.done.includes(i) ? ' disabled' : '')).join('') + d.traps.map((t) => btn('t_' + t[0], '⚠ ' + t[1])).join('') + btn('reset', 'Start again');
        api.table('Procedure followed', [{ k: 'n', label: '#', dp: 0 }, { k: 'what', label: 'Step' }], st.done.map((i, n) => ({ n: n + 1, what: d.steps[i] })).concat(st.notes.map((t) => ({ n: '', what: '⚠ ' + t }))));
        api.readouts([['Starting material', st.m + ' g ' + d.start], ['Product', d.f]]);
      };
      api.$('params').oninput = (ev) => { if (ev.target.id === 'cK') { st.k = ev.target.value; st.m = PREP[st.k].m0; setup(); } else if (ev.target.id === 'cM') { const v = parseFloat(ev.target.value); if (v > 0) { st.m = v; api.readouts([['Starting material', st.m + ' g ' + PREP[st.k].start], ['Product', PREP[st.k].f]]); } } };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const d = PREP[st.k], a = b.dataset.a;
        if (a === 'reset') { setup(); return; }
        if (a.startsWith('t_')) { const t = d.traps.find((x) => x[0] === a.slice(2)); if (!st.notes.includes(t[3])) { st.notes.push(t[3]); st.pen *= 1 - t[2]; } st.trap = { k: t[0], label: t[1], t0: S.t }; api.msg('⚠ ' + t[3], 'bad'); render(); return; }
        const i = +a.slice(1);
        if (i !== st.done.length) { api.msg('Not yet: “' + esc(d.steps[i]) + '” comes later. Think about what must happen first.', 'warn'); st.pen *= 0.97; return; }
        st.done.push(i); st.t0 = S.t;
        if (st.done.length === d.steps.length) {
          const theo = (st.m / d.Ms) * d.Mp, actual = Number((theo * st.eff * st.pen).toFixed(3)), n0 = st.m / d.Ms;
          st.final = { theo, actual };
          api.msg('Product weighed: <b>' + actual.toFixed(3) + ' g</b> of ' + d.f + '. Calculate the theoretical and the percentage yield.', 'ok');
          api.answer([{ id: 'th', label: 'Theoretical yield', unit: 'g', truth: theo, dp: 3, tol: 0.02 }, { id: 'py', label: 'Percentage yield', unit: '%', truth: (actual / theo) * 100, dp: 1, abs: true, tol: 1.0 }],
            [`moles of ${d.start}: $n = \\dfrac{m}{M} = \\dfrac{${st.m}\\ \\text{g}}{${d.Ms}\\ \\text{g mol}^{-1}} = ${n0.toFixed(5)}\\ \\text{mol}$`, `1 : 1 in the metal, so moles of ${d.f} $= ${n0.toFixed(5)}\\ \\text{mol}$`, `theoretical yield: $m = n \\times M = ${n0.toFixed(5)} \\times ${d.Mp} = ${theo.toFixed(3)}\\ \\text{g}$`, `$\\%\\ \\text{yield} = \\dfrac{${actual.toFixed(3)}}{${theo.toFixed(3)}} \\times 100 = ${((actual / theo) * 100).toFixed(1)}\\ \\%$`]);
        } else api.msg('Done: ' + esc(d.steps[i]) + '.');
        render();
      };
      setup();
    },
    draw(g, w, h, s0, c, S) {
      const st = S.p; if (!st) return; const d = PREP[st.k], LT = TH.light, n = st.done.length;
      const T = st.t0 == null ? null : S.t - st.t0;
      const { s, act, f } = benchState(st.k, n, T);
      // traps that spoil the product show on the crystals
      const trapped = d.traps.filter((t) => st.notes.includes(t[3])).map((t) => t[0]);
      const bad = trapped.map((t) => BADCOL[st.k + '_' + t]).find(Boolean);
      const amt = Math.max(0.35, st.pen);
      const prodCol = (col) => (bad ? C.mix(col, bad, 0.75) : col);

      // ---------- layout (everything scales with the canvas)
      const yb = h * 0.9, plH = h * 0.06, X0 = w * 0.085, X1 = w * 0.31, X2 = w * 0.53, X3 = w * 0.745, X4 = w * 0.915;
      const bw = Math.max(28, w * 0.1), bh = h * 0.38, fs = Math.max(9, w * 0.0135);
      const bathOn = s.heat === 'bath' && s.loc === 'plate';
      const POS = { plate: [X1, yb - plH - (bathOn ? h * 0.012 : 0)], ice: [X2, yb - h * 0.035] };
      const funTop = yb - h * 0.58, funW = w * 0.085, flTop = yb - h * 0.32;
      g.fillStyle = LT ? 'rgba(120,110,150,.12)' : 'rgba(255,255,255,.04)'; g.fillRect(0, yb, w, h - yb); g.strokeStyle = TH.line(0.25); g.beginPath(); g.moveTo(0, yb); g.lineTo(w, yb); g.stroke();

      // ---------- where the beaker is and how it is tilted
      const path = (a, b, u) => { const e = ease(u); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(Math.PI * e) * h * 0.14]; };
      const lipAt = (ang) => { const a = Math.abs(ang), sg = ang < 0 ? -1 : 1; return [sg * ((bw / 2) * Math.cos(a) + bh * Math.sin(a)), (bw / 2) * Math.sin(a) - bh * Math.cos(a)]; };   /* the lip on the side the beaker tips towards */
      let bp = POS[s.loc] || POS.plate, ang = 0, pour = 0, pourTo = null;
      const tiltTo = (from, tgt, u1, u2, dir) => {   // carry the beaker over, tip it until the lip is over the target, pour, stand it up, bring it back
        const tl = ease(span(f, u1, u1 + 0.1)) * (1 - ease(span(f, u2, u2 + 0.1)));
        const lp = lipAt(1.25 * dir), there = [tgt[0] - lp[0], tgt[1] - lp[1]];
        if (f < u1) bp = path(from, there, span(f, 0, u1));
        else if (f < u2 + 0.1) bp = there;
        else bp = path(there, POS.plate, span(f, u2 + 0.1, 1));
        ang = 1.25 * tl * dir; pour = f > u1 + 0.08 && f < u2 ? 1 : 0; pourTo = tgt;
      };
      if (act && act.k === 'move') bp = path(POS[s.loc], POS[act.to], f);
      if (act && act.k === 'filter') tiltTo(POS[s.loc] || POS.plate, [X3 - funW * 0.2, funTop - h * 0.04], 0.2, 0.78, 1);
      if (act && act.k === 'decant') tiltTo(POS.plate, [X1 - w * 0.115, yb - h * 0.2], 0.2, 0.78, -1);

      // ---------- left: starting material on a watch glass
      const watch = (x, y, ww, fill, col) => {
        g.fillStyle = TH.tint(0.12); g.strokeStyle = TH.line(0.55); g.lineWidth = 1.4;
        g.beginPath(); g.ellipse(x, y - ww * 0.06, ww / 2, ww * 0.1, 0, 0, Math.PI); g.fill(); g.stroke();
        if (fill > 0.01) { g.fillStyle = col; const hh = ww * 0.16 * Math.sqrt(fill); g.beginPath(); g.ellipse(x, y - ww * 0.06, ww * 0.32 * Math.sqrt(fill), hh, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) g.fillRect(x - ww * 0.2 * fill + i * ww * 0.07 * fill, y - ww * 0.06 - hh * (0.3 + (i % 3) * 0.2), 2, 2); }
        g.lineWidth = 1;
      };
      if (s.src > 0.01) watch(X0, yb, w * 0.08, s.src, SCENE[st.k][0].find((a) => a.k === 'solid').col);

      // ---------- hot plate (with a water bath on it when warming gently)
      const hpOn = s.heat ? 1 : 0, hot = cl01((s.T - 25) / 70);
      g.fillStyle = LT ? '#8f8a9c' : '#3b2d55'; g.fillRect(X1 - w * 0.07, yb - plH, w * 0.14, plH);
      g.fillStyle = hpOn ? 'rgb(' + Math.round(lerp(LT ? 120 : 70, 255, hot)) + ',' + Math.round(lerp(LT ? 115 : 60, 95, hot)) + ',' + Math.round(lerp(LT ? 125 : 90, 45, hot)) + ')' : (LT ? '#77727f' : '#463a5e');
      g.fillRect(X1 - w * 0.065, yb - plH - h * 0.012, w * 0.13, h * 0.012);
      g.fillStyle = LT ? '#e6e2ec' : '#c9b8e6'; g.beginPath(); g.arc(X1 + w * 0.045, yb - plH / 2, Math.max(2.5, plH * 0.25), 0, 6.283); g.fill();
      g.fillStyle = hpOn ? '#ff6a3d' : TH.line(0.3); g.beginPath(); g.arc(X1 - w * 0.05, yb - plH / 2, 2, 0, 6.283); g.fill();
      const bathW = bw * 1.9, bathH = bh * 0.42, bathY = yb - plH - h * 0.012;
      if (bathOn || (act && act.k === 'heat' && act.mode === 'bath')) {
        g.fillStyle = TH.tint(0.08); g.fillRect(X1 - bathW / 2, bathY - bathH, bathW, bathH);
      }

      // ---------- ice bath (a plastic tub of ice and water)
      const tubW = w * 0.17, tubH = h * 0.22, tubY = yb;
      g.fillStyle = LT ? 'rgba(120,150,190,.18)' : 'rgba(150,190,240,.10)'; g.fillRect(X2 - tubW / 2, tubY - tubH, tubW, tubH);
      g.fillStyle = 'rgba(190,220,245,.35)'; g.fillRect(X2 - tubW / 2 + 2, tubY - tubH * 0.72, tubW - 4, tubH * 0.72 - 2);
      const cube = (x, y, r, a) => { g.fillStyle = 'rgba(238,246,255,' + a + ')'; g.strokeStyle = LT ? 'rgba(90,120,160,.5)' : 'rgba(255,255,255,.6)'; g.beginPath(); if (g.roundRect) g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35); else g.rect(x - r, y - r, r * 2, r * 2); g.fill(); g.stroke(); };
      const cr = Math.max(3, w * 0.0075);
      for (let i = 0; i < 12; i++) cube(X2 - tubW * 0.44 + i * tubW * 0.08, tubY - tubH * 0.7 + (i % 3) * cr * 0.7, cr * (0.8 + (i % 4) * 0.12), 0.6);

      // ---------- Büchner funnel on a side-arm (Büchner) flask, tubing to the water pump
      const flW = w * 0.085;
      const flask = () => { g.beginPath(); g.moveTo(X3 - flW * 0.16, flTop); g.lineTo(X3 - flW * 0.16, flTop + h * 0.07); g.lineTo(X3 - flW / 2, yb); g.lineTo(X3 + flW / 2, yb); g.lineTo(X3 + flW * 0.16, flTop + h * 0.07); g.lineTo(X3 + flW * 0.16, flTop); };
      g.fillStyle = TH.tint(0.06); flask(); g.closePath(); g.fill();
      g.save(); flask(); g.closePath(); g.clip();
      if (s.filt > 0) { g.fillStyle = K.rgba(C.mix(s.col === WAT ? '#cfe0ee' : s.col, '#ffffff', 0.45), 0.85); g.fillRect(X3 - flW, yb - (yb - flTop) * 0.32 * Math.min(1.25, s.filt), flW * 2, yb); }
      g.restore();
      g.strokeStyle = TH.line(0.6); g.lineWidth = 1.6; flask(); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(X3 + flW * 0.16, flTop + h * 0.03); g.lineTo(X3 + flW * 0.42, flTop + h * 0.03); g.stroke();
      g.strokeStyle = LT ? '#7a5a4a' : '#8a6a5a'; g.lineWidth = Math.max(3, w * 0.006); g.beginPath(); g.moveTo(X3 + flW * 0.42, flTop + h * 0.03); g.quadraticCurveTo(X3 + flW * 0.9, flTop + h * 0.02, X3 + flW * 0.85, yb - 2); g.stroke(); g.lineWidth = 1;
      g.fillStyle = TH.text(0.5); g.font = Math.max(8, fs * 0.82) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'left'; g.fillText('to pump', X3 + flW * 0.5, flTop - h * 0.015);
      g.fillStyle = LT ? '#5a5560' : '#2a2230'; g.fillRect(X3 - flW * 0.22, flTop - h * 0.03, flW * 0.44, h * 0.035);   /* rubber bung */
      // the funnel: white porcelain, flat perforated plate under the filter paper
      const fTop = funTop, fPlate = funTop + h * 0.08, porc = LT ? '#f4f1ea' : '#ece8de';
      g.fillStyle = porc; g.strokeStyle = LT ? '#9c9588' : '#bdb6a6'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(X3 - funW / 2, fTop); g.lineTo(X3 - funW / 2, fPlate); g.lineTo(X3 - funW * 0.12, fPlate + h * 0.05); g.lineTo(X3 - funW * 0.06, flTop - h * 0.03); g.lineTo(X3 + funW * 0.06, flTop - h * 0.03); g.lineTo(X3 + funW * 0.12, fPlate + h * 0.05); g.lineTo(X3 + funW / 2, fPlate); g.lineTo(X3 + funW / 2, fTop); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = LT ? '#d6d0c4' : '#5a4f63'; g.fillRect(X3 - funW / 2 + 3, fTop + 1, funW - 6, fPlate - fTop - 1);   /* inside of the open bowl */
      g.fillStyle = LT ? '#c9c2b4' : '#4a4054'; g.beginPath(); g.ellipse(X3, fTop + 1, funW / 2 - 3, Math.max(2, h * 0.01), 0, 0, 6.283); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(X3 - funW / 2 + 3, fPlate - 3, funW - 6, 2.5);   /* filter paper */
      if (s.cake > 0.01) {
        const ch = h * 0.035 * s.cake * amt;
        g.fillStyle = prodCol(s.cakeCol); g.fillRect(X3 - funW / 2 + 3, fPlate - 3 - ch, funW - 6, ch);
        g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 8; i++) g.fillRect(X3 - funW / 2 + 5 + i * (funW - 10) / 8, fPlate - 3 - ch * (0.4 + (i % 3) * 0.2), 2, 1.5);
      }
      if (act && (act.k === 'filter' || act.k === 'wash') && f > 0.3 && f < 0.95) for (let i = 0; i < 3; i++) { const p2 = (S.t * 1.4 + i / 3) % 1; g.fillStyle = K.rgba('#cfe0ee', 0.8); g.beginPath(); g.arc(X3, flTop + p2 * (yb - flTop) * 0.55, 1.6, 0, 6.283); g.fill(); }

      // ---------- balance with a watch glass on the pan
      const bx = X4, panY = yb - h * 0.14;
      g.fillStyle = TH.stand; g.fillRect(bx - w * 0.065, yb - h * 0.11, w * 0.13, h * 0.11); g.fillRect(bx - 3, panY, 6, h * 0.03);
      g.fillStyle = TH.metal; g.fillRect(bx - w * 0.045, panY, w * 0.09, h * 0.008);
      watch(bx, panY, w * 0.075, s.wg * amt, prodCol(s.cakeCol));
      let shown = 0;
      if (s.wg > 0 && st.final) shown = act && act.k === 'weigh' ? st.final.actual * ease(span(f, 0.1, 0.75)) + (f < 0.9 ? Math.sin(S.t * 29) * 0.002 * (1 - f) : 0) : st.final.actual;
      else if (s.wg > 0) shown = 0;
      g.fillStyle = '#0d0618'; g.fillRect(bx - w * 0.055, yb - h * 0.09, w * 0.11, h * 0.06);
      g.fillStyle = '#7cf0b4'; g.font = '700 ' + Math.min(Math.max(9, w * 0.018), (w * 0.11) / 5.6) + 'px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(Math.max(0, shown).toFixed(3) + ' g', bx, yb - h * 0.048);

      // ---------- waste beaker for decanting
      if (s.waste > 0 || (act && act.k === 'decant')) {
        const wx = X1 - w * 0.115, ww = bw * 0.8, wh = bh * 0.55;
        g.fillStyle = TH.tint(0.06); g.fillRect(wx - ww / 2, yb - wh, ww, wh);
        g.fillStyle = K.rgba('#f0eccc', 0.8); const wl = wh * 0.45 * s.waste; g.fillRect(wx - ww / 2, yb - wl, ww, wl);
        g.strokeStyle = TH.line(0.6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(wx - ww / 2, yb - wh); g.lineTo(wx - ww / 2, yb); g.lineTo(wx + ww / 2, yb); g.lineTo(wx + ww / 2, yb - wh); g.stroke(); g.lineWidth = 1;
      }

      // ---------- the beaker and its contents
      const [x, yB] = bp;
      const bkPath = () => { g.beginPath(); g.moveTo(-bw / 2, -bh); g.lineTo(-bw / 2, -3); g.quadraticCurveTo(-bw / 2, 0, -bw / 2 + 3, 0); g.lineTo(bw / 2 - 3, 0); g.quadraticCurveTo(bw / 2, 0, bw / 2, -3); g.lineTo(bw / 2, -bh); };
      const rndv = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      g.save(); g.translate(x, yB); g.rotate(ang);
      g.fillStyle = TH.tint(0.06); bkPath(); g.closePath(); g.fill();
      g.save(); bkPath(); g.closePath(); g.clip(); g.rotate(-ang);
      const totLev = s.lev + (s.layer > 0 ? s.layerLev : 0);
      const surf = -bh * totLev * (1 - 0.45 * Math.min(1, Math.abs(ang) / 1.25)), iface = surf + bh * (s.layer > 0 ? s.layerLev : 0) * (1 - 0.45 * Math.min(1, Math.abs(ang) / 1.25));
      const vort = act && (act.k === 'stir' || act.k === 'drops' || (act.k === 'cool' && act.stir)) ? 1 : 0;
      const wave = (xx) => Math.sin(xx * 0.3 + S.t * 3) * 0.7 + vort * (bh * 0.035 * Math.exp(-((xx / (bw * 0.25)) ** 2)) - bh * 0.012);
      const LX = bw + bh * 1.2, liqPath = (top) => { g.beginPath(); g.moveTo(-LX, bh); g.lineTo(-LX, top); for (let xx = -LX; xx <= LX; xx += 3) g.lineTo(xx, top + wave(xx)); g.lineTo(LX, bh); g.closePath(); };
      if (totLev > 0.005) {
        // the main solution, with the new colour spreading from where the reagent goes in
        const ex = s.ex * bw, ey = iface + 4;
        if (s.colB) { const gr = g.createRadialGradient(ex, ey, 0, ex, ey, lerp(4, bh * 1.4, s.spr)); gr.addColorStop(0, K.rgba(s.colB, 0.86)); gr.addColorStop(0.6, K.rgba(s.colB, 0.86)); gr.addColorStop(1, K.rgba(s.col, 0.86)); g.fillStyle = gr; }
        else g.fillStyle = K.rgba(s.col, 0.86);
        liqPath(iface); g.fill();
        if (s.flashes.length) s.flashes.forEach((age) => { const r = 3 + age * bw * 0.5, a = 0.75 * (1 - age / 1.6); const gr = g.createRadialGradient(ex, iface + 3, 0, ex, iface + 3, r); gr.addColorStop(0, K.rgba(s.flashCol, a)); gr.addColorStop(1, K.rgba(s.flashCol, 0)); g.fillStyle = gr; g.fillRect(ex - r, iface - 2, r * 2, r * 2); });
        if (s.layer > 0 && s.layerLev > 0.003) {   // ethanol floating on top; the boundary blurs as the layers mix
          const lg = g.createLinearGradient(0, surf, 0, iface + bh * 0.05 * (1 - s.layer + 0.2));
          lg.addColorStop(0, K.rgba(s.layerCol, 0.22)); lg.addColorStop(0.8, K.rgba(s.layerCol, 0.22)); lg.addColorStop(1, K.rgba(C.mix(s.layerCol, s.col, 0.5), 0));
          g.fillStyle = lg; liqPath(surf); g.fill();
          g.strokeStyle = 'rgba(255,255,255,' + (0.5 * s.layer) + ')'; g.beginPath(); g.moveTo(-bw, iface); g.lineTo(bw, iface); g.stroke();
        }
        // precipitate: a cloud while it is suspended, a layer once it settles
        if (s.ppt > 0.01) {
          const susp = s.ppt * (1 - s.pptSet);
          if (susp > 0.01) { const gr = g.createRadialGradient(ex, iface + bh * 0.1, 0, ex, iface + bh * 0.1, bh * 0.9); gr.addColorStop(0, K.rgba(s.pptCol, Math.min(0.9, susp))); gr.addColorStop(1, K.rgba(s.pptCol, susp * 0.45)); g.fillStyle = gr; liqPath(iface); g.fill();
            g.fillStyle = K.rgba(s.pptCol, 0.95); for (let i = 0; i < Math.round(26 * susp); i++) { const px = (rndv(i, 1) - 0.5) * bw * 0.9 + Math.sin(S.t * 1.3 + i) * 2, py = lerp(iface + 4, -3, rndv(i, 2)); g.beginPath(); g.arc(px, py, 1.3 + rndv(i, 3) * 1.4, 0, 6.283); g.fill(); } }
          const sh = s.ppt * s.pptSet * bh * 0.09;
          if (sh > 0.5) { g.save(); g.rotate(ang); g.fillStyle = K.rgba(C.mix(s.pptCol, '#000000', 0.12), 1); g.fillRect(-bw, -sh, bw * 2, sh + 2); g.restore(); }   /* settled solid stays on the bottom of the glass, even when it is tipped */
        }
        g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath(); for (let xx = -bw; xx <= bw; xx += 3) { const yy = surf + wave(xx); if (xx === -bw) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke(); g.lineWidth = 1;
      }
      // undissolved crystals of the starting material
      if (s.pile > 0.01) for (let i = 0; i < Math.round(16 * s.pile); i++) { g.fillStyle = s.pileCol; g.save(); g.translate((rndv(i, 4) - 0.5) * bw * 0.7, -2 - rndv(i, 5) * bh * 0.05); g.rotate(rndv(i, 6) * 3); g.fillRect(-2.6, -1.8, 5.2, 3.6); g.restore(); }
      // product crystals: they appear where the solution is saturated and settle on the bottom
      if (s.cryst > 0.01) {
        const nC = Math.round(34 * s.cryst * amt), col = prodCol(s.crystCol), sz = Math.max(2.2, bw * 0.06) * (0.6 + 0.6 * s.cryst);
        for (let i = 0; i < nC; i++) {
          const born = i / 34, gr2 = cl01((s.cryst - born) * 3), fall = cl01((s.cryst - born) * 2.2);
          const y0 = s.layerLev > 0.01 ? iface : surf * rndv(i, 8), yy = lerp(y0 + 4, -2 - rndv(i, 9) * bh * 0.05, ease(fall));
          g.save(); g.translate((rndv(i, 7) - 0.5) * bw * 0.85, yy); g.rotate(rndv(i, 10) * 3.1);
          const z = sz * (0.4 + 0.6 * gr2);
          g.fillStyle = col; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.7; g.beginPath();
          if (s.shape === 'needle') g.rect(-z * 1.6, -z * 0.22, z * 3.2, z * 0.44);
          else if (s.shape === 'oct') { g.moveTo(0, -z); g.lineTo(z * 0.8, 0); g.lineTo(0, z); g.lineTo(-z * 0.8, 0); g.closePath(); }
          else if (s.shape === 'prism') { g.moveTo(-z * 1.1, 0); g.lineTo(-z * 0.6, -z * 0.5); g.lineTo(z * 0.6, -z * 0.5); g.lineTo(z * 1.1, 0); g.lineTo(z * 0.6, z * 0.5); g.lineTo(-z * 0.6, z * 0.5); g.closePath(); }
          else g.rect(-z * 0.8, -z * 0.5, z * 1.6, z);
          g.fill(); g.stroke(); g.restore();
        }
      }
      if (s.T > 70 && s.lev > 0.02) { g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) { const p2 = (S.t * 1.1 + i / 6) % 1; g.beginPath(); g.arc((rndv(i, 11) - 0.5) * bw * 0.8, lerp(-3, iface, p2), 1 + p2 * 1.4, 0, 6.283); g.fill(); } }   /* boiling */
      g.restore();
      g.strokeStyle = TH.line(0.65); g.lineWidth = 1.7; bkPath(); g.stroke();
      g.beginPath(); g.moveTo(-bw / 2 - 4, -bh - 3); g.lineTo(-bw / 2, -bh + 2); g.stroke();
      g.lineWidth = 1; g.strokeStyle = TH.line(0.35); for (let i = 1; i <= 3; i++) { g.beginPath(); g.moveTo(bw / 2 - bw * 0.22, -bh * i * 0.22); g.lineTo(bw / 2 - 2, -bh * i * 0.22); g.stroke(); }
      if (s.dark > 0.02) {   // aluminium foil wrapped round the beaker keeps the light out
        g.globalAlpha = 0.86 * s.dark; g.fillStyle = LT ? '#a9aeb6' : '#8d939c'; g.fillRect(-bw / 2 - 2, -bh - 4, bw + 4, bh + 4);
        g.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-bw / 2 + rndv(i, 12) * bw, -bh); g.lineTo(-bw / 2 + rndv(i, 13) * bw, -bh * 0.4); g.lineTo(-bw / 2 + rndv(i, 14) * bw, 0); g.stroke(); }
        g.globalAlpha = 1;
      }
      if (s.loc === 'ice' && !(act && (act.k === 'move' || act.k === 'filter')) && s.T < 10) { g.fillStyle = 'rgba(220,238,255,.8)'; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(i % 2 ? bw / 2 + 1.5 : -bw / 2 - 1.5, -bh * 0.1 - rndv(i, 15) * bh * 0.5, 1.3, 0, 6.283); g.fill(); } }   /* dew on the cold glass */
      g.restore();
      const wsurf = yB + surf;   /* world y of the top surface (beaker upright) */

      // the stream while pouring from the tilted beaker
      if (pour && pourTo) {
        const lp = lipAt(ang), lx = x + lp[0], ly = yB + lp[1];
        const strCol = act.k === 'decant' ? '#f0eccc' : s.cryst > 0.05 ? C.mix(s.col, s.crystCol, 0.4) : s.col;
        g.strokeStyle = K.rgba(strCol, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx + 4 * Math.sign(ang), ly + 6, pourTo[0] + Math.sin(S.t * 30) * 0.6, pourTo[1] + h * 0.04); g.stroke(); g.lineWidth = 1;
      }
      // water bath in front of the beaker
      if (bathOn) {
        g.fillStyle = 'rgba(170,210,240,.32)'; g.fillRect(X1 - bathW / 2, bathY - bathH * 0.78, bathW, bathH * 0.78);
        g.strokeStyle = TH.line(0.55); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X1 - bathW / 2, bathY - bathH); g.lineTo(X1 - bathW / 2, bathY); g.lineTo(X1 + bathW / 2, bathY); g.lineTo(X1 + bathW / 2, bathY - bathH); g.stroke(); g.lineWidth = 1;
      }
      // ice in front of the beaker, and the tub wall
      for (let i = 0; i < 7; i++) cube(X2 - tubW * 0.42 + i * tubW * 0.14, tubY - tubH * (0.18 + (i % 3) * 0.14), cr * (0.9 + (i % 2) * 0.25), 0.5);
      g.strokeStyle = TH.line(0.5); g.lineWidth = 1.6; g.beginPath(); g.moveTo(X2 - tubW / 2, tubY - tubH); g.lineTo(X2 - tubW / 2 + 3, tubY); g.lineTo(X2 + tubW / 2 - 3, tubY); g.lineTo(X2 + tubW / 2, tubY - tubH); g.stroke(); g.lineWidth = 1;

      // ---------- tools for the running action
      let cap = '';
      const glassCol = LT ? 'rgba(90,120,150,.85)' : 'rgba(215,235,255,.85)';
      const stirring = act && ((act.k === 'stir') || (act.k === 'drops') || (act.k === 'cool' && act.stir));
      if (stirring && s.lev > 0.02) {   // glass rod circling in the liquid (slides in at the start, out at the end)
        const inn = ease(span(f, 0, 0.08)) * (1 - ease(span(f, 0.94, 1))), th = S.t * 7, R = bw * 0.24;
        const tx = x + R * Math.cos(th) * inn, ty = lerp(yB - bh * 1.6, yB - bh * 0.08 + 2 * Math.sin(th), inn), hx = x + bw * 0.12 + R * 0.3 * Math.cos(th), hy = ty - bh * 1.15;
        const sY = Math.max(wsurf, Math.min(ty, hy)), sk = cl01((sY - hy) / Math.max(1, ty - hy)), sx = lerp(hx, tx, sk);
        g.lineCap = 'round'; g.strokeStyle = glassCol; g.lineWidth = Math.max(2.5, w * 0.005);
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(sx, sY); g.stroke();
        g.globalAlpha = 0.6; g.beginPath(); g.moveTo(sx + 1.5, sY); g.lineTo(tx + 2.5, ty); g.stroke(); g.globalAlpha = 1;   /* below the surface the rod looks displaced */
        g.lineCap = 'butt'; g.lineWidth = 1;
      }
      if (act) {
        const k = act.k;
        if (k === 'water' || k === 'wash') {   // wash bottle: squeezed, a jet from the bent nozzle
          const tgt = k === 'wash' ? [X3, funTop + h * 0.06] : [x, yB - bh * 0.15];
          const mv = ease(span(f, 0, 0.18)) * (1 - ease(span(f, 0.88, 1))), sq = f > 0.2 && f < 0.85 ? 1 : 0;
          const ox = lerp(X0, tgt[0] - w * 0.07, mv), oy = lerp(yb, tgt[1] - h * 0.18, mv), bwb = Math.max(14, w * 0.03), bhb = h * 0.17;
          g.fillStyle = LT ? 'rgba(235,240,245,.95)' : 'rgba(235,240,245,.85)'; g.strokeStyle = TH.line(0.5);
          g.beginPath(); if (g.roundRect) g.roundRect(ox - bwb / 2 + sq * 1.5, oy - bhb, bwb - sq * 3, bhb, 4); else g.rect(ox - bwb / 2, oy - bhb, bwb, bhb); g.fill(); g.stroke();
          g.fillStyle = k === 'wash' && act.name === 'ethanol' ? '#e07a2a' : '#3c7fd0'; g.fillRect(ox - bwb / 2 + 2, oy - bhb * 0.55, bwb - 4, bhb * 0.2);   /* label band */
          g.strokeStyle = LT ? '#5d6874' : '#c9b8e6'; g.lineWidth = 2; g.beginPath(); g.moveTo(ox, oy - bhb); g.lineTo(ox, oy - bhb - h * 0.04); g.lineTo(ox + w * 0.035, oy - bhb - h * 0.015); g.stroke(); g.lineWidth = 1;
          if (sq) { const nx = ox + w * 0.035, ny = oy - bhb - h * 0.015; g.strokeStyle = 'rgba(190,220,245,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(nx, ny); g.quadraticCurveTo(lerp(nx, tgt[0], 0.6), ny - h * 0.03, tgt[0], tgt[1]); g.stroke(); g.lineWidth = 1; }
          cap = k === 'wash' ? 'Washing the crystals on the funnel with a little ice-cold ' + act.name + (act.name === 'water' ? '' : ' (it does not dissolve them)') : 'Distilled water from the wash bottle: the minimum needed';
        }
        if (k === 'solid' || k === 'weigh') {   // spatula trips: watch glass to beaker, or funnel to the balance
          const from = k === 'solid' ? [X0, yb - h * 0.03] : [X3, funTop + h * 0.06], to = k === 'solid' ? [x, yB - bh - h * 0.04] : [X4, panY - h * 0.04];
          const trip = (f * 2) % 1, go = trip < 0.5 ? ease(trip / 0.5) : 1 - ease((trip - 0.5) / 0.5), loaded = trip < 0.5;
          const sp = path(from, to, go), tip = trip > 0.42 && trip < 0.58 ? 0.6 : 0;
          g.save(); g.translate(sp[0], sp[1]); g.rotate(-0.35 + tip);
          g.strokeStyle = TH.metal; g.lineWidth = Math.max(2, w * 0.004); g.beginPath(); g.moveTo(-w * 0.07, -h * 0.05); g.lineTo(0, 0); g.stroke();
          g.fillStyle = TH.metal; g.beginPath(); g.ellipse(w * 0.008, 0, w * 0.013, h * 0.012, 0, 0, 6.283); g.fill();
          if (loaded) { g.fillStyle = k === 'solid' ? act.col : prodCol(s.cakeCol); g.beginPath(); g.ellipse(w * 0.008, -h * 0.006, w * 0.01, h * 0.009, 0, Math.PI, 0); g.fill(); }
          g.restore(); g.lineWidth = 1;
          cap = act.cap || (k === 'solid' ? 'Tipping in the crystals with a spatula' : 'Dried crystals transferred to a tared watch glass and weighed');
          if (k === 'weigh' && f > 0.75 && st.final) cap = 'Mass of product: ' + st.final.actual.toFixed(3) + ' g';
        }
        if (k === 'drops') {   // Pasteur pipette with a rubber teat over the beaker; drops fall and each makes a local colour change
          const mv = ease(span(f, 0, 0.1)) * (1 - ease(span(f, 0.93, 1))), px = lerp(X0, x - bw * 0.18, mv), tipY = lerp(yb - h * 0.2, yB - bh - h * 0.02, mv), ts = dropTimes(act.n);
          let sq = 0;
          ts.forEach((t0) => { sq = Math.max(sq, 1 - Math.min(1, Math.abs(f - t0) * act.dur / 0.12)); const a = ((f - t0) * act.dur) / 0.14; if (a > 0 && a < 1) { g.fillStyle = 'rgba(225,238,250,.95)'; g.strokeStyle = TH.line(0.4); g.beginPath(); g.ellipse(px, lerp(tipY + 3, wsurf, a * a), 2, 2.8, 0, 0, 6.283); g.fill(); g.stroke(); } });
          g.strokeStyle = glassCol; g.lineWidth = 3; g.beginPath(); g.moveTo(px, tipY - h * 0.2); g.lineTo(px, tipY - h * 0.06); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, tipY - h * 0.06); g.lineTo(px, tipY); g.stroke(); g.lineWidth = 1;
          const tw = Math.max(4, w * 0.008) * (1 - 0.35 * sq);
          g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(px, tipY - h * 0.23, tw, h * 0.035, 0, 0, 6.283); g.fill();
          g.fillStyle = TH.text(0.75); g.font = Math.max(8, fs * 0.9) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'right'; g.fillText(act.name, px - tw - 4, tipY - h * 0.2);
          cap = act.cap || 'Adding ' + act.name + ' dropwise with stirring';
        }
        if (k === 'cyl') {   // measuring cylinder: brought over, tipped so it runs down the inside wall
          const mv = ease(span(f, 0, 0.25)) * (1 - ease(span(f, 0.85, 1))), tl = ease(span(f, 0.25, 0.38)) * (1 - ease(span(f, 0.78, 0.88)));
          const cw = Math.max(9, w * 0.02), chh = h * 0.3, lipX = x - bw / 2 + 3, lipY = yB - bh - 2;
          const cx = lerp(X0, lipX, mv), cy = lerp(yb - chh, lipY, mv), an = 2.05 * tl;
          g.save(); g.translate(cx, cy); g.rotate(an);
          g.fillStyle = TH.tint(0.1); g.fillRect(-cw, 0, cw, chh);
          g.fillStyle = K.rgba(act.rcol, 0.85); const cl = chh * 0.55 * (1 - ease(span(f, 0.35, 0.78))); g.fillRect(-cw, chh - cl, cw, cl);
          g.strokeStyle = TH.line(0.6); g.lineWidth = 1.4; g.strokeRect(-cw, 0, cw, chh); for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-cw, chh * i / 6); g.lineTo(-cw * 0.55, chh * i / 6); g.stroke(); }
          g.fillStyle = TH.stand; g.fillRect(-cw * 1.5, chh, cw * 2, 3); g.lineWidth = 1; g.restore();
          if (tl > 0.9 && f < 0.78) { g.strokeStyle = K.rgba(act.rcol === EtOH ? '#d4e4f2' : act.rcol, 0.95); g.lineWidth = 2; g.beginPath(); g.moveTo(lipX, lipY); g.lineTo(lipX - 1, Math.max(lipY + 2, wsurf)); g.stroke(); g.lineWidth = 1; }
          g.fillStyle = TH.text(0.75); g.font = Math.max(8, fs * 0.9) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'left'; g.fillText(act.name, lipX + bw * 0.2, lipY - h * 0.05);
          cap = act.cap || 'Adding ' + act.name + ' from a measuring cylinder';
        }
        if (k === 'heat') cap = act.cap || (act.mode ? 'Heating' : 'Hot plate off');
        if (k === 'move') cap = act.to === 'ice' ? 'Beaker into the ice bath' : 'Beaker back to the bench';
        if (k === 'settle') cap = act.cap;
        if (k === 'decant') cap = 'Decanting: the liquid is poured off and the yellow solid stays; it is then washed with hot water';
        if (k === 'stir') cap = act.cap;
        if (k === 'cool') {   // time-lapse clock by the ice bath
          cap = act.cap; const ccx = X2 - tubW * 0.62, ccy = tubY - tubH - h * 0.1, rr = Math.max(9, h * 0.05);
          g.fillStyle = TH.tint(0.12); g.strokeStyle = TH.line(0.6); g.beginPath(); g.arc(ccx, ccy, rr, 0, 6.283); g.fill(); g.stroke();
          const an = -Math.PI / 2 + f * 6.283 * (act.min / 5); g.strokeStyle = TH.col('#ffcb83'); g.lineWidth = 2; g.beginPath(); g.moveTo(ccx, ccy); g.lineTo(ccx + Math.cos(an) * rr * 0.8, ccy + Math.sin(an) * rr * 0.8); g.stroke(); g.lineWidth = 1;
          g.fillStyle = TH.text(0.8); g.font = '700 ' + fs + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(f * act.min) + ' min', ccx, ccy + rr + fs + 2);
        }
        if (k === 'filter') cap = f < 0.3 ? 'Suction on: filter paper wetted on the Büchner funnel' : f < 0.8 ? 'Suction filtration: the crystals collect on the paper, the filtrate runs into the flask' : 'Crystals on the funnel, sucked as dry as possible';
      }
      // thermometer in the beaker while it is heated or cooled
      if (act && s.lev > 0.02 && ['heat', 'cool', 'stir', 'drops', 'settle', 'cyl'].includes(act.k) && (s.heat || s.loc === 'ice' || Math.abs(s.T - 22) > 3)) {
        const t0x = x + bw * 0.3, t0y = yB - bh * 0.06, t1x = x + bw * 0.62, t1y = yB - bh * 1.35;
        g.strokeStyle = LT ? 'rgba(60,70,90,.55)' : 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(t0x, t0y); g.lineTo(t1x, t1y); g.stroke();
        const fr = cl01(s.T / 110); g.strokeStyle = '#e53935'; g.lineWidth = 2; g.beginPath(); g.moveTo(t0x, t0y); g.lineTo(lerp(t0x, t1x, 0.08 + 0.85 * fr), lerp(t0y, t1y, 0.08 + 0.85 * fr)); g.stroke(); g.lineCap = 'butt'; g.lineWidth = 1;
        g.fillStyle = TH.text(0.85); g.font = '700 ' + fs + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'left'; g.fillText(Math.round(s.T) + ' °C', t1x + 4, t1y + fs * 0.4);
      }
      // steam from a hot beaker
      if (s.T > 60 && s.lev > 0.02 && s.loc === 'plate' && !pour) for (let i = 0; i < 4; i++) { const p3 = (S.t * 0.6 + i / 4) % 1; g.strokeStyle = (LT ? 'rgba(90,100,130,' : 'rgba(230,235,250,') + (0.5 * cl01((s.T - 60) / 30) * (1 - p3)) + ')'; g.lineWidth = 1.5; g.beginPath(); for (let y = 0; y < h * 0.1; y += 3) { const xx = x - bw * 0.3 + i * bw * 0.2 + Math.sin(y * 0.3 + S.t * 4 + i * 2) * 2.5; if (y) g.lineTo(xx, yB - bh - p3 * h * 0.06 - y); else g.moveTo(xx, yB - bh - p3 * h * 0.06); } g.stroke(); g.lineWidth = 1; }

      if (!cap) cap = n === 0 ? 'Weighed ' + st.m + ' g of ' + d.start + ' on a watch glass. Choose the first step.' : n === d.steps.length ? (st.final ? 'Product: ' + st.final.actual.toFixed(3) + ' g. Work out the yields.' : '') : 'Step ' + n + ' of ' + d.steps.length + ' done. Choose the next step.';
      K.caption(cap);
      if (st.trap && S.t - st.trap.t0 < 4) K.caption('⚠ ' + st.trap.label + ': see the message below');

      // ---------- station names
      g.fillStyle = TH.text(0.6); g.font = Math.max(9, w * 0.013) + 'px Hanken Grotesk, sans-serif'; g.textAlign = 'center';
      g.fillText('watch glass', X0, h * 0.965); g.fillText(bathOn ? 'water bath' : 'hot plate', X1, h * 0.965); g.fillText('ice bath', X2, h * 0.965); g.fillText('Büchner funnel', X3, h * 0.965); g.fillText('balance', X4, h * 0.965);
      K.label(g, w, d.f + ' · step ' + n + ' of ' + d.steps.length, 12, 20);
    },
  });

  // ================================================================ spreadsheet computations
  PX.add({
    id: 'spreadsheet', area: 'Spectra & computing', title: 'Spreadsheet computations', short: 'Titration curve derivatives; Michaelis–Menten kinetics', noCanvas: true,
    steps: ['Every number in the table is produced by the formula shown in its column heading, exactly as you would type it into a spreadsheet (row n refers to the cells of that row).', 'Titration: the first derivative $\\dfrac{\\Delta \\text{pH}}{\\Delta V}$ peaks at the end point; the second derivative $\\dfrac{\\Delta^2 \\text{pH}}{\\Delta V^2}$ changes sign there. At half the end-point volume $[\\text{HA}] = [\\text{A}^-]$, so $\\text{pH} = \\mathrm{p}K_a$.', 'Michaelis–Menten: $v = \\dfrac{V_{\\max}[S]}{K_m + [S]}$. The Lineweaver–Burk plot $\\dfrac{1}{v} = \\dfrac{K_m}{V_{\\max}} \\cdot \\dfrac{1}{[S]} + \\dfrac{1}{V_{\\max}}$ is a straight line: intercept $\\dfrac{1}{V_{\\max}}$, slope $\\dfrac{K_m}{V_{\\max}}$.'],
    custom(api, S) {
      const st = (S.ss = { task: 'titr' });
      const make = () => {
        if (st.task === 'titr') {
          const c = Number((0.08 + Math.random() * 0.04).toFixed(4)), fl = { V0: 25, fams: [{ C: c, ...L.FAM.acetic }] }, tt = { kind: 'base', C: 0.1 }, ve = (c * 25) / 0.1, Vs = [];
          for (let v = 0; v <= 40; v += v > ve - 2 && v < ve + 2 ? 0.2 : 1) Vs.push(Number(v.toFixed(1)));
          st.rows = Vs.map((v) => ({ V: v, pH: Number((L.acidBase(fl, tt, v).pH + N(0.01)).toFixed(2)) }));
          for (let i = 1; i < st.rows.length; i++) { const a = st.rows[i - 1], b = st.rows[i]; b.Vm = (a.V + b.V) / 2; b.d1 = (b.pH - a.pH) / (b.V - a.V); }
          for (let i = 2; i < st.rows.length; i++) { const a = st.rows[i - 1], b = st.rows[i]; b.Vm2 = (a.Vm + b.Vm) / 2; b.d2 = (b.d1 - a.d1) / (b.Vm - a.Vm); }
          st.truth = { ve, pKa: 4.76, c };
        } else {
          const Km = Number((2 + Math.random() * 6).toFixed(2)), Vm = Number((0.6 + Math.random() * 0.9).toFixed(3)), Ss = [0.5, 1, 2, 4, 8, 16, 32];
          st.rows = Ss.map((x) => { const v = ((Vm * x) / (Km + x)) * (1 + N(0.015)); return { S: x, v: Number(v.toFixed(4)), iS: 1 / x, iv: 1 / v }; });
          st.truth = { Km, Vm };
        }
        render();
      };
      const render = () => {
        api.$('params').innerHTML = '<div class="two-col">' + sel('ssT', 'Worksheet', [['titr', 'A: weak acid titration curve and derivatives'], ['mm', 'B: Michaelis–Menten enzyme kinetics']], st.task) + '</div>';
        const ws = api.$('ssT'); ws.style.width = '100%'; ws.style.maxWidth = '100%'; ws.parentElement.style.minWidth = '0';
        api.$('actions').innerHTML = btn('new', 'New data set', true);
        if (st.task === 'titr') {
          api.table('Worksheet A (25.0 mL acetic acid of unknown strength vs 0.1000 M NaOH)', [{ k: 'V', label: 'B: V / mL', dp: 1 }, { k: 'pH', label: 'C: pH', dp: 2 }, { label: 'D: V̄ =(Bn+Bn−1)/2', f: (r) => (r.Vm == null ? '' : r.Vm.toFixed(2)) }, { label: 'E: ΔpH/ΔV =(Cn−Cn−1)/(Bn−Bn−1)', f: (r) => (r.d1 == null ? '' : r.d1.toFixed(3)) }, { label: 'F: V̿ =(Dn+Dn−1)/2', f: (r) => (r.Vm2 == null ? '' : r.Vm2.toFixed(2)) }, { label: 'G: Δ²pH/ΔV² =(En−En−1)/(Dn−Dn−1)', f: (r) => (r.d2 == null ? '' : r.d2.toFixed(2)) }], st.rows);
          const d1 = st.rows.filter((r) => r.d1 != null);
          api.chart('pH (purple) and first derivative (green, scaled) against V', { series: [{ pts: st.rows.map((r) => [r.V, r.pH]), color: '#ce72f5', line: true, dots: true, r: 2 }, { pts: d1.map((r) => [r.Vm, (r.d1 / Math.max(...d1.map((x) => x.d1))) * 13]), color: '#7cf0b4', line: true }], xmin: 0, xmax: 40, ymin: 0, ymax: 14, xLabel: 'V(NaOH) / mL', yLabel: 'pH' });
          const best = d1.reduce((a, b) => (b.d1 > a.d1 ? b : a));
          api.answer([{ id: 've', label: 'End-point volume', unit: 'mL', truth: st.truth.ve, dp: 2, abs: true, tol: 0.25 }, { id: 'pk', label: '$\\mathrm{p}K_a$ of acetic acid (pH at half the end point)', unit: '', truth: st.truth.pKa, dp: 2, abs: true, tol: 0.12 }, { id: 'c', label: 'Concentration of the acid', unit: 'M', truth: st.truth.c, dp: 4, tol: 0.02 }],
            () => [`largest $\\Delta\\text{pH}/\\Delta V = ${best.d1.toFixed(2)}$ at $\\bar V = ${best.Vm.toFixed(2)}$ mL → end point`, `half end point $= ${(best.Vm / 2).toFixed(2)}$ mL, where $\\text{pH} = \\mathrm{p}K_a$ (Henderson–Hasselbalch with $[\\text{HA}] = [\\text{A}^-]$)`, `$c_{\\text{acid}} = \\dfrac{c_{\\text{NaOH}}\\,V_{\\text{end}}}{V_{\\text{acid}}} = \\dfrac{0.1000 \\times ${best.Vm.toFixed(2)}}{25.0} = ${((0.1 * best.Vm) / 25).toFixed(4)}$ M`]);
        } else {
          api.table('Worksheet B (initial rates of an enzyme reaction)', [{ k: 'S', label: 'B: [S] / mM', dp: 1 }, { k: 'v', label: 'C: v / µmol min⁻¹', dp: 4 }, { label: 'D: 1/[S] =1/Bn', f: (r) => r.iS.toFixed(4) }, { label: 'E: 1/v =1/Cn', f: (r) => r.iv.toFixed(3) }], st.rows);
          const f = L.linreg(st.rows.map((r) => r.iS), st.rows.map((r) => r.iv)), xm = 2.1;
          api.chart('Lineweaver–Burk: 1/v against 1/[S]', { series: [{ pts: [[0, f.b], [xm, f.m * xm + f.b]], color: '#7cf0b4', line: true }, { pts: st.rows.map((r) => [r.iS, r.iv]), color: '#ce72f5', dots: true }], xmin: 0, xmax: xm, ymin: 0, xLabel: '1/[S] / mM⁻¹', yLabel: '1/v / min µmol⁻¹' });
          api.answer([{ id: 'vm', label: '$V_{\\max}$', unit: 'µmol min⁻¹', truth: st.truth.Vm, dp: 3, tol: 0.08 }, { id: 'km', label: '$K_m$', unit: 'mM', truth: st.truth.Km, dp: 2, tol: 0.1 }],
            () => [`=SLOPE(E2:E8, D2:D8) = ${f.m.toFixed(4)};  =INTERCEPT(E2:E8, D2:D8) = ${f.b.toFixed(4)}`, `$V_{\\max} = \\dfrac{1}{\\text{intercept}} = ${(1 / f.b).toFixed(3)}\\ \\mu\\text{mol min}^{-1}$`, `$K_m = \\text{slope} \\times V_{\\max} = ${(f.m / f.b).toFixed(2)}\\ \\text{mM}$`, 'Note: the double-reciprocal plot gives the low-[S] points (largest 1/[S]) the most weight; a non-linear fit of v against [S] is statistically better.']);
        }
      };
      api.$('params').oninput = (ev) => { if (ev.target.id === 'ssT') { st.task = ev.target.value; make(); } };
      api.$('actions').onclick = (ev) => { const b = ev.target.closest('[data-a]'); if (b && b.dataset.a === 'new') make(); };
      make();
    },
  });
})();
