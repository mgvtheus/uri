// Estudo: plano do dia, sessão, exercícios, nivelamento, textos e gravação. Usa as funções de app.js.
const FRASES = [...P.map(p => ({ f: p.f, ft: p.ft, p })), ...G.flatMap(g => g.e.map(e => ({ f: e.f, ft: e.ft })))];
const umaSo = fr => !fr.f.slice(0, -1).some(t => /[.?!]/.test(t[2] || "")); // uma frase só, sem ponto no meio
const barra = frac => `<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><div class="barra" role="progressbar" aria-label="${L("Progresso", "Progress")}" aria-valuenow="${Math.round(frac * 100)}"><i style="width:${frac * 100}%"></i></div></div>`;
const sorteia = a => a[Math.floor(Math.random() * a.length)];

// Entre as frases que usam a palavra, uma das que a pessoa mais consegue entender.
function melhorFrase(p) {
  const l = FRASES.filter(x => x.f.some(t => t[1] === p.h)).map(x => [x, pctConhecido(x.f)]), m = Math.max(...l.map(x => x[1]));
  return sorteia(l.filter(x => x[1] >= m - .01))[0];
}
const numeros = () => ev => { const b = tela.querySelectorAll("[data-o]")[+ev.key - 1]; if (b && !b.disabled) b.click(); };
// Mostra o resultado no lugar da área de resposta e espera o Continuar.
function mostra(n, titulo, corpo, som, segue) {
  const r = document.createElement("section");
  r.className = "resultado " + (n === 1 ? "mau" : n === 2 ? "meio" : "bom");
  r.innerHTML = `${reage(n)}<h3>${titulo || (n === 1 ? L("Ainda não.", "Not yet.") : n === 2 ? L("Quase.", "Almost.") : L("Certo!", "Correct!"))}</h3>${corpo}<button class="prim" style="margin-top:14px" id="seg">${L("Continuar", "Continue")}</button>`;
  const a = $("#area"); a ? a.replaceWith(r) : tela.append(r);
  tecla = null;
  $("#seg").onclick = segue; $("#seg").focus({ preventScroll: true }); r.scrollIntoView({ block: "end", behavior: calmo() ? "auto" : "smooth" });
  if (som) toca(som); // toca, mas nada passa sozinho: quem decide é a pessoa
}
// Pergunta de múltipla escolha. ops = [{r: rótulo em HTML, ok: verdadeiro na certa}]; responde(certo).
function pergunta({ topo, liga, html, ops, duas, naoSei = true, responde }) {
  desenha(`${topo()}<div class="pergunta">${html}</div><div class="opcoes ${duas ? "duas" : ""}">${ops.map((o, i) => `<button data-o="${i}">${o.r}</button>`).join("")}</div><div id="area">${naoSei ? `<button class="link largo" id="nsei">${L("Não sei", "I don't know")}</button>` : ""}</div>`, true);
  liga();
  const marca = i => {
    tela.querySelectorAll("[data-o]").forEach((b, k) => { b.disabled = true; if (ops[k].ok) b.classList.add("certa"); else if (k === i) b.classList.add("errada"); });
    responde(i >= 0 && !!ops[i].ok);
  };
  $(".opcoes").onclick = e => { const b = e.target.closest("[data-o]"); if (b && !b.disabled) marca(+b.dataset.o); };
  if ($("#nsei")) $("#nsei").onclick = () => marca(-1);
  tecla = numeros();
}

/* ---------- alfabeto ---------- */
// Pares que a voz de Seul não distingue não podem ser perguntados de ouvido.
const IGUAIS = ["ㅐㅔ", "ㅒㅖ", "ㅚㅙㅞ"];
const confunde = (a, b) => IGUAIS.some(g => g.includes(a) && g.includes(b));
const ehVogal = h => SOM.V.includes(h);
const familia = ["ㄱㅋㄲ", "ㄷㅌㄸ", "ㅂㅍㅃ", "ㅈㅊㅉ", "ㅅㅆ", "ㅏㅓㅑㅕ", "ㅗㅜㅛㅠ", "ㅡㅜㅢ", "ㅐㅔㅒㅖ", "ㅘㅝㅙㅞㅚㅟ"];
// Distratores: primeiro as letras que se confundem com ela, entre as que a pessoa já viu.
function outrasLetras(l, grupo, k, regra = () => true) {
  const peso = x => (familia.some(f => f.includes(x.h) && f.includes(l.h)) ? 0 : 2) + (grupo.includes(x) || S.letras[x.h] ? 0 : 3) + Math.random();
  return LETRAS.filter(x => x !== l && ehVogal(x.h) === ehVogal(l.h) && regra(x)).map(x => [x, peso(x)]).sort((a, b) => a[1] - b[1]).slice(0, k).map(x => x[0]);
}
function blocoLetras(g, nova, topo, liga, fim) {
  const fila = [], erros = new Map(g.l.map(l => [l, 0]));
  let ok = 0, n = 0;
  if (nova) for (let i = 0; i < g.l.length; i += 3) { const l = g.l.slice(i, i + 3); fila.push({ mostra: l, i: i ? "" : g.i }, ...embaralha(l).map(x => ({ l: x, t: "som" }))); }
  fila.push(...embaralha(g.l).map(l => ({ l, t: temSom(l.e) ? "ouvir" : nova ? "letra" : "som" })));
  const passo = () => {
    paraSom();
    const it = fila.shift();
    if (!it) {
      viraDia();
      for (const [l, e] of erros) S.letras[l.h] = FSRS.revisar(S.letras[l.h] || null, e ? 1 : 3, Date.now());
      if (nova) S.dia.letras++;
      salva();
      return fim(ok, n);
    }
    if (it.mostra) {
      desenha(`${topo()}<div class="pergunta" style="text-align:left"><p class="peq suave">${esc(g.t)}</p>${it.i ? `<p>${esc(it.i)}</p>` : ""}${it.mostra.map(htmlLetra).join("")}<p class="peq suave">${L("Diga cada uma em voz alta antes de seguir.", "Say each one aloud before moving on.")}</p></div><button class="prim" id="ok">${L("Praticar", "Practise")}</button>`, true);
      liga(); $("#ok").onclick = passo;
      return;
    }
    const l = it.l, deSom = it.t === "som";
    const outras = outrasLetras(l, g.l, 3, x => it.t !== "ouvir" || !confunde(x.h, l.h));
    pergunta({
      topo, liga, duas: !deSom,
      html: deSom ? `<p class="suave">${L("Que som tem?", "What sound does it make?")}</p><div class="gigante" lang="ko">${l.h}</div>`
        : it.t === "ouvir" ? `<p class="suave">${L("Qual letra você ouviu?", "Which letter did you hear?")}</p><div>${botaoSom(l.e, "grande")}</div>`
        : `<p class="suave">${L("Qual letra tem este som?", "Which letter has this sound?")}</p><p class="sentido">${esc(l.s)}</p>`,
      ops: embaralha([l, ...outras]).map(x => ({ r: deSom ? esc(x.s) : `<span class="han" lang="ko" style="font-size:34px">${x.h}</span>`, ok: x === l })),
      responde: certo => {
        registra(certo ? 3 : 1, it.repete); n++; if (certo) ok++;
        else { erros.set(l, erros.get(l) + 1); fila.splice(Math.min(2, fila.length), 0, { ...it, repete: true }); }
        mostra(certo ? 3 : 1, "", htmlLetra(l), l.e, passo);
      },
    });
    if (it.t === "ouvir") toca(l.e);
  };
  passo();
}

