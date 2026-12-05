/* Lab Visuals: kinetics simulator (iodine clock, H2O2 decomposition, ester hydrolysis, saponification, sucrose inversion) */
(function () {
  'use strict';
  const C = globalThis.Chem, L = C.Lab, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const level = (window.LevelInfo && LevelInfo.level) || 'bsc', rank = { '11': 1, '12': 1, school: 1, bsc: 2 };
  const q = new URLSearchParams(location.search);
  const cv = $('bench'), g = cv.getContext('2d');
  const noise = (sd) => L.gauss(Math.random) * sd;
  /* number written for TeX: ASCII minus inside $...$ */
  const tx = (v, d) => v.toFixed(d);

  const EXPS = [
    {
      id: 'clock', level: '12', title: 'Iodine clock: H₂O₂ + KI', short: 'Orders, rate constant and activation energy', unis: [],
      steps: [
        'The slow reaction is $\\ce{H2O2 + 2I- + 2H+}$ $\\ce{-> I2 + 2H2O}$. Thiosulfate (fixed at 0.0020 M) turns each I₂ back into I⁻ as fast as it forms, $\\ce{I2 + 2S2O3^2-}$ $\\ce{-> 2I- + S4O6^2-}$, so no colour appears until all the thiosulfate is used up. Then free iodine meets the starch and the whole solution turns blue-black at once.',
        'In the lab: KI, dilute H₂SO₄, Na₂S₂O₃ and starch go into a conical flask on a white surface (here the top of a magnetic stirrer); the H₂O₂ is measured into a small beaker. Bring both to the chosen temperature, pour the H₂O₂ in, start the stopwatch at the moment of mixing and keep stirring. Stop the watch when the blue-black colour appears.',
        'The time $t$ is inversely proportional to the initial rate: $\\text{rate} = \\dfrac{[\\ce{S2O3^2-}]_0}{2t}$ (2 mol of thiosulfate remove 1 mol of I₂).',
        'Keep two conditions at a reference value and vary the third: at least two values of [H₂O₂], two of [KI] and two temperatures (6 or more runs). Repeat any run that looks odd.',
        '$\\text{rate} = k[\\ce{H2O2}]^m[\\ce{I-}]^n$ with $k = A\\,e^{-E_a/RT}$, so $$\\ln(\\text{rate}) = \\ln A + m\\ln[\\ce{H2O2}] + n\\ln[\\ce{I-}] - \\frac{E_a}{RT}$$ “Plot my runs” draws $\\ln(\\text{rate})$ against $\\ln[\\ce{H2O2}]$ (runs that differ only in [H₂O₂]), against $\\ln[\\ce{I-}]$, and against $1/T$, each with its best straight line. The slopes give $m$, $n$ and $-E_a/R$: work them out and enter them.',
      ],
      params: [{ id: 'hp', label: '[H₂O₂]', min: 0.02, max: 0.1, step: 0.01, val: 0.05, unit: 'M', dp: 2 }, { id: 'ki', label: '[KI]', min: 0.02, max: 0.1, step: 0.01, val: 0.05, unit: 'M', dp: 2 }, { id: 'T', label: 'Temperature', min: 10, max: 50, step: 5, val: 25, unit: '°C', dp: 0 }],
      type: 'clock', cv: { a: 'hp', b: 'ki', la: '[H₂O₂]', lb: '[I⁻]', ta: 'H₂O₂', tb: 'I⁻', tex: '\\ce{H2O2}', thio: 0.002, t: (p) => L.clock(p.hp, p.ki, 0.002, p.T).t, flask: 'KI + H₂SO₄ + Na₂S₂O₃ + starch', pour: 'H₂O₂' },
      report: () => [{ id: 'm', label: 'Order in H₂O₂', unit: '', truth: 1, dp: 0, abs: true, tol: 0.2 }, { id: 'n', label: 'Order in I⁻', unit: '', truth: 1, dp: 0, abs: true, tol: 0.2 }, { id: 'ea', label: 'Activation energy', unit: 'kJ/mol', truth: L.CLOCK.Ea / 1000, dp: 0, tol: 0.12 }],
    },
    {
      id: 'h2o2', level: 'bsc', title: 'H₂O₂ decomposition (KI or FeCl₃)', short: 'First-order rate constant: O₂ volume (KI) or KMnO₄ titration (FeCl₃)', unis: [],
      steps: [
        'A catalyst (KI or FeCl₃) decomposes hydrogen peroxide: $\\ce{2H2O2 -> 2H2O + O2 ^}$. Oxygen bubbles off faster when the reaction is faster. The flask stands in a thermostat water bath and is stirred.',
        'With KI the flask is stoppered and a delivery tube carries the O₂ to a gas burette (an inverted graduated tube full of water standing in a trough). The gas pushes the water down; read the water level at eye level. $V_\\infty$ is read when gas evolution stops. KMnO₄ titration cannot be used here, because iodide also reduces permanganate. Since $V_0 = 0$: $$\\ln\\frac{V_\\infty}{V_\\infty - V_t} = kt $$ or $$\\ln(V_\\infty - V_t) = \\ln V_\\infty - kt$$',
        'With FeCl₃, 5 mL samples are pipetted into ice-cold dilute H₂SO₄ (which stops the reaction) and titrated with 0.02 M KMnO₄ to the first permanent pale pink: $\\ce{2MnO4- + 5H2O2 + 6H+}$ $\\ce{-> 2Mn^2+ + 5O2 + 8H2O}$. The titre is proportional to the H₂O₂ left: $\\ln V_t = \\ln V_0 - kt$.',
        'Plot the logarithm against $t$: a straight line means first order, and the slope is $-k$. Half-life $t_{1/2} = \\dfrac{\\ln 2}{k} = \\dfrac{0.693}{k}$.',
      ],
      type: 'adv', unit: 'min', steps_t: [1, 5, 15], tmax: 150, col: 't / min', vcol: (p) => (p.cat === 'KI' ? 'O₂ collected / mL' : 'KMnO₄ titre / mL'), extra: (p) => p.cat === 'KI', infBtn: 'Wait until gas evolution stops (V∞)', infName: 'V∞', infStep: 0.1, infMsg: (v) => '$V_\\infty$ = ' + v.toFixed(1) + ' mL of O₂ (no more gas after a long time).',
      selects: [{ id: 'cat', label: 'Catalyst', opts: [['KI', 'KI'], ['FeCl3', 'FeCl₃']] }],
      params: [{ id: 'c', label: 'Catalyst concentration', min: 0.03, max: 0.1, step: 0.01, val: 0.05, unit: 'M', dp: 2 }, { id: 'T', label: 'Temperature', min: 20, max: 45, step: 5, val: 25, unit: '°C', dp: 0 }],
      begin: (p) => { const Vinf = 42 + noise(0.4); return { k: L.h2o2K(p.cat, p.c, p.T), gas: p.cat === 'KI', V0: 24 + noise(0.08), Vinf, Vinf_read: Vinf + noise(0.15) }; },
      sample: (m, t) => (m.gas ? Math.max(0, Math.round((m.Vinf * (1 - Math.exp(-m.k * t)) + (t ? noise(0.12) : 0)) / 0.1) * 0.1) : Math.max(0.05, Math.round((m.V0 * Math.exp(-m.k * t) + noise(0.06)) / 0.05) * 0.05)),
      rate: (m, t) => m.k * Math.exp(-m.k * t) * 6,
      analyse(rows, m, S) {
        if (m.gas) {
          if (S.vinf == null) return { err: 'Read V∞ first (wait until gas evolution stops).' };
          const r = rows.filter((x) => S.vinf - x.v > 0.5); if (r.length < 4) return { err: 'Take at least 4 readings before the reaction is nearly over.' };
          const ys = r.map((x) => Math.log(S.vinf - x.v)), f = L.linreg(r.map((x) => x.t), ys), k = -f.m;
          return { meas: { k }, chart: { x: r.map((x) => x.t), y: ys, fit: f, xl: 't / min', yl: 'ln (V∞ − Vₜ)' }, lines: ['The O₂ collected is proportional to the H₂O₂ already decomposed, so $V_\\infty - V_t \\propto [\\ce{H2O2}]_t$ and $\\ln(V_\\infty - V_t) = \\ln V_\\infty - kt$', 'slope of $\\ln(V_\\infty - V_t)$ against $t$ = ' + f.m.toFixed(4).replace('-', '−') + ' min⁻¹ (r² = ' + f.r2.toFixed(4) + ')', '$k = -\\text{slope}$ = ' + k.toFixed(4) + ' min⁻¹;  $t_{1/2} = \\dfrac{0.693}{k}$ = ' + (Math.LN2 / k).toFixed(1) + ' min'] };
        }
        const r = rows.filter((x) => x.v > 0.3); if (r.length < 4) return { err: 'Take at least 4 samples, spread over a few half-lives.' };
        const f = L.linreg(r.map((x) => x.t), r.map((x) => Math.log(x.v))); const k = -f.m;
        return { meas: { k }, chart: { x: r.map((x) => x.t), y: r.map((x) => Math.log(x.v)), fit: f, xl: 't / min', yl: 'ln (titre / mL)' }, lines: ['$\\ln V_t = \\ln V_0 - kt$ (the KMnO₄ titre is proportional to the H₂O₂ left)', 'slope = ' + f.m.toFixed(4).replace('-', '−') + ' min⁻¹ (r² = ' + f.r2.toFixed(4) + ')', '$k = -\\text{slope}$ = ' + k.toFixed(4) + ' min⁻¹', '$t_{1/2} = \\dfrac{0.693}{k}$ = ' + (Math.LN2 / k).toFixed(1) + ' min'], summary: `k = ${k.toFixed(4)} min⁻¹, t½ = ${(Math.LN2 / k).toFixed(1)} min (r² = ${f.r2.toFixed(3)})` };
      },
      report: (m) => [{ id: 'k', label: 'Rate constant k', unit: 'min⁻¹', truth: m.k, dp: 4, tol: 0.1 }],
      solve: (a) => ({ values: { k: a.meas.k }, lines: a.lines }),
    },
    {
      id: 'ester', level: 'bsc', title: 'Methyl acetate hydrolysis (acid catalysed)', short: 'Pseudo-first-order rate constant', unis: [],
      steps: [
        '$\\ce{CH3COOCH3 + H2O}$ $\\ce{->[H+] CH3COOH + CH3OH}$, catalysed by 0.45 M HCl. Water is in huge excess, so the rate depends only on the ester (pseudo-first-order): $\\text{rate} = k[\\text{ester}]$.',
        'The stoppered reaction flask stands in a thermostat water bath. At each time pipette out 5 mL (pipette filler), run it into ice-cold water in a conical flask, which almost stops the reaction, and titrate at once with 0.2000 M NaOH (phenolphthalein), swirling, to the first permanent faint pink. The titre $V_t$ grows as acetic acid forms; the HCl adds a constant part.',
        'Take $V_0$ at $t = 0$. For $V_\\infty$ keep a stoppered portion at about 50 °C for an hour (methyl acetate boils at 57 °C, so it must not be heated more strongly or left open), cool and titrate (button).',
        'The titre that is still to come, $V_\\infty - V_t$, is proportional to the ester left, so $$k = \\frac{2.303}{t}\\log\\frac{V_\\infty - V_0}{V_\\infty - V_t} $$ that is, $$\\ln\\frac{V_\\infty - V_0}{V_\\infty - V_t} = kt$$ Or plot $\\ln(V_\\infty - V_t)$ against $t$: the slope is $-k$.',
      ],
      type: 'adv', unit: 'min', steps_t: [5, 10, 30], tmax: 400, col: 't / min', vcol: 'NaOH titre Vₜ / mL', extra: true, infBtn: 'Complete the hydrolysis (get V∞)', infMsg: (v) => '$V_\\infty$ = ' + v.toFixed(2) + ' mL (stoppered portion kept at 50 °C for 1 h, cooled).',
      params: [{ id: 'T', label: 'Temperature', min: 25, max: 45, step: 5, val: 35, unit: '°C', dp: 0 }],
      begin: (p) => { const V0 = 11.25 + noise(0.06); return { k: L.esterK(0.45, p.T) * 60, V0, Vinf: V0 + 7.5, Vinf_read: V0 + 7.5 + noise(0.05) }; },
      sample: (m, t) => Math.round((m.V0 + 7.5 * (1 - Math.exp(-m.k * t)) + noise(0.05)) / 0.05) * 0.05,
      rate: () => 0,
      analyse(rows, m, S) {
        if (S.vinf == null) return { err: 'Measure V∞ first (complete the hydrolysis).' };
        const z = rows.find((x) => x.t === 0); if (!z) return { err: 'Take a sample at t = 0 for V₀.' };
        const r = rows.filter((x) => x.t > 0 && S.vinf - x.v > 0.3); if (r.length < 3) return { err: 'Take at least 3 samples after t = 0.' };
        const ks = r.map((x) => (2.303 / x.t) * Math.log10((S.vinf - z.v) / (S.vinf - x.v))), mean = ks.reduce((a, b) => a + b, 0) / ks.length;
        const f = L.linreg(rows.filter((x) => S.vinf - x.v > 0.3).map((x) => x.t), rows.filter((x) => S.vinf - x.v > 0.3).map((x) => Math.log(S.vinf - x.v)));
        return { meas: { k: -f.m }, chart: { x: rows.filter((x) => S.vinf - x.v > 0.3).map((x) => x.t), y: rows.filter((x) => S.vinf - x.v > 0.3).map((x) => Math.log(S.vinf - x.v)), fit: f, xl: 't / min', yl: 'ln (V∞ − Vₜ)' }, lines: ks.map((k, i) => '$t = ' + r[i].t + '$ min: $k = \\dfrac{2.303}{' + r[i].t + '}\\log\\dfrac{' + tx(S.vinf, 2) + ' - ' + tx(z.v, 2) + '}{' + tx(S.vinf, 2) + ' - ' + tx(r[i].v, 2) + '} = ' + tx(k, 4) + '$ min⁻¹').concat(['mean $k$ = ' + mean.toFixed(4) + ' min⁻¹;  the slope of the plot gives $k$ = ' + (-f.m).toFixed(4) + ' min⁻¹', '$t_{1/2} = \\dfrac{0.693}{k}$ = ' + (Math.LN2 / -f.m).toFixed(0) + ' min']), summary: `k (from the plot) = ${(-f.m).toFixed(4)} min⁻¹; mean of single values = ${mean.toFixed(4)} min⁻¹` };
      },
      report: (m) => [{ id: 'k', label: 'Rate constant k', unit: 'min⁻¹', truth: m.k, dp: 4, tol: 0.12 }],
      solve: (a) => ({ values: { k: a.meas.k }, lines: a.lines }),
    },
    {
      id: 'sapon', level: 'bsc', title: 'Saponification of ethyl acetate (conductometric)', short: 'Second-order rate constant', unis: [],
      steps: [
        '$\\ce{CH3COOC2H5 + NaOH}$ $\\ce{-> CH3COONa + C2H5OH}$, with equal starting concentrations $a$. Fast OH⁻ ions ($\\lambda^\\circ = 198.6$) are replaced by slower acetate ions ($\\lambda^\\circ = 40.9\\ \\text{S cm}^2\\,\\text{mol}^{-1}$), so the conductivity falls as the reaction goes on.',
        'Both solutions are brought to the temperature of the thermostat, then mixed in a water-jacketed vessel on a magnetic stirrer, and the stopwatch is started. A dip-type conductivity cell (two platinised platinum plates) connected to a conductivity meter reads $\\kappa$. Take $\\kappa_0$ at $t = 0$ (just after mixing), then readings at intervals. $\\kappa_\\infty$ is calculated: $\\kappa_\\infty = a\\,(\\lambda_{\\ce{Na+}} + \\lambda_{\\ce{CH3COO-}})$.',
        'The fraction reacted is $f = \\dfrac{\\kappa_0 - \\kappa_t}{\\kappa_0 - \\kappa_\\infty}$. For second-order kinetics with equal concentrations $\\dfrac{1}{a - x} - \\dfrac{1}{a} = kt$, which is the same as $\\dfrac{f}{1 - f} = k\\,a\\,t$. Plot $\\dfrac{f}{1-f}$ against $t$: the slope is $ka$.',
      ],
      type: 'adv', unit: 's', steps_t: [15, 30, 60], tmax: 1200, col: 't / s', vcol: 'κ / mS cm⁻¹',
      params: [{ id: 'a', label: 'Initial concentration a', min: 0.02, max: 0.06, step: 0.01, val: 0.04, unit: 'M', dp: 2 }, { id: 'T', label: 'Temperature', min: 20, max: 40, step: 5, val: 25, unit: '°C', dp: 0 }],
      begin: (p) => ({ k: L.saponK(p.T), a: p.a }),
      sample: (m, t) => L.saponKappa(m.a, m.k, t) * (1 + noise(0.0015)),
      rate: () => 0,
      analyse(rows, m, S) {
        const z = rows.find((x) => x.t === 0); if (!z) return { err: 'Take κ₀ at t = 0 first.' };
        const kinf = m.a * (L.SAPON.lamNa + L.SAPON.lamOAc);
        const r = rows.filter((x) => x.t > 0).map((x) => { const f = (z.v - x.v) / (z.v - kinf); return { t: x.t, f, y: f / (1 - f) }; }).filter((x) => x.f > 0.05 && x.f < 0.9);
        if (r.length < 4) return { err: 'Take at least 4 readings between about 5 % and 90 % conversion.' };
        const f = L.linreg(r.map((x) => x.t), r.map((x) => x.y)), k = f.m / m.a;
        return { meas: { k }, chart: { x: r.map((x) => x.t), y: r.map((x) => x.y), fit: f, xl: 't / s', yl: 'f / (1 − f)' }, lines: ['$\\kappa_\\infty = a\\,(\\lambda_{\\ce{Na+}} + \\lambda_{\\ce{CH3COO-}}) = ' + tx(m.a, 3) + ' \\times (' + L.SAPON.lamNa + ' + ' + L.SAPON.lamOAc + ') = ' + tx(kinf, 3) + '$ mS/cm', 'for each reading $f = \\dfrac{\\kappa_0 - \\kappa_t}{\\kappa_0 - \\kappa_\\infty}$ with $\\kappa_0$ = ' + z.v.toFixed(3) + ' mS/cm', 'slope of $\\dfrac{f}{1-f}$ against $t$ = ' + f.m.toExponential(3) + ' s⁻¹ (r² = ' + f.r2.toFixed(4) + ')', '$k = \\dfrac{\\text{slope}}{a} = \\dfrac{' + f.m.toExponential(3).replace(/e([+-]?\d+)/, '\\times 10^{$1}') + '}{' + tx(m.a, 3) + '}$ = ' + k.toFixed(4) + ' M⁻¹ s⁻¹'], summary: `k = ${k.toFixed(4)} M⁻¹ s⁻¹ (r² = ${f.r2.toFixed(3)})` };
      },
      report: (m) => [{ id: 'k', label: 'Rate constant k', unit: 'M⁻¹ s⁻¹', truth: m.k, dp: 4, tol: 0.12 }],
      solve: (a) => ({ values: { k: a.meas.k }, lines: a.lines }),
    },
    {
      id: 'persulfate', level: 'bsc', title: 'Persulfate–iodide clock: S₂O₈²⁻ + I⁻', short: 'Initial rates: orders and activation energy', unis: [],
      steps: [
        'The slow reaction is $\\ce{S2O8^2- + 2I-}$ $\\ce{-> 2SO4^2- + I2}$. A fixed small amount of thiosulfate (0.0020 M) turns the I₂ back into I⁻ as fast as it forms; when the thiosulfate is used up, the iodine meets the starch and the solution turns blue-black suddenly.',
        'KI, Na₂S₂O₃ and starch are in the conical flask on the stirrer; the K₂S₂O₈ solution is poured in from a beaker and the stopwatch started at the moment of mixing. Stop it at the blue-black colour.',
        'The time $t$ measures the initial rate: $\\text{rate} = \\dfrac{[\\ce{S2O3^2-}]_0}{2t} = k[\\ce{S2O8^2-}]^m[\\ce{I-}]^n$.',
        'Change [S₂O₈²⁻] alone, then [I⁻] alone, then the temperature alone. Keep the ionic strength constant in a real experiment (make up with K₂SO₄/KNO₃): this ionic reaction is sensitive to it.',
        '“Plot my runs” draws $\\ln(\\text{rate})$ against $\\ln[\\ce{S2O8^2-}]$, $\\ln[\\ce{I-}]$ and $1/T$; the slopes are the two orders and $-E_a/R$ (Arrhenius: $k = A\\,e^{-E_a/RT}$, so $\\ln k = \\ln A - \\dfrac{E_a}{RT}$).',
      ],
      params: [{ id: 'ps', label: '[K₂S₂O₈]', min: 0.02, max: 0.1, step: 0.01, val: 0.04, unit: 'M', dp: 2 }, { id: 'ki', label: '[KI]', min: 0.05, max: 0.2, step: 0.01, val: 0.1, unit: 'M', dp: 2 }, { id: 'T', label: 'Temperature', min: 15, max: 45, step: 5, val: 25, unit: '°C', dp: 0 }],
      type: 'clock', cv: { a: 'ps', b: 'ki', la: '[S₂O₈²⁻]', lb: '[I⁻]', ta: 'S₂O₈²⁻', tb: 'I⁻', tex: '\\ce{S2O8^2-}', thio: 0.002, t: (p) => 0.002 / (2 * L.arrhenius(L.PERSULF.k25, L.PERSULF.Ea, p.T) * p.ps * p.ki), flask: 'KI + Na₂S₂O₃ + starch', pour: 'K₂S₂O₈' },
      report: () => [{ id: 'm', label: 'Order in S₂O₈²⁻', unit: '', truth: 1, dp: 0, abs: true, tol: 0.2 }, { id: 'n', label: 'Order in I⁻', unit: '', truth: 1, dp: 0, abs: true, tol: 0.2 }, { id: 'ea', label: 'Activation energy', unit: 'kJ/mol', truth: L.PERSULF.Ea / 1000, dp: 0, tol: 0.12 }],
    },
    {
      id: 'ester-naoh', level: 'bsc', title: 'Ethyl acetate + NaOH (titrimetric, second order)', short: 'Equal concentrations: plot 1/(a − x) against t', unis: [],
      steps: [
        'Equal volumes of 0.0400 M ethyl acetate and 0.0400 M NaOH, both at the bath temperature, are mixed at time zero, so both start at $a = 0.0200$ M: $\\ce{CH3COOC2H5 + OH-}$ $\\ce{-> CH3COO- + C2H5OH}$.',
        'At each time pipette out 10.0 mL and run it into 20.0 mL of 0.0200 M HCl in a conical flask: the acid stops the reaction at once by neutralising the remaining OH⁻.',
        'Back-titrate the excess HCl with 0.0200 M NaOH (phenolphthalein), swirling, to the first permanent pink. The titre $V$ grows as the reaction uses up OH⁻.',
        'Remaining OH⁻: $(a - x) = \\dfrac{(20.0 - V) \\times 0.0200}{10.0}$. For a second-order reaction with equal concentrations $$\\frac{1}{a - x} = \\frac{1}{a} + kt, \\qquad t_{1/2} = \\frac{1}{ka}$$',
      ],
      type: 'adv', unit: 'min', steps_t: [2, 5, 10], tmax: 60, col: 't / min', vcol: 'back-titre V / mL',
      params: [{ id: 'T', label: 'Temperature', min: 20, max: 40, step: 5, val: 25, unit: '°C', dp: 0 }],
      begin: (p) => ({ k: L.saponK(p.T) * 60, a: 0.02 }),
      sample: (m, t) => { const x = (m.a * m.a * m.k * t) / (1 + m.a * m.k * t); return Math.round((20 - ((m.a - x) * 10) / 0.02 + noise(0.04)) / 0.05) * 0.05; },
      rate: () => 0,
      analyse(rows, m) {
        if (!rows.some((x) => x.t === 0)) return { err: 'Take a sample at t = 0 first.' };
        const r = rows.filter((x) => 20 - x.v > 0.4); if (r.length < 4) return { err: 'Take at least 4 samples, starting at t = 0.' };
        const ys = r.map((x) => 1 / (((20 - x.v) * 0.02) / 10)), f = L.linreg(r.map((x) => x.t), ys);
        return { meas: { k: f.m }, chart: { x: r.map((x) => x.t), y: ys, fit: f, xl: 't / min', yl: '1 / (a − x)  /  M⁻¹' }, lines: ['$(a - x) = \\dfrac{(20.0 - V) \\times 0.0200}{10.0}$ for each sample', 'slope of $\\dfrac{1}{a - x}$ against $t$ = ' + f.m.toFixed(3) + ' M⁻¹ min⁻¹ (r² = ' + f.r2.toFixed(4) + ')', 'intercept = ' + f.b.toFixed(1) + ' M⁻¹ (should be $\\dfrac{1}{a} = 50$)', '$k$ = slope = ' + f.m.toFixed(3) + ' M⁻¹ min⁻¹ = ' + (f.m / 60).toFixed(4) + ' M⁻¹ s⁻¹', '$t_{1/2} = \\dfrac{1}{ka}$ = ' + (1 / (f.m * 0.02)).toFixed(1) + ' min (it depends on $a$: a sign of second order)'], summary: `k = ${f.m.toFixed(3)} M⁻¹ min⁻¹ (r² = ${f.r2.toFixed(3)})` };
      },
      report: (m) => [{ id: 'k', label: 'Rate constant k', unit: 'M⁻¹ min⁻¹', truth: m.k, dp: 3, tol: 0.1 }],
      solve: (a) => ({ values: { k: a.meas.k }, lines: a.lines }),
    },
    {
      id: 'sucrose', level: 'bsc', title: 'Inversion of cane sugar (polarimeter)', short: 'First-order rate constant from optical rotation', unis: [],
      steps: [
        '20% sucrose solution is mixed with an equal volume of HCl at time zero. H⁺ catalyses $\\ce{C12H22O11 + H2O}$ $\\ce{->[H+] C6H12O6 + C6H12O6}$ (glucose + fructose, “invert sugar”). Water is in large excess, so the reaction is pseudo-first-order in sucrose.',
        'Sucrose rotates plane-polarised light to the right ($[\\alpha]_D = +66.5^\\circ$); the product mixture rotates it to the left, because fructose ($-92^\\circ$) outweighs glucose ($+52.7^\\circ$). The observed angle is $\\alpha = [\\alpha]\\,l\\,c$, so it falls through zero and becomes negative.',
        'The polarimeter: a sodium lamp (589 nm), a polariser, the 2 dm tube filled with the reaction mixture (water-jacketed at the run temperature), then the analyser with its circular scale and the eyepiece. Turn the analyser until the two halves of the half-shade field look equally bright, then read α on the scale and vernier. Read α at intervals. For $\\alpha_\\infty$, keep a sample at 50–60 °C for about an hour (button), cool and read it.',
        '$\\alpha_t - \\alpha_\\infty$ is proportional to the sucrose left, so $$\\ln\\frac{\\alpha_0 - \\alpha_\\infty}{\\alpha_t - \\alpha_\\infty} = kt $$ that is, $$\\ln(\\alpha_t - \\alpha_\\infty) = \\ln(\\alpha_0 - \\alpha_\\infty) - kt$$',
      ],
      type: 'adv', unit: 'min', steps_t: [1, 5, 10, 20], tmax: 240, col: 't / min', vcol: 'rotation α / °', extra: true, infBtn: 'Complete the inversion (get α∞)', infName: 'α∞', infStep: 0.01,
      infMsg: (v) => '$\\alpha_\\infty$ = ' + v.toFixed(2).replace('-', '−') + '° (sample kept at 55 °C for 1 h, cooled to the run temperature).',
      params: [{ id: 'h', label: '[HCl] after mixing', min: 0.5, max: 1.5, step: 0.25, val: 1, unit: 'M', dp: 2 }, { id: 'T', label: 'Temperature', min: 20, max: 40, step: 5, val: 30, unit: '°C', dp: 0 }],
      begin: (p) => { const a0 = 2 * 0.1 * 66.5, ainf = -2 * 0.1 * (360.3 / 342.3) * (92.4 - 52.7) / 2; return { k: L.arrhenius(L.SUCROSE.k25, L.SUCROSE.Ea, p.T) * p.h, a0, ainf, Vinf_read: ainf + noise(0.015) }; },
      sample: (m, t) => Math.round((m.ainf + (m.a0 - m.ainf) * Math.exp(-m.k * t) + noise(0.015)) / 0.01) * 0.01,
      rate: () => 0,
      analyse(rows, m, S) {
        if (S.vinf == null) return { err: 'Measure α∞ first.' };
        const r = rows.filter((x) => x.v - S.vinf > 0.3); if (r.length < 4) return { err: 'Take at least 4 readings, spread over one or two half-lives.' };
        const ys = r.map((x) => Math.log(x.v - S.vinf)), f = L.linreg(r.map((x) => x.t), ys);
        return { meas: { k: -f.m }, chart: { x: r.map((x) => x.t), y: ys, fit: f, xl: 't / min', yl: 'ln (αₜ − α∞)' }, lines: ['$\\alpha_\\infty$ = ' + S.vinf.toFixed(2).replace('-', '−') + '°', 'slope of $\\ln(\\alpha_t - \\alpha_\\infty)$ against $t$ = ' + f.m.toFixed(5).replace('-', '−') + ' min⁻¹ (r² = ' + f.r2.toFixed(4) + ')', '$k = -\\text{slope}$ = ' + (-f.m).toFixed(5) + ' min⁻¹;  $t_{1/2} = \\dfrac{0.693}{k}$ = ' + (Math.LN2 / -f.m).toFixed(0) + ' min', 'Repeat at another [HCl]: $k$ is proportional to [H⁺], which shows that H⁺ is a catalyst.'], summary: `k = ${(-f.m).toFixed(5)} min⁻¹ (r² = ${f.r2.toFixed(3)})` };
      },
      report: (m) => [{ id: 'k', label: 'Rate constant k', unit: 'min⁻¹', truth: m.k, dp: 5, tol: 0.1 }],
      solve: (a) => ({ values: { k: a.meas.k }, lines: a.lines }),
    },
  ];
  const list = EXPS.filter((e) => rank[level] >= rank[e.level]);
  const S = { exp: null, p: {}, model: null, rows: [], t: 0, clock: null, vinf: null, shown: 0, analysis: null, speed: 1, tt: 0, rt: 0, disp: 0, anim: null, startR: null, ana: 0, last: null, fx: { drops: [], splash: [], spawn: 0 } };
  /* visual state only: the stopwatch shown on the bench, the sample animation, the polarimeter analyser */
  function clearVis() { S.disp = 0; S.anim = null; S.startR = null; S.ana = 0; S.last = null; S.fx = { drops: [], splash: [], spawn: 0 }; }

  function pick(id) {
    const e = list.find((x) => x.id === id) || list[0]; S.exp = e;
    S.p = {}; (e.params || []).forEach((p) => (S.p[p.id] = p.val)); (e.selects || []).forEach((s) => (S.p[s.id] = s.opts[0][0]));
    S.rows = []; S.model = null; S.t = 0; S.vinf = null; S.clock = null; S.analysis = null; S.runs = []; clearVis();
    $('expTitle').textContent = e.title; $('expSub').textContent = e.short;
    $('steps').innerHTML = e.steps.map((s) => '<li>' + s + '</li>').join('');
    $('expList').querySelectorAll('.exp-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === e.id)));
    $('msg').innerHTML = ''; $('answerBox').innerHTML = ''; $('chartBox').hidden = true;
    paramsUI(); actionsUI(); tableUI(); readouts();
    history.replaceState(null, '', '?level=' + level + '&exp=' + e.id);
    if (window.Theory) Theory.mount(e.id);
  }
  function resetRun() { S.rows = []; S.model = null; S.t = 0; S.vinf = null; S.clock = null; S.analysis = null; clearVis(); $('msg').innerHTML = ''; $('answerBox').innerHTML = ''; $('chartBox').hidden = true; actionsUI(); tableUI(); readouts(); }

  function paramsUI() {
    const e = S.exp; let h = '<div class="two-col">';
    (e.selects || []).forEach((s) => { h += '<div class="field"><label for="p_' + s.id + '">' + s.label + '</label><select id="p_' + s.id + '">' + s.opts.map((o) => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select></div>'; });
    (e.params || []).forEach((p) => { h += '<div class="field"><label for="p_' + p.id + '">' + p.label + ' <output id="o_' + p.id + '">' + S.p[p.id].toFixed(p.dp) + ' ' + p.unit + '</output></label><input type="range" id="p_' + p.id + '" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + S.p[p.id] + '"></div>'; });
    $('params').innerHTML = h + '</div>';
    $('params').oninput = (ev) => { const id = ev.target.id.slice(2), p = (e.params || []).find((x) => x.id === id); if (p) { S.p[id] = parseFloat(ev.target.value); $('o_' + id).textContent = S.p[id].toFixed(p.dp) + ' ' + p.unit; } else S.p[id] = ev.target.value; if (e.type === 'adv' && S.model) resetRun(); };
  }
  function actionsUI() {
    const e = S.exp; let h = '';
    if (e.type === 'clock') h = '<button type="button" class="btn-sm primary" id="mix">Mix and start the stopwatch</button><label class="btn-sm" style="display:inline-flex;gap:8px;align-items:center">Speed <select id="speed" style="background:transparent;color:inherit;border:0"><option value="1">real time</option><option value="10" selected>×10</option><option value="60">×60</option><option value="1000">instant</option></select></label>';
    else {
      h = S.model ? e.steps_t.map((d) => '<button type="button" class="btn-sm" data-adv="' + d + '">+' + d + ' ' + e.unit + '</button>').join('') + '<button type="button" class="btn-sm primary" id="sample">Take a sample now</button>' : '<button type="button" class="btn-sm primary" id="start">Start the reaction</button>';
      if (S.model && (typeof e.extra === 'function' ? e.extra(S.p) : e.extra)) h += '<button type="button" class="btn-sm" id="inf">' + (e.infBtn || 'Heat to completion (get V∞)') + '</button>';
    }
    h += '<button type="button" class="btn-sm" id="analyse">' + (e.type === 'clock' ? 'Plot my runs' : 'Plot and fit my data') + '</button><button type="button" class="btn-sm" id="reset">Clear data</button>';
    $('actions').innerHTML = h;
    if ($('speed')) $('speed').value = String(S.speed || 10), $('speed').onchange = (ev) => (S.speed = parseFloat(ev.target.value));
  }
  function readouts() {
    const e = S.exp; let h = '';
    if (e.type === 'clock') h = '<div class="big-read"><span>Stopwatch</span><b>' + (S.clock ? S.clock.t.toFixed(1) : '0.0') + ' s</b></div><div class="big-read"><span>Runs</span><b>' + S.rows.length + '</b></div>';
    else h = '<div class="big-read"><span>Clock</span><b>' + S.t + ' ' + e.unit + '</b></div><div class="big-read"><span>Samples</span><b>' + S.rows.length + '</b></div>' + (S.vinf != null ? '<div class="big-read"><span>' + (e.infName || 'V∞') + '</span><b>' + S.vinf.toFixed(2) + '</b></div>' : '');
    $('readouts').innerHTML = h;
  }
  function tableUI() {
    const e = S.exp, r = S.rows;
    if (!r.length) { $('trialsBox').innerHTML = ''; return; }
    if (e.type === 'clock') $('trialsBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Observation table</h4><div style="overflow:auto"><table class="data-table"><thead><tr><th>Run</th><th>' + e.cv.la + ' / M</th><th>' + e.cv.lb + ' / M</th><th>T / °C</th><th>t / s</th></tr></thead><tbody>' + r.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + x.a.toFixed(3) + '</td><td>' + x.b.toFixed(3) + '</td><td>' + x.T + '</td><td>' + x.t.toFixed(1) + '</td></tr>').join('') + '</tbody></table></div>';
    else $('trialsBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Observation table</h4><table class="data-table"><thead><tr><th>' + e.col + '</th><th>' + (typeof e.vcol === 'function' ? e.vcol(S.p) : e.vcol) + '</th></tr></thead><tbody>' + r.map((x) => '<tr><td>' + x.t + '</td><td>' + x.v.toFixed(e.id === 'sapon' ? 3 : 2) + '</td></tr>').join('') + '</tbody></table>';
  }

  // ------------------------------------------------------------ actions
  function startClock() {
    const p = S.p, cv = S.exp.cv, t = Math.max(1, cv.t(p) * (1 + noise(0.025)) + noise(0.4));
    S.clock = { t: 0, tEnd: t, a: p[cv.a], b: p[cv.b], T: p.T, done: false, r0: S.rt, rDone: null }; actionsUI(); $('mix').disabled = true; $('msg').innerHTML = '';
  }
  function sampleNow() {
    const e = S.exp, v = e.sample(S.model, S.t);
    if (S.rows.find((x) => x.t === S.t)) { $('msg').innerHTML = '<div class="callout warn">You already took a sample at this time. Advance the clock first.</div>'; return; }
    S.rows.push({ t: S.t, v }); S.rows.sort((a, b) => a.t - b.t); S.shown = 1; tableUI(); readouts(); $('msg').innerHTML = '';
    startAnim('sample', v);
  }
  function startAnim(kind, v) {
    if (S.anim && S.anim.v != null && fam() === 'polar') S.ana = curAna();
    S.anim = { kind, v, t0: S.rt, at: S.t, from: S.ana }; S.fx = { drops: [], splash: [], spawn: 0 };
  }
  function analyse() {
    const e = S.exp, m = $('msg');
    if (e.type === 'clock') {
      const cv = e.cv, r = S.rows, rate = (x) => cv.thio / (2 * x.t);
      const mode = (arr) => { const c = {}; arr.forEach((v) => (c[v] = (c[v] || 0) + 1)); return +Object.keys(c).sort((p, q) => c[q] - c[p])[0]; };
      if (r.length < 3) { m.innerHTML = '<div class="callout warn">Do more runs first: at least two values of each condition, changing one at a time.</div>'; return; }
      const ma = mode(r.map((x) => x.a)), mb = mode(r.map((x) => x.b)), mT = mode(r.map((x) => x.T));
      const P = {
        a: { title: 'ln(rate) against ln' + cv.la + ' (' + cv.lb + ' = ' + mb + ' M, ' + mT + ' °C)', xl: 'ln(' + cv.la + ' / M)', pts: r.filter((x) => x.b === mb && x.T === mT).map((x) => [Math.log(x.a), Math.log(rate(x))]), need: 'two runs that differ only in ' + cv.la },
        b: { title: 'ln(rate) against ln' + cv.lb + ' (' + cv.la + ' = ' + ma + ' M, ' + mT + ' °C)', xl: 'ln(' + cv.lb + ' / M)', pts: r.filter((x) => x.a === ma && x.T === mT).map((x) => [Math.log(x.b), Math.log(rate(x))]), need: 'two runs that differ only in ' + cv.lb },
        T: { title: 'Arrhenius plot: ln(rate) against 1/T (' + cv.la + ' = ' + ma + ' M, ' + cv.lb + ' = ' + mb + ' M)', xl: '1/T / K⁻¹', pts: r.filter((x) => x.a === ma && x.b === mb).map((x) => [1 / (x.T + 273.15), Math.log(rate(x))]), need: 'two runs that differ only in temperature' },
      };
      Object.values(P).forEach((p) => { p.ok = new Set(p.pts.map((q) => q[0].toFixed(6))).size >= 2; if (p.ok) p.f = L.linreg(p.pts.map((q) => q[0]), p.pts.map((q) => q[1])); });
      const show = (k) => { const p = P[k]; if (!p.ok) return; const xs = p.pts.map((q) => q[0]), lo = Math.min(...xs), hi = Math.max(...xs), pad = (hi - lo) * 0.15 || 0.1; $('chartBox').hidden = false; $('chartTitle').textContent = p.title; Chart.draw($('chart'), { series: [{ pts: [[lo - pad, p.f.m * (lo - pad) + p.f.b], [hi + pad, p.f.m * (hi + pad) + p.f.b]], color: '#7cf0b4', line: true }, { pts: p.pts, color: '#ce72f5', dots: true }], xmin: lo - pad, xmax: hi + pad, xLabel: p.xl, yLabel: 'ln(rate / M s⁻¹)' }); };
      const fmt = (p) => 'y = ' + (Math.abs(p.f.m) > 100 ? p.f.m.toFixed(0) : p.f.m.toFixed(3)).replace('-', '−') + ' x ' + (p.f.b < 0 ? '− ' : '+ ') + Math.abs(p.f.b).toFixed(3) + '  (r² = ' + p.f.r2.toFixed(3) + ', ' + p.pts.length + ' runs)';
      m.innerHTML = '<div class="callout ok">Best straight lines through your runs, with $\\text{rate} = \\dfrac{[\\ce{S2O3^2-}]_0}{2t}$. Use the slopes to find the two orders and $E_a$ (slope of the Arrhenius plot $= -E_a/R$, $R = 8.314$ J mol⁻¹ K⁻¹).<br>' +
        ['a', 'b', 'T'].map((k) => '<b>' + esc(P[k].title.split(' (')[0]) + ':</b> ' + (P[k].ok ? esc(fmt(P[k])) : '<i>needs ' + esc(P[k].need) + '</i>')).join('<br>') +
        '</div><div class="btn-row">' + ['a', 'b', 'T'].filter((k) => P[k].ok).map((k) => '<button type="button" class="btn-sm" data-plot="' + k + '">' + (k === 'T' ? 'Arrhenius plot' : 'Plot against ln' + (k === 'a' ? cv.la : cv.lb)) + '</button>').join('') + '</div>';
      m.querySelectorAll('[data-plot]').forEach((b) => (b.onclick = () => show(b.dataset.plot)));
      const first = ['a', 'b', 'T'].find((k) => P[k].ok); if (first) show(first);
      if (!['a', 'b', 'T'].every((k) => P[k].ok)) { $('answerBox').innerHTML = ''; return; }
      const X = r.map((x) => [1, Math.log(x.a), Math.log(x.b), 1 / (x.T + 273.15)]), bfit = L.ols(X, r.map((x) => Math.log(rate(x))));
      S.analysis = { lines: ['$\\text{rate} = \\dfrac{[\\ce{S2O3^2-}]_0}{2t}$ for every run (thiosulfate ' + cv.thio + ' M)', 'order in ' + cv.ta + ' = slope of $\\ln(\\text{rate})$ against $\\ln[' + cv.tex + ']$ = ' + P.a.f.m.toFixed(2) + ' → ' + Math.round(P.a.f.m), 'order in ' + cv.tb + ' = slope of $\\ln(\\text{rate})$ against $\\ln[\\ce{I-}]$ = ' + P.b.f.m.toFixed(2) + ' → ' + Math.round(P.b.f.m), 'Arrhenius slope = ' + P.T.f.m.toFixed(0).replace('-', '−') + ' K $= -E_a/R$, so $E_a = -R \\times \\text{slope} = 8.314 \\times ' + (-P.T.f.m).toFixed(0) + '$ J/mol = ' + ((-P.T.f.m * 8.314) / 1000).toFixed(1) + ' kJ/mol'].concat(bfit ? [`(check: a fit to all runs together gives orders ${bfit[1].toFixed(2)}, ${bfit[2].toFixed(2)} and Eₐ = ${((-bfit[3] * 8.314) / 1000).toFixed(1)} kJ/mol)`] : []) };
      answerUI(S.analysis); return;
    }
    const a = e.analyse(S.rows, S.model, S);
    if (a.err) { m.innerHTML = '<div class="callout warn">' + esc(a.err) + '</div>'; return; }
    S.analysis = a;
    const lf = a.chart.fit, sl = Math.abs(lf.m) < 0.01 ? lf.m.toExponential(3) : lf.m.toFixed(4), ic = Math.abs(lf.b) < 0.01 ? lf.b.toExponential(3) : lf.b.toFixed(3);
    m.innerHTML = '<div class="callout ok">Best straight line through your points: <b>' + esc(a.chart.yl) + ' = ' + sl.replace('-', '−') + ' × (' + esc(a.chart.xl.split(' /')[0]) + ') ' + (lf.b < 0 ? '− ' : '+ ') + ic.replace('-', '') + '</b> (r² = ' + lf.r2.toFixed(4) + ', slope in ' + esc(a.chart.yl.includes('1 / (a') ? 'M⁻¹ ' : '') + esc(e.unit === 's' ? 's⁻¹' : 'min⁻¹') + '). Use the slope to work out k.</div>';
    const f = a.chart.fit, xs = a.chart.x, xmax = Math.max(...xs) * 1.05;
    $('chartBox').hidden = false; $('chartTitle').textContent = a.chart.yl + ' against ' + a.chart.xl;
    Chart.draw($('chart'), { series: [{ pts: [[0, f.b], [xmax, f.m * xmax + f.b]], color: '#7cf0b4', line: true }, { pts: xs.map((x, i) => [x, a.chart.y[i]]), color: '#ce72f5', dots: true }], xmin: 0, xmax, xLabel: a.chart.xl, yLabel: a.chart.yl });
    answerUI(a);
  }
  function answerUI(a) {
    const e = S.exp, rep = e.report(S.model); let tries = 0, revealed = false;
    $('answerBox').innerHTML = '<h4 class="lbl-sum" style="padding-top:14px">Your result</h4><p class="sub" style="margin:0 0 6px">Work it out from your plot, type the value you would report, then check it.</p><div class="answer-form">' + rep.map((r, i) => '<div class="field"><label for="ans' + i + '">' + esc(r.label) + ' <output>' + esc(r.unit) + '</output></label><input type="number" step="any" id="ans' + i + '" inputmode="decimal" placeholder="your answer"></div>').join('') + '<button type="button" class="btn-sm primary" id="check">Check</button><button type="button" class="btn-sm" id="worked" hidden>Show working</button></div><div id="verdict"></div><div id="workedOut"></div>';
    $('check').onclick = () => {
      const vals = rep.map((r, i) => parseFloat($('ans' + i).value));
      if (vals.some((v) => !isFinite(v))) { $('verdict').innerHTML = '<div class="callout warn">Enter every value first.</div>'; return; }
      tries++;
      const res = rep.map((r, i) => { const v = vals[i], err = r.abs ? Math.abs(v - r.truth) : (Math.abs(v - r.truth) / Math.abs(r.truth)) * 100; return { r, v, err, good: r.abs ? err <= r.tol : err <= r.tol * 100 }; });
      const all = res.every((x) => x.good); revealed = revealed || all || tries >= 3;
      $('verdict').innerHTML = res.map((x) => '<div class="callout ' + (x.good ? 'ok' : 'bad') + '"><b>' + esc(x.r.label) + ':</b> ' + (x.good ? 'within the accepted range.' : 'outside the accepted range.') + (revealed ? ' The value in this model is ' + x.r.truth.toFixed(x.r.dp) + (x.r.unit ? ' ' + esc(x.r.unit) : '') + (x.r.abs ? '' : ' (your error ' + x.err.toFixed(1) + ' %)') + '.' : '') + '</div>').join('') +
        (revealed ? '' : '<div class="callout">Check the slope you used, its sign and the units, then try again (' + (3 - tries) + ' tr' + (3 - tries === 1 ? 'y' : 'ies') + ' before the answer is shown).</div>');
      if (revealed) $('worked').hidden = false;
    };
    $('worked').onclick = () => { $('workedOut').innerHTML = '<div class="work-lines">' + a.lines.map((l) => '<div style="padding:3px 0">' + esc(l) + '</div>').join('') + '</div>'; };
  }

  // ------------------------------------------------------------ bench drawing
  /* The bench is drawn in "units": the scene is scaled so that it is at least 620 units wide and 400 tall,
     so the same apparatus fits a phone and a desktop. All motion is driven by real elapsed time (S.rt). */
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const cl = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
  const mixHex = (a, b, t) => C.mix(a, b, cl(t));
  const rgba = (hex, a) => 'rgba(' + C.hex2rgb(hex).join(',') + ',' + (+cl(a)).toFixed(3) + ')';
  const U = { s: 1, VW: 760, VH: 400, dt: 0.016 };
  const font = (px, wt) => (wt ? wt + ' ' : '') + Math.max(px, 9.5 / U.s).toFixed(1) + 'px "Hanken Grotesk", system-ui, sans-serif';
  const mono = (px) => '700 ' + Math.max(px, 9.5 / U.s).toFixed(1) + 'px ui-monospace, Menlo, Consolas, monospace';
  function label(t, x, y, o) { o = o || {}; g.font = o.mono ? mono(o.size || 12) : font(o.size || 11.5, o.wt || '600'); g.fillStyle = o.col || TH.text(.72); g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'alphabetic'; g.fillText(t, x, y); g.textBaseline = 'alphabetic'; }
  function rr(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function glassLine(lw) { g.strokeStyle = TH.line(.62); g.lineWidth = lw || 1.6; g.stroke(); g.lineWidth = 1; }
  const fam = () => { const e = S.exp; if (e.type === 'clock') return 'clock'; if (e.id === 'h2o2' && S.p.cat === 'KI') return 'gas'; if (e.id === 'sapon') return 'cond'; if (e.id === 'sucrose') return 'polar'; return 'titr'; };
  const AK = reduce ? 0.35 : 1;
  const animT = () => (S.anim ? (S.rt - S.anim.t0) / AK : 1e9);

  function bench() {
    const y = U.VH - 26;
    g.fillStyle = TH.pick('#2a1846', '#d9d2e7'); g.fillRect(0, y, U.VW, 26);
    g.fillStyle = TH.line(.22); g.fillRect(0, y, U.VW, 1.5);
    return y;
  }
  function caption(t, maxW) {
    if (!t) return;
    g.font = font(12.5, '600'); const words = t.split(' '), lines = []; let cur = '';
    words.forEach((wd) => { const tryL = cur ? cur + ' ' + wd : wd; if (g.measureText(tryL).width > maxW - 20 && cur) { lines.push(cur); cur = wd; } else cur = tryL; });
    if (cur) lines.push(cur);
    const lh = Math.max(12.5, 9.5 / U.s) * 1.3, bw = Math.min(maxW, Math.max(...lines.map((l) => g.measureText(l).width)) + 20), bh = lines.length * lh + 12;
    rr(10, 10, bw, bh, 8); g.fillStyle = TH.pick('rgba(13,6,24,.74)', 'rgba(255,255,255,.86)'); g.fill(); g.strokeStyle = TH.line(.16); g.stroke();
    g.fillStyle = TH.text(.9); g.textAlign = 'left'; g.textBaseline = 'top';
    lines.forEach((l, i) => g.fillText(l, 20, 16 + i * lh)); g.textBaseline = 'alphabetic';
  }
  function fmtTime(sec) {
    sec = Math.max(0, sec); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60, p2 = (n) => String(n).padStart(2, '0');
    return h ? h + ':' + p2(m) + ':' + p2(Math.floor(s)) : p2(m) + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }
  /* mechanical lab stopwatch: crown, 60 s dial, 30 min sub-dial, red sweep hand, digital copy underneath */
  function stopwatch(x, y, r, sec, run) {
    g.fillStyle = TH.metal; rr(x - r * 0.13, y - r * 1.27, r * 0.26, r * 0.16, 3); g.fill(); g.fillRect(x - r * 0.06, y - r * 1.13, r * 0.12, r * 0.16);
    g.save(); g.translate(x, y); g.rotate(0.75); g.fillStyle = TH.metal; g.fillRect(-r * 0.06, -r * 1.12, r * 0.12, r * 0.16); g.restore();
    g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fillStyle = TH.pick('#3a2d52', '#6c6580'); g.fill(); g.strokeStyle = TH.line(.35); g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.88, 0, 6.283); g.fillStyle = '#f8f6ef'; g.fill();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283 - 1.5708, l = i % 5 ? 0.06 : 0.13; g.strokeStyle = '#2a2433'; g.lineWidth = i % 5 ? 0.8 : 1.6; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84); g.lineTo(x + Math.cos(a) * r * (0.84 - l), y + Math.sin(a) * r * (0.84 - l)); g.stroke(); }
    g.fillStyle = '#2a2433'; g.font = '600 ' + (r * 0.15).toFixed(1) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 5; i <= 60; i += 5) { const a = (i / 60) * 6.283 - 1.5708; g.fillText(String(i), x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6); }
    g.textBaseline = 'alphabetic';
    const sx = x, sy = y + r * 0.3, sr = r * 0.17;
    g.beginPath(); g.arc(sx, sy, sr, 0, 6.283); g.strokeStyle = '#6b6478'; g.lineWidth = 0.8; g.stroke();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 - 1.5708; g.beginPath(); g.moveTo(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr); g.lineTo(sx + Math.cos(a) * sr * 0.7, sy + Math.sin(a) * sr * 0.7); g.stroke(); }
    const ma = ((sec / 60) % 30) / 30 * 6.283 - 1.5708; g.strokeStyle = '#2a2433'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(ma) * sr * 0.85, sy + Math.sin(ma) * sr * 0.85); g.stroke();
    const a = ((sec % 60) / 60) * 6.283 - 1.5708; g.strokeStyle = '#d3263a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.14, y - Math.sin(a) * r * 0.14); g.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.05, 0, 6.283); g.fillStyle = '#d3263a'; g.fill(); g.lineWidth = 1;
    const dw = Math.max(r * 1.7, 78), dh = Math.max(r * 0.42, 20);
    rr(x - dw / 2, y + r + 8, dw, dh, 5); g.fillStyle = '#0d0618'; g.fill(); g.strokeStyle = run ? 'rgba(124,240,180,.75)' : 'rgba(206,114,245,.6)'; g.stroke();
    g.fillStyle = '#7cf0b4'; g.font = mono(Math.max(13, r * 0.26)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fmtTime(sec), x, y + r + 8 + dh / 2 + 1); g.textBaseline = 'alphabetic';
  }
  /* glass water bath with a thermostat head (heater, stirrer, display); inner() draws what stands in it */
  function bath(x, y, W, H, T, inner) {
    g.fillStyle = TH.tint(.04); g.fillRect(x, y, W, H);
    if (inner) inner();
    const wy = y + H * 0.16;
    g.beginPath(); g.moveTo(x, wy);
    for (let i = 0; i <= 20; i++) g.lineTo(x + (W * i) / 20, wy + Math.sin(S.rt * 2.2 + i * 0.9) * 0.9);
    g.lineTo(x + W, y + H); g.lineTo(x, y + H); g.closePath(); g.fillStyle = TH.pick('rgba(90,160,230,.24)', 'rgba(70,140,210,.2)'); g.fill();
    g.strokeStyle = TH.pick('rgba(150,200,255,.45)', 'rgba(40,110,190,.45)'); g.beginPath(); g.moveTo(x, wy); for (let i = 0; i <= 20; i++) g.lineTo(x + (W * i) / 20, wy + Math.sin(S.rt * 2.2 + i * 0.9) * 0.9); g.stroke();
    g.strokeStyle = '#8a8296'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 6; i++) { const yy = y + H - 12 - i * 5; g.moveTo(x + W - 40, yy); g.lineTo(x + W - 30, yy); } g.stroke(); g.lineWidth = 1;
    g.beginPath(); g.rect(x, y, W, H); glassLine(2);
    g.font = mono(9); const fs = Math.max(9, 9.5 / U.s), hw = Math.max(30, g.measureText('00.0').width + 8), hx = x + W - 4 - hw, hh = fs + 8;
    g.fillStyle = TH.pick('#3b3050', '#b9b2c7'); rr(hx - 4, y - hh - 14, hw + 8, hh + 20, 4); g.fill();
    g.fillStyle = '#0d0618'; rr(hx, y - hh - 10, hw, hh, 2); g.fill(); g.fillStyle = '#ff8f6e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T.toFixed(1), hx + hw / 2, y - hh / 2 - 9); g.textBaseline = 'alphabetic';
    g.fillStyle = TH.pick('#7d7192', '#8c8499'); g.fillRect(hx + 8, y + 6, 4, H * 0.5); g.fillRect(hx + 20, y + 6, 3, H * 0.6);
    const ang = S.rt * 18; g.strokeStyle = TH.pick('#9d92b2', '#6f6880'); g.lineWidth = 2; g.beginPath(); g.moveTo(hx + 21.5 - Math.cos(ang) * 6, y + 6 + H * 0.6); g.lineTo(hx + 21.5 + Math.cos(ang) * 6, y + 6 + H * 0.6); g.stroke(); g.lineWidth = 1;
    label('thermostat bath', x + W / 2, y + H + 15, { size: 10.5 });
  }
  function stand(x, yb, H) { g.fillStyle = TH.stand; rr(x - 30, yb - 7, 60, 7, 2); g.fill(); g.fillStyle = TH.metal; g.fillRect(x - 2.5, yb - H, 5, H - 7); }
  function clamp(x, y, x2) { g.fillStyle = TH.stand; g.fillRect(x - 6, y - 6, 12, 12); g.fillStyle = TH.metal; g.fillRect(Math.min(x, x2), y - 2, Math.abs(x2 - x), 4); g.fillStyle = TH.pick('#6a5a86', '#7a738a'); g.fillRect(x2 - 9, y - 6, 4, 12); g.fillRect(x2 + 5, y - 6, 4, 12); }
  function tile(x, yb, W) { g.fillStyle = TH.pick('#f1eff4', '#ffffff'); g.fillRect(x - W / 2, yb - 5, W, 5); g.strokeStyle = TH.line(.3); g.strokeRect(x - W / 2, yb - 5, W, 5); }
  function stirrer(x, yb, W, H, on) {
    g.fillStyle = TH.pick('#463a5e', '#a9a2b8'); rr(x - W / 2, yb - H, W, H, 5); g.fill();
    g.fillStyle = '#eceaf2'; rr(x - W / 2 + 4, yb - H - 5, W - 8, 7, 3); g.fill(); g.strokeStyle = TH.line(.2); g.stroke();
    [-0.28, 0.28].forEach((f) => { g.beginPath(); g.arc(x + f * W, yb - H / 2 + 1, H * 0.22, 0, 6.283); g.fillStyle = TH.pick('#1f1830', '#57506a'); g.fill(); g.strokeStyle = TH.pick('#7a6f90', '#f0eef5'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + f * W, yb - H / 2 + 1); g.lineTo(x + f * W + H * 0.16, yb - H / 2 - H * 0.12); g.stroke(); g.lineWidth = 1; });
    g.beginPath(); g.arc(x, yb - H / 2 + 1, 2.5, 0, 6.283); g.fillStyle = on ? '#4dff9a' : '#55485f'; g.fill();
  }
  function stirBar(W, ang) { const L = W * 0.3, c = Math.cos(ang); g.strokeStyle = '#f4f2f8'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-(L / 2) * c, -4.5 - Math.sin(ang) * 1.5); g.lineTo((L / 2) * c, -4.5 + Math.sin(ang) * 1.5); g.stroke(); g.lineCap = 'butt'; g.lineWidth = 1; }
  /* conical (Erlenmeyer) flask, base centre at (x, yb). o: ly (liquid height), col, a, tilt, dx, vortex, bar (stir-bar angle), bub, ice, stopper, tint, splash */
  function flask(x, yb, H, o) {
    o = o || {}; const W = H * 0.86, nw = H * 0.26, sh = -H * 0.62, tilt = o.tilt || 0;
    const path = () => { g.beginPath(); g.moveTo(-nw / 2, -H); g.lineTo(-nw / 2, sh); g.lineTo(-W / 2 + 3, -7); g.quadraticCurveTo(-W / 2 - 1, 0, -W / 2 + 9, 0); g.lineTo(W / 2 - 9, 0); g.quadraticCurveTo(W / 2 + 1, 0, W / 2 - 3, -7); g.lineTo(nw / 2, sh); g.lineTo(nw / 2, -H); };
    g.save(); g.translate(x + (o.dx || 0), yb); g.rotate(tilt);
    path(); g.closePath(); g.fillStyle = TH.tint(.05); g.fill();
    if (o.ly > 0) {
      g.save(); path(); g.closePath(); g.clip();
      const ly = o.ly, sl = Math.tan(-tilt), dip = o.vortex || 0, vr = W * 0.12, surf = (xx) => -ly + xx * sl + dip * Math.exp(-((xx / vr) ** 2));
      const body = () => { g.beginPath(); g.moveTo(-W, surf(-W)); for (let xx = -W; xx <= W; xx += 3) g.lineTo(xx, surf(xx)); g.lineTo(W, 4); g.lineTo(-W, 4); g.closePath(); };
      const a = o.a == null ? 0.8 : o.a, lg = g.createLinearGradient(0, -ly, 0, 0);
      lg.addColorStop(0, rgba(o.col, a)); lg.addColorStop(1, rgba(mixHex(o.col, '#000000', 0.2), a + 0.1));
      body(); g.fillStyle = lg; g.fill();
      if (o.tint && o.tintA > 0) { body(); g.fillStyle = rgba(o.tint, o.tintA); g.fill(); }
      (o.splash || []).forEach((sp) => { const rad = 5 + sp.age * 70, al = sp.keep ? 0.55 : 0.8 * Math.exp(-sp.age / 0.45); if (al < 0.02) return; const yy = surf(sp.x) + 4 + sp.age * 30, rg = g.createRadialGradient(sp.x, yy, 0, sp.x, yy, rad); rg.addColorStop(0, rgba(sp.col, al)); rg.addColorStop(1, rgba(sp.col, 0)); g.fillStyle = rg; body(); g.fill(); });
      if (o.ice) { for (let i = 0; i < 3; i++) { const ix = (i - 1) * W * 0.18 + Math.sin(S.rt * 0.8 + i) * 2, iy = surf(ix) - 3; g.save(); g.translate(ix, iy); g.rotate(0.3 * i - 0.3); g.fillStyle = 'rgba(235,248,255,.75)'; g.strokeStyle = 'rgba(160,200,230,.9)'; rr(-6, -5, 12, 10, 2); g.fill(); g.stroke(); g.restore(); } }
      if (o.bub > 0.001) { const n = Math.min(14, Math.ceil(o.bub * 40)); for (let i = 0; i < n; i++) { const ph = (S.rt * (0.6 + o.bub * 3) + i * 0.37) % 1, bx = Math.sin(i * 7.3) * W * 0.3, by = -4 - ph * (ly - 6); g.fillStyle = 'rgba(255,255,255,' + (0.6 * (1 - ph * 0.6)).toFixed(3) + ')'; g.beginPath(); g.arc(bx, by, 1.4 + (i % 3) * 0.7, 0, 6.283); g.fill(); } }
      g.strokeStyle = rgba(mixHex(o.col, '#ffffff', 0.5), 0.7); g.lineWidth = 1.2; g.beginPath(); for (let xx = -W / 2; xx <= W / 2; xx += 3) { const yy = surf(xx); if (xx === -W / 2) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke(); g.lineWidth = 1;
      if (o.bar != null) stirBar(W, o.bar);
      g.restore();
    } else if (o.bar != null) stirBar(W, o.bar);
    path(); glassLine(1.7);
    g.beginPath(); g.moveTo(-nw / 2 - 3, -H); g.lineTo(nw / 2 + 3, -H); glassLine(2.2);
    g.strokeStyle = TH.hi(.2); g.lineWidth = 2; g.beginPath(); g.moveTo(-W / 2 + 11, -10); g.lineTo(-nw / 2 + 3, sh + 6); g.stroke(); g.lineWidth = 1;
    if (o.stopper) { g.fillStyle = TH.pick('#5b5168', '#6d6577'); g.beginPath(); g.moveTo(-nw / 2 - 2, -H - 9); g.lineTo(nw / 2 + 2, -H - 9); g.lineTo(nw / 2 - 1, -H + 9); g.lineTo(-nw / 2 + 1, -H + 9); g.closePath(); g.fill(); }
    g.restore();
    return { W, nw, top: yb - H };
  }
  /* beaker with spout; base centre at (x, yb), tilt about that point */
  function beaker(x, yb, W, H, o) {
    o = o || {}; const tilt = o.tilt || 0;
    const path = () => { g.beginPath(); g.moveTo(-W / 2 - 4, -H - 2); g.lineTo(-W / 2, -H + 4); g.lineTo(-W / 2, -3); g.quadraticCurveTo(-W / 2, 0, -W / 2 + 3, 0); g.lineTo(W / 2 - 3, 0); g.quadraticCurveTo(W / 2, 0, W / 2, -3); g.lineTo(W / 2, -H); };
    g.save(); g.translate(x, yb); g.rotate(tilt); g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    path(); g.closePath(); g.fillStyle = TH.tint(.05); g.fill();
    if (o.ly > 0.5) { g.save(); path(); g.closePath(); g.clip(); const sl = Math.tan(-tilt); g.beginPath(); g.moveTo(-W * 2, -o.ly - W * 2 * sl); g.lineTo(W * 2, -o.ly + W * 2 * sl); g.lineTo(W * 2, 5); g.lineTo(-W * 2, 5); g.closePath(); g.fillStyle = rgba(o.col, o.a || 0.75); g.fill(); g.restore(); }
    path(); glassLine(1.6);
    g.strokeStyle = TH.line(.35); for (let i = 1; i <= 3; i++) { g.beginPath(); g.moveTo(W / 2 - 9, -H * 0.22 * i); g.lineTo(W / 2 - 2, -H * 0.22 * i); g.stroke(); }
    if (o.lab) label(o.lab, 0, -H * 0.42, { size: 9.5 });
    g.restore(); g.globalAlpha = 1;
  }
  /* beaker that is picked up, tilted and poured into a target (tx, ty); t = seconds since the pour began */
  function pourBeaker(rest, tgt, t, col, lab, ly0) {
    const W = 40, H = 48, move = ease(t / 0.5), back = ease((t - 1.35) / 0.5), pf = cl((t - 0.5) / 0.8);
    let tilt = t < 0 ? 0 : t < 0.5 ? -0.4 * move : t < 1.35 ? lerp(-0.4, -1.12, ease((t - 0.5) / 0.35)) : lerp(-1.12, 0, back);
    const sp = (th) => ({ x: (-W / 2 - 4) * Math.cos(th) - (-H - 2) * Math.sin(th), y: (-W / 2 - 4) * Math.sin(th) + (-H - 2) * Math.cos(th) });
    const s = sp(tilt), ox = tgt.x + 3 - s.x, oy = tgt.y - 6 - s.y;
    const k = t < 0 ? 0 : t < 1.35 ? move : 1 - back, bx = lerp(rest.x, ox, k), by = lerp(rest.y, oy, k);
    const ly = t < 0 ? ly0 : Math.max(0, ly0 * (1 - pf));
    if (t > 0.55 && t < 1.4 && pf < 1) {
      const p = { x: bx + s.x, y: by + s.y }; g.strokeStyle = rgba(col, 0.75); g.lineWidth = 3 * (1 - pf * 0.5); g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(p.x - 3, p.y + 10, tgt.x + 1, tgt.y + 22); g.stroke(); g.lineWidth = 1;
    }
    beaker(bx, by, W, H, { tilt, ly, col, a: 0.6, lab: t < 0.1 || t > 1.9 ? lab : '' });
    return pf;
  }
  /* burette on a stand: yTop of the tube, length L, reading (mL from the top), titrant colour */
  function burette(x, yTop, L, read, col, open) {
    const tw = 11, y0 = yTop + 14, y50 = yTop + L - 40, yS = yTop + L - 24, yl = y0 + (y50 - y0) * Math.min(50, Math.max(0, read)) / 50;
    g.fillStyle = TH.tint(.05); g.fillRect(x - tw / 2, yTop, tw, yS - yTop);
    g.fillStyle = rgba(col, 0.62); g.fillRect(x - tw / 2 + 1, yl, tw - 2, yS - yl);
    g.strokeStyle = rgba(mixHex(col, '#000000', 0.35), 0.9); g.beginPath(); g.moveTo(x - tw / 2 + 1, yl - 1.5); g.quadraticCurveTo(x, yl + 3, x + tw / 2 - 1, yl - 1.5); g.stroke();
    g.strokeStyle = TH.line(.5); g.lineWidth = 0.8;
    for (let i = 0; i <= 50; i++) { const y = y0 + (y50 - y0) * i / 50, l = i % 10 === 0 ? 0.85 : i % 5 === 0 ? 0.6 : 0.35; g.beginPath(); g.moveTo(x - tw / 2, y); g.lineTo(x - tw / 2 + tw * l, y); g.stroke(); }
    g.lineWidth = 1; for (let i = 0; i <= 50; i += 10) label(String(i), x - tw / 2 - 4, y0 + (y50 - y0) * i / 50 + 3, { size: 8.5, align: 'right', col: TH.text(.55), wt: '500' });
    g.beginPath(); g.rect(x - tw / 2, yTop, tw, yS - yTop); glassLine(1.4);
    g.beginPath(); g.moveTo(x - tw / 2, yS); g.lineTo(x - 2, yS + 6); g.lineTo(x - 1.2, yTop + L); g.lineTo(x + 1.2, yTop + L); g.lineTo(x + 2, yS + 6); g.lineTo(x + tw / 2, yS); g.closePath(); g.fillStyle = rgba(col, 0.55); g.fill(); glassLine(1.2);
    g.fillStyle = TH.pick('#d7d0e4', '#9a93a8'); g.beginPath(); g.ellipse(x, yS + 3, 7, 4, 0, 0, 6.283); g.fill();
    g.fillStyle = TH.pick('#3a8fd8', '#2a6fb8'); if (open) rr(x - 2.5, yS - 8, 5, 22, 2); else rr(x + 4, yS + 0.5, 13, 5, 2); g.fill();
  }
  /* volumetric pipette with a rubber pipette filler: tip at (x, yTip), fill 0..1 up to the mark */
  function pipette(x, yTip, L, fill, col, alpha, ang) {
    g.save(); g.translate(x, yTip); g.rotate(ang || 0); x = 0; yTip = 0;
    const yB = yTip - L * 0.42, bh = L * 0.2, bw = 13, yMark = yTip - L * 0.82, yTop = yTip - L;
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha;
    const shape = () => { g.beginPath(); g.rect(x - 2, yB + bh / 2 - 1, 4, yTip - 4 - (yB + bh / 2 - 1)); g.moveTo(x - 2, yTip - 4); g.lineTo(x - 0.8, yTip); g.lineTo(x + 0.8, yTip); g.lineTo(x + 2, yTip - 4); g.closePath(); g.ellipse(x, yB, bw / 2, bh / 2, 0, 0, 6.283); g.rect(x - 2, yTop, 4, yB - bh / 2 + 1 - yTop); };
    shape(); g.fillStyle = TH.tint(.06); g.fill();
    if (fill > 0.005) { g.save(); shape(); g.clip(); const yl = lerp(yTip, yMark, fill); g.fillStyle = rgba(col, 0.75); g.fillRect(x - bw, yl, bw * 2, yTip - yl + 1); g.restore(); }
    shape(); glassLine(1.2);
    g.strokeStyle = TH.line(.8); g.beginPath(); g.moveTo(x - 4, yMark); g.lineTo(x + 4, yMark); g.stroke();
    g.fillStyle = '#b8323f'; g.beginPath(); g.ellipse(x, yTop - 13, 8, 13, 0, 0, 6.283); g.fill(); g.fillStyle = '#d9525e'; g.beginPath(); g.ellipse(x - 2.5, yTop - 17, 2.5, 5, 0, 0, 6.283); g.fill();
    g.fillStyle = '#6b6478'; g.fillRect(x - 3, yTop - 2, 6, 4);
    g.restore(); g.restore();
  }
  function thermometer(x, yTop, L, T) {
    g.fillStyle = TH.pick('rgba(255,255,255,.12)', 'rgba(255,255,255,.7)'); rr(x - 2.5, yTop, 5, L, 2.5); g.fill(); g.strokeStyle = TH.line(.5); g.stroke();
    const f = cl((T - 0) / 60); g.fillStyle = '#d3263a'; g.fillRect(x - 1, yTop + L - 4 - (L - 10) * f, 2, (L - 10) * f + 2);
    g.beginPath(); g.arc(x, yTop + L, 3.5, 0, 6.283); g.fill();
  }
  function stepFx(yTip, ySurf, active, slow, dropCol, x) {
    const F = S.fx, dt = U.dt;
    if (active) { F.spawn -= dt; if (F.spawn <= 0) { F.drops.push({ y: yTip, v: 0 }); F.spawn = slow ? 0.55 : 0.16; } }
    F.drops.forEach((d) => { d.v += 900 * dt; d.y += d.v * dt; if (d.y >= ySurf) { d.dead = true; F.splash.push({ x: (Math.random() - 0.5) * 8, age: 0, col: dropCol }); } });
    F.drops = F.drops.filter((d) => !d.dead); F.splash.forEach((s) => (s.age += dt)); F.splash = F.splash.filter((s) => s.age < 1.6).slice(-10);
    F.drops.forEach((d) => { g.fillStyle = rgba(dropCol, 0.9); g.beginPath(); g.arc(x, d.y, 2.2, 0, 6.283); g.fill(); g.strokeStyle = TH.line(.4); g.stroke(); });
  }

  // ---------- scene: clock reactions (iodine clock, persulfate clock)
  function sceneClock(yb) {
    const e = S.exp, c = S.clock, VW = U.VW, VH = U.VH;
    const sx = VW * 0.4, sw = 150, sh = 32, FH = Math.min(175, VH * 0.46), fyb = yb - sh - 5;
    stirrer(sx, yb, sw, sh, !!c);
    const pt = c ? (S.rt - c.r0) / AK : -1, pf = c ? ease((pt - 0.5) / 0.8) : 0;
    const blueStart = c && c.done ? Math.max(c.rDone, c.r0 + 1.4 * AK) : null, bp = blueStart != null ? cl((S.rt - blueStart) / 0.35) : 0;
    const col = bp > 0 ? mixHex('#eef2ea', '#121848', bp) : '#eef1ea', ly = FH * (0.2 + 0.16 * pf);
    const spin = c ? S.rt * 26 : 0;
    const f = flask(sx, fyb, FH, { ly, col, a: bp > 0 ? 0.55 + 0.4 * bp : 0.45, bar: spin, vortex: c && !reduce ? 4 : 0 });
    thermometer(sx + f.nw * 0.2, f.top - 30, FH * 0.95, S.clock ? S.clock.T : S.p.T);
    label(S.p.T + ' °C', sx + f.nw * 0.2 + 8, f.top - 22, { size: 10, align: 'left', col: TH.text(.75) });
    label(e.cv.flask, sx, yb + 17, { size: 10.5 });
    const rest = { x: sx - sw / 2 - 52, y: yb };
    if (!c || pt < 2.4) pourBeaker(rest, { x: sx - f.nw * 0.15, y: f.top }, c ? pt : -1, '#f4f6f0', e.cv.pour, 34);
    else beaker(rest.x, rest.y, 40, 48, { ly: 0, lab: e.cv.pour });
    const swR = Math.min(52, VW * 0.08), swX = VW - swR - 22, swY = swR + 30;
    stopwatch(swX, swY, swR, c ? (c.done ? c.tEnd : c.t) : 0, c && !c.done);
    let cap = '';
    if (!c) cap = 'Conical flask on a white stirrer top: ' + e.cv.flask + '. Beaker: ' + e.cv.pour + ' solution. Press Mix: pour, start the watch, stir.';
    else if (pt < 1.4) cap = 'Pouring the ' + e.cv.pour + ' in and starting the stopwatch at the moment of mixing.';
    else if (!c.done) cap = 'Stirring. Colourless: thiosulfate removes the iodine as fast as it forms.';
    else if (bp < 1) cap = 'Thiosulfate used up: the starch-iodine colour appears all at once.';
    else cap = 'Blue-black at t = ' + c.tEnd.toFixed(1) + ' s. Stop the watch and record the time.';
    caption(cap, swX - swR - 24);
  }

  // ---------- scene: aliquot withdrawal, quenching and titration
  const TITR = {
    h2o2: { vol: '5 mL', quench: 'ice-cold dil. H₂SO₄', titrant: '0.02 M KMnO₄', tcol: '#5e0b66', drop: '#a020b0', end: '#f0a6d8', rx: '#e2b260', rxA: 0.55, ice: true, add: 'H₂O₂', first: 'FeCl₃ solution', ind: 'first permanent pale pink' },
    ester: { vol: '5 mL', quench: 'ice-cold water', titrant: '0.2000 M NaOH', tcol: '#e6eef4', drop: '#e0389a', end: '#f6b6d8', rx: '#dbeef5', rxA: 0.45, ice: true, add: 'ester', first: '0.45 M HCl', ind: 'first permanent faint pink (phenolphthalein)' },
    'ester-naoh': { vol: '10.0 mL', quench: '20.0 mL 0.0200 M HCl', titrant: '0.0200 M NaOH', tcol: '#e6eef4', drop: '#e0389a', end: '#f6b6d8', rx: '#dbeef5', rxA: 0.45, ice: false, add: 'NaOH', first: 'ethyl acetate', ind: 'first permanent pink (phenolphthalein)' },
  };
  function sceneTitr(yb) {
    const e = S.exp, Z = TITR[e.id], VW = U.VW, VH = U.VH, m = S.model, at = animT(), A = S.anim;
    const bx = 22, bw = Math.min(215, VW * 0.3), bH = 150, by = yb - bH, RH = 128;
    const rfx = bx + bw * 0.42, rTop = yb - 8 - RH;
    const top = Math.max(0, VH - 400), stX = VW * 0.565, bX = stX + 38, FH = 104, bTop = 30 + top, bL = yb - FH + 8 - bTop;
    const swR = Math.min(50, VW * 0.075), swX = VW - swR - 20, swY = swR + 30;
    stand(stX, yb, yb - bTop + 10); clamp(stX, bTop + bL * 0.3, bX);
    const sT = S.startR != null ? (S.rt - S.startR) / AK : 9;
    const rxCol = Z.rx, rxLy = RH * (0.26 + (m ? 0.1 * ease((sT - 0.5) / 0.8) : 0));
    const dipping = A && at < 3.9, pipIn = A && at < 1.6;
    bath(bx, by, bw, bH, S.p.T, () => {
      g.save(); g.fillStyle = TH.metal; g.fillRect(bx + 6, by - 58, 4, bH + 58); g.restore();
      flask(rfx, yb - 8, RH, { ly: rxLy, col: rxCol, a: Z.rxA, stopper: !dipping && !(sT < 2), bub: m && e.id === 'h2o2' ? e.rate(m, S.disp) : 0 });
      clamp(bx + 8, rTop + 12, rfx);
    });
    label('reaction mixture', rfx, by - 12 - Math.max(10, 9.5 / U.s), { size: 10 });
    const qx = bX, qyb = yb - 5; tile(qx, yb, FH * 1.15);
    const base = FH * 0.2, inAli = A ? (at < 2.4 ? 0 : ease((at - 2.4) / 1.0)) : 0;
    const titre = A ? (at < 3.9 ? 0 : A.v * (1 - Math.pow(1 - cl((at - 3.9) / 4.5), 1.6))) : 0;
    const qLy = base + (A ? FH * 0.1 * inAli + FH * 0.004 * titre : 0), done = A && at >= 8.4;
    const swirl = A && at > 3.9 && at < 8.4 && !reduce, ph = S.rt * 6.283 * 1.4;
    const endA = A ? cl((at - 7.7) / 0.7) : 0;
    let sp = [];
    if (A && at > 3.9 && at < 8.6) sp = S.fx.splash.map((s) => ({ x: s.x, age: s.age, col: Z.drop }));
    const qf = flask(qx, qyb, FH, { ly: qLy, col: '#e4f1f8', a: 0.42, ice: Z.ice && !(A && at > 3.9), tilt: swirl ? Math.sin(ph) * 0.05 : 0, dx: swirl ? Math.sin(ph) * 3 : 0, vortex: swirl ? 3 : 0, tint: Z.end, tintA: A ? endA * 0.5 : 0, splash: sp });
    const bRead = A ? titre : S.last != null ? S.last : 0;
    burette(bX, bTop, bL, bRead, Z.tcol, A && at > 3.9 && at < 8.4);
    stepFx(bTop + bL, qyb - qLy, A && at > 3.95 && at < 8.3, at > 7.0, e.id === 'h2o2' ? Z.tcol : '#dfe9f2', bX);
    label(Z.titrant, bX + 12, bTop + bL * 0.5, { size: 10, align: 'left' });
    label(Z.quench, qx, yb + 17, { size: 10 });
    if (A && at < 4.6) {
      const PL = 150, tipR = yb - 8 - rxLy + 10, tipQ = qf.top + 40;
      let px = rfx + 2, py = tipR - 40 * (1 - ease(at / 0.5)), fill = 0, al = 1, ang = 0;
      if (at >= 0.5 && at < 1.6) fill = ease((at - 0.5) / 1.0);
      if (at >= 1.6) { const k = ease((at - 1.6) / 0.8); fill = 1; px = lerp(rfx + 2, qx + 9, k); py = lerp(tipR, tipQ, k) - Math.sin(k * Math.PI) * 60; ang = 0.22 * k; }
      if (at >= 2.4) { px = qx + 9; py = tipQ; ang = 0.22; fill = 1 - ease((at - 2.4) / 1.0); }
      if (at >= 3.4) { py = tipQ - 70 * ease((at - 3.4) / 0.5); al = 1 - ease((at - 3.4) / 1.0); }
      pipette(px, py, PL, fill, Z.rx, al, ang);
      if (at >= 2.5 && at < 3.4) { g.strokeStyle = rgba('#cfe4ee', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px, qyb - qLy); g.stroke(); g.lineWidth = 1; }
    }
    if (done && S.last !== A.v) S.last = A.v;
    stopwatch(swX, swY, swR, S.disp * 60, Math.abs(S.disp - S.t) > 1e-3);
    let cap;
    const adv = Math.abs(S.disp - S.t) > 1e-3;
    if (!m) cap = 'Reaction flask (' + Z.first + ') in the thermostat bath. Start: add the ' + Z.add + ', mix, start the stopwatch.';
    else if (sT < 2) cap = 'Adding the ' + Z.add + ' and starting the stopwatch (t = 0).';
    else if (A && A.at === S.t && at < 1.6) cap = (A.kind === 'inf' ? 'Infinity sample: ' : 't = ' + A.at + ' min: ') + 'pipette out ' + Z.vol + ' with the pipette filler.';
    else if (A && A.at === S.t && at < 3.9) cap = 'Run it into ' + Z.quench + ' to stop the reaction.';
    else if (A && A.at === S.t && at < 8.4) cap = 'Titrate with ' + Z.titrant + ' at once: swirl, then dropwise near the end point.';
    else if (A && A.at === S.t) cap = 'End point: ' + Z.ind + '. Titre = ' + A.v.toFixed(2) + ' mL' + (A.kind === 'inf' ? ' (V∞).' : ' at t = ' + A.at + ' min.');
    else if (adv) cap = 'The reaction goes on in the bath while the stopwatch runs.';
    else cap = 't = ' + S.t + ' min. Take a sample, or let more time pass.';
    caption(cap, top > 70 ? swX - swR - 24 : stX - 40);
  }

  // ---------- scene: O2 collected over water in a gas burette (H2O2 + KI)
  function sceneGas(yb) {
    const e = S.exp, VW = U.VW, m = S.model, A = S.anim, at = animT();
    const bx = 22, bw = Math.min(200, VW * 0.28), bH = 140, by = yb - bH, RH = 118, rfx = bx + bw * 0.45, rTop = yb - 8 - RH;
    const tX = VW * 0.45, tW = Math.min(175, VW * 0.26), tH = 72, wl = yb - tH + 16;
    const top = Math.max(0, U.VH - 400), gX = tX + tW * 0.58, gTop = 26 + top, gBot = yb - 30, y0 = gTop + 16, y50 = wl - 18;
    const swR = Math.min(50, VW * 0.075), swX = VW - swR - 20, swY = swR + 30;
    const sT = S.startR != null ? (S.rt - S.startR) / AK : 9;
    const V = m ? (A && A.kind === 'inf' && at > 0.3 ? A.v : m.Vinf * (1 - Math.exp(-m.k * S.disp))) : 0;
    const rate = m ? e.rate(m, S.disp) : 0, pouring = m && sT < 1.9;
    bath(bx, by, bw, bH, S.p.T, () => {
      g.fillStyle = TH.metal; g.fillRect(bx + 6, by - 58, 4, bH + 58);
      flask(rfx, yb - 8, RH, { ly: RH * (m ? 0.26 + 0.08 * ease((sT - 0.5) / 0.8) : 0.26), col: m ? '#f0dfa8' : '#eef1ea', a: 0.5, stopper: !pouring, bub: pouring ? 0 : rate });
      clamp(bx + 8, rTop + 12, rfx);
    });
    const sy = rTop - 9, tubeY = sy - 50;
    g.strokeStyle = TH.line(.55); g.lineWidth = 3; g.beginPath(); g.moveTo(rfx, pouring ? tubeY + 20 : sy + 6); g.lineTo(rfx, tubeY); g.quadraticCurveTo(rfx, tubeY - 8, rfx + 8, tubeY - 8); g.lineTo(gX - 34, tubeY - 8); g.quadraticCurveTo(gX - 26, tubeY - 8, gX - 26, tubeY); g.lineTo(gX - 26, gBot + 8); g.quadraticCurveTo(gX - 26, gBot + 16, gX - 16, gBot + 16); g.lineTo(gX - 4, gBot + 16); g.lineTo(gX - 4, gBot + 6); g.stroke(); g.lineWidth = 1;
    g.fillStyle = TH.tint(.05); g.fillRect(tX, yb - tH, tW, tH);
    g.fillStyle = TH.pick('rgba(90,160,230,.26)', 'rgba(70,140,210,.22)'); g.fillRect(tX, wl, tW, yb - wl);
    const tw = 14, yl = y0 + (y50 - y0) * Math.min(50, V) / 50;
    g.fillStyle = TH.pick('rgba(90,160,230,.3)', 'rgba(70,140,210,.26)'); g.fillRect(gX - tw / 2 + 1, yl, tw - 2, gBot - yl);
    g.strokeStyle = TH.pick('rgba(150,200,255,.8)', 'rgba(40,110,190,.8)'); g.beginPath(); g.moveTo(gX - tw / 2 + 1, yl + 2); g.quadraticCurveTo(gX, yl - 2, gX + tw / 2 - 1, yl + 2); g.stroke();
    g.strokeStyle = TH.line(.5); g.lineWidth = 0.8;
    for (let i = 0; i <= 50; i++) { const y = y0 + (y50 - y0) * i / 50, l = i % 10 === 0 ? 0.8 : i % 5 === 0 ? 0.55 : 0.3; g.beginPath(); g.moveTo(gX + tw / 2, y); g.lineTo(gX + tw / 2 - tw * l, y); g.stroke(); }
    g.lineWidth = 1; for (let i = 0; i <= 50; i += 10) label(String(i), gX + tw / 2 + 4, y0 + (y50 - y0) * i / 50 + 3, { size: 8.5, align: 'left', col: TH.text(.55), wt: '500' });
    g.beginPath(); g.moveTo(gX - tw / 2, gBot); g.lineTo(gX - tw / 2, gTop + 5); g.quadraticCurveTo(gX - tw / 2, gTop, gX, gTop); g.quadraticCurveTo(gX + tw / 2, gTop, gX + tw / 2, gTop + 5); g.lineTo(gX + tw / 2, gBot); glassLine(1.5);
    if (rate > 0.001) { const n = Math.min(10, Math.ceil(rate * 30)); for (let i = 0; i < n; i++) { const ph = (S.rt * (0.5 + rate * 2.5) + i / n) % 1, yy = lerp(gBot + 4, yl + 3, ph); g.fillStyle = 'rgba(255,255,255,' + (0.75 * (1 - ph * 0.5)).toFixed(3) + ')'; g.beginPath(); g.arc(gX + Math.sin(i * 5.1 + ph * 6) * 2.5, yy, 1.8, 0, 6.283); g.fill(); } }
    g.beginPath(); g.rect(tX, yb - tH, tW, tH); glassLine(1.8);
    const stX = tX + tW + 24; stand(stX, yb, yb - gTop + 6); clamp(stX, y0 + (y50 - y0) * 0.25, gX);
    label('gas burette', gX, gTop - 8, { size: 10 }); label('trough of water', tX + tW / 2, yb + 17, { size: 10 });
    if (A && A.kind === 'sample' && at < 3.2) {
      const ey = y0 + (y50 - y0) * Math.min(50, A.v) / 50;
      g.setLineDash([4, 3]); g.strokeStyle = TH.accent; g.beginPath(); g.moveTo(gX - 60, ey); g.lineTo(gX + 30, ey); g.stroke(); g.setLineDash([]);
      g.strokeStyle = TH.accent; g.lineWidth = 1.5; g.beginPath(); g.ellipse(gX - 70, ey, 8, 5, 0, 0, 6.283); g.stroke(); g.beginPath(); g.arc(gX - 68, ey, 2.4, 0, 6.283); g.fillStyle = TH.accent; g.fill(); g.lineWidth = 1;
    }
    stopwatch(swX, swY, swR, S.disp * 60, Math.abs(S.disp - S.t) > 1e-3);
    let cap;
    const adv = Math.abs(S.disp - S.t) > 1e-3;
    if (!m) cap = 'KI solution in a stoppered flask in the bath; the delivery tube leads under a water-filled gas burette. Start: add the H₂O₂.';
    else if (sT < 2) cap = 'H₂O₂ added, stopper in, stopwatch started (t = 0).';
    else if (A && A.kind === 'sample' && A.at === S.t && at < 3.2) cap = 'Read the water level at eye level: ' + A.v.toFixed(1) + ' mL of O₂ at t = ' + A.at + ' min.';
    else if (A && A.kind === 'inf' && at < 4) cap = 'No more bubbles: V∞ = ' + A.v.toFixed(1) + ' mL.';
    else if (adv) cap = 'Oxygen bubbles up into the gas burette and pushes the water down.';
    else cap = 't = ' + S.t + ' min. Read the volume, or let more time pass.';
    caption(cap, top > 70 ? swX - swR - 24 : tX - 10);
  }

  // ---------- scene: conductometric saponification
  function sceneCond(yb) {
    const VW = U.VW, m = S.model, A = S.anim, at = animT();
    const sx = VW * 0.22, sw = 160, sh = 30, vH = 120, vW = 104, vyb = yb - sh - 5;
    const swR = Math.min(50, VW * 0.075), swX = VW - swR - 20, swY = swR + 30;
    const sT = S.startR != null ? (S.rt - S.startR) / AK : 9;
    stirrer(sx, yb, sw, sh, !!m);
    const ox = sx - vW / 2, oy = vyb - vH, ix = ox + 9, iw = vW - 18;
    g.fillStyle = TH.pick('rgba(90,160,230,.22)', 'rgba(70,140,210,.18)'); rr(ox, oy, vW, vH, 6); g.fill();
    g.beginPath(); g.rect(ix, oy - 6, iw, vH - 3); g.fillStyle = TH.pick('rgba(34,18,59,.88)', 'rgba(244,241,250,.9)'); g.fill();
    const ly = vH * (m ? 0.4 + 0.16 * ease((sT - 0.5) / 0.8) : 0.4), sy = vyb - 9 - ly;
    g.fillStyle = 'rgba(220,236,245,.42)'; g.fillRect(ix + 1, sy, iw - 2, vyb - 9 - sy);
    const spin = m ? S.rt * 24 : 0; g.save(); g.translate(sx, vyb - 9); stirBar(iw, spin); g.restore();
    if (m && !reduce) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(ix + 2, sy); g.quadraticCurveTo(sx, sy + 7, ix + iw - 2, sy); g.stroke(); }
    g.beginPath(); g.rect(ix, oy - 6, iw, vH - 3); glassLine(1.2); rr(ox, oy, vW, vH, 6); glassLine(1.8);
    g.strokeStyle = TH.pick('#6a8fb8', '#5a7fa8'); g.lineWidth = 4; g.beginPath(); g.moveTo(ox + vW, vyb - 14); g.lineTo(ox + vW + 8, vyb - 14); g.lineTo(ox + vW + 8, yb); g.moveTo(ox + vW, oy + 14); g.lineTo(ox + vW + 18, oy + 14); g.lineTo(ox + vW + 18, yb); g.stroke(); g.lineWidth = 1;
    label('water jacket from thermostat, ' + S.p.T + ' °C', 8, yb + 17, { size: 10, align: 'left' });
    const cx = sx + 12, cTop = oy - 70, cBot = vyb - 30;
    stand(ox - 18 < 34 ? 34 : ox - 18, yb, yb - cTop + 20);
    g.fillStyle = TH.tint(.08); rr(cx - 6, cTop, 12, cBot - cTop - 12, 3); g.fill(); g.beginPath(); g.moveTo(cx - 6, cBot - 12); g.lineTo(cx - 11, cBot); g.lineTo(cx + 11, cBot); g.lineTo(cx + 6, cBot - 12); g.closePath(); g.fill(); glassLine(1.3); rr(cx - 6, cTop, 12, cBot - cTop - 12, 3); glassLine(1.3);
    g.fillStyle = '#2b2630'; g.fillRect(cx - 8, cBot - 10, 3, 9); g.fillRect(cx + 5, cBot - 10, 3, 9);
    clamp(ox - 18 < 34 ? 34 : ox - 18, cTop + 18, cx);
    const fsS = Math.max(9, 9.5 / U.s), fsB = Math.max(19, 12 / U.s), lcdH = fsB + fsS + 14;
    const mx = Math.max(sx + vW / 2 + 72, VW * 0.5), mw = Math.min(180, swX - swR - mx - 10), mh = lcdH + 30 + fsS * 1.6, my = yb - mh;
    g.strokeStyle = TH.pick('#a89cc0', '#3a3442'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cTop); g.bezierCurveTo(cx, cTop - 40, mx - 30, my + 20, mx, my + 30); g.stroke(); g.lineWidth = 1;
    g.fillStyle = TH.pick('#3d3253', '#d9d4e2'); rr(mx, my, mw, mh, 8); g.fill(); g.strokeStyle = TH.line(.3); g.stroke();
    g.fillStyle = '#b9d0a4'; rr(mx + 8, my + 10, mw - 16, lcdH, 4); g.fill();
    const live = m ? (A && A.kind === 'sample' && at < 3 ? A.v : L.saponKappa(m.a, m.k, S.disp) * (1 + (reduce ? 0 : Math.sin(S.rt * 3.1) * 0.0004))) : null;
    g.fillStyle = '#1d2a14'; g.font = mono(9); const uw = g.measureText('mS/cm').width;
    g.textAlign = 'right'; g.fillText('mS/cm', mx + mw - 14, my + 14 + fsB); g.font = '700 ' + fsB.toFixed(1) + 'px ui-monospace, Menlo, Consolas, monospace'; g.fillText(live == null ? '-.---' : live.toFixed(3), mx + mw - 18 - uw, my + 14 + fsB);
    g.font = mono(9); g.textAlign = 'left'; g.fillText((m ? S.p.T.toFixed(1) : '--.-') + ' °C', mx + 14, my + 18 + fsB + fsS);
    if (A && A.kind === 'sample' && A.at === S.t && at < 3) { g.textAlign = 'right'; g.fillText('HOLD', mx + mw - 14, my + 18 + fsB + fsS); }
    [0.25, 0.5, 0.75].forEach((f) => { rr(mx + mw * f - 9, my + lcdH + 16, 18, 8, 3); g.fillStyle = TH.pick('#6a5c82', '#b2abbf'); g.fill(); });
    label('conductivity meter', mx + mw / 2, my + mh - 8, { size: 9.5, col: TH.text(.75) });
    stopwatch(swX, swY, swR, S.disp, Math.abs(S.disp - S.t) > 1e-3);
    let cap;
    const adv = Math.abs(S.disp - S.t) > 1e-3;
    if (!m) cap = 'Ethyl acetate in the jacketed vessel on the stirrer, with the dip cell in place. Start: pour in the NaOH and start the stopwatch.';
    else if (sT < 2) cap = 'NaOH poured in with stirring; stopwatch started (t = 0).';
    else if (A && A.kind === 'sample' && A.at === S.t && at < 3) cap = 'Reading at t = ' + A.at + ' s: κ = ' + A.v.toFixed(3) + ' mS/cm.';
    else if (adv) cap = 'OH⁻ is being replaced by slower acetate ions: κ falls.';
    else cap = 't = ' + S.t + ' s. Take a reading, or let more time pass.';
    caption(cap, swX - swR - 24);
    if (m && sT < 1.9) pourBeaker({ x: sx + vW / 2 + 48, y: yb }, { x: ix + iw * 0.72, y: oy - 8 }, sT, '#e4f1f8', 'NaOH', 30);
    else if (!m) beaker(sx + vW / 2 + 48, yb, 40, 48, { ly: 30, col: '#e4f1f8', a: 0.5, lab: 'NaOH' });
  }

  // ---------- scene: polarimeter (sucrose inversion)
  function curAna() {
    const A = S.anim; if (!A || A.v == null) return S.ana;
    const p = cl(animT() / 2.2), base = lerp(A.from, A.v, ease(p));
    return base + (reduce ? 0 : Math.sin(p * Math.PI * 2) * 1.2 * (1 - p));
  }
  function scenePolar(yb) {
    const VW = U.VW, VH = U.VH, m = S.model, A = S.anim, at = animT();
    const sT = S.startR != null ? (S.rt - S.startR) / AK : 9;
    const alpha = m ? (A && A.kind === 'inf' && at > 0.2 ? m.Vinf_read : m.ainf + (m.a0 - m.ainf) * Math.exp(-m.k * S.disp)) : 0;
    const phi = curAna(); if (A && at > 2.2) S.ana = A.v;
    const cy = Math.max(118, VH * 0.3), x0 = 24, x1 = VW - 24, span = x1 - x0;
    const xs = { lamp: x0, pol: x0 + span * 0.16, tube: x0 + span * 0.26, tubeE: x0 + span * 0.7, ana: x0 + span * 0.74, eye: x0 + span * 0.88 };
    g.fillStyle = TH.stand; rr(x0 + 20, cy + 40, span - 40, 8, 3); g.fill(); g.fillRect(x0 + span * 0.2, cy + 18, 8, 24); g.fillRect(x0 + span * 0.8, cy + 18, 8, 24);
    g.strokeStyle = 'rgba(255,210,90,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(xs.lamp + 50, cy); g.lineTo(xs.eye, cy); g.stroke(); g.lineWidth = 1;
    const glow = g.createRadialGradient(xs.lamp + 26, cy, 2, xs.lamp + 26, cy, 40); glow.addColorStop(0, 'rgba(255,214,80,.9)'); glow.addColorStop(1, 'rgba(255,190,40,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(xs.lamp + 26, cy, 40, 0, 6.283); g.fill();
    g.fillStyle = TH.pick('#3d3253', '#8c8499'); rr(xs.lamp, cy - 30, 52, 60, 6); g.fill(); g.fillStyle = '#ffcf4a'; rr(xs.lamp + 40, cy - 9, 12, 18, 2); g.fill();
    label('Na lamp', xs.lamp, cy + 60, { size: 10, align: 'left' });
    g.fillStyle = TH.pick('#5a4c74', '#a49db3'); rr(xs.pol - 14, cy - 15, 34, 30, 4); g.fill(); label('polariser', xs.pol + 3, cy - 22, { size: 10 });
    const tl = xs.tubeE - xs.tube;
    g.fillStyle = TH.pick('rgba(90,160,230,.18)', 'rgba(70,140,210,.16)'); rr(xs.tube, cy - 17, tl, 34, 8); g.fill();
    const fillA = m ? cl((sT - 0.2) / 1.2) : 0;
    g.fillStyle = 'rgba(230,240,246,' + (0.15 + 0.4 * fillA).toFixed(3) + ')'; g.fillRect(xs.tube + 8, cy - 8, (tl - 16) * (m ? Math.max(0.02, fillA) : 1), 16);
    g.beginPath(); g.rect(xs.tube + 8, cy - 8, tl - 16, 16); glassLine(1.2); rr(xs.tube, cy - 17, tl, 34, 8); glassLine(1.6);
    g.fillStyle = TH.metal; g.fillRect(xs.tube - 2, cy - 12, 8, 24); g.fillRect(xs.tubeE - 6, cy - 12, 8, 24);
    g.strokeStyle = TH.pick('#6a8fb8', '#5a7fa8'); g.lineWidth = 3.5; g.beginPath(); g.moveTo(xs.tube + 20, cy - 17); g.lineTo(xs.tube + 20, cy - 34); g.moveTo(xs.tubeE - 20, cy - 17); g.lineTo(xs.tubeE - 20, cy - 34); g.stroke(); g.lineWidth = 1;
    label('2 dm tube, jacket ' + S.p.T + ' °C', (xs.tube + xs.tubeE) / 2, cy - 40, { size: 10 });
    g.fillStyle = TH.pick('#5a4c74', '#a49db3'); rr(xs.ana - 6, cy - 15, 30, 30, 4); g.fill();
    g.fillStyle = TH.pick('#d6cfe4', '#7d768c'); g.beginPath(); g.ellipse(xs.ana + 10, cy, 6, 44, 0, 0, 6.283); g.fill(); g.strokeStyle = TH.line(.4); g.stroke();
    for (let i = -8; i <= 8; i++) { const yy = cy + Math.sin((i * 5 - phi) * Math.PI / 90) * 42; g.strokeStyle = '#2a2433'; g.beginPath(); g.moveTo(xs.ana + 5, yy); g.lineTo(xs.ana + 10, yy); g.stroke(); }
    g.fillStyle = TH.pick('#5a4c74', '#a49db3'); rr(xs.ana + 18, cy - 10, xs.eye - xs.ana - 18, 20, 3); g.fill(); rr(xs.eye - 4, cy - 13, 22, 26, 4); g.fill();
    g.fillStyle = TH.pick('#2b2140', '#6c6580'); g.beginPath(); g.arc(xs.ana + 26, cy + 26, 9, 0, 6.283); g.fill();
    g.strokeStyle = TH.metal; g.lineWidth = 2; g.beginPath(); g.moveTo(xs.ana + 26, cy + 26); g.lineTo(xs.ana + 26 + Math.cos(phi / 8) * 8, cy + 26 + Math.sin(phi / 8) * 8); g.stroke(); g.lineWidth = 1;
    label('analyser + scale', xs.ana + 10, cy + 64, { size: 10 }); label('eyepiece', xs.eye + 7, cy - 20, { size: 10 });
    const rowY = Math.min(VH - 26 - 30 - Math.min(70, VH * 0.17), cy + 62 + Math.min(70, VH * 0.17)), R = Math.min(70, VH * 0.17, VW * 0.11);
    const dX = VW * 0.17 + 10, fX = VW * 0.42, swR = Math.min(46, VW * 0.07), swX = VW - swR - 26;
    g.save(); g.beginPath(); g.arc(dX, rowY, R, 0, 6.283); g.fillStyle = '#f3efe4'; g.fill(); g.clip();
    for (let d = -40; d <= 40; d++) {
      const a = (d - phi) * (Math.PI / 60) - Math.PI / 2, l = d % 10 === 0 ? 0.2 : d % 5 === 0 ? 0.13 : 0.07;
      g.strokeStyle = '#2a2433'; g.lineWidth = d % 5 === 0 ? 1.3 : 0.7; g.beginPath(); g.moveTo(dX + Math.cos(a) * R * 0.97, rowY + Math.sin(a) * R * 0.97); g.lineTo(dX + Math.cos(a) * R * (0.97 - l), rowY + Math.sin(a) * R * (0.97 - l)); g.stroke();
      if (d % 10 === 0) { g.fillStyle = '#2a2433'; g.font = '600 ' + Math.max(8, R * 0.15).toFixed(1) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d).replace('-', '−'), dX + Math.cos(a) * R * 0.62, rowY + Math.sin(a) * R * 0.62); g.textBaseline = 'alphabetic'; }
    }
    g.restore(); g.lineWidth = 1;
    g.beginPath(); g.arc(dX, rowY, R, 0, 6.283); g.strokeStyle = TH.line(.5); g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
    g.fillStyle = TH.accent; g.beginPath(); g.moveTo(dX, rowY - R - 2); g.lineTo(dX - 6, rowY - R - 12); g.lineTo(dX + 6, rowY - R - 12); g.closePath(); g.fill();
    label('scale: ' + (phi >= 0 ? '+' : '−') + Math.abs(phi).toFixed(2) + '°', dX, rowY + R + 16, { size: 10.5 });
    const fr = Math.min(R * 0.85, 56), dlt = 4 * Math.PI / 180, diff = (phi - alpha) * Math.PI / 180, s3 = Math.sin(40 * Math.PI / 180) ** 2;
    const bL = 0.1 + 0.9 * Math.sqrt(cl(Math.sin(diff + dlt) ** 2 / s3)), bR = 0.1 + 0.9 * Math.sqrt(cl(Math.sin(diff - dlt) ** 2 / s3));
    g.save(); g.beginPath(); g.arc(fX, rowY, fr, 0, 6.283); g.clip();
    g.fillStyle = '#0b0806'; g.fillRect(fX - fr, rowY - fr, fr * 2, fr * 2);
    g.fillStyle = rgba('#ffc83a', bL); g.fillRect(fX - fr, rowY - fr, fr, fr * 2); g.fillStyle = rgba('#ffc83a', bR); g.fillRect(fX, rowY - fr, fr, fr * 2);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.moveTo(fX, rowY - fr); g.lineTo(fX, rowY + fr); g.stroke(); g.restore();
    g.beginPath(); g.arc(fX, rowY, fr, 0, 6.283); g.strokeStyle = TH.line(.5); g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
    label('field of view', fX, rowY + fr + 16, { size: 10.5 });
    stopwatch(swX, rowY - 10, swR, S.disp * 60, Math.abs(S.disp - S.t) > 1e-3);
    let cap;
    const adv = Math.abs(S.disp - S.t) > 1e-3;
    if (!m) cap = 'Sodium lamp warmed up. Start: mix the sucrose with the HCl, fill the tube, start the stopwatch.';
    else if (sT < 1.6) cap = 'Mixed: filling the polarimeter tube (no air bubble in the light path).';
    else if (A && A.at === S.t && at < 2.2) cap = 'Turning the analyser until both halves of the field match.';
    else if (A && A.at === S.t) cap = 'Halves equal: α = ' + (A.v >= 0 ? '+' : '−') + Math.abs(A.v).toFixed(2) + '°' + (A.kind === 'inf' ? ' (α∞).' : ' at t = ' + A.at + ' min.');
    else if (adv) cap = 'Sucrose is inverting: the rotation drifts towards negative values.';
    else cap = 't = ' + S.t + ' min. Match the field and read α, or let more time pass.';
    caption(cap, VW - 20);
  }

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth || 760, h = Math.round(w * (w < 560 ? 0.82 : 0.5));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    return { w, h, dpr };
  }
  function frame(now) {
    const { w, h, dpr } = size();
    const raw = S.lastNow == null ? 0.016 : Math.max(0, (now - S.lastNow) / 1000); S.lastNow = now;
    const dt = Math.min(0.05, raw), e = S.exp; U.dt = dt; S.rt += dt; S.tt += dt;
    if (e.type === 'clock') {
      const c = S.clock;
      if (c && !c.done) { c.t += Math.min(0.25, raw) * (S.speed || 10); if (c.t >= c.tEnd) { c.t = c.tEnd; c.done = true; c.rDone = S.rt; S.rows.push({ a: c.a, b: c.b, T: c.T, t: c.tEnd }); tableUI(); actionsUI(); $('msg').innerHTML = '<div class="callout">Blue-black! Time = ' + c.tEnd.toFixed(1) + ' s. Change one condition and run again.</div>'; } readouts(); }
    } else {
      if (S.t < S.disp) S.disp = S.t;
      else if (S.t > S.disp) { const d = S.t - S.disp; S.disp += Math.max(d * (1 - Math.exp(-dt * (reduce ? 12 : 2.6))), Math.min(d, (S.t || 1) * 0.002)); if (S.t - S.disp < 1e-3) S.disp = S.t; }
    }
    U.s = Math.min(h / 400, w / 620); U.VW = w / U.s; U.VH = h / U.s;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); TH.bg(g, w, h); g.scale(U.s, U.s);
    const yb = bench(), f = fam();
    if (f === 'clock') sceneClock(yb);
    else if (f === 'titr') { sceneTitr(yb); if (S.model && S.startR != null && (S.rt - S.startR) / AK < 1.9) pourBeaker({ x: 22 + Math.min(215, U.VW * 0.3) + 48, y: yb }, { x: 22 + Math.min(215, U.VW * 0.3) * 0.42, y: yb - 8 - 128 }, (S.rt - S.startR) / AK, '#eef4f8', TITR[e.id].add, 30); else if (!S.model) beaker(22 + Math.min(215, U.VW * 0.3) + 48, yb, 40, 48, { ly: 30, col: '#eef4f8', a: 0.5, lab: TITR[e.id].add }); }
    else if (f === 'gas') { sceneGas(yb); const bw = Math.min(200, U.VW * 0.28); if (S.model && S.startR != null && (S.rt - S.startR) / AK < 1.9) pourBeaker({ x: 22 + bw + 40, y: yb }, { x: 22 + bw * 0.45, y: yb - 8 - 118 }, (S.rt - S.startR) / AK, '#eef4f8', 'H₂O₂', 30); else if (!S.model) beaker(22 + bw + 40, yb, 40, 48, { ly: 30, col: '#eef4f8', a: 0.5, lab: 'H₂O₂' }); }
    else if (f === 'cond') sceneCond(yb);
    else scenePolar(yb);
    requestAnimationFrame(frame);
  }

  function init() {
    $('expCount').textContent = '(' + list.length + ')';
    $('expList').innerHTML = list.map((e) => '<button type="button" class="exp-btn" data-id="' + e.id + '" aria-pressed="false"><b>' + e.title + '</b><span>' + e.short + '</span></button>').join('');
    const nl = EXPS.length - list.length; if (nl > 0) { const n = $('levelNote'); n.hidden = false; n.innerHTML = nl + ' more kinetics experiments (persulfate–iodide clock, H₂O₂ decomposition, ester hydrolysis, saponification by conductance and by titration, sucrose inversion) open at the <a href="bsc.html?level=bsc" style="color:var(--pink)">Bachelors (BSc / BS) level</a>.'; }
    const LV = window.LevelInfo && LevelInfo.LV[level], lk = $('crumbLevel'); if (lk && LV) { lk.textContent = LV.name; lk.href = LV.page + '?level=' + level; }
    if (innerWidth < 900) $('expDetails').open = false;
    $('expList').addEventListener('click', (ev) => { const b = ev.target.closest('.exp-btn'); if (b) { pick(b.dataset.id); if (innerWidth < 900) { $('expDetails').open = false; $('work').scrollIntoView({ behavior: 'smooth' }); } } });
    $('actions').addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const e = S.exp;
      if (b.id === 'mix') startClock();
      else if (b.id === 'start') { S.model = e.begin(S.p); S.t = 0; S.rows = []; S.vinf = null; clearVis(); S.startR = S.rt; actionsUI(); readouts(); tableUI(); $('msg').innerHTML = '<div class="callout">Reaction started. Take a sample at t = 0 first.</div>'; }
      else if (b.dataset.adv) { if (S.t + +b.dataset.adv > e.tmax) { $('msg').innerHTML = '<div class="callout warn">That is beyond the end of the experiment (' + e.tmax + ' ' + e.unit + ').</div>'; return; } S.t += +b.dataset.adv; readouts(); }
      else if (b.id === 'sample') sampleNow();
      else if (b.id === 'inf') { S.vinf = Math.round(S.model.Vinf_read / (e.infStep || 0.05)) * (e.infStep || 0.05); readouts(); $('msg').innerHTML = '<div class="callout">' + (e.infMsg ? e.infMsg(S.vinf) : 'V∞ = ' + S.vinf.toFixed(2) + ' mL (after 30 min at 60 °C).') + '</div>'; startAnim('inf', S.vinf); }
      else if (b.id === 'analyse') analyse();
      else if (b.id === 'reset') { S.rows = []; S.model = null; S.t = 0; S.vinf = null; S.clock = null; resetRun(); }
    });
    pick(q.get('exp') || list[0].id); requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
