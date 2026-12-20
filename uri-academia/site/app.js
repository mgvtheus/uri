// Portal da Uri Academia. Conteúdo em dados.js (gerado por construir.py), memória em fsrs.js,
// pronúncia e teclado em som.js, conta em conta.js, exercícios em estudo.js.
const $ = s => document.querySelector(s), tela = $("#tela"), DIA = FSRS.DIA;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const embaralha = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pl = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
const P = DADOS.palavras, G = DADOS.gramatica, GRUPOS = DADOS.alfabeto, LETRAS = GRUPOS.flatMap(g => g.l);
const MAPA = new Map(P.map((p, i) => [p.h, Object.assign(p, { i })])), SO_LETRAS = new Set(LETRAS.map(l => l.h));
// O dia vira às 4 h da manhã, para quem estuda tarde.
const hoje = (t = Date.now()) => { const d = new Date(t - 4 * 3600e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fimDoDia = () => { const d = new Date(Date.now() - 4 * 3600e3); d.setHours(28, 0, 0, 0); return d.getTime(); };
const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const svg = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  som: svg('<path d="M4 10v4h4l5 4V6l-5 4z"/><path class="onda" d="M16 9.5a4 4 0 0 1 0 5"/><path class="onda o2" d="M18.5 7a8 8 0 0 1 0 10"/>'),
  lento: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
};
let tAviso;
function avisa(t) { const a = $("#aviso"); a.textContent = t; a.classList.add("ver"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), 3600); }

/* ---------- progresso ---------- */
const diaNovo = () => ({ data: hoje(), novas: 0, revs: 0, gram: 0, letras: 0, fala: 0 });
const vazio = () => ({ v: 1, cartas: {}, gram: {}, letras: {}, hanja: {}, caderno: {}, lidos: {}, hist: {}, cfg: { novas: 0, auto: true, min: 20, tecla: "app" }, dia: diaNovo(), inicio: false, mexido: 0, zerado: 0 });
const completa = x => { const v = vazio(); return { ...v, ...x, cfg: { ...v.cfg, ...x.cfg }, dia: { ...v.dia, ...x.dia } }; };
const boa = c => c && c.s > 0 && c.d >= 1 && c.ult > 0 && c.vence > 0;
const ehProgresso = x => !!x && x.v === 1 && [x.cartas, x.gram, x.letras].every(o => o && typeof o === "object" && Object.values(o).every(boa));
const chave = id => "uri1:" + (id || "aparelho");
function le(id) { try { const x = JSON.parse(localStorage.getItem(chave(id))); return ehProgresso(x) ? completa(x) : null; } catch { return null; } }
let S = le(CONTA.id) || vazio();
function guarda() {
  try { localStorage.setItem(chave(CONTA.id), JSON.stringify(S)); } catch { avisa("Não consegui guardar o progresso neste aparelho. Salve uma cópia em Conta."); }
}
let tEnvio = 0;
function salva() {
  S.mexido = Date.now(); guarda();
  if (CONTA.id) { clearTimeout(tEnvio); tEnvio = setTimeout(sincroniza, 8000); }
}
// Baixa, junta e só então envia: estudar em dois aparelhos não apaga nada.
let sincronizando = null, estadoSinc = "";
function sincroniza() {
  if (!CONTA.id) return Promise.resolve(false);
  return sincronizando ||= (async () => {
    const id = CONTA.id;
    clearTimeout(tEnvio); tEnvio = 0;
    try {
      const nuvem = await CONTA.baixar();
      if (CONTA.id !== id) return false;
      if (ehProgresso(nuvem)) { S = completa(junta(S, completa(nuvem))); guarda(); }
      await CONTA.enviar(S);
      estadoSinc = "Sincronizado às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      return true;
    } catch (e) { estadoSinc = e.message; return false; } finally { sincronizando = null; const b = $("#sinc"); if (b) b.textContent = estadoSinc; }
  })();
}
function viraDia() { if (S.dia.data !== hoje()) S.dia = diaNovo(); }
const carta = h => S.cartas[h], vistas = h => !!carta(h);
const grau = c => !c ? "nova" : c.s >= 14 ? "sei" : "apr";
const NOME = { nova: "Ainda não vi", apr: "Aprendendo", sei: "Já sei" };
// Palavra de apoio (nome próprio) conta como conhecida; palavra fora do curso, não.
const conhece = l => l && l.includes("+") ? l.split("+").every(conhece) : MAPA.has(l) ? vistas(l) : l !== null && l in DADOS.apoio;
const pctConhecido = tks => tks.length ? tks.filter(t => conhece(t[1])).length / tks.length : 0;
const alfabetoPronto = () => LETRAS.every(l => S.letras[l.h]);

function registra(n, repete) {
  viraDia(); S.dia.revs++;
  if (!repete) { const x = S.hist[hoje()] || (S.hist[hoje()] = [0, 0]); x[0]++; if (n > 1) x[1]++; }
  salva();
}
function nota(h, n, repete) {
  viraDia();
  if (!carta(h)) S.dia.novas++;
  S.cartas[h] = FSRS.revisar(carta(h) || null, n, Date.now());
  registra(n, repete);
}
// Marca como conhecida sem exercício. A revisão futura confirma se é verdade.
const sabida = (s, dias) => ({ s, d: 5, n: 3, ult: Date.now(), vence: Date.now() + dias * DIA, est: 1 });
function sequencia() {
  let n = 0, t = Date.now();
  if (!S.hist[hoje(t)]) t -= DIA;
  while (S.hist[hoje(t)]) { n++; t -= DIA; }
  return n;
}
const vencidas = (obj, chaves) => { const f = fimDoDia(); return chaves.filter(k => obj[k] && obj[k].vence < f); };