/* ---------- gramática ---------- */
function montaFrase(fr, topo, liga, fim) {
  const certa = fr.f.map(t => t[0]).join(" "), pecas = embaralha(fr.f.map((t, i) => ({ t: t[0], i }))), posta = [];
  if (pecas.length > 1 && pecas.map(p => p.t).join(" ") === certa) pecas.reverse();
  desenha(`${topo()}<div class="pergunta"><p class="suave">${L("Monte a frase em coreano", "Build the sentence in Korean")}</p><p class="sentido">${esc(fr.ft)}</p></div><div class="montagem" lang="ko" aria-label="${L("Sua frase", "Your sentence")}"></div><div class="pecas" lang="ko"></div><div id="area"><button class="prim" id="conf" style="margin-top:14px" disabled>${L("Conferir", "Check")}</button><button class="link largo" id="nsei">${L("Não sei", "I don't know")}</button></div>`, true);
  liga(); $("#nsei").onclick = () => fim(1);
  const pinta = () => {
    const b = p => `<button type="button" class="peca" data-i="${p.i}">${esc(p.t)}</button>`;
    $(".montagem").innerHTML = posta.map(b).join(""); $(".pecas").innerHTML = pecas.filter(p => !posta.includes(p)).map(b).join("");
    if ($("#conf")) $("#conf").disabled = posta.length < pecas.length;
  };
  pinta();
  const acha = e => { const b = e.target.closest("[data-i]"); return b && $("#conf") && pecas.find(p => p.i === +b.dataset.i); };
  $(".pecas").onclick = e => { const p = acha(e); if (p) { posta.push(p); pinta(); } };
  $(".montagem").onclick = e => { const p = acha(e); if (p) { posta.splice(posta.indexOf(p), 1); pinta(); } };
  // A ordem é flexível em coreano, desde que o verbo feche a frase.
  $("#conf").onclick = () => fim(posta.map(p => p.t).join(" ") === certa ? 3 : posta[posta.length - 1].t === fr.f[fr.f.length - 1][0] ? 2 : 1);
}
const semDica = t => t.replace(/\s*\([^)]*\)/g, "");
function praticaGram(g, quantos, topo, liga, fim) {
  const tipos = [g.q.map(x => ({ t: "q", x })), g.x.map(x => ({ t: "x", x })), g.e.filter(x => x.f.length > 2 && x.f.length < 9 && umaSo(x)).map(x => ({ t: "e", x }))].map(embaralha), todos = [];
  while (tipos.some(l => l.length)) for (const l of embaralha(tipos)) if (l.length) todos.push(l.shift());
  const fila = todos.slice(0, quantos);
  let ok = 0, n = 0;
  const passo = () => {
    paraSom();
    if (n === fila.length) {
      const nt = ok === n ? 3 : ok >= n / 2 ? 2 : 1;
      viraDia(); if (!S.gram[g.id]) S.dia.gram++;
      S.gram[g.id] = FSRS.revisar(S.gram[g.id] || null, nt, Date.now()); salva();
      return fim(ok, n);
    }
    const { t, x } = fila[n];
    const fecha = (nt, texto, trad, por) => {
      n++; if (nt > 1) ok++;
      registra(nt);
      mostra(nt, "", `${texto ? `<div class="linha"><div class="cresce"><span class="han" lang="ko" style="font-size:23px">${esc(texto)}</span><div class="trad">${esc(trad)}</div></div>${botaoSom(texto, "mini")}</div>` : ""}${por ? `<p>${esc(por)}</p>` : ""}${nt === 1 ? `<p class="dica"><b>${esc(g.s)}</b><br>${esc(g.i[0])}</p>` : ""}`, texto, passo);
    };
    if (t === "e") return montaFrase(x, topo, liga, nt => fecha(nt, textoDe(x.f), x.ft, nt === 2 ? L("O verbo está no lugar certo. Esta é a ordem mais natural.", "The verb is in the right place. This is the most natural order.") : ""));
    const cab = `<p class="peq suave">${L("Gramática", "Grammar")}: ${esc(g.t)}</p>`, han = s => `<span class="han" lang="ko">${esc(s)}</span>`;
    if (t === "x") return pergunta({ topo, liga, html: `${cab}<p class="sentido">${L("Qual das duas está certa?", "Which of the two is correct?")}</p>`, ops: embaralha([{ r: han(x.b), ok: true }, { r: han(x.m) }]), responde: c => fecha(c ? 3 : 1, null, "", x.p) });
    pergunta({
      topo, liga, html: `${cab}<p class="suave">${L("Complete a frase", "Complete the sentence")}</p><p class="han" lang="ko" style="font-size:28px">${esc(x.f.replace("___", "＿＿"))}</p><p class="sentido">${esc(x.ft)}</p>`,
      ops: embaralha([{ r: han(x.c), ok: true }, ...x.o.map(o => ({ r: han(o) }))]), responde: c => fecha(c ? 3 : 1, semDica(x.f.replace("___", x.c)), x.ft),
    });
  };
  passo();
}
function blocoGram(g, nova, topo, liga, fim) {
  if (!nova) return praticaGram(g, 2, topo, liga, fim);
  desenha(`${topo()}<p class="peq suave">${L("Lição nova de gramática", "New grammar lesson")}</p>${htmlLicao(g)}<button class="prim" id="pra">${L("Praticar", "Practise")}</button>`, true);
  liga(); $("#pra").onclick = () => praticaGram(g, 5, topo, liga, fim);
}

