// Confere os dados das raízes: cada palavra, lida raiz por raiz, tem de dar o hangul do curso.
const fs = require("fs"), vm = require("vm"), c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + "/../site/dados.js", "utf8") + ";this.D=DADOS", c);
const D = c.D, P = new Set(D.palavras.map(p => p.h)); let mau = 0;
const diz = m => { mau++; console.log(m); };
for (const x of D.hanja) {
  if (x.r.length !== 10) diz(x.t + ": " + x.r.length + " raízes");
  for (const r of x.r) for (const w of r.w) if (!D.emhanja[w].includes(r.c)) diz(w + " sem " + r.c);
  for (const q of x.q) if ([...q.c].some(z => !D.raizes[z])) diz(q.c + " com raiz desconhecida");
}
for (const w in D.emhanja) if (!P.has(w) && !(w in D.apoio)) diz(w + " fora do curso");
console.log(`hanja: ${mau ? mau + " falhas" : "tudo certo"}`); process.exit(mau ? 1 : 0);