/* ---------- voz ---------- */
// Gravação de falante nativo, se houver; senão, a voz coreana do próprio aparelho (sotaque de Seul).
let vozes = [];
const temFala = "speechSynthesis" in window;
function carregaVozes() { vozes = temFala ? speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)) : []; }
carregaVozes();
if (temFala) speechSynthesis.addEventListener?.("voiceschanged", carregaVozes);
const semPonto = t => t.replace(/[\s.,?!]/g, "");
const gravada = t => DADOS.gravacoes[semPonto(t)];
const temSom = t => vozes.length > 0 || !!gravada(t);
const tocador = new Audio();
let pedido = 0;
const apagaLuz = () => document.querySelectorAll(".tocando").forEach(b => b.classList.remove("tocando"));
function paraSom() { pedido++; if (temFala) speechSynthesis.cancel(); tocador.pause(); apagaLuz(); }
function toca(texto, vel = 1) {
  paraSom();
  if (!temSom(texto)) return Promise.resolve();
  const meu = pedido;
  document.querySelectorAll("[data-som]").forEach(b => b.classList.toggle("tocando", b.dataset.som === texto));
  return new Promise(fim => {
    const acaba = () => { clearTimeout(limite); if (meu === pedido) apagaLuz(); fim(); };
    const limite = setTimeout(acaba, 15000), g = gravada(texto);
    if (g) { tocador.src = "audio/" + g; tocador.playbackRate = vel; tocador.onended = tocador.onerror = acaba; tocador.play().catch(acaba); return; }
    // Sem aspas angulares nem dicas entre parênteses, que a voz leria em voz alta.
    const u = new SpeechSynthesisUtterance(texto.replace(/\([^)]*\)/g, "").replace(/[《》〈〉]/g, ""));
    u.voice = vozes.find(v => v.localService) || vozes[0]; u.lang = u.voice.lang; u.rate = .85 * vel;
    u.onend = u.onerror = acaba;
    speechSynthesis.speak(u);
  });
}
const botaoSom = (t, cls = "", rot = "Ouvir") => temSom(t) ? `<button type="button" class="som ${cls}" data-som="${esc(t)}" aria-label="${rot}">${I.som}</button>` : "";
const botaoLento = t => temSom(t) ? `<button type="button" class="som" data-som="${esc(t)}" data-vel="0.65" aria-label="Ouvir devagar">${I.lento}</button>` : "";
document.addEventListener("click", e => {
  const s = e.target.closest("[data-som]"); if (s) return void toca(s.dataset.som, +s.dataset.vel || 1);
  const w = e.target.closest("[data-pal]"); if (w) detalhe(w.dataset.pal, w.dataset.forma);
});
const avisoVoz = () => vozes.length ? "A voz é sintética e tem sotaque de Seul. Para ouvir Pyongyang, use as aulas da Voice of Korea em “Ler e ouvir”."
  : "Este aparelho não tem voz em coreano, então os exercícios de ouvir ficam desligados. Instale o coreano nas opções de conversão de texto em voz do sistema.";