/* ---------- fala e gravação ---------- */
let gravador = null;
function paraGravacao() { if (gravador && gravador.state !== "inactive") gravador.stop(); gravador = null; }
// Grava até 8 segundos e toca de volta. O som fica só na memória do aparelho e some em seguida.
async function grava(botao, alvo) {
  if (gravador) return paraGravacao();
  if (!navigator.mediaDevices || !window.MediaRecorder) return avisa(L("Este navegador não grava áudio.", "This browser cannot record audio."));
  paraSom();
  let mic;
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return avisa(L("Permita o microfone para gravar.", "Allow the microphone to record.")); }
  if (!botao.isConnected) return mic.getTracks().forEach(t => t.stop());
  const pedacos = [], g = gravador = new MediaRecorder(mic), limite = setTimeout(() => g.state !== "inactive" && g.stop(), 8000);
  botao.textContent = "Parar";
  g.ondataavailable = e => pedacos.push(e.data);
  g.onstop = async () => {
    clearTimeout(limite); mic.getTracks().forEach(t => t.stop()); gravador = null;
    if (!botao.isConnected) return;
    botao.innerHTML = I.mic + L("Gravar de novo", "Record again");
    await toca(alvo);
    if (!botao.isConnected) return;
    const u = URL.createObjectURL(new Blob(pedacos, { type: g.mimeType })), a = new Audio(u);
    a.onended = a.onerror = () => URL.revokeObjectURL(u);
    a.play().catch(() => avisa(L("Não consegui tocar a gravação.", "Could not play the recording.")));
  };
  g.start();
}
const podeFalar = fr => fr.f.length > 1 && fr.f.length < 8 && umaSo(fr) && temSom(textoDe(fr.f)) && pctConhecido(fr.f) === 1;
function umaFala(p, topo, liga, fim, semFala) {
  const fr = p.f, txt = textoDe(fr), antiga = carta(p.h) && carta(p.h).s > 6;
  // Palavra recente: ouvir e repetir junto. Palavra mais firme: dizer de memória e conferir.
  const etapas = antiga ? ["memoria", "confere"] : ["ouve", "lendo", "semler"];
  const TXT = EN ? { memoria: ["Say it in Korean, aloud", "Try before listening, even if unsure."], confere: ["Now speak along with the audio", "At the same time, copying the rhythm."], ouve: ["Just listen", "Pay attention to the rhythm. It plays twice."], lendo: ["Speak along with the audio, reading", "Start as soon as you hear it, don't wait for the end."], semler: ["Once more, without reading", "Speak along, by ear only."] }
    : { memoria: ["Diga em coreano, em voz alta", "Tente antes de ouvir, mesmo sem certeza."], confere: ["Agora fale junto com o áudio", "Ao mesmo tempo, imitando o ritmo."], ouve: ["Só ouça", "Preste atenção no ritmo. Toca duas vezes."], lendo: ["Fale junto com o áudio, lendo", "Comece assim que ouvir, sem esperar o fim."], semler: ["Mais uma vez, sem ler", "Fale junto, só de ouvido."] };
  let k = 0;
  const passo = () => {
    paraSom(); paraGravacao();
    const e = etapas[k], ultima = k === etapas.length - 1, ve = e !== "memoria" && e !== "semler";
    desenha(`${topo()}<div class="pergunta"><p class="peq suave">${L("Treino de fala", "Speaking practice")}</p><p class="sentido"><b>${TXT[e][0]}</b></p><p class="suave">${TXT[e][1]}</p><p class="sentido">${esc(p.ft)}</p>${ve ? htmlFrase(fr, { meio: true }) : ""}
      ${e === "memoria" ? "" : `<div class="linha quebra" style="justify-content:center;margin-top:12px">${botaoSom(txt, "", L("Ouvir de novo", "Listen again"))}${botaoLento(txt)}${ultima ? `<button id="grava">${I.mic}${L("Gravar e comparar", "Record and compare")}</button>` : ""}</div>`}</div>
      <button class="prim" id="seg">${e === "memoria" ? L("Já disse, quero ouvir", "I said it, let me hear") : L("Continuar", "Continue")}</button><button class="link largo" id="semfala">${L("Não posso falar agora", "I can't speak right now")}</button>`, true);
    liga();
    $("#semfala").onclick = semFala;
    if ($("#grava")) $("#grava").onclick = ev => grava(ev.currentTarget, txt);
    $("#seg").onclick = () => { if (!ultima) { k++; return passo(); } paraGravacao(); viraDia(); S.dia.fala++; S.hist[hoje()] ||= [0, 0]; salva(); fim(); };
    const marco = $(".pergunta");
    (async () => {
      for (const v of { ouve: [1, 1], lendo: [.75, 1], semler: [1], confere: [1] }[e] || []) {
        const meu = pedido + 1;
        await toca(txt, v);
        if (pedido !== meu || !marco.isConnected) return;
        await new Promise(r => setTimeout(r, 900));
        if (pedido !== meu || !marco.isConnected) return;
      }
    })();
  };
  passo();
}

/* ---------- textos ---------- */
function abreTexto(t, fim) {
  desenha(`<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><b class="cresce">${esc(t.t)}</b><button class="link" id="tr" aria-pressed="false">${L("Ver tradução", "Show translation")}</button></div>
    <p class="suave peq">${L("Leia tentando entender sem traduzir. Toque nas palavras que faltarem.", "Read trying to understand without translating. Tap the words you don't know.")}</p><div id="falas">${t.l.map(l => `<div class="fala">${l.q === "N" ? "" : `<b class="suave">${esc(l.q)}</b>`}<div class="cresce">${htmlFrase(l.f)}<div class="trad" hidden>${esc(l.ft)}</div></div>${botaoSom(textoDe(l.f), "mini")}</div>`).join("")}</div>
    ${temSom("가") ? `<button class="largo" id="tudo">${L("Ouvir tudo", "Listen to all")}</button>` : ""}<section class="cartao"><p class="sentido"><b>${esc(t.q)}</b></p><div class="opcoes">${embaralha(t.o).map(o => `<button data-o>${esc(o)}</button>`).join("")}</div></section><button class="prim" id="seg" hidden>${L("Concluir", "Finish")}</button>`, true);
  const sai = () => { paraSom(); fim(); };
  $(".fechar").onclick = () => vai("ler");
  $("#tr").onclick = e => { const v = e.target.getAttribute("aria-pressed") !== "true"; e.target.setAttribute("aria-pressed", v); e.target.textContent = v ? L("Esconder tradução", "Hide translation") : L("Ver tradução", "Show translation"); tela.querySelectorAll(".trad").forEach(x => { x.hidden = !v; }); };
  if ($("#tudo")) $("#tudo").onclick = async e => { const b = e.currentTarget; for (const l of t.l) { const meu = pedido + 1; await toca(textoDe(l.f)); if (pedido !== meu || !b.isConnected) return; } };
  $(".opcoes").onclick = e => {
    const b = e.target.closest("[data-o]"); if (!b || b.disabled) return;
    const certo = b.textContent === t.o[0];
    tela.querySelectorAll("[data-o]").forEach(x => { x.disabled = true; if (x.textContent === t.o[0]) x.classList.add("certa"); else if (x === b) x.classList.add("errada"); });
    S.lidos[t.t] = { ult: Date.now() }; registra(certo ? 3 : 1);
    $("#seg").hidden = false; $("#seg").focus();
  };
  $("#seg").onclick = sai;
}

