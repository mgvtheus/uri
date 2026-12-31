// Desafios das 12 criaturas e minijogos. Cada criatura tem uma regra própria; todas usam palavras que a pessoa já viu.
// Só avança quando a pessoa toca em Continuar. O que ela erra aqui volta logo nas próximas fases.
const baralho = min => { const v = embaralha(P.filter(p => carta(p.h))); return v.length >= min ? v : [...v, ...P.filter(p => !carta(p.h)).slice(0, min - v.length)]; };
const devolve = p => { const c = carta(p.h); if (c) { c.vence = Date.now(); c.ult = Date.now(); } };
const fichaP = p => `<div class="linha"><div class="cresce"><span class="han" lang="ko" style="font-size:28px">${esc(p.h)}</span>${leituraSe(p.h)}<div>${esc(p.pt)}</div></div>${botaoSom(p.h, "mini")}</div>`;
const frasesBoas = (a, b, min = .8) => { const l = FRASES.filter(x => x.f.length >= a && x.f.length <= b && umaSo(x)); const c = l.map(x => [x, pctConhecido(x.f)]).sort((x, y) => y[1] - x[1]); const boas = c.filter(x => x[1] >= min); return embaralha(boas.length >= 8 ? boas : c.slice(0, 16)).map(x => x[0]); };
const koBtn = h => `<span class="han" lang="ko">${esc(h)}</span>`;
// Troca uma letra por outra parecida, para o disfarce da raposa.
function disfarces(h) {
  const PARES = ["ㄱㅋㄲ", "ㄷㅌㄸ", "ㅂㅍㅃ", "ㅈㅊㅉ", "ㅅㅆ", "ㅏㅓㅗ", "ㅗㅜㅛ", "ㅑㅕㅛ", "ㅡㅜㅓ", "ㅐㅏㅣ", "ㄴㄹㅁ", "ㅇㅁㄴ"], s = new Set();
  for (let k = 0; k < 90 && s.size < 3; k++) {
    const i = Math.floor(Math.random() * h.length); if (h[i] < "가" || h[i] > "힣") continue;
    const x = SOM.abre(h[i]), j = Math.random() < .5 ? 1 : Math.random() < .6 ? 0 : 2, fam = PARES.filter(f => x[j] && f.includes(x[j])); if (!fam.length) continue;
    const y = sorteia([...sorteia(fam)].filter(c => c !== x[j])); if (j === 0 && !"ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".includes(y) || j === 2 && "ㄸㅃㅉ".includes(y)) continue;
    x[j] = y; const n = h.slice(0, i) + SOM.fecha(x) + h.slice(i + 1);
    if (n !== h && !MAPA.has(n) && n !== grafiaSul(h)) s.add(n);
  }
  return [...s];
}
// Quadro de pares: ligue o coreano ao sentido. fim(erros).
function quadroPares(ps, topo, liga, fim) {
  const a = embaralha(ps), b = embaralha(ps); let sel = null, feitos = 0, erros = 0;
  desenha(`${topo()}<p class="suave centro">${L("Ligue cada palavra ao seu sentido", "Match each word to its meaning")}</p><div class="quadro"><div>${a.map(p => `<button data-l="k" data-h="${esc(p.h)}">${koBtn(p.h)}</button>`).join("")}</div><div>${b.map(p => `<button data-l="p" data-h="${esc(p.h)}">${esc(p.pt.split(/[;,]/)[0])}</button>`).join("")}</div></div><div id="area"></div>`, true);
  liga();
  $(".quadro").onclick = e => {
    const x = e.target.closest("button"); if (!x || x.disabled) return;
    if (x.dataset.l === "k") toca(x.dataset.h);
    if (!sel || sel.dataset.l === x.dataset.l) { sel?.classList.remove("sel"); sel = x; x.classList.add("sel"); return; }
    const ok = sel.dataset.h === x.dataset.h;
    if (ok) { [sel, x].forEach(y => { y.disabled = true; y.classList.remove("sel"); y.classList.add("certa"); }); SONS.certo(++feitos); }
    else { erros++; SONS.erro(); devolve(MAPA.get(sel.dataset.h)); [sel, x].forEach(y => { y.classList.remove("sel", "treme"); void y.offsetWidth; y.classList.add("treme"); }); }
    sel = null;
    if (feitos === ps.length) fim(erros);
  };
}