/* ---------- telas ---------- */
const ABAS = [["inicio", "학", "Estudar"], ["alfabeto", "글", "Alfabeto"], ["gramatica", "문", "Gramática"], ["ler", "읽", "Ler e ouvir"], ["palavras", "말", "Palavras"]];
let abaAtual = "inicio", tecla = null;
function desenha(html, cheia = false, quieta = false) {
  tecla = tela.onclick = null;
  tela.className = (cheia ? "cheia" : "") + (quieta ? " quieta" : "");
  tela.innerHTML = html;
  $("#abas").classList.toggle("fora", cheia);
  if (!quieta) scrollTo(0, 0);
}
function vai(aba) {
  paraSom(); paraGravacao(); abaAtual = aba;
  const nav = $("#abas"), k = ABAS.findIndex(x => x[0] === aba);
  if (!nav.children.length) nav.innerHTML = `<div><i class="pilula"></i>${ABAS.map(([id, h, n]) => `<button data-aba="${id}"><span aria-hidden="true">${h}</span>${n}</button>`).join("")}</div>`;
  nav.querySelectorAll("button").forEach((b, i) => i === k ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  nav.style.setProperty("--k", Math.max(0, k)); nav.classList.toggle("sem", k < 0);
  ({ inicio: telaInicio, alfabeto: telaAlfabeto, gramatica: telaGramatica, ler: telaLer, palavras: telaPalavras, hanja: telaHanja, conta: telaConta, ciencia: telaCiencia })[aba]();
}
$("#abas").onclick = e => { const b = e.target.closest("[data-aba]"); if (b) vai(b.dataset.aba); };
document.addEventListener("keydown", e => { if (tecla && !$("#detalhe").open) tecla(e); });
const volta = (aba, titulo) => `<div class="linha"><button class="fechar" aria-label="Voltar" data-volta="${aba}">‹</button><h1 style="margin:0">${esc(titulo)}</h1></div>`;
tela.addEventListener("click", e => { const b = e.target.closest("[data-volta]"); if (b) vai(b.dataset.volta); });

// Apoio em letras latinas: aparece só enquanto a palavra tem alguma letra que a pessoa ainda não estudou.
const precisaLeitura = h => [...h].some(c => c >= "가" && c <= "힣" && SOM.abre(c).some(x => SO_LETRAS.has(x) && !S.letras[x]));
const latina = h => SOM.leitura(SOM.pronuncia(h));
const leituraSe = h => precisaLeitura(h) ? `<div class="leitura">${latina(h)}</div>` : "";
const soa = h => { const s = SOM.pronuncia(h); return s === h ? "" : `<div class="leitura" lang="ko">soa [${esc(s)}]</div>`; };
const textoDe = tks => tks.map(t => t[0] + (t[2] || "")).join(" ");
function htmlFrase(tks, { alvo, buraco, meio } = {}) {
  return `<div class="frase ${meio ? "meio" : ""}" lang="ko">${tks.map(([f, l, p]) => {
    if (buraco && buraco === l) return `<span class="tk"><span class="han">＿＿${esc(p || "")}</span></span>`;
    const han = `<span class="han">${esc(f)}${esc(p || "")}</span>`;
    if (buraco) return `<span class="tk">${han}</span>`;
    return `<button type="button" class="tk ${alvo && alvo === l ? "alvo" : ""} ${l ? "" : "fora"}" data-pal="${esc(l || "")}" data-forma="${esc(f)}">${precisaLeitura(f) ? `<small>${latina(f)}</small>` : ""}${han}</button>`;
  }).join("")}</div>`;
}

/* ---------- ficha da palavra ---------- */
const PARTICULAS = { 께서는: "sujeito com muito respeito + tópico", 께서: "sujeito com muito respeito", 에서는: "em (lugar da ação) + tópico", 에서: "em (onde a ação acontece) ou de (origem)", 에게: "para (pessoa)", 에는: "em + tópico", 에: "em, a, para (lugar ou hora)", 으로: "para (direção), com, por meio de", 로: "para (direção), com, por meio de", 부터: "desde", 까지: "até", 들: "plural", 들이: "plural + sujeito", 들은: "plural + tópico", 와: "e, com", 과: "e, com", 은: "tópico", 는: "tópico", 이: "sujeito", 가: "sujeito", 을: "objeto", 를: "objeto", 의: "de (posse)", 도: "também", 만: "só" };
function detalhe(l, forma) {
  if (l.includes("+") && !MAPA.has(l)) {
    const d = $("#detalhe"); // palavra composta, que no Norte se escreve sem espaço: mostra as partes
    d.innerHTML = `<div class="linha"><div class="cresce"><div class="gigante" lang="ko" style="font-size:34px">${esc(forma)}</div><div class="leitura">${latina(forma)}</div></div>${botaoSom(forma)}<button class="fechar" aria-label="Fechar" id="fx">×</button></div><p class="suave">Palavra composta. As partes são:</p>${l.split("+").map(h => `<p><button class="tk" data-pal="${esc(h)}"><span class="han" lang="ko" style="font-size:22px">${esc(h)}</span></button> <span>${esc(MAPA.get(h)?.pt || DADOS.apoio[h] || "")}</span></p>`).join("")}`;
    if (!d.open) d.showModal();
    $("#fx").onclick = () => d.close();
    return;
  }
  const d = $("#detalhe"), p = MAPA.get(l), c = p && carta(l), cad = !!S.caderno[l] && !S.caderno[l].fora, h = p ? l : forma || l;
  const resto = p && "snp".includes(p.c) && forma && forma.startsWith(l) ? forma.slice(l.length) : "", par = PARTICULAS[resto];
  const canta = p ? CANAL.filter(m => l in m.w).length : 0;
  const usos = p ? FRASES.filter(x => x.p !== p && x.f.some(t => t[1] === l)).slice(0, 3) : [];
  d.innerHTML = `<div class="linha"><div class="cresce"><div class="gigante" lang="ko" style="font-size:40px">${esc(h)}</div><div class="leitura">${latina(h)}</div>${soa(h)}</div>${botaoSom(h)}<button class="fechar" aria-label="Fechar" id="fx">×</button></div>
    ${p ? `<p class="sentido">${esc(p.pt)}</p><p class="peq suave">${DADOS.classes[p.c]} · ${NOME[grau(c)]}${c && !c.est ? `, ${pl(c.n, "revisão", "revisões")}` : ""}</p>
      ${forma && forma !== l ? `<p class="peq">Na frase: <b lang="ko">${esc(forma)}</b>${par ? ` = ${esc(l)} + ${resto} (${par})` : ` (forma de ${esc(l)})`}</p>` : ""}${canta > 2 ? `<p class="peq suave">Aparece em ${canta} das ${CANAL.length} músicas.</p>` : ""}${p.n ? `<p class="peq suave">Apareceu ${pl(p.n, "vez", "vezes")} em ${DADOS.lidos} textos da KCNA e da Voice of Korea.</p>` : ""}
      ${p.d ? `<p class="dica">${esc(p.d)}</p>` : ""}${DADOS.emhanja[l] ? `<p class="peq">Raízes: ${partesHanja(DADOS.emhanja[l])}</p>` : ""}
      <div class="cartao plano-fundo"><div class="linha"><div class="cresce">${htmlFrase(p.f, { alvo: l })}<p class="trad">${esc(p.ft)}</p></div>${botaoSom(textoDe(p.f), "mini")}</div></div>
      ${usos.map(x => `<p class="peq"><b lang="ko">${esc(textoDe(x.f))}</b><br><span class="suave">${esc(x.ft)}</span></p>`).join("")}
      <button class="largo" id="cad">${cad ? "Tirar do caderno" : "Guardar no caderno"}</button>${grau(c) !== "sei" ? `<button class="link largo" id="sei">Já sei esta palavra</button>` : ""}`
    : l in DADOS.apoio ? `<p class="sentido">${esc(DADOS.apoio[l])}</p><p class="peq suave">Palavra de apoio, fora das revisões.</p>`
    : `<p>Esta palavra ainda não faz parte do curso.</p>`}`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  $("#fx").onclick = () => d.close();
  if (!p) return;
  $("#cad").onclick = () => { S.caderno[l] = { ult: Date.now(), ...(cad ? { fora: 1 } : {}) }; salva(); d.close(); avisa(cad ? "Saiu do caderno" : "Guardada no caderno"); if ($("#lis")) listaPalavras(); };
  if ($("#sei")) $("#sei").onclick = () => { S.cartas[l] = sabida(21, 14); salva(); d.close(); avisa("Marcada. Uma revisão em duas semanas confirma."); if ($("#lis")) listaPalavras(); };
}
$("#detalhe").addEventListener("click", e => { if (e.target === $("#detalhe")) $("#detalhe").close(); });

/* ---------- início ---------- */
// Monte, rio e um mirante de telhado curvo. A luz acompanha a hora do aluno. Parada de propósito: nada se mexe perto do texto.
const hora = (h = new Date().getHours()) => h < 5 || h >= 19 ? "noite" : h < 9 ? "manha" : h < 17 ? "tarde" : "ocaso";
const PAISAGEM = `<svg class="paisagem" viewBox="0 0 800 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
  <circle cx="664" cy="124" r="26" fill="var(--sol)" opacity=".92"/><circle cx="664" cy="124" r="42" fill="var(--sol)" opacity=".14"/>
  <path d="M0 196 90 150l70 24 96-62 74 46 92-52 66 44 92-70 84 68 64-32 72 40v104H0z" fill="var(--m1)"/>
  <path d="M0 222c70-30 130-34 200-14s120 14 190-10 130-18 200 4 140 14 210-12v70H0z" fill="var(--m2)"/>
  <g fill="var(--m3)"><path d="M662 196c18-2 30-8 40-20 10 12 22 18 40 20l-5 5h-70z"/><path d="M672 181c14-2 22-6 30-15 8 9 16 13 30 15l-4 4h-52z"/><path d="M676 200h5v22h-5zM699 200h5v22h-5zM722 200h5v22h-5zM668 220h67v6h-67z"/>
  <path d="m600 178 13 24h-7l11 20h-34l11-20h-7zM576 194l9 17h-5l8 14h-25l8-14h-5zM776 186l11 20h-6l10 18h-30l10-18h-6z"/>
  <path d="M0 240c90-14 190-16 290-6s200 10 290-6 150-14 220-4v36H0z"/></g></svg>`;
const heroi = dentro => `<header class="heroi ${hora()}">${PAISAGEM}${dentro}</header>`;
const nomeConta = () => CONTA.id ? CONTA.email : CONTA.ativa ? "Entrar" : "Conta";
const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let convite = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e; if (abaAtual === "inicio" && !tela.classList.contains("cheia")) telaInicio(true); });
function cartaoInstalar() {
  if (instalado()) return "";
  if (convite) return `<section class="cartao linha"><div class="cresce"><b>Instale no aparelho</b><p class="peq suave">Abre como um app e funciona sem internet.</p></div><button id="inst">Instalar</button></section>`;
  if (/iPhone|iPad/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return `<section class="cartao"><b>Instale no iPhone ou iPad</b><p class="peq suave">No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Abra pelo ícone${CONTA.ativa ? " e entre na sua conta" : " antes de começar: o progresso feito no Safari não passa para ele"}.</p></section>`;
  return "";
}
function ligaInstalar() { if ($("#inst")) $("#inst").onclick = async () => { const c = convite; convite = null; await c.prompt(); telaInicio(true); }; }
function telaInicio(quieta = false) {
  if (!S.inicio) return telaBoasVindas();
  const r = plano(), conta = g => P.filter(p => grau(carta(p.h)) === g).length, sei = conta("sei"), apr = conta("apr"), seq = sequencia(), lv = LETRAS.filter(l => S.letras[l.h]).length, min = [5, 10, 20, 30];
  desenha(`
    ${heroi(`<div><h1 lang="ko">안녕하십니까</h1><p>${seq > 1 ? `${seq} dias seguidos de estudo. Vamos a mais um?` : "Que bom ver você. Vamos estudar?"}</p></div><button id="cta">${esc(nomeConta())}</button>`)}
    <div class="colunas"><section class="cartao principal">
      <h2>${r.vazio ? "Tudo em dia!" : "Estudo recomendado"}</h2>
      ${r.vazio ? `<p class="suave">O próximo encontro com cada palavra já está marcado. Volte amanhã ou leia algo em “Ler e ouvir”.</p>` : `
      <p class="peq suave" id="lt">Quanto tempo você tem?</p>
      <div id="tempo" role="group" aria-labelledby="lt" style="--k:${min.indexOf(S.cfg.min)}"><i></i>${min.map(m => `<button data-m="${m}" aria-pressed="${m === S.cfg.min}">${m} min</button>`).join("")}</div>
      <button class="prim" id="ir">${S.dia.revs && S.dia.data === hoje() ? "Continuar" : "Começar"} · cerca de ${r.min} min</button>
      <ul class="plano">${r.linhas.map(([o, p, s]) => `<li><span class="selo han" aria-hidden="true">${s}</span><span><b>${esc(o)}</b><br><span class="peq suave">${esc(p)}</span></span></li>`).join("")}</ul>`}
      ${r.vazio && P.some(p => !carta(p.h)) ? `<button class="largo" id="mais">Aprender mais 5 palavras</button>` : ""}
    </section>
    <section class="cartao">
      <div class="numeros"><div><b>${sei}</b><span class="peq suave">já sei</span></div><div><b>${apr}</b><span class="peq suave">aprendendo</span></div><div><b>${seq}</b><span class="peq suave">${seq === 1 ? "dia seguido" : "dias seguidos"}</span></div></div>
      <div class="barra" style="margin-top:14px"><i style="width:${sei / P.length * 100}%"></i><i class="claro" style="width:${apr / P.length * 100}%"></i></div>
      <p class="peq suave">${sei + apr} de ${P.length} palavras · ${lv} de ${LETRAS.length} letras · ${Object.keys(S.gram).length} de ${G.length} lições de gramática</p>
    </section>
    ${cartaoInstalar()}
    <p class="peq suave centro">${avisoVoz()}</p></div>`, false, quieta);
  $("#cta").onclick = () => vai("conta");
  if ($("#tempo")) $("#tempo").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { S.cfg.min = +b.dataset.m; salva(); telaInicio(true); } };
  if ($("#ir")) $("#ir").onclick = () => sessao(plano());
  if ($("#mais")) $("#mais").onclick = () => sessao({ ...plano(), novas: 5 });
  ligaInstalar();
}
function telaBoasVindas() {
  desenha(`${heroi(`<div><h1>O coreano de Pyongyang, a partir do português</h1><p class="han" lang="ko">우리 말을 배웁시다</p></div>`)}
    <div class="colunas"><section class="cartao principal"><h2>Já estudei coreano</h2><p class="suave">Um teste de cerca de 5 minutos descobre o que você já sabe e pula essa parte.</p><button class="prim" id="teste">Fazer o nivelamento</button></section>
    <section class="cartao"><h2 style="margin-top:0">Estou começando</h2><p class="suave">Começa pelo alfabeto e pelos cumprimentos.</p><button class="largo" id="zero">Começar do zero</button></section>
    ${CONTA.ativa && !CONTA.id ? `<button class="link largo" id="tenho">Já tenho conta</button>` : ""}${cartaoInstalar()}</div>`);
  $("#zero").onclick = () => { S.inicio = true; salva(); vai("inicio"); };
  $("#teste").onclick = nivelamento;
  if ($("#tenho")) $("#tenho").onclick = () => vai("conta");
  ligaInstalar();
}