/* ---------- plano do dia ---------- */
function acertoRecente() {
  let n = 0, ok = 0;
  for (let i = 0; i < 7; i++) { const x = S.hist[hoje(Date.now() - i * DIA)]; if (x) { n += x[0]; ok += x[1]; } }
  return n >= 20 ? ok / n : null;
}
function plano(min = S.cfg.min) {
  viraDia();
  let t = min * 60;
  const pl = { letras: null, lrev: [], rev: [], novas: 0, gnova: null, grev: [], fala: [], texto: null, canal: null, hanja: [], linhas: [] }, agora = Date.now();
  const diz = (o, p, s) => pl.linhas.push([o, p, s]);
  const taxa = acertoRecente(), cansado = taxa !== null && taxa < .78, pronto = alfabetoPronto(), conhecidas = P.filter(p => carta(p.h)).length;
  const lembra = h => FSRS.lembranca(carta(h), agora), devidas = vencidas(S.cartas, P.map(p => p.h)).map(h => MAPA.get(h)).sort((a, b) => lembra(a.h) - lembra(b.h));
  const atrasado = devidas.length * 9 > t * .8;

  pl.lrev = vencidas(S.letras, LETRAS.map(l => l.h)).slice(0, min < 10 ? 5 : 8).map(h => LETRAS.find(l => l.h === h)); t -= pl.lrev.length * 7;
  if (!pronto && S.dia.letras < (min < 20 ? 1 : 2)) { const g = GRUPOS.find(x => x.l.some(l => !S.letras[l.h])); pl.letras = { ...g, l: g.l.filter(l => !S.letras[l.h]) }; t -= 150; }
  pl.grev = vencidas(S.gram, G.map(g => g.id)).slice(0, min < 10 ? 1 : 3).map(id => G.find(g => g.id === id)); t -= pl.grev.length * 25;
  pl.hanja = devidasHanja().slice(0, min < 10 ? 3 : 6); t -= pl.hanja.length * 15;
  // Uma lição nova por dia, quando já há palavras suficientes para entender os exemplos.
  const gi = G.findIndex(g => !S.gram[g.id]);
  if (gi >= 0 && min >= 10 && !S.dia.gram && !atrasado && conhecidas >= 6 + gi * 8) { pl.gnova = G[gi]; t -= 150; }
  // No máximo um material longo por sessão: a música que está na hora de voltar, um texto, ou uma música nova.
  const mus = min >= 10 && !atrasado && pronto ? musicaDoDia() : null;
  if (mus?.volta) { pl.canal = mus; t -= mus.m.d + 60; }
  if (min >= 20 && !atrasado && !pl.canal) {
    const x = DADOS.textos.filter(x => !S.lidos[x.t]).map(x => [x, pctConhecido(x.l.flatMap(l => l.f))]).sort((a, b) => b[1] - a[1])[0];
    if (x && x[1] >= .8) { pl.texto = { x: x[0], pc: x[1] }; t -= 130; }
    else if (mus) { pl.canal = mus; t -= mus.m.d + 60; }
  }
  if (!atrasado && S.dia.fala < 12) { pl.fala = embaralha(P.filter(p => carta(p.h) && podeFalar(p))).slice(0, { 5: 1, 10: 2, 20: 3, 30: 5 }[min] || 2); t -= pl.fala.length * 35; }

  let cota = S.cfg.novas || { 5: 4, 10: 8, 20: 12, 30: 18 }[min] || 8;
  if (!S.cfg.novas && (!pronto || cansado)) cota = Math.ceil(cota / 2);
  cota = Math.min(Math.max(0, cota - S.dia.novas), P.length - conhecidas);
  pl.rev = devidas.slice(0, Math.max(5, Math.floor(t * (cota ? .7 : 1) / 9))); t -= pl.rev.length * 9;
  pl.novas = Math.min(cota, Math.max(0, Math.floor(t / 45)));
  if (!pl.novas && cota && !devidas.length) pl.novas = Math.min(cota, 3);
  t -= pl.novas * 45;
  const mais = devidas.slice(pl.rev.length, pl.rev.length + Math.max(0, Math.floor(t / 9))); pl.rev.push(...mais);

  if (pl.letras) diz(`${L("Alfabeto", "Alphabet")}: ${pl.letras.l.map(l => l.h).join(" ")}`, pl.letras.t, "글");
  if (pl.lrev.length) diz(L("Revisão de letras", "Letter review"), pl.lrev.map(l => l.h).join(" "), "글");
  if (pl.rev.length) diz(`${pl.rev.length} ${pl.rev.length > 1 ? L("revisões", "reviews") : L("revisão", "review")}`, devidas.length > pl.rev.length ? L(`as mais perto de serem esquecidas, de ${devidas.length}`, `those closest to being forgotten, of ${devidas.length}`) : L("estão perto de ser esquecidas", "close to being forgotten"), "복");
  if (pl.novas) diz(`${pl.novas} ${pl.novas > 1 ? L("palavras novas", "new words") : L("palavra nova", "new word")}`, cansado ? L("menos que o normal, para firmar as anteriores", "fewer than usual, to secure the earlier ones") : P.some(noCaderno) ? L("primeiro as do seu caderno", "those from your notebook first") : L("as próximas do curso", "the next ones in the course"), "새");
  if (pl.gnova) diz(`${L("Gramática", "Grammar")}: ${pl.gnova.t}`, L("lição nova, com prática em seguida", "new lesson, with practice right after"), "문");
  if (pl.grev.length) diz(L("Revisão de gramática", "Grammar review"), pl.grev.map(g => g.t).join("; "), "문");
  if (pl.hanja.length) diz(L("Revisão de raízes hanja", "Hanja root review"), pl.hanja.map(r => r.c).join(" "), "漢");
  if (pl.fala.length) diz(`${L("Fala", "Speaking")}: ${pl.fala.length} ${pl.fala.length > 1 ? L("frases", "sentences") : L("frase", "sentence")}`, L("junto com o áudio ou de memória", "along with the audio or from memory"), "말");
  if (pl.texto) diz(`${L("Texto", "Text")}: ${pl.texto.x.t}`, L(`você já viu ${Math.round(pl.texto.pc * 100)}% das palavras`, `you have seen ${Math.round(pl.texto.pc * 100)}% of the words`), "읽");
  if (pl.canal) diz(`${L("Música", "Song")}: ${pl.canal.m.pt}`, pl.canal.volta ? L("hora de ouvir de novo", "time to listen again") : L(`você já viu ${Math.round(pctMusica(pl.canal.m) * 100)}% das palavras`, `you have seen ${Math.round(pctMusica(pl.canal.m) * 100)}% of the words`), "곡");
  pl.min = Math.max(1, Math.round((pl.rev.length * 9 + pl.novas * 45 + (pl.letras ? 150 : 0) + pl.lrev.length * 7 + (pl.gnova ? 150 : 0) + pl.grev.length * 25 + pl.hanja.length * 15 + pl.fala.length * 35 + (pl.texto ? 130 : 0) + (pl.canal ? pl.canal.m.d + 60 : 0)) / 60));
  pl.vazio = !pl.linhas.length;
  return pl;
}

