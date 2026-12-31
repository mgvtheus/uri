// Portal da Uri Academia. Conteúdo em dados.js (gerado por construir.py), memória em fsrs.js,
// pronúncia e teclado em som.js, conta em conta.js, exercícios em estudo.js.
const $ = s => document.querySelector(s), tela = $("#tela"), DIA = FSRS.DIA;
// Língua da interface: escolhida em lingua.js antes de carregar os dados (português ou inglês).
const EN = window.LINGUA === "en", L = (pt, en) => EN ? en : pt, LOCAL = EN ? "en-GB" : "pt-BR";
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
const diaNovo = () => ({ data: hoje(), novas: 0, revs: 0, gram: 0, letras: 0, fala: 0, fases: 0, ouvir: 0, escrever: 0, montar: 0, combo: 0, jogo: 0, canto: 0, perfeita: 0 });
const vazio = () => ({ v: 1, cartas: {}, gram: {}, letras: {}, hanja: {}, caderno: {}, lidos: {}, hist: {}, fases: {}, bichos: {}, achados: {}, jogos: {}, selos: {}, cantos: {}, cfg: { novas: 0, auto: true, min: 20, tecla: "app", efeitos: true }, dia: diaNovo(), inicio: false, mexido: 0, zerado: 0 });
const completa = x => { const v = vazio(); return { ...v, ...x, cfg: { ...v.cfg, ...x.cfg }, dia: { ...v.dia, ...x.dia } }; };
const boa = c => c && c.s > 0 && c.d >= 1 && c.ult > 0 && c.vence > 0;
const ehProgresso = x => !!x && x.v === 1 && [x.cartas, x.gram, x.letras].every(o => o && typeof o === "object" && Object.values(o).every(boa));
const chave = id => "uri1:" + (id || "aparelho");
function le(id) { try { const x = JSON.parse(localStorage.getItem(chave(id))); return ehProgresso(x) ? completa(x) : null; } catch { return null; } }
let S = le(CONTA.id) || vazio();
function guarda() {
  try { localStorage.setItem(chave(CONTA.id), JSON.stringify(S)); } catch { avisa(L("Não consegui guardar o progresso neste aparelho. Salve uma cópia em Conta.", "Could not save progress on this device. Save a copy under Account.")); }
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
      estadoSinc = L("Sincronizado às ", "Synced at ") + new Date().toLocaleTimeString(LOCAL, { hour: "2-digit", minute: "2-digit" });
      return true;
    } catch (e) { estadoSinc = e.message; return false; } finally { sincronizando = null; const b = $("#sinc"); if (b) b.textContent = estadoSinc; }
  })();
}
function viraDia() { if (S.dia.data !== hoje()) S.dia = diaNovo(); }
const carta = h => S.cartas[h], vistas = h => !!carta(h);
const grau = c => !c ? "nova" : c.s >= 14 ? "sei" : "apr";
const NOME = { nova: L("Ainda não vi", "Not seen yet"), apr: L("Aprendendo", "Learning"), sei: L("Já sei", "Known") };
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
  // Um dia de descanso por semana não quebra a sequência.
  let n = 0, t = Date.now(), folga = 0;
  if (!S.hist[hoje(t)]) t -= DIA;
  for (;;) {
    if (S.hist[hoje(t)]) n++;
    else if (n && n - folga >= (folga ? 6 : 1) && S.hist[hoje(t - DIA)]) folga = n;
    else return n;
    t -= DIA;
  }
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
const botaoSom = (t, cls = "", rot = L("Ouvir", "Listen")) => temSom(t) ? `<button type="button" class="som ${cls}" data-som="${esc(t)}" aria-label="${rot}">${I.som}</button>` : "";
const botaoLento = t => temSom(t) ? `<button type="button" class="som" data-som="${esc(t)}" data-vel="0.65" aria-label="${L("Ouvir devagar", "Listen slowly")}">${I.lento}</button>` : "";
document.addEventListener("click", e => {
  const s = e.target.closest("[data-som]"); if (s) return void toca(s.dataset.som, +s.dataset.vel || 1);
  const w = e.target.closest("[data-pal]"); if (w) detalhe(w.dataset.pal, w.dataset.forma);
});
const avisoVoz = () => vozes.length ? L("A voz é sintética e tem sotaque de Seul. Para ouvir Pyongyang, use as aulas da Voice of Korea em “Ler e ouvir”.", "The voice is synthetic and has a Seoul accent. To hear Pyongyang, use the Voice of Korea lessons under “Read & listen”.")
  : L("Este aparelho não tem voz em coreano, então os exercícios de ouvir ficam desligados. Instale o coreano nas opções de conversão de texto em voz do sistema.", "This device has no Korean voice, so listening exercises are off. Install Korean in your system's text-to-speech settings.");

