// Língua das mensagens: lingua.js já rodou antes deste arquivo.
const Lc = (pt, en) => typeof window !== "undefined" && window.LINGUA === "en" ? en : pt;
// Conta do aluno e sincronização, direto na API do Supabase, sem biblioteca.
// O app continua funcionando sem internet: o aparelho guarda tudo e envia quando der.
const CONTA = (() => {
  if (typeof CONFIG === "undefined") return null; // nos testes
  // Só o endereço do projeto no Supabase serve. Com qualquer outro, o portal segue sem contas em vez de mostrar um formulário que falha.
  const base = String(CONFIG.url || "").trim().replace(/\/+$/, ""), ativa = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base) && /^(sb_publishable_|eyJ)/.test(CONFIG.chave || ""), GUARDA = "uri-sessao";
  let sessao = null;
  try { sessao = JSON.parse(localStorage.getItem(GUARDA)); } catch { /* sessão inválida: segue sem conta */ }
  const fixa = s => { sessao = s; s ? localStorage.setItem(GUARDA, JSON.stringify(s)) : localStorage.removeItem(GUARDA); };
  const ERROS = {
    invalid_credentials: Lc("E-mail ou senha não conferem.", "E-mail or password is incorrect."), user_already_exists: Lc("Já existe uma conta com este e-mail. Use Entrar.", "An account with this e-mail already exists. Use Sign in."),
    weak_password: Lc("Senha fraca. Use pelo menos 8 caracteres.", "Weak password. Use at least 8 characters."), email_not_confirmed: Lc("Confirme o e-mail pelo link que enviamos e tente de novo.", "Confirm your e-mail with the link we sent and try again."),
    otp_expired: Lc("Este link venceu ou já foi usado. Peça outro.", "This link has expired or was already used. Ask for another."), signup_disabled: Lc("O cadastro está fechado no momento.", "Sign-up is closed at the moment."), PGRST205: Lc("Sua conta existe, mas o servidor ainda não está pronto para guardar o progresso. Avise a Uri Academia.", "Your account exists, but the server is not ready to store progress yet. Please let Uri Academia know."),
    over_email_send_rate_limit: Lc("Muitos e-mails enviados. Tente de novo mais tarde.", "Too many e-mails sent. Try again later."), validation_failed: Lc("Confira o e-mail digitado.", "Check the e-mail you typed."), email_address_invalid: Lc("Confira o e-mail digitado.", "Check the e-mail you typed."),
  };

  async function pede(caminho, { metodo = "POST", corpo, token, extra } = {}) {
    let r;
    try {
      r = await fetch(base + caminho, {
        method: metodo,
        headers: { apikey: CONFIG.chave, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
    } catch { throw Object.assign(Error(Lc("Sem conexão. Tente de novo quando a internet voltar.", "No connection. Try again when you are back online.")), { rede: true }); }
    const t = await r.text();
    let j = null;
    try { j = t ? JSON.parse(t) : null; } catch { /* resposta sem JSON */ }
    if (!r.ok) throw Object.assign(Error(ERROS[j && (j.error_code || j.code)] || Lc("Não deu certo agora. Tente de novo em alguns minutos.", "That didn't work right now. Try again in a few minutes.")), { status: r.status });
    return j;
  }
  const abre = j => fixa({ token: j.access_token, renova: j.refresh_token, vence: Date.now() + j.expires_in * 1000, id: j.user.id, email: j.user.email });
  const aqui = () => encodeURIComponent(location.origin + location.pathname); // para onde o link do e-mail volta
  let renovando = null;
  async function token() {
    if (!sessao) throw Error(Lc("Entre na sua conta.", "Sign in to your account."));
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
      const j = await pede("/auth/v1/signup?redirect_to=" + aqui(), { corpo: { email, password: senha } });
      if (!j.access_token) return false; // falta confirmar o e-mail
      abre(j);
      return true;
    },
    async entrar(email, senha) { abre(await pede("/auth/v1/token?grant_type=password", { corpo: { email, password: senha } })); },
    esqueci: email => pede("/auth/v1/recover?redirect_to=" + aqui(), { corpo: { email } }),
    // O link do e-mail volta com a sessão depois do #.
    async doLink() {
      const h = new URLSearchParams(location.hash.slice(1)), t = h.get("access_token");
      if (ativa && h.get("error")) { history.replaceState(null, "", location.pathname); throw Error(ERROS[h.get("error_code")] || Lc("O link não funcionou. Peça outro.", "The link did not work. Ask for another.")); }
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
    return { ...x, cartas: so(x.cartas), gram: so(x.gram), letras: so(x.letras), hanja: so(x.hanja), caderno: so(x.caderno), lidos: so(x.lidos), bichos: so(x.bichos), achados: so(x.achados), jogos: so(x.jogos), fases: {}, selos: {}, base: 0, hist: {}, dia: { data: "" }, zerado: z };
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
  // Fases por dia [começadas, concluídas, que andaram na estrada]: fica o maior de cada aparelho.
  const fases = { ...a.fases };
  for (const k in b.fases) fases[k] = fases[k] ? fases[k].map((v, i) => Math.max(v, b.fases[k][i] || 0)) : b.fases[k];
  const novo = (a.mexido || 0) >= (b.mexido || 0) ? a : b, velho = novo === a ? b : a;
  const dia = a.dia.data === b.dia.data
    ? Object.fromEntries(Object.keys({ ...a.dia, ...b.dia }).map(k => [k, k === "data" ? a.dia.data : Math.max(a.dia[k] || 0, b.dia[k] || 0)]))
    : a.dia.data > b.dia.data ? a.dia : b.dia;
  return {
    ...velho, ...novo, hist, dia, fases, ...(a.base === undefined && b.base === undefined ? {} : { base: Math.max(a.base || 0, b.base || 0) }), selos: { ...a.selos, ...b.selos },
    bichos: recente(a.bichos, b.bichos), achados: recente(a.achados, b.achados), jogos: recente(a.jogos, b.jogos), cantos: recente(a.cantos, b.cantos),
    cartas: recente(a.cartas, b.cartas), gram: recente(a.gram, b.gram), letras: recente(a.letras, b.letras), hanja: recente(a.hanja, b.hanja), caderno: recente(a.caderno, b.caderno),
    lidos: recente(a.lidos, b.lidos), inicio: a.inicio || b.inicio, mexido: Math.max(a.mexido || 0, b.mexido || 0),
  };
}
if (typeof module !== "undefined") module.exports = { junta };