/* ---------- sessão ---------- */
const glosas = p => p.pt.replace(/\([^)]*\)/g, "").split(/[,;]/).map(x => x.trim().toLowerCase()).filter(Boolean);
const parecidas = (a, b) => glosas(a).some(g => glosas(b).includes(g));
// Alternativas da mesma classe e de perto no curso, sem sinônimos.
function distratores(p, k = 3, regra = () => true) {
  const l = P.filter(q => q !== p && !parecidas(p, q) && regra(q)).map(q => [q, (q.c === p.c ? 0 : 120) + (carta(q.h) ? 0 : 30) + Math.abs(q.i - p.i) / 4 + Math.random() * 25]);
  return l.sort((a, b) => a[1] - b[1]).slice(0, k).map(x => x[0]);
}
// Como a palavra seria escrita no Sul: 로동 -> 노동, 력사 -> 역사, 녀성 -> 여성.
function grafiaSul(h) {
  const [l, v, t] = SOM.abre(h[0]), y = "ㅑㅕㅛㅠㅖㅒㅣ".includes(v);
  const n = l === "ㄹ" ? y ? "ㅇ" : "ㄴ" : l === "ㄴ" && y ? "ㅇ" : l;
  return SOM.fecha([n, v, t]) + h.slice(1);
}
function distancia(a, b) {
  let d = b.map((_, j) => j).concat(b.length);
  a.forEach((x, i) => { const n = [i + 1]; b.forEach((y, j) => n.push(Math.min(n[j] + 1, d[j + 1] + 1, d[j] + (x === y ? 0 : 1)))); d = n; });
  return d[b.length];
}
const QWERTY = { q: "ㅂ", w: "ㅈ", e: "ㄷ", r: "ㄱ", t: "ㅅ", y: "ㅛ", u: "ㅕ", i: "ㅑ", o: "ㅐ", p: "ㅔ", a: "ㅁ", s: "ㄴ", d: "ㅇ", f: "ㄹ", g: "ㅎ", h: "ㅗ", j: "ㅓ", k: "ㅏ", l: "ㅣ", z: "ㅋ", x: "ㅌ", c: "ㅊ", v: "ㅍ", b: "ㅠ", n: "ㅜ", m: "ㅡ", Q: "ㅃ", W: "ㅉ", E: "ㄸ", R: "ㄲ", T: "ㅆ", O: "ㅒ", P: "ㅖ" };
const FILAS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