/* ---------- alfabeto ---------- */
const marcaAlfabeto = () => LETRAS.forEach((l, i) => { if (!S.letras[l.h]) S.letras[l.h] = sabida(21, 5 + i % 10); });
const htmlLetra = l => `<div class="linha" style="margin:10px 0"><span class="gigante" lang="ko" style="font-size:52px;min-width:64px;text-align:center">${l.h}</span><div class="cresce"><b>${esc(l.s)}</b><br><span class="peq suave">nome: <span lang="ko">${esc(l.n)}</span> · exemplo: <span lang="ko">${esc(l.e)}</span></span><br><span class="peq">${esc(l.p)}</span></div>${botaoSom(l.e, "mini")}</div>`;
function telaAlfabeto() {
  desenha(`<h1>Alfabeto: <span lang="ko">조선글</span></h1><p class="suave">Os grupos seguem a ordem das aulas da Uri. Toque em uma letra para ver o nome, o som e uma pista.</p>
    <div class="cartoes">${GRUPOS.map((g, i) => { const n = g.l.filter(l => S.letras[l.h]).length; return `<section class="cartao"><div class="linha entre"><h2 style="margin:0">${esc(g.t)}</h2><span class="peq suave">${n} de ${g.l.length}</span></div>
      <div class="grade">${g.l.map(l => `<button data-l="${l.h}"><span class="han" lang="ko">${l.h}</span><span class="peq suave" lang="ko">${esc(l.n)}</span></button>`).join("")}</div><button class="largo" data-g="${i}">${n < g.l.length ? "Aprender este grupo" : "Praticar"}</button></section>`; }).join("")}</div>
    ${alfabetoPronto() ? "" : `<button class="link largo" id="leio">Já leio o alfabeto todo</button>`}`);
  tela.onclick = e => {
    const g = e.target.closest("[data-g]"), l = e.target.closest("[data-l]");
    if (g) { const gr = GRUPOS[+g.dataset.g]; blocoLetras(gr, gr.l.some(x => !S.letras[x.h]), () => barra(0), () => { $(".fechar").onclick = () => vai("alfabeto"); }, () => vai("alfabeto")); }
    if (l) fichaLetra(LETRAS.find(x => x.h === l.dataset.l));
  };
  if ($("#leio")) $("#leio").onclick = () => { marcaAlfabeto(); salva(); telaAlfabeto(); avisa("Alfabeto marcado como conhecido"); };
}
function fichaLetra(l) {
  const d = $("#detalhe");
  d.innerHTML = `<div class="linha entre"><b>Letra</b><button class="fechar" aria-label="Fechar" id="fx">×</button></div>${htmlLetra(l)}<p class="peq suave">Aparece em:</p>${P.filter(p => [...p.h].some(c => c >= "가" && c <= "힣" && SOM.abre(c).includes(l.h))).slice(0, 4).map(p => `<p><button class="tk" data-pal="${esc(p.h)}"><span class="han" lang="ko" style="font-size:22px">${esc(p.h)}</span></button> <span class="suave">${esc(p.pt)}</span></p>`).join("")}`;
  d.showModal(); $("#fx").onclick = () => d.close();
}