/* ---------- telas ---------- */
const ABAS = [["inicio", "길", L("Jornada", "Journey")], ["jogos", "놀", L("Jogar", "Play")], ["cantos", "곡", L("Músicas", "Songs")], ["bichos", "벗", L("Criaturas", "Creatures")], ["estudo", "책", L("Estudo", "Study")]];
// Telas que ficam dentro da aba Estudo.
const DENTRO = { alfabeto: "estudo", gramatica: "estudo", ler: "estudo", palavras: "estudo", hanja: "estudo", mapa: "inicio" };
let abaAtual = "inicio", tecla = null;
function desenha(html, cheia = false, quieta = false) {
  document.querySelectorAll(".petalas").forEach(x => x.remove());
  tecla = tela.onclick = null;
  tela.className = (cheia ? "cheia" : "") + (quieta ? " quieta" : "");
  tela.innerHTML = html;
  $("#abas").classList.toggle("fora", cheia);
  if (!quieta) scrollTo(0, 0);
}
// Barra do alto (marca, língua, conta) e rodapé (contato): ficam fora das telas de exercício.
function molduras() {
  const outra = EN ? ["pt", "PT", "Mudar para português"] : ["en", "EN", "Switch to English"];
  $("#barra").innerHTML = `<button class="marca" data-aba="inicio" aria-label="Uri Academia, ${L("início", "home")}"><i aria-hidden="true">우리</i><span>Uri Academia</span></button><span class="cresce"></span>
    <button class="acao" id="blin" lang="${outra[0]}" aria-label="${outra[2]}" title="${outra[2]}">${outra[1]}</button><button class="acao" id="bconta">${esc(nomeConta())}</button>`;
  $("#rodape").innerHTML = `<p><b>${L("Achou um erro ou tem uma sugestão?", "Found a mistake or have a suggestion?")}</b> ${L("Escreva para", "Write to")} <a href="mailto:${CONTATO}">${CONTATO}</a>.</p>
    <p class="peq suave"><button class="link" data-aba="ciencia">${L("Por que o portal funciona assim", "Why the portal works this way")}</button> · <a href="privacidade.html">${L("Privacidade", "Privacy")}</a> · <button class="link" id="rlin">${EN ? "Português" : "English"}</button></p>
    <p class="peq suave">${L("Gratuito, feito para os alunos da Uri Academia e para quem quiser aprender o coreano de Pyongyang.", "Free, made for Uri Academia students and anyone who wants to learn Pyongyang Korean.")}</p>`;
  $("#blin").onclick = $("#rlin").onclick = () => trocaLingua(outra[0]);
  $("#bconta").onclick = () => vai("conta");
}
document.addEventListener("click", e => { const b = e.target.closest("#barra [data-aba], #rodape [data-aba]"); if (b) vai(b.dataset.aba); });
function vai(aba) {
  paraSom(); paraGravacao(); abaAtual = aba; molduras();
  const nav = $("#abas"), k = ABAS.findIndex(x => x[0] === (DENTRO[aba] || aba));
  if (!nav.children.length) nav.innerHTML = `<div><i class="pilula"></i>${ABAS.map(([id, h, n]) => `<button data-aba="${id}"><span aria-hidden="true">${h}</span>${n}</button>`).join("")}</div>`;
  nav.querySelectorAll("button").forEach((b, i) => i === k ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  nav.style.setProperty("--k", Math.max(0, k)); nav.classList.toggle("sem", k < 0);
  ({ inicio: telaJornada, mapa: telaMapa, jogos: telaJogos, cantos: telaCantos, bichos: telaBichos, estudo: telaEstudo, alfabeto: telaAlfabeto, gramatica: telaGramatica, ler: telaLer, palavras: telaPalavras, hanja: telaHanja, conta: telaConta, ciencia: telaCiencia })[aba]();
}
$("#abas").onclick = e => { const b = e.target.closest("[data-aba]"); if (b) vai(b.dataset.aba); };
document.addEventListener("keydown", e => { if (tecla && !$("#detalhe").open) tecla(e); });
const volta = (aba, titulo) => `<div class="linha"><button class="fechar" aria-label="${L("Voltar", "Back")}" data-volta="${aba}">‹</button><h1 style="margin:0">${esc(titulo)}</h1></div>`;
tela.addEventListener("click", e => { const b = e.target.closest("[data-volta]"); if (b) vai(b.dataset.volta); });

// Apoio em letras latinas: aparece só enquanto a palavra tem alguma letra que a pessoa ainda não estudou.
const precisaLeitura = h => [...h].some(c => c >= "가" && c <= "힣" && SOM.abre(c).some(x => SO_LETRAS.has(x) && !S.letras[x]));
const latina = h => SOM.leitura(SOM.pronuncia(h));
const leituraSe = h => precisaLeitura(h) ? `<div class="leitura">${latina(h)}</div>` : "";
const soa = h => { const s = SOM.pronuncia(h); return s === h ? "" : `<div class="leitura" lang="ko">${L("soa", "sounds")} [${esc(s)}]</div>`; };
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
const PARTICULAS = EN ? { 께서는: "very respectful subject + topic", 께서: "very respectful subject", 에서는: "at (place of action) + topic", 에서: "at (where the action happens) or from (origin)", 에게: "to (a person)", 에는: "at + topic", 에: "at, in, to (place or time)", 으로: "towards, with, by means of", 로: "towards, with, by means of", 부터: "since, from", 까지: "until, up to", 들: "plural", 들이: "plural + subject", 들은: "plural + topic", 와: "and, with", 과: "and, with", 은: "topic", 는: "topic", 이: "subject", 가: "subject", 을: "object", 를: "object", 의: "of ('s, possession)", 도: "also", 만: "only" }
  : { 께서는: "sujeito com muito respeito + tópico", 께서: "sujeito com muito respeito", 에서는: "em (lugar da ação) + tópico", 에서: "em (onde a ação acontece) ou de (origem)", 에게: "para (pessoa)", 에는: "em + tópico", 에: "em, a, para (lugar ou hora)", 으로: "para (direção), com, por meio de", 로: "para (direção), com, por meio de", 부터: "desde", 까지: "até", 들: "plural", 들이: "plural + sujeito", 들은: "plural + tópico", 와: "e, com", 과: "e, com", 은: "tópico", 는: "tópico", 이: "sujeito", 가: "sujeito", 을: "objeto", 를: "objeto", 의: "de (posse)", 도: "também", 만: "só" };
function detalhe(l, forma) {
  if (l.includes("+") && !MAPA.has(l)) {
    const d = $("#detalhe"); // palavra composta, que no Norte se escreve sem espaço: mostra as partes
    d.innerHTML = `<div class="linha"><div class="cresce"><div class="gigante" lang="ko" style="font-size:34px">${esc(forma)}</div><div class="leitura">${latina(forma)}</div></div>${botaoSom(forma)}<button class="fechar" aria-label="${L("Fechar", "Close")}" id="fx">×</button></div><p class="suave">${L("Palavra composta. As partes são:", "Compound word. Its parts are:")}</p>${l.split("+").map(h => `<p><button class="tk" data-pal="${esc(h)}"><span class="han" lang="ko" style="font-size:22px">${esc(h)}</span></button> <span>${esc(MAPA.get(h)?.pt || DADOS.apoio[h] || "")}</span></p>`).join("")}`;
    if (!d.open) d.showModal();
    $("#fx").onclick = () => d.close();
    return;
  }
  const d = $("#detalhe"), p = MAPA.get(l), c = p && carta(l), cad = !!S.caderno[l] && !S.caderno[l].fora, h = p ? l : forma || l;
  const resto = p && "snp".includes(p.c) && forma && forma.startsWith(l) ? forma.slice(l.length) : "", par = PARTICULAS[resto];
  const canta = p ? CANAL.filter(m => l in m.w).length : 0;
  const usos = p ? FRASES.filter(x => x.p !== p && x.f.some(t => t[1] === l)).slice(0, 3) : [];
  d.innerHTML = `<div class="linha"><div class="cresce"><div class="gigante" lang="ko" style="font-size:40px">${esc(h)}</div><div class="leitura">${latina(h)}</div>${soa(h)}</div>${botaoSom(h)}<button class="fechar" aria-label="${L("Fechar", "Close")}" id="fx">×</button></div>
    ${p ? `<p class="sentido">${esc(p.pt)}</p><p class="peq suave">${DADOS.classes[p.c]} · ${NOME[grau(c)]}${c && !c.est ? `, ${pl(c.n, L("revisão", "review"), L("revisões", "reviews"))}` : ""}</p>
      ${forma && forma !== l ? `<p class="peq">${L("Na frase", "In the sentence")}: <b lang="ko">${esc(forma)}</b>${par ? ` = ${esc(l)} + ${resto} (${par})` : ` (${L("forma de", "form of")} ${esc(l)})`}</p>` : ""}${canta > 2 ? `<p class="peq suave">${L(`Aparece em ${canta} das ${CANAL.length} músicas.`, `Appears in ${canta} of the ${CANAL.length} songs.`)}</p>` : ""}${p.n ? `<p class="peq suave">${L(`Apareceu ${pl(p.n, "vez", "vezes")} em ${DADOS.lidos} textos da KCNA e da Voice of Korea.`, `Seen ${pl(p.n, "time", "times")} in ${DADOS.lidos} KCNA and Voice of Korea texts.`)}</p>` : ""}${p.nl ? `<p class="peq suave">${L(`Aparece ${pl(p.nl, "vez", "vezes")} nos ${DADOS.livros} livros escolares da RPDC lidos para o curso.`, `Appears ${pl(p.nl, "time", "times")} in the ${DADOS.livros} DPRK school textbooks read for the course.`)}</p>` : ""}
      ${p.d ? `<p class="dica">${esc(p.d)}</p>` : ""}${DADOS.emhanja[l] ? `<p class="peq">${L("Raízes", "Roots")}: ${partesHanja(DADOS.emhanja[l])}</p>` : ""}
      <div class="cartao plano-fundo"><div class="linha"><div class="cresce">${htmlFrase(p.f, { alvo: l })}<p class="trad">${esc(p.ft)}</p></div>${botaoSom(textoDe(p.f), "mini")}</div></div>
      ${usos.map(x => `<p class="peq"><b lang="ko">${esc(textoDe(x.f))}</b><br><span class="suave">${esc(x.ft)}</span></p>`).join("")}
      <button class="largo" id="cad">${cad ? L("Tirar do caderno", "Remove from notebook") : L("Guardar no caderno", "Save to notebook")}</button>${grau(c) !== "sei" ? `<button class="link largo" id="sei">${L("Já sei esta palavra", "I already know this word")}</button>` : ""}`
    : l in DADOS.apoio ? `<p class="sentido">${esc(DADOS.apoio[l])}</p><p class="peq suave">${L("Palavra de apoio, fora das revisões.", "Support word, not reviewed.")}</p>`
    : `<p>${L("Esta palavra ainda não faz parte do curso.", "This word is not part of the course yet.")}</p>`}`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  $("#fx").onclick = () => d.close();
  if (!p) return;
  $("#cad").onclick = () => { S.caderno[l] = { ult: Date.now(), ...(cad ? { fora: 1 } : {}) }; salva(); d.close(); avisa(cad ? L("Saiu do caderno", "Removed from notebook") : L("Guardada no caderno", "Saved to notebook")); if ($("#lis")) listaPalavras(); };
  if ($("#sei")) $("#sei").onclick = () => { S.cartas[l] = sabida(21, 14); salva(); d.close(); avisa(L("Marcada. Uma revisão em duas semanas confirma.", "Marked. A review in two weeks will confirm it.")); if ($("#lis")) listaPalavras(); };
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
const nomeConta = () => CONTA.id ? CONTA.email : CONTA.ativa ? L("Entrar", "Sign in") : L("Conta", "Account");
const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let convite = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e; if (abaAtual === "inicio" && !tela.classList.contains("cheia")) telaJornada(true); });
function cartaoInstalar() {
  if (instalado()) return "";
  if (convite) return `<section class="cartao linha"><div class="cresce"><b>${L("Instale no aparelho", "Install on your device")}</b><p class="peq suave">${L("Abre como um app e funciona sem internet.", "Opens like an app and works offline.")}</p></div><button id="inst">${L("Instalar", "Install")}</button></section>`;
  if (/iPhone|iPad/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return `<section class="cartao"><b>${L("Instale no iPhone ou iPad", "Install on iPhone or iPad")}</b><p class="peq suave">${L(`No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Abra pelo ícone${CONTA.ativa ? " e entre na sua conta" : " antes de começar: o progresso feito no Safari não passa para ele"}.`, `In Safari, tap Share and then Add to Home Screen. Open it from the icon${CONTA.ativa ? " and sign in to your account" : " before you start: progress made in Safari does not carry over"}.`)}</p></section>`;
  return "";
}
function ligaInstalar() { if ($("#inst")) $("#inst").onclick = async () => { const c = convite; convite = null; await c.prompt(); vai(abaAtual); }; }
// Sessão longa, com o plano completo do dia: continua disponível na aba Estudo.
function telaInicio(quieta = false) {
  const r = plano(), conta = g => P.filter(p => grau(carta(p.h)) === g).length, sei = conta("sei"), apr = conta("apr"), seq = sequencia(), lv = LETRAS.filter(l => S.letras[l.h]).length, min = [5, 10, 20, 30];
  desenha(`
    ${heroi(`<div><h1 lang="ko">안녕하십니까</h1><p>${seq > 1 ? L(`${seq} dias seguidos de estudo. Vamos a mais um?`, `${seq} days in a row. One more?`) : L("Que bom ver você. Vamos estudar?", "Good to see you. Shall we study?")}</p></div>`)}
    <div class="colunas"><section class="cartao principal">
      <h2>${r.vazio ? L("Tudo em dia!", "All caught up!") : L("Estudo recomendado", "Recommended study")}</h2>
      ${r.vazio ? `<p class="suave">${L("O próximo encontro com cada palavra já está marcado. Volte amanhã ou leia algo em “Ler e ouvir”.", "The next meeting with each word is already scheduled. Come back tomorrow or read something in “Read & listen”.")}</p>` : `
      <p class="peq suave" id="lt">${L("Quanto tempo você tem?", "How much time do you have?")}</p>
      <div id="tempo" role="group" aria-labelledby="lt" style="--k:${min.indexOf(S.cfg.min)}"><i></i>${min.map(m => `<button data-m="${m}" aria-pressed="${m === S.cfg.min}">${m} min</button>`).join("")}</div>
      <button class="prim" id="ir">${S.dia.revs && S.dia.data === hoje() ? L("Continuar", "Continue") : L("Começar", "Start")} · ${L("cerca de", "about")} ${r.min} min</button>
      <ul class="plano">${r.linhas.map(([o, p, s]) => `<li><span class="selo han" aria-hidden="true">${s}</span><span><b>${esc(o)}</b><br><span class="peq suave">${esc(p)}</span></span></li>`).join("")}</ul>`}
      ${r.vazio && P.some(p => !carta(p.h)) ? `<button class="largo" id="mais">${L("Aprender mais 5 palavras", "Learn 5 more words")}</button>` : ""}
    </section>
    <section class="cartao">
      <div class="numeros"><div><b>${sei}</b><span class="peq suave">${L("já sei", "known")}</span></div><div><b>${apr}</b><span class="peq suave">${L("aprendendo", "learning")}</span></div><div><b>${seq}</b><span class="peq suave">${seq === 1 ? L("dia seguido", "day streak") : L("dias seguidos", "day streak")}</span></div></div>
      <div class="barra" style="margin-top:14px"><i style="width:${sei / P.length * 100}%"></i><i class="claro" style="width:${apr / P.length * 100}%"></i></div>
      <p class="peq suave">${L(`${sei + apr} de ${P.length} palavras · ${lv} de ${LETRAS.length} letras · ${Object.keys(S.gram).length} de ${G.length} lições de gramática`, `${sei + apr} of ${P.length} words · ${lv} of ${LETRAS.length} letters · ${Object.keys(S.gram).length} of ${G.length} grammar lessons`)}</p>
    </section>
    <section class="atalhos">${atalhos()}</section>
    ${dicaDoDia()}
    ${cartaoInstalar()}
    <p class="peq suave centro">${avisoVoz()}</p></div>`, false, quieta);
  tela.querySelectorAll(".atalhos [data-ir]").forEach(b => b.onclick = () => { const [aba, i] = b.dataset.ir.split(":"); i ? abreLicao(G[+i], () => vai("gramatica")) : vai(aba); });
  if ($("#tempo")) $("#tempo").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { S.cfg.min = +b.dataset.m; salva(); telaInicio(true); } };
  if ($("#ir")) $("#ir").onclick = () => sessao(plano());
  if ($("#mais")) $("#mais").onclick = () => sessao({ ...plano(), novas: 5 });
  ligaInstalar();
}
// Atalhos da tela inicial: o próximo passo em cada parte do portal.
function atalhos() {
  const lv = LETRAS.filter(l => S.letras[l.h]).length, gi = G.findIndex(g => !S.gram[g.id]), hv = TODAS.filter(r => S.hanja[r.c]).length;
  const texto = DADOS.textos.filter(x => !S.lidos[x.t]).map(x => [x, pctConhecido(x.l.flatMap(l => l.f))]).sort((a, b) => b[1] - a[1])[0];
  const a = [["alfabeto", "글", L("Alfabeto", "Alphabet"), lv < LETRAS.length ? L(`${lv} de ${LETRAS.length} letras`, `${lv} of ${LETRAS.length} letters`) : L("Completo. Revise quando quiser", "Complete. Review any time")],
    [gi >= 0 ? `gramatica:${gi}` : "gramatica", "문", L("Gramática", "Grammar"), gi >= 0 ? `${L("Próxima", "Next")}: ${G[gi].t}` : L("Todas as lições vistas", "All lessons seen")],
    ["ler", "읽", L("Ler e ouvir", "Read & listen"), texto ? `${texto[0].t} · ${Math.round(texto[1] * 100)}%` : L("Textos, notícias, músicas e aulas", "Texts, news, songs and lessons")],
    ["hanja", "漢", L("Raízes hanja", "Hanja roots"), L(`${hv} de ${TODAS.length} raízes · avançado`, `${hv} of ${TODAS.length} roots · advanced`)]];
  return a.map(([ir, h, t, s]) => `<button class="atalho" data-ir="${ir}"><span class="selo han" aria-hidden="true">${h}</span><span class="cresce"><b>${t}</b><br><span class="peq suave">${esc(s)}</span></span><span aria-hidden="true" class="seta">›</span></button>`).join("");
}
function telaBoasVindas() {
  desenha(`<section class="palco com-fera">${cena(CIDADES[0], ceuDeAgora())}<div class="viajante">${PEREGRINO}</div><div class="fera-palco">${bicho("haetae")}</div></section><h1 class="lema">${L("O coreano de Pyongyang, a partir do português", "Pyongyang Korean, for English speakers")}</h1><p class="suave"><span class="han" lang="ko">우리 말을 배웁시다</span> · ${L("Uma viagem em fases de 2 minutos.", "A journey in 2-minute stages.")}</p>
    <div class="colunas"><section class="cartao principal"><h2>${L("Já estudei coreano", "I have studied Korean")}</h2><p class="suave">${L("Um teste de cerca de 5 minutos descobre o que você já sabe e pula essa parte.", "A test of about 5 minutes finds out what you already know and skips it.")}</p><button class="prim" id="teste">${L("Fazer o nivelamento", "Take the placement test")}</button></section>
    <section class="cartao"><h2 style="margin-top:0">${L("Estou começando", "I am a beginner")}</h2><p class="suave">${L("Começa pelo alfabeto e pelos cumprimentos.", "Starts with the alphabet and greetings.")}</p><button class="largo" id="zero">${L("Começar do zero", "Start from scratch")}</button></section>
    <section class="cartao"><b>${L("Língua das explicações", "Language of explanations")}</b><p class="peq suave">${L("O coreano é o mesmo; muda a língua das lições e traduções.", "The Korean is the same; this changes the language of lessons and translations.")}</p><div class="filtros" id="lin">${[["pt", "Português"], ["en", "English"]].map(([k, n]) => `<button data-lin="${k}" aria-pressed="${(EN ? "en" : "pt") === k}">${n}</button>`).join("")}</div></section>
    ${CONTA.ativa && !CONTA.id ? `<button class="link largo" id="tenho">${L("Já tenho conta", "I already have an account")}</button>` : ""}${cartaoInstalar()}</div>`);
  $("#zero").onclick = () => { S.inicio = true; salva(); vai("inicio"); };
  $("#teste").onclick = nivelamento;
  $("#lin").onclick = e => { const b = e.target.closest("[data-lin]"); if (b) trocaLingua(b.dataset.lin); };
  if ($("#tenho")) $("#tenho").onclick = () => vai("conta");
  ligaInstalar();
}

