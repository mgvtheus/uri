// node testes/conta.test.js : conta e sincronização contra um Supabase de mentira, na memória.
const fs = require("fs"), vm = require("vm"), assert = require("assert"), path = require("path");
const banco = {}, usuarios = {}, pedidos = []; let rede = true;
const guarda = {}, localStorage = { getItem: k => guarda[k] ?? null, setItem: (k, v) => { guarda[k] = v; }, removeItem: k => { delete guarda[k]; } };
const r = (status, j) => ({ ok: status < 400, status, text: async () => j === undefined ? "" : JSON.stringify(j) });
const sessao = (e, dura = 3600) => ({ access_token: "t-" + e, refresh_token: "r-" + e, expires_in: dura, user: { id: "id-" + e, email: e } });
async function fetch(u, o) {
  if (!rede) throw Error("sem rede");
  pedidos.push(u); const c = o.body && JSON.parse(o.body), quem = (o.headers.Authorization || "").replace("Bearer t-", "");
  assert.equal(o.headers.apikey, "chave");
  if (u.includes("/signup")) { if (usuarios[c.email]) return r(422, { error_code: "user_already_exists" }); usuarios[c.email] = c.password; return r(200, sessao(c.email, 30)); }
  if (u.includes("grant_type=password")) return usuarios[c.email] === c.password ? r(200, sessao(c.email)) : r(400, { error_code: "invalid_credentials" });
  if (u.includes("grant_type=refresh")) return r(200, sessao(c.refresh_token.slice(2)));
  if (u.includes("/logout")) return r(204);
  if (u.includes("/progresso")) { if (!usuarios[quem]) return r(401, {}); if (o.method === "GET") return r(200, banco["id-" + quem] ? [{ dados: banco["id-" + quem] }] : []); assert.equal(c.aluno, "id-" + quem); banco[c.aluno] = c.dados; return r(201); }
  return r(404, {});
}
const ctx = vm.createContext({ CONFIG: { url: "https://x.supabase.co", chave: "chave" }, localStorage, fetch, location: { origin: "http://l", pathname: "/", hash: "" }, history: {}, URLSearchParams, console });
vm.runInContext(fs.readFileSync(path.join(__dirname, "../site/conta.js"), "utf8") + ";this.CONTA=CONTA", ctx);
(async () => {
  const C = ctx.CONTA;
  assert.equal(await C.criar("a@x", "12345678"), true); assert.equal(C.id, "id-a@x");
  assert.equal(await C.baixar(), null);                       // a sessão de 30 s foi renovada antes
  assert(pedidos.some(u => u.includes("grant_type=refresh")));
  await C.enviar({ v: 1, n: 7 }); assert.equal((await C.baixar()).n, 7);
  await C.sair(); assert.equal(C.id, null); await assert.rejects(C.baixar());
  await assert.rejects(C.entrar("a@x", "errada"), /não conferem/); await assert.rejects(C.criar("a@x", "12345678"), /Já existe/);
  await C.criar("b@x", "12345678"); assert.equal(await C.baixar(), null); // um aluno não vê o outro
  rede = false; await assert.rejects(C.enviar({}), /Sem conexão/); assert.equal(C.id, "id-b@x"); // sem rede continua na conta
  console.log("conta: tudo certo");
})().catch(e => { console.error(e); process.exit(1); });