const noCaderno = p => !carta(p.h) && !!S.caderno[p.h] && !S.caderno[p.h].fora;
// Palavras novas: segue a ordem do curso, mas a cada três antecipa uma palavra muito frequente nos livros escolares
// da RPDC e na imprensa, desde que a frase de exemplo já seja toda compreensível (só a palavra nova é desconhecida).
// Frequência primeiro e contexto compreensível: Nation (2006), Hu e Nation (2000).
const freqDe = p => (p.nl || 0) + 3 * (p.n || 0);
function escolheNovas(k) {
  const resto = P.filter(p => !carta(p.h)), caderno = resto.filter(noCaderno), ordem = resto.filter(p => !noCaderno(p));
  const frente = new Set(ordem.slice(0, 40).map(p => p.h));
  const salto = ordem.filter(p => !frente.has(p.h) && freqDe(p) >= 200 && p.f.every(t => t[1] === p.h || conhece(t[1]))).sort((a, b) => freqDe(b) - freqDe(a));
  const saida = [...caderno];
  let i = 0, j = 0;
  while (saida.length < k && (i < ordem.length || j < salto.length)) {
    const p = saida.length % 3 === 2 && j < salto.length ? salto[j++] : ordem[i++] || salto[j++];
    if (p && !saida.includes(p)) saida.push(p);
  }
  return saida.slice(0, k);
}
// Palavra que custa a entrar: errada muitas vezes. Antes do exercício, ela é reapresentada com outra frase.
const dificil = p => { const c = carta(p.h); return c && (c.erros || 0) >= 4 && c.erros / (c.n || 1) >= .3; };
// pl.lista: palavras novas escolhidas (estudo por música). pl.sai: para onde voltar.
function sessao(pl) {
  paraSom();
  const sai = pl.sai || (() => vai("inicio"));
  const novas = pl.lista || escolheNovas(pl.novas), r = embaralha(pl.rev), a = [...novas], fila = [...pl.fila || []];
  const ritmo = a.length ? Math.max(1, Math.min(4, Math.floor(r.length / a.length))) : 1;
  while (r.length || a.length) {
    if (a.length) fila.push({ t: "nova", p: a.shift() });
    for (let k = 0; k < ritmo && r.length; k++) { const p = r.shift(); if (dificil(p)) fila.push({ t: "rever", p }); fila.push({ t: "ex", p }); }
  }
  // Alternar tipos de tarefa ajuda a reter. As letras vêm primeiro, porque tudo depende delas.
  const poe = (it, pos) => fila.splice(Math.min(pos, fila.length), 0, it);
  if (pl.gnova) poe({ t: "gram", g: pl.gnova, nova: true }, 6);
  pl.grev.forEach((g, k) => poe({ t: "gram", g }, 3 + k * 6));
  if (pl.hanja?.length) poe({ t: "hanja", l: pl.hanja }, 8);
  pl.fala.forEach((p, k) => poe({ t: "fala", p }, Math.ceil(fila.length * (.55 + .4 * k / pl.fala.length))));
  if (pl.letras) poe({ t: "letras", g: pl.letras, nova: true }, 0);
  if (pl.lrev.length) poe({ t: "letras", g: { t: L("Revisão de letras", "Letter review"), l: pl.lrev } }, 0);
  if (pl.texto) fila.push({ t: "texto", x: pl.texto.x });
  if (pl.canal) fila.push({ t: "canal", x: pl.canal.m });
  if (!fila.length) return sai();
  let feitos = 0, certos = 0, total = 0, voltas = 0;
  const topo = () => (pl.topo || barra)(feitos / (feitos + fila.length + 1)), liga = () => { $(".fechar").onclick = pl.aoSair || sai; };
  const pronto = (ok = 0, n = 0) => { feitos++; certos += ok; total += n; passo(); };

  function passo() {
    paraSom();
    if (!fila.length) return fim();
    const it = fila.shift();
    if (it.t === "texto") { if (fila.length) { fila.push(it); return passo(); } return abreTexto(it.x, pronto); }
    if (it.t === "canal") { if (fila.length) { fila.push(it); return passo(); } return abreCanal(it.x, pronto, sai); }
    if (it.t === "letras") return blocoLetras(it.g, !!it.nova, topo, liga, pronto);
    if (it.t === "gram") return blocoGram(it.g, !!it.nova, topo, liga, pronto);
    if (it.t === "hanja") return praticaHanja(it.l, [], topo, liga, pronto);
    if (it.t === "fala") return umaFala(it.p, topo, liga, () => pronto(), () => {
      S.dia.fala = 99; salva(); // hoje não dá para falar
      for (let k = fila.length; k--;) if (fila[k].t === "fala") fila.splice(k, 1);
      passo();
    });
    if (it.t === "rever") return reve(it.p);
    if (it.t === "letranova") return mostraLetras(it.l, it.g, topo, liga, () => pronto());
    if (it.t === "letra") return exercLetra(it, topo, liga, ok => { if (!ok && voltas < 2) { voltas++; poe({ ...it, repete: true }, 2); } pronto(ok ? 1 : 0, 1); });
    if (it.t === "licao") return licaoCurta(it.g, topo, liga, () => praticaGram(it.g, 3, topo, liga, pronto));
    if (it.t === "gram1") return praticaGram(it.g, 1, topo, liga, pronto);
    it.t === "nova" ? apresenta(it.p) : exercicio(it);
  }
  const cara = h => `<div class="gigante ${h.length > 4 ? "longo" : ""}" lang="ko">${esc(h)}</div>`;

  function apresenta(p) {
    desenha(`${topo()}<div class="pergunta"><p class="suave peq">${L("Palavra nova", "New word")} · ${DADOS.classes[p.c]}</p>${cara(p.h)}${leituraSe(p.h)}${soa(p.h)}<div class="sentido">${esc(p.pt)}</div>
      <div class="linha" style="justify-content:center;margin:8px 0 16px">${botaoSom(p.h)}${botaoLento(p.h)}</div>
      <div class="cartao">${htmlFrase(p.f, { alvo: p.h, meio: true })}<p class="trad">${esc(p.ft)}</p>${botaoSom(textoDe(p.f), "mini", L("Ouvir a frase", "Listen to the sentence"))}</div>${p.d ? `<p class="dica">${esc(p.d)}</p>` : ""}<p class="peq suave">${L("Diga em voz alta antes de seguir.", "Say it aloud before moving on.")}</p></div>
      <button class="prim" id="ok">${L("Entendi", "Got it")}</button><button class="link largo" id="jasei">${L("Já sei esta muito bem", "I know this one well")}</button>`, true);
    liga(); toca(p.h);
    $("#ok").onclick = () => { poe({ t: "ex", p, forma: temSom(p.h) ? "ouvir" : "ler", etapa: 1 }, 2); feitos++; passo(); };
    $("#jasei").onclick = () => { S.cartas[p.h] = sabida(21, 14); salva(); feitos++; passo(); };
    tecla = e => { if (e.key === "Enter" && e.target.tagName !== "BUTTON") $("#ok").click(); };
  }

  // Reencontro com uma palavra difícil: outra frase, a nota e um convite a criar uma imagem que ligue som e sentido.
  function reve(p) {
    const fr = melhorFrase(p), outra = fr.f !== p.f;
    desenha(`${topo()}<div class="pergunta"><p class="suave peq">${L("Esta palavra está custando a entrar. Veja de novo", "This word is proving hard. Take another look")}</p>${cara(p.h)}${leituraSe(p.h)}${soa(p.h)}<div class="sentido">${esc(p.pt)}</div>
      <div class="linha" style="justify-content:center;margin:8px 0 16px">${botaoSom(p.h)}${botaoLento(p.h)}</div>
      <div class="cartao">${htmlFrase(p.f, { alvo: p.h, meio: true })}<p class="trad">${esc(p.ft)}</p></div>${outra ? `<div class="cartao">${htmlFrase(fr.f, { alvo: p.h, meio: true })}<p class="trad">${esc(fr.ft)}</p></div>` : ""}${p.d ? `<p class="dica">${esc(p.d)}</p>` : ""}
      <p class="peq suave">${L("Crie uma imagem ou uma pequena história que ligue o som da palavra ao sentido. Depois, diga a frase em voz alta.", "Make up an image or a short story linking the sound of the word to its meaning. Then say the sentence aloud.")}</p>
      <button class="prim" id="ok">${L("Continuar", "Continue")}</button></div>`, true);
    liga(); toca(p.h);
    $("#ok").onclick = () => { feitos++; passo(); };
    tecla = e => { if (e.key === "Enter" && e.target.tagName !== "BUTTON") $("#ok").click(); };
  }

  function escolheForma(p) {
    let f = ["ler", "digitar", "lacuna", "ouvirfrase", "montar", "ouvir"][(carta(p.h)?.n || 0) % 6];
    const fr = melhorFrase(p), conh = pctConhecido(fr.f), n = fr.f.length;
    if (f === "ouvirfrase" && (conh < .85 || n < 3 || !temSom(textoDe(fr.f)))) f = "lacuna";
    if (f === "montar" && (n < 3 || n > 8 || conh < 1 || !umaSo(fr))) f = "lacuna";
    if (f === "lacuna" && (conh < .6 || n < 2)) f = "digitar";
    if (f === "digitar" && precisaLeitura(p.h)) f = "ler";
    if (f === "ouvir" && !temSom(p.h)) f = "ler";
    return [f, fr];
  }

  function exercicio(it) {
    const p = it.p, [f0, fr] = pl.fila ? formaDaFase(p, it) : escolheForma(p), forma = pl.fila ? f0 : it.forma || f0, t0 = Date.now(), comFrase = /lacuna|montar|ouvirfrase/.test(forma), fx = comFrase ? fr : { f: p.f, ft: p.ft };
    const conclui = (n, msg, extra = "") => {
      if (n === 3 && Date.now() - t0 > 25000) n = 2, msg ||= L("Certo, mas custou um pouco.", "Correct, but it took a while.");
      // Treino de palavra que ainda não venceu não mexe no calendário, a não ser que ela tenha sido esquecida.
      if (it.leve && n > 1) registra(n, it.repete); else nota(p.h, n, it.repete || it.etapa === 2);
      total++; if (n > 1) certos++; feitos++;
      if (n === 1) { if (!pl.fila || voltas++ < 2) poe({ ...it, forma, repete: true }, 3); }
      else if (it.etapa === 1 && !pl.fila) poe({ t: "ex", p, forma: precisaLeitura(p.h) ? "ler" : "digitar", etapa: 2 }, 5);
      mostra(n, msg || (n === 1 ? L("Ainda não. Ela volta daqui a pouco.", "Not yet. It will come back shortly.") : ""), `${extra}<div class="linha"><div class="cresce"><span class="han" lang="ko" style="font-size:30px">${esc(p.h)}</span>${leituraSe(p.h)}<div>${esc(p.pt)}</div></div>${botaoSom(p.h, "mini")}</div>
        <div class="linha" style="margin-top:10px"><div class="cresce">${htmlFrase(fx.f, { alvo: p.h })}<div class="trad">${esc(fx.ft)}</div></div>${botaoSom(textoDe(fx.f), "mini", L("Ouvir a frase", "Listen to the sentence"))}</div>${p.d && n < 3 ? `<p class="dica">${esc(p.d)}</p>` : ""}`, comFrase ? textoDe(fx.f) : p.h, passo);
    };
    const responde = ok => conclui(ok ? 3 : 1), op = (q, r) => ({ r, ok: q === p });
    if (forma === "ouvir" || forma === "ler") {
      pergunta({ topo, liga, responde, ops: embaralha([p, ...distratores(p)]).map(q => op(q, esc(q.pt))), html: forma === "ler" ? `<p class="suave">${L("O que significa?", "What does it mean?")}</p>${cara(p.h)}${leituraSe(p.h)}` : `<p class="suave">${L("O que você ouviu?", "What did you hear?")}</p><div>${botaoSom(p.h, "grande")}</div><div style="margin-top:12px">${botaoLento(p.h)}</div>` });
      if (forma === "ouvir") toca(p.h);
    } else if (forma === "escolhe") {
      pergunta({ topo, liga, responde, duas: true, ops: embaralha([p, ...distratores(p)]).map(q => op(q, `<span class="han" lang="ko">${esc(q.h)}</span>${precisaLeitura(q.h) ? `<br><span class="peq suave">${latina(q.h)}</span>` : ""}`)), html: `<p class="suave">${L("Como se diz em coreano?", "How do you say it in Korean?")}</p><p class="sentido grandao">${esc(p.pt)}</p>` });
    } else if (forma === "silabas") montaPalavra(p, topo, liga, conclui);
    else if (forma === "ditado") digita(p, conclui, true);
    else if (forma === "lacuna") {
      const nela = new Set(fr.f.map(t => t[1]));
      pergunta({ topo, liga, responde, duas: true, ops: embaralha([p, ...distratores(p, 3, q => !nela.has(q.h))]).map(q => op(q, `<span class="han" lang="ko">${esc(q.h)}</span>${precisaLeitura(q.h) ? `<br><span class="peq suave">${latina(q.h)}</span>` : ""}`)), html: `<p class="suave">${L("Qual palavra falta? As opções estão na forma do dicionário.", "Which word is missing? Options are in dictionary form.")}</p>${htmlFrase(fr.f, { buraco: p.h, meio: true })}<p class="sentido">${esc(fr.ft)}</p>` });
    } else if (forma === "montar") montaFrase(fr, topo, liga, n => conclui(n, n === 2 ? L("Quase. O verbo está no lugar; esta é a ordem mais natural:", "Almost. The verb is in place; this is the most natural order:") : ""));
    else if (forma === "ouvirfrase") {
      const txt = textoDe(fr.f), outras = embaralha(FRASES.filter(q => q.ft !== fr.ft && Math.abs(q.f.length - fr.f.length) < 3)).filter((q, i, l) => l.findIndex(x => x.ft === q.ft) === i).slice(0, 2);
      pergunta({ topo, liga, responde, ops: embaralha([{ r: esc(fr.ft), ok: true }, ...outras.map(q => ({ r: esc(q.ft) }))]), html: `<p class="suave">${L("O que a pessoa disse?", "What did the person say?")}</p><div>${botaoSom(txt, "grande")}</div><div style="margin-top:12px">${botaoLento(txt)}</div>` });
      toca(txt);
    } else digita(p, conclui);
  }

  function digita(p, conclui, ditado) {
    let letras = [], alto = false;
    const meu = S.cfg.tecla === "meu";
    desenha(`${topo()}<div class="pergunta">${ditado ? `<p class="suave">${L("Escreva o que você ouvir", "Write what you hear")}</p><div class="linha" style="justify-content:center">${botaoSom(p.h, "grande")}${botaoLento(p.h)}</div>` : `<p class="suave">${L("Diga em voz alta e escreva em coreano", "Say it aloud and write it in Korean")}</p><p class="sentido grandao">${esc(p.pt)}</p>`}<p class="suave peq">${pl_(p.h.length)} · ${DADOS.classes[p.c]}</p></div>
      <form id="area">${meu ? `<input type="text" class="digita" id="txt" lang="ko" aria-label="${L("Resposta em coreano", "Answer in Korean")}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">` : `<div class="montagem han" id="vis" lang="ko" aria-live="polite" style="font-size:34px"></div><div class="teclado" id="tec"></div>`}
        <button class="prim" style="margin-top:12px">${L("Conferir", "Check")}</button><div class="linha"><button type="button" class="link cresce" id="nsei">${L("Não sei", "I don't know")}</button><button type="button" class="link cresce" id="outro">${meu ? L("Usar o teclado da tela", "Use the on-screen keyboard") : L("Usar meu teclado coreano", "Use my Korean keyboard")}</button></div></form>`, true);
    liga();
    const pinta = () => {
      const QK = c => alto && QWERTY[c.toUpperCase()] || QWERTY[c];
      $("#vis").textContent = SOM.compoe(letras);
      $("#tec").innerHTML = FILAS.map((f, i) => `<div>${i === 2 ? `<button type="button" data-k="alto" aria-label="${L("Letras duplas", "Double letters")}" aria-pressed="${alto}">⇧</button>` : ""}${[...f].map(c => `<button type="button" data-k="${QK(c)}" lang="ko">${QK(c)}</button>`).join("")}${i === 2 ? `<button type="button" data-k="apaga" aria-label="${L("Apagar", "Delete")}">⌫</button>` : ""}</div>`).join("");
    };
    const aperta = k => { if (k === "alto") alto = !alto; else { k === "apaga" ? letras.pop() : letras.push(k); alto = false; } pinta(); };
    const confere = () => {
      const v = (meu ? $("#txt").value.normalize("NFC") : SOM.compoe(letras)).replace(/[\s.,?!]/g, ""), alvo = p.h;
      if (!v) return;
      if (v === alvo) return conclui(3);
      const extra = `<p>${L("Você escreveu", "You wrote")} <b lang="ko">${esc(v)}</b>.</p>`;
      if (v === grafiaSul(alvo)) return conclui(2, L("Quase: falta a grafia de Pyongyang.", "Almost: use the Pyongyang spelling."), `<p>${L("Em Pyongyang se escreve", "In Pyongyang it is written")} <b lang="ko">${esc(alvo)}</b>, ${L("com a consoante inicial mantida.", "keeping the initial consonant.")}</p>`);
      const q = MAPA.get(v);
      if (q && parecidas(p, q)) { avisa(L(`${v} também serve, mas procuro outra palavra.`, `${v} also works, but I'm looking for another word.`)); letras = []; meu ? $("#txt").select() : pinta(); return; }
      distancia(SOM.letras(v), SOM.letras(alvo)) === 1 ? conclui(2, L("Quase: só uma letra diferente.", "Almost: only one letter is different."), extra) : conclui(1, "", extra);
    };
    $("#area").onsubmit = e => { e.preventDefault(); confere(); };
    $("#nsei").onclick = () => conclui(1);
    $("#outro").onclick = () => { S.cfg.tecla = meu ? "app" : "meu"; salva(); digita(p, conclui, ditado); };
    if (ditado) toca(p.h);
    if (meu) return $("#txt").focus();
    pinta();
    $("#tec").onclick = e => { const b = e.target.closest("[data-k]"); if (b) aperta(b.dataset.k); };
    // Em computador, o teclado comum funciona na posição coreana.
    tecla = e => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Backspace") { e.preventDefault(); aperta("apaga"); }
      else if (e.key === "Enter" && e.target.tagName !== "BUTTON") confere();
      else { const k = QWERTY[e.key] || QWERTY[e.key.toLowerCase()]; if (k && e.key.length === 1) aperta(k); }
    };
  }

  function fim() {
    if (pl.fim) return pl.fim({ certos, total, novas: pl.quantasNovas || 0 });
    const outro = plano(), pc = total ? Math.round(certos / total * 100) : 100;
    desenha(`<div class="pergunta"><p class="han" lang="ko" style="font-size:30px;color:var(--cor)">수고했습니다!</p><h1>${L("Sessão concluída", "Session complete")}</h1><p class="sentido"><b class="placar">${pc}%</b><br>${L("de acerto em", "correct in")} ${total} ${total === 1 ? L("resposta", "answer") : L("respostas", "answers")}</p><p class="suave">${novas.length ? `${novas.length} ${novas.length > 1 ? L("palavras novas", "new words") : L("palavra nova", "new word")}. ` : ""}${L("O próximo encontro com cada uma já está marcado.", "The next meeting with each one is already scheduled.")}</p>${dicaDoDia(Math.floor(Math.random() * 1e6))}</div>
      <button class="prim" id="ok">${pl.sai ? L("Voltar à música", "Back to the song") : L("Voltar ao início", "Back to home")}</button>${outro.vazio || pl.sai ? "" : `<button class="largo" id="mais">${L("Continuar", "Continue")} (${L("cerca de", "about")} ${outro.min} min)</button>`}`, true);
    $("#ok").onclick = sai;
    if ($("#mais")) $("#mais").onclick = () => sessao(outro);
    if (CONTA.id) sincroniza();
  }
  passo();
}
const pl_ = n => `${n} ${n === 1 ? L("sílaba", "syllable") : L("sílabas", "syllables")}`;