/* ---------- alfabeto ---------- */
const marcaAlfabeto = () => LETRAS.forEach((l, i) => { if (!S.letras[l.h]) S.letras[l.h] = sabida(21, 5 + i % 10); });
const htmlLetra = l => `<div class="linha" style="margin:10px 0"><span class="gigante" lang="ko" style="font-size:52px;min-width:64px;text-align:center">${l.h}</span><div class="cresce"><b>${esc(l.s)}</b><br><span class="peq suave">${L("nome", "name")}: <span lang="ko">${esc(l.n)}</span> · ${L("exemplo", "example")}: <span lang="ko">${esc(l.e)}</span></span><br><span class="peq">${esc(l.p)}</span></div>${botaoSom(l.e, "mini")}</div>`;
function telaAlfabeto() {
  desenha(`<h1>${L("Alfabeto", "Alphabet")}: <span lang="ko">조선글</span></h1><p class="suave">${L("Os grupos seguem a ordem das aulas da Uri. Toque em uma letra para ver o nome, o som e uma pista.", "The groups follow the order of Uri's classes. Tap a letter to see its name, sound and a hint.")}</p>
    <div class="cartoes">${GRUPOS.map((g, i) => { const n = g.l.filter(l => S.letras[l.h]).length; return `<section class="cartao"><div class="linha entre"><h2 style="margin:0">${esc(g.t)}</h2><span class="peq suave">${n} ${L("de", "of")} ${g.l.length}</span></div>
      <div class="grade">${g.l.map(l => `<button data-l="${l.h}"><span class="han" lang="ko">${l.h}</span><span class="peq suave" lang="ko">${esc(l.n)}</span></button>`).join("")}</div><button class="largo" data-g="${i}">${n < g.l.length ? L("Aprender este grupo", "Learn this group") : L("Praticar", "Practise")}</button></section>`; }).join("")}</div>
    ${alfabetoPronto() ? "" : `<button class="link largo" id="leio">${L("Já leio o alfabeto todo", "I can already read the whole alphabet")}</button>`}`);
  tela.onclick = e => {
    const g = e.target.closest("[data-g]"), l = e.target.closest("[data-l]");
    if (g) { const gr = GRUPOS[+g.dataset.g]; blocoLetras(gr, gr.l.some(x => !S.letras[x.h]), () => barra(0), () => { $(".fechar").onclick = () => vai("alfabeto"); }, () => vai("alfabeto")); }
    if (l) fichaLetra(LETRAS.find(x => x.h === l.dataset.l));
  };
  if ($("#leio")) $("#leio").onclick = () => { marcaAlfabeto(); salva(); telaAlfabeto(); avisa(L("Alfabeto marcado como conhecido", "Alphabet marked as known")); };
}
function fichaLetra(l) {
  const d = $("#detalhe");
  d.innerHTML = `<div class="linha entre"><b>${L("Letra", "Letter")}</b><button class="fechar" aria-label="${L("Fechar", "Close")}" id="fx">×</button></div>${htmlLetra(l)}<p class="peq suave">${L("Aparece em:", "Appears in:")}</p>${P.filter(p => [...p.h].some(c => c >= "가" && c <= "힣" && SOM.abre(c).includes(l.h))).slice(0, 4).map(p => `<p><button class="tk" data-pal="${esc(p.h)}"><span class="han" lang="ko" style="font-size:22px">${esc(p.h)}</span></button> <span class="suave">${esc(p.pt)}</span></p>`).join("")}`;
  d.showModal(); $("#fx").onclick = () => d.close();
}

