/* Lab Visuals: the science behind every experiment, shown under each simulator.
   Each entry: p (principle, paragraphs), eq (reactions), why (key points of method), calc (how the result is worked out), err (errors and precautions). */
(function () {
  'use strict';
  const T = (globalThis.Theory = { DB: {} });
  const add = (ids, e) => [].concat(ids).forEach((id) => (T.DB[id] = e));

  // ================================================================ acid-base titrations
  add('hcl-naoh', {
    p: ['A strong acid and a strong base are both fully ionised, so the reaction in the flask is simply $\\ce{H+ + OH- -> H2O}$. At the equivalence point the moles of OH⁻ added equal the moles of H⁺ present, and the solution contains only NaCl and water, pH 7.', 'Near the equivalence point the pH changes extremely quickly: for 0.1 M solutions a single drop moves it from about pH 4 to pH 10. Any indicator that changes colour inside that jump (phenolphthalein, 8.2–10; methyl orange, 3.1–4.4) marks the end point to within a drop.'],
    eq: ['$\\ce{HCl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l)}$', 'net ionic: $\\ce{H+(aq) + OH-(aq) -> H2O(l)}$'],
    why: ['An indicator is itself a weak acid HIn whose two forms have different colours; it changes colour over about pK ± 1.', 'Rinse the burette with the titrant (water would dilute it) and the pipette with the sample; the conical flask may be wet, because water does not change the moles present.', 'The first titration is a rough one; later ones go drop by drop near the end point until two agree within 0.1 mL.'],
    calc: ['For a 1 : 1 reaction $M_1V_1 = M_2V_2$, so $M_{\\text{HCl}} = \\dfrac{M_{\\text{NaOH}}\\,V_{\\text{NaOH}}}{V_{\\text{HCl}}}$.'],
    err: ['Parallax when reading the burette (read the bottom of the meniscus at eye level).', 'NaOH absorbs CO₂ from air, forming carbonate; this is why NaOH is standardised against a primary standard such as oxalic acid.'],
  });
  add('naoh-oxalic', {
    p: ['NaOH cannot be weighed accurately (it is hygroscopic and absorbs CO₂), so its exact concentration is found by titrating it against a primary standard: a pure, stable solid that can be weighed exactly. Oxalic acid dihydrate, H₂C₂O₄·2H₂O (M = 126.07), is such a standard.', 'Oxalic acid is diprotic ($\\mathrm{p}K_{a1} = 1.25$, $\\mathrm{p}K_{a2} = 4.27$). Both protons are titrated before the end point, which lies near pH 8.5 because the product, oxalate, is a weak base.'],
    eq: ['$\\ce{H2C2O4(aq) + 2NaOH(aq) -> Na2C2O4(aq) + 2H2O(l)}$'],
    why: ['Phenolphthalein (8.2–10) is used, not methyl orange: the end point is slightly alkaline, and methyl orange would change colour after only part of the acid had reacted.', 'The pink must persist for about 30 s; it fades slowly afterwards as CO₂ from air is absorbed.'],
    calc: ['$n_{\\ce{NaOH}} = 2\\,n_{\\text{acid}}$, so $M_{\\ce{NaOH}} = \\dfrac{2\\,M_{\\text{acid}}\\,V_{\\text{acid}}}{V_{\\ce{NaOH}}}$.', 'Normality form: $N_1V_1 = N_2V_2$, with $N_{\\text{oxalic acid}} = 2 \\times$ molarity.'],
    err: ['Carbonate in the NaOH reacts only partly at the phenolphthalein end point and makes the end point drift.', 'Oxalic acid must be the dihydrate, not partly dried.'],
  });
  add('vinegar', {
    p: ['Vinegar is mostly a 4–8 % solution of acetic acid, a weak acid ($K_a = 1.75 \\times 10^{-5}$, $\\mathrm{p}K_a = 4.76$). It is diluted ten times so that the titre falls in a convenient range.', 'Because acetate is a weak base, the solution at the equivalence point is alkaline (pH ≈ 8.7). The pH jump is smaller than for a strong acid and lies wholly in the alkaline region.'],
    eq: ['$\\ce{CH3COOH(aq) + NaOH(aq) -> CH3COONa(aq) + H2O(l)}$', 'at equivalence: $\\ce{CH3COO- + H2O <=> CH3COOH + OH-}$ (pH > 7)'],
    why: ['Phenolphthalein is the right indicator; methyl orange would change colour far too early (pH 3.1–4.4, when only about a fifth to a third of the acetic acid has been neutralised).', 'Halfway to the end point $[\\ce{CH3COOH}] = [\\ce{CH3COO-}]$, so $\\mathrm{pH} = \\mathrm{p}K_a$ (Henderson–Hasselbalch): a pH meter shows this as a flat buffer region.'],
    calc: ['$M_{\\text{diluted}} = \\dfrac{M_{\\ce{NaOH}}\\,V_{\\ce{NaOH}}}{V_{\\text{aliquot}}}$; $M_{\\text{vinegar}} = 10\\,M_{\\text{diluted}}$; g per 100 mL $= \\dfrac{M_{\\text{vinegar}} \\times 60.05}{10}$.'],
    err: ['Coloured vinegar hides the end point: use white vinegar or dilute further.', 'Other acids in vinegar are counted as acetic acid.'],
  });
  add('carb-bicarb', {
    p: ['Carbonate is a diprotic base: CO₃²⁻ takes one proton to become HCO₃⁻ (equivalence near pH 8.3) and a second to become H₂CO₃ (CO₂ + H₂O, equivalence near pH 3.9).', 'With two indicators in sequence the two steps can be read separately: phenolphthalein loses its colour at the first, methyl orange turns from yellow to orange at the second.'],
    eq: ['V₁ (phenolphthalein): $\\ce{CO3^2- + H+ -> HCO3-}$', 'V₂ − V₁ (methyl orange): $\\ce{HCO3- + H+ -> H2CO3 -> CO2 ^ + H2O}$'],
    why: ['The HCO₃⁻ titrated in the second stage comes from two sources: the original bicarbonate and the bicarbonate made from carbonate in the first stage.', 'Near the second end point, boiling out CO₂ sharpens the methyl orange change.'],
    calc: ['$\\ce{Na2CO3} \\equiv V_1$; $\\ce{NaHCO3} \\equiv (V_2 - V_1) - V_1 = V_2 - 2V_1$ (both against the same HCl).'],
    err: ['Going past the first end point too quickly (local excess of acid) converts some HCO₃⁻ to CO₂ early: titrate slowly with swirling.', 'Loss of CO₂ from the solution before the first end point.'],
  });
  add('naoh-carb', {
    p: ['NaOH and Na₂CO₃ often occur together because NaOH absorbs CO₂ from the air. At the phenolphthalein end point all the OH⁻ has been neutralised and all CO₃²⁻ has been converted to HCO₃⁻. Only HCO₃⁻ is titrated between the first and second end points.'],
    eq: ['V₁: $\\ce{OH- + H+ -> H2O}$ and $\\ce{CO3^2- + H+ -> HCO3-}$', 'V₂ − V₁: $\\ce{HCO3- + H+ -> H2CO3}$'],
    why: ['The second stage measures carbonate alone, so carbonate $\\equiv V_2 - V_1$ and NaOH $\\equiv V_1 - (V_2 - V_1) = 2V_1 - V_2$.', 'If $V_2 - V_1 > V_1$ the mixture must be carbonate + bicarbonate instead; if $V_2 - V_1 = V_1$ it is pure carbonate.'],
    calc: ['$[\\ce{Na2CO3}] = \\dfrac{M_{\\ce{HCl}}\\,(V_2 - V_1)}{V}$; $[\\ce{NaOH}] = \\dfrac{M_{\\ce{HCl}}\\,(2V_1 - V_2)}{V}$.'],
    err: ['Absorption of more CO₂ during the titration changes the ratio: keep the flask covered and titrate without delay.'],
  });

  // ================================================================ redox titrations
  const PERM = ['Permanganate is a powerful oxidant in acid: $\\ce{MnO4- + 8H+ + 5e- -> Mn^2+ + 4H2O}$ ($E^\\circ = +1.51$ V). It is intensely purple while Mn²⁺ is nearly colourless, so it acts as its own indicator: the end point is the first permanent faint pink from one drop of excess.', 'The acid must be sulfuric acid. HCl would be oxidised to Cl₂, and HNO₃ is itself an oxidant. Insufficient acid gives brown MnO₂ instead of Mn²⁺.'];
  add('kmno4-oxalic', {
    p: PERM.concat(['KMnO₄ is not a primary standard: it contains MnO₂ and decomposes slowly, so it is standardised against oxalic acid (or sodium oxalate).', 'The reaction is slow at room temperature and is catalysed by its own product, Mn²⁺ (autocatalysis). It is therefore done at 60–70 °C: the first drops decolourise slowly, then the reaction speeds up.']),
    eq: ['$\\ce{2MnO4- + 5H2C2O4 + 6H+ -> 2Mn^2+ + 10CO2 + 8H2O}$'],
    why: ['Heating below 60 °C makes the end point sluggish; boiling decomposes oxalic acid.', 'A brown precipitate means too little acid (MnO₂ forming): add more H₂SO₄.'],
    calc: ['$n(\\ce{MnO4-}) = \\tfrac{2}{5}\\,n(\\text{oxalic acid})$, so $M_{\\ce{KMnO4}} = \\dfrac{2\\,M_{\\text{ox}}\\,V_{\\text{ox}}}{5\\,V_{\\ce{KMnO4}}}$.'],
    err: ['Read the top of the meniscus: KMnO₄ is too dark to see the bottom.', 'Standardise freshly: KMnO₄ slowly decomposes, faster in light.'],
  });
  add('mohr-kmno4', {
    p: PERM.concat(['Mohr’s salt, ferrous ammonium sulfate FeSO₄·(NH₄)₂SO₄·6H₂O, is a stable source of Fe²⁺ (air oxidises plain FeSO₄). Each Fe²⁺ gives up one electron, so five Fe²⁺ react with each MnO₄⁻.']),
    eq: ['$\\ce{MnO4- + 5Fe^2+ + 8H+ -> Mn^2+ + 5Fe^3+ + 4H2O}$'],
    why: ['No heating is needed: the Fe²⁺ reaction is fast.', 'The solution turns very pale yellow as Fe³⁺ forms; the pink end point is easily seen over it.'],
    calc: ['$M_{\\ce{Fe^2+}} = \\dfrac{5\\,M_{\\ce{KMnO4}}\\,V_{\\ce{KMnO4}}}{V_{\\ce{Fe^2+}}}$; Mohr’s salt (g/L) $= M_{\\ce{Fe^2+}} \\times 392.14$.'],
    err: ['Fe²⁺ solutions oxidise in air: prepare with dilute H₂SO₄ and use promptly.'],
  });
  add('h2o2-kmno4', {
    p: PERM.concat(['Here H₂O₂ acts as a reducing agent: it gives up two electrons and is oxidised to O₂. The strength of commercial H₂O₂ is often quoted as “volume strength”: the litres of O₂ (at STP) that 1 L of the solution releases on decomposition ($\\ce{2H2O2 -> 2H2O + O2}$). 1 M H₂O₂ gives 11.2 volumes.']),
    eq: ['$\\ce{2MnO4- + 5H2O2 + 6H+ -> 2Mn^2+ + 5O2 ^ + 8H2O}$'],
    why: ['The sample is diluted ten times so that the titre is convenient.', 'Effervescence (O₂) is seen as each drop reacts.'],
    calc: ['$M_{\\ce{H2O2}}(\\text{diluted}) = \\dfrac{5\\,M_{\\ce{KMnO4}}\\,V_{\\ce{KMnO4}}}{2\\,V_{\\text{aliquot}}}$; original $= 10 \\times$ that; volume strength $= 11.2 \\times M_{\\text{original}}$.'],
    err: ['Commercial H₂O₂ contains stabilisers (e.g. acetanilide) that may react slowly with permanganate.'],
  });
  add('fe-dichromate', {
    p: ['Potassium dichromate is a primary standard (pure, stable, can be weighed directly). In acid $\\ce{Cr2O7^2- + 14H+ + 6e- -> 2Cr^3+ + 7H2O}$ ($E^\\circ = +1.33$ V). Unlike permanganate it does not oxidise chloride, so HCl solutions can be titrated.', 'Its own colour change (orange → green Cr³⁺) is not sharp enough, so an internal redox indicator is added: diphenylamine (or sodium diphenylamine sulfonate), which is oxidised to an intense violet-blue form once all the Fe²⁺ is gone.'],
    eq: ['$\\ce{Cr2O7^2- + 6Fe^2+ + 14H+ -> 2Cr^3+ + 6Fe^3+ + 7H2O}$'],
    why: ['H₃PO₄ (or NaF) is added to complex the Fe³⁺ formed. This lowers the Fe³⁺/Fe²⁺ potential, so the indicator is not oxidised before the end point, and it removes the yellow colour of Fe³⁺.', 'The green colour of Cr³⁺ builds up during the titration; at the end point it turns violet-blue sharply.'],
    calc: ['$M_{\\ce{Fe^2+}} = \\dfrac{6\\,M_{\\ce{K2Cr2O7}}\\,V_{\\ce{K2Cr2O7}}}{V_{\\ce{Fe^2+}}}$.'],
    err: ['Without phosphoric acid the end point comes early.', 'Too little indicator gives a faint end point; too much consumes dichromate.'],
  });
  add('iodo-cu', {
    p: ['Iodometry: an oxidant is allowed to react with excess iodide, and the iodine set free is titrated with sodium thiosulfate. Cu²⁺ oxidises I⁻ because the product CuI is so insoluble ($K_{sp} \\approx 1 \\times 10^{-12}$) that it pulls the reaction forward, even though $E^\\circ(\\ce{Cu^2+}/\\ce{Cu+}) = 0.15$ V is below $E^\\circ(\\ce{I2}/\\ce{I-}) = 0.54$ V.', 'Iodine is held in solution as I₃⁻ (brown). Starch forms an intensely blue-black complex with I₃⁻, which makes the last traces of iodine visible.'],
    eq: ['$\\ce{2Cu^2+ + 4I- -> 2CuI(s) + I2}$', '$\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$'],
    why: ['Starch is added only near the end point (pale straw colour): with a lot of iodine the starch complex dissociates slowly and the end point comes late.', 'The solution must be weakly acidic (acetic acid): in strong acid iodide is oxidised by air, in alkali thiosulfate is oxidised to sulfate.', 'Near the end, KSCN is often added: it converts CuI to CuSCN and releases iodine adsorbed on the precipitate.'],
    calc: ['$1\\,\\ce{Cu^2+} \\equiv \\tfrac{1}{2}\\,\\ce{I2} \\equiv 1\\,\\ce{S2O3^2-}$, so $M_{\\ce{Cu^2+}} = \\dfrac{M_{\\text{thio}}\\,V_{\\text{thio}}}{V_{\\ce{Cu^2+}}}$.'],
    err: ['Loss of volatile iodine: titrate promptly in a cool flask.', 'Fe³⁺ also oxidises iodide and must be masked (fluoride) if present.'],
  });
  add('edta-hardness', {
    p: ['Hardness is caused by dissolved Ca²⁺ and Mg²⁺. EDTA (as Na₂H₂Y) is a hexadentate ligand that binds every metal ion 1 : 1, forming very stable chelates ($\\log K$: $\\ce{CaY^2-}$ 10.7, $\\ce{MgY^2-}$ 8.7).', 'Eriochrome Black T (EBT) is a metal indicator: at pH 10 the free dye is blue, its Mg²⁺/Ca²⁺ complex is wine red. EDTA binds the metals more strongly, so at the end point it takes the last metal from the indicator and the colour turns blue.'],
    eq: ['$\\ce{Ca^2+ + H2Y^2- -> CaY^2- + 2H+}$', '$\\ce{MgIn- + H2Y^2- -> MgY^2- + HIn^2- + H+}$ (MgIn⁻ wine red, HIn²⁻ blue)'],
    why: ['The NH₃/NH₄Cl buffer keeps pH 10: the H⁺ released would otherwise lower the pH and weaken the complexes; above pH 11 Mg(OH)₂ would precipitate.', 'Near the end point add EDTA slowly: the metal–indicator exchange is not instantaneous.'],
    calc: ['hardness (mg/L as CaCO₃) $= \\dfrac{V_{\\text{EDTA}} \\times M_{\\text{EDTA}} \\times 100.09 \\times 1000}{V_{\\text{sample}}}$.'],
    err: ['Cu²⁺ and Fe³⁺ block (poison) EBT; they are masked with cyanide or triethanolamine.', 'Old EBT solution gives a dull end point.'],
  });
  add('oxalate-mix', {
    p: ['Two different titrations measure two different things. The acid–base titration with NaOH counts only the acidic protons, which come from oxalic acid alone (2 per molecule). The redox titration with KMnO₄ oxidises every oxalate unit, whether it came from the acid or from the salt.', 'Subtracting gives the sodium oxalate. This “two methods on one sample” approach is used for many mixtures.'],
    eq: ['A: $\\ce{H2C2O4 + 2OH- -> C2O4^2- + 2H2O}$', 'B: $\\ce{2MnO4- + 5C2O4^2- + 16H+ -> 2Mn^2+ + 10CO2 + 8H2O}$'],
    why: ['In part A the oxalate already present is a weak base, but it does not interfere: the phenolphthalein end point (pH ≈ 8.5) is reached when the added OH⁻ equals the acidic H⁺.', 'Part B needs 60–70 °C and dilute H₂SO₄, as in the standardisation of KMnO₄.'],
    calc: ['$[\\ce{H2C2O4}] = \\dfrac{M_{\\ce{NaOH}}\\,V_A}{2V}$; total oxalate $= \\dfrac{5\\,M_{\\ce{KMnO4}}\\,V_B}{2V}$; $[\\ce{Na2C2O4}] = \\text{total} - [\\ce{H2C2O4}]$.'],
    err: ['Errors in both titrations add up in the difference: the smaller component is the least accurate.'],
  });
  add('fe-mix', {
    p: ['Dichromate oxidises only Fe²⁺. To find the Fe³⁺ as well, a second portion is first reduced completely to Fe²⁺ with tin(II) chloride in hot HCl. The excess Sn²⁺ would also react with dichromate, so it is destroyed with HgCl₂, which is reduced to insoluble, silky white Hg₂Cl₂ that does not react further.'],
    eq: ['$\\ce{2Fe^3+ + Sn^2+ -> 2Fe^2+ + Sn^4+}$', '$\\ce{Sn^2+ + 2HgCl2 -> Sn^4+ + Hg2Cl2(s) + 2Cl-}$', '$\\ce{Cr2O7^2- + 6Fe^2+ + 14H+ -> 2Cr^3+ + 6Fe^3+ + 7H2O}$'],
    why: ['SnCl₂ is added dropwise until the yellow of Fe³⁺ just disappears, then one drop more: a large excess reduces HgCl₂ to black mercury, and the sample must be discarded.', 'The HgCl₂ is added quickly in one portion for the same reason.'],
    calc: ['$[\\ce{Fe^2+}] = \\dfrac{6\\,M_{\\ce{Cr2O7^2-}}\\,V_A}{V}$; total Fe $= \\dfrac{6\\,M_{\\ce{Cr2O7^2-}}\\,V_B}{V}$; $[\\ce{Fe^3+}] = \\text{total} - [\\ce{Fe^2+}]$.'],
    err: ['A grey or black precipitate after adding HgCl₂ means too much SnCl₂ (metallic Hg): repeat.', 'Mercury salts are toxic: modern methods use TiCl₃ or a Jones reductor instead.'],
  });
  add('edta-camg', {
    p: ['EDTA titrates Ca²⁺ and Mg²⁺ together at pH 10. To find calcium alone the pH is raised to 12–13 with NaOH: Mg²⁺ precipitates as Mg(OH)₂ ($K_{sp} \\approx 6 \\times 10^{-12}$) and is no longer titrated, while Ca(OH)₂ remains in solution at these concentrations.', 'EBT cannot be used at pH 12, so murexide (or Patton–Reeder indicator) is used: pink with Ca²⁺, violet when free.'],
    eq: ['pH 10: $\\ce{Ca^2+}$ and $\\ce{Mg^2+}$ both react with $\\ce{H2Y^2-}$ (1 : 1)', 'pH 12: $\\ce{Mg^2+ + 2OH- -> Mg(OH)2(s)}$; only $\\ce{Ca^2+ + Y^4- -> CaY^2-}$ is titrated'],
    why: ['Add the NaOH and titrate promptly: the Mg(OH)₂ precipitate can adsorb some Ca²⁺, and the solution absorbs CO₂ (CaCO₃).'],
    calc: ['$[\\ce{Ca}] + [\\ce{Mg}] = \\dfrac{M_{\\text{EDTA}}\\,V_A}{V}$; $[\\ce{Ca}] = \\dfrac{M_{\\text{EDTA}}\\,V_B}{V}$; Mg = difference.'],
    err: ['Murexide solutions decompose within a day: use the solid ground with NaCl.'],
  });
  add('fe-cu-mix', {
    p: ['In a mixture each metal must be determined without interference from the other. Fe³⁺ would also oxidise iodide, so for copper it is masked: fluoride (from NH₄HF₂) forms the very stable, colourless [FeF₆]³⁻, whose Fe³⁺/Fe²⁺ potential is too low to oxidise I⁻. NH₄HF₂ also buffers the solution near pH 3.5.', 'For iron, the metals are separated: excess ammonia precipitates Fe(OH)₃ while Cu²⁺ stays in solution as [Cu(NH₃)₄]²⁺. The precipitate is dissolved in HCl, reduced with SnCl₂ and titrated with dichromate.'],
    eq: ['$\\ce{Fe^3+ + 6F- -> [FeF6]^3-}$', '$\\ce{2Cu^2+ + 4I- -> 2CuI v + I2}$', '$\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$', '$\\ce{Fe^3+ + 3NH3 + 3H2O -> Fe(OH)3 v + 3NH4+}$', '$\\ce{Cu^2+ + 4NH3 -> [Cu(NH3)4]^2+}$'],
    why: ['Masking (forming a stable complex) and separation (precipitation) are the two standard ways to remove an interference.'],
    calc: ['Cu (g/L) $= \\dfrac{M_{\\text{thio}}\\,V_A}{V} \\times 63.55$; Fe (g/L) $= \\dfrac{6\\,M_{\\ce{Cr2O7^2-}}\\,V_B}{V} \\times 55.85$.'],
    err: ['Wash the Fe(OH)₃ precipitate with dilute ammonia until the washings are no longer blue, or copper is carried into the iron result.'],
  });
  add('brass', {
    p: ['Brass is a copper–zinc alloy (typically 55–70 % Cu). After dissolving in nitric acid, copper is determined iodometrically; Zn²⁺ does not oxidise iodide and does not interfere.', 'Nitrogen oxides from the HNO₃ would oxidise iodide and give high results, so they are boiled off (or destroyed with urea). Excess acid is neutralised and the solution made weakly acidic with acetic acid.'],
    eq: ['$\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}$', '$\\ce{2Cu^2+ + 4I- -> 2CuI v + I2}$', '$\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$'],
    why: ['Zinc in the same solution can be found afterwards by EDTA, after masking copper (e.g. with thiosulfate).'],
    calc: ['$\\%\\,\\ce{Cu} = \\dfrac{M_{\\text{thio}} \\times V_{\\text{thio}} \\times \\frac{100}{25} \\times 63.55}{1000 \\times m_{\\text{brass}}} \\times 100$.'],
    err: ['Incomplete removal of NOx gives a returning blue end point (air/NO re-oxidises iodide).'],
  });
  add('winkler', {
    p: ['Dissolved oxygen (DO) is measured by first “fixing” it as a manganese precipitate, then converting that into an equivalent amount of iodine. In alkaline solution Mn(OH)₂ is oxidised by O₂ to brown MnO(OH)₂. On acidification this oxidises iodide to iodine, which is titrated with thiosulfate.', 'Azide in the alkaline iodide destroys nitrite, which would otherwise also liberate iodine.'],
    eq: ['$\\ce{2Mn^2+ + 4OH- + O2 -> 2MnO(OH)2 v}$', '$\\ce{MnO(OH)2 + 2I- + 4H+ -> Mn^2+ + I2 + 3H2O}$', '$\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$', 'overall: $1\\,\\ce{O2} \\equiv 4\\,\\ce{S2O3^2-}$'],
    why: ['The bottle is filled completely and reagents are added under the surface, so no air is trapped.', 'Clean water at 25 °C saturated with air holds about 8 mg/L O₂; values below about 5 mg/L stress fish.'],
    calc: ['DO (mg/L) $= \\dfrac{V_{\\text{thio}} \\times M_{\\text{thio}} \\times 8000}{V_{\\text{sample}}}$, where $8000 = \\tfrac{1}{4} \\times 32$ g/mol $\\times\\ 1000$ mg/g.'],
    err: ['Air bubbles in the bottle give high results; delayed fixing allows biological consumption of O₂.'],
  });
  add('vitc', {
    p: ['Ascorbic acid (vitamin C) is a strong reducing agent. Iodine oxidises it rapidly and quantitatively to dehydroascorbic acid. This is iodimetry: the titrant is iodine itself (as I₃⁻ in KI).', 'As long as ascorbic acid remains, each drop of iodine is reduced immediately and the starch stays colourless; the first excess of iodine turns the starch blue-black.'],
    eq: ['$\\ce{C6H8O6 + I2 -> C6H6O6 + 2H+ + 2I-}$'],
    why: ['Freshly boiled water and dilute acid are used because ascorbic acid is oxidised by dissolved oxygen, faster in neutral or alkaline solution.', 'Starch can be added at the start here, because the iodine never accumulates before the end point.'],
    calc: ['$n_{\\text{ascorbic acid}} = M_{\\ce{I2}} \\times V_{\\ce{I2}}$; mg per tablet $= n \\times 176.12 \\times 1000 \\times \\dfrac{250}{25}$.'],
    err: ['Delay between dissolving and titrating lowers the result.', 'Other reducing substances in the tablet are counted as vitamin C.'],
  });
  add('sap-value', {
    p: ['Fats and oils are triglycerides. Boiling with alcoholic KOH saponifies them: each triglyceride consumes three KOH, giving glycerol and potassium soaps.', 'The saponification value (SV) is the mg of KOH needed to saponify 1 g of fat. Since 1 g contains fewer molecules when the fatty-acid chains are long, a high SV means short chains (coconut oil ≈ 255; most seed oils 170–195).'],
    eq: ['$\\ce{(RCOO)3C3H5 + 3KOH -> 3RCOO^{-}K^{+} + C3H5(OH)3}$', 'excess KOH: $\\ce{KOH + HCl -> KCl + H2O}$'],
    why: ['This is a back titration: the KOH is added in excess and what is left is titrated. The blank (same KOH, no oil) gives the total KOH, so its exact concentration need not be known.', 'Phenolphthalein end point: the soaps (salts of weak acids, pK ≈ 4.8) are not titrated before pH 8.2.'],
    calc: ['$\\mathrm{SV} = \\dfrac{56.1 \\times (V_{\\text{blank}} - V_{\\text{sample}}) \\times M_{\\ce{HCl}}}{m_{\\text{oil}}\\ (\\text{g})}$.', 'Mean molar mass of the fat $\\approx \\dfrac{3 \\times 56.1 \\times 1000}{\\mathrm{SV}}$.'],
    err: ['Incomplete saponification (too short a reflux) gives a low SV.', 'Alcoholic KOH absorbs CO₂: run the blank at the same time as the sample.'],
  });
  add('glycine', {
    p: ['Amino acids are zwitterions (⁺H₃N–CH₂–COO⁻). The –NH₃⁺ group is a very weak acid (pK ≈ 9.6) and gives no sharp end point.', 'Sørensen’s formol titration adds formaldehyde, which reacts with the free –NH₂ to form N-methylol derivatives. The nitrogen now holds its proton much less firmly (pK ≈ 6.5), so the protons released can be titrated sharply with NaOH to phenolphthalein.'],
    eq: ['$\\ce{H3N^+-CH2-COO- <=> H2N-CH2-COO- + H+}$', '$\\ce{H2N-CH2-COO- + 2HCHO -> (HOCH2)2N-CH2-COO-}$ (removes the base, pulls the equilibrium to the right)'],
    why: ['The formalin is neutralised to phenolphthalein beforehand, because commercial formalin contains formic acid.', 'Without formalin the pink appears gradually long before the equivalence point: compare the two runs.'],
    calc: ['moles of amino groups $= M_{\\ce{NaOH}} \\times V_{\\ce{NaOH}}$; glycine (g/L) $= M_{\\text{glycine}} \\times 75.07$.'],
    err: ['Ammonium salts also react with formaldehyde and are counted.'],
  });
  add('glucose', {
    p: ['Glucose is a reducing sugar: its aldehyde group (in the open-chain form) is oxidised to a carboxylate. In alkaline solution iodine forms hypoiodite (IO⁻), which oxidises the aldehyde. Ketoses such as fructose react only slowly under these conditions.', 'Excess iodine is used and the remainder is titrated with thiosulfate after acidifying (a back titration). A blank with water gives the total iodine.'],
    eq: ['$\\ce{I2 + 2OH- -> IO- + I- + H2O}$', '$\\ce{RCHO + IO- + OH- -> RCOO- + I- + H2O}$ (net: 1 glucose ≡ 1 I₂)', 'after acidifying: $\\ce{IO- + I- + 2H+ -> I2 + H2O}$', 'titration: $\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$'],
    why: ['The NaOH is added slowly and the mixture kept below room temperature: too much alkali or heat over-oxidises the sugar and gives high results.'],
    calc: ['$n_{\\text{glucose}} = \\dfrac{(V_{\\text{blank}} - V_{\\text{sample}})\\,M_{\\text{thio}}}{2}$; g/L $= \\dfrac{n_{\\text{glucose}}}{V_{\\text{sample}}} \\times 180.16$.'],
    err: ['Loss of iodine during the standing period; keep stoppered and in the dark.'],
  });

  // ================================================================ instrumental titrations
  add('conduct-mix', {
    p: ['Conductometric titrations follow the conductivity κ of the solution, which depends on how many ions are present and how fast they move. H⁺ (349.8 S cm² mol⁻¹) and OH⁻ (198.6) are far more mobile than other ions (Na⁺ 50.1, CH₃COO⁻ 40.9), because they move by proton hopping through hydrogen bonds (the Grotthuss mechanism).', 'With a mixture of HCl and CH₃COOH, NaOH first neutralises the strong acid: fast H⁺ is replaced by slow Na⁺ and κ falls steeply. Then the weak acid reacts, making Na⁺ and CH₃COO⁻ from almost un-ionised acid, so κ rises gently. After both end points, excess OH⁻ makes κ rise steeply.'],
    eq: ['$\\ce{H+ + Cl- + Na+ + OH- -> Na+ + Cl- + H2O}$', '$\\ce{CH3COOH + Na+ + OH- -> Na+ + CH3COO- + H2O}$'],
    why: ['The cell solution is diluted (here to 100 mL) and the titrant is concentrated, so that the volume change is small and the straight lines stay straight.', 'Readings near the end points are curved; the end points come from the intersection of straight lines drawn through points away from them. No indicator is needed, and coloured or turbid solutions can be titrated.'],
    calc: ['$V_1$ (first break) $\\equiv$ HCl; $V_2 - V_1 \\equiv \\ce{CH3COOH}$; $M = \\dfrac{M_{\\ce{NaOH}}\\,V}{V_{\\text{aliquot}}}$ for each acid.'],
    err: ['Temperature changes κ by about 2 % per °C: keep the cell at constant temperature.'],
  });
  add('conduct-weak', {
    p: ['At the start acetic acid is only slightly ionised, so κ is low. NaOH converts it to sodium acetate, a fully ionised salt, so κ rises slowly (the first small dip comes from suppressing the few H⁺ ions). After the end point, highly mobile OH⁻ accumulates and κ rises much more steeply.'],
    eq: ['$\\ce{CH3COOH + OH- -> CH3COO- + H2O}$'],
    why: ['Using NH₃ instead of NaOH as titrant gives a flat line after the end point (NH₃ is hardly ionised) and an even sharper break.'],
    calc: ['End point $V_e$ from the intersection of the two straight lines; $M_{\\text{acid}} = \\dfrac{M_{\\ce{NaOH}}\\,V_e}{V}$.'],
    err: ['Hydrolysis of acetate rounds the curve near the end point, so use points well away from it.'],
  });
  add('potent-mohr', {
    p: ['Potentiometry measures the potential of an indicator electrode (here platinum) against a reference electrode (saturated calomel, +0.244 V vs SHE). Platinum takes up the potential of the Fe³⁺/Fe²⁺ couple in solution, given by the Nernst equation: $E = E^\\circ + 0.0592\\,\\log_{10}([\\ce{Fe^3+}]/[\\ce{Fe^2+}])$.', 'Before the end point the potential rises slowly as the ratio changes. At the end point it jumps by several hundred mV to the potential set by the Cr₂O₇²⁻/Cr³⁺ couple.'],
    eq: ['$\\ce{Cr2O7^2- + 6Fe^2+ + 14H+ -> 2Cr^3+ + 6Fe^3+ + 7H2O}$', 'Nernst: $E_{\\text{Pt}} = E^\\circ + 0.0592\\,\\log_{10}\\dfrac{[\\ce{Fe^3+}]}{[\\ce{Fe^2+}]}$', '$E_{\\text{cell}} = E_{\\text{Pt}} - E_{\\text{SCE}}$'],
    why: ['The end point is the steepest point, located from the maximum of $\\Delta E/\\Delta V$ (or where $\\Delta^2 E/\\Delta V^2 = 0$). Small additions near it improve the accuracy.', 'At half the end-point volume $[\\ce{Fe^3+}] = [\\ce{Fe^2+}]$, so the log term is zero and $E_{\\text{Pt}} = E^{\\circ\\prime}$ (the formal potential of Fe³⁺/Fe²⁺ in this medium).'],
    calc: ['$M_{\\ce{Fe^2+}} = \\dfrac{6\\,M_{\\ce{K2Cr2O7}}\\,V_e}{V}$; $E^{\\circ\\prime} = E_{\\text{cell}}(V_e/2) + 0.244$ V (formal potential in this medium).'],
    err: ['A dirty Pt electrode responds slowly: wait for steady readings.', 'The measured value is a formal potential, which depends on the acid and its concentration (≈ 0.68–0.77 V).'],
  });
  add('potent-agcl', {
    p: ['A silver electrode responds to [Ag⁺]: $E = E^\\circ(\\ce{Ag+}/\\ce{Ag}) + 0.0592\\,\\log_{10}[\\ce{Ag+}]$, with $E^\\circ = +0.799$ V. As Cl⁻ precipitates AgCl, [Ag⁺] falls slowly at first and then by several powers of ten at the equivalence point, where the potential drops sharply.', 'At the equivalence point the solution is just saturated AgCl, so $[\\ce{Ag+}] = [\\ce{Cl-}] = \\sqrt{K_{sp}}$. Measuring E there gives $K_{sp}$.'],
    eq: ['$\\ce{Ag+ + Cl- -> AgCl(s)}$', '$K_{sp} = [\\ce{Ag+}][\\ce{Cl-}] \\approx 1.8 \\times 10^{-10}$ (25 °C)'],
    why: ['A salt bridge with KNO₃ (not KCl) is used to connect the calomel electrode, because chloride leaking into the cell would precipitate AgCl.'],
    calc: ['$M_{\\ce{Ag+}} = \\dfrac{M_{\\ce{KCl}}\\,V_e}{V}$; at $V_e$: $[\\ce{Ag+}] = 10^{\\,(E_{\\text{cell}} + 0.244 - 0.799)/0.0592}$ and $K_{sp} = [\\ce{Ag+}]^2$.'],
    err: ['Adsorption of ions on the AgCl precipitate and activity effects make the $K_{sp}$ from this method approximate.'],
  });

  // ================================================================ kinetics
  add('clock', {
    p: ['In the iodine clock, H₂O₂ slowly oxidises iodide in acid. A small, fixed amount of thiosulfate is also present: it reduces every I₂ back to I⁻ as fast as it is formed. Only when the thiosulfate is used up does free iodine appear and react with starch: the solution turns blue-black suddenly.', 'The time t is the time needed to make a fixed amount of I₂ (half the moles of thiosulfate), so the initial rate is proportional to 1/t. Because only a little of the reactants is consumed, their concentrations stay close to the starting values: this is the initial-rate method.'],
    eq: ['$\\ce{H2O2 + 2I- + 2H+ -> I2 + 2H2O}$ (slow, rate-determining)', '$\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$ (fast)', '$\\text{rate} = k\\,[\\ce{H2O2}]^m\\,[\\ce{I-}]^n$', '$\\text{rate} = \\dfrac{[\\ce{S2O3^2-}]_0}{2t}$'],
    why: ['Change one concentration at a time: if doubling [H₂O₂] halves t, the reaction is first order in H₂O₂.', 'Arrhenius: $k = A\\,e^{-E_a/RT}$. A plot of $\\ln(1/t)$ against $1/T$ has slope $-E_a/R$.', 'The mechanism ($\\ce{H2O2 + I- -> H2O + IO-}$, slow; then fast steps) explains why the reaction is first order in each reactant.'],
    calc: ['$m = \\dfrac{\\Delta \\log(\\text{rate})}{\\Delta \\log[\\ce{H2O2}]}$ at constant $[\\ce{I-}]$ and T; n likewise; $E_a = -R \\times$ slope of $\\ln(\\text{rate})$ against $1/T$.'],
    err: ['Temperature must be constant within each set: k changes by about 7 % per °C here.', 'Start the stopwatch at the moment of mixing and judge the first blue consistently.'],
  });
  add('persulfate', {
    p: ['Peroxodisulfate oxidises iodide in a slow reaction between two negative ions. As in the H₂O₂ clock, a fixed small amount of thiosulfate delays the appearance of iodine; the time to the blue colour measures the initial rate.', 'Because both reactants are anions that repel each other, the rate increases with the ionic strength of the solution (the primary kinetic salt effect, Brønsted–Bjerrum): ions of opposite charge around them screen the repulsion. Real experiments keep the ionic strength constant with an inert salt.'],
    eq: ['$\\ce{S2O8^2- + 2I- -> 2SO4^2- + I2}$ (slow)', '$\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$ (fast)', '$\\text{rate} = k\\,[\\ce{S2O8^2-}][\\ce{I-}]$'],
    why: ['Traces of Fe²⁺/Cu²⁺ catalyse the reaction strongly, so clean glassware and pure water are needed.', '$\\log_{10} k$ is predicted to rise linearly with $\\sqrt{I}$ with slope $\\approx 1.02\\,z_A z_B$; here $z_A z_B = (-2)(-1) = +2$, so the slope is about +2.0 in dilute solution.'],
    calc: ['Orders from log–log plots at constant other conditions; $E_a$ from $\\ln(\\text{rate})$ against $1/T$.'],
    err: ['Changing [KI] also changes the ionic strength; compensate with KNO₃.'],
  });
  add('h2o2', {
    p: ['Hydrogen peroxide is thermodynamically unstable but decomposes slowly unless catalysed. Iodide is a homogeneous catalyst: it is oxidised to IO⁻, which is then reduced back by another H₂O₂. Fe³⁺ catalyses the reaction through a redox cycle in the same way.', 'The rate is proportional to [H₂O₂] (first order) at a fixed catalyst concentration, and the observed rate constant is proportional to the catalyst concentration.'],
    eq: ['$\\ce{2H2O2 -> 2H2O + O2 ^}$', '$\\ce{H2O2 + I- -> H2O + IO-}$ (slow)', '$\\ce{H2O2 + IO- -> H2O + O2 + I-}$ (fast)', '$\\ln[\\ce{H2O2}]_t = \\ln[\\ce{H2O2}]_0 - kt$'],
    why: ['With Fe³⁺ the H₂O₂ left at each time is found by titrating a sample with KMnO₄ in acid; the titre is proportional to [H₂O₂], so $\\ln V$ against t is a straight line. Samples are quenched in cold dilute H₂SO₄, which stops the catalysed reaction.', 'With I⁻ as catalyst KMnO₄ cannot be used (iodide also reduces permanganate), so the O₂ evolved is measured in a gas burette: $V_\\infty - V_t$ is proportional to the H₂O₂ left, and $\\ln(V_\\infty - V_t)$ against t is a straight line.', 'A first-order half-life is independent of the starting concentration: $t_{1/2} = 0.693/k$.'],
    calc: ['$k = -$slope of $\\ln V$ (titre) against t, or of $\\ln(V_\\infty - V_t)$ (oxygen volume) against t.'],
    err: ['Take samples at accurately known times; run the KMnO₄ titrations quickly.'],
  });
  add('ester', {
    p: ['Methyl acetate is hydrolysed slowly by water, and H⁺ catalyses the reaction. The rate is $k[\\text{ester}][\\ce{H2O}][\\ce{H+}]$; water is in huge excess and H⁺ is not consumed, so both are constant and the reaction is pseudo-first-order: $\\text{rate} = k^{\\prime}[\\text{ester}]$.', 'The progress is followed by titrating samples with NaOH. The titre counts both the catalyst HCl (constant) and the acetic acid formed (increasing).'],
    eq: ['$\\ce{CH3COOCH3 + H2O <=>[H+] CH3COOH + CH3OH}$ (H⁺ catalysed)', '$k = \\dfrac{2.303}{t}\\,\\log_{10}\\dfrac{V_\\infty - V_0}{V_\\infty - V_t}$'],
    why: ['$V_0$ corresponds to the HCl alone; $V_\\infty$ (after complete hydrolysis, by heating) to HCl + all the acid that can form; $V_\\infty - V_t$ is proportional to the ester left.', 'Samples are run into ice-cold water: cooling and dilution practically stop the reaction until titration.'],
    calc: ['k from the slope of $\\ln(V_\\infty - V_t)$ against t (slope $= -k$), or as the mean of single values.'],
    err: ['If $V_\\infty$ is found by heating too strongly, some methyl acetate (b.p. 57 °C) evaporates and $V_\\infty$ is too low.'],
  });
  add('sapon', {
    p: ['Ethyl acetate reacts with hydroxide in a second-order reaction (first order in each). With equal starting concentrations a, the integrated law is $1/(a - x) - 1/a = kt$, or $x/[a(a - x)] = kt$.', 'The reaction replaces fast OH⁻ ions (198.6 S cm² mol⁻¹) by slow acetate ions (40.9), so the conductivity falls as the reaction proceeds. κ changes linearly with the extent x.'],
    eq: ['$\\ce{CH3COOC2H5 + OH- -> CH3COO- + C2H5OH}$', '$f = \\dfrac{\\kappa_0 - \\kappa_t}{\\kappa_0 - \\kappa_\\infty} = \\dfrac{x}{a}$', '$\\dfrac{f}{1 - f} = k\\,a\\,t$'],
    why: ['$\\kappa_0$ is the conductivity of NaOH at concentration a; $\\kappa_\\infty$ that of sodium acetate at concentration a.', 'The half-life of a second-order reaction depends on the starting concentration: $t_{1/2} = 1/(ka)$.'],
    calc: ['$k = \\text{slope}/a$, where the slope is that of $f/(1 - f)$ against t.'],
    err: ['CO₂ from the air removes OH⁻; use fresh, CO₂-free NaOH.', 'Mixing time and temperature control are critical in the first minutes.'],
  });
  add('ester-naoh', {
    p: ['The same second-order saponification as in the conductometric experiment, followed here by titration. Each sample is run into a known excess of HCl, which neutralises the remaining OH⁻ at once and so stops the reaction; the unused HCl is then back-titrated with NaOH.', 'With equal starting concentrations a, $1/(a - x) = 1/a + kt$: a straight line of slope k.'],
    eq: ['$\\ce{CH3COOC2H5 + OH- -> CH3COO- + C2H5OH}$', 'quench: $\\ce{OH- + H+ -> H2O}$ (remaining OH⁻, excess H⁺)', 'back titration: $\\ce{H+ + OH- -> H2O}$ (H⁺ left over, NaOH from the burette)'],
    why: ['The larger the back-titre, the less OH⁻ was left in the sample, i.e. the further the reaction had gone.', 'A plot of $\\ln(a - x)$ against t would curve: only the second-order plot is straight, which is how the order is shown.'],
    calc: ['$(a - x) = \\dfrac{V_{\\ce{HCl}}\\,M_{\\ce{HCl}} - V_{\\text{back}}\\,M_{\\ce{NaOH}}}{V_{\\text{sample}}}$; k = slope of $1/(a - x)$ against t ($\\mathrm{M^{-1}\\,min^{-1}}$).'],
    err: ['Note the time when the sample is run into the acid, not when the pipette is filled.'],
  });
  add('sucrose', {
    p: ['Sucrose is hydrolysed by acid into glucose and fructose (“invert sugar”). The reaction is first order in sucrose (water is in excess and H⁺ is a catalyst), with k proportional to [H⁺].', 'It is followed with a polarimeter: all three sugars are optically active. Sucrose has [α] = +66.5°, glucose +52.7°, fructose −92.4°, so the rotation falls from positive to negative as the reaction proceeds (hence the name “inversion”). The angle is a linear function of the concentrations.'],
    eq: ['$\\ce{C12H22O11 + H2O -> C6H12O6 + C6H12O6}$ (glucose + fructose)', '$\\ln(\\alpha_t - \\alpha_\\infty) = \\ln(\\alpha_0 - \\alpha_\\infty) - kt$'],
    why: ['$\\alpha_\\infty$ is measured after complete inversion (warming), because the reaction takes hours at room temperature.', 'Specific rotation $[\\alpha] = \\alpha/(l\\,c)$, with l in dm and c in g/mL; it depends on wavelength (sodium D line) and temperature.', 'The activation energy is high (≈ 108 kJ/mol), so k is very temperature sensitive.'],
    calc: ['$k = -$slope of $\\ln(\\alpha_t - \\alpha_\\infty)$ against t.'],
    err: ['Air bubbles in the polarimeter tube; temperature drift; mutarotation of the products is fast enough to ignore here.'],
  });

  // ================================================================ calorimetry
  const CAL = ['A calorimeter is an insulated vessel. The heat released or absorbed by the reaction changes the temperature of the solution and of the calorimeter itself. The calorimeter’s heat capacity is expressed as its water equivalent W (the mass of water with the same heat capacity), found by mixing hot and cold water.', 'Heat is lost to the surroundings even in a good calorimeter. Extrapolating the cooling curve back to the moment of mixing gives the temperature change that would have occurred with no loss.'];
  add('neutral', {
    p: CAL.concat(['For any strong acid with any strong base the heat of neutralisation is almost the same, about −57.3 kJ per mole of water, because the only reaction is $\\ce{H+ + OH- -> H2O}$; the other ions are spectators.']),
    eq: ['$\\ce{H+(aq) + OH-(aq) -> H2O(l)}$ ($\\Delta H \\approx -57.3$ kJ/mol)'],
    why: ['Both solutions must start at the same temperature; readings before mixing give the baseline.', 'Equal volumes of 1 M acid and base give 0.050 mol of water from 50 mL each.'],
    calc: ['$q = (m c + W c)\\,\\Delta T$; $\\Delta H = -\\dfrac{q}{n_{\\text{water}}}$.'],
    err: ['Assuming the solution has the specific heat and density of water introduces a small error (≈ 1–2 %).'],
  });
  add('weak', {
    p: CAL.concat(['With a weak acid, part of the energy goes into ionising the acid ($\\ce{CH3COOH -> H+ + CH3COO-}$ is endothermic by about +2 kJ/mol), so the heat of neutralisation is a little less negative than −57.3 kJ/mol. The difference gives the enthalpy of ionisation.']),
    eq: ['$\\ce{CH3COOH + OH- -> CH3COO- + H2O}$ ($\\Delta H \\approx -55.2$ kJ/mol)', '$\\Delta H_{\\text{ionisation}} = \\Delta H_{\\text{weak}} - \\Delta H_{\\text{strong}}$'],
    why: ['Use the same calorimeter and the same volumes as for HCl, so that the comparison is fair.'],
    calc: ['$\\Delta H = -\\dfrac{(m c + W c)\\,\\Delta T}{n}$; $\\Delta H_{\\text{ion}} \\approx \\Delta H_{\\ce{CH3COOH}} - \\Delta H_{\\ce{HCl}}$.'],
    err: ['The difference of two similar numbers is uncertain: repeat both measurements.'],
  });
  add('solution', {
    p: CAL.concat(['Dissolving a salt involves breaking up the lattice (endothermic) and hydrating the ions (exothermic). The balance decides the sign: NH₄NO₃ and KNO₃ cool the water ($\\Delta H > 0$), while anhydrous CaCl₂ and NaOH warm it ($\\Delta H < 0$).']),
    eq: ['$\\Delta H_{\\text{solution}} = \\Delta H_{\\text{lattice dissociation}} + \\Delta H_{\\text{hydration}}$', '$\\ce{NH4NO3(s) -> NH4+(aq) + NO3-(aq)}$ ($\\Delta H \\approx +25.7$ kJ/mol)'],
    why: ['The solid must be dry, finely powdered and added quickly, so that it dissolves fast compared with heat exchange.', 'Integral heat of solution depends a little on the final concentration.'],
    calc: ['$\\Delta H = -\\dfrac{(m c + W c)\\,\\Delta T}{n_{\\text{salt}}}$; a fall in temperature gives a positive $\\Delta H$.'],
    err: ['Slow dissolving smears out the temperature change; the extrapolation corrects for part of this.'],
  });

  // ================================================================ colorimetry
  const BEER = ['When light passes through a coloured solution, each thin layer absorbs the same fraction of the light reaching it. This gives the Beer–Lambert law: $A = \\log_{10}(I_0/I) = \\varepsilon\\,c\\,l$, where A is absorbance, $\\varepsilon$ the molar absorptivity (L mol⁻¹ cm⁻¹), c the concentration and l the path length.', 'A solution looks coloured because it absorbs the complementary colour: purple KMnO₄ absorbs green ($\\lambda_{\\max} \\approx 525$ nm); orange K₂Cr₂O₇ absorbs blue/violet and near-UV (≈ 350 nm, with a weaker band near 440 nm).'];
  add(['kmno4', 'k2cr2o7'], {
    p: BEER.concat(['Measuring at $\\lambda_{\\max}$ gives the steepest calibration line (best sensitivity) and the least error from small wavelength shifts, because the absorption curve is flat at its top.']),
    eq: ['$A = \\log_{10}\\dfrac{I_0}{I} = \\varepsilon\\,c\\,l$', 'unknown: $c = \\dfrac{A - \\text{intercept}}{\\text{slope}}$'],
    why: ['The blank (solvent) sets A = 0 and corrects for the cell and the solvent.', 'At high absorbance (above about 1.5) very little light reaches the detector, stray light becomes important and the line bends: Beer’s law fails. Dilute the unknown into the range of the standards.'],
    calc: ['$\\varepsilon$ = slope of A against c (for l = 1 cm); c(unknown) from the calibration line.'],
    err: ['Fingerprints and bubbles on the cuvette; using different cuvettes for standards and samples.', 'KMnO₄ standards decompose slowly in light: prepare freshly.'],
  });
  add('salt-analysis', {
    p: ['Qualitative inorganic analysis identifies the ions in a salt from characteristic reactions: colours, precipitates, gases and flame colours. Each test depends on a specific property: low solubility ($K_{sp}$), complex formation, acid–base or redox behaviour.', 'Anions are usually tested first with dilute acid (HCl or H₂SO₄) and with concentrated H₂SO₄ (gases), then with specific reagents (BaCl₂ for sulfate, AgNO₃ for halides, the brown-ring test for nitrate). Cations are separated into groups by precipitating reagents (dilute HCl; H₂S in acid; NH₄Cl/NH₄OH; H₂S in base; (NH₄)₂CO₃) and then confirmed.'],
    eq: ['$\\ce{Ag+ + Cl- -> AgCl v}$ (white, soluble in NH₃ as $\\ce{[Ag(NH3)2]+}$)', '$\\ce{Ba^2+ + SO4^2- -> BaSO4 v}$ (white, insoluble in HCl)', '$\\ce{Fe^3+ + SCN- -> [Fe(SCN)]^2+}$ (blood red)', '$\\ce{Cu^2+ + 4NH3 -> [Cu(NH3)4]^2+}$ (deep blue)', 'brown ring: $\\ce{NO3- + 3Fe^2+ + 4H+ -> NO + 3Fe^3+ + 2H2O}$', 'then: $\\ce{[Fe(H2O)6]^2+ + NO -> [Fe(H2O)5(NO)]^2+ + H2O}$ (brown)'],
    why: ['Amphoteric hydroxides (Zn, Al) dissolve in excess NaOH; ammine complexes (Cu, Ni, Zn, Co) dissolve in excess NH₃: these excess tests separate cations that give similar precipitates.', 'Flame colours come from electrons excited in the flame falling back to lower levels; each element emits its own wavelengths. Cobalt glass absorbs the intense yellow of sodium so that the lilac of potassium can be seen.', 'In a mixture, one ion can hide or imitate another; this is why group separation and confirmatory tests are used.'],
    calc: [],
    err: ['Always test the reagents with a blank; use small amounts; carry out the concentrated-acid tests in a fume cupboard.'],
  });

  // ================================================================ bench: physical
  add('ostwald', {
    p: ['A weak electrolyte HA is only partly dissociated: $\\ce{HA <=> H+ + A-}$. Its molar conductivity $\\Lambda_m$ is proportional to the fraction α that is ionised: $\\alpha = \\Lambda_m/\\Lambda_m^\\circ$, where $\\Lambda_m^\\circ$ (Λ₀) is the molar conductivity at infinite dilution (complete ionisation, no interionic effects).', 'Ostwald’s dilution law combines this with the equilibrium constant: $K_a = c\\alpha^2/(1 - \\alpha)$. As the solution is diluted, α increases (Le Chatelier: more particles on dilution) while $K_a$ stays constant.'],
    eq: ['$\\Lambda_m = \\dfrac{1000\\,\\kappa}{c}$ (S cm² mol⁻¹, with c in mol/L)', '$K_a = \\dfrac{c\\,\\alpha^2}{1 - \\alpha} = \\dfrac{c\\,\\Lambda_m^2}{\\Lambda_m^\\circ\\,(\\Lambda_m^\\circ - \\Lambda_m)}$', '$\\dfrac{1}{\\Lambda_m} = \\dfrac{1}{\\Lambda_m^\\circ} + \\dfrac{c\\,\\Lambda_m}{K_a\\,(\\Lambda_m^\\circ)^2}$'],
    why: ['$\\Lambda_m^\\circ$ of a weak electrolyte cannot be found by extrapolation ($\\Lambda_m$ rises steeply at low c), so Kohlrausch’s law of independent ionic migration is used: $\\Lambda_m^\\circ(\\ce{CH3COOH}) = \\Lambda_m^\\circ(\\ce{HCl}) + \\Lambda_m^\\circ(\\ce{CH3COONa}) - \\Lambda_m^\\circ(\\ce{NaCl})$.', 'The conductivity of the water itself (from dissolved CO₂) is subtracted from every reading.'],
    calc: ['$\\alpha = \\Lambda_m/\\Lambda_m^\\circ$; $K_a = \\dfrac{c\\,\\alpha^2}{1 - \\alpha}$ at each concentration; take the mean.'],
    err: ['Concentration (not activity) is used, so $K_a$ drifts slightly with c; the most dilute solutions are most sensitive to impurities.'],
  });
  add('indicator-pk', {
    p: ['An acid–base indicator is a weak acid whose two forms absorb at different wavelengths: $\\ce{HIn <=> H+ + In-}$. Bromocresol green is yellow as HIn ($\\lambda_{\\max} \\approx 444$ nm) and blue as In⁻ ($\\lambda_{\\max} \\approx 617$ nm).', 'At a fixed total indicator concentration the absorbance is a weighted sum of the two forms. Measuring A in buffers of known pH, and in solutions where the indicator is wholly HIn or wholly In⁻, gives the ratio [In⁻]/[HIn] directly.'],
    eq: ['$\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]} = \\dfrac{A - A_{\\ce{HIn}}}{A_{\\ce{In-}} - A}$', '$\\mathrm{pH} = \\mathrm{p}K_a + \\log_{10}\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]}$ (Henderson–Hasselbalch)'],
    why: ['At an isosbestic point (≈ 515 nm here) both forms absorb equally, so A is independent of pH. Its presence shows that only two species are involved.', 'Buffers within about ±1 unit of the $\\mathrm{p}K_a$ give ratios that can be measured accurately.'],
    calc: ['$\\mathrm{p}K_a$ from each buffer, or as the pH where $\\log_{10}([\\ce{In-}]/[\\ce{HIn}]) = 0$ on the plot.'],
    err: ['Ionic strength changes the apparent $\\mathrm{p}K_a$ slightly; the buffer pH must be accurately known (check with a pH meter).'],
  });
  add('buffer-ph', {
    p: ['An indicator’s colour depends on the ratio [In⁻]/[HIn], which is fixed by the pH. Two solutions with the same indicator concentration and the same colour therefore have the same pH. Comparison with a series of standard buffers of known pH gives the pH of the unknown.', 'An indicator only changes colour over about $\\mathrm{p}K_a \\pm 1$. Outside that range it shows one extreme colour whatever the pH, so the right indicator must be chosen first.'],
    eq: ['$\\mathrm{pH} = \\mathrm{p}K_{\\text{In}} + \\log_{10}\\dfrac{[\\ce{In-}]}{[\\ce{HIn}]}$'],
    why: ['Use the same tubes, the same volume and the same number of drops of indicator in all tubes, and look against a white background.', 'Phosphate (pH 5.8–8.0) and acetate (pH 3.6–5.6) buffers are typical standards.'],
    calc: ['pH(unknown) = pH of the matching standard (or between two neighbours).'],
    err: ['Colour matching by eye is subjective (about ±0.2 pH); coloured or turbid samples cannot be matched.'],
  });
  add('viscosity', {
    p: ['Viscosity is a liquid’s resistance to flow, arising from intermolecular attractions (hydrogen bonding in water, ethanol and glycerol). In an Ostwald viscometer a fixed volume flows through a capillary under its own weight. Poiseuille’s law gives the flow time as proportional to $\\eta/\\rho$ (the kinematic viscosity).', 'Comparing with water in the same viscometer cancels the dimensions of the capillary: $\\eta_1/\\eta_2 = (\\rho_1 t_1)/(\\rho_2 t_2)$.'],
    eq: ['$\\eta = \\dfrac{\\pi r^4 P\\,t}{8\\,V\\,l}$ (Poiseuille), with $P \\propto \\rho g h$', '$\\eta = \\eta_{\\text{water}} \\times \\dfrac{\\rho\\,t}{\\rho_{\\text{water}}\\,t_{\\text{water}}}$'],
    why: ['The viscometer must be vertical, clean and in a thermostat: viscosity falls steeply with temperature (about 2 % per °C for water), following $\\eta = A\\,e^{E/RT}$.', 'The same volume of liquid must be used each time, so the driving head is the same.'],
    calc: ['Relative viscosity $\\eta/\\eta_{\\text{water}}$ from the times and densities; absolute viscosity using $\\eta_{\\text{water}}$ at that temperature.'],
    err: ['Dust in the capillary; timing errors are relatively large for fast liquids (acetone), so use a narrower capillary for them.'],
  });
  add('surface-tension', {
    p: ['Molecules at the surface are pulled inward by their neighbours, so the surface behaves like a stretched skin: the energy per unit area is the surface tension γ. A drop hanging from a tip falls when its weight exceeds the force holding it, which is proportional to γ (Tate’s law: $mg \\propto 2\\pi r\\gamma$).', 'For a fixed volume V of liquid, the number of drops n is inversely proportional to the mass of each drop, so $\\gamma \\propto \\rho/n$. Comparing with water cancels the tip dimensions.'],
    eq: ['$\\dfrac{\\gamma_1}{\\gamma_2} = \\dfrac{\\rho_1\\,n_2}{\\rho_2\\,n_1}$', '$\\gamma = \\gamma_{\\text{water}} \\times \\dfrac{n_{\\text{water}}\\,\\rho}{n\\,\\rho_{\\text{water}}}$'],
    why: ['Water has a very high γ (72 mN/m) because of its hydrogen bonding; organic liquids are much lower (18–27 mN/m). γ decreases as temperature rises.', 'Drops must form slowly (not faster than about one per second) so that each is in equilibrium.'],
    calc: ['γ from the drop numbers and densities, relative to water at the same temperature.'],
    err: ['A dirty tip, or a liquid that does not wet the tip, changes the drop size.'],
  });
  add('ksp-khta', {
    p: ['Potassium hydrogen tartrate (KHC₄H₄O₆) is sparingly soluble: $\\ce{KHTa(s) <=> K+ + HTa-}$, $K_{sp} = [\\ce{K+}][\\ce{HTa-}]$. The dissolved HTa⁻ is a weak acid that can be titrated with NaOH, which gives the solubility s.', 'Adding K⁺ (as KCl) lowers the solubility, as Le Chatelier predicts (the common-ion effect): $K_{sp} = s\\,(s + c_{\\ce{K+}})$ stays constant.'],
    eq: ['$\\ce{KHC4H4O6(s) <=> K+(aq) + HC4H4O6-(aq)}$', '$\\ce{HC4H4O6- + OH- -> C4H4O6^2- + H2O}$', '$\\ln K_{sp} = -\\dfrac{\\Delta H}{RT} + \\dfrac{\\Delta S}{R}$ (van ’t Hoff)'],
    why: ['The solution must really be saturated (excess solid, enough time, constant temperature) and filtered at the same temperature, or solid will crystallise out or dissolve.', 'The solubility rises with temperature because dissolving is endothermic.'],
    calc: ['$s = \\dfrac{M_{\\ce{NaOH}}\\,V_{\\ce{NaOH}}}{V_{\\text{aliquot}}}$; $K_{sp} = s\\,(s + c_{\\ce{KCl}})$; $\\Delta H = -R \\times$ slope of $\\ln K_{sp}$ against $1/T$.'],
    err: ['Concentrations are used instead of activities; with the ionic strength involved, the “concentration $K_{sp}$” is larger than the thermodynamic value.'],
  });
  add('cmc', {
    p: ['Surfactants such as sodium dodecyl sulfate (SDS) have a polar head and a long hydrocarbon tail. At low concentration they are separate ions. Above the critical micelle concentration (CMC) extra surfactant forms micelles: clusters of about 60 ions with the tails inside, away from water (driven by the hydrophobic effect, mainly an entropy gain of the water).', 'Many properties change at the CMC: surface tension stops falling, light scattering rises, dyes are solubilised. Conductivity rises more slowly above the CMC because a micelle is large and slow and binds many of its Na⁺ counter-ions.'],
    eq: ['$n\\,\\ce{DS-} + (n - p)\\,\\ce{Na+} \\rightleftharpoons \\text{micelle}$ (charge $-p$)', '$\\beta = 1 - \\dfrac{S_2}{S_1}$ (degree of counter-ion binding; $S_1$, $S_2$ = slopes of κ against c below and above the CMC)'],
    why: ['The CMC of SDS is about 8.2 mM at 25 °C; it is lowered by added salt (which screens the head-group repulsion) and passes through a shallow minimum with temperature.'],
    calc: ['CMC = intersection of the two straight lines of κ against c.'],
    err: ['Impurities such as dodecanol (from hydrolysis of SDS) lower and blur the CMC.'],
  });
  add('phenol-water', {
    p: ['Phenol and water are only partially miscible at room temperature: a mixture of intermediate composition separates into a water-rich layer and a phenol-rich layer (turbid when shaken). As the temperature rises the two layers become more alike, and above the upper critical solution temperature (UCST, ≈ 66.8 °C at about 34 % phenol) they mix in all proportions.', 'The curve of miscibility temperature against composition is the boundary between the one-phase and two-phase regions of the phase diagram. A tie line at any temperature below the UCST joins the compositions of the two coexisting layers.'],
    eq: ['phase rule (condensed system, constant pressure): $F = C - P + 1$', 'two-phase region: $F = 2 - 2 + 1 = 1$'],
    why: ['Heating and cooling through the transition and taking the mean removes the lag of the thermometer.', 'Small amounts of impurity change the UCST markedly (e.g. dissolved NaCl raises it): the method is used to test the purity of phenol.'],
    calc: ['UCST = maximum of the curve; critical composition = composition at the maximum.'],
    err: ['Phenol is corrosive and toxic through the skin: handle with gloves.'],
  });
  add('distribution', {
    p: ['Nernst’s distribution law: at constant temperature a solute that has the same molecular form in two immiscible solvents distributes between them in a constant ratio, $K_D = c_{\\text{org}}/c_{\\text{aq}}$.', 'In the second part Cu²⁺ is added to the water. Ammonia bound in the complex [Cu(NH₃)ₙ]²⁺ cannot pass into chloroform; only free NH₃ distributes. The organic layer therefore reports the free aqueous ammonia, while titration of the aqueous layer gives free + bound. The difference, divided by [Cu²⁺], gives n.'],
    eq: ['$K_D = \\dfrac{[\\ce{NH3}]_{\\ce{CHCl3}}}{[\\ce{NH3}]_{\\text{free, aq}}}$', '$\\ce{Cu^2+} + n\\,\\ce{NH3} \\rightleftharpoons \\ce{[Cu(NH3)_{n}]^2+}$', '$n = \\dfrac{[\\ce{NH3}]_{\\text{total, aq}} - [\\ce{NH3}]_{\\ce{CHCl3}}/K_D}{[\\ce{Cu^2+}]}$'],
    why: ['A large excess of ammonia makes almost all the copper exist as the highest complex, so n comes out close to 4.', 'Both layers must reach equilibrium at constant temperature (shake well, then let them separate completely).'],
    calc: ['$K_D$ from part 1; free NH₃ in part 2 from the organic layer and $K_D$; $n = [\\ce{NH3}]_{\\text{bound}}/[\\ce{Cu^2+}]$.'],
    err: ['Loss of volatile NH₃; traces of the other layer in the pipette (take the lower CHCl₃ layer with the pipette tip closed).'],
  });

  // ================================================================ bench: inorganic and computing
  add('gravimetry', {
    p: ['In gravimetric analysis the analyte is converted to a pure compound of known composition, which is weighed. The ideal precipitate is very insoluble, easy to filter (large crystals) and stable on drying.', 'Large crystals form when the relative supersaturation $(Q - S)/S$ is kept low (von Weimarn): precipitate from hot, dilute solution, add the reagent slowly with stirring, and digest (keep hot) so that small crystals dissolve and large ones grow (Ostwald ripening).'],
    eq: ['$\\ce{Ni^2+ + 2DMGH -> Ni(DMG)2(s) + 2H+}$ (red, square planar)', '$\\ce{Ag+ + Cl- -> AgCl(s)}$', '$\\ce{Ba^2+ + SO4^2- -> BaSO4(s)}$', '$m_{\\text{analyte}} = m_{\\text{precipitate}} \\times \\dfrac{M_{\\text{analyte}}}{M_{\\text{precipitate}}}$'],
    why: ['Ni–DMG needs a slightly ammoniacal solution to take up the H⁺ released; DMG is added as an alcoholic solution and in only slight excess, as it is sparingly soluble in water.', 'AgCl is protected from light, which decomposes it; BaSO₄ is digested to obtain filterable crystals and minimise occlusion.', 'Heating to constant mass ensures that all water (and volatile impurities) has gone.'],
    calc: ['Gravimetric factors: $\\ce{Ni}/\\ce{Ni(DMG)2} = 0.2032$; $\\ce{Cl}/\\ce{AgCl} = 0.2474$; $\\ce{SO4}/\\ce{BaSO4} = 0.4116$.'],
    err: ['Co-precipitation (occlusion, surface adsorption) and losses through the filter; cool in a desiccator before weighing.'],
  });
  add('complex-prep', {
    p: ['A coordination complex forms when ligands (Lewis bases) donate electron pairs to a metal ion (a Lewis acid). Ligands that bind more strongly replace weaker ones: NH₃ displaces water from Cu²⁺ and Ni²⁺; oxalate (a bidentate chelating ligand) binds Fe³⁺ very strongly through two oxygens.', 'Colours come from d–d transitions: the ligand field splits the metal d orbitals and light of the matching energy is absorbed. Stronger-field ligands (NH₃ > H₂O) raise the splitting, which is why [Cu(NH₃)₄]²⁺ is a deeper, more violet blue than [Cu(H₂O)₆]²⁺.'],
    eq: ['$\\ce{[Cu(H2O)6]^2+ + 4NH3 -> [Cu(NH3)4(H2O)2]^2+ + 4H2O}$', '$\\ce{Fe^3+ + 3C2O4^2- -> [Fe(C2O4)3]^3-}$', '$\\ce{Ni^2+ + 6NH3 -> [Ni(NH3)6]^2+}$', '$\\ce{Cu^2+ + 2Hacac -> Cu(acac)2 + 2H+}$'],
    why: ['Ethanol is added to lower the solubility of ionic complexes in water and crystallise them.', 'Products are dried at room temperature: ammine complexes lose NH₃ on heating; ferrioxalate is light-sensitive (photoreduction of Fe³⁺ by oxalate).', 'Chelates are especially stable (the chelate effect, mainly entropic).'],
    calc: ['theoretical yield $= n_{\\text{metal salt}} \\times M_{\\text{product}}$; % yield $= \\dfrac{\\text{actual}}{\\text{theoretical}} \\times 100$.'],
    err: ['Product lost in the mother liquor and on washing; incomplete drying gives a falsely high yield.'],
  });
  add('spreadsheet', {
    p: ['A spreadsheet is a fast way to process experimental data: each column is a formula applied to every row. Derivative plots of titration data locate end points much more precisely than the S-shaped curve itself: the first derivative ($\\Delta\\mathrm{pH}/\\Delta V$) has a maximum and the second derivative crosses zero at the end point.', 'The Michaelis–Menten equation describes enzyme kinetics: $v = V_{\\max}[\\mathrm{S}]/(K_m + [\\mathrm{S}])$. $K_m$ is the substrate concentration at which $v = V_{\\max}/2$; it reflects how tightly the enzyme binds the substrate. The double-reciprocal (Lineweaver–Burk) form makes it linear.'],
    eq: ['first derivative: $\\dfrac{\\Delta\\mathrm{pH}}{\\Delta V} = \\dfrac{\\mathrm{pH}_2 - \\mathrm{pH}_1}{V_2 - V_1}$', 'plotted at the mean volume $\\bar{V} = \\dfrac{V_1 + V_2}{2}$', 'Michaelis–Menten: $v = \\dfrac{V_{\\max}\\,[\\mathrm{S}]}{K_m + [\\mathrm{S}]}$', 'Lineweaver–Burk: $\\dfrac{1}{v} = \\dfrac{K_m}{V_{\\max}} \\cdot \\dfrac{1}{[\\mathrm{S}]} + \\dfrac{1}{V_{\\max}}$'],
    why: ['At half the end-point volume $\\mathrm{pH} = \\mathrm{p}K_a$ of the weak acid, which the same worksheet gives directly.', 'The Lineweaver–Burk plot is easy to compute but distorts errors (small v gives large 1/v); a non-linear least-squares fit (e.g. with Solver) is better.'],
    calc: ['$V_{\\max} = \\dfrac{1}{\\text{intercept}}$; $K_m = \\dfrac{\\text{slope}}{\\text{intercept}}$.'],
    err: ['Derivatives amplify noise: use small, evenly spaced additions near the end point.'],
  });

  // ================================================================ bench: organic
  add('organic-id', {
    p: ['A systematic scheme identifies an organic compound with a few well-chosen tests: physical constants (m.p. or b.p.), elements present (Lassaigne’s test), solubility class, and functional-group tests.', 'Lassaigne’s test: fusing the compound with sodium converts covalently bound N, S and halogens into ions (CN⁻, S²⁻, X⁻) that can be tested in water. CN⁻ with Fe²⁺/Fe³⁺ gives Prussian blue; S²⁻ gives a violet colour with nitroprusside; X⁻ gives silver halide with AgNO₃ (after boiling with HNO₃ to remove CN⁻ and S²⁻).'],
    eq: ['fusion: $\\ce{Na + C + N -> NaCN}$', '$\\ce{6CN- + Fe^2+ -> [Fe(CN)6]^4-}$', '$\\ce{3[Fe(CN)6]^4- + 4Fe^3+ -> Fe4[Fe(CN)6]3}$ (Prussian blue)', '$\\ce{RCOOH + NaHCO3 -> RCOONa + H2O + CO2 ^}$ (only acids stronger than H₂CO₃, $\\mathrm{p}K_a < 6.4$)', '$\\ce{R2C=O + ArNHNH2 -> R2C=N-NHAr + H2O}$ (2,4-DNP, Ar = 2,4-dinitrophenyl: yellow/orange/red hydrazone precipitate)', '$\\ce{CH3CO-R + 3I2 + 4OH- -> CHI3 v + RCOO- + 3I- + 3H2O}$ (CHI₃ yellow)'],
    why: ['Solubility classes: soluble in NaOH but not NaHCO₃ means a weak acid such as a phenol; soluble in NaHCO₃ means a carboxylic (or sulfonic) acid; soluble in dilute HCl means an amine.', 'Tollens’ and Fehling’s reagents are mild oxidants: aldehydes reduce Tollens’ (silver mirror); only aliphatic aldehydes and reducing sugars reduce Fehling’s.', 'Neutral FeCl₃ gives violet/blue/green complexes with phenols (an enol-type –OH on the ring).', 'The diazotisation–coupling test is specific for primary aromatic amines: $\\ce{ArNH2 + HNO2 + H+ -> ArN2+ + 2H2O}$, and $\\ce{ArN2+}$ couples with β-naphthol to an azo dye.'],
    calc: [],
    err: ['Always do a blank with the reagents; use small amounts; confirm the final identity by a derivative’s melting point.'],
  });
  add('mp-bp', {
    p: ['A pure crystalline compound melts sharply at a characteristic temperature. Impurities lower and broaden the melting range, because the impurity lowers the chemical potential of the liquid (freezing-point depression, a colligative effect) and melting starts at the eutectic temperature.', 'A mixed melting point therefore identifies a compound: mixed with an authentic sample of itself the m.p. is unchanged; mixed with a different compound it falls.', 'The boiling point is the temperature at which the vapour pressure equals the external pressure. In Siwoloboff’s method the inverted capillary traps vapour; when cooling, the bubbling stops and liquid enters the capillary at the moment the vapour pressure falls just below atmospheric pressure.'],
    eq: ['$\\Delta T_f = K_f\\,m$ (depression proportional to the amount of impurity)', 'b.p.: $p_{\\text{vap}}(T_b) = p_{\\text{atm}}$', 'Clausius–Clapeyron: $\\ln p = -\\dfrac{\\Delta H_{\\text{vap}}}{RT} + C$'],
    why: ['Heating must be slow (1–2 °C/min) near the m.p.: the thermometer and the sample lag behind the bath, so fast heating gives readings that are too high.', 'Boiling points depend on pressure (about 0.04 °C per mmHg near 1 atm): record the barometric pressure.'],
    calc: [],
    err: ['Too much sample, or a wet sample; thermometer stem not immersed (stem correction).'],
  });
  add('separation', {
    p: ['Acid–base extraction separates compounds by turning one of them into a water-soluble ion. An organic compound dissolved in ether stays there if it is neutral, but a carboxylic acid reacts with aqueous NaHCO₃ or NaOH to form a carboxylate ion that moves into the water. A phenol is too weak an acid to react with NaHCO₃ but reacts with NaOH. An amine reacts with dilute HCl to form an ammonium ion.', 'Reversing the reaction (acidifying the carboxylate or phenoxide solution, or basifying the ammonium solution) gives back the neutral compound, which precipitates or can be extracted.'],
    eq: ['$\\ce{RCOOH + HCO3- -> RCOO- + H2O + CO2 ^}$ ($\\mathrm{p}K_a \\approx 4 < 6.4$: goes)', '$\\ce{ArOH + HCO3-}$: no reaction ($\\mathrm{p}K_a \\approx 10 > 6.4$)', '$\\ce{ArOH + OH- -> ArO- + H2O}$', '$\\ce{ArNH2 + H+ -> ArNH3+}$'],
    why: ['The choice of base follows the $\\mathrm{p}K_a$ values: to separate a carboxylic acid from a phenol, NaHCO₃ must be used; NaOH would take both.', 'Two or three extractions with smaller volumes remove more than one large extraction (the distribution law).', 'Release CO₂ pressure from the funnel often; ether is very flammable.'],
    calc: ['% of each component $= \\dfrac{\\text{mass recovered}}{\\text{total recovered}} \\times 100$; purity checked by m.p.'],
    err: ['Emulsions; incomplete extraction; product lost by solubility in water (cool before filtering).'],
  });
  add('organic-prep', {
    p: ['Each preparation is a classic reaction type. Acetylation: the lone pair of the amine nitrogen (or of the phenol oxygen) attacks acetic anhydride (nucleophilic acyl substitution). Nitration and bromination are electrophilic aromatic substitutions: the NHCOCH₃ group activates the ring and directs ortho/para, and its bulk favours the para product.', 'Acetylating aniline first moderates its reactivity (bromine water would give 2,4,6-tribromoaniline) and protects the amine from oxidation by nitric acid. Diazotisation (ArNH₂ + HNO₂ at 0–5 °C) gives a diazonium ion, a weak electrophile that couples with an activated ring such as the naphthoxide ion to form an azo dye.'],
    eq: ['$\\ce{HNO3 + 2H2SO4 -> NO2+ + H3O+ + 2HSO4-}$ ($\\ce{NO2+}$ is the electrophile)', '$\\ce{ArN2+ + Ar\'O- -> Ar-N=N-Ar\'OH}$ (coupling at the activated ring position; in alkali the product is present as its phenoxide)', '$\\ce{RCOOR\' + OH- -> RCOO- + R\'OH}$ (saponification), then acidify: $\\ce{RCOO- + H+ -> RCOOH}$'],
    why: ['Temperature control is essential: nitration above about 10 °C gives more by-products; diazonium salts decompose above 5 °C to phenols and N₂.', 'Recrystallisation purifies: the product is dissolved in the minimum of hot solvent and crystallises on cooling, while impurities stay in solution.', 'The melting point of the dried product shows its purity.'],
    calc: ['theoretical yield $= n_{\\text{limiting reagent}} \\times M_{\\text{product}}$ (1 : 1 here); % yield $= \\dfrac{\\text{actual}}{\\text{theoretical}} \\times 100$.'],
    err: ['Losses on filtration and recrystallisation are normal (yields of 60–85 % are good); a wet product gives a falsely high yield and a low m.p.'],
  });
  add('tlc', {
    p: ['Chromatography separates compounds by how they distribute between a stationary phase (polar silica gel) and a mobile phase (the eluent). A compound that is adsorbed more strongly spends more time on the silica and moves more slowly.', 'On silica, polar compounds that can hydrogen-bond or act as bases are held strongly and have low $R_f$; a more polar eluent competes for the adsorption sites and moves every compound further. Caffeine is held more strongly than paracetamol and aspirin (its basic nitrogens and two amide C=O groups bind to the acidic Si–OH groups); acetic acid in the eluent keeps aspirin un-ionised so it does not streak.', 'Making spots visible depends on the compound. Coloured compounds (leaf pigments, nitroanilines, azo dyes) are seen directly in daylight, even while the plate is developing. Colourless compounds need a visualisation method: UV light (254 nm) on plates containing a fluorescent indicator, where UV-absorbing compounds (aromatic rings, conjugated systems) quench the green glow and appear as dark spots; iodine vapour, which dissolves in or complexes with most organic compounds to give brown spots that fade; or a chemical stain (ninhydrin for amino acids, KMnO₄ for oxidisable groups, vanillin or anisaldehyde with heating).'],
    eq: ['$R_f = \\dfrac{\\text{distance moved by the compound}}{\\text{distance moved by the solvent front}}$', '$R_f = \\dfrac{1}{1 + k}$, where k is the retention factor'],
    why: ['Leaf pigments on silica (hexane : acetone): β-carotene, a hydrocarbon, runs almost with the front; pheophytin a (chlorophyll a without Mg²⁺) next; then chlorophyll a (blue-green), chlorophyll b (yellow-green, more polar because of its –CHO group) and the xanthophylls such as lutein (yellow, two –OH groups) lowest.', 'o-Nitroaniline runs higher than p-nitroaniline: in the ortho isomer the –NH₂ and –NO₂ groups form an intramolecular hydrogen bond, so they bind less to the silica; in the para isomer both groups are free to hydrogen-bond to the silica.', 'The $R_f$ of a compound is characteristic only for a given stationary phase, eluent and conditions: run standards on the same plate as the unknown, and confirm by co-spotting.', 'Column chromatography uses the same principle on a larger scale: compounds elute in order of increasing retention. With coloured compounds the bands can be seen and collected directly; colourless fractions are checked by TLC.'],
    calc: ['$R_f$ for each spot; identical $R_f$ values (and co-spotting) indicate the same compound.'],
    err: ['Spots too large, or the start line below the solvent level; the tank not saturated with vapour; chlorophylls bleach in strong light, so look at the plate promptly; iodine spots fade, so circle them at once.'],
  });
  add('nmr-ir', {
    p: ['IR spectroscopy measures the absorption of infrared light by bond vibrations. Each bond type absorbs in a typical range: O–H 3200–3600 (broad when hydrogen-bonded), C–H 2850–3100, C=O 1680–1750, C–O 1000–1300 cm⁻¹. The frequency rises with bond strength and falls with the mass of the atoms ($\\tilde{\\nu} \\propto \\sqrt{k/\\mu}$).', '¹H NMR spectroscopy measures the radio-frequency absorption of protons in a magnetic field. Electron-withdrawing groups and aromatic ring currents deshield protons, moving their signals to higher chemical shift δ. The area of each signal is proportional to the number of protons, and coupling to n equivalent neighbouring protons splits a signal into n + 1 lines.'],
    eq: ['IR (Hooke’s law): $\\tilde{\\nu} = \\dfrac{1}{2\\pi c}\\sqrt{\\dfrac{k}{\\mu}}$, with $\\mu = \\dfrac{m_1 m_2}{m_1 + m_2}$', '$\\mathrm{DBE} = C - \\dfrac{H}{2} + \\dfrac{N}{2} + 1$', '$\\delta\\ (\\text{ppm}) = \\dfrac{\\nu - \\nu_{\\text{TMS}}}{\\nu_{\\text{spectrometer}}} \\times 10^6$', '$n$ neighbours → $n + 1$ lines (intensities from Pascal’s triangle)'],
    why: ['Conjugation lowers the C=O frequency (acetophenone ≈ 1685 cm⁻¹ against 1715 for acetone) because it gives the C=O some single-bond character.', 'O–H protons exchange quickly, so they usually appear as broad singlets that do not couple; they disappear on shaking with D₂O.'],
    calc: [],
    err: ['Solvent peaks (CHCl₃ at 7.26 ppm, water ≈ 1.6 ppm in CDCl₃) and IR bands from moisture or CO₂ must not be mistaken for the sample.'],
  });

  // ================================================================ renderer
  const esc0 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* A long mhchem equation is one unbreakable box, which overflows a phone screen. Typeset each side of the
     reaction arrow as its own formula ('$\ce{A + B}$ $\ce{-> C}$'), so the line can wrap before the arrow;
     on a wide screen it reads exactly as one equation. The data above keeps each equation whole. */
  const ARROW = / (?=(?:<=>>|<<=>|<=>|<-->|<->|->|<-)(?:\[| ))/;
  const wrapCe = (s) => String(s).replace(/\$\\ce\{((?:[^{}$]|\{[^{}$]*\})*)\}\$/g, (m, c) => {
    const parts = c.split(ARROW);
    return parts.length < 2 ? m : parts.map((x) => '$\\ce{' + x + '}$').join(' ');
  });
  /* keep an opening bracket on the same line as the formula after it, e.g. '($K_{sp}$)' */
  const glue = (h) => h.replace(/\((\$[^$]+\$)([^\s$<]*)/g, '<span class="nobr" style="white-space:nowrap">($1$2</span>');
  const esc = (s) => glue(esc0(wrapCe(s)));
  T.mount = function (id) {
    const host = document.getElementById('work'); if (!host) return;
    let sec = document.getElementById('theory');
    const e = T.DB[id];
    if (!e) { if (sec) sec.remove(); return; }
    if (!sec) { sec = document.createElement('section'); sec.id = 'theory'; sec.className = 'theory'; host.appendChild(sec); }
    const lv = window.LevelInfo && LevelInfo.level, open = lv !== 'school';
    const list = (h, a) => (a && a.length ? '<h4>' + h + '</h4><ul>' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
    sec.innerHTML = '<details' + (open ? ' open' : '') + '><summary><span class="th-tag">The science</span> How this experiment works</summary>' +
      (e.p || []).map((x) => '<p>' + esc(x) + '</p>').join('') +
      (e.eq && e.eq.length ? '<h4>Reactions and equations</h4><div class="eq-list">' + e.eq.map((x) => '<div class="eq">' + esc(x) + '</div>').join('') + '</div>' : '') +
      list('Why the method is done this way', e.why) + list('Calculation', e.calc) + list('Sources of error and precautions', e.err) + '</details>';
  };
  T.has = (id) => !!T.DB[id];
})();