/* ---------- nivelamento ---------- */
// O vocabulário tem quase duas mil palavras, em ordem do básico ao raro. A conta usa a raiz da posição: perto do começo
// o teste é fino, e lá adiante cada passo vale mais palavras.
// Três partes: leitura, vocabulário (estimativa bayesiana de até onde a pessoa foi no curso) e gramática (busca binária).
function nivelamento() {
  let q = 0;
  const topo = () => barra(Math.min(.97, q / 36)), liga = () => { $(".fechar").onclick = () => vai("inicio"); };
  const mudo = L("Não chute: “Não sei” deixa o resultado mais certeiro.", "Don't guess: “I don't know” makes the result more accurate.");
  const faz = (html, ops, depois, duas) => pergunta({ topo, liga, html: `${html}<p class="peq suave">${mudo}</p>`, ops, duas, responde: ok => { q++; const aqui = $(".pergunta"); setTimeout(() => aqui.isConnected && depois(ok), 350); } });

  const SIL = ["나무", "한글", "평양", "외국", "뻐스"];
  let certasL = 0;
  function leitura(i = 0) {
    if (i === SIL.length) return certasL >= 4 ? (marcaAlfabeto(), vocabulario()) : certasL < 2 ? fim(new Map(), 0) : vocabulario();
    const alvo = SIL[i], ERR = { 나무: ["다무", "나모", "너무"], 한글: ["한굴", "안글", "한길"], 평양: ["병양", "평안", "펑앙"], 외국: ["와국", "외곡", "위국"], 뻐스: ["빠스", "뻐즈", "보스"] };
    faz(`<p class="suave">${L("Parte 1 de 3: como se lê?", "Part 1 of 3: how is it read?")}</p><div class="gigante" lang="ko">${alvo}</div>`, embaralha([{ r: latina(alvo), ok: true }, ...ERR[alvo].map(x => ({ r: latina(x) }))]), ok => { if (ok) certasL++; leitura(i + 1); }, true);
  }

  const N = P.length, pos = i => Math.sqrt(i), grade = [], feitas = new Map();
  for (let t = -2; t <= pos(N) + 2; t += .25) grade.push({ t, p: Math.exp(-Math.max(0, t) / 14) }); // a maioria chega sabendo pouco
  const normal = () => { const s = grade.reduce((a, g) => a + g.p, 0); grade.forEach(g => { g.p /= s; }); };
  const chance = (t, i) => 1 / (1 + Math.exp((pos(i) - t) / .6)), media = () => grade.reduce((a, g) => a + g.p * g.t, 0);
  const desvio = () => { const m = media(); return Math.sqrt(grade.reduce((a, g) => a + g.p * (g.t - m) ** 2, 0)); };
  const acertos = () => [...feitas.values()].filter(Boolean).length;
  normal();
  function vocabulario() {
    if (feitas.size >= 24 || feitas.size >= 10 && desvio() < .55 || feitas.size >= 6 && !acertos()) return acertos() > 2 ? gramatica() : fim(feitas, 0);
    const alvo = Math.min(N - 1, Math.max(0, media() + (Math.random() - .5)) ** 2);
    const p = P.filter(x => !feitas.has(x.h)).sort((a, b) => Math.abs(a.i - alvo) - Math.abs(b.i - alvo))[0];
    faz(`<p class="suave">${L("Parte 2 de 3: o que significa?", "Part 2 of 3: what does it mean?")}</p><div class="gigante ${p.h.length > 4 ? "longo" : ""}" lang="ko">${esc(p.h)}</div>`, embaralha([p, ...distratores(p)]).map(x => ({ r: esc(x.pt), ok: x === p })), ok => {
      feitas.set(p.h, ok);
      for (const g of grade) { const c = .08 + .9 * chance(g.t, p.i); g.p *= ok ? c : 1 - c; }
      normal(); vocabulario();
    });
  }
  function gramatica(lo = 0, hi = G.length) {
    if (lo >= hi) return fim(feitas, lo);
    const m = lo + hi >> 1, l = embaralha(G[m].q).slice(0, 2);
    let k = 0;
    (function uma() {
      if (k === l.length) return gramatica(m + 1, hi);
      const x = l[k++];
      faz(`<p class="suave">${L("Parte 3 de 3: complete a frase", "Part 3 of 3: complete the sentence")}</p><p class="han" lang="ko" style="font-size:28px">${esc(x.f.replace("___", "＿＿"))}</p><p class="sentido">${esc(x.ft)}</p>`, embaralha([{ r: `<span class="han" lang="ko">${esc(x.c)}</span>`, ok: true }, ...x.o.map(o => ({ r: `<span class="han" lang="ko">${esc(o)}</span>` }))]), ok => ok ? uma() : gramatica(lo, m));
    })();
  }
  function fim(feitas, licoes) {
    const sabe = p => grade.reduce((a, g) => a + g.p * chance(g.t, p.i), 0);
    const est = acertos() ? P.filter(p => !carta(p.h) && feitas.get(p.h) !== false && (feitas.get(p.h) || sabe(p) > .65)) : [];
    // As estimadas voltam espalhadas pelos próximos dias, para confirmar.
    const janela = Math.max(7, Math.ceil(est.length / 12));
    embaralha(est).forEach((p, k) => { S.cartas[p.h] = feitas.get(p.h) ? sabida(21, janela + k % 7) : sabida(14, 1 + k % janela); });
    G.slice(0, licoes).forEach((g, k) => { if (!S.gram[g.id]) S.gram[g.id] = sabida(14, 2 + k); });
    S.inicio = true; salva();
    desenha(`<div class="pergunta"><p class="suave">${L("Seu ponto de partida", "Your starting point")}</p><div class="gigante">${est.length}</div><p>${L(`palavras que você provavelmente já conhece, de ${N}.`, `words you probably already know, out of ${N}.`)}</p><p>${alfabetoPronto() ? L("Você já lê o alfabeto.", "You can already read the alphabet.") : L("Vamos firmar o alfabeto primeiro.", "Let's secure the alphabet first.")} ${licoes ? L(`${licoes} de ${G.length} lições de gramática já marcadas.`, `${licoes} of ${G.length} grammar lessons already marked.`) : ""}</p>
      <p class="suave">${est.length ? L("Nada disso será ensinado do zero. Cada item aparece em uma revisão rápida nos próximos dias, e o que você errar volta para o estudo.", "None of this will be taught from scratch. Each item appears in a quick review over the next days, and whatever you miss goes back into study.") : L("Começamos do início, com calma.", "We start from the beginning, calmly.")}</p></div><button class="prim" id="ok">${L("Ver meu estudo de hoje", "See today's study")}</button>`, true);
    $("#ok").onclick = () => vai("inicio");
  }
  leitura();
}

parte();