/* ---------- gramática ---------- */
const htmlLicao = g => `<h1>${esc(g.t)}</h1><p class="cartao centro" style="font-size:19px"><b>${esc(g.s)}</b></p>${g.i.map(t => `<p>${esc(t)}</p>`).join("")}
  <h2>${L("Exemplos", "Examples")}</h2>${g.e.map(x => `<div class="fala"><div class="cresce">${htmlFrase(x.f)}<div class="trad">${esc(x.ft)}</div></div>${botaoSom(textoDe(x.f), "mini")}</div>`).join("")}
  ${g.x.length ? `<h2>${L("Erro comum", "Common mistake")}</h2>` : ""}${g.x.map(x => `<section class="cartao"><p>✗ <span class="peq suave">${L("errado", "wrong")}</span> <s class="han suave" lang="ko" style="font-size:20px">${esc(x.m)}</s></p><p>✓ <span class="peq suave">${L("certo", "right")}</span> <span class="han" lang="ko" style="font-size:20px">${esc(x.b)}</span></p><p class="peq">${esc(x.p)}</p></section>`).join("")}`;
function telaGramatica() {
  desenha(`<h1>${L("Gramática", "Grammar")}</h1><p class="suave">${L("Uma lição curta por dia entra sozinha no estudo recomendado, e as já vistas voltam para revisão. Aqui você abre qualquer uma.", "One short lesson a day joins your recommended study by itself, and the ones you have seen come back for review. Here you can open any of them.")}</p>
    <ul class="lista">${G.map((g, i) => `<li><button class="item" data-g="${i}"><span class="suave peq" style="min-width:24px">${i + 1}</span><span class="cresce">${esc(g.t)}<br><span class="peq suave">${esc(g.s)}</span></span><span class="ponto ${grau(S.gram[g.id])}" role="img" aria-label="${NOME[grau(S.gram[g.id])]}"></span></button></li>`).join("")}</ul>`);
  tela.onclick = e => {
    const b = e.target.closest("[data-g]"); if (!b) return;
    abreLicao(G[+b.dataset.g], () => vai("gramatica"));
  };
}
function abreLicao(g, sai) {
  const ms = ordenaCanal().filter(([m]) => m.g.includes(G.indexOf(g))).slice(0, 3);
  desenha(`<button class="fechar" aria-label="${L("Voltar", "Back")}" id="volta">‹</button><div class="texto">${htmlLicao(g)}${ms.length ? `<h2>${L("Ouça em músicas", "Hear it in songs")}</h2><ul class="lista">${ms.map(([m, p]) => `<li><button class="item" data-c="${m.i}"><span class="cresce"><b lang="ko">${esc(m.t)}</b><br><span class="peq suave">${esc(m.pt)}</span></span>${pct(p)}</button></li>`).join("")}</ul>` : ""}<button class="prim" id="pra">${L("Praticar", "Practise")}</button></div>`);
  $("#volta").onclick = sai;
  tela.onclick = e => { const c = e.target.closest("[data-c]"); if (c) abreCanal(CANAL[+c.dataset.c], () => abreLicao(g, sai)); };
  $("#pra").onclick = () => praticaGram(g, 5, () => barra(0), () => { $(".fechar").onclick = sai; }, (ok, n) => { sai(); avisa(L(`${ok} de ${n} certas`, `${ok} of ${n} correct`)); });
}