function desafio(id, naEstrada = false) {
  paraSom(); combo = 0; Object.assign(FA, { cat: "", humor: 0, cats: {}, ult: "" });
  const f = FICHA[id], total = { pulgasari: 3, corvo: 9, dokkaebi: 6, coelho: 6, ineo: 10 }[id] || 8;
  let i = 0, vidas = 3, relogio = 0;
  const ps = baralho(24), dific = [...ps].sort((a, b) => (carta(b.h)?.s || 0) - (carta(a.h)?.s || 0)).slice(0, 16).filter((_, k) => k % 2 === 0), fr = frasesBoas(id === "dokkaebi" ? 3 : 2, 6);
  const sai = () => { clearTimeout(relogio); vai(naEstrada ? "inicio" : "bichos"); };
  const arena = () => `<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><div class="arena a-${id}" style="--v:${i / total};--r:${i};--e:${3 - vidas}"><div class="chao"><span class="ela">${bicho(id)}</span><span class="eu">${par()}</span></div></div><span class="vidas" role="img" aria-label="${pl(vidas, L("chance", "chance"), L("chances", "chances"))}">${[1, 2, 3].map(k => `<i class="${k <= vidas ? "" : "foi"}"><svg viewBox="0 0 24 24"><path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/></svg></i>`).join("")}</span></div><p class="conta-r peq suave">${Math.min(i + 1, total)} ${L("de", "of")} ${total}</p>`;
  const liga = () => { $(".fechar").onclick = sai; };
  // Resposta comum: conta, mostra a correção e espera a pessoa.
  const julga = (n, corpo, som, p) => {
    clearTimeout(relogio); if (n === 1) { vidas--; if (p) devolve(p); } i++; registra(n);
    const v = $(".vidas"); if (v) v.querySelectorAll("i").forEach((x, k) => x.classList.toggle("foi", k >= vidas));
    $(".arena")?.classList.add(n === 1 ? "perde" : "ganha");
    mostra(n, n === 1 ? L("Essa ela levou.", "It got that one.") : "", corpo, som, passo);
  };
  const escolha = (html, ops, corpo, som, p, duas) => pergunta({ topo: arena, liga, html, ops: embaralha(ops), duas, responde: ok => julga(ok ? 3 : 1, corpo, som, p) });
  const sentido = (p, k = 3, extra = "") => escolha(`<p class="suave">${L("O que significa?", "What does it mean?")}</p><div class="gigante ${p.h.length > 4 ? "longo" : ""} ${extra}" lang="ko">${esc(p.h)}</div>${extra ? "" : leituraSe(p.h)}`, [p, ...distratores(p, k)].map(q => ({ r: esc(q.pt), ok: q === p })), fichaP(p), p.h, p);
  const JOGO = {
    haetae: () => { const p = ps[i], v = Math.random() < .5, q = v ? p : distratores(p)[0]; pergunta({ topo: arena, liga, duas: true, naoSei: false, html: `<p class="suave">${L("Verdadeiro ou falso?", "True or false?")}</p><div class="gigante ${p.h.length > 4 ? "longo" : ""}" lang="ko">${esc(p.h)}</div>${leituraSe(p.h)}<p class="sentido grandao">${esc(q.pt)}</p>`, ops: [{ r: L("Verdadeiro", "True"), ok: v }, { r: L("Falso", "False"), ok: !v }], responde: ok => julga(ok ? 3 : 1, fichaP(p), p.h, p) }); },
    dokkaebi: () => { const x = fr[i]; montaFrase(x, arena, liga, n => julga(n, `<div class="linha"><div class="cresce">${htmlFrase(x.f)}<div class="trad">${esc(x.ft)}</div></div>${botaoSom(textoDe(x.f), "mini")}</div>`, textoDe(x.f))); },
    coelho: () => { const p = ps.filter(q => q.h.length < 5)[i] || ps[i]; montaPalavra(p, arena, liga, (n, _, extra) => julga(n, (extra || "") + fichaP(p), p.h, p)); },
    imugi: () => { const p = dific[i % dific.length], k = 2 + Math.floor(i / 2); i % 2 ? escolha(`<p class="suave">${L("Como se diz em coreano?", "How do you say it in Korean?")}</p><p class="sentido grandao">${esc(p.pt)}</p>`, [p, ...distratores(p, k)].map(q => ({ r: koBtn(q.h), ok: q === p })), fichaP(p), p.h, p, true) : sentido(p, k); },
    tigre: () => { const p = ps[i], s = Math.max(11, 17 - i * .6); sentido(p); $(".arena").style.setProperty("--s", s + "s"); $(".arena").classList.add("corre"); relogio = setTimeout(() => $("#nsei")?.click(), s * 1000); },
    gumiho: () => { const l = ps.filter(q => q.h.length > 1 && !precisaLeitura(q.h)), p = (l.length > total ? l : ps)[i]; escolha(`<p class="suave">${L("Qual está escrita certo?", "Which one is spelled right?")}</p><p class="sentido grandao">${esc(p.pt)}</p>${temSom(p.h) ? botaoSom(p.h) : ""}`, [{ r: koBtn(p.h), ok: true }, ...disfarces(p.h).map(h => ({ r: koBtn(h) }))], fichaP(p), p.h, p, true); },
    pulgasari: () => { const g = ps.slice(i * 5, i * 5 + 5).filter((p, k, a) => a.findIndex(q => q.pt.split(/[;,]/)[0] === p.pt.split(/[;,]/)[0]) === k); quadroPares(g, arena, liga, erros => julga(erros > 1 ? 1 : 3, `<p>${erros ? pl(erros, L("troca", "mix-up"), L("trocas", "mix-ups")) : L("Sem nenhuma troca!", "Not a single mix-up!")}${erros > 1 ? L(". Mais de uma custa uma chance.", ". More than one costs a chance.") : ""}</p>`, "")); },
    corvo: () => { const p = ps.filter(q => q.h.length < 6)[Math.floor(i / 3)] || ps[i], k = i % 3; if (k === 0) sentido(p); else if (k === 1) { const som = temSom(p.h); escolha(`<p class="suave">${som ? L("Qual você ouviu?", "Which did you hear?") : L("Qual destas é?", "Which of these is it?")}</p>${som ? botaoSom(p.h, "grande") : `<p class="sentido grandao">${esc(p.pt)}</p>`}`, [p, ...distratores(p)].map(q => ({ r: koBtn(q.h), ok: q === p })), fichaP(p), p.h, p, true); if (som) toca(p.h); } else montaPalavra(p, arena, liga, (n, _, extra) => julga(n, (extra || "") + fichaP(p), p.h, p)); },
    ryong: () => { const x = fr[i], t = textoDe(x.f), som = temSom(t), outras = fr.filter(q => q.ft !== x.ft).slice(-8), o = embaralha(outras).slice(0, 2); escolha(`<p class="suave">${som ? L("O que o dragão disse?", "What did the dragon say?") : L("O que a frase diz?", "What does the sentence say?")}</p>${som ? `${botaoSom(t, "grande")}<div style="margin-top:10px">${botaoLento(t)}</div>` : htmlFrase(x.f, { meio: true })}`, [{ r: esc(x.ft), ok: true }, ...o.map(q => ({ r: esc(q.ft) }))], `${htmlFrase(x.f)}<div class="trad">${esc(x.ft)}</div>`, t); if (som) toca(t); },
    eoduksini: () => sentido(ps[i], 3, "some"),
    geobugi: () => { const p = ps.filter(q => q.f.length > 1)[i], x = melhorFrase(p), nela = new Set(x.f.map(t => t[1])); escolha(`<p class="suave">${L("Qual palavra falta?", "Which word is missing?")}</p>${htmlFrase(x.f, { buraco: p.h, meio: true })}<p class="sentido">${esc(x.ft)}</p>`, [p, ...distratores(p, 3, q => !nela.has(q.h))].map(q => ({ r: koBtn(q.h), ok: q === p })), `${htmlFrase(x.f, { alvo: p.h })}<div class="trad">${esc(x.ft)}</div>`, textoDe(x.f), p, true); },
    ineo: () => JOGO[["haetae", "coelho", "ryong", "gumiho", "geobugi", "dokkaebi", "imugi", "eoduksini", "coelho", "ryong"][i]](),
  };
  function passo() {
    paraSom();
    if (vidas <= 0) return perde();
    if (i >= total) return ganha();
    JOGO[id]();
  }
  function ganha() {
    const antes = S.bichos[id], est = vidas, nova = !antes?.n;
    S.bichos[id] = { n: (antes?.n || 0) + 1, est: Math.max(antes?.est || 0, est), ult: Date.now() };
    viraDia(); S.dia.jogo++; marcaFase(1); if (naEstrada && lugar().no === FOLGA - 1 && lugar().cidade.b === id) { marcaFase(2); S.dia.fases++; }
    const selo = selaDia(), l = lugar(); salva();
    desenha(`<div class="chegada"><div class="retrato vence">${bicho(id)}</div><div class="grande-e">${estrelas(est)}</div><h1>${nova ? L(`${f.n} agora viaja com você!`, `${f.n} now travels with you!`) : L("Venceu de novo!", "Won again!")}</h1><p class="nome-ko" lang="ko">${f.h}</p><p>${f.o}</p>${selo ? `<div class="linha selo-novo">${carimbo()}<b>${L("Missões do dia completas!", "Today's missions complete!")}</b></div>` : ""}${naEstrada ? `<p class="suave">${L("Próxima cidade", "Next city")}: <span lang="ko">${l.cidade.h}</span> ${l.cidade.nome}</p>` : ""}</div>
      <button class="prim" id="ok">${naEstrada ? L("Seguir para a próxima cidade", "On to the next city") : L("Voltar às criaturas", "Back to creatures")}</button>`, true);
    SONS.festa(); festa(40); $("#ok").onclick = sai; if (CONTA.id) sincroniza();
  }
  function perde() {
    salva();
    desenha(`<div class="chegada"><div class="retrato">${bicho(id)}</div><h1>${L("Desta vez ela ganhou.", "It won this time.")}</h1><p class="suave">${L("O que você errou volta nas próximas fases, então a revanche já começa mais fácil.", "What you missed comes back in the next stages, so the rematch is already easier.")}</p></div><button class="prim" id="denovo">${L("Tentar de novo", "Try again")}</button><button class="largo" id="treina">${L("Treinar com uma fase", "Practise with a stage")}</button><button class="link largo" id="ok">${L("Sair", "Leave")}</button>`, true);
    $("#denovo").onclick = () => desafio(id, naEstrada); $("#treina").onclick = () => fase(true); $("#ok").onclick = sai;
  }
  desenha(`<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><span class="cresce"></span></div><div class="chegada"><div class="retrato entra">${bicho(id)}</div><h1>${f.n} <span class="suave" lang="ko">${f.h}</span></h1><p>${f.o}</p><p class="dica">${f.d} ${L("Você tem 3 chances.", "You have 3 chances.")}</p></div><button class="prim" id="ok">${L("Começar", "Start")}</button>`, true);
  liga(); toca(f.h); $("#ok").onclick = () => { viraDia(); passo(); };
}

