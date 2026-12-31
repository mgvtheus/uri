// node testes/junta.test.js
const { junta } = require("../site/conta.js"), assert = require("assert");
const c = ult => ({ s: 3, d: 5, ult, vence: ult + 1, n: 1 });
const base = { v: 1, cartas: {}, gram: {}, letras: {}, caderno: {}, lidos: {}, hist: {}, cfg: {}, dia: { data: "2026-01-01", novas: 1 }, mexido: 1, zerado: 0 };
const a = { ...base, cartas: { 물: c(10), 밥: c(20) }, hist: { x: [3, 2] } }, b = { ...base, mexido: 2, cartas: { 물: c(15), 집: c(5) }, hist: { x: [2, 2], y: [1, 1] }, dia: { data: "2026-01-01", novas: 4 } };
const j = junta(a, b);
assert.deepEqual(Object.keys(j.cartas).sort(), ["물", "밥", "집"].sort()); assert.equal(j.cartas.물.ult, 15);
assert.deepEqual(j.hist, { x: [3, 2], y: [1, 1] }); assert.equal(j.dia.novas, 4);
assert.equal(junta(a, null), a); assert.equal(junta(null, b), b);
// Recomeçar do zero vale para todos os aparelhos, nas duas ordens.
const z = { ...base, zerado: 12, mexido: 12, dia: { data: "2026-01-02" } };
for (const r of [junta(z, b), junta(b, z)]) { assert.deepEqual(Object.keys(r.cartas), ["물"]); assert.deepEqual(r.hist, {}); assert.equal(r.zerado, 12); assert.equal(r.dia.data, "2026-01-02"); }
// Jornada: fases somam pelo maior de cada dia, selos se unem, o registro mais novo vence, e música apagada não volta.
const p = { ...a, base: 3, fases: { x: [4, 3, 3], y: [1, 1, 1] }, selos: { x: 1 }, bichos: { tigre: { n: 1, est: 2, ult: 5 } }, cantos: { c1: { fora: 1, ult: 9 } } }, q = { ...b, base: 0, fases: { x: [2, 5, 2] }, selos: { y: 1 }, bichos: { tigre: { n: 2, est: 3, ult: 8 } }, cantos: { c1: { t: "t", l: [], ult: 4 } } };
for (const r of [junta(p, q), junta(q, p)]) { assert.deepEqual(r.fases, { x: [4, 5, 3], y: [1, 1, 1] }); assert.equal(r.base, 3); assert.deepEqual(r.selos, { x: 1, y: 1 }); assert.equal(r.bichos.tigre.n, 2); assert.equal(r.cantos.c1.fora, 1); }
console.log("junta: tudo certo");