/* ---------- ler e ouvir ---------- */
let parteLer = "textos", noticias = null;
const fonteBoa = u => /^http:\/\/www\.(kcna|rodong\.rep|vok\.rep)\.kp\//.test(u) || /^https:\/\//.test(u);
const link = (u, t, cls = "") => fonteBoa(u) ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : "";
const pct = x => `<span class="pct suave peq">${Math.round(x * 100)}%</span>`;
async function telaLer() {
  const partes = [["textos", L("Textos", "Texts")], ["noticias", L("Notícias", "News")], ["musicas", L("Músicas", "Songs")], ["aulas", L("Aulas do VOK", "VOK lessons")]];
  desenha(`<h1>${L("Ler e ouvir", "Read & listen")}</h1><div class="filtros" role="group" aria-label="${L("Tipo de material", "Material type")}">${partes.map(([k, n]) => `<button data-p="${k}" aria-pressed="${k === parteLer}">${n}</button>`).join("")}</div><div id="parte"></div>`, false, true);
  $(".filtros").onclick = e => { const b = e.target.closest("[data-p]"); if (b) { parteLer = b.dataset.p; telaLer(); } };
  const alvo = $("#parte");
  if (parteLer === "textos") {
    alvo.innerHTML = `<p class="suave peq">${L("A porcentagem é quanto das palavras você já viu. Comece pelos de 80% ou mais.", "The percentage is how many of the words you have already seen. Start with those at 80% or more.")}</p><ul class="lista">${DADOS.textos.map((t, i) => `<li><button class="item" data-t="${i}"><span class="cresce">${esc(t.t)}${S.lidos[t.t] ? ` <span class="peq suave">· ${L("lido", "read")}</span>` : ""}</span>${pct(pctConhecido(t.l.flatMap(l => l.f)))}</button></li>`).join("")}</ul>`;
    alvo.onclick = e => { const b = e.target.closest("[data-t]"); if (b) abreTexto(DADOS.textos[+b.dataset.t], () => vai("ler")); };
  } else if (parteLer === "musicas") {
    alvo.innerHTML = `<p class="suave peq">${L("Canções tradicionais têm a letra comentada. Das modernas, protegidas por direito autoral, só o que o título e a forma ensinam.", "Traditional songs have annotated lyrics. For modern ones, protected by copyright, only what the title and form teach.")}</p><h2>${L("Para começar", "To begin")}</h2><ul class="lista">${DADOS.musicas.map((m, i) => `<li><button class="item" data-m="${i}"><span class="cresce"><b lang="ko">${esc(m.t)}</b><br><span class="peq suave">${esc(m.pt)} · ${esc(m.k)}</span></span></button></li>`).join("")}</ul>${listaCanal()}`;
    alvo.onclick = e => {
      const c = e.target.closest("[data-c]"); if (c) return abreCanal(CANAL[+c.dataset.c], () => vai("ler"));
      const b = e.target.closest("[data-m]"); if (!b) return;
      const m = DADOS.musicas[+b.dataset.m];
      desenha(`${volta("ler", m.t)}<p class="sentido">${esc(m.pt)}</p>${m.n.map(x => `<p>${esc(x)}</p>`).join("")}${m.l.length ? `<h2>${L("Letra", "Lyrics")}</h2>${m.l.map(l => `<div class="fala"><div class="cresce">${htmlFrase(l.f)}<div class="trad">${esc(l.ft)}</div></div>${botaoSom(textoDe(l.f), "mini")}</div>`).join("")}` : ""}<h2>${L("Gramática na música", "Grammar in the song")}</h2>${m.g.map(x => `<p class="dica">${esc(x)}</p>`).join("")}${m.u ? link(m.u, L("Abrir a música", "Open the song"), "botao") : ""}`);
    };
  } else if (parteLer === "aulas") {
    alvo.innerHTML = `<p>${L("As aulas da Voice of Korea têm pronúncia de Pyongyang, com legenda em coreano e inglês. São curtas, de um a dois minutos. Assista uma vez sem ler, depois repita cada frase em voz alta.", "The Voice of Korea lessons have Pyongyang pronunciation, with Korean and English subtitles. They are short, one or two minutes. Watch once without reading, then repeat each sentence aloud.")}</p><p class="peq suave">${L("As aulas de mesmo nome formam uma sequência.", "Lessons with the same name form a series.")}</p><div class="cartoes">${DADOS.aulas.map(a => `<section class="cartao"><b>${esc(a.t)}</b><p>${esc(a.n)}</p>${a.p.length ? `<p class="peq suave">${L("Reveja antes:", "Review first:")}</p><div class="linha quebra">${a.p.map(h => `<button data-pal="${esc(h)}" lang="ko">${esc(h)}</button>`).join("")}</div>` : ""}<p>${link(a.u, L("Assistir no site da Voice of Korea", "Watch on the Voice of Korea site"), "botao")}</p></section>`).join("")}</div><p class="peq suave">${L("O vídeo abre no site da emissora e pode demorar a carregar.", "The video opens on the broadcaster's site and may load slowly.")}</p><h2>${L("Mais para ouvir no YouTube", "More to listen to on YouTube")}</h2><p>${link("https://www.youtube.com/@supersuhui", "@supersuhui", "botao")}</p><p>${link("https://www.youtube.com/@-meari-", "@-meari-", "botao")}</p>`;
  } else {
    alvo.innerHTML = `<p class="suave">${L("Carregando as manchetes…", "Loading headlines…")}</p>`;
    if (!noticias) try { const r = await fetch("noticias.json"); if (!r.ok) throw Error(r.status); noticias = await r.json(); } catch { if (alvo.isConnected) alvo.innerHTML = `<p>${L("Não consegui carregar as manchetes. Conecte-se à internet e tente de novo.", "Could not load the headlines. Connect to the internet and try again.")}</p>`; return; }
    if (!alvo.isConnected) return;
    const itens = noticias.itens.map(n => ({ n, pc: pctConhecido(n.tk) })).sort((x, y) => y.pc - x.pc);
    alvo.innerHTML = `<p class="suave peq">${L("Manchetes reais, das mais fáceis para você às mais difíceis. Toque nas palavras para ver o sentido; as pontilhadas estão fora do curso. Coletadas em", "Real headlines, from easiest to hardest for you. Tap words to see their meaning; dotted ones are outside the course. Collected on")} ${new Date(noticias.atualizado).toLocaleDateString(LOCAL)}.</p><div class="cartoes">${itens.map(({ n, pc }) => `<section class="cartao"><div class="linha"><div class="cresce">${htmlFrase(n.tk)}</div>${pct(pc)}</div><p class="peq suave">${esc(n.f)} · ${esc((n.d || "").split("-").reverse().join("/"))}</p><p class="peq">${link(n.u, L("Ler a notícia", "Read the article"))}${n.es ? " · " + link(n.es, L("Conferir em espanhol", "Check in Spanish")) : ""}</p></section>`).join("")}</div>`;
  }
}