/* ---------- minijogos ---------- */
function telaJogos() {
  const am = amigos(), r = k => S.jogos[k]?.rec, c = (id, arte, t, s, rec) => `<button class="cartao jogo-c" data-j="${id}"><span class="jogo-a">${arte}</span><span class="cresce"><b>${t}</b><br><span class="peq suave">${s}</span>${rec ? `<br><span class="peq recorde">${L("Recorde", "Best")}: ${rec}</span>` : ""}</span></button>`;
  desenha(`<h1>${L("Jogar", "Play")}</h1><p class="suave">${L("Partidas de um minuto com as palavras que você já viu.", "One-minute games with words you have already seen.")}</p><div class="jogos">
    ${c("lanternas", achado("deungbul"), L("Lanternas no céu", "Sky lanterns"), L("Toque na lanterna certa antes que ela suma.", "Tap the right lantern before it drifts away."), r("lanternas") && pl(r("lanternas"), L("lanterna", "lantern"), L("lanternas", "lanterns")))}
    ${c("memoria", achado("tal"), L("Máscaras iguais", "Matching masks"), L("Jogo da memória: coreano e sentido.", "Memory game: Korean and meaning."), r("memoria") && pl(-r("memoria"), L("jogada", "move"), L("jogadas", "moves")))}</div>
    <h2>${L("Revanche com as criaturas", "Creature rematches")}</h2>${am.length ? `<div class="album">${am.map(b => `<button class="carta-b" data-b="${b}">${bicho(b)}<b>${FICHA[b].n}</b>${estrelas(S.bichos[b].est)}</button>`).join("")}</div>` : `<p class="suave">${L("Cada criatura que virar sua amiga aparece aqui com o jogo dela.", "Every creature you befriend shows up here with its own game.")}</p>`}`);
  tela.onclick = e => { const j = e.target.closest("[data-j]"), b = e.target.closest("[data-b]"); if (j) ({ lanternas, memoria })[j.dataset.j](); if (b) telaBicho(b.dataset.b, "jogos"); };
}
function fimDeJogo(k, valor, titulo, corpo, denovo) {
  const antes = S.jogos[k]?.rec, novo = antes === undefined || valor > antes;
  S.jogos[k] = { rec: novo ? valor : antes, n: (S.jogos[k]?.n || 0) + 1, ult: Date.now() };
  viraDia(); S.dia.jogo++; S.hist[hoje()] ||= [0, 0]; const selo = selaDia(); salva();
  desenha(`<div class="chegada"><h1>${titulo}</h1>${novo && antes !== undefined ? `<p class="combo" style="--c:8">${L("Novo recorde!", "New record!")}</p>` : ""}${selo ? `<div class="linha selo-novo">${carimbo()}<b>${L("Missões do dia completas!", "Today's missions complete!")}</b></div>` : ""}${corpo}</div><button class="prim" id="mais">${L("Jogar de novo", "Play again")}</button><button class="link largo" id="ok">${L("Voltar", "Back")}</button>`, true);
  SONS.festa(); if (novo) festa(); $("#mais").onclick = denovo; $("#ok").onclick = () => vai("jogos");
}
// Lanternas que sobem no céu da noite. Uma só tem a palavra pedida. 60 segundos, com pausa ao errar.
function lanternas() {
  const ps = baralho(24).filter(p => p.h.length < 6), erradas = new Set(); let alvo = null, k = 0, pontos = 0, resta = 60, rodando = true, ult = 0, vivo = true, ls = [];
  desenha(`<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><div class="barra"><i id="tempo-l" style="width:100%"></i></div><b id="pts">0</b></div><p class="alvo-l" aria-live="polite"></p><div class="ceu-l"></div>`, true);
  const ceu = $(".ceu-l"), sai = () => { vivo = false; vai("jogos"); };
  $(".fechar").onclick = sai;
  const rodada = () => {
    alvo = ps[k++ % ps.length]; const quais = embaralha([alvo, ...distratores(alvo, 3, q => q.h.length < 6)]);
    $(".alvo-l").textContent = alvo.pt; ceu.innerHTML = "";
    const larg = ceu.clientWidth, alt = ceu.clientHeight;
    ls = quais.map((p, n) => { const b = document.createElement("button"); b.className = "lanterna"; b.lang = "ko"; b.textContent = p.h; ceu.append(b); const w = larg / 4; b.style.width = Math.min(w - 12, 108) + "px"; b.style.fontSize = Math.min(24, Math.max(11, (Math.min(w - 12, 108) - 16) / p.h.length)) + "px"; const l = { p, b, x: n * w + (w - Math.min(w - 12, 108)) / 2, y: alt + 10 + Math.random() * 90, v: (alt + 120) / (7.5 + Math.random() * 3 - Math.min(3, pontos * .12)) }; b.style.transform = `translate(${l.x}px,${l.y}px)`; b.onclick = () => toque(l); return l; });
  };
  const pausa = msg => {
    rodando = false; erradas.add(alvo); devolve(alvo); SONS.erro();
    const d = document.createElement("div"); d.className = "resultado mau pausa-l"; d.innerHTML = `<h3>${msg}</h3>${fichaP(alvo)}<button class="prim" id="seg">${L("Continuar", "Continue")}</button>`; ceu.append(d); $("#seg").focus({ preventScroll: true });
    $("#seg").onclick = () => { rodada(); rodando = true; };
  };
  const toque = l => { if (!rodando) return; if (l.p === alvo) { pontos++; SONS.certo(Math.min(pontos, 7)); toca(alvo.h); $("#pts").textContent = pontos; l.b.classList.add("acesa"); ls = ls.filter(x => x !== l); ls.forEach(x => x.b.classList.add("apaga")); rodando = false; setTimeout(() => { if (vivo) { rodada(); rodando = true; } }, 420); } else { l.b.classList.add("treme"); pausa(L("Não era essa.", "Not that one.")); } };
  rodada();
  requestAnimationFrame(function quadro(t) {
    if (!vivo || !ceu.isConnected) return;
    const dt = Math.min(.05, (t - (ult || t)) / 1000); ult = t;
    if (rodando) {
      resta -= dt; $("#tempo-l").style.width = Math.max(0, resta / 60 * 100) + "%";
      for (const l of ls) { l.y -= l.v * dt; l.b.style.transform = `translate(${l.x + Math.sin(l.y / 40) * 5}px,${l.y}px)`; }
      if (ls.find(l => l.p === alvo)?.y < -110) pausa(L("Ela foi embora.", "It drifted away."));
      if (resta <= 0) { vivo = false; return fimDeJogo("lanternas", pontos, `${pl(pontos, L("lanterna", "lantern"), L("lanternas", "lanterns"))}`, erradas.size ? `<section class="cartao"><p class="peq suave">${L("Para rever:", "To review:")}</p>${[...erradas].slice(0, 5).map(fichaP).join("")}</section>` : `<p>${L("Nenhuma escapou.", "None got away.")}</p>`, lanternas); }
    }
    requestAnimationFrame(quadro);
  });
}
function memoria() {
  const ps = baralho(12).filter((p, i, a) => p.pt.length < 34 && p.h.length < 7 && a.findIndex(q => parecidas(p, q)) === i).slice(0, 6), cs = embaralha(ps.flatMap(p => [{ p, k: 1 }, { p, k: 0 }])); let abertas = [], jogadas = 0, achou = 0;
  desenha(`<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><span class="cresce centro suave" id="jog">${L("Ache os 6 pares", "Find the 6 pairs")}</span><span style="width:44px"></span></div><div class="mesa">${cs.map((c, i) => `<button class="mascara" data-i="${i}" aria-label="${L("Carta", "Card")} ${i + 1}"><span class="frente">${achado("tal")}</span><span class="verso ${c.k ? "han" : ""}" ${c.k ? 'lang="ko"' : ""} style="${c.k && c.p.h.length > 3 ? "font-size:17px" : ""}">${esc(c.k ? c.p.h : c.p.pt.split(/[;,]/)[0])}</span></button>`).join("")}</div>`, true);
  $(".fechar").onclick = () => vai("jogos");
  $(".mesa").onclick = e => {
    const b = e.target.closest("[data-i]"); if (!b) return;
    if (abertas.length === 2) { const era = abertas.includes(b); abertas.forEach(x => x.classList.remove("virada", "erro")); abertas = []; if (era) return; } // o par errado só vira quando a pessoa toca de novo
    if (b.classList.contains("virada")) return;
    b.classList.add("virada"); abertas.push(b); const c = cs[+b.dataset.i]; if (c.k) toca(c.p.h); SONS.pega();
    if (abertas.length < 2) return;
    jogadas++; const [x, y] = abertas.map(z => cs[+z.dataset.i]); $("#jog").textContent = pl(jogadas, L("jogada", "move"), L("jogadas", "moves"));
    if (x.p === y.p) { abertas.forEach(z => z.classList.add("achada")); abertas = []; SONS.certo(++achou); if (achou === ps.length) setTimeout(() => fimDeJogo("memoria", -jogadas, L(`Todos os pares em ${jogadas} jogadas`, `All pairs in ${jogadas} moves`), `<section class="cartao">${ps.map(fichaP).join("")}</section>`, memoria), calmo() ? 100 : 700); } else abertas.forEach(z => z.classList.add("erro"));
  };
}
