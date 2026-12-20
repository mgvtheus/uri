// Conta do aluno e sincronização, direto na API do Supabase, sem biblioteca.
// O app continua funcionando sem internet: o aparelho guarda tudo e envia quando der.
const CONTA = (() => {
  if (typeof CONFIG === "undefined") return null; // nos testes
  const ativa = !!(CONFIG.url && CONFIG.chave), GUARDA = "uri-sessao";
  let sessao = null;
  try { sessao = JSON.parse(localStorage.getItem(GUARDA)); } catch { /* sessão inválida: segue sem conta */ }
  const fixa = s => { sessao = s; s ? localStorage.setItem(GUARDA, JSON.stringify(s)) : localStorage.removeItem(GUARDA); };
  const ERROS = {
    invalid_credentials: "E-mail ou senha não conferem.", user_already_exists: "Já existe uma conta com este e-mail. Use Entrar.",
    weak_password: "Senha fraca. Use pelo menos 8 caracteres.", email_not_confirmed: "Confirme o e-mail pelo link que enviamos e tente de novo.",
    over_email_send_rate_limit: "Muitos e-mails enviados. Tente de novo mais tarde.", validation_failed: "Confira o e-mail digitado.", email_address_invalid: "Confira o e-mail digitado.",
  };

  async function pede(caminho, { metodo = "POST", corpo, token, extra } = {}) {
    let r;
    try {
      r = await fetch(CONFIG.url + caminho, {
        method: metodo,
        headers: { apikey: CONFIG.chave, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
    } catch { throw Object.assign(Error("Sem conexão. Tente de novo quando a internet voltar."), { rede: true }); }
    const t = await r.text();
    let j = null;
    try { j = t ? JSON.parse(t) : null; } catch { /* resposta sem JSON */ }
    if (!r.ok) throw Object.assign(Error(ERROS[j && (j.error_code || j.code)] || "Não deu certo agora. Tente de novo em alguns minutos."), { status: r.status });
    return j;
  }
  const abre = j => fixa({ token: j.access_token, renova: j.refresh_token, vence: Date.now() + j.expires_in * 1000, id: j.user.id, email: j.user.email });
  let renovando = null;
  async function token() {
    if (!sessao) throw Error("Entre na sua conta.");
    if (sessao.vence - Date.now() > 60000) return sessao.token;
    renovando ||= pede("/auth/v1/token?grant_type=refresh_token", { corpo: { refresh_token: sessao.renova } }).then(abre)
      .catch(e => { if (e.status === 400 || e.status === 401) fixa(null); throw e; }).finally(() => { renovando = null; });
    await renovando;
    return sessao.token;
  }
  return {
    ativa,
    get id() { return sessao && sessao.id; },
    get email() { return sessao && sessao.email; },
    async criar(email, senha) {
      const j = await pede("/auth/v1/signup", { corpo: { email, password: senha } });
      if (!j.access_token) return false; // falta confirmar o e-mail
      abre(j);
      return true;
    },
    async entrar(email, senha) { abre(await pede("/auth/v1/token?grant_type=password", { corpo: { email, password: senha } })); },
    esqueci: email => pede("/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { corpo: { email } }),
    // O link do e-mail volta com a sessão depois do #.
    async doLink() {
      const h = new URLSearchParams(location.hash.slice(1)), t = h.get("access_token");
      if (!ativa || !t) return null;
      history.replaceState(null, "", location.pathname);
      const u = await pede("/auth/v1/user", { metodo: "GET", token: t });
      abre({ access_token: t, refresh_token: h.get("refresh_token"), expires_in: +h.get("expires_in") || 3600, user: u });
      return h.get("type");
    },
    async trocaSenha(senha) { await pede("/auth/v1/user", { metodo: "PUT", corpo: { password: senha }, token: await token() }); },
    async sair() {
      const t = sessao && sessao.token;
      fixa(null);
      if (t) await pede("/auth/v1/logout?scope=local", { token: t }).catch(() => {});
    },
    async baixar() {
      const j = await pede("/rest/v1/progresso?select=dados", { metodo: "GET", token: await token() });
      return j[0] ? j[0].dados : null;
    },
    async enviar(dados) {
      const t = await token();
      await pede("/rest/v1/progresso?on_conflict=aluno", {
        token: t, corpo: { aluno: sessao.id, dados, atualizado: new Date().toISOString() },
        extra: { Prefer: "resolution=merge-duplicates,return=minimal" },
      });
    },
  };
})();

// Junta o progresso de dois aparelhos sem perder nada: em cada item vale o estudo mais recente.
function junta(a, b) {
  if (!a) return b;
  if (!b) return a;
  // Quem recomeçou do zero em um aparelho não recebe de volta o estudo anterior a isso.
  const z = Math.max(a.zerado || 0, b.zerado || 0);
  const corta = x => {
    if ((x.zerado || 0) >= z) return x;
    const so = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v.ult > z));
    return { ...x, cartas: so(x.cartas), gram: so(x.gram), letras: so(x.letras), caderno: so(x.caderno), lidos: so(x.lidos), hist: {}, dia: { data: "" }, zerado: z };
  };
  a = corta(a); b = corta(b);
  const recente = (x = {}, y = {}) => {
    const o = { ...x };
    for (const k in y) if (!o[k] || (y[k].ult || 0) > (o[k].ult || 0)) o[k] = y[k];
    return o;
  };
  const hist = { ...a.hist };
  for (const k in b.hist) {
    const x = hist[k], y = b.hist[k];
    hist[k] = x ? [Math.max(x[0], y[0]), Math.max(x[1], y[1])] : y;
  }
  const novo = (a.mexido || 0) >= (b.mexido || 0) ? a : b, velho = novo === a ? b : a;
  const dia = a.dia.data === b.dia.data
    ? Object.fromEntries(Object.keys({ ...a.dia, ...b.dia }).map(k => [k, k === "data" ? a.dia.data : Math.max(a.dia[k] || 0, b.dia[k] || 0)]))
    : a.dia.data > b.dia.data ? a.dia : b.dia;
  return {
    ...velho, ...novo, hist, dia,
    cartas: recente(a.cartas, b.cartas), gram: recente(a.gram, b.gram), letras: recente(a.letras, b.letras), caderno: recente(a.caderno, b.caderno),
    lidos: { ...a.lidos, ...b.lidos }, inicio: a.inicio || b.inicio, mexido: Math.max(a.mexido || 0, b.mexido || 0),
  };
}
if (typeof module !== "undefined") module.exports = { junta };
