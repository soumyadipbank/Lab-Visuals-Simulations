/* Lab Visuals: qualitative (salt) analysis. Reagent shelf, notebook, answer checking, and an animated bench that
   shows each test the way it is done at the bench: test tubes in a wooden rack, dropper bottles squeezed drop by drop,
   tubes shaken side to side, heating in a test-tube holder over a Bunsen burner (mouth pointing away), test papers and
   glass rods held at the mouth, a flame test with a wire loop, and precipitates that form where the drop lands and settle. */
(function () {
  'use strict';
  const C = globalThis.Chem, SA = C.Salts, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const level = (window.LevelInfo && LevelInfo.level) || 'bsc';
  const q = new URLSearchParams(location.search);
  const allowed = level === 'bsc' ? [1, 2, 3, 4] : [1, 2];
  const cv = $('bench'), g = cv.getContext('2d');
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const S = { n: 1, sample: null, log: [], cur: null, plan: null, t0: 0, done: false, solCol: null, capTxt: '' };

  // ------------------------------------------------------------ chemistry shown to the student (mhchem)
  // one or more equations for each test and radical; shown in the reference chart and after the answer is revealed
  const EQ = {
    dilHCl: { CO3: ['$\\ce{CO3^2- + 2H+ -> CO2 ^ + H2O}$', '$\\ce{CO2 + Ca(OH)2 -> CaCO3 v + H2O}$ (lime water turns milky)'], S: ['$\\ce{S^2- + 2H+ -> H2S ^}$', '$\\ce{H2S + (CH3COO)2Pb -> PbS v + 2CH3COOH}$ (paper turns black)'] },
    concH2SO4: {
      Cl: ['$\\ce{Cl- + H2SO4 -> HSO4- + HCl ^}$', '$\\ce{HCl + NH3 -> NH4Cl}$ (white fumes)'], Br: ['$\\ce{2Br- + 3H2SO4 -> Br2 ^ + SO2 ^ + 2HSO4- + 2H2O}$'], I: ['$\\ce{2I- + 3H2SO4 -> I2 ^ + SO2 ^ + 2HSO4- + 2H2O}$'],
      NO3: ['$\\ce{NO3- + H2SO4 -> HNO3 + HSO4-}$', '$\\ce{4HNO3 ->[\\Delta] 4NO2 ^ + O2 ^ + 2H2O}$'], CO3: ['$\\ce{CO3^2- + H2SO4 -> CO2 ^ + SO4^2- + H2O}$'], S: ['$\\ce{S^2- + 2H+ -> H2S ^}$', '$\\ce{H2S + H2SO4 -> S v + SO2 + 2H2O}$'],
    },
    cu: { NO3: ['$\\ce{3Cu + 2NO3- + 8H+ -> 3Cu^2+ + 2NO ^ + 4H2O}$', '$\\ce{2NO + O2 -> 2NO2}$ (brown)'] },
    bacl2: { SO4: ['$\\ce{Ba^2+ + SO4^2- -> BaSO4 v}$'], CO3: ['$\\ce{Ba^2+ + CO3^2- -> BaCO3 v}$', '$\\ce{BaCO3 + 2H+ -> Ba^2+ + CO2 ^ + H2O}$'] },
    agno3: {
      Cl: ['$\\ce{Ag+ + Cl- -> AgCl v}$', '$\\ce{AgCl + 2NH3 -> [Ag(NH3)2]+ + Cl-}$'], Br: ['$\\ce{Ag+ + Br- -> AgBr v}$'], I: ['$\\ce{Ag+ + I- -> AgI v}$'],
      S: ['$\\ce{2Ag+ + S^2- -> Ag2S v}$'], CO3: ['$\\ce{CO3^2- + 2H+ -> CO2 ^ + H2O}$'],
    },
    brown: { NO3: ['$\\ce{NO3- + 3Fe^2+ + 4H+ -> NO + 3Fe^3+ + 2H2O}$', '$\\ce{[Fe(H2O)6]^2+ + NO -> [Fe(H2O)5(NO)]^2+ + H2O}$ (brown ring)'] },
    cl2: { Br: ['$\\ce{Cl2 + 2Br- -> 2Cl- + Br2}$'], I: ['$\\ce{Cl2 + 2I- -> 2Cl- + I2}$'] },
    naoh: {
      Cu: ['$\\ce{Cu^2+ + 2OH- -> Cu(OH)2 v}$'], Fe3: ['$\\ce{Fe^3+ + 3OH- -> Fe(OH)3 v}$'], Fe2: ['$\\ce{Fe^2+ + 2OH- -> Fe(OH)2 v}$', '$\\ce{4Fe(OH)2 + O2 + 2H2O -> 4Fe(OH)3}$'],
      Zn: ['$\\ce{Zn^2+ + 2OH- -> Zn(OH)2 v}$', '$\\ce{Zn(OH)2 + 2OH- -> [Zn(OH)4]^2-}$'], Al: ['$\\ce{Al^3+ + 3OH- -> Al(OH)3 v}$', '$\\ce{Al(OH)3 + OH- -> [Al(OH)4]-}$'],
      Mn: ['$\\ce{Mn^2+ + 2OH- -> Mn(OH)2 v}$'], Ni: ['$\\ce{Ni^2+ + 2OH- -> Ni(OH)2 v}$'], Co: ['$\\ce{Co^2+ + 2OH- -> Co(OH)2 v}$ (a blue basic salt first, pink on standing)'],
      Mg: ['$\\ce{Mg^2+ + 2OH- -> Mg(OH)2 v}$'], Ca: ['$\\ce{Ca^2+ + 2OH- -> Ca(OH)2 v}$ (only from concentrated solution)'],
    },
    naohw: { NH4: ['$\\ce{NH4+ + OH- ->[\\Delta] NH3 ^ + H2O}$', '$\\ce{NH3 + HCl -> NH4Cl}$ (white fumes)'] },
    nh3: {
      Cu: ['$\\ce{Cu^2+ + 2NH3 + 2H2O -> Cu(OH)2 v + 2NH4+}$', '$\\ce{Cu(OH)2 + 4NH3 -> [Cu(NH3)4]^2+ + 2OH-}$'], Fe3: ['$\\ce{Fe^3+ + 3NH3 + 3H2O -> Fe(OH)3 v + 3NH4+}$'],
      Fe2: ['$\\ce{Fe^2+ + 2NH3 + 2H2O -> Fe(OH)2 v + 2NH4+}$'], Zn: ['$\\ce{Zn(OH)2 + 4NH3 -> [Zn(NH3)4]^2+ + 2OH-}$'], Al: ['$\\ce{Al^3+ + 3NH3 + 3H2O -> Al(OH)3 v + 3NH4+}$'],
      Mn: ['$\\ce{Mn^2+ + 2NH3 + 2H2O -> Mn(OH)2 v + 2NH4+}$'], Ni: ['$\\ce{Ni(OH)2 + 6NH3 -> [Ni(NH3)6]^2+ + 2OH-}$'], Co: ['$\\ce{Co(OH)2 + 6NH3 -> [Co(NH3)6]^2+ + 2OH-}$'],
      Mg: ['$\\ce{Mg^2+ + 2NH3 + 2H2O -> Mg(OH)2 v + 2NH4+}$'],
    },
    kscn: { Fe3: ['$\\ce{Fe^3+ + SCN- -> [Fe(SCN)]^2+}$ (blood red)'] },
    k4: {
      Fe3: ['$\\ce{4Fe^3+ + 3[Fe(CN)6]^4- -> Fe4[Fe(CN)6]3 v}$ (Prussian blue)'], Fe2: ['$\\ce{Fe^2+ + 2K+ + [Fe(CN)6]^4- -> K2Fe[Fe(CN)6] v}$'], Cu: ['$\\ce{2Cu^2+ + [Fe(CN)6]^4- -> Cu2[Fe(CN)6] v}$'],
      Zn: ['$\\ce{2Zn^2+ + [Fe(CN)6]^4- -> Zn2[Fe(CN)6] v}$'], Mn: ['$\\ce{2Mn^2+ + [Fe(CN)6]^4- -> Mn2[Fe(CN)6] v}$'], Ni: ['$\\ce{2Ni^2+ + [Fe(CN)6]^4- -> Ni2[Fe(CN)6] v}$'], Co: ['$\\ce{2Co^2+ + [Fe(CN)6]^4- -> Co2[Fe(CN)6] v}$'],
    },
    k3: {
      Fe2: ['$\\ce{3Fe^2+ + 2[Fe(CN)6]^3- -> Fe3[Fe(CN)6]2 v}$ (Turnbull’s blue)'], Fe3: ['$\\ce{Fe^3+ + [Fe(CN)6]^3- -> Fe[Fe(CN)6]}$ (brown, stays in solution)'], Cu: ['$\\ce{3Cu^2+ + 2[Fe(CN)6]^3- -> Cu3[Fe(CN)6]2 v}$'],
      Zn: ['$\\ce{3Zn^2+ + 2[Fe(CN)6]^3- -> Zn3[Fe(CN)6]2 v}$'], Mn: ['$\\ce{3Mn^2+ + 2[Fe(CN)6]^3- -> Mn3[Fe(CN)6]2 v}$'], Ni: ['$\\ce{3Ni^2+ + 2[Fe(CN)6]^3- -> Ni3[Fe(CN)6]2 v}$'], Co: ['$\\ce{3Co^2+ + 2[Fe(CN)6]^3- -> Co3[Fe(CN)6]2 v}$'],
    },
    k2cro4: { Ba: ['$\\ce{Ba^2+ + CrO4^2- -> BaCrO4 v}$'] },
    h2so4: { Ba: ['$\\ce{Ba^2+ + SO4^2- -> BaSO4 v}$'] },
    dmg: { Ni: ['$\\ce{Ni^2+ + 2C4H8N2O2 -> Ni(C4H7N2O2)2 v + 2H+}$ (in $\\ce{NH3}$, which takes up the $\\ce{H+}$)'], Fe2: ['$\\ce{Fe^2+}$ + dimethylglyoxime: soluble red complex in ammoniacal solution'] },
  };

  // reagent bottles on the bench: [short label, colour of the liquid, name used in the procedure, amber glass]
  const RG = {
    hcl: ['dil. HCl', '#e6eef6', 'dilute HCl'], hno3: ['dil. HNO₃', '#e6eef6', 'dilute HNO₃'], h2so4c: ['conc. H₂SO₄', '#efefe8', 'conc. H₂SO₄'], h2so4: ['dil. H₂SO₄', '#e6eef6', 'dilute H₂SO₄'],
    bacl2: ['BaCl₂', '#e6eef6', 'BaCl₂ solution'], agno3: ['AgNO₃', '#e6eef6', 'AgNO₃ solution', 1], nh3: ['NH₃(aq)', '#e6eef6', 'NH₃ solution'], naoh: ['NaOH', '#e6eef6', 'NaOH solution'],
    kscn: ['KSCN', '#e6eef6', 'KSCN solution'], k4: ['K₄[Fe(CN)₆]', '#efe29a', 'K₄[Fe(CN)₆] solution'], k3: ['K₃[Fe(CN)₆]', '#e8b048', 'K₃[Fe(CN)₆] solution'], k2cro4: ['K₂CrO₄', '#f0cf2a', 'K₂CrO₄ solution'],
    acoh: ['CH₃COOH', '#e6eef6', 'dilute acetic acid'], dmg: ['DMG', '#e6eef6', 'dimethylglyoxime (in ethanol)'], feso4: ['FeSO₄', '#cfe2bd', 'freshly prepared FeSO₄ solution'], chcl3: ['CHCl₃', '#eef0f3', 'CHCl₃'],
    cl2: ['Cl₂ water', '#e0ebab', 'chlorine water', 1], sample: ['unknown salt', '#f1efe8', 'the unknown salt'],
  };
  const WATER = '#d9e8f3';

  // ------------------------------------------------------------ small helpers
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const span = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgba = (hex, a) => { const c = C.hex2rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp01(a).toFixed(3) + ')'; };
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const avg = (cols) => cols.reduce((c, x, i) => (i ? C.mix(c, x, 1 / (i + 1)) : x), null);
  const uniq = (a) => [...new Set(a)];

  // ------------------------------------------------------------ page logic (unchanged behaviour)
  function newSample() {
    S.sample = SA.generate(S.n, Math.random); S.log = []; S.cur = null; S.plan = null; S.done = false;
    S.solCol = SA.observe(S.sample, 'look').tube.liq || WATER;
    $('result').innerHTML = ''; $('current').innerHTML = ''; $('tubeSub').textContent = 'Pick a test from the shelf.';
    document.querySelectorAll('#catChips input,#anChips input').forEach((i) => (i.checked = false));
    $('sampleInfo').textContent = SA.LEVELS[S.n].label + ': ' + (S.n === 1 ? 'contains one cation and one anion from the common school list.' : S.n === 2 ? 'contains one cation and one anion.' : S.n === 3 ? 'contains three radicals in total.' : 'contains two cations and two anions.');
    shelf(); notebook(); history.replaceState(null, '', '?level=' + level + '&n=' + S.n);
  }
  function shelf() {
    const tests = SA.TESTS; let h = '', grp = '';
    tests.forEach((t) => {
      if (t.g !== grp) { grp = t.g; h += '<p class="lbl" style="margin:10px 0 4px;font-size:.74rem;letter-spacing:.1em;color:var(--faint);text-transform:uppercase;font-weight:700">' + grp + '</p>'; }
      const used = S.log.some((x) => x.id === t.id);
      h += '<button type="button" class="exp-btn" data-t="' + t.id + '" aria-pressed="' + used + '" style="min-height:40px;padding:8px 12px;margin-bottom:6px;width:100%"><b style="font-size:.88rem">' + t.label + '</b></button>';
    });
    $('shelf').innerHTML = h;
  }
  function notebook() {
    $('nbCount').textContent = '(' + S.log.length + ' tests)';
    $('notebook').innerHTML = S.log.length ? S.log.map((x) => { const t = SA.TESTS.find((y) => y.id === x.id); return '<div class="o"><b>' + esc(t.label) + '</b><br>' + x.items.map((i) => esc(i.t)).join('<br>') + '</div>'; }).join('') : '<p class="sub" style="margin:0">Nothing yet.</p>';
  }
  // which radical gave each observation (only used to choose how the bench animates it)
  function partsOf(id, r) {
    const tab = SA.OBS[id] || {};
    if (id === 'naoh' || id === 'nh3') return S.sample.cats.concat(S.sample.ans).filter((i) => tab[i]).map((i) => ({ ion: i, o: tab[i] }));
    return r.items.map((it) => ({ ion: Object.keys(tab).find((k) => tab[k] === it), o: it })).filter((p) => p.ion);
  }
  function run(id) {
    const t = SA.TESTS.find((x) => x.id === id), r = SA.observe(S.sample, id, Math.random);
    S.cur = { id, tube: r.tube, items: r.items, parts: partsOf(id, r) };
    S.plan = makePlan(id, S.cur.parts, r.tube);
    S.t0 = performance.now() / 1000 - (reduce ? S.plan.total : 0);
    if (!S.log.some((x) => x.id === id)) S.log.push({ id, items: r.items });
    $('tubeSub').textContent = t.label;
    $('current').innerHTML = '<div class="callout"><b>How:</b> ' + esc(t.how) + '<ol style="margin:6px 0 8px 20px;padding:0">' + S.plan.P.map((s) => '<li>' + esc(s.cap) + '</li>').join('') + '</ol><b>Observation:</b> ' + r.items.map((i) => esc(i.t)).join(' ') + '</div>';
    shelf(); notebook();
  }

  function chips() {
    const mk = (arr, name) => arr.map((x) => '<label><input type="checkbox" name="' + name + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>').join('');
    $('catChips').innerHTML = mk(SA.CATIONS, 'cat'); $('anChips').innerHTML = mk(SA.ANIONS, 'an');
    let r = '';
    SA.TESTS.forEach((t) => {
      const rows = Object.keys(SA.OBS[t.id]).map((ion) => '<tr><td>' + SA.sym[ion] + '</td><td style="text-align:left">' + esc(SA.OBS[t.id][ion].t) + '</td><td style="text-align:left">' + ((EQ[t.id] || {})[ion] || []).map(esc).join('<br>') + '</td></tr>').join('');
      r += '<h4 style="margin:12px 0 2px;font-size:.9rem">' + esc(t.label) + '</h4><table class="data-table"><tbody>' + rows + '</tbody></table>';
    });
    $('ref').innerHTML = r;
  }
  function submit(show) {
    const cats = [...document.querySelectorAll('#catChips input:checked')].map((i) => i.value), ans = [...document.querySelectorAll('#anChips input:checked')].map((i) => i.value);
    const truth = S.sample.cats.concat(S.sample.ans), got = cats.concat(ans);
    const right = got.filter((x) => truth.includes(x)), wrong = got.filter((x) => !truth.includes(x)), missed = truth.filter((x) => !got.includes(x));
    const sym = (a) => a.map((x) => SA.sym[x] + ' (' + SA.name[x] + ')').join(', ') || 'none';
    let h = '';
    if (!show) { if (!got.length) { $('result').innerHTML = '<div class="callout warn">Tick at least one radical first.</div>'; return; }
      h += '<div class="callout ' + (!wrong.length && !missed.length ? 'ok' : 'bad') + '">' + (!wrong.length && !missed.length ? 'Correct. All radicals identified in ' + S.log.length + ' tests.' : right.length + ' of ' + truth.length + ' radicals correct.') + '</div>';
      if (right.length) h += '<div class="callout ok"><b>Correct:</b> ' + sym(right) + '</div>';
      if (wrong.length) h += '<div class="callout bad"><b>Not present:</b> ' + sym(wrong) + '. Re-read the tests that made you think so.</div>';
      if (missed.length) h += '<div class="callout warn"><b>' + missed.length + ' radical' + (missed.length > 1 ? 's' : '') + ' still missing.</b> Try tests you have not used yet' + (S.n >= 3 ? ' (the flame test through cobalt glass can reveal potassium hidden by sodium)' : '') + '.</div>';
    }
    if (show || (!wrong.length && !missed.length)) {
      S.done = true;
      h += '<div class="callout"><b>The sample contained:</b> ' + sym(truth) + '.</div>';
      h += '<div class="work-lines">' + truth.map((ion) => {
        const tests = SA.TESTS.filter((t) => (SA.OBS[t.id] || {})[ion]).map((t) => t.label);
        const eqs = uniq([].concat(...SA.TESTS.map((t) => (EQ[t.id] || {})[ion] || [])));
        return '<b>' + SA.sym[ion] + '</b> is shown by: ' + tests.join('; ') + (eqs.length ? '<br>' + eqs.map(esc).join('<br>') : '');
      }).join('<br><br>') + '</div>';
    }
    $('result').innerHTML = h;
  }

  // background reading: how a full analysis would separate the cations into groups
  function groupNotes() {
    const box = document.querySelector('.note-box'); if (!box || $('groupNotes')) return;
    const td = (s) => '<td style="text-align:left;vertical-align:top">' + s + '</td>';
    const rows = [
      ['Zero', 'none: warm the original salt with NaOH', 'NH₄⁺', '$\\ce{NH3}$ gas (moist red litmus turns blue)'],
      ['I', 'dilute $\\ce{HCl}$', 'Pb²⁺, Ag⁺, Hg₂²⁺', 'white chlorides $\\ce{PbCl2}$, $\\ce{AgCl}$, $\\ce{Hg2Cl2}$'],
      ['II', '$\\ce{H2S}$ gas (or thioacetamide) in dilute $\\ce{HCl}$', 'Cu²⁺, Pb²⁺, Cd²⁺, Hg²⁺, Bi³⁺, As³⁺, Sb³⁺, Sn²⁺', 'sulfides: $\\ce{CuS}$ black, $\\ce{CdS}$ yellow, $\\ce{As2S3}$ yellow, $\\ce{Sb2S3}$ orange'],
      ['III', '$\\ce{NH4Cl}$ + $\\ce{NH4OH}$ (first boil off $\\ce{H2S}$ and oxidise $\\ce{Fe^2+}$ to $\\ce{Fe^3+}$ with a few drops of conc. $\\ce{HNO3}$)', 'Fe³⁺, Al³⁺, Cr³⁺', 'hydroxides: $\\ce{Fe(OH)3}$ reddish-brown, $\\ce{Al(OH)3}$ white gelatinous, $\\ce{Cr(OH)3}$ green'],
      ['IV', '$\\ce{H2S}$ in the ammoniacal solution', 'Zn²⁺, Mn²⁺, Ni²⁺, Co²⁺', '$\\ce{ZnS}$ white, $\\ce{MnS}$ buff, $\\ce{NiS}$ and $\\ce{CoS}$ black'],
      ['V', '$\\ce{(NH4)2CO3}$ with $\\ce{NH4Cl}$ + $\\ce{NH4OH}$', 'Ba²⁺, Sr²⁺, Ca²⁺', 'white carbonates $\\ce{BaCO3}$, $\\ce{SrCO3}$, $\\ce{CaCO3}$'],
      ['VI', '$\\ce{Na2HPO4}$ with $\\ce{NH4OH}$', 'Mg²⁺ (Na⁺ and K⁺ by the flame test)', 'white $\\ce{Mg(NH4)PO4}$'],
    ];
    const d = document.createElement('details'); d.id = 'groupNotes'; d.style.marginTop = '14px';
    d.innerHTML = '<summary class="lbl-sum">How a full analysis separates the cations into groups</summary>' +
      '<p class="sub">Each group reagent is added to the filtrate (or centrifugate) left by the group before it, and the precipitate is separated by filtration or in a centrifuge before the next reagent goes in.</p>' +
      '<div style="overflow:auto"><table class="data-table"><thead><tr><th style="text-align:left">Group</th><th style="text-align:left">Group reagent</th><th style="text-align:left">Cations</th><th style="text-align:left">Precipitated as</th></tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map(td).join('') + '</tr>').join('') + '</tbody></table></div>' +
      '<p class="sub">A precipitate appears only when the ionic product exceeds the solubility product, $Q = [\\ce{M^{n+}}][\\ce{X^-}]^{n} > K_{sp}$. In group II the acid pushes $\\ce{H2S <=> 2H+ + S^2-}$ to the left, so $[\\ce{S^2-}]$ is tiny and only the least soluble sulfides precipitate. In group III, $\\ce{NH4Cl}$ suppresses $\\ce{NH4OH <=> NH4+ + OH-}$ (common ion effect): $[\\ce{OH-}]$ is high enough for $\\ce{Fe(OH)3}$ and $\\ce{Al(OH)3}$ but not for $\\ce{Mg(OH)2}$ or the group IV hydroxides. In group IV the ammonia removes $\\ce{H+}$, $[\\ce{S^2-}]$ rises, and the more soluble sulfides come down.</p>';
    box.insertAdjacentElement('afterend', d);
  }

  // ------------------------------------------------------------ the procedure for each test, as a timed plan
  // A plan is a list of steps {cap, d (s), f(st, u, step)}. The bench state at time T is rebuilt every frame by
  // running the finished steps with u = 1 and the current one with its progress u, so the motion is time based.
  function makePlan(id, parts, tube) {
    const P = [], bottles = []; let T0 = 0;
    const step = (cap, d, f) => { P.push({ cap, d, t0: T0, f: f || (() => {}) }); T0 += d; };
    const has = (i) => parts.some((p) => p.ion === i), get = (i) => parts.find((p) => p.ion === i);
    const anyPpt = parts.some((p) => p.o.ppt);
    const sol = S.solCol || WATER;
    let init = (st) => { st.liq = 0.24; st.col0 = st.col1 = sol; };
    const dry = () => { init = (st) => { st.liq = 0; st.col0 = st.col1 = sol; }; };
    const bot = (k) => { if (!bottles.includes(k)) bottles.push(k); return bottles.indexOf(k); };
    const pose = (st, a, b, k) => { st.pA = a; st.pB = b; st.pk = k; };
    const decay = (st, s, tau) => Math.exp(-Math.max(0, st.T - s.t0 - s.d) / tau);
    const ppt = (st, key, col, amt) => { let p = st.ppt.find((x) => x.key === key); if (!p) { p = { key, col, col0: col, amt: 0, gone: 0 }; st.ppt.push(p); } p.amt = amt; return p; };
    const tint = (st, col, k) => { if (k <= 0) return; st.col0 = C.mix(st.col0, st.col1, st.cf); st.col1 = col; st.cf = k; };
    const fume = (st, col, a) => { if (a > 0.01) st.fumes.push({ col, a }); };
    const react = (st, k) => parts.forEach((p) => { if (p.o.ppt) ppt(st, p.ion, p.o.ppt, k * (/slight/i.test(p.o.t) ? 0.35 : 1)); });
    const liqOf = () => { const l = parts.filter((p) => p.o.liq).map((p) => p.o.liq); return l.length ? avg(l) : null; };
    const solve = (p) => (/sparingly/.test(p.o.t) ? 0.3 : /insoluble/.test(p.o.t) ? 0 : /soluble|dissolves/.test(p.o.t) ? 1 : 0);

    const spatula = (cap, cu) => step(cap || 'Put a little of the solid salt (a spatula tip) in a clean, dry test tube', 1.2, (st, u) => {
      st.spat = u < 1 ? { u, cu: !!cu } : null;
      if (cu) st.cu = Math.max(st.cu, ease(span(u, 0.45, 0.8))); else st.solid = Math.max(st.solid, ease(span(u, 0.45, 0.8)));
    });
    const drops = (k, n, dv, eff, cap) => { const bi = bot(k); step(cap || ('Add ' + RG[k][2] + ' a drop at a time'), 0.8 + n * 0.3, (st, u, s) => {
      const a = 0.2, b = 0.84, fd = Math.min(0.1, ((b - a) / n) * 0.7);
      let landed = 0, fall = -1, sq = 0;
      for (let i = 0; i < n; i++) { const t = a + ((i + 0.25) * (b - a)) / n; if (u >= t + fd) landed++; else if (u >= t) fall = (u - t) / fd; sq = Math.max(sq, 1 - Math.abs(u - t) / 0.04); }
      const kk = landed / n;
      st.dropper = u < 1 ? { bi, go: u < a ? ease(u / a) : 1 - ease(span(u, b + 0.02, 1)), sq, fall } : null;
      st.liq += dv * kk; st.mix = lerp(st.mix, 0.15, kk);
      if (eff) eff(st, kk, s);
    }); };
    const shake = (cap, d, eff, o) => { o = o || {}; step(cap || 'Shake the tube gently from side to side to mix', d || 1.4, (st, u, s) => {
      const p0 = st.pB;
      if (u < 0.82 || o.stay) pose(st, p0, 'lift', ease(span(u, 0, 0.18))); else pose(st, 'lift', p0, ease(span(u, 0.82, 1)));
      const k = span(u, 0.18, 0.82);
      st.shake = Math.sin(Math.PI * k) * (o.hard ? 1.35 : 1);
      st.mix = lerp(st.mix, 1, ease(span(k, 0, 0.6)));
      st.settle *= 1 - ease(span(k, 0, 0.3));
      if (o.stopper) st.stopper = u < 0.97 ? 1 : 0;
      if (eff) eff(st, k, s);
    }); };
    const settle = (cap, d, eff) => step(cap || (anyPpt ? 'Stand the tube in the rack and let the precipitate settle' : 'Stand the tube in the rack and look'), d || 1.6, (st, u, s) => { st.settle = lerp(st.settle, 1, ease(u)); if (eff) eff(st, u, s); });
    const heat = (cap, d, eff, gentle) => step(cap, d || 2.6, (st, u, s) => {
      pose(st, st.pB, 'heat', ease(span(u, 0, 0.28)));
      st.holder = 1; st.cork = 0; if (st.lime) st.lime.bub = 0; st.burner = Math.max(st.burner, ease(span(u, 0, 0.2)));
      const k = span(u, 0.3, 1);
      st.boil = st.liq > 0.1 ? ease(k) * (gentle ? 0.45 : 1) : 0;
      if (eff) eff(st, k, s);
    });
    const paper = (cap, kind, yes, d) => step(cap, d || 2.4, (st, u) => { st.paper = { kind, in: ease(span(u, 0, 0.25)), k: yes ? ease(span(u, 0.35, 0.85)) : 0 }; });
    const rod = (cap, lab, yes, d) => step(cap, d || 2.2, (st, u) => {
      if (st.paper) st.paper.in = Math.min(st.paper.in, 1 - ease(span(u, 0, 0.2)));
      st.rod = { lab, in: ease(span(u, 0.1, 0.35)), k: yes ? ease(span(u, 0.4, 0.8)) : 0 };
    });

    switch (id) {
      case 'look':
        dry();
        spatula('Put a little of the salt in a clean test tube');
        step('Add about 2 mL of distilled water from the wash bottle', 1.6, (st, u) => { st.wash = u < 1 ? u : null; st.liq = 0.24 * ease(span(u, 0.15, 0.85)); st.col0 = WATER; st.col1 = sol; st.cf = 0.25 * span(u, 0.3, 1); st.mix = 0.2; });
        shake('Shake the tube from side to side until the salt dissolves', 2.2, (st, k) => { st.solid = 1 - ease(k); st.cf = lerp(0.25, 1, ease(k)); }, { stay: true });
        step('Hold the tube against a white background and look at the colour', 1.6, (st, u) => { st.card = ease(u); });
        break;
      case 'flame': case 'flameCo': {
        const co = id === 'flameCo';
        init = (st) => { st.liq = 0; st.flameTest = { co }; };
        const wire = (st, a, b, k) => { st.wA = a; st.wB = b; st.wk = k; };
        step('Light the Bunsen burner and open the air hole fully: a non-luminous blue flame', 1.1, (st, u) => { st.burner = ease(u); });
        step('Clean the nichrome wire loop: dip it in conc. HCl', 1.1, (st, u) => { st.burner = 1; wire(st, 'rest', 'hcl', ease(u)); });
        step('Hold the loop in the flame until it no longer colours the flame', 1.4, (st, u) => { wire(st, 'hcl', 'flame', ease(span(u, 0, 0.45))); st.glow = ease(span(u, 0.4, 0.8)); });
        step('Dip the loop in conc. HCl again, then touch it to the salt so a little paste sticks to it', 1.9, (st, u) => {
          if (u < 0.45) wire(st, 'flame', 'hcl', ease(u / 0.45)); else wire(st, 'hcl', 'salt', ease(span(u, 0.55, 1)));
          st.glow = 1 - ease(span(u, 0, 0.3)); st.loaded = u > 0.92 ? 1 : 0;
        });
        step('Hold the loop in the outer, hottest part of the flame, just above the blue inner cone' + (co ? ', and look at it through two layers of blue cobalt glass' : ''), 2.6, (st, u, s) => {
          wire(st, 'salt', 'flame', ease(span(u, 0, 0.4))); st.loaded = 1; st.glow = ease(span(u, 0.35, 0.6));
          if (co) st.cobalt = ease(span(u, 0, 0.35));
          const tin = s.t0 + s.d * 0.4;
          st.emit = parts.filter((p) => p.o.fume).map((p) => ({ col: p.o.fume, k: ease(span(u, 0.38, 0.6)) * (p.ion === 'K' ? Math.max(0.15, Math.exp(-Math.max(0, st.T - tin - 0.8) / 2.2)) : 1) }));
        });
        break;
      }
      case 'dilHCl': {
        dry(); const co3 = has('CO3'), s2 = has('S');
        if (co3) { const i0 = init; init = (st) => { i0(st); st.lime = { milk: 0, bub: 0 }; }; }
        spatula();
        drops('hcl', 6, 0.12, (st, k, s) => {
          st.solid = Math.max(0, 1 - 0.7 * k);
          if (co3) st.bub = Math.max(st.bub, ease(span(k, 0, 0.35)) * decay(st, s, 5));
          else if (s2) st.bub = Math.max(st.bub, 0.3 * k * decay(st, s, 4));
        });
        if (co3) step('Quickly fit a cork with a delivery tube and bubble the gas through lime water', 3.2, (st, u) => {
          st.cork = u > 0.08 ? 1 : 0; st.lime.bub = st.cork * (u < 1 ? Math.max(0.4, st.bub) : st.bub); st.lime.milk = ease(span(u, 0.25, 0.95));
        });
        if (s2 || !co3) heat('Warm gently, holding the tube in a test-tube holder with the mouth pointing away from you', 2.2, (st, k) => { if (s2) { st.bub = Math.max(st.bub, 0.45 * k); fume(st, null, 0.4 * k); } }, true);
        if (s2) paper('Hold a strip of filter paper moistened with lead acetate solution at the mouth', 'pbac', true);
        break;
      }
      case 'concH2SO4':
        dry(); spatula();
        drops('h2so4c', 4, 0.06, (st, k) => { if (has('CO3')) st.bub = Math.max(st.bub, k); if (has('Cl')) fume(st, '#eeeeee', 0.3 * k); }, 'Add 3 or 4 drops of conc. H₂SO₄ (corrosive: add it slowly)');
        heat('Warm gently in a test-tube holder, mouth pointing away from you and your neighbours', 2.8, (st, k) => parts.forEach((p) => {
          if (p.ion === 'Br' || p.ion === 'I') { st.vap = { col: p.o.fume, a: 0.6 * k }; fume(st, p.o.fume, 0.85 * k); if (p.ion === 'I') st.dep = { col: '#2b2233', k }; }
          else if (p.ion === 'Cl') fume(st, '#eeeeee', 0.65 * k);
          else if (p.ion === 'CO3') { st.bub = Math.max(st.bub, 0.6); fume(st, null, 0.3 * k); }
          else if (p.ion === 'S') { fume(st, null, 0.45 * k); st.dep = { col: '#f0dc5a', k }; }
          else fume(st, null, 0.5 * k);
        }), true);
        if (has('Cl')) rod('Bring a glass rod dipped in NH₃ solution near the mouth', 'NH₃', true);
        break;
      case 'cu': {
        dry(); spatula();
        spatula('Add a few copper turnings', true);
        drops('h2so4c', 4, 0.07, null, 'Add a few drops of conc. H₂SO₄');
        const n = get('NO3');
        heat('Heat the tube in a test-tube holder, mouth pointing away from you', 3.0, (st, k) => { if (n) { fume(st, n.o.fume, 0.95 * k); st.vap = { col: '#9a5a26', a: 0.5 * k }; tint(st, n.o.liq, ease(k)); } });
        break;
      }
      case 'bacl2':
        drops('bacl2', 5, 0.08, (st, k) => react(st, k));
        shake();
        drops('hcl', 5, 0.07, (st, k, s) => parts.forEach((p) => { const x = st.ppt.find((y) => y.key === p.ion); if (x && solve(p)) { x.gone = ease(k); st.bub = Math.max(st.bub, ease(span(k, 0, 0.3)) * 0.8 * decay(st, s, 2.5)); } }), 'Now add dilute HCl dropwise');
        shake(); settle();
        break;
      case 'agno3':
        drops('hno3', 4, 0.06, (st, k, s) => { if (has('CO3')) st.bub = Math.max(st.bub, ease(span(k, 0, 0.3)) * decay(st, s, 3)); }, 'Acidify the solution with a few drops of dilute HNO₃');
        drops('agno3', 5, 0.07, (st, k) => react(st, k));
        shake(); settle();
        drops('nh3', 6, 0.1, null, 'Add dilute NH₃ solution to the precipitate');
        shake('Shake and look at the precipitate again', 1.6, (st, k) => parts.forEach((p) => { const x = st.ppt.find((y) => y.key === p.ion); if (x) x.gone = solve(p) * ease(k); }));
        settle();
        break;
      case 'brown': {
        drops('feso4', 6, 0.1, (st, k) => tint(st, C.mix(sol, RG.feso4[1], 0.5), k), 'Add about 2 mL of freshly prepared FeSO₄ solution');
        shake(null, 1.1);
        const bi = bot('h2so4c'), ring = get('NO3');
        step('Hold the tube at an angle and run conc. H₂SO₄ slowly down the inside wall: it sinks and forms a separate lower layer', 3.6, (st, u) => {
          if (u < 0.18) pose(st, 'rack', 'tilt', ease(u / 0.18)); else if (u > 0.84) pose(st, 'tilt', 'rack', ease(span(u, 0.84, 1))); else pose(st, 'tilt', 'tilt', 1);
          const k = ease(span(u, 0.24, 0.8));
          st.pour = u > 0.2 && u < 0.84 ? { bi, k: span(u, 0.2, 0.84) } : null;
          st.lower = { len: 0.15 * k, col: '#eceee6' }; st.liq += 0.15 * k;
        });
        step('Keep the tube still and watch the junction of the two layers', 2.6, (st, u) => { if (ring) { st.ring = ease(u); st.ringCol = ring.o.ring; } });
        break;
      }
      case 'cl2': {
        const lay = tube.layer;
        drops('chcl3', 5, 0.1, (st, k) => { st.lower = { len: 0.1 * k, col: '#eef1f4' }; }, 'Add about 1 mL of CHCl₃ (it is denser than water and sinks)');
        drops('cl2', 6, 0.09, (st, k) => { if (lay) tint(st, C.mix(sol, '#d9a64a', 0.6), k); else tint(st, C.mix(sol, RG.cl2[1], 0.4), k); }, 'Add chlorine water dropwise');
        shake('Close the tube with a cork and shake it vigorously', 1.8, (st, k) => { st.emul = Math.sin(Math.PI * k); if (lay) st.lower.col = C.mix('#eef1f4', lay, ease(k)); }, { hard: true, stopper: true });
        step('Stand the tube in the rack and let the two layers separate', 2.0, (st, u) => { st.emul = 0.6 * (1 - ease(span(u, 0, 0.6))); if (lay) tint(st, C.mix(sol, '#efe6b0', 0.3), ease(u)); });
        break;
      }
      case 'naoh': case 'nh3': {
        const nm = id === 'naoh' ? 'NaOH solution' : 'NH₃ solution';
        const ex = (p) => /dissolves in excess/.test(p.o.t);
        const solTo = () => { const l = parts.filter(ex).map((p) => p.o.liq || (/deep-blue solution/.test(p.o.t) ? '#2b4fd1' : /to a blue solution/.test(p.o.t) ? '#7d86e4' : /brownish-pink/.test(p.o.t) ? '#c99a86' : null)).filter(Boolean); return l.length ? avg(l) : null; };
        drops(id, 3, 0.05, (st, k) => react(st, k), 'Add ' + nm + ' a drop at a time');
        shake(null, 1.2);
        drops(id, 8, 0.15, null, 'Now add ' + nm + ' in excess');
        shake('Shake well and look again', 1.7, (st, k) => { parts.forEach((p) => { const x = st.ppt.find((y) => y.key === p.ion); if (x && ex(p)) x.gone = ease(k); }); const c = solTo(); if (c) tint(st, c, ease(k)); });
        settle('Let the tube stand in the rack, open to the air, for a while', 2.6, (st, u) => parts.forEach((p) => {
          const x = st.ppt.find((y) => y.key === p.ion); if (!x) return;
          if (/turns brown/.test(p.o.t)) x.col = C.mix(x.col0, '#7b4a26', 0.75 * ease(u));
          if (/turns pink/.test(p.o.t)) x.col = C.mix(x.col0, '#e38aa8', 0.8 * ease(u));
        }));
        break;
      }
      case 'naohw':
        dry(); spatula();
        drops('naoh', 6, 0.14, null, 'Add about 2 mL of NaOH solution');
        heat('Warm the mixture in a test-tube holder, mouth pointing away from you', 2.4, (st, k) => { if (has('NH4')) fume(st, null, 0.4 * k); });
        paper('Hold a strip of moist red litmus paper at the mouth (it must not touch the glass)', 'litmus', has('NH4'));
        if (has('NH4')) rod('Bring a glass rod dipped in conc. HCl near the mouth', 'HCl', true);
        break;
      case 'k2cro4':
        drops('acoh', 3, 0.05, null, 'Acidify with a few drops of dilute acetic acid');
        drops('k2cro4', 4, 0.06, (st, k) => { tint(st, C.mix(sol, '#f3e27a', 0.45), k); react(st, k); });
        shake(); settle();
        break;
      case 'dmg':
        drops('nh3', 3, 0.05, null, 'Make the solution alkaline with a few drops of NH₃ solution');
        drops('dmg', 4, 0.06, (st, k) => { react(st, k); const c = liqOf(); if (c) tint(st, c, k); });
        shake(); settle();
        break;
      default: {
        const key = id === 'h2so4' ? 'h2so4' : id;
        drops(key, 4, 0.06, (st, k) => { const c = liqOf(); if (c) tint(st, c, k); else if (id === 'k3' || id === 'k4') tint(st, C.mix(sol, RG[key][1], 0.3), k); react(st, k); });
        shake();
        if (anyPpt || id !== 'kscn') settle();
      }
    }
    return { P, total: T0, init, bottles };
  }

  function base() {
    return { T: 0, liq: 0, col0: WATER, col1: WATER, cf: 1, mix: 1, solid: 0, cu: 0, ppt: [], settle: 0, lower: null, ring: 0, ringCol: '#8a4b1d', bub: 0, boil: 0, vap: null, fumes: [], dep: null,
      pA: 'rack', pB: 'rack', pk: 1, shake: 0, holder: 0, burner: 0, dropper: null, pour: null, paper: null, rod: null, cork: 0, stopper: 0, lime: null, spat: null, wash: null, card: 0, emul: 0,
      wA: 'rest', wB: 'rest', wk: 1, glow: 0, loaded: 0, emit: [], cobalt: 0, flameTest: null, step: -1 };
  }
  function stateAt(plan, T) {
    const st = base(); st.T = T; plan.init(st);
    let t = 0; st.step = plan.P.length;
    for (let i = 0; i < plan.P.length; i++) {
      const s = plan.P[i];
      if (T >= t + s.d) { s.f(st, 1, s); t += s.d; continue; }
      s.f(st, Math.max(0, (T - t) / s.d), s); st.step = i; break;
    }
    return st;
  }

  // ------------------------------------------------------------ bench geometry (everything scales with w, h)
  function lay(w, h) {
    const yb = h * 0.9, Lt = Math.min(h * 0.4, w * (w < 560 ? 0.24 : 0.3)), tw = Math.max(9, Lt * 0.16), sp = tw * 2.1;
    const rx = Math.max(w * 0.19, sp * 2.2 + w * 0.03), floor = yb - h * 0.025;
    const bw = Math.max(7, Lt * 0.085), bh = Lt * 0.62, fh = Lt * 0.5;
    const bx = Math.min(w * 0.76, w - Lt * 0.92 - tw * 1.5 - 4), by = yb - bh;
    const slot = (i) => rx + (i - 1.5) * sp, rackR = slot(3) + sp * 0.7;
    return { w, h, yb, Lt, tw, sp, rx, floor, bw, bh, fh, bx, by, slot, rackR, fs: Math.max(9, Math.min(12.5, w * 0.0145)) };
  }
  function poseOf(Y, k) {
    if (k === 'lift') return { x: Y.rackR + (Y.bx - Y.rackR) * 0.24, y: Y.floor - Y.Lt - Y.h * 0.2, a: 0 };
    if (k === 'tilt') return { x: Y.rackR + (Y.bx - Y.rackR) * 0.45, y: Y.floor - Y.Lt - Y.h * 0.2, a: 0.5 };
    if (k === 'heat') { const a = 0.7, bx = Y.bx, by = Y.by - Y.fh * 0.42; return { x: bx + Y.Lt * Math.sin(a), y: by - Y.Lt * Math.cos(a), a }; }
    return { x: Y.slot(3), y: Y.floor - Y.Lt, a: 0 };
  }
  function tubePose(Y, st, t) {
    const A = poseOf(Y, st.pA), B = poseOf(Y, st.pB), k = st.pk;
    const up = A.y > B.y, kx = ease(span(k, up ? 0.3 : 0, up ? 1 : 0.7)), ky = ease(span(k, up ? 0 : 0.3, up ? 0.7 : 1));
    const P = { x: lerp(A.x, B.x, kx), y: lerp(A.y, B.y, ky) - (st.pA !== st.pB ? Math.sin(Math.PI * k) * Y.h * 0.04 : 0), a: lerp(A.a, B.a, kx) };
    if (st.shake) { const s = Math.sin(t * 6.283 * 3.2); P.a += st.shake * 0.3 * s; P.x += st.shake * Y.tw * 0.25 * s; }
    if (st.holder && st.pB === 'heat' && k > 0.99) { P.a += 0.035 * Math.sin(t * 2.3); P.x += Math.sin(t * 1.7) * Y.tw * 0.12; }
    return P;
  }

  // ------------------------------------------------------------ drawing
  const LT = () => TH.light;
  function tubePath(Y) { const r = Y.tw / 2, Lt = Y.Lt; g.beginPath(); g.moveTo(-r, -1); g.lineTo(-r, Lt - r); g.arc(0, Lt - r, r, Math.PI, 0, true); g.lineTo(r, -1); }
  // a test tube with its mouth at P (x, y), tilted by P.a; contents drawn with level surfaces in world space
  function drawTube(Y, P, st, t, opt) {
    opt = opt || {};
    const r = Y.tw / 2, Lt = Y.Lt, sa = Math.sin(P.a), ca = Math.cos(P.a);
    const ax = (s) => [P.x - s * sa, P.y + s * ca];
    const liqL = Math.max(0, st.liq) * Lt;
    const slosh = st.shake ? st.shake * 0.28 * Math.sin(t * 6.283 * 3.2 - 1.3) : 0;
    const below = (pt, ang, style) => { g.save(); g.translate(pt[0], pt[1]); g.rotate(ang); g.fillStyle = style; g.fillRect(-3 * Lt, 0, 6 * Lt, 3 * Lt); g.restore(); };
    let A = null;
    g.save(); g.translate(P.x, P.y); g.rotate(P.a); tubePath(Y); g.closePath();
    g.fillStyle = TH.tint(0.05); g.fill(); g.clip(); g.rotate(-P.a); g.translate(-P.x, -P.y);
    if (st.vap && st.vap.a > 0.01) {   /* coloured vapour filling the tube above the liquid */
      const B0 = ax(Lt - liqL), vg = g.createLinearGradient(0, B0[1], 0, P.y - r);
      vg.addColorStop(0, rgba(st.vap.col, st.vap.a)); vg.addColorStop(1, rgba(st.vap.col, st.vap.a * 0.35));
      g.fillStyle = vg; g.fillRect(P.x - Lt * 1.5, P.y - Lt * 1.5, Lt * 3, Lt * 3);
    }
    if (liqL > 0.5) {
      A = ax(Lt - liqL);
      const depth = liqL * Math.abs(ca) + r;
      const top = C.mix(st.col0, st.col1, st.cf), bot = C.mix(st.col0, st.col1, st.cf * st.mix);
      const gr = g.createLinearGradient(0, 0, 0, depth); gr.addColorStop(0, rgba(top, 0.88)); gr.addColorStop(1, rgba(bot, 0.88));
      below(A, slosh, gr);
      if (st.lower && st.lower.len > 0.002) {
        const Bp = ax(Lt - st.lower.len * Lt);
        below(Bp, slosh * 0.4, rgba(st.lower.col, 0.92));
        g.save(); g.translate(Bp[0], Bp[1]); g.rotate(slosh * 0.4); g.strokeStyle = TH.pick('rgba(255,255,255,.35)', 'rgba(60,60,90,.3)'); g.lineWidth = 1; g.beginPath(); g.moveTo(-2 * r, 0); g.lineTo(2 * r, 0); g.stroke();
        if (st.ring > 0.01) {
          const bh = r * 0.5, rg = g.createLinearGradient(0, -bh, 0, bh);
          rg.addColorStop(0, rgba(st.ringCol, 0)); rg.addColorStop(0.5, rgba(st.ringCol, 0.95 * st.ring)); rg.addColorStop(1, rgba(st.ringCol, 0));
          g.fillStyle = rg; g.fillRect(-2 * Lt, -bh, 4 * Lt, 2 * bh);
        }
        g.restore();
        if (st.emul > 0.02) for (let i = 0; i < 22; i++) {   /* shaken layers: droplets of the lower liquid through the upper one */
          const f = rnd(i, 11), s = Lt - liqL + f * (liqL - st.lower.len * Lt), pt = ax(s), off = (rnd(i, 12) - 0.5) * 1.5 * r;
          g.fillStyle = rgba(st.lower.col, 0.9 * st.emul); g.beginPath(); g.arc(pt[0] + off * ca + Math.sin(t * 9 + i) * 1.5, pt[1] + off * sa, r * (0.15 + 0.15 * rnd(i, 13)), 0, 6.283); g.fill();
        }
      }
      const live = st.ppt.filter((p) => p.amt * (1 - p.gone) > 0.01), tot = live.reduce((a, p) => a + p.amt * (1 - p.gone), 0);
      if (tot > 0.01) {
        const pc = live.length > 1 ? live.reduce((c, p, i) => (i ? C.mix(c, p.col, (p.amt * (1 - p.gone)) / tot) : p.col), null) : live[0].col;
        const sus = 1 - st.settle, aTop = Math.min(0.85, 0.72 * Math.min(1, tot)) * sus;
        if (aTop > 0.01) { const tg = g.createLinearGradient(0, 0, 0, depth); tg.addColorStop(0, rgba(pc, aTop)); tg.addColorStop(1, rgba(pc, aTop * (0.15 + 0.85 * st.mix))); below(A, slosh, tg); }
        const hp = Math.min(liqL * 0.6, Lt * 0.085 * Math.min(1.2, tot) * st.settle);
        if (hp > 0.5) {
          const D = ax(Lt - hp); below(D, 0, rgba(pc, 0.96));
          g.save(); g.translate(D[0], D[1]); g.strokeStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(-2 * r, 0); g.lineTo(2 * r, 0); g.stroke(); g.restore();
        }
        const N = Math.min(48, Math.round(40 * tot * sus));
        for (let i = 0; i < N; i++) {
          const p = live[i % live.length], f0 = rnd(i, 2) * (0.22 + 0.78 * st.mix), f = clamp01(f0 + 0.04 * Math.sin(t * 0.9 + i));
          const pt = ax(Lt - liqL + (0.04 + 0.92 * f) * liqL), off = (rnd(i, 1) - 0.5) * 1.5 * r;
          g.fillStyle = rgba(p.col, 0.95); g.beginPath(); g.arc(pt[0] + off * ca, pt[1] + off * sa, Math.max(0.9, r * 0.12) * (0.7 + 0.6 * rnd(i, 3)), 0, 6.283); g.fill();
          if (C.hex2rgb(p.col).reduce((a, v) => a + v, 0) > 600) { g.strokeStyle = 'rgba(60,70,90,.35)'; g.lineWidth = 0.6; g.stroke(); g.lineWidth = 1; }
        }
      }
      if (st.pour) {   /* conc. acid running down the lower inside wall */
        g.save(); g.translate(P.x, P.y); g.rotate(P.a); g.strokeStyle = rgba('#e9ece4', 0.95); g.lineWidth = Math.max(1.2, r * 0.22);
        g.beginPath(); g.moveTo(r * 0.72, r * 0.6); g.lineTo(r * 0.78, Lt - liqL + 2); g.stroke(); g.restore();
      }
      g.save(); g.translate(A[0], A[1]); g.rotate(slosh); g.strokeStyle = TH.pick('rgba(255,255,255,.45)', 'rgba(50,60,90,.35)'); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2 * r, 0.5); g.lineTo(2 * r, 0.5); g.stroke(); g.restore();
    }
    if (st.solid > 0.01) {   /* crystals of the salt at the bottom */
      const sc = S.solCol && S.solCol !== WATER ? S.solCol : '#f3f2ec';
      for (let i = 0; i < Math.round(16 * st.solid); i++) {
        const pt = ax(Lt - r * 0.3 - rnd(i, 5) * r * 0.9), off = (rnd(i, 6) - 0.5) * r * 1.3;
        g.save(); g.translate(pt[0] + off * ca, pt[1] + off * sa); g.rotate(rnd(i, 7) * 3); g.fillStyle = sc; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.6;
        g.fillRect(-r * 0.15, -r * 0.15, r * 0.3, r * 0.3); g.strokeRect(-r * 0.15, -r * 0.15, r * 0.3, r * 0.3); g.restore();
      }
    }
    if (st.cu > 0.01) for (let i = 0; i < Math.round(5 * st.cu); i++) {   /* copper turnings */
      const pt = ax(Lt - r * 0.5 - rnd(i, 8) * r * 0.8), off = (rnd(i, 9) - 0.5) * r;
      g.strokeStyle = '#c8743c'; g.lineWidth = Math.max(1.2, r * 0.18); g.beginPath(); g.arc(pt[0] + off * ca, pt[1] + off * sa, r * 0.25, rnd(i, 4) * 6, rnd(i, 4) * 6 + 3.6); g.stroke(); g.lineWidth = 1;
    }
    if (st.dep && st.dep.k > 0.01) for (let i = 0; i < 16; i++) {   /* deposit on the wall (sulfur or iodine) */
      const pt = ax(Lt * (0.45 + rnd(i, 14) * 0.45)), off = (i % 2 ? 1 : -1) * r * 0.82;
      g.fillStyle = rgba(st.dep.col, 0.9 * st.dep.k); g.beginPath(); g.arc(pt[0] + off * ca, pt[1] + off * sa, Math.max(0.8, r * 0.12), 0, 6.283); g.fill();
    }
    const rate = Math.max(st.bub, st.boil * 0.9);
    if (A && rate > 0.02) {   /* gas bubbles rising to the surface */
      const n = Math.round(4 + 18 * rate);
      for (let i = 0; i < n; i++) {
        const p = (t * (0.8 + rnd(i, 15) * 0.9) * (1 + st.boil) + rnd(i, 16)) % 1;
        const b0 = ax(Lt - r * 0.6 - rnd(i, 17) * Math.min(liqL * 0.5, r * 2)), off = (rnd(i, 18) - 0.5) * r * 1.2;
        const x0 = b0[0] + off * ca, y0 = b0[1] + off * sa, y = lerp(y0, A[1] + 2, p);
        if (y < A[1]) continue;
        g.fillStyle = 'rgba(255,255,255,.25)'; g.strokeStyle = TH.pick('rgba(255,255,255,.8)', 'rgba(70,90,120,.55)'); g.lineWidth = 0.8;
        g.beginPath(); g.arc(x0 + Math.sin(p * 9 + i) * 1.2, y, (1 + rnd(i, 19) * 1.5) * (1 + st.boil * 0.5) * (0.6 + 0.6 * p), 0, 6.283); g.fill(); g.stroke();
      }
      if (st.bub > 0.45) for (let i = 0; i < 7; i++) { g.strokeStyle = TH.pick('rgba(255,255,255,.7)', 'rgba(70,90,120,.5)'); g.beginPath(); g.arc(A[0] + (i / 6 - 0.5) * r * 1.7, A[1] - 1, 1.3 + rnd(i, 20) * 1.4 * st.bub, 0, 6.283); g.stroke(); }
      g.lineWidth = 1;
    }
    g.restore();
    // glass outline, lip, highlight, cork
    g.save(); g.translate(P.x, P.y); g.rotate(P.a);
    g.strokeStyle = opt.onWhite ? 'rgba(52,42,84,.75)' : TH.line(0.7); g.lineWidth = 1.5; tubePath(Y); g.stroke();
    g.beginPath(); g.moveTo(-r - 2.2, -1.5); g.lineTo(-r, 1.5); g.moveTo(r + 2.2, -1.5); g.lineTo(r, 1.5); g.stroke();
    g.strokeStyle = TH.hi(LT() ? 0.8 : 0.22); g.lineWidth = Math.max(1, r * 0.22); g.beginPath(); g.moveTo(-r * 0.5, Lt * 0.08); g.lineTo(-r * 0.5, Lt * 0.78); g.stroke();
    if (st.cork || st.stopper || opt.cork) {
      g.fillStyle = '#a8754a'; g.beginPath(); g.moveTo(-r * 1.2, -r * 0.9); g.lineTo(r * 1.2, -r * 0.9); g.lineTo(r * 0.92, r * 0.9); g.lineTo(-r * 0.92, r * 0.9); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(60,35,20,.6)'; g.lineWidth = 1; g.stroke();
    }
    g.restore(); g.lineWidth = 1;
    return { A, ax };
  }

  function drawRack(Y, part) {
    const L0 = Y.slot(0) - Y.sp * 0.7, R0 = Y.rackR, top = Y.floor - Y.Lt * 0.58, ph = Math.max(6, Y.h * 0.035);
    const wood = TH.pick('#8a5c38', '#c79a68'), dark = TH.pick('#5e3d24', '#a07448');
    if (part === 'back') {
      g.fillStyle = dark; g.fillRect(L0, top, Y.tw * 0.5, Y.yb - top); g.fillRect(R0 - Y.tw * 0.5, top, Y.tw * 0.5, Y.yb - top);
      g.fillRect(L0, top - ph * 0.45, R0 - L0, ph * 0.45);
      g.fillStyle = wood; g.fillRect(L0, Y.floor, R0 - L0, Y.yb - Y.floor);
    } else {
      g.fillStyle = wood; g.fillRect(L0, top, R0 - L0, ph);
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.strokeRect(L0, top, R0 - L0, ph);
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.moveTo(L0 + 4, top + ph * 0.55); g.lineTo(R0 - 4, top + ph * 0.6); g.stroke();
    }
  }
  function drawBurner(Y, on) {
    const x = Y.bx, bw = Y.bw, yb = Y.yb, cy = yb - Y.h * 0.03 - Y.Lt * 0.12, ch = Y.Lt * 0.08;
    g.fillStyle = TH.pick('#4b4f5c', '#8f95a1'); g.beginPath(); g.moveTo(x - bw * 2.3, yb); g.lineTo(x - bw * 1.6, yb - Y.h * 0.03); g.lineTo(x + bw * 1.6, yb - Y.h * 0.03); g.lineTo(x + bw * 2.3, yb); g.closePath(); g.fill();
    g.strokeStyle = TH.pick('#b0563a', '#c0603e'); g.lineWidth = Math.max(3, bw * 0.45); g.beginPath(); g.moveTo(x + bw * 1.2, yb - Y.h * 0.02); g.quadraticCurveTo(x + bw * 4, yb - Y.h * 0.01, Y.w + 4, yb - Y.h * 0.006); g.stroke(); g.lineWidth = 1;
    const lg = g.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0); lg.addColorStop(0, TH.pick('#5d6270', '#7d8390')); lg.addColorStop(0.4, TH.pick('#9aa0ad', '#c4c9d2')); lg.addColorStop(1, TH.pick('#4b505c', '#737985'));
    g.fillStyle = lg; g.fillRect(x - bw / 2, Y.by, bw, yb - Y.h * 0.03 - Y.by);
    g.fillStyle = TH.pick('#3c404b', '#6c7280'); g.fillRect(x - bw * 0.72, cy, bw * 1.44, ch);
    g.fillStyle = '#121218'; g.fillRect(x - bw * (on > 0.5 ? 0.25 : 0.08), cy + ch * 0.25, bw * (on > 0.5 ? 0.5 : 0.16), ch * 0.5);   /* air hole: open for a non-luminous flame */
  }
  function drawFlame(Y, on, t) {
    if (on < 0.02) return;
    const x = Y.bx, by = Y.by, bw = Y.bw, fh = Y.fh * (0.85 + 0.15 * on) * (1 + 0.035 * Math.sin(t * 23) + 0.025 * Math.sin(t * 37)), fw = bw * 0.62, sway = Math.sin(t * 3) * bw * 0.15;
    const og = g.createLinearGradient(0, by, 0, by - fh);
    og.addColorStop(0, LT() ? 'rgba(40,90,230,' + (0.5 * on) + ')' : 'rgba(120,150,255,' + (0.5 * on) + ')'); og.addColorStop(1, LT() ? 'rgba(110,70,220,0.04)' : 'rgba(170,120,255,0.04)');
    g.fillStyle = og; g.beginPath(); g.moveTo(x - fw, by);
    g.bezierCurveTo(x - fw * 1.6, by - fh * 0.35, x - fw * 0.5, by - fh * 0.8, x + sway, by - fh);
    g.bezierCurveTo(x + fw * 0.5, by - fh * 0.8, x + fw * 1.6, by - fh * 0.35, x + fw, by); g.closePath(); g.fill();
    const ih = fh * 0.34; g.fillStyle = LT() ? 'rgba(20,110,240,' + (0.8 * on) + ')' : 'rgba(90,180,255,' + (0.85 * on) + ')';
    g.beginPath(); g.moveTo(x - fw * 0.72, by); g.quadraticCurveTo(x - fw * 0.6, by - ih * 0.7, x + sway * 0.3, by - ih); g.quadraticCurveTo(x + fw * 0.6, by - ih * 0.7, x + fw * 0.72, by); g.closePath(); g.fill();
  }
  function drawHolder(Y, P) {
    const sa = Math.sin(P.a), ca = Math.cos(P.a), r = Y.tw / 2, s = Y.Lt * 0.2, cx = P.x - s * sa, cy = P.y + s * ca, len = Y.Lt * 0.45;
    g.save(); g.translate(P.x, P.y); g.rotate(P.a); g.strokeStyle = TH.metal; g.lineWidth = 1.6; g.strokeRect(-r - 2, s - 3, 2 * r + 4, 6); g.restore();
    g.lineCap = 'round'; g.strokeStyle = TH.pick('#9a6a40', '#b98450'); g.lineWidth = Math.max(4, r * 0.75);
    g.beginPath(); g.moveTo(cx + ca * (r + 4), cy + sa * (r + 4)); g.lineTo(cx + ca * (r + len), cy + sa * (r + len)); g.stroke();
    g.strokeStyle = TH.metal; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i <= 6; i++) { const d = r + 4 + i * 2.2, o = (i % 2 ? 1 : -1) * 2.5; const px = cx + ca * d - sa * o, py = cy + sa * d + ca * o; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke(); g.lineCap = 'butt'; g.lineWidth = 1;
  }
  // fingers of a gloved hand (nitrile) gripping the tube near the mouth
  function drawHand(Y, P) {
    const r = Y.tw / 2, s0 = Y.Lt * 0.1, fw = r * 0.9;
    g.save(); g.translate(P.x, P.y); g.rotate(P.a);
    g.fillStyle = TH.pick('#6f93c9', '#8fb0e0'); g.strokeStyle = TH.pick('rgba(20,30,60,.55)', 'rgba(40,60,100,.5)'); g.lineWidth = 1;
    const rr = (x, y, w2, h2, rad) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w2, h2, rad); else g.rect(x, y, w2, h2); g.fill(); g.stroke(); };
    rr(r - 1, s0 - fw * 0.2, Y.Lt * 0.2, fw * 2.9, fw * 0.5);   /* back of the hand */
    for (let i = 0; i < 3; i++) rr(-r - fw * 0.25, s0 + i * fw * 0.95, 2 * r + fw * 0.6, fw * 0.82, fw * 0.4);   /* fingers wrapped round the front */
    rr(-r - fw * 0.9, s0 - fw * 0.9, fw * 1.1, fw * 1.6, fw * 0.5);   /* thumb */
    g.restore();
  }
  function puffs(M, o, col, a, Y, t, seed, spread) {
    for (let j = 0; j < 8; j++) {
      const p = (t * 0.5 + j / 8 + seed * 0.13) % 1, s = Y.tw * 0.4 + p * Y.Lt * 0.3 * (spread || 1);
      const x = M[0] + o[0] * s + Math.sin(j * 2.1 + t * 1.3 + seed) * Y.tw * 0.5 * p + p * Y.tw * 0.8, y = M[1] + o[1] * s - p * Y.Lt * 0.22;
      const c = col || TH.pick('#e6ecf4', '#9aa3b5');
      g.fillStyle = rgba(c, a * (1 - p) * (col ? 0.55 : 0.28)); g.beginPath(); g.arc(x, y, Y.tw * (0.3 + 1.1 * p), 0, 6.283); g.fill();
    }
  }
  function drawSteam(M, a, Y, t) {
    g.strokeStyle = TH.pick('rgba(230,235,250,', 'rgba(90,100,130,') + (0.5 * a) + ')'; g.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { const p = (t * 0.7 + i / 3) % 1; g.globalAlpha = 1 - p; g.beginPath(); for (let y = 0; y < Y.h * 0.08; y += 3) { const x = M[0] + (i - 1) * Y.tw * 0.3 + Math.sin(y * 0.3 + t * 4 + i * 2) * 2.5 + y * 0.3; y ? g.lineTo(x, M[1] - p * Y.h * 0.05 - y) : g.moveTo(x, M[1] - p * Y.h * 0.05); } g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 1;
  }
  function bottleSpots(Y, list) {
    const bwid = Math.max(13, Math.min(Y.Lt * 0.2, 40)), bh = Y.Lt * 0.3, x0 = Y.rackR + Y.tw * 1.2 + bwid / 2, x1 = Y.bx - Y.bw * 3 - bwid / 2;
    const gap = list.length > 1 ? Math.min(bwid * 1.9, (x1 - x0) / (list.length - 1)) : 0;
    return list.map((k, i) => ({ k, x: x0 + i * gap, top: Y.yb - bh, bwid, bh, neck: Y.yb - bh - bh * 0.18 }));
  }
  function drawBottle(Y, b, open) {
    const R = RG[b.k], x = b.x, bw = b.bwid, top = b.top;
    g.fillStyle = R[3] ? 'rgba(140,72,20,.75)' : TH.tint(0.1); g.strokeStyle = TH.line(0.6); g.lineWidth = 1.3;
    g.beginPath(); if (g.roundRect) g.roundRect(x - bw / 2, top, bw, b.bh, Math.min(6, bw * 0.25)); else g.rect(x - bw / 2, top, bw, b.bh); g.fill(); g.stroke();
    g.fillStyle = rgba(R[1], R[3] ? 0.35 : 0.75); g.fillRect(x - bw / 2 + 2, top + b.bh * 0.35, bw - 4, b.bh * 0.65 - 2);
    g.fillStyle = TH.pick('rgba(245,242,232,.9)', 'rgba(255,255,255,.95)'); g.fillRect(x - bw * 0.36, top + b.bh * 0.42, bw * 0.72, b.bh * 0.3);
    g.fillStyle = TH.pick('#6a5a8a', '#8a7aa8'); g.fillRect(x - bw * 0.26, top + b.bh * 0.5, bw * 0.52, Math.max(1, b.bh * 0.05));
    g.fillStyle = R[3] ? 'rgba(140,72,20,.75)' : TH.tint(0.1); g.fillRect(x - bw * 0.2, b.neck, bw * 0.4, top - b.neck); g.strokeRect(x - bw * 0.2, b.neck, bw * 0.4, top - b.neck);
    if (!open) drawDropper(Y, x, b.neck + b.bh * 0.15, 0, R[1], true);
  }
  // dropper (Pasteur pipette with rubber teat), tip at (x, y); sq = how hard the teat is squeezed
  function drawDropper(Y, x, y, sq, col, stub) {
    const Ld = Y.Lt * 0.42, gw = Math.max(3, Y.tw * 0.28), top = y - Ld * 0.7;
    if (!stub) {
      g.fillStyle = TH.tint(0.12); g.strokeStyle = TH.line(0.6); g.lineWidth = 1;
      g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x - gw / 2, y - Ld * 0.25); g.lineTo(x - gw / 2, top); g.lineTo(x + gw / 2, top); g.lineTo(x + gw / 2, y - Ld * 0.25); g.lineTo(x + 1, y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = rgba(col, 0.9); g.beginPath(); g.moveTo(x - 0.8, y); g.lineTo(x - gw / 2 + 1, y - Ld * 0.25); g.lineTo(x - gw / 2 + 1, y - Ld * 0.38); g.lineTo(x + gw / 2 - 1, y - Ld * 0.38); g.lineTo(x + gw / 2 - 1, y - Ld * 0.25); g.lineTo(x + 0.8, y); g.closePath(); g.fill();
    }
    const bw = gw * 1.7 * (1 - 0.35 * sq), bh = Ld * 0.3, by = stub ? y - bh * 0.2 : top;
    g.fillStyle = TH.pick('#8f2f33', '#b0393e'); g.beginPath(); g.ellipse(x, by - bh * 0.5, bw / 2, bh / 2, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(x - bw * 0.15, by - bh * 0.6, bw * 0.12, bh * 0.25, 0, 0, 6.283); g.fill();
    if (stub) { g.fillStyle = TH.pick('#3a2f45', '#6d6478'); g.fillRect(x - gw * 0.75, by - 1, gw * 1.5, Math.max(3, bh * 0.18)); }
  }

  function draw(w, h, st, t) {
    const Y = lay(w, h), plan = S.plan, ft = st.flameTest;
    TH.bg(g, w, h);
    g.fillStyle = TH.tint(0.05); g.fillRect(0, Y.yb, w, h - Y.yb);
    g.strokeStyle = TH.line(0.25); g.beginPath(); g.moveTo(0, Y.yb); g.lineTo(w, Y.yb); g.stroke();
    const P = tubePose(Y, st, t);
    if (st.card > 0.01) {   /* white tile held behind the tube */
      const L0 = poseOf(Y, 'lift'), cw = Y.Lt * 0.55;
      g.fillStyle = 'rgba(252,252,248,' + st.card + ')'; g.strokeStyle = TH.line(0.3 * st.card);
      g.beginPath(); if (g.roundRect) g.roundRect(L0.x - cw / 2, L0.y - Y.h * 0.05, cw, Y.Lt + Y.h * 0.09, 6); else g.rect(L0.x - cw / 2, L0.y - Y.h * 0.05, cw, Y.Lt + Y.h * 0.09); g.fill(); g.stroke();
    }
    drawRack(Y, 'back');
    const empty = base(), rackY = Y.floor - Y.Lt;
    drawTube(Y, { x: Y.slot(0), y: rackY, a: 0 }, empty, t);
    drawTube(Y, { x: Y.slot(1), y: rackY, a: 0 }, empty, t);
    if (st.lime) {
      const lw = base(); lw.liq = 0.32; lw.col0 = lw.col1 = '#e4edf3'; lw.ppt = [{ col: '#f6f6f4', amt: st.lime.milk, gone: 0 }]; lw.bub = st.lime.bub;
      drawTube(Y, { x: Y.slot(2), y: rackY, a: 0 }, lw, t, { cork: st.cork });
    } else drawTube(Y, { x: Y.slot(2), y: rackY, a: 0 }, empty, t);
    drawBurner(Y, st.burner);
    const spots = ft ? [] : bottleSpots(Y, plan ? plan.bottles : ['sample']);
    spots.forEach((b, i) => drawBottle(Y, b, (st.dropper && st.dropper.bi === i && st.dropper.go > 0.02) || (st.pour && st.pour.bi === i)));
    // watch glasses for the flame test
    let wg = null;
    if (ft) {
      const gap = Y.bx - Y.bw * 2.5 - Y.rackR, R = Math.min(Y.Lt * 0.17, gap * 0.17);
      wg = { R, x0: Y.rackR + gap * 0.3, x1: Y.rackR + gap * 0.68 };
      [wg.x0, wg.x1].forEach((x, i) => {
        g.fillStyle = i ? (S.solCol !== WATER ? S.solCol : '#f1efe8') : 'rgba(225,235,245,.8)';
        g.beginPath(); if (i) g.ellipse(x, Y.yb - R * 0.22, R * 0.45, R * 0.18, 0, 0, 6.283); else g.ellipse(x, Y.yb - R * 0.2, R * 0.7, R * 0.12, 0, 0, 6.283); g.fill(); g.strokeStyle = TH.line(0.3); g.lineWidth = 0.8; g.stroke();
        g.strokeStyle = TH.line(0.6); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - R, Y.yb - R * 0.38); g.quadraticCurveTo(x, Y.yb + R * 0.18, x + R, Y.yb - R * 0.38); g.stroke(); g.lineWidth = 1;
      });
    }
    // the working tube
    const tb = drawTube(Y, P, st, t, { onWhite: st.card > 0.3 });
    const sa = Math.sin(P.a), ca = Math.cos(P.a), M = [P.x, P.y], o = [sa, -ca], r = Y.tw / 2;
    if (st.cork && st.lime) {   /* delivery tube into the lime water */
      const x2 = Y.slot(2), yTop = P.y - r * 0.9 - Y.tw * 1.1;
      g.strokeStyle = TH.line(0.6); g.lineWidth = Math.max(2.4, r * 0.38); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(P.x, P.y - r * 0.5); g.lineTo(P.x, yTop); g.lineTo(x2, yTop); g.lineTo(x2, Y.floor - r * 1.6); g.stroke();
      g.strokeStyle = TH.hi(LT() ? 0.8 : 0.25); g.lineWidth = 1; g.stroke(); g.lineJoin = 'miter';
    }
    drawRack(Y, 'front');
    if (!st.holder && (st.pB !== 'rack' || (st.pA !== 'rack' && st.pk < 1))) drawHand(Y, P);
    drawFlame(Y, st.burner, t);
    if (st.holder) drawHolder(Y, P);
    st.fumes.forEach((f, i) => puffs(M, o, f.col, f.a, Y, t, i));
    if (st.boil > 0.2 && st.liq > 0.1) drawSteam(M, st.boil, Y, t);
    if (st.paper && st.paper.in > 0.01) {   /* test paper held with forceps just above the mouth */
      const pp = st.paper, off = 1 - pp.in, c = [M[0] + o[0] * Y.tw * 1.4 - off * Y.Lt * 0.2, M[1] + o[1] * Y.tw * 1.4 - off * Y.Lt * 0.45], pl = Y.tw * 2.2, pw = Y.tw * 0.8;
      const from = pp.kind === 'litmus' ? '#d64c5a' : '#f2f0ea', to = pp.kind === 'litmus' ? '#3f6fd8' : '#2a2a2e';
      g.save(); g.globalAlpha = pp.in; g.translate(c[0], c[1]); g.rotate(P.a);
      g.fillStyle = from; g.fillRect(-pw / 2, -pl / 2, pw, pl);
      if (pp.k > 0) { g.fillStyle = rgba(to, 0.95); g.fillRect(-pw / 2, pl / 2 - pl * pp.k, pw, pl * pp.k); }
      g.strokeStyle = TH.line(0.45); g.strokeRect(-pw / 2, -pl / 2, pw, pl);
      g.restore();
      const pt = [c[0] + (pl / 2) * sa, c[1] - (pl / 2) * ca];   /* forceps gripping the top of the strip */
      g.save(); g.globalAlpha = pp.in; g.strokeStyle = TH.metal; g.lineWidth = 1.6; g.beginPath();
      g.moveTo(pt[0] - 2, pt[1] + 4); g.lineTo(pt[0] - Y.Lt * 0.14, pt[1] - Y.Lt * 0.32); g.moveTo(pt[0] + 2, pt[1] + 4); g.lineTo(pt[0] - Y.Lt * 0.1, pt[1] - Y.Lt * 0.33); g.stroke();
      g.restore(); g.lineWidth = 1;
    }
    if (st.rod && st.rod.in > 0.01) {   /* glass rod dipped in NH₃ or HCl */
      const rd = st.rod, d = [-0.34, -0.94], off = (1 - rd.in) * Y.Lt * 0.45, tip = [M[0] + o[0] * Y.tw * 0.9 + d[0] * (Y.tw * 0.4 + off), M[1] + o[1] * Y.tw * 0.9 + d[1] * (Y.tw * 0.4 + off)];
      g.lineCap = 'round'; g.strokeStyle = TH.line(0.55); g.lineWidth = Math.max(3, Y.tw * 0.22); g.beginPath(); g.moveTo(tip[0], tip[1]); g.lineTo(tip[0] + d[0] * Y.Lt * 0.4, tip[1] + d[1] * Y.Lt * 0.4); g.stroke();
      g.strokeStyle = TH.hi(LT() ? 0.8 : 0.3); g.lineWidth = 1; g.stroke(); g.lineCap = 'butt';
      g.fillStyle = 'rgba(220,235,245,.9)'; g.beginPath(); g.arc(tip[0], tip[1], Math.max(1.6, Y.tw * 0.14), 0, 6.283); g.fill();
      if (rd.k > 0.01) for (let j = 0; j < 9; j++) {   /* dense white fumes of NH₄Cl */
        const p = (t * 0.6 + j / 9) % 1, x = lerp(tip[0], M[0], 0.4 + 0.3 * Math.sin(j * 1.7)) + Math.sin(t + j * 2) * Y.tw * 0.5, y = lerp(tip[1], M[1], 0.5) - p * Y.Lt * 0.2;
        g.fillStyle = LT() ? 'rgba(150,152,168,' + (0.55 * rd.k * (1 - p)) + ')' : 'rgba(245,245,250,' + (0.7 * rd.k * (1 - p)) + ')';
        g.beginPath(); g.arc(x, y, Y.tw * (0.35 + 0.9 * p), 0, 6.283); g.fill();
      }
      K_lab(rd.lab, tip[0] + d[0] * Y.Lt * 0.4 - 4, tip[1] + d[1] * Y.Lt * 0.4 + 8, Y, 'right');
    }
    // dropper in action
    const dp = st.dropper, surfY = tb.A ? tb.A[1] : P.y + Y.Lt * 0.8;
    if (dp && dp.go > 0.01) {
      const b = spots[dp.bi], R = RG[b.k], rest = [b.x, b.neck + b.bh * 0.15], tgt = [P.x, P.y - Y.tw * 0.5];
      const x = lerp(rest[0], tgt[0], dp.go), y = lerp(rest[1], tgt[1], dp.go) - Math.sin(Math.PI * dp.go) * Y.h * 0.1;
      drawDropper(Y, x, y, dp.sq, R[1]);
      if (dp.fall >= 0 && dp.go > 0.98) { g.fillStyle = rgba(R[1] === '#e6eef6' ? '#cfe2f2' : R[1], 0.95); g.strokeStyle = TH.line(0.35); g.beginPath(); g.ellipse(x, lerp(y + 3, surfY, dp.fall * dp.fall), 2.2, 3, 0, 0, 6.283); g.fill(); g.stroke(); }
    }
    if (st.pour) {   /* pipette held against the inside wall at the mouth */
      const b = spots[st.pour.bi], n = [ca, sa], tip = [P.x + n[0] * r * 0.6 - o[0] * r * 0.5, P.y + n[1] * r * 0.6 - o[1] * r * 0.5];
      g.save(); g.translate(tip[0], tip[1]); g.rotate(P.a); drawDropper(Y, 0, 0, 0.5 + 0.5 * Math.sin(t * 6), RG[b.k][1]); g.restore();
    }
    if (st.spat) {   /* spatula tipping solid into the tube */
      const u = st.spat.u, k = u < 0.35 ? ease(u / 0.35) : u > 0.8 ? 1 - ease(span(u, 0.8, 1)) : 1, tilt = u > 0.38 && u < 0.8 ? ease(span(u, 0.38, 0.55)) : 0;
      const tip = [lerp(P.x + Y.Lt * 0.6, P.x + r * 0.3, k), lerp(P.y - Y.Lt * 0.45, P.y - r * 0.4, k)], ang = -0.55 + tilt * 0.6;
      g.save(); g.translate(tip[0], tip[1]); g.rotate(ang);
      g.strokeStyle = TH.metal; g.lineWidth = Math.max(2, r * 0.3); g.beginPath(); g.moveTo(0, 0); g.lineTo(Y.Lt * 0.5, 0); g.stroke();
      g.fillStyle = TH.metal; g.fillRect(-r * 0.2, -r * 0.35, r * 1.2, r * 0.5);
      if (u < 0.5) { g.fillStyle = st.spat.cu ? '#c8743c' : (S.solCol !== WATER ? S.solCol : '#f1efe8'); g.beginPath(); g.ellipse(r * 0.4, -r * 0.4, r * 0.5, r * 0.25, 0, 0, 6.283); g.fill(); }
      g.restore(); g.lineWidth = 1;
      if (u > 0.45 && u < 0.82) for (let i = 0; i < 5; i++) { const p = (span(u, 0.45, 0.82) * 2.2 + i / 5) % 1; g.fillStyle = st.spat.cu ? '#c8743c' : (S.solCol !== WATER ? S.solCol : '#e8e6dc'); g.fillRect(P.x - r * 0.3 + rnd(i, 30) * r * 0.6, lerp(P.y, P.y + Y.Lt - r, p * p), 2, 2); }
    }
    if (st.wash != null) {   /* wash bottle squirting distilled water */
      const u = st.wash, k = ease(span(u, 0, 0.15)) * (1 - ease(span(u, 0.85, 1))), dx = (1 - k) * Y.Lt * 0.5;
      const tip = [P.x + r * 1.4 + dx, P.y - r * 2.4], bc = [tip[0] + Y.Lt * 0.36, tip[1] + Y.Lt * 0.16], sq = u > 0.15 && u < 0.85 ? 0.1 : 0;
      g.save(); g.globalAlpha = Math.max(0.15, k); g.translate(bc[0], bc[1]); g.rotate(-0.55);
      const bw = Y.Lt * 0.2 * (1 - sq), bh = Y.Lt * 0.32;
      g.fillStyle = TH.pick('rgba(230,240,250,.18)', 'rgba(120,140,170,.15)'); g.strokeStyle = TH.line(0.55);
      g.beginPath(); if (g.roundRect) g.roundRect(-bw / 2, -bh / 2, bw, bh, bw * 0.3); else g.rect(-bw / 2, -bh / 2, bw, bh); g.fill(); g.stroke();
      g.fillStyle = rgba(WATER, 0.6); g.fillRect(-bw / 2 + 2, 0, bw - 4, bh / 2 - 2);
      g.fillStyle = TH.pick('#5a6a8a', '#7d8db0'); g.fillRect(-bw * 0.25, -bh / 2 - bh * 0.1, bw * 0.5, bh * 0.1);
      g.restore();
      g.save(); g.globalAlpha = Math.max(0.15, k); g.strokeStyle = TH.line(0.6); g.lineWidth = 2; g.beginPath();
      const cap = [bc[0] + Math.sin(0.55) * Y.Lt * 0.18, bc[1] - Math.cos(0.55) * Y.Lt * 0.18];
      g.moveTo(cap[0], cap[1]); g.quadraticCurveTo(cap[0], tip[1] - Y.tw * 0.6, tip[0], tip[1]); g.stroke(); g.restore();
      if (u > 0.15 && u < 0.85) { g.strokeStyle = rgba('#bcd9f0', 0.95); g.lineWidth = Math.max(1.5, r * 0.25); g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo(P.x + r * 0.4, tip[1], P.x, P.y + 2); g.lineTo(P.x, surfY); g.stroke(); g.lineWidth = 1; }
    }
    // flame test: wire loop, coloured flame, cobalt glass
    if (ft && wg) {
      const WP = (k) => (k === 'hcl' ? [wg.x0, Y.yb - wg.R * 0.25] : k === 'salt' ? [wg.x1, Y.yb - wg.R * 0.3] : k === 'flame' ? [Y.bx + Y.bw * 0.45, Y.by - Y.fh * 0.42] : [wg.x0 + wg.R * 0.3, Y.yb - Y.Lt * 0.7]);
      const a = WP(st.wA), b = WP(st.wB), lp = [lerp(a[0], b[0], st.wk), lerp(a[1], b[1], st.wk) - (st.wA !== st.wB ? Math.sin(Math.PI * st.wk) * Y.Lt * 0.25 : 0)];
      const emitDraw = (boost) => st.emit.forEach((e, i) => {
        if (e.k < 0.01) return;
        const sway = Math.sin(t * 5 + i * 2) * Y.bw * 0.5, tipY = Y.by - Y.fh * (1.1 + 0.08 * Math.sin(t * 13 + i)), wb = Y.bw * (0.95 + 0.1 * i);
        const eg = g.createLinearGradient(0, lp[1], 0, tipY); eg.addColorStop(0, rgba(e.col, Math.min(1, 0.85 * e.k * boost))); eg.addColorStop(0.6, rgba(e.col, 0.55 * e.k * boost)); eg.addColorStop(1, rgba(e.col, 0));
        g.fillStyle = eg; g.beginPath(); g.moveTo(lp[0] - wb, lp[1] + wb * 0.4);
        g.quadraticCurveTo(lp[0] - wb + sway, (lp[1] + tipY) / 2, Y.bx + sway * 0.6, tipY); g.quadraticCurveTo(lp[0] + wb + sway, (lp[1] + tipY) / 2, lp[0] + wb, lp[1] + wb * 0.4); g.closePath(); g.fill();
        const rg = g.createRadialGradient(lp[0], lp[1], 1, lp[0], lp[1], wb * 1.6); rg.addColorStop(0, rgba(e.col, 0.7 * e.k * boost)); rg.addColorStop(1, rgba(e.col, 0));
        g.fillStyle = rg; g.fillRect(lp[0] - wb * 1.6, lp[1] - wb * 1.6, wb * 3.2, wb * 3.2);
      });
      if (!ft.co) { g.save(); if (!LT()) g.globalCompositeOperation = 'lighter'; emitDraw(1); g.restore(); }
      // wire and glass-rod handle
      const q1 = [lp[0] + Y.Lt * 0.3, lp[1] - Y.Lt * 0.25], q2 = [q1[0] + Y.Lt * 0.28, q1[1] - Y.Lt * 0.22], rl = Math.max(2.5, r * 0.4);
      g.strokeStyle = st.glow > 0.05 ? 'rgba(255,' + Math.round(lerp(180, 120, st.glow)) + ',60,' + (0.6 + 0.4 * st.glow) + ')' : TH.metal; g.lineWidth = 1.4;
      g.beginPath(); g.arc(lp[0], lp[1], rl, 0, 6.283); g.moveTo(lp[0] + rl * 0.7, lp[1] - rl * 0.7); g.lineTo(q1[0], q1[1]); g.stroke();
      if (st.loaded) { g.fillStyle = S.solCol !== WATER ? S.solCol : '#efede4'; g.beginPath(); g.arc(lp[0], lp[1], rl * 0.8, 0, 6.283); g.fill(); }
      g.lineCap = 'round'; g.strokeStyle = TH.line(0.5); g.lineWidth = Math.max(3, r * 0.45); g.beginPath(); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke(); g.lineCap = 'butt'; g.lineWidth = 1;
      if (ft.co && st.cobalt > 0.01) {   /* two layers of cobalt-blue glass between the eye and the flame */
        const pw = Y.fh * 0.95, ph = Y.fh * 1.3, px = Y.bx - pw / 2, py = Y.by - Y.fh * 1.32;
        g.save(); g.globalAlpha = st.cobalt;
        g.strokeStyle = TH.pick('#8a8299', '#5d5866'); g.lineWidth = 2; g.beginPath(); g.moveTo(px - 3, py + ph * 0.5); g.lineTo(px - 3, Y.yb - 2); g.moveTo(px - 3 - Y.bw, Y.yb - 1); g.lineTo(px - 3 + Y.bw, Y.yb - 1); g.stroke();
        g.fillStyle = 'rgba(25,50,170,.66)'; g.fillRect(px, py, pw, ph); g.fillStyle = 'rgba(25,50,170,.25)'; g.fillRect(px + 3, py + 3, pw, ph);
        g.strokeStyle = 'rgba(15,30,110,.95)'; g.lineWidth = 1.5; g.strokeRect(px, py, pw, ph);
        g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(px + pw * 0.15, py + ph * 0.9); g.lineTo(px + pw * 0.55, py + ph * 0.1); g.stroke();
        g.beginPath(); g.rect(px, py, pw, ph); g.clip(); emitDraw(1.15); g.restore(); g.lineWidth = 1;
      }
    }
    // station names along the front edge of the bench, in two rows where they would collide
    const ly = Y.yb + (h - Y.yb) * 0.62, ly2 = Y.yb + (h - Y.yb) * 0.92, names = [[Y.rx, 'test-tube rack'], [Y.bx, 'Bunsen burner']];
    spots.forEach((b) => names.push([b.x, RG[b.k][0]]));
    if (wg) names.push([wg.x0, 'conc. HCl'], [wg.x1, 'salt']);
    g.font = Y.fs + 'px Hanken Grotesk, sans-serif';
    const used = [[], []];
    names.sort((a, b) => a[0] - b[0]).forEach(([x, txt]) => {
      const hw = g.measureText(txt).width / 2 + 3, xx = Math.max(hw, Math.min(w - hw, x));
      const row = used[0].some((u) => xx - hw < u[1] && xx + hw > u[0]) ? 1 : 0;
      used[row].push([xx - hw, xx + hw]); K_lab(txt, xx, row ? ly2 : ly, Y, 'center');
    });
    if (st.lime) K_lab('lime water', Y.slot(2), Y.floor - Y.Lt - Y.tw * (st.cork ? 1.9 : 0.4), Y, 'center');
  }
  function K_lab(txt, x, y, Y, align) { g.fillStyle = TH.text(0.75); g.font = Y.fs + 'px Hanken Grotesk, sans-serif'; g.textAlign = align || 'left'; g.fillText(txt, x, y); }

  // ------------------------------------------------------------ animation loop
  let capEl = null;
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 760, h = Math.round(w * (w < 560 ? 0.8 : 0.54));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    return { w, h, dpr };
  }
  function caption(st) {
    if (!capEl) return;
    let s;
    if (!S.plan) s = 'The unknown salt is on the bench. Pick a test from the reagent shelf.';
    else if (st.step < S.plan.P.length) s = 'Step ' + (st.step + 1) + ' of ' + S.plan.P.length + ': ' + S.plan.P[st.step].cap + '.';
    else s = 'Done. Compare what you see with the observation below (tap the test again to replay it).';
    if (s !== S.capTxt) { S.capTxt = s; capEl.textContent = s; }
  }
  function frame(now) {
    const { w, h, dpr } = size(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = now / 1000, st = S.plan ? stateAt(S.plan, t - S.t0) : base();
    draw(w, h, st, t); caption(st);
    requestAnimationFrame(frame);
  }

  function init() {
    let n = parseInt(q.get('n'), 10); if (!allowed.includes(n)) n = level === 'bsc' ? 3 : 1; S.n = n;
    $('lvl').innerHTML = allowed.map((k) => '<option value="' + k + '"' + (k === n ? ' selected' : '') + '>' + SA.LEVELS[k].label + '</option>').join('');
    $('lvl').onchange = (e) => { S.n = +e.target.value; newSample(); };
    const LV = window.LevelInfo && LevelInfo.LV[level], lk = $('crumbLevel'); if (lk && LV) { lk.textContent = LV.name; lk.href = LV.page + '?level=' + level; }
    const wrap = cv.parentElement; capEl = document.createElement('p'); capEl.id = 'benchCap'; capEl.className = 'sub'; capEl.setAttribute('aria-live', 'polite'); capEl.style.margin = '6px 0 0'; capEl.style.minHeight = '2.6em'; wrap.insertAdjacentElement('afterend', capEl);
    chips(); groupNotes();
    $('shelf').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { run(b.dataset.t); if (innerWidth < 900) $('work').scrollIntoView({ behavior: 'smooth' }); } });
    $('newSample').onclick = newSample; $('submit').onclick = () => submit(false); $('giveup').onclick = () => submit(true);
    newSample(); requestAnimationFrame(frame);
    if (window.Theory) Theory.mount('salt-analysis');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