/* ---------- palavras e caderno ---------- */
let filtro = "todas", busca = "";
function telaPalavras() {
  desenha(`<h1>${L("Palavras", "Words")}</h1><button class="cartao linha porta" id="hj"><span class="han hanja" lang="ko" style="font-size:38px" aria-hidden="true">學</span><span class="cresce"><b>${L("Raízes hanja", "Hanja roots")}</b> <span class="peq suave">· ${L("avançado", "advanced")}</span><br><span class="peq suave">${L("Deduza palavras novas pelas raízes que elas têm em comum.", "Work out new words from the roots they share.")}</span></span></button><input type="search" id="bus" placeholder="${L("Buscar em coreano ou português", "Search in Korean or English")}" aria-label="${L("Buscar palavra", "Search word")}" value="${esc(busca)}">
    <div class="filtros" role="group" aria-label="${L("Filtro", "Filter")}">${[["todas", L("Todas", "All")], ["caderno", L("Meu caderno", "My notebook")], ["apr", L("Aprendendo", "Learning")], ["sei", L("Já sei", "Known")], ["nova", L("Não vi", "Not seen")]].map(([k, n]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${n}</button>`).join("")}</div><label class="peq suave">${L("Ir para a unidade", "Go to unit")} <select id="ir">${DADOS.unidades.map((t, i) => `<option value="${i}">${i + 1}. ${esc(t)}</option>`).join("")}</select></label><div id="lis"></div>`);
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
    : `<p class="suave">${filtro === "caderno" && !b ? L("Seu caderno está vazio. Toque em qualquer palavra do portal e escolha Guardar no caderno.", "Your notebook is empty. Tap any word in the portal and choose Save to notebook.") : L("Nenhuma palavra encontrada.", "No words found.")}</p>`;
}

/* ---------- conta e ajustes ---------- */
let modo = "entrar";
// Ao entrar, o que já foi estudado neste aparelho só vai para a conta se a pessoa quiser.
async function depoisDeEntrar() {
  const daqui = le(null), tem = daqui && (Object.keys(daqui.cartas).length || Object.keys(daqui.letras).length);
  S = le(CONTA.id) || vazio();
  if (tem && confirm(L("Este aparelho tem progresso sem conta. É seu? Toque em OK para juntar à sua conta.", "This device has progress without an account. Is it yours? Tap OK to merge it into your account."))) { S = completa(junta(S, daqui)); localStorage.removeItem(chave(null)); }
  guarda();
  const ok = await sincroniza();
  avisa(ok ? L("Tudo certo, progresso sincronizado", "All set, progress synced") : estadoSinc);
  vai("inicio");
}
function telaConta() {
  const min = S.cfg.novas;
  const bloco = !CONTA.ativa ? `<b>${L("Contas", "Accounts")}</b><p class="suave">${L("As contas ainda não foram ligadas neste site. Por enquanto, o progresso fica só neste aparelho.", "Accounts are not enabled on this site yet. For now, progress stays on this device only.")}</p>`
    : CONTA.id ? `<b>${esc(CONTA.email)}</b><p class="peq suave" id="sinc">${esc(estadoSinc || L("Seu progresso é enviado sozinho quando há internet.", "Your progress is sent automatically when you are online."))}</p><button class="largo" id="agora">${L("Sincronizar agora", "Sync now")}</button><button class="largo" id="sair">${L("Sair da conta", "Sign out")}</button>`
    : `<h2 style="margin-top:0">${modo === "criar" ? L("Criar conta", "Create account") : L("Entrar", "Sign in")}</h2><p class="peq suave">${L("Com uma conta, seu progresso acompanha você em qualquer aparelho.", "With an account, your progress follows you on any device.")}</p><form id="fconta"><label class="campo">E-mail<input type="email" id="em" autocomplete="email" required></label><label class="campo">${L("Senha", "Password")}<input type="password" id="se" minlength="8" autocomplete="${modo === "criar" ? "new-password" : "current-password"}" required></label>${modo === "criar" ? `<p class="peq suave">${L("Pelo menos 8 caracteres. Veja a", "At least 8 characters. See the")} <a href="privacidade.html">${L("política de privacidade", "privacy policy")}</a>.</p>` : ""}<p id="erro" role="alert" style="color:var(--erro)"></p><button class="prim">${modo === "criar" ? L("Criar conta", "Create account") : L("Entrar", "Sign in")}</button></form>
      <button class="link largo" id="troca">${modo === "criar" ? L("Já tenho conta", "I already have an account") : L("Criar uma conta", "Create an account")}</button>${modo === "entrar" ? `<button class="link largo" id="esq">${L("Esqueci a senha", "Forgot password")}</button>` : ""}`;
  desenha(`${volta("inicio", L("Conta e ajustes", "Account and settings"))}<section class="cartao">${bloco}</section>
    <section class="cartao"><b>${L("Língua das explicações", "Language of explanations")}</b><p class="peq suave">${L("O coreano é o mesmo; muda a língua da interface, das lições e das traduções. Seu progresso continua.", "The Korean is the same; this changes the language of the interface, lessons and translations. Your progress stays.")}</p><div class="filtros" id="lin">${[["pt", "Português"], ["en", "English"]].map(([k, n]) => `<button data-lin="${k}" aria-pressed="${(EN ? "en" : "pt") === k}">${n}</button>`).join("")}</div></section>
    <section class="cartao"><label for="nov"><b>${L("Palavras novas por dia", "New words per day")}</b></label><p class="peq suave">${L("Cada palavra nova gera várias revisões nas semanas seguintes. No automático, o portal equilibra novidade e revisão.", "Each new word brings several reviews over the following weeks. On automatic, the portal balances new words and reviews.")}</p><select id="nov">${[0, 3, 5, 10, 15, 20, 30].map(n => `<option value="${n}" ${n === min ? "selected" : ""}>${n || L("Automático (conforme o tempo do dia)", "Automatic (based on today's time)")}</option>`).join("")}</select>
      </section>
    <section class="cartao"><b>${L("Sons dos acertos", "Answer sounds")}</b><p class="peq suave">${L("Notas curtas ao acertar, errar e terminar. Não mudam a voz em coreano.", "Short notes when you get it right, wrong or finish. The Korean voice is not affected.")}</p><div class="filtros" id="efe">${[[1, L("Ligados", "On")], [0, L("Desligados", "Off")]].map(([k, n]) => `<button data-e="${k}" aria-pressed="${(S.cfg.efeitos !== false) === !!k}">${n}</button>`).join("")}</div></section>
    <section class="cartao"><b>${L("Cópia do progresso", "Progress backup")}</b><button class="largo" id="exp">${L("Salvar uma cópia", "Save a copy")}</button><button class="largo" id="imp">${L("Juntar uma cópia salva", "Merge a saved copy")}</button><input type="file" id="arq" accept=".json,application/json" hidden></section>
    <section class="cartao"><b>${L("Nivelamento", "Placement test")}</b><p class="peq suave">${L("Pode refazer quando quiser. O que você já estudou não se perde.", "You can retake it any time. What you have studied is not lost.")}</p><button class="largo" id="niv">${L("Fazer o teste", "Take the test")}</button></section>
    ${cartaoContato()}
    <button class="link" id="cie">${L("Por que o portal funciona assim", "Why the portal works this way")}</button><br><a class="peq" href="privacidade.html" style="padding:8px;display:inline-block">${L("Privacidade", "Privacy")}</a><br><button class="link" id="zer" style="color:var(--erro)">${L("Recomeçar do zero", "Start over from scratch")}</button>`);
  $("#lin").onclick = e => { const b = e.target.closest("[data-lin]"); if (b) trocaLingua(b.dataset.lin); };
  $("#nov").onchange = e => { S.cfg.novas = +e.target.value; salva(); avisa(L("Salvo", "Saved")); };
  $("#efe").onclick = e => { const b = e.target.closest("[data-e]"); if (!b) return; S.cfg.efeitos = b.dataset.e === "1"; salva(); $("#efe").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); SONS.certo(2); };
  $("#niv").onclick = nivelamento; $("#cie").onclick = () => vai("ciencia");
  $("#zer").onclick = () => { if (confirm(L(`Recomeçar do zero${CONTA.id ? " em todos os seus aparelhos" : ""}? Seu progresso some e isso não pode ser desfeito.`, `Start over from scratch${CONTA.id ? " on all your devices" : ""}? Your progress will be erased and this cannot be undone.`))) { S = { ...vazio(), cantos: S.cantos, zerado: Date.now() }; salva(); sincroniza(); vai("inicio"); } };
  $("#exp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })); a.download = `uri-academia-${hoje()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $("#imp").onclick = () => $("#arq").click();
  $("#arq").onchange = async e => {
    let x = null;
    try { x = JSON.parse(await e.target.files[0].text()); } catch { /* o aviso abaixo cobre */ }
    if (!ehProgresso(x)) return avisa(L("Este arquivo não parece ser uma cópia do portal.", "This file does not look like a portal backup."));
    S = completa(junta(S, completa(x))); salva(); avisa(L("Cópia juntada ao seu progresso", "Backup merged into your progress")); vai("inicio");
  };
  if ($("#agora")) $("#agora").onclick = () => { $("#sinc").textContent = L("Sincronizando…", "Syncing…"); sincroniza(); };
  if ($("#sair")) $("#sair").onclick = async () => {
    const id = CONTA.id, ok = await sincroniza();
    if (!ok && !confirm(L("Não consegui enviar o progresso mais recente. Sair mesmo assim? Ele continua guardado neste aparelho.", "Could not upload your latest progress. Sign out anyway? It stays saved on this device."))) return;
    await CONTA.sair();
    if (ok) localStorage.removeItem(chave(id)); // já está na nuvem
    S = le(null) || vazio(); vai("inicio");
  };
  if ($("#troca")) $("#troca").onclick = () => { modo = modo === "criar" ? "entrar" : "criar"; telaConta(); };
  const erro = t => { if ($("#erro")) $("#erro").textContent = t; };
  if ($("#esq")) $("#esq").onclick = async () => { const em = $("#em").value.trim(); if (!em) return erro(L("Digite seu e-mail primeiro.", "Type your e-mail first.")); try { await CONTA.esqueci(em); avisa(L("Se houver conta com este e-mail, o link chega em instantes.", "If there is an account with this e-mail, the link will arrive shortly.")); } catch (e) { erro(e.message); } };
  if ($("#fconta")) $("#fconta").onsubmit = async e => {
    e.preventDefault(); erro("");
    const b = e.target.querySelector(".prim"), em = $("#em").value.trim(), se = $("#se").value;
    b.disabled = true;
    try {
      if (modo === "criar") { if (!await CONTA.criar(em, se)) { modo = "entrar"; telaConta(); return avisa(L("Enviamos um link para o seu e-mail. Confirme e depois entre.", "We sent a link to your e-mail. Confirm it, then sign in.")); } } else await CONTA.entrar(em, se);
      await depoisDeEntrar();
    } catch (x) { erro(x.message); } finally { b.disabled = false; }
  };
}
function telaSenhaNova() {
  desenha(`<h1>${L("Escolha uma senha nova", "Choose a new password")}</h1><form id="fs" class="cartao"><label class="campo">${L("Senha nova", "New password")}<input type="password" id="se" minlength="8" autocomplete="new-password" required></label><p id="erro" role="alert" style="color:var(--erro)"></p><button class="prim">${L("Salvar", "Save")}</button></form>`);
  $("#fs").onsubmit = async e => { e.preventDefault(); try { await CONTA.trocaSenha($("#se").value); avisa(L("Senha trocada", "Password changed")); await depoisDeEntrar(); } catch (x) { $("#erro").textContent = x.message; } };
}
function telaCiencia() {
  if (EN) return telaCienciaEn();
  desenha(`${volta("conta", "Por que assim")}
    <h2>Fases curtas e variadas</h2><p>Muitas perguntas do mesmo tipo em seguida cansam. Cada fase tem uns 2 minutos e alterna reconhecer, ouvir, escrever e montar frases. O tipo muda com seus acertos: errou, vem um mais fácil; acertou várias, vem um mais difícil. Depois de cada resposta, você decide quando seguir. O tamanho da fase e as regras dos jogos são escolhas nossas.</p>
    <h2>Revisão espaçada</h2><p>Rever pouco antes de esquecer rende mais que repetir em bloco. O portal usa o FSRS-6, um modelo aberto que estima sua memória para cada palavra, letra e lição, e marca a revisão para quando a chance de lembrar cai a 90%.</p>
    <h2>Lembrar em vez de reler</h2><p>Tentar lembrar fixa mais do que reler. Por isso quase toda tela é uma pergunta, e você escreve em coreano desde o começo.</p>
    <h2>Muitas palavras</h2><p>Para ler com conforto, a pesquisa indica que é preciso conhecer cerca de 98% das palavras de um texto, o que em inglês exige de 8 a 9 mil famílias de palavras. Por isso o vocabulário do portal continua crescendo, sempre com palavras tiradas dos livros escolares da RPDC, e os textos são recomendados quando você já conhece quase tudo neles. As palavras novas seguem a ordem do curso, mas a cada três o portal antecipa uma das mais frequentes nos livros escolares e na imprensa da RPDC, desde que a frase de exemplo já seja toda compreensível. Uma palavra errada muitas vezes volta com outra frase e um convite a criar uma associação antes do exercício.</p>
    <p class="peq suave">Fontes: Kim e Webb, 2022, meta-análise sobre prática espaçada em segunda língua (Language Learning 72) · Karpicke e Roediger, 2008, sobre lembrar em vez de reler (Science 319) · Spada e Tomita, 2010, meta-análise sobre ensino explícito de gramática (Language Learning 60) · Hu e Nation, 2000, e Nation, 2006, sobre cobertura de vocabulário e leitura. Uma réplica de 2023 não confirmou por inteiro o número de 98%, então ele é um guia, não uma regra.</p>
    <h2>Letras latinas só de apoio</h2><p>A leitura em letras latinas aparece apenas enquanto a palavra tem alguma letra que você ainda não estudou, e some sozinha. Assim ela ajuda sem virar muleta.</p>
    <h2>Frases que dá para entender</h2><p>O portal prefere frases e textos em que você já conhece quase tudo, e ordena as manchetes da mais fácil para a mais difícil para você.</p>
    <h2>Gramática explicada e praticada</h2><p>Em adultos, explicar a regra e praticar em seguida costuma render mais do que só ser exposto à língua. Cada lição compara com o português e volta em revisões.</p>
    <h2>Músicas</h2><p>Numa meta-análise, quem aprendeu com canções guardou mais vocabulário que os grupos de comparação, e a repetição pesa muito. Mas só ouvir ensina pouco. Por isso o estudo por música apresenta as palavras antes, pede que você as procure enquanto ouve, depois as cobra de memória, e traz a música de volta dias depois.</p>
    <h2>O visual</h2><p>Cores agradáveis ajudam um pouco a reter e a compreender. Já enfeite sem relação com o conteúdo distrai. Por isso a paisagem fica na jornada, e a tela de exercício mantém só a estrada do progresso ou a criatura do desafio, com letra grande, texto escuro sobre fundo claro e linhas curtas. Tons quentes e cantos redondos são escolha de aconchego: não achamos estudo que prove que ensinam mais.</p>
    <p class="peq suave">Fontes: ${link("https://www.eurekalert.org/news-releases/941130", "canções e vocabulário")} · ${link("https://ir.lib.uwo.ca/etd/9510", "distribuir e lembrar com canções")} · Brom, Starková e D'Mello, 2018 (visual agradável) · ${link("https://www.eurekalert.org/news-releases/1127304", "detalhes que distraem")} · ${link("https://research.google/pubs/pub38315/", "telas simples")} · ${link("https://journals.uc.edu/index.php/vl/article/view/5765", "largura da linha")}</p>
    <h2>Falar em voz alta</h2><p>Repetir junto com o áudio ajuda ritmo e fluência. Depois, o treino pede a frase de memória.</p>
    <h2>A língua de Pyongyang</h2><p>A grafia e a pronúncia seguem o <span lang="ko">조선말 규범집</span>, a norma oficial. Parte das lições de gramática foi escrita com base nos livros escolares de língua coreana da RPDC (<span lang="ko">교육도서출판사</span>, 2011 e 2012). A ordem do alfabeto segue o programa da Uri Academia.</p>
    <h2>Limites</h2><p>${avisoVoz()} O conteúdo ainda não foi revisado por um falante nativo. Os tempos e as quantidades por sessão são escolhas nossas. E nenhum app substitui conversar e ter aula.</p>`);
}