/* ---------- gramática ---------- */
const htmlLicao = g => `<h1>${esc(g.t)}</h1><p class="cartao centro" style="font-size:19px"><b>${esc(g.s)}</b></p>${g.i.map(t => `<p>${esc(t)}</p>`).join("")}
  <h2>Exemplos</h2>${g.e.map(x => `<div class="fala"><div class="cresce">${htmlFrase(x.f)}<div class="trad">${esc(x.ft)}</div></div>${botaoSom(textoDe(x.f), "mini")}</div>`).join("")}
  ${g.x.length ? "<h2>Erro comum</h2>" : ""}${g.x.map(x => `<section class="cartao"><p>✗ <span class="peq suave">errado</span> <s class="han suave" lang="ko" style="font-size:20px">${esc(x.m)}</s></p><p>✓ <span class="peq suave">certo</span> <span class="han" lang="ko" style="font-size:20px">${esc(x.b)}</span></p><p class="peq">${esc(x.p)}</p></section>`).join("")}`;
function telaGramatica() {
  desenha(`<h1>Gramática</h1><p class="suave">Uma lição curta por dia entra sozinha no estudo recomendado, e as já vistas voltam para revisão. Aqui você abre qualquer uma.</p>
    <ul class="lista">${G.map((g, i) => `<li><button class="item" data-g="${i}"><span class="suave peq" style="min-width:24px">${i + 1}</span><span class="cresce">${esc(g.t)}<br><span class="peq suave">${esc(g.s)}</span></span><span class="ponto ${grau(S.gram[g.id])}" role="img" aria-label="${NOME[grau(S.gram[g.id])]}"></span></button></li>`).join("")}</ul>`);
  tela.onclick = e => {
    const b = e.target.closest("[data-g]"); if (!b) return;
    abreLicao(G[+b.dataset.g], () => vai("gramatica"));
  };
}
function abreLicao(g, sai) {
  const ms = ordenaCanal().filter(([m]) => m.g.includes(G.indexOf(g))).slice(0, 3);
  desenha(`<button class="fechar" aria-label="Voltar" id="volta">‹</button><div class="texto">${htmlLicao(g)}${ms.length ? `<h2>Ouça em músicas</h2><ul class="lista">${ms.map(([m, p]) => `<li><button class="item" data-c="${m.i}"><span class="cresce"><b lang="ko">${esc(m.t)}</b><br><span class="peq suave">${esc(m.pt)}</span></span>${pct(p)}</button></li>`).join("")}</ul>` : ""}<button class="prim" id="pra">Praticar</button></div>`);
  $("#volta").onclick = sai;
  tela.onclick = e => { const c = e.target.closest("[data-c]"); if (c) abreCanal(CANAL[+c.dataset.c], () => abreLicao(g, sai)); };
  $("#pra").onclick = () => praticaGram(g, 5, () => barra(0), () => { $(".fechar").onclick = sai; }, (ok, n) => { sai(); avisa(`${ok} de ${n} certas`); });
}

