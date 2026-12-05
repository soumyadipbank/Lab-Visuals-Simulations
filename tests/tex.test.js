/* Run: node tests/tex.test.js : every $...$ formula written in the lab scripts must be valid TeX for KaTeX (+ mhchem). */
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
globalThis.katex = require(path.join(root, 'vendor/katex/katex.min.js'));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/katex/mhchem.min.js'), 'utf8'));
let problems = 0, count = 0;
const files = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js') && f !== 'maths.js');
for (const f of files) {
  const src = fs.readFileSync(path.join(root, 'js', f), 'utf8');
  for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'/g)) {
    if (m[0].indexOf('$') < 0) continue;
    let s; try { s = Function('"use strict"; return ' + m[0])(); } catch (e) { continue; }
    if (!/\$[^$]*\\|\$\$/.test(s) && !/\$[^$\d][^$]*\$/.test(s)) continue;   /* only strings that hold TeX */
    if (/\$\d/.test(s) && !/\\/.test(s)) continue;                                /* regex replacement strings like '$1<sub>$2</sub>' */
    const parts = s.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/).filter((p) => /^\$/.test(p) && /\$$/.test(p) && p.length > 2);
    for (const p of parts) {
      const display = p.startsWith('$$'), tex = display ? p.slice(2, -2) : p.slice(1, -1);
      count++;
      try { katex.renderToString(tex, { throwOnError: true, displayMode: display, strict: 'ignore' }); }
      catch (e) { problems++; console.log('PROBLEM in js/' + f + ': ' + tex + '\n   ' + e.message.split('\n')[0]); }
    }
  }
}
console.log(count + ' formulas checked');
console.log(problems ? problems + ' problem(s)' : 'TeX tests passed.');
process.exit(problems ? 1 : 0);
