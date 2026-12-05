/* Lab Visuals: typesets formulas with KaTeX (vendor/katex) and chemical equations with mhchem.
   Any text the pages show can contain TeX between $...$ (inline) or $$...$$ (display), e.g.
   '$k = A\\,e^{-E_a/RT}$' or '$\\ce{MnO4- + 8H+ + 5e- -> Mn^2+ + 4H2O}$'.
   The lab scripts rebuild their panels often, so new content is typeset as soon as it appears. */
(function () {
  'use strict';
  const OPTS = {
    delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
    ignoredClasses: ['no-tex'],
    throwOnError: false,
    strict: 'ignore',
    output: 'htmlAndMathml',
  };
  const hasTex = (s) => !!s && s.indexOf('$') >= 0;
  const inKatex = (n) => !!(n && n.closest && n.closest('.katex'));
  function typeset(el) {
    if (!el || !window.renderMathInElement || inKatex(el)) return;
    try { window.renderMathInElement(el, OPTS); } catch (e) { /* leave the plain text */ }
  }
  const Maths = (window.Maths = { typeset, ready: !!window.renderMathInElement });
  if (!Maths.ready) return;
  typeset(document.body);
  new MutationObserver((list) => {
    const todo = new Set();
    for (const m of list) {
      if (m.type === 'characterData') { if (hasTex(m.target.data) && !inKatex(m.target.parentNode)) todo.add(m.target.parentNode); continue; }
      m.addedNodes.forEach((n) => {
        if (n.nodeType === 3) { if (hasTex(n.data) && !inKatex(n.parentNode)) todo.add(n.parentNode); }
        else if (n.nodeType === 1 && !inKatex(n) && hasTex(n.textContent)) todo.add(n);
      });
    }
    todo.forEach((el) => { if (el && el.isConnected) typeset(el); });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