/* ---------- ler e ouvir ---------- */
let parteLer = "textos", noticias = null;
const fonteBoa = u => /^http:\/\/www\.(kcna|rodong\.rep|vok\.rep)\.kp\//.test(u) || /^https:\/\//.test(u);
const link = (u, t, cls = "") => fonteBoa(u) ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : "";
const pct = x => `<span class="pct suave peq">${Math.round(x * 100)}%</span>`;
async function telaLer() {
  const partes = [["textos", "Textos"], ["noticias", "Notícias"], ["musicas", "Músicas"], ["aulas", "Aulas do VOK"]];
  desenha(`<h1>Ler e ouvir</h1><div class="filtros" role="group" aria-label="Tipo de material">${partes.map(([k, n]) => `<button data-p="${k}" aria-pressed="${k === parteLer}">${n}</button>`).join("")}</div><div id="parte"></div>`, false, true);
  $(".filtros").onclick = e => { const b = e.target.closest("[data-p]"); if (b) { parteLer = b.dataset.p; telaLer(); } };
  const alvo = $("#parte");
  if (parteLer === "textos") {
    alvo.innerHTML = `<p class="suave peq">A porcentagem é quanto das palavras você já viu. Comece pelos de 80% ou mais.</p><ul class="lista">${DADOS.textos.map((t, i) => `<li><button class="item" data-t="${i}"><span class="cresce">${esc(t.t)}${S.lidos[t.t] ? ` <span class="peq suave">· lido</span>` : ""}</span>${pct(pctConhecido(t.l.flatMap(l => l.f)))}</button></li>`).join("")}</ul>`;
    alvo.onclick = e => { const b = e.target.closest("[data-t]"); if (b) abreTexto(DADOS.textos[+b.dataset.t], () => vai("ler")); };
  } else if (parteLer === "musicas") {
    alvo.innerHTML = `<p class="suave peq">Canções tradicionais têm a letra comentada. Das modernas, protegidas por direito autoral, só o que o título e a forma ensinam.</p><h2>Para começar</h2><ul class="lista">${DADOS.musicas.map((m, i) => `<li><button class="item" data-m="${i}"><span class="cresce"><b lang="ko">${esc(m.t)}</b><br><span class="peq suave">${esc(m.pt)} · ${esc(m.k)}</span></span></button></li>`).join("")}</ul>${listaCanal()}`;
    alvo.onclick = e => {
      const c = e.target.closest("[data-c]"); if (c) return abreCanal(CANAL[+c.dataset.c], () => vai("ler"));
      const b = e.target.closest("[data-m]"); if (!b) return;
      const m = DADOS.musicas[+b.dataset.m];
      desenha(`${volta("ler", m.t)}<p class="sentido">${esc(m.pt)}</p>${m.n.map(x => `<p>${esc(x)}</p>`).join("")}${m.l.length ? `<h2>Letra</h2>${m.l.map(l => `<div class="fala"><div class="cresce">${htmlFrase(l.f)}<div class="trad">${esc(l.ft)}</div></div>${botaoSom(textoDe(l.f), "mini")}</div>`).join("")}` : ""}<h2>Gramática na música</h2>${m.g.map(x => `<p class="dica">${esc(x)}</p>`).join("")}${m.u ? link(m.u, "Abrir a música", "botao") : ""}`);
    };
  } else if (parteLer === "aulas") {
    alvo.innerHTML = `<p>As aulas da Voice of Korea têm pronúncia de Pyongyang, com legenda em coreano e inglês. São curtas, de um a dois minutos. Assista uma vez sem ler, depois repita cada frase em voz alta.</p><p class="peq suave">As aulas de mesmo nome formam uma sequência.</p><div class="cartoes">${DADOS.aulas.map(a => `<section class="cartao"><b>${esc(a.t)}</b><p>${esc(a.n)}</p>${a.p.length ? `<p class="peq suave">Reveja antes:</p><div class="linha quebra">${a.p.map(h => `<button data-pal="${esc(h)}" lang="ko">${esc(h)}</button>`).join("")}</div>` : ""}<p>${link(a.u, "Assistir no site da Voice of Korea", "botao")}</p></section>`).join("")}</div><p class="peq suave">O vídeo abre no site da emissora e pode demorar a carregar.</p><h2>Mais para ouvir no YouTube</h2><p>${link("https://www.youtube.com/@supersuhui", "@supersuhui", "botao")}</p><p>${link("https://www.youtube.com/@-meari-", "@-meari-", "botao")}</p>`;
  } else {
    alvo.innerHTML = `<p class="suave">Carregando as manchetes…</p>`;
    if (!noticias) try { const r = await fetch("noticias.json"); if (!r.ok) throw Error(r.status); noticias = await r.json(); } catch { if (alvo.isConnected) alvo.innerHTML = `<p>Não consegui carregar as manchetes. Conecte-se à internet e tente de novo.</p>`; return; }
    if (!alvo.isConnected) return;
    const itens = noticias.itens.map(n => ({ n, pc: pctConhecido(n.tk) })).sort((x, y) => y.pc - x.pc);
    alvo.innerHTML = `<p class="suave peq">Manchetes reais, das mais fáceis para você às mais difíceis. Toque nas palavras para ver o sentido; as pontilhadas estão fora do curso. Coletadas em ${new Date(noticias.atualizado).toLocaleDateString("pt-BR")}.</p><div class="cartoes">${itens.map(({ n, pc }) => `<section class="cartao"><div class="linha"><div class="cresce">${htmlFrase(n.tk)}</div>${pct(pc)}</div><p class="peq suave">${esc(n.f)} · ${esc((n.d || "").split("-").reverse().join("/"))}</p><p class="peq">${link(n.u, "Ler a notícia")}${n.es ? " · " + link(n.es, "Conferir em espanhol") : ""}</p></section>`).join("")}</div>`;
  }
}