function telaCienciaEn() {
  desenha(`${volta("conta", "Why this way")}
    <h2>Short, varied stages</h2><p>Many questions of the same kind in a row are tiring. Each stage takes about 2 minutes and alternates recognising, listening, writing and building sentences. The type follows your answers: miss one and an easier kind comes next, get several right and it gets harder. After each answer, you decide when to move on. Stage length and game rules are our own choices.</p>
    <h2>Spaced repetition</h2><p>Reviewing just before you forget works better than repeating in a block. The portal uses FSRS-6, an open model that estimates your memory of each word, letter and lesson, and schedules a review for when the chance of remembering drops to 90%.</p>
    <h2>Recall instead of rereading</h2><p>Trying to remember fixes things better than rereading. That is why almost every screen is a question, and you write in Korean from the start.</p>
    <h2>Lots of words</h2><p>Research suggests you need to know about 98% of the words in a text to read it comfortably, which in English takes 8,000 to 9,000 word families. That is why the portal's vocabulary keeps growing, always with words taken from DPRK school textbooks, and texts are recommended once you already know almost everything in them. New words follow the course order, but every third one the portal brings forward one of the most frequent words in DPRK school textbooks and press, as long as its example sentence is already fully understandable. A word you keep getting wrong comes back with another sentence and a prompt to make an association before the exercise.</p>
    <p class="peq suave">Sources: Kim and Webb, 2022, meta-analysis of spaced practice in second-language learning (Language Learning 72) · Karpicke and Roediger, 2008, on retrieval versus rereading (Science 319) · Spada and Tomita, 2010, meta-analysis of explicit grammar instruction (Language Learning 60) · Hu and Nation, 2000, and Nation, 2006, on vocabulary coverage and reading. A 2023 replication did not fully confirm the 98% figure, so treat it as a guide, not a rule.</p>
    <h2>Latin letters only as support</h2><p>The romanization appears only while a word has a letter you have not studied yet, and then disappears by itself. It helps without becoming a crutch.</p>
    <h2>Sentences you can understand</h2><p>The portal prefers sentences and texts where you already know almost everything, and sorts headlines from easiest to hardest for you.</p>
    <h2>Grammar explained and practised</h2><p>For adults, explaining the rule and practising right away usually works better than exposure alone. Each lesson compares Korean with English and comes back in reviews.</p>
    <h2>Songs</h2><p>In a meta-analysis, people who learned with songs kept more vocabulary than comparison groups, and repetition matters a lot. But just listening teaches little. So song study introduces the words first, asks you to spot them while listening, then tests them from memory, and brings the song back days later.</p>
    <h2>The look</h2><p>Pleasant colours help a little with retention and understanding, while decoration unrelated to the content distracts. So the landscape is only on the entry screens, and the exercise screen is plain, with large type and short lines.</p>
    <p class="peq suave">Sources: ${link("https://www.eurekalert.org/news-releases/941130", "songs and vocabulary")} · ${link("https://ir.lib.uwo.ca/etd/9510", "spacing and recall with songs")} · Brom, Starková and D'Mello, 2018 (pleasant design) · ${link("https://www.eurekalert.org/news-releases/1127304", "seductive details")} · ${link("https://research.google/pubs/pub38315/", "simple screens")} · ${link("https://journals.uc.edu/index.php/vl/article/view/5765", "line length")}</p>
    <h2>Speaking aloud</h2><p>Repeating along with the audio helps rhythm and fluency. Then the drill asks for the sentence from memory.</p>
    <h2>The language of Pyongyang</h2><p>Spelling and pronunciation follow the <span lang="ko">조선말 규범집</span>, the official norm of the DPRK. Part of the grammar lessons is based on the DPRK's own Korean-language school textbooks (<span lang="ko">교육도서출판사</span>, 2011 and 2012), and the vocabulary was chosen by frequency in DPRK textbooks, KCNA, Rodong Sinmun and Voice of Korea. The alphabet order follows the Uri Academia programme.</p>
    <h2>Limits</h2><p>${avisoVoz()} The content has not yet been reviewed by a native speaker. The English version was translated from the Portuguese one. Session times and amounts are our own choices. And no app replaces conversation and classes.</p>`);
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
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (tEnvio) sincroniza(); } else if (livre()) telaJornada(true); });
  addEventListener("online", sincroniza);
  let tipo = null;
  try { tipo = await CONTA.doLink(); } catch (e) { avisa(e.message); }
  if (tipo === "recovery") return telaSenhaNova();
  if (tipo) return depoisDeEntrar();
  vai("inicio");
  if (await sincroniza() && livre()) telaJornada(true);
}

/* ---------- língua e contato ---------- */
function trocaLingua(l) { try { localStorage.setItem("uri-lingua", l); } catch { /* sem armazenamento, fica a atual */ } location.reload(); }
const CONTATO = "jameltan@proton.me";
const cartaoContato = () => `<section class="cartao"><b>${L("Contato", "Contact")}</b><p class="peq suave">${L("Achou um erro, uma inconsistência ou tem uma sugestão? Escreva para", "Found a bug or an inconsistency, or have a suggestion? Write to")} <a href="mailto:${CONTATO}">${CONTATO}</a>.</p></section>`;
