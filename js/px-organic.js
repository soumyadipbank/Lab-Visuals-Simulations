/* Lab Visuals: organic chemistry practicals for the bench (custom experiments).
   Observations are the standard textbook results; melting/boiling points are literature values (±1 °C reading error). */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, K = PX.draw, N = PX.noise, esc = PX.esc;
  const btn = (id, label, primary, extra) => '<button type="button" class="btn-sm' + (primary ? ' primary' : '') + '" data-a="' + id + '"' + (extra || '') + '>' + label + '</button>';
  const sel = (id, label, opts, val) => '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map((o) => '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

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
    id: 'organic-id', area: 'Organic chemistry', title: 'Identify an organic compound', short: 'Lassaigne’s test, solubility, functional groups, mp/bp', noCanvas: true,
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
        if (b.dataset.a === 'new') { st.id = pick(Object.keys(ORG)); st.log = []; render(); api.msg(''); return; }
        const t = OT.find((x) => x[0] === b.dataset.a), obs = orgObserve(st.id, t[0]);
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
  });

  // ================================================================ melting and boiling points
  const MPS = { benzoic: ['benzoic acid', 122], naphthol: ['β-naphthol', 123], urea: ['urea', 133], cinnamic: ['cinnamic acid', 133] };
  const BPS = { acetone: ['acetone', 56], methanol: ['methanol', 65], ethanol: ['ethanol', 78], chlorobenzene: ['chlorobenzene', 132] };
  const SYN = { benzoic: ['benzoicacid', 'benzenecarboxylicacid'], naphthol: ['βnaphthol', 'betanaphthol', 'bnaphthol', '2naphthol', 'naphthalen2ol', '2hydroxynaphthalene'], urea: ['urea', 'carbamide'], cinnamic: ['cinnamicacid', '3phenylpropenoicacid', '3phenylprop2enoicacid', 'transcinnamicacid'], acetone: ['acetone', 'propanone', 'dimethylketone'], methanol: ['methanol', 'methylalcohol'], ethanol: ['ethanol', 'ethylalcohol'], chlorobenzene: ['chlorobenzene', 'phenylchloride'] };
  const nameOK = (v, key) => { const t = v.toLowerCase().replace(/[^a-zβ0-9]/g, ''); return SYN[key].some((x) => t === x || t === x.replace('acid', '')); };
  PX.add({
    id: 'mp-bp', area: 'Organic chemistry', title: 'Melting point and boiling point', short: 'Capillary melting point, mixed m.p., Siwoloboff b.p.', aspect: 0.55,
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
        if (st.mode === 'mp') { const [a, b] = truthMp(), lag = 0.3 * (st.T < MPS[st.unk][1] - 15 ? 0 : st.rate), Ts = st.T - lag; return { melt: Math.max(0, Math.min(1, (Ts - a) / (b - a))) }; }
        const bp = BPS[st.unkL][1]; return { bubbles: st.T > bp ? Math.min(1, (st.T - bp) / 4) : 0, entered: !st.heating && st.cool && st.T < bp };
      };
      reset(); answer();
    },
    draw(g, w, h, s, c, S) {
      const st = S.m; if (!st) return; const dt = Math.min(0.1, S.t - (st.lt || S.t)); st.lt = S.t; S.mpTick && S.mpTick(dt); const ms = S.mpState();
      // Thiele tube outline
      g.strokeStyle = TH.line(.55); g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.42, h * 0.08); g.lineTo(w * 0.42, h * 0.82); g.quadraticCurveTo(w * 0.42, h * 0.95, w * 0.5, h * 0.95); g.quadraticCurveTo(w * 0.62, h * 0.95, w * 0.62, h * 0.7); g.lineTo(w * 0.62, h * 0.45); g.quadraticCurveTo(w * 0.62, h * 0.32, w * 0.54, h * 0.32); g.stroke(); g.lineWidth = 1;
      g.fillStyle = 'rgba(240,220,160,.25)'; g.fillRect(w * 0.425, h * 0.3, w * 0.04, h * 0.6);
      K.thermo(g, w * 0.445, h * 0.06, h * 0.72, st.T, 20, 220);
      if (st.mode === 'mp') {
        g.strokeStyle = TH.line(.7); g.strokeRect(w * 0.47, h * 0.52, 6, h * 0.22);
        const m = ms.melt; g.fillStyle = m >= 1 ? 'rgba(235,235,225,.6)' : 'rgba(250,250,250,.95)'; g.fillRect(w * 0.47 + 1, h * 0.66, 4, h * 0.07);
        if (m > 0 && m < 1) { g.fillStyle = 'rgba(200,225,250,.8)'; g.fillRect(w * 0.47 + 1, h * 0.73 - h * 0.07 * m, 4, h * 0.07 * m); }
        K.label(g, w, m <= 0 ? 'solid' : m >= 1 ? 'clear liquid' : 'melting…', w * 0.52, h * 0.7);
      } else {
        g.strokeStyle = TH.line(.7); g.strokeRect(w * 0.47, h * 0.5, 10, h * 0.24); g.fillStyle = 'rgba(200,225,250,.7)'; g.fillRect(w * 0.47 + 1, h * 0.62, 8, h * 0.12);
        g.strokeRect(w * 0.47 + 3, h * 0.52, 4, h * 0.2); if (ms.entered) { g.fillStyle = 'rgba(200,225,250,.9)'; g.fillRect(w * 0.47 + 4, h * 0.6, 2, h * 0.12); }
        for (let i = 0; i < 8 * ms.bubbles; i++) { const p = (S.t * 2 + i * 0.13) % 1; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(w * 0.47 + 5, h * 0.72 - p * h * 0.1, 1.6, 0, 6.283); g.fill(); }
        K.label(g, w, ms.entered ? 'bubbling stopped: liquid enters the capillary' : ms.bubbles > 0 ? 'stream of bubbles' : '', w * 0.52, h * 0.7);
      }
      K.display(g, w, st.T.toFixed(1) + ' °C', 12, 12, Math.min(w * 0.28, 170));
      if (st.heating) { for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(80,140,255,.6)'; g.beginPath(); g.ellipse(w * 0.6 + i * 6, h * 0.98, 3, 8 + Math.sin(S.t * 14 + i) * 3, 0, 0, 6.283); g.fill(); } }
    },
  });

  // ================================================================ separation of a binary mixture
  // Acid–base extraction in a separating funnel. The bench shows the molecules of the two compounds (A, B) as coloured dots:
  // a compound that reacts with the aqueous reagent becomes an ion (ringed dot) and moves from the ether (upper) layer into the
  // water (lower) layer. Every action plays on the bench first; the result appears when the animation ends.
  const SEP = {
    benzoic: { name: 'benzoic acid', kind: 'acid', mp: 122, f: 'C₆H₅COOH', salt: 'C₆H₅COO⁻Na⁺' },
    naphthol: { name: 'β-naphthol', kind: 'phenol', mp: 123, f: 'C₁₀H₇OH', salt: 'C₁₀H₇O⁻Na⁺' },
    toluidine: { name: 'p-toluidine', kind: 'base', mp: 44, f: 'CH₃C₆H₄NH₂', salt: 'CH₃C₆H₄NH₃⁺Cl⁻' },
    naphthalene: { name: 'naphthalene', kind: 'neutral', mp: 80, f: 'C₁₀H₈' },
  };
  const MIXES = [['benzoic', 'naphthalene'], ['naphthol', 'naphthalene'], ['toluidine', 'naphthalene'], ['benzoic', 'naphthol']];
  const extracts = { nahco3: ['acid'], naoh: ['acid', 'phenol'], hcl: ['base'] };
  const RNAME = { nahco3: '5 % NaHCO₃', naoh: '5 % NaOH', hcl: '5 % HCl' };
  const BACK = { nahco3: 'HCl', naoh: 'HCl', hcl: 'NaOH' };          // what turns the salt back into the free compound
  const GEN = { acid: ['RCOOH', 'RCOO⁻Na⁺'], phenol: ['ArOH', 'ArO⁻Na⁺'], base: ['ArNH₂', 'ArNH₃⁺Cl⁻'] };
  const DOT = ['#ff9a3c', '#3fb6f0'];
  const EQ = (x) => '<span style="font-family:Cambria Math,STIX Two Math,Georgia,serif">' + esc(x) + '</span>';                                  // compound A, compound B
  const eqEx = (k, r, gen) => { const d = SEP[k], f = gen ? GEN[d.kind][0] : d.f, s = gen ? GEN[d.kind][1] : d.salt; return r === 'nahco3' ? f + ' + NaHCO₃ → ' + s + ' + H₂O + CO₂↑' : r === 'naoh' ? f + ' + NaOH → ' + s + ' + H₂O' : f + ' + HCl → ' + s; };
  const eqBack = (k, r, gen) => { const d = SEP[k], f = gen ? GEN[d.kind][0] : d.f, s = gen ? GEN[d.kind][1] : d.salt; return r === 'hcl' ? s + ' + NaOH → ' + f + '↓ + NaCl + H₂O' : s + ' + HCl → ' + f + '↓ + NaCl'; };
  const whyNot = (k, r) => { const kd = SEP[k].kind; return kd === 'neutral' ? 'it has no acidic or basic group' : kd === 'phenol' && r === 'nahco3' ? 'a phenol (pK_a ≈ 9.5) is too weak an acid to protonate HCO₃⁻ (pK_a of H₂CO₃ = 6.4)' : kd === 'base' ? 'an amine does not react with a base' : 'an acid does not react with HCl'; };
  // which reagent separates the pair, and which compound it takes
  const bestOf = (a, b) => { const ka = SEP[a].kind, kb = SEP[b].kind; if (ka === 'base' || kb === 'base') return ['hcl', ka === 'base' ? a : b]; if (ka === 'acid') return ['nahco3', a]; if (kb === 'acid') return ['nahco3', b]; return ['naoh', ka === 'phenol' ? a : b]; };

  // ---- separating funnel geometry, in units of the funnel radius R, origin at the widest part (the pivot)
  const hwF = (y) => (y < -1.7 ? 0.18 : y < -0.6 ? 0.18 + 0.82 * Math.sin((Math.PI / 2) * (y + 1.7) / 1.1) : 1 - (0.88 * (y + 0.6)) / 2.2);
  const LOC = (() => { const r = [], l = []; for (let y = -2.3; y <= 1.6001; y += 0.05) { const yy = Math.min(y, 1.6); r.push([hwF(yy), yy]); l.unshift([-hwF(yy), yy]); } return r.concat(l); })();
  const OUTL = (() => { const r = LOC.slice(0, LOC.length / 2); return r.concat([[0.07, 1.6], [0.07, 3.0], [-0.07, 3.0], [-0.07, 1.6]]).concat(LOC.slice(LOC.length / 2)); })();
  const xf = (p, cx, cy, R, th) => { const c = Math.cos(th), s = Math.sin(th); return [cx + (p[0] * c - p[1] * s) * R, cy + (p[0] * s + p[1] * c) * R]; };
  const areaBelow = (P, L) => {   // area of the part of polygon P below the line y = L (canvas y grows downward)
    const o = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = a[1] >= L, ib = b[1] >= L; if (ia) o.push(a); if (ia !== ib) { const t = (L - a[1]) / (b[1] - a[1]); o.push([a[0] + t * (b[0] - a[0]), L]); } }
    let s = 0; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2;
  };
  const levelFor = (P, A, lo, hi) => { if (A <= 0) return hi; for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (areaBelow(P, m) > A) lo = m; else hi = m; } return (lo + hi) / 2; };
  const spanAt = (P, y) => { let mn = Infinity, mx = -Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); mn = Math.min(mn, x); mx = Math.max(mx, x); } } return mn < mx ? [mn, mx] : null; };
  const VE = 30, VA = 15, ML = areaBelow(LOC, -0.75) / (VE + VA);   // funnel area per mL (R = 1): 30 mL ether + 15 mL water fill to y = −0.75 R
  const hr = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
  const ph = (q, a, b) => Math.max(0, Math.min(1, (q - a) / (b - a)));
  const mix = (c1, c2, f) => { const a = C.hex2rgb(c1), b = C.hex2rgb(c2); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',') + ')'; };
  const COL = { eth: '#f2e9cf', aq: '#bfe0f5' };
  const mol = (g, x, y, r, col, ion) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); if (ion) { g.strokeStyle = TH.pick('rgba(255,255,255,.95)', 'rgba(30,20,52,.85)'); g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r + 2.2, 0, 6.283); g.stroke(); g.lineWidth = 1; } };
  const crystal = (g, x, y, s, a, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(250,250,252,' + a + ')'; g.strokeStyle = 'rgba(150,150,170,' + a * 0.8 + ')'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(0, -s * 0.45); g.lineTo(s, 0); g.lineTo(0, s * 0.45); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  const glass = (g, cx, base, bw, bh, frac, col, a) => {   // open beaker; returns the liquid box
    const x = cx - bw / 2, top = base - bh, ly = base - bh * Math.max(0, frac);
    g.fillStyle = TH.tint(0.05); g.fillRect(x, top, bw, bh);
    if (frac > 0.002) { g.fillStyle = K.rgba(col, a == null ? 0.8 : a); g.fillRect(x + 1.5, ly, bw - 3, base - ly - 1.5); g.strokeStyle = TH.hi(0.5); g.beginPath(); g.moveTo(x + 2, ly); g.lineTo(x + bw - 2, ly); g.stroke(); }
    g.strokeStyle = TH.line(0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, top - 2); g.lineTo(x, top + 3); g.lineTo(x, base); g.lineTo(x + bw, base); g.lineTo(x + bw, top); g.stroke(); g.lineWidth = 1;
    g.strokeStyle = TH.hi(0.16); g.beginPath(); g.moveTo(x + bw * 0.16, top + bh * 0.18); g.lineTo(x + bw * 0.16, base - bh * 0.1); g.stroke();
    return { x1: x + 3, x2: x + bw - 3, y1: ly, y2: base - 3 };
  };
  const stream = (g, x1, y1, x2, y2, col, wd, t) => {
    g.strokeStyle = K.rgba(col, 0.85); g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(x2, y1 + (y2 - y1) * 0.2, x2, y2); g.stroke();
    g.strokeStyle = TH.hi(0.5); g.lineWidth = Math.max(1, wd * 0.35); g.setLineDash([4, 7]); g.lineDashOffset = -t * 60; g.stroke(); g.setLineDash([]); g.lineWidth = 1; g.lineCap = 'butt';
  };
  const T_EX = { pour: [0, 0.9], lift: [0.9, 1.3], inv: [1.3, 1.9], sh1: [1.9, 3.0], vent: [3.0, 3.6], sh2: [3.6, 4.2], back: [4.2, 4.8], settle: [4.8, 5.8], run: [5.8, 7.2], slide: [7.2, 7.8] };
  const T_RC = { move: [0, 0.6], add: [0.6, 2.2], ppt: [1.2, 2.6], settle: [2.6, 3.2], filt: [3.2, 4.0], back: [4.0, 4.6] };
  const T_EV = { lift: [0, 0.4], tilt: [0.4, 1.1], pour: [1.1, 2.6], back: [2.6, 3.3], evap: [3.3, 5.3], coll: [5.3, 6.0] };

  PX.add({
    id: 'separation', area: 'Organic chemistry', title: 'Separation of a binary mixture', short: 'Acid–base extraction, recovery, purity by m.p.', aspect: 0.62,
    steps: ['1.00 g of the mixture (compounds A + B) is dissolved in 30 mL of diethyl ether in a separating funnel, stopcock closed.',
      'Add 15 mL of an aqueous reagent, stopper the funnel, invert it and shake, opening the tap now and then to vent the pressure (ether vapour, and CO₂ when NaHCO₃ meets an acid). Put it back on the ring, let the layers separate, remove the stopper and run off the lower layer. Ether (ρ 0.71 g/mL) floats on water, so the aqueous layer is always at the bottom.',
      'A carboxylic acid (pK_a ≈ 4) becomes its water-soluble sodium salt with NaHCO₃ or NaOH; a phenol (pK_a ≈ 10) only with NaOH; an amine (pK_aH ≈ 5) becomes its ammonium salt with HCl. A neutral compound stays in the ether.',
      'Recover each compound: acidify a NaHCO₃ or NaOH extract with HCl (basify an HCl extract with NaOH) until the free compound precipitates; cool in ice, filter and dry. Pour the ether layer out through the top of the funnel, dry it over anhydrous Na₂SO₄ and evaporate it on a warm water bath (no flames) for the compound left in it.',
      'Check purity by melting point. Choose the reagent so that each extract contains only one compound.'],
    custom(api, S) {
      const st = (S.sp = {});
      const setup = () => {
        const m = pick(MIXES); st.a = m[0]; st.b = m[1]; st.fa = Number((0.35 + Math.random() * 0.3).toFixed(2));
        st.init = { [st.a]: st.fa, [st.b]: 1 - st.fa }; st.ether = { ...st.init }; st.ext = []; st.out = []; st.evap = false; st.seq = null; st.answered = false;
        st.n = {}; [st.a, st.b].forEach((k) => (st.n[k] = Math.max(3, Math.round(st.init[k] * 22))));
        st.pt = {}; [st.a, st.b].forEach((k, ci) => (st.pt[k] = Array.from({ length: st.n[k] }, (_, j) => ({ u: hr(ci * 301 + j * 7 + 1), v: hr(ci * 301 + j * 7 + 2), ph: hr(ci * 301 + j * 7 + 3) * 6.283, col: DOT[ci] }))));
        render(); api.msg(''); api.answer(null);
      };
      st.tag = (k) => (k === st.a ? 'A' : 'B');
      st.cnt = (k, mass) => Math.round(st.n[k] * mass / st.init[k]);
      const render = () => {
        const busy = !!st.seq, off = (c) => (busy || c ? ' disabled' : '');
        api.$('actions').innerHTML = Object.keys(RNAME).map((r) => btn('x_' + r, 'Shake with ' + RNAME[r] + ', run off', false, off(st.evap))).join('') +
          st.ext.map((e, i) => btn('r_' + i, (e.r === 'hcl' ? 'Basify' : 'Acidify') + ' extract ' + (i + 1) + ' (add ' + BACK[e.r] + ')', false, off(e.done))).join('') +
          btn('evap', 'Dry and evaporate the ether layer', false, off(st.evap)) + btn('reset', 'New mixture');
        api.table('Products', [{ k: 'p', label: 'Product' }, { k: 'src', label: 'From' }, { k: 'm', label: 'mass / g', dp: 3 }, { k: 'mp', label: 'melting point' }], st.out);
        const left = Object.keys(st.ether).filter((k) => st.ether[k] > 0.005).map(st.tag);
        api.readouts([['Mixture', '1.00 g of A + B'], ['Ether layer', st.evap ? 'evaporated' : left.length ? left.join(' + ') + ' left' : 'no compound left']]);
      };
      st.render = render;
      const mpOf = (parts) => {
        const all = Object.keys(parts).reduce((a, k) => a + parts[k], 0), ks = Object.keys(parts).filter((k) => parts[k] > 0.002 && parts[k] > 0.02 * all), tot = ks.reduce((a, k) => a + parts[k], 0); if (!ks.length) return '–';   /* under 2 % of an impurity hardly changes the m.p. */
        if (ks.length === 1) return SEP[ks[0]].mp - 1 + '–' + SEP[ks[0]].mp + ' °C (sharp)';
        const main = ks.reduce((a, k) => (parts[k] > parts[a] ? k : a)), imp = 1 - parts[main] / tot;
        return (SEP[main].mp - 3 - imp * 40).toFixed(0) + '–' + (SEP[main].mp - 1 - imp * 15).toFixed(0) + ' °C (low, broad: impure)';
      };
      const checkDone = () => {
        if (st.answered || st.out.filter((o) => o.m > 0.01).length < 2) return; st.answered = true;
        const A = SEP[st.a], B = SEP[st.b], best = bestOf(st.a, st.b), kx = best[1], ko = kx === st.a ? st.b : st.a;
        api.answer([{ id: 'p', label: 'Percentage of A (' + A.name + ') in the mixture, from your recovered masses', unit: '% w/w', truth: st.fa * 100, dp: 0, abs: true, tol: 6 }], () => [
          `The mixture was A = ${A.name} (${A.kind}) + B = ${B.name} (${B.kind}).`,
          `Best reagent: ${RNAME[best[0]]}. ` + (best[0] === 'nahco3' && (A.kind === 'phenol' || B.kind === 'phenol') ? 'NaHCO₃ takes only the carboxylic acid; NaOH would take the phenol as well.' : best[0] === 'naoh' ? 'A phenol is too weak an acid to react with NaHCO₃, so NaOH is needed.' : best[0] === 'hcl' ? 'Only the amine is basic enough to be protonated by dilute HCl.' : 'NaHCO₃ (or NaOH) takes the carboxylic acid; the neutral compound stays in the ether.'),
          `Extraction: ${eqEx(kx, best[0])}`, `Recovery: ${eqBack(kx, best[0])}`, `${SEP[ko].name} does not react and is recovered by evaporating the ether.`,
          `% A = mass of A / total mass recovered × 100 (some of each compound is always lost; dividing by the total recovered corrects for this).`]);
      };
      const start = (kind, dur, o, end) => { st.seq = { kind, t0: S.t, dur, end, ...o }; render(); };
      st.finish = () => { const q = st.seq; st.seq = null; q.end(); render(); checkDone(); };
      api.$('actions').onclick = (ev) => {
        const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
        if (a === 'reset') { setup(); return; }
        if (st.seq) return;
        if (a.startsWith('x_')) {
          const r = a.slice(2), took = {}, cnt = {}, before = {};
          Object.keys(st.ether).forEach((k) => { before[k] = st.cnt(k, st.ether[k]); if (extracts[r].includes(SEP[k].kind) && st.ether[k] > 0) took[k] = st.ether[k] * 0.93; });
          const after = {}; Object.keys(st.ether).forEach((k) => { after[k] = st.cnt(k, st.ether[k] - (took[k] || 0)); cnt[k] = before[k] - after[k]; });
          const acidIn = Object.keys(took).some((k) => SEP[k].kind === 'acid');
          api.msg('Shaking with ' + RNAME[r] + '…');
          start('ex', T_EX.slide[1], { r, before, after, cnt, gas: r === 'nahco3' && acidIn }, () => {
            Object.keys(took).forEach((k) => (st.ether[k] -= took[k]));
            st.ext.push({ r, parts: took, cnt, done: false });
            const n = st.ext.length, ks = Object.keys(took), stay = Object.keys(st.ether).filter((k) => st.ether[k] > 0.005 && !ks.includes(k));
            api.msg('<b>Extract ' + n + '</b> (' + RNAME[r] + ') collected. ' + (ks.length ? (r === 'nahco3' && acidIn ? 'CO₂ was given off on shaking (vented). ' : '') + ks.map((k) => st.tag(k) + ' reacted and passed into the water: ' + EQ(eqEx(k, r, true))).join('<br>') : 'Nothing in the ether layer reacted with ' + RNAME[r] + ', so this extract holds no organic compound.') +
              (stay.length ? '<br>' + stay.map((k) => st.tag(k) + ' stayed in the ether: ' + whyNot(k, r) + '.').join(' ') : ''), ks.length ? '' : 'warn');
          });
          return;
        }
        if (a.startsWith('r_')) {
          const i = +a.slice(2), e = st.ext[i], tot = Object.values(e.parts).reduce((x, y) => x + y, 0), m = tot * (0.9 + Math.random() * 0.05);
          api.msg((e.r === 'hcl' ? 'Adding NaOH to' : 'Adding HCl to') + ' extract ' + (i + 1) + '…');
          start('rc', T_RC.back[1], { i, e, m, slot: st.out.length }, () => {
            e.done = true;
            if (tot < 0.005) { api.msg('Nothing precipitated: extract ' + (i + 1) + ' held no organic compound. ' + (e.r === 'nahco3' ? 'The fizzing was only the excess NaHCO₃: ' + EQ('NaHCO₃ + HCl → NaCl + H₂O + CO₂↑') + '' : 'Only neutralisation happened: ' + EQ('NaOH + HCl → NaCl + H₂O') + ''), 'warn'); return; }
            st.out.push({ p: 'P' + (st.out.length + 1), src: 'extract ' + (i + 1) + ' (' + RNAME[e.r] + ')', m, mp: mpOf(e.parts), parts: e.parts });
            api.msg('A white solid precipitated; it was cooled in ice, filtered and dried. ' + Object.keys(e.parts).map((k) => EQ(eqBack(k, e.r, true))).join('<br>') + (e.r === 'nahco3' ? '<br>The fizzing is the excess NaHCO₃: ' + EQ('NaHCO₃ + HCl → NaCl + H₂O + CO₂↑') + '' : ''));
          });
          return;
        }
        if (a === 'evap') {
          const tot = Object.values(st.ether).reduce((x, y) => x + y, 0), parts = { ...st.ether }, cnt = {}; Object.keys(parts).forEach((k) => (cnt[k] = st.cnt(k, parts[k])));
          api.msg('Pouring out the ether layer and evaporating it…');
          start('ev', T_EV.coll[1], { cnt, m: tot * 0.94, slot: st.out.length, has: tot > 0.005 }, () => {
            st.evap = true; Object.keys(st.ether).forEach((k) => (st.ether[k] = 0));
            if (tot < 0.005) { api.msg('The ether evaporated and left nothing: every compound had already been extracted.', 'warn'); return; }
            st.out.push({ p: 'P' + (st.out.length + 1), src: 'ether layer', m: tot * 0.94, mp: mpOf(parts), parts });
            api.msg('The ether was dried and evaporated on a warm water bath (no flames: ether is extremely flammable). ' + (() => { const all = Object.values(parts).reduce((a, x) => a + x, 0), ks = Object.keys(parts).filter((k) => parts[k] > 0.005 && parts[k] > 0.02 * all), main = ks.reduce((a, k) => (parts[k] > parts[a] ? k : a), ks[0]), minor = ks.filter((k) => k !== main); return !minor.length ? 'The residue is the compound that did not react.' : minor.every((k) => parts[k] < 0.15 * parts[main]) ? 'A little of ' + minor.map(st.tag).join(', ') + ' was still in the ether (one shake removes only about 93 %), so the residue is slightly impure. Two or three extractions with the right reagent give a purer product.' : 'Both compounds were still in the ether, so the residue is a mixture: the reagent you used did not take either of them out completely.'; })());
          });
        }
      };
      setup();
    },
    draw(g, w, h, s, c, S) {
      const st = S.sp; if (!st || !st.n) return;
      const q = st.seq, qt = q ? S.t - q.t0 : 0;
      if (q && qt >= q.dur) { st.finish(); return; }
      const t = S.t, fs = Math.max(10, w * 0.015), R = Math.min(0.072 * w, 0.125 * h), X0 = w * 0.575;
      const px0 = w * 0.3, py0 = h * 0.04 + 2.65 * R, baseY = h * 0.975, rodX = px0 - 2.05 * R, ringY = py0 + 0.2 * R;
      const recv = { cx: px0, base: baseY, bw: 1.7 * R, bh: 1.4 * R };
      const nSlots = Math.max(4, st.ext.length + (q && q.kind === 'ex' ? 1 : 0)), slotW = (w * 0.985 - X0) / nSlots, shelfY = h * 0.45;
      const slot = (i) => ({ cx: X0 + (i + 0.5) * slotW, base: shelfY, bw: Math.min(slotW * 0.72, w * 0.07), bh: h * 0.17 });
      const work = { cx: w * 0.665, base: baseY, bw: Math.min(w * 0.13, 2.2 * R), bh: h * 0.27 };
      const prodN = Math.max(3, st.out.length + 1), prodY = (i) => h * 0.64 + i * Math.min(h * 0.14, (h * 0.33) / (prodN - 1)), prodX = w * 0.885;
      const tagCol = (k) => (k === st.a ? DOT[0] : DOT[1]);
      const lab = (txt, x, y, size, align, a) => { g.fillStyle = TH.text(a || 0.85); g.font = (size || fs) + 'px Hanken Grotesk, sans-serif'; g.textAlign = align || 'left'; g.fillText(txt, x, y); };

      // ---------------- funnel state for this frame
      let th = 0, lift = 0, dx = 0, stopper = true, tap = 0, Vaq = 0, Veth = st.evap ? 0 : VE, mixF = 0, ionF = 0, runF = 0, cap = '';
      if (q && q.kind === 'ex') {
        const P = (k) => ph(qt, T_EX[k][0], T_EX[k][1]), sh = qt >= T_EX.sh1[0] && qt < T_EX.back[0] && !(qt >= T_EX.vent[0] && qt < T_EX.vent[1]);
        Vaq = VA * ease(P('pour')) * (1 - P('run')); stopper = qt >= T_EX.lift[0] && qt < T_EX.run[0];
        lift = ease(P('lift')) * (1 - ease(P('back'))); th = -2.4 * ease(P('inv')) * (1 - ease(P('back')));
        if (sh) { th += 0.16 * Math.sin(qt * 19); dx = 4 * Math.sin(qt * 19 + 1); }
        mixF = Math.min(1, P('sh1') * 3) * (1 - ease(P('settle'))); ionF = 0.6 * P('sh1') + 0.4 * P('sh2');
        const v = P('vent'); tap = qt >= T_EX.run[0] ? (P('run') < 0.97 ? 1 : 0) : v > 0.15 && v < 0.85 ? 1 : 0; runF = P('run');
        cap = qt < T_EX.pour[1] ? 'Adding 15 mL of ' + RNAME[q.r] + ' (the denser aqueous layer goes to the bottom)' : qt < T_EX.inv[1] ? 'Stopper in; lift the funnel off the ring and invert it' : qt < T_EX.vent[0] || (qt >= T_EX.sh2[0] && qt < T_EX.back[0]) ? 'Shaking: the two layers are mixed, so the reagent can reach every molecule' : qt < T_EX.vent[1] ? 'Venting through the tap (stem pointing up, away from people)' + (q.gas ? ': CO₂ is being given off' : '') : qt < T_EX.settle[1] ? 'Back on the ring; the layers separate (ether, ρ 0.71, on top)' : qt < T_EX.run[1] ? 'Stopper out, tap open: running off the lower (aqueous) layer' : 'Extract collected';
      } else if (q && q.kind === 'ev') {
        const P = (k) => ph(qt, T_EV[k][0], T_EV[k][1]);
        stopper = false; lift = ease(P('lift')) * (1 - ease(P('back'))); th = 1.95 * ease(P('tilt')) * (1 - ease(P('back'))); Veth = VE * (1 - P('pour'));
        cap = qt < T_EV.pour[0] ? 'Tilting the funnel: the upper layer is poured out through the top, so it does not pick up water left in the stem' : qt < T_EV.pour[1] ? 'Pouring the ether layer (dried over anhydrous Na₂SO₄) into an evaporating dish' : qt < T_EV.evap[1] ? 'Evaporating the ether on a warm water bath (no flames: ether is extremely flammable)' : 'Collecting the residue';
      } else if (st.evap) stopper = false;
      const px = px0 + dx, py = py0 - lift * h * 0.03;

      // ---------------- stand (rod, base, ring behind the funnel)
      g.fillStyle = TH.stand; g.fillRect(rodX - 0.55 * R, baseY, 3.6 * R, h * 0.02); g.fillRect(rodX - 3, h * 0.02, 6, baseY - h * 0.02);
      g.strokeStyle = TH.metal; g.lineWidth = 3; g.beginPath(); g.moveTo(rodX, ringY); g.lineTo(px0 - 0.78 * R, ringY); g.stroke();
      g.beginPath(); g.ellipse(px0, ringY, 0.78 * R, 0.13 * R, 0, Math.PI, 2 * Math.PI); g.stroke(); g.lineWidth = 1;
      if (!stopper) { g.fillStyle = TH.pick('#e9eef5', '#ffffff'); g.strokeStyle = TH.line(0.5); g.beginPath(); if (g.roundRect) g.roundRect(rodX + 0.3 * R, baseY - 0.2 * R, 0.5 * R, 0.2 * R, 3); else g.rect(rodX + 0.3 * R, baseY - 0.2 * R, 0.5 * R, 0.2 * R); g.fill(); g.stroke(); }

      // ---------------- receiver beaker under the stem, or sliding to the shelf
      let rv = recv;
      if (q && q.kind === 'ex' && qt >= T_EX.slide[0]) { const f = ease(ph(qt, T_EX.slide[0], T_EX.slide[1])), sl = slot(st.ext.length); rv = { cx: recv.cx + (sl.cx - recv.cx) * f, base: recv.base + (sl.base - recv.base) * f, bw: recv.bw + (sl.bw - recv.bw) * f, bh: recv.bh + (sl.bh - recv.bh) * f }; }
      const recFill = q && q.kind === 'ex' ? 0.62 * runF : 0;
      const rbox = glass(g, rv.cx, rv.base, rv.bw, rv.bh, recFill, COL.aq);
      if (q && q.kind === 'ex' && runF > 0) {
        Object.keys(q.cnt).forEach((k) => { for (let j = q.after[k]; j < q.before[k]; j++) { const i = j - q.after[k], p = st.pt[k][j]; if (runF > (i + 1) / (q.cnt[k] + 1) * 0.9) mol(g, rbox.x1 + (0.12 + 0.76 * p.u) * (rbox.x2 - rbox.x1), rbox.y1 + (0.2 + 0.65 * p.v) * (rbox.y2 - rbox.y1) + Math.sin(t * 1.4 + p.ph), Math.max(2.2, R * 0.055), p.col, true); } });
        if (qt >= T_EX.slide[0]) lab(RNAME[q.r], rv.cx, rv.base + fs * 1.3, fs * 0.85, 'center', 0.7);
      }

      // ---------------- evaporation: water bath on a hot plate, dish
      if (q && q.kind === 'ev') {
        const dx0 = px0 + 2.25 * R, P = (k) => ph(qt, T_EV[k][0], T_EV[k][1]), dw = 1.6 * R, dTop = baseY - 0.95 * R;
        g.fillStyle = TH.stand; g.fillRect(dx0 - 1.05 * R, baseY - 0.22 * R, 2.1 * R, 0.22 * R); g.fillStyle = '#e0533d'; g.fillRect(dx0 - 0.25 * R, baseY - 0.13 * R, 0.5 * R, 0.05 * R);
        glass(g, dx0, baseY - 0.22 * R, 1.9 * R, 0.62 * R, 0.75, '#9ccbe8', 0.55);
        const dl = Math.min(1, P('pour') * 1.2) * (1 - P('evap'));
        g.save(); g.beginPath(); g.ellipse(dx0, dTop, dw / 2, 0.42 * R, 0, 0, Math.PI); g.closePath(); g.fillStyle = TH.pick('#f4f1ea', '#ffffff'); g.fill(); g.strokeStyle = TH.line(0.55); g.lineWidth = 1.5; g.stroke(); g.clip();
        if (dl > 0.01) { g.fillStyle = K.rgba(COL.eth, 0.9); g.fillRect(dx0 - dw / 2, dTop + 0.42 * R * (1 - dl * 0.8), dw, R); }
        const cr = ph(qt, T_EV.evap[0] + 0.6, T_EV.evap[1]) * (1 - P('coll'));
        if (q.has) Object.keys(q.cnt).forEach((k) => { for (let j = 0; j < q.cnt[k]; j++) { const p = st.pt[k][j], x = dx0 + (p.u - 0.5) * dw * 0.6, y = dTop + 0.42 * R * (0.25 + 0.5 * p.v * (1 - cr * 0.6)); if (dl > 0.05 && cr < 0.5 && j < P('pour') * q.cnt[k]) mol(g, x, y, Math.max(2.2, R * 0.055), p.col, false); if (cr > 0) crystal(g, x, dTop + 0.3 * R - p.v * 0.08 * R, R * 0.09, Math.min(1, cr * 1.6), p.ph); } });
        g.restore(); g.lineWidth = 1;
        if (P('evap') > 0 && P('evap') < 1) for (let i = 0; i < 6; i++) { const f = (t * 0.6 + i / 6) % 1; g.strokeStyle = TH.text(0.25 * (1 - f)); g.lineWidth = 2; g.beginPath(); g.moveTo(dx0 - dw * 0.3 + i * dw * 0.12, dTop - f * R * 1.6); g.quadraticCurveTo(dx0 - dw * 0.3 + i * dw * 0.12 + 6 * Math.sin(t * 3 + i), dTop - f * R * 1.6 - 10, dx0 - dw * 0.3 + i * dw * 0.12, dTop - f * R * 1.6 - 18); g.stroke(); g.lineWidth = 1; }
        if (qt > T_EV.pour[0] && qt < T_EV.pour[1]) { const m = xf([0, -2.3], px, py, R, th); stream(g, m[0], m[1], dx0 - 0.1 * R, dTop + 0.1 * R, COL.eth, 4, t); }
        lab('warm water bath', dx0 + 1.1 * R, baseY - 0.3 * R, fs * 0.8, 'left', 0.6);
      }

      // ---------------- funnel: glass, liquid (always level), molecules, outline, tap, stopper
      const Pw = LOC.map((p) => xf(p, px, py, R, th)), ys = Pw.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
      const Ltot = levelFor(Pw, (Vaq + Veth) * ML * R * R, lo, hi), Laq = levelFor(Pw, Vaq * ML * R * R, lo, hi);
      const path = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
      path(Pw); g.fillStyle = TH.tint(0.05); g.fill();
      g.save(); path(Pw); g.clip();
      if (Vaq + Veth > 0.2) {
        g.globalAlpha = 1 - mixF; g.fillStyle = K.rgba(COL.eth, 0.82); g.fillRect(0, Ltot, w, Laq - Ltot); g.fillStyle = K.rgba(COL.aq, 0.85); g.fillRect(0, Laq, w, h * 2);
        g.globalAlpha = mixF; g.fillStyle = mix(COL.eth, COL.aq, 0.5); g.fillRect(0, Ltot, w, h * 2);
        for (let i = 0; i < 46; i++) { const y = Ltot + (0.06 + 0.9 * hr(i * 3 + 900)) * (hi - Ltot) + Math.sin(t * 9 + i) * 2, sp = spanAt(Pw, y); if (!sp) continue; const x = sp[0] + (0.08 + 0.84 * hr(i * 3 + 901)) * (sp[1] - sp[0]); g.fillStyle = i % 2 ? K.rgba(COL.eth, 0.95) : K.rgba(COL.aq, 0.95); g.beginPath(); g.arc(x, y, R * (0.05 + 0.08 * hr(i * 3 + 902)), 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
        g.strokeStyle = TH.hi(0.55); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, Ltot); g.lineTo(w, Ltot); g.stroke();
        if (Vaq > 0.2 && mixF < 0.9) { g.strokeStyle = TH.line(0.45 * (1 - mixF)); g.beginPath(); g.moveTo(0, Laq); g.lineTo(w, Laq); g.stroke(); }
        g.lineWidth = 1;
        if (q && q.kind === 'ex' && q.gas && mixF > 0.3) for (let i = 0; i < 14; i++) { const f = (t * 1.3 + i / 14) % 1, y = hi - (hi - Ltot) * f, sp = spanAt(Pw, y); if (!sp) continue; g.strokeStyle = TH.hi(0.8); g.beginPath(); g.arc(sp[0] + (0.15 + 0.7 * hr(i + 40)) * (sp[1] - sp[0]), y, 2 + 2 * hr(i + 41), 0, 6.283); g.stroke(); }
      }
      // molecules: A and B in ether as plain dots; ions in water as ringed dots
      const place = (p, y1, y2) => { const y = y1 + (0.14 + 0.72 * p.v) * (y2 - y1), sp = spanAt(Pw, y); return sp ? [sp[0] + (0.14 + 0.72 * p.u) * (sp[1] - sp[0]), y] : null; };
      const r0 = Math.max(2.4, R * 0.072);
      [st.a, st.b].forEach((k) => {
        let inE = st.cnt(k, st.ether[k]), trFrom = inE, trTo = inE;
        if (q && q.kind === 'ex') { inE = q.after[k]; trFrom = q.after[k]; trTo = q.before[k]; }
        let gone0 = 0; if (q && q.kind === 'ev') { inE = Veth > 0.3 ? q.cnt[k] : 0; gone0 = Math.floor(ph(qt, T_EV.pour[0], T_EV.pour[1]) * q.cnt[k]); }
        if (st.evap && !q) inE = 0;
        for (let j = 0; j < trTo; j++) {
          const p = st.pt[k][j], tr = j >= trFrom, i = j - trFrom, isIon = tr && ionF > (i + 1) / (trTo - trFrom + 1);
          if (tr && runF > (i + 1) / (trTo - trFrom + 1) * 0.9) continue;
          if ((j >= inE || j < gone0) && !tr) continue;
          const layE = place(p, Ltot, Vaq > 0.2 ? Laq : hi), layA = place(p, Laq, hi), em = place(p, Ltot, hi), lay = isIon && Vaq > 0.2 ? layA : layE;
          const pos = mixF > 0 && em && lay ? [lay[0] + (em[0] - lay[0]) * mixF, lay[1] + (em[1] - lay[1]) * mixF] : lay || em;
          if (pos) mol(g, pos[0] + Math.sin(t * 1.3 + p.ph) * 1.3, pos[1] + Math.cos(t * 1.1 + p.ph) * 1.3, r0, p.col, isIon);
        }
      });
      g.restore();
      // glass outline, tap and stopper in the funnel's own frame
      g.save(); g.translate(px, py); g.rotate(th);
      if (tap && runF > 0 && runF < 0.97) { g.fillStyle = K.rgba(COL.aq, 0.9); g.fillRect(-0.06 * R, 1.6 * R, 0.12 * R, 1.4 * R); }
      g.beginPath(); OUTL.forEach((p, i) => (i ? g.lineTo(p[0] * R, p[1] * R) : g.moveTo(p[0] * R, p[1] * R))); g.closePath(); g.strokeStyle = TH.line(0.7); g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
      g.strokeStyle = TH.hi(0.22); g.lineWidth = 3; g.beginPath(); g.moveTo(-0.62 * R, -1.1 * R); g.quadraticCurveTo(-0.85 * R, -0.5 * R, -0.62 * R, 0.25 * R); g.stroke(); g.lineWidth = 1;
      const tapC = TH.pick('#e9eef5', '#ffffff');
      g.fillStyle = tapC; g.strokeStyle = TH.line(0.6); g.fillRect(-0.3 * R, 1.67 * R, 0.6 * R, 0.18 * R); g.strokeRect(-0.3 * R, 1.67 * R, 0.6 * R, 0.18 * R);
      g.fillStyle = '#3d7bd9'; if (tap) g.fillRect(0.3 * R, 1.48 * R, 0.13 * R, 0.56 * R); else g.fillRect(0.3 * R, 1.71 * R, 0.5 * R, 0.1 * R);
      if (stopper) { g.fillStyle = tapC; g.beginPath(); if (g.roundRect) g.roundRect(-0.25 * R, -2.66 * R, 0.5 * R, 0.2 * R, 3); else g.rect(-0.25 * R, -2.66 * R, 0.5 * R, 0.2 * R); g.fill(); g.stroke(); g.fillRect(-0.16 * R, -2.46 * R, 0.32 * R, 0.2 * R); g.strokeRect(-0.16 * R, -2.46 * R, 0.32 * R, 0.2 * R); }
      g.restore();
      // front half of the ring
      g.strokeStyle = TH.metal; g.lineWidth = 3; g.beginPath(); g.ellipse(px0, ringY, 0.78 * R, 0.13 * R, 0, 0, Math.PI); g.stroke(); g.lineWidth = 1;
      // labels on the layers when the funnel is upright
      if (Math.abs(th) < 0.05 && Vaq + Veth > 0.2 && mixF < 0.2) {
        lab('ether layer', px0 + 1.15 * R, (Ltot + Laq) / 2 + 4, fs * 0.85, 'left', 0.75);
        if (Vaq > 1.5) lab('aqueous layer', px0 + 0.85 * R, (Laq + hi) / 2 + 4, fs * 0.85, 'left', 0.75);
      }
      // stream out of the stem; vent puffs
      const tip = xf([0, 3.0], px, py, R, th);
      if (q && q.kind === 'ex' && tap && runF > 0 && runF < 0.97) stream(g, tip[0], tip[1], tip[0], rbox.y1, COL.aq, 3.5, t);
      if (q && q.kind === 'ex' && qt >= T_EX.vent[0] && qt < T_EX.vent[1] + 0.3) {
        const v = (qt - T_EX.vent[0]) / 0.9, big = q.gas ? 1.8 : 1;
        for (let i = 0; i < 6; i++) { const f = (v * 2 + i / 6) % 1; g.fillStyle = TH.text(0.22 * (1 - f) * big); g.beginPath(); g.arc(tip[0] + f * R * 0.9 * big + Math.sin(i) * 4, tip[1] - f * R * 1.1 * big, (0.08 + f * 0.25) * R * big, 0, 6.283); g.fill(); }
        lab(q.gas ? 'CO₂ + ether vapour' : 'ether vapour', tip[0] + R * 0.5, tip[1] + R * 0.5, fs * 0.85, 'left', 0.85);
      }
      // reagent being poured in from a measuring cylinder
      if (q && q.kind === 'ex' && qt < T_EX.pour[1] + 0.2) {
        const f = ph(qt, 0, T_EX.pour[1]), mouth = xf([0, -2.3], px, py, R, th), ang = -2.0 + 0.4 * ease(Math.min(1, f * 1.5)), cl = 1.6 * R, cw = 0.42 * R;
        g.save(); g.translate(mouth[0] + 0.25 * R, mouth[1] - 0.05 * R); g.rotate(ang);
        g.fillStyle = TH.tint(0.06); g.fillRect(0, -cw / 2, cl, cw); g.fillStyle = K.rgba(COL.aq, 0.85); g.fillRect(cl * (0.35 + 0.6 * f), -cw / 2 + 1.5, cl * (0.63 - 0.6 * f), cw * 0.55);
        g.strokeStyle = TH.line(0.6); g.lineWidth = 1.5; g.strokeRect(0, -cw / 2, cl, cw); g.restore(); g.lineWidth = 1;
        if (f > 0.05 && f < 0.98) stream(g, mouth[0] + 0.22 * R, mouth[1] - 0.08 * R, mouth[0], Ltot - 2, COL.aq, 3, t);
      }

      // ---------------- legend
      const ly = h * 0.06, lf = fs * 0.85; let lx = X0 + r0;
      ['A', 'B'].forEach((n, i) => { mol(g, lx, ly - lf * 0.35, r0, DOT[i], false); lab(n, lx + r0 + 4, ly, lf); lx += lf * 2.4; });
      lab('molecules, in ether', lx - r0, ly, lf, 'left', 0.6);
      mol(g, X0 + r0, ly + lf * 1.6 - lf * 0.35, r0, TH.text(0.55), true); lab('ion, in water', X0 + r0 * 2 + 6, ly + lf * 1.6, lf, 'left', 0.6);

      // ---------------- shelf of extracts
      lab('Aqueous extracts', X0, h * 0.215, fs * 0.9, 'left', 0.7);
      g.strokeStyle = TH.line(0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(X0 - 6, shelfY + 1); g.lineTo(w * 0.99, shelfY + 1); g.stroke(); g.lineWidth = 1;
      st.ext.forEach((e, i) => {
        const sl = slot(i), rc = q && q.kind === 'rc' && q.i === i;
        let at = sl, frac = 0.62, P = (k) => (rc ? ph(qt, T_RC[k][0], T_RC[k][1]) : 0);
        if (rc) { const f = ease(P('move')) * (1 - ease(P('back'))); at = { cx: sl.cx + (work.cx - sl.cx) * f, base: sl.base + (work.base - sl.base) * f, bw: sl.bw + (work.bw - sl.bw) * f, bh: sl.bh + (work.bh - sl.bh) * f }; frac = 0.62 + 0.12 * P('add'); }
        g.globalAlpha = e.done && !rc ? 0.45 : 1;
        const bx = glass(g, at.cx, at.base, at.bw, at.bh, frac, COL.aq);
        const rr = Math.max(2.2, at.bw * 0.05), conv = rc ? P('ppt') : e.done ? 1 : 0, gone = rc ? P('filt') : e.done ? 1 : 0;
        Object.keys(e.cnt).forEach((k) => { for (let j = 0; j < e.cnt[k]; j++) {
          const p = st.pt[k][j], th2 = (j + 1) / (e.cnt[k] + 1), cf = Math.max(0, Math.min(1, (conv - th2 * 0.6) / 0.4));
          const x = bx.x1 + (0.12 + 0.76 * p.u) * (bx.x2 - bx.x1), y0 = bx.y1 + (0.2 + 0.65 * p.v) * (bx.y2 - bx.y1), yb = bx.y2 - 3 - p.v * at.bh * 0.06;
          if (cf <= 0) mol(g, x + Math.sin(t * 1.4 + p.ph), y0 + Math.cos(t * 1.2 + p.ph), rr, p.col, true);
          else if (gone < 1) { const sf = rc ? ease(P('settle')) : 1; crystal(g, x, y0 + (yb - y0) * Math.max(sf, cf * 0.3), at.bw * 0.075 + 2, cf * (1 - gone), p.ph); }
        } });
        if (rc) {
          const add = P('add');
          if (P('ppt') > 0 && P('settle') < 1) { g.fillStyle = 'rgba(250,250,252,' + 0.6 * Math.min(1, P('ppt') * 2) * (1 - P('settle')) * (Object.keys(e.cnt).some((k) => e.cnt[k] > 0) ? 1 : 0) + ')'; g.fillRect(bx.x1, bx.y1, bx.x2 - bx.x1, bx.y2 - bx.y1); }
          if (e.r === 'nahco3' && add > 0.05 && P('settle') < 0.6) for (let i = 0; i < 16; i++) { const f = (t * 1.1 + i / 16) % 1; g.strokeStyle = TH.hi(0.85); g.beginPath(); g.arc(bx.x1 + (0.1 + 0.8 * hr(i + 70)) * (bx.x2 - bx.x1), bx.y2 - f * (bx.y2 - bx.y1), 1.5 + 2 * hr(i + 71), 0, 6.283); g.stroke(); }
          if (add > 0 && add < 1 && P('move') >= 1) {
            const dxp = at.cx + at.bw * 0.12, dtop = at.base - at.bh - h * 0.16;
            g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(dxp, dtop, 6, 9, 0, 0, 6.283); g.fill(); g.fillStyle = TH.tint(0.1); g.fillRect(dxp - 3, dtop + 8, 6, h * 0.1); g.strokeStyle = TH.line(0.5); g.strokeRect(dxp - 3, dtop + 8, 6, h * 0.1);
            const f = (add * 6) % 1, dy = dtop + 8 + h * 0.1 + f * (bx.y1 - dtop - 8 - h * 0.1); g.fillStyle = K.rgba('#dfe8f2', 0.95); g.beginPath(); g.arc(dxp, dy, 2.5, 0, 6.283); g.fill();
            lab(BACK[e.r], dxp - 10, dtop + 4, fs * 0.9, 'right', 0.85);
          }
          if (P('filt') > 0) lab('filter, dry', at.cx, at.base - at.bh - 6, fs * 0.8, 'center', 0.6 * (1 - P('back')));
        }
        g.globalAlpha = 1;
        if (!rc || P('move') < 0.2) lab((i + 1) + ' · ' + RNAME[e.r].replace('5 % ', ''), sl.cx, shelfY + fs * 1.3, fs * 0.8, 'center', e.done ? 0.45 : 0.75);
      });

      // ---------------- products on watch glasses
      lab('Products (dried)', w * 0.985, h * 0.56, fs * 0.9, 'right', 0.7);
      const pend = q && (q.kind === 'rc' || q.kind === 'ev') ? (q.kind === 'rc' ? (Object.values(q.e.parts).reduce((x, y) => x + y, 0) > 0.005 ? { parts: q.e.parts, m: q.m, a: ph(qt, T_RC.filt[0] + 0.3, T_RC.back[1]) } : null) : q.has ? { parts: st.ether, m: q.m, a: ph(qt, T_EV.coll[0], T_EV.coll[1]) } : null) : null;
      const prods = st.out.map((o) => ({ parts: o.parts, m: o.m, a: 1, p: o.p })); if (pend && pend.a > 0) prods.push({ ...pend, p: 'P' + (st.out.length + 1) });
      prods.forEach((o, i) => {
        const y = prodY(i), gw = Math.min(w * 0.1, 1.9 * R); g.globalAlpha = o.a;
        g.strokeStyle = TH.line(0.55); g.lineWidth = 1.5; g.beginPath(); g.ellipse(prodX, y, gw / 2, gw * 0.14, 0, 0, Math.PI); g.stroke(); g.lineWidth = 1;
        const nC = Math.max(2, Math.round(o.m * 26)); for (let j = 0; j < nC; j++) crystal(g, prodX + (hr(j * 5 + i * 50) - 0.5) * gw * 0.55 * (1 - j / nC * 0.5), y + gw * 0.06 - (j / nC) * gw * 0.12, gw * 0.06, 1, hr(j * 5 + i * 50 + 1) * 6);
        lab(o.p + '  ' + o.m.toFixed(3) + ' g', prodX, y - gw * 0.12 - 4, fs * 0.85, 'center', 0.85);
        let dxs = prodX + gw / 2 + 6; Object.keys(o.parts).filter((k) => o.parts[k] > 0.005).forEach((k) => { mol(g, dxs, y, Math.max(2.2, r0 * 0.8), tagCol(k), false); dxs += r0 * 2.4; });
        g.globalAlpha = 1;
      });

      if (cap) K.caption(cap);
      else if (!st.evap && !st.ext.length) K.caption('A and B are dissolved in ether. Choose a reagent to shake with: anything that reacts becomes an ion and moves into the water.');
      else if (!st.evap) K.caption('Ether layer: ' + ([st.a, st.b].filter((k) => st.ether[k] > 0.005).map(st.tag).join(' + ') || 'nothing left') + '. Recover the extracts, or shake again.');
    },
  });

  // ================================================================ organic preparations
  const OPREP = {
    acetanilide: { name: 'Acetanilide (acetylation of aniline)', start: 'aniline', Ms: 93.13, rho: 1.022, unitIn: 'mL', Mp: 135.17, mp: 114, m0: 5.0,
      eq: 'C₆H₅NH₂ + (CH₃CO)₂O → C₆H₅NHCOCH₃ + CH₃COOH',
      steps: ['Mix the aniline with glacial acetic acid', 'Add acetic anhydride slowly with shaking (exothermic)', 'Warm on a water bath for 15 min', 'Pour into ice-cold water with stirring: white solid', 'Filter at the pump and wash with cold water', 'Recrystallise from hot water and dry'], cond: [['c1', 'Recrystallisation', [['ok', 'from hot water (charcoal if coloured)'], ['skip', 'skip: dry the crude product']]]], eff: { skip: [1.08, -5, 'Crude acetanilide still contains acetic acid and oxidised aniline: heavier, coloured, low m.p.'] } },
    pnitro: { name: 'p-Nitroacetanilide (nitration)', start: 'acetanilide', Ms: 135.17, unitIn: 'g', Mp: 180.16, mp: 215, m0: 3.0,
      eq: 'C₆H₅NHCOCH₃ + HNO₃ → p-O₂N–C₆H₄NHCOCH₃ + H₂O (H₂SO₄ forms the NO₂⁺ electrophile)',
      steps: ['Dissolve acetanilide in glacial acetic acid, then add conc. H₂SO₄', 'Cool the flask in ice to below 5 °C', 'Add the cold nitrating mixture (conc. HNO₃ + conc. H₂SO₄) dropwise', 'Stand at room temperature for 30 min', 'Pour onto crushed ice: pale yellow solid', 'Filter, wash well with cold water, recrystallise from ethanol'], cond: [['c1', 'Temperature during addition', [['ok', 'kept below 10 °C'], ['hot', 'allowed to rise to 40 °C']]]], eff: { hot: [0.7, -25, 'Above about 10 °C more ortho-isomer and dinitration products form and some amide is hydrolysed: low yield, low m.p.'] } },
    pbromo: { name: 'p-Bromoacetanilide (bromination)', start: 'acetanilide', Ms: 135.17, unitIn: 'g', Mp: 214.06, mp: 168, m0: 3.0,
      eq: 'C₆H₅NHCOCH₃ + Br₂ → p-Br–C₆H₄NHCOCH₃ + HBr',
      steps: ['Dissolve acetanilide in glacial acetic acid', 'Add bromine in acetic acid dropwise with shaking (fume cupboard)', 'Stand 15 min at room temperature', 'Pour into water; add a little NaHSO₃ to remove excess bromine', 'Filter and wash with water', 'Recrystallise from ethanol and dry'], cond: [['c1', 'Bromine', [['ok', 'one equivalent'], ['ex', 'large excess']]]], eff: { ex: [1.0, -8, 'Excess bromine gives some dibromination; the product is yellowish and melts low.'] } },
    aspirin: { name: 'Aspirin (acetylation of salicylic acid)', start: 'salicylic acid', Ms: 138.12, unitIn: 'g', Mp: 180.16, mp: 135, m0: 2.0,
      eq: 'HOC₆H₄COOH + (CH₃CO)₂O → CH₃COOC₆H₄COOH + CH₃COOH',
      steps: ['Mix salicylic acid with acetic anhydride', 'Add 2–3 drops of conc. H₂SO₄ (catalyst)', 'Warm at 60 °C for 15 min', 'Add cold water to destroy excess anhydride, cool in ice', 'Filter and wash with ice-cold water', 'Recrystallise (ethanol/water) and dry; test with FeCl₃'], cond: [['c1', 'Drying', [['ok', 'in air / desiccator'], ['oven', 'in an oven at 110 °C, moist']]]], eff: { oven: [0.85, -10, 'Moist aspirin hydrolyses back to salicylic acid when heated: lower yield, and FeCl₃ now gives a violet colour.'] } },
    benzoicacid: { name: 'Benzoic acid (hydrolysis of ethyl benzoate)', start: 'ethyl benzoate', Ms: 150.17, rho: 1.045, unitIn: 'mL', Mp: 122.12, mp: 122, m0: 3.0,
      eq: 'C₆H₅COOC₂H₅ + NaOH → C₆H₅COONa + C₂H₅OH; C₆H₅COONa + HCl → C₆H₅COOH + NaCl',
      steps: ['Reflux the ester with 10 % NaOH for 45 min (until no oily drops remain)', 'Cool the solution', 'Acidify with conc. HCl: white benzoic acid precipitates', 'Cool in ice', 'Filter and wash with cold water', 'Recrystallise from hot water and dry'], cond: [['c1', 'Acidification', [['ok', 'until acidic to Congo red'], ['part', 'only until neutral']]]], eff: { part: [0.5, 0, 'At pH 7 most benzoic acid (pK_a 4.2) stays in solution as benzoate: the solution must be clearly acidic.'] } },
    sudan: { name: '1-Phenylazo-2-naphthol (diazo coupling)', start: 'aniline', Ms: 93.13, rho: 1.022, unitIn: 'mL', Mp: 248.28, mp: 131, m0: 2.0,
      eq: 'C₆H₅NH₂ + HNO₂ + HCl → C₆H₅N₂⁺Cl⁻ + 2H₂O; then + β-naphthol (in NaOH) → C₆H₅–N=N–C₁₀H₆OH',
      steps: ['Dissolve aniline in dilute HCl and cool to 0–5 °C', 'Add cold NaNO₂ solution dropwise (keep below 5 °C): benzenediazonium chloride', 'Dissolve β-naphthol in NaOH and cool in ice', 'Add the diazonium solution slowly to the naphthol solution with stirring: orange-red precipitate', 'Filter and wash with water', 'Recrystallise from ethanol and dry'], cond: [['c1', 'Diazotisation temperature', [['ok', '0–5 °C'], ['warm', 'room temperature (25 °C)']]]], eff: { warm: [0.45, -15, 'Above 5 °C the diazonium salt decomposes to phenol and N₂: little dye forms, and it is contaminated.'] } },
  };
  PX.add({
    id: 'organic-prep', area: 'Organic chemistry', title: 'Organic preparations', short: 'Acetylation, nitration, bromination, hydrolysis, diazo coupling', aspect: 0.42,
    steps: ['Choose a preparation and the amount of starting material.', 'Carry out the steps in order (the buttons are shuffled) and choose the conditions. Conditions matter: a wrong temperature or a skipped recrystallisation changes the yield and the purity.', 'Theoretical yield from the limiting reagent and the equation; % yield = actual / theoretical × 100.', 'Check purity by melting point against the literature value.'],
    custom(api, S) {
      const st = (S.op = { k: 'acetanilide', amt: null });
      const setup = () => { const d = OPREP[st.k]; st.amt = st.amt || d.m0; st.done = []; st.cond = {}; d.cond.forEach((c) => (st.cond[c[0]] = 'ok')); st.order = d.steps.map((x, i) => i).sort(() => Math.random() - 0.5); st.final = null; render(); api.msg(''); api.answer(null); };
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
        st.done.push(i); S.anim = { t: 0, dur: 1.2 };
        if (st.done.length === d.steps.length) {
          const mol = d.unitIn === 'mL' ? (st.amt * d.rho) / d.Ms : st.amt / d.Ms, theo = mol * d.Mp;
          let f = 0.68 + Math.random() * 0.15, dmp = 0; const notes = [];
          Object.keys(st.cond).forEach((k) => { const e = d.eff[st.cond[k]]; if (e) { f *= e[0]; dmp += e[1]; notes.push(e[2]); } });
          const actual = Number((theo * f).toFixed(3)), mpA = d.mp + dmp - 1, mpB = d.mp + dmp + (dmp ? 3 : 0);
          st.final = { theo, actual };
          api.msg('Product: <b>' + actual.toFixed(3) + ' g</b>, m.p. ' + mpA + '–' + mpB + ' °C (literature ' + d.mp + ' °C).' + (notes.length ? '<br>' + notes.map(esc).join(' ') : ' Sharp m.p.: the product is pure.'), notes.length ? 'warn' : 'ok');
          api.answer([{ id: 'th', label: 'Theoretical yield', unit: 'g', truth: theo, dp: 3, tol: 0.02 }, { id: 'py', label: 'Percentage yield', unit: '%', truth: (actual / theo) * 100, dp: 1, abs: true, tol: 1 }],
            [d.eq, (d.unitIn === 'mL' ? `${st.amt} mL × ${d.rho} g/mL = ${(st.amt * d.rho).toFixed(3)} g; ` : '') + `moles of ${d.start} = ${mol.toFixed(5)} mol (limiting reagent, 1 : 1)`, `theoretical = ${mol.toFixed(5)} × ${d.Mp} = ${theo.toFixed(3)} g`, `% yield = ${actual.toFixed(3)} / ${theo.toFixed(3)} × 100 = ${((actual / theo) * 100).toFixed(1)} %`]);
        } else api.msg('Done: ' + esc(d.steps[i]) + '.');
        render();
      };
      setup();
    },
    draw(g, w, h, s, c, S) {
      const st = S.op; if (!st) return; const d = OPREP[st.k], n = st.done ? st.done.length : 0;
      const prod = { acetanilide: '#f6f6f2', pnitro: '#f0e6a8', pbromo: '#f4f2ea', aspirin: '#f8f8f8', benzoicacid: '#fafafa', sudan: '#e0602a' }[st.k];
      K.beaker(g, w * 0.36, h * 0.9, w * 0.28, h * 0.7, n >= 4 ? '#e8eef2' : '#efe9d8', 0.5);
      if (n >= 4) for (let i = 0; i < 34; i++) { g.fillStyle = K.rgba(prod, 0.95); g.fillRect(w * 0.38 + ((i * 43) % (w * 0.24)), h * 0.86 - (i % 4) * 4, 5, 3); }
      K.label(g, w, d.name + ' · step ' + n + ' of ' + d.steps.length, 12, 20);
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
    steps: ['Spot the samples 1 cm from the bottom of a silica gel plate (a pencil line, never ink). Develop in a closed tank, saturated with eluent vapour, until the front is about 1 cm from the top; mark the front with a pencil at once.', 'Make the spots visible. Coloured compounds (leaf pigments, nitroanilines, dyes) are seen directly, even while the plate develops. Colourless compounds need help: under UV light (254 nm) the fluorescent indicator in the plate glows green and compounds that absorb UV show as dark spots; in an iodine chamber most organic compounds take up iodine and show brown spots (circle them in pencil: they fade).', 'Measure with the ruler beside the plate (0 = start line): click or tap the centre of each spot and the solvent front to place the measuring line (↑ ↓ keys fine-tune it), and note each distance.', 'R_f = distance moved by the spot / distance moved by the solvent front. Compounds held more strongly by the polar silica move less; a more polar eluent moves everything further. Aim for R_f values between 0.2 and 0.8.', 'Column chromatography works on the same principle: the least strongly held compound comes off first.'],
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
      const newPlate = () => { st.devd = false; st.run = 0; st.vis = null; st.my = null; st.meas = []; api.answer(null); api.table('', [], []); api.msg(''); render(); };   /* a new eluent needs a new plate */
      const visible = (k, how) => { const c = D().cmp[k]; if (how === 'uv') return true; if (how === 'iodine') return !c.iodineWeak || 'weak'; return !!c.col; };
      st.visible = visible;
      const showAnswer = () => {
        const d = D();
        if (st.set === 'analgesic') api.answer([{ id: 'r', label: 'R_f of caffeine in this eluent', unit: '', truth: st.rf('caffeine'), dp: 2, abs: true, tol: 0.03 }, { id: 'c', label: 'Components of the tablet (names, comma-separated)', text: true, accept: (v) => { const s2 = v.toLowerCase().replace(/\b(no|not|without)\s+\w+/g, ''); return Object.keys(d.cmp).every((k) => d.cmp[k].syn.some((n) => s2.includes(n)) === st.tab.includes(k)); }, truthText: st.tab.map((k) => d.cmp[k].name).join(', ') }], work);
        else if (st.set === 'pigments') api.answer([{ id: 'r', label: 'R_f of chlorophyll a (the blue-green spot)', unit: '', truth: st.rf('chla'), dp: 2, abs: true, tol: 0.03 }, { id: 'f', label: 'Which pigment moves furthest?', text: true, accept: (v) => /carotene/i.test(v), truthText: 'β-carotene (an orange hydrocarbon with no polar groups)' }], work);
        else api.answer([{ id: 'r', label: 'R_f of p-nitroaniline in this eluent', unit: '', truth: st.rf('pna'), dp: 2, abs: true, tol: 0.03 }, { id: 'c', label: 'The unknown contains (o-, p-, or both)', text: true, accept: (v) => { const t = v.toLowerCase().replace(/[^a-z0-9]/g, ''), hasO = /(^|[^a-z])o($|[^a-z])|ortho|2nitro|onitro/.test(v.toLowerCase()) || t.includes('onitro') || t.includes('ortho'), hasP = /(^|[^a-z])p($|[^a-z])|para|4nitro|pnitro/.test(v.toLowerCase()) || t.includes('pnitro') || t.includes('para'), both = /both/.test(v.toLowerCase()); return (both || hasO) === st.tab.includes('ona') && (both || hasP) === st.tab.includes('pna'); }, truthText: st.tab.map((k) => d.cmp[k].name).join(' and ') }], work);
      };
      const work = () => { const d = D(); return ['solvent front = 8.00 cm from the start line'].concat(Object.keys(d.cmp).filter((k) => d.std || st.tab.includes(k)).map((k) => `${d.cmp[k].name}: spot at ${(8 * st.rf(k)).toFixed(2)} cm → R_f = ${(8 * st.rf(k)).toFixed(2)} / 8.00 = ${st.rf(k).toFixed(2)}`),
        st.set === 'analgesic' ? ['Each tablet spot is matched to the standard with the same R_f (same eluent, same plate); co-spotting confirms it.', 'Order of R_f on silica here: aspirin > paracetamol > caffeine.'] :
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
        if (a === 'dev') { st.vis = null; st.my = null; st.meas = []; api.answer(null); api.table('', [], []); st.run = 0.001; st.devd = true; render(); api.msg(Object.values(d.cmp).some((c) => c.col) ? 'Developing: the coloured compounds can be seen moving up the plate.' : 'Developing… (nothing is visible yet: these compounds are colourless).'); }
        if (a === 'col') { st.run = 0.001; api.msg('Eluting: the compound held least strongly by the silica comes off first.'); }
        if (a === 'look' || a === 'uv' || a === 'iodine') {
          if (!st.devd || st.run < 1) { api.msg('Develop the plate fully first, then mark the solvent front.', 'warn'); return; }
          const shown = st.tab.concat(d.std ? Object.keys(d.cmp) : []).filter((k) => visible(k, a));
          st.vis = shown.length ? a : null; render();
          if (!shown.length) { api.msg('Nothing can be seen: these compounds are colourless. Use the UV lamp or the iodine chamber.', 'warn'); return; }
          const good = Object.keys(d.cmp).filter((k) => d.std || st.tab.includes(k)).every((k) => { const rf = st.rf(k); return rf > 0.1 && rf < 0.9; });
          const how = a === 'look' ? 'The coloured spots are visible in ordinary light.' : a === 'uv' ? 'Under 254 nm light the plate glows green and every compound that absorbs UV shows as a dark spot.' : 'In iodine vapour the compounds take up iodine and show as brown spots' + (Object.values(d.cmp).some((c) => c.iodineWeak) ? ' (caffeine only faintly)' : '') + '. Circle them in pencil: they fade as the iodine evaporates.';
          api.msg(how + ' Use the ruler (0 = start line): click or tap the centre of each spot and the front, then press “Note this distance”. R<sub>f</sub> = spot distance / front distance.' + (good ? '' : '<br><b>Note:</b> some spots are very close to the start or the front: try a different eluent so that R<sub>f</sub> lies between 0.2 and 0.8.') + (d.acidOpt && !st.acid ? '<br>The aspirin spot is streaked: adding acetic acid to the eluent sharpens it.' : ''), good ? 'ok' : 'warn');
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
      const st = S.tl; if (!st || !st.D) return; const dt = Math.min(0.1, S.t - (st.lt || S.t)); st.lt = S.t; if (st.run > 0 && st.run < 1) st.run = Math.min(1, st.run + dt * 0.4);
      const d = st.D();
      if (st.mode === 'tlc') {
        const px = w * 0.32, pw = Math.min(w * 0.36, 300), pt = h * 0.05, pb = h * 0.95, start = pb - h * 0.08, frontFull = pt + h * 0.06, cm = (start - frontFull) / 8, frontY = start - (start - frontFull) * st.run;
        st.geo = { start, cm };
        g.canvas.style.touchAction = st.vis ? 'none' : '';   // while measuring, a finger drags the line instead of scrolling the page
        // plate: white silica; green fluorescence only under the UV lamp; faint yellow-brown background after iodine
        g.fillStyle = st.vis === 'uv' ? '#86d98f' : st.vis === 'iodine' ? '#f1ead2' : '#eef1ee'; g.fillRect(px, pt, pw, pb - pt);
        if (st.run > 0 && st.run < 1) { g.fillStyle = 'rgba(120,180,255,.2)'; g.fillRect(px, frontY, pw, start + 6 - frontY); }
        g.strokeStyle = 'rgba(40,40,40,.65)'; g.beginPath(); g.moveTo(px, start); g.lineTo(px + pw, start); g.stroke();
        if (st.run >= 1) { g.setLineDash([4, 3]); g.beginPath(); g.moveTo(px, frontY); g.lineTo(px + pw, frontY); g.stroke(); g.setLineDash([]); g.fillStyle = '#333'; g.font = '10px Hanken Grotesk, sans-serif'; g.textAlign = 'right'; g.fillText('front', px + pw - 4, frontY - 4); }
        const lanes = st.lanesOf(), n = lanes.length;
        lanes.forEach((ln, i) => {
          const lx = px + pw * ((i + 0.5) / n);
          g.fillStyle = 'rgba(60,60,60,.5)'; g.beginPath(); g.arc(lx, start, 1.6, 0, 6.283); g.fill();          // pencil dot where it was spotted
          ln.ks.forEach((k) => {
            const cpd = d.cmp[k], dist = 8 * st.rf(k) * Math.min(1, st.run), y = start - cm * dist;
            // what is seen: coloured compounds always (also during development); others only under UV / iodine after development
            let col = null, alpha = 0.9;
            if (st.vis === 'uv' && st.run >= 1) col = '#2a1e37';
            else if (st.vis === 'iodine' && st.run >= 1) { col = '#7a4a1e'; if (cpd.iodineWeak) alpha = 0.3; }
            if (cpd.col && (st.run > 0 || st.vis)) { col = st.vis === 'uv' && st.run >= 1 ? '#2a1e37' : cpd.col; alpha = 0.9; }
            if (!st.devd && cpd.col) { col = cpd.col; }
            if (!col) return;
            g.globalAlpha = alpha; g.fillStyle = col;
            if (cpd.acid && !st.acid) { g.globalAlpha = alpha * 0.5; g.fillRect(lx - 5, y, 10, Math.min(start - y, 40)); g.globalAlpha = alpha; }
            g.beginPath(); g.ellipse(lx, y, 6, 4, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
          });
          g.fillStyle = '#333'; g.font = '11px Hanken Grotesk, sans-serif'; g.textAlign = 'center'; g.fillText(ln.label, lx, pb - 4);
        });
        // ruler: 0 at the start line, mm divisions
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
        if (w >= 620) { if (d.std) K.label(g, w, Object.values(d.cmp).map((x) => x.tag + ' ' + x.name).join(' · '), px + pw + 14, h * 0.1); K.label(g, w, d.elu[st.e][0] + (st.acid ? ' + AcOH' : ''), px + pw + 14, h * 0.1 + 18); }
        K.caption(st.vis === 'uv' ? 'Viewing under the UV lamp (254 nm).' : st.vis === 'iodine' ? 'After the iodine chamber.' : st.vis === 'look' ? 'Ordinary light.' : '');
      } else {
        const cx = w * 0.45, top = h * 0.05, bot = h * 0.9; g.fillStyle = '#e8e4d8'; g.fillRect(cx - 18, top + 20, 36, bot - top - 40); g.strokeStyle = TH.line(.6); g.strokeRect(cx - 18, top, 36, bot - top);
        const fake = ['#9c6ad8', '#d86a9c', '#6a9cd8'], coloured = st.tab.some((k) => d.cmp[k].col);
        st.tab.forEach((k, i) => { const v = 1 / (1 + st.kOf(k)), y = top + 30 + (bot - top - 60) * Math.min(1.2, st.run * 2.4 * v); if (y < bot - 20) { g.fillStyle = K.rgba(d.cmp[k].col || fake[i % 3], 0.85); g.fillRect(cx - 17, y, 34, 10); } });
        K.label(g, w, st.tab.length + ' band' + (st.tab.length > 1 ? 's' : '') + (coloured ? ' (their own colours)' : ' (colourless: coloured here for clarity; in practice fractions are checked by TLC)'), w * 0.58, h * 0.2);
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
    steps: ['Start with the molecular formula: the degree of unsaturation DBE = C − H/2 + N/2 + 1 counts rings plus π bonds (4 or more suggests a benzene ring).', 'IR: look for the big diagnostic bands: broad O–H near 3300 (alcohol) or 2500–3300 (acid); C=O near 1700 (ester ≈ 1740, ketone ≈ 1715, conjugated ≈ 1685–1700); aldehyde C–H pair near 2720/2820; aromatic C–H above 3000.', '¹H NMR: the number of signals = number of kinds of H; the integral gives the relative number of H; the chemical shift shows the environment (alkyl 0.9–1.5, next to C=O 2–2.6, on O 3.3–4.2, aromatic 6.5–8, aldehyde 9.5–10, acid 10–12); the splitting (n + 1 rule) gives the number of neighbouring H.', 'Choose the structure and check the explanation of every peak.'],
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
          api.$('nmV').innerHTML = '<div class="callout ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'Correct: ' : 'Not this time. It is ') + '<b>' + esc(d.name) + '</b> (' + d.f + ').</div><div class="work-lines">' + ['DBE = ' + d.C + ' − ' + d.H + '/2 + 1 = ' + (d.C - d.H / 2 + 1)].concat(d.nmr.map((p) => `δ ${p[0].toFixed(2)} (${p[1]}, ${p[2]}H): ${p[3]}`), d.ir.map((p) => `IR ${p[0]} cm⁻¹: ${p[3]}`)).map(esc).join('<br>') + '</div>';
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
      const yAt = (ppm) => lines.reduce((a, l) => a + (l[1] * (ppx * 0.9 / l[2])) / (1 + ((ppm - l[0]) / l[2]) ** 2), 0);
      const pk = (p) => { let m = 0; for (let k = -6; k <= 6; k++) m = Math.max(m, yAt(p[0] + k * 0.002)); return m; };
      const maxY = Math.max(...d.nmr.map(pk)) * 1.05, H = B1 - T1 - 48, Y = (v) => B1 - (v / maxY) * H;
      g.strokeStyle = TH.accent; g.lineWidth = 1.2; g.beginPath();
      for (let x = L1; x <= R1; x++) { let v = 0; for (let k = 0; k < 4; k++) v = Math.max(v, yAt(((R1 - x - k / 4) / (R1 - L1)) * 12.8 - 0.3)); x === L1 ? g.moveTo(x, Y(v)) : g.lineTo(x, Y(v)); }
      g.stroke(); g.lineWidth = 1;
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