/* ---------- palavras e caderno ---------- */
let filtro = "todas", busca = "";
function telaPalavras() {
  desenha(`<h1>Palavras</h1><button class="cartao linha porta" id="hj"><span class="han hanja" lang="ko" style="font-size:38px" aria-hidden="true">學</span><span class="cresce"><b>Raízes hanja</b> <span class="peq suave">· avançado</span><br><span class="peq suave">Deduza palavras novas pelas raízes que elas têm em comum.</span></span></button><input type="search" id="bus" placeholder="Buscar em coreano ou português" aria-label="Buscar palavra" value="${esc(busca)}">
    <div class="filtros" role="group" aria-label="Filtro">${[["todas", "Todas"], ["caderno", "Meu caderno"], ["apr", "Aprendendo"], ["sei", "Já sei"], ["nova", "Não vi"]].map(([k, n]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${n}</button>`).join("")}</div><label class="peq suave">Ir para a unidade <select id="ir">${DADOS.unidades.map((t, i) => `<option value="${i}">${i + 1}. ${esc(t)}</option>`).join("")}</select></label><div id="lis"></div>`);
  $("#ir").onchange = e => { busca = $("#bus").value = ""; filtro = "todas"; const n = e.target.value; tela.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x.dataset.f === filtro)); listaPalavras(); $("#u" + n).scrollIntoView(); };
  $("#hj").onclick = () => vai("hanja");
  $("#bus").oninput = e => { busca = e.target.value; listaPalavras(); };
  $(".filtros").onclick = e => { const b = e.target.closest("[data-f]"); if (!b) return; filtro = b.dataset.f; tela.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === b)); listaPalavras(); };
  listaPalavras();
}
const semAcento = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function listaPalavras() {
  const b = busca.trim(), bp = semAcento(b);
  const l = P.filter(p => (filtro === "todas" || (filtro === "caderno" ? S.caderno[p.h] && !S.caderno[p.h].fora : grau(carta(p.h)) === filtro)) && (!b || p.h.includes(b) || semAcento(p.pt).includes(bp)));
  let u = -1;
  $("#lis").innerHTML = l.length ? `<ul class="lista">${l.map(p => `${p.u !== u ? (u = p.u, `<li id="u${u}"><h2>${u + 1}. ${esc(DADOS.unidades[u])}</h2></li>`) : ""}<li><button class="item" data-pal="${esc(p.h)}"><span class="han" lang="ko">${esc(p.h)}</span><span class="cresce">${esc(p.pt)}</span><span class="ponto ${grau(carta(p.h))}" role="img" aria-label="${NOME[grau(carta(p.h))]}"></span></button></li>`).join("")}</ul>`
    : `<p class="suave">${filtro === "caderno" && !b ? "Seu caderno está vazio. Toque em qualquer palavra do portal e escolha Guardar no caderno." : "Nenhuma palavra encontrada."}</p>`;
}

/* ---------- conta e ajustes ---------- */
let modo = "entrar";
// Ao entrar, o que já foi estudado neste aparelho só vai para a conta se a pessoa quiser.
async function depoisDeEntrar() {
  const daqui = le(null), tem = daqui && (Object.keys(daqui.cartas).length || Object.keys(daqui.letras).length);
  S = le(CONTA.id) || vazio();
  if (tem && confirm("Este aparelho tem progresso sem conta. É seu? Toque em OK para juntar à sua conta.")) { S = completa(junta(S, daqui)); localStorage.removeItem(chave(null)); }
  guarda();
  const ok = await sincroniza();
  avisa(ok ? "Tudo certo, progresso sincronizado" : estadoSinc);
  vai("inicio");
}
function telaConta() {
  const min = S.cfg.novas;
  const bloco = !CONTA.ativa ? `<b>Contas</b><p class="suave">As contas ainda não foram ligadas neste site. Por enquanto, o progresso fica só neste aparelho.</p>`
    : CONTA.id ? `<b>${esc(CONTA.email)}</b><p class="peq suave" id="sinc">${esc(estadoSinc || "Seu progresso é enviado sozinho quando há internet.")}</p><button class="largo" id="agora">Sincronizar agora</button><button class="largo" id="sair">Sair da conta</button>`
    : `<h2 style="margin-top:0">${modo === "criar" ? "Criar conta" : "Entrar"}</h2><p class="peq suave">Com uma conta, seu progresso acompanha você em qualquer aparelho.</p><form id="fconta"><label class="campo">E-mail<input type="email" id="em" autocomplete="email" required></label><label class="campo">Senha<input type="password" id="se" minlength="8" autocomplete="${modo === "criar" ? "new-password" : "current-password"}" required></label>${modo === "criar" ? `<p class="peq suave">Pelo menos 8 caracteres. Veja a <a href="privacidade.html">política de privacidade</a>.</p>` : ""}<p id="erro" role="alert" style="color:var(--erro)"></p><button class="prim">${modo === "criar" ? "Criar conta" : "Entrar"}</button></form>
      <button class="link largo" id="troca">${modo === "criar" ? "Já tenho conta" : "Criar uma conta"}</button>${modo === "entrar" ? `<button class="link largo" id="esq">Esqueci a senha</button>` : ""}`;
  desenha(`${volta("inicio", "Conta e ajustes")}<section class="cartao">${bloco}</section>
    <section class="cartao"><label for="nov"><b>Palavras novas por dia</b></label><p class="peq suave">Cada palavra nova gera várias revisões nas semanas seguintes. No automático, o portal equilibra novidade e revisão.</p><select id="nov">${[0, 3, 5, 10, 15, 20, 30].map(n => `<option value="${n}" ${n === min ? "selected" : ""}>${n || "Automático (conforme o tempo do dia)"}</option>`).join("")}</select>
      <p><label class="linha" style="min-height:44px"><input type="checkbox" id="ca" ${S.cfg.auto ? "checked" : ""} style="width:22px;height:22px"> Seguir sozinho quando eu acertar</label></p></section>
    <section class="cartao"><b>Cópia do progresso</b><button class="largo" id="exp">Salvar uma cópia</button><button class="largo" id="imp">Juntar uma cópia salva</button><input type="file" id="arq" accept=".json,application/json" hidden></section>
    <section class="cartao"><b>Nivelamento</b><p class="peq suave">Pode refazer quando quiser. O que você já estudou não se perde.</p><button class="largo" id="niv">Fazer o teste</button></section>
    <button class="link" id="cie">Por que o portal funciona assim</button><br><a class="peq" href="privacidade.html" style="padding:8px;display:inline-block">Privacidade</a><br><button class="link" id="zer" style="color:var(--erro)">Recomeçar do zero</button>`);
  $("#nov").onchange = e => { S.cfg.novas = +e.target.value; salva(); avisa("Salvo"); };
  $("#ca").onchange = e => { S.cfg.auto = e.target.checked; salva(); };
  $("#niv").onclick = nivelamento; $("#cie").onclick = () => vai("ciencia");
  $("#zer").onclick = () => { if (confirm(`Recomeçar do zero${CONTA.id ? " em todos os seus aparelhos" : ""}? Seu progresso some e isso não pode ser desfeito.`)) { S = { ...vazio(), zerado: Date.now() }; salva(); sincroniza(); vai("inicio"); } };
  $("#exp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })); a.download = `uri-academia-${hoje()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $("#imp").onclick = () => $("#arq").click();
  $("#arq").onchange = async e => {
    let x = null;
    try { x = JSON.parse(await e.target.files[0].text()); } catch { /* o aviso abaixo cobre */ }
    if (!ehProgresso(x)) return avisa("Este arquivo não parece ser uma cópia do portal.");
    S = completa(junta(S, completa(x))); salva(); avisa("Cópia juntada ao seu progresso"); vai("inicio");
  };
  if ($("#agora")) $("#agora").onclick = () => { $("#sinc").textContent = "Sincronizando…"; sincroniza(); };
  if ($("#sair")) $("#sair").onclick = async () => {
    const id = CONTA.id, ok = await sincroniza();
    if (!ok && !confirm("Não consegui enviar o progresso mais recente. Sair mesmo assim? Ele continua guardado neste aparelho.")) return;
    await CONTA.sair();
    if (ok) localStorage.removeItem(chave(id)); // já está na nuvem
    S = le(null) || vazio(); vai("inicio");
  };
  if ($("#troca")) $("#troca").onclick = () => { modo = modo === "criar" ? "entrar" : "criar"; telaConta(); };
  const erro = t => { if ($("#erro")) $("#erro").textContent = t; };
  if ($("#esq")) $("#esq").onclick = async () => { const em = $("#em").value.trim(); if (!em) return erro("Digite seu e-mail primeiro."); try { await CONTA.esqueci(em); avisa("Se houver conta com este e-mail, o link chega em instantes."); } catch (e) { erro(e.message); } };
  if ($("#fconta")) $("#fconta").onsubmit = async e => {
    e.preventDefault(); erro("");
    const b = e.target.querySelector(".prim"), em = $("#em").value.trim(), se = $("#se").value;
    b.disabled = true;
    try {
      if (modo === "criar") { if (!await CONTA.criar(em, se)) { modo = "entrar"; telaConta(); return avisa("Enviamos um link para o seu e-mail. Confirme e depois entre."); } } else await CONTA.entrar(em, se);
      await depoisDeEntrar();
    } catch (x) { erro(x.message); } finally { b.disabled = false; }
  };
}
function telaSenhaNova() {
  desenha(`<h1>Escolha uma senha nova</h1><form id="fs" class="cartao"><label class="campo">Senha nova<input type="password" id="se" minlength="8" autocomplete="new-password" required></label><p id="erro" role="alert" style="color:var(--erro)"></p><button class="prim">Salvar</button></form>`);
  $("#fs").onsubmit = async e => { e.preventDefault(); try { await CONTA.trocaSenha($("#se").value); avisa("Senha trocada"); await depoisDeEntrar(); } catch (x) { $("#erro").textContent = x.message; } };
}
function telaCiencia() {
  desenha(`${volta("conta", "Por que assim")}
    <h2>Revisão espaçada</h2><p>Rever pouco antes de esquecer rende mais que repetir em bloco. O portal usa o FSRS-6, um modelo aberto que estima sua memória para cada palavra, letra e lição, e marca a revisão para quando a chance de lembrar cai a 90%.</p>
    <h2>Lembrar em vez de reler</h2><p>Tentar lembrar fixa mais do que reler. Por isso quase toda tela é uma pergunta, e você escreve em coreano desde o começo.</p>
    <h2>Letras latinas só de apoio</h2><p>A leitura em letras latinas aparece apenas enquanto a palavra tem alguma letra que você ainda não estudou, e some sozinha. Assim ela ajuda sem virar muleta.</p>
    <h2>Frases que dá para entender</h2><p>O portal prefere frases e textos em que você já conhece quase tudo, e ordena as manchetes da mais fácil para a mais difícil para você.</p>
    <h2>Gramática explicada e praticada</h2><p>Em adultos, explicar a regra e praticar em seguida costuma render mais do que só ser exposto à língua. Cada lição compara com o português e volta em revisões.</p>
    <h2>Músicas</h2><p>Numa meta-análise, quem aprendeu com canções guardou mais vocabulário que os grupos de comparação, e a repetição pesa muito. Mas só ouvir ensina pouco. Por isso o estudo por música apresenta as palavras antes, pede que você as procure enquanto ouve, depois as cobra de memória, e traz a música de volta dias depois.</p>
    <h2>O visual</h2><p>Cores agradáveis ajudam um pouco a reter e a compreender. Já enfeite sem relação com o conteúdo distrai. Por isso a paisagem fica só na entrada, e a tela de exercício é lisa, com letra grande, texto escuro sobre fundo claro e linhas curtas. Tons quentes e cantos redondos são escolha de aconchego: não achamos estudo que prove que ensinam mais.</p>
    <p class="peq suave">Fontes: ${link("https://www.eurekalert.org/news-releases/941130", "canções e vocabulário")} · ${link("https://ir.lib.uwo.ca/etd/9510", "distribuir e lembrar com canções")} · Brom, Starková e D'Mello, 2018 (visual agradável) · ${link("https://www.eurekalert.org/news-releases/1127304", "detalhes que distraem")} · ${link("https://research.google/pubs/pub38315/", "telas simples")} · ${link("https://journals.uc.edu/index.php/vl/article/view/5765", "largura da linha")}</p>
    <h2>Falar em voz alta</h2><p>Repetir junto com o áudio ajuda ritmo e fluência. Depois, o treino pede a frase de memória.</p>
    <h2>A língua de Pyongyang</h2><p>A grafia e a pronúncia seguem o <span lang="ko">조선말 규범집</span>, a norma oficial. Parte das lições de gramática foi escrita com base nos livros escolares de língua coreana da RPDC (<span lang="ko">교육도서출판사</span>, 2011 e 2012). A ordem do alfabeto segue o programa da Uri Academia.</p>
    <h2>Limites</h2><p>${avisoVoz()} O conteúdo ainda não foi revisado por um falante nativo. Os tempos e as quantidades por sessão são escolhas nossas. E nenhum app substitui conversar e ter aula.</p>`);
}

/* ---------- partida ---------- */
// Chamada no fim de estudo.js, quando tudo já está carregado.
async function parte() {
  if ("serviceWorker" in navigator && window.isSecureContext) {
    const tinha = navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").catch(console.warn);
    // Versão nova pronta: recarrega, mas nunca no meio de um exercício ou de um formulário.
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!tinha) return;
      (function tenta() { tela.classList.contains("cheia") || $("#fconta") || $("#fs") ? setTimeout(tenta, 5000) : location.reload(); })();
    });
  }
  navigator.storage?.persist?.();
  const livre = () => abaAtual === "inicio" && !tela.classList.contains("cheia");
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (tEnvio) sincroniza(); } else if (livre()) telaInicio(true); });
  addEventListener("online", sincroniza);
  let tipo = null;
  try { tipo = await CONTA.doLink(); } catch (e) { avisa(e.message); }
  if (tipo === "recovery") return telaSenhaNova();
  if (tipo) return depoisDeEntrar();
  vai("inicio");
  if (await sincroniza() && livre()) telaInicio(true);
}
