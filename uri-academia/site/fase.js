// Fase curta: uns 8 exercícios (cerca de 2 minutos), alternando reconhecer, ouvir, escrever e montar.
// O que entra é decidido pela repetição espaçada (fsrs.js); o tipo e a dificuldade, pelo que a pessoa acerta ou erra.

/* ---------- sons e reação ---------- */
let ctxSom = null;
// Notas de corda dedilhada na escala pentatônica, feitas na hora: nada para baixar.
function nota_(f, quando = 0, dur = .5, vol = .16) {
  if (S.cfg.efeitos === false) return;
  try {
    ctxSom ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctxSom.state === "suspended") ctxSom.resume();
    const t = ctxSom.currentTime + quando, o = ctxSom.createOscillator(), g = ctxSom.createGain(), q = ctxSom.createBiquadFilter();
    o.type = "triangle"; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); q.type = "lowpass"; q.frequency.value = 2400;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(q).connect(g).connect(ctxSom.destination); o.start(t); o.stop(t + dur + .05);
  } catch { /* aparelho sem áudio */ }
}
const PENTA = [294, 330, 392, 440, 494, 587, 659, 784, 880, 988];
const SONS = { certo: k => { nota_(PENTA[Math.min(k, 7)]); nota_(PENTA[Math.min(k, 7) + 2], .09); }, erro: () => nota_(147, 0, .35, .12), festa: () => [0, 2, 4, 5, 7, 9].forEach((k, i) => nota_(PENTA[k], i * .1, .7)), pega: () => nota_(587, 0, .12, .06) };
let combo = 0;
const FA = { cats: {}, ult: "", cat: "", humor: 0 };
// Chamado em toda resposta: som, combo e contagem para as missões.
function reage(n) {
  viraDia();
  if (n === 1) { combo = 0; FA.humor = -1; SONS.erro(); $(".anda")?.classList.add("tropeca"); }
  else {
    combo++; FA.humor = combo >= 4 ? 1 : 0; SONS.certo(combo); S.dia.combo = Math.max(S.dia.combo || 0, combo);
    if (FA.cat in { ouvir: 1, escrever: 1, montar: 1 }) S.dia[FA.cat] = (S.dia[FA.cat] || 0) + 1;
    $(".anda")?.classList.add("pula"); navigator.vibrate?.(12); salva();
  }
  FA.cat = "";
  return combo >= 3 ? `<span class="combo" style="--c:${Math.min(combo, 10)}">${combo} ${L("seguidas", "in a row")}</span>` : "";
}
function festa(k = 26) {
  if (calmo()) return;
  const d = document.createElement("div"); d.className = "petalas"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = [...Array(k)].map(() => `<i style="left:${Math.random() * 100}%;background:${sorteia(["#c43a2f", "#2b6a8f", "#e3ab3a", "#fbf3e2", "#e58e86"])};--x:${Math.round(Math.random() * 160 - 80)}px;--g:${Math.round(Math.random() * 720)}deg;animation-delay:${Math.random() * .5}s;animation-duration:${2 + Math.random() * 1.4}s"></i>`).join("");
  document.body.append(d); setTimeout(() => d.remove(), 4200);
}

/* ---------- tipos de exercício ---------- */
const CATS = { ler: "reconhecer", escolhe: "reconhecer", ouvir: "ouvir", ouvirfrase: "ouvir", silabas: "escrever", digitar: "escrever", ditado: "escrever", lacuna: "montar", montar: "montar" };
const NIVEIS = { 1: ["ler", "ouvir", "escolhe", "silabas"], 2: ["escolhe", "ouvir", "silabas", "lacuna", "montar", "digitar", "ouvirfrase"], 3: ["digitar", "ditado", "montar", "lacuna", "ouvirfrase", "escolhe"] };
function nivelDe(p, it) {
  const c = carta(p.h);
  if (it.etapa === 1) return 1;
  let k = !c || c.n < 2 || c.s < 1 || precisaLeitura(p.h) ? 1 : c.s < 9 ? 2 : 3;
  if (it.repete || FA.humor < 0) k--; else if (FA.humor > 0) k++;
  return Math.max(1, Math.min(precisaLeitura(p.h) ? 2 : 3, k));
}
function formaDaFase(p, it) {
  const fr = melhorFrase(p), n = fr.f.length, conh = pctConhecido(fr.f), k = nivelDe(p, it), lat = precisaLeitura(p.h);
  const serve = { ler: 1, escolhe: 1, ouvir: temSom(p.h), silabas: p.h.length < 7, digitar: !lat, ditado: !lat && temSom(p.h) && p.h.length > 1 && SOM.pronuncia(p.h) === p.h, lacuna: n > 1 && conh >= .6, montar: n > 2 && n < 8 && conh >= .75 && umaSo(fr), ouvirfrase: n > 1 && conh >= .8 && temSom(textoDe(fr.f)) };
  // A categoria menos usada nesta fase, nunca a mesma duas vezes seguidas quando há outra.
  const l = NIVEIS[k].filter(f => serve[f]).map(f => [f, (FA.cats[CATS[f]] || 0) * 10 + (CATS[f] === FA.ult ? 25 : 0) + Math.random() * 6]).sort((a, b) => a[1] - b[1]);
  const f = l.length ? l[0][0] : "ler";
  usaCat(CATS[f]);
  return [f, fr];
}
function usaCat(c) { FA.ult = FA.cat = c; FA.cats[c] = (FA.cats[c] || 0) + 1; }

// Monta a palavra batendo letra por letra (ou sílaba por sílaba, se for longa), com intrusas no meio.
function montaPalavra(p, topo, liga, fim) {
  const porLetra = p.h.length < 3, certas = porLetra ? SOM.letras(p.h) : [...p.h], posta = [];
  const outras = porLetra ? embaralha([..."ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎㅏㅓㅗㅜㅣㅡ"]) : embaralha(P.filter(q => q !== p).slice(0, 300).flatMap(q => [...q.h]));
  const pecas = embaralha([...certas, ...outras.filter(x => !certas.includes(x)).slice(0, certas.length > 6 ? 1 : 2)].map((t, i) => ({ t, i })));
  desenha(`${topo()}<div class="pergunta"><p class="suave">${porLetra ? L("Monte a palavra, letra por letra", "Build the word, letter by letter") : L("Monte a palavra, sílaba por sílaba", "Build the word, syllable by syllable")}</p><p class="sentido grandao">${esc(p.pt)}</p>${precisaLeitura(p.h) ? leituraSe(p.h) : ""}</div>
    <div class="montagem han visor" lang="ko" aria-live="polite"></div><div class="pecas batida" lang="ko"></div><div id="area"><div class="linha"><button id="apaga" aria-label="${L("Apagar", "Delete")}">⌫</button><button class="prim" id="conf" disabled>${L("Conferir", "Check")}</button></div><button class="link largo" id="nsei">${L("Não sei", "I don't know")}</button></div>`, true);
  liga();
  const texto = () => porLetra ? SOM.compoe(posta.map(x => x.t)) : posta.map(x => x.t).join("");
  const pinta = () => { $(".visor").textContent = texto(); $(".pecas").innerHTML = pecas.map(x => `<button type="button" class="peca" data-i="${x.i}" ${posta.includes(x) ? "disabled" : ""}>${x.t}</button>`).join(""); $("#conf").disabled = !posta.length; $("#apaga").disabled = !posta.length; };
  const bate = x => { if (!x || !$("#conf")) return; posta.push(x); SONS.pega(); pinta(); }, tira = () => { if ($("#conf")) { posta.pop(); pinta(); } };
  const confere = () => { const v = texto(); if (v) fim(v === p.h ? 3 : distancia(SOM.letras(v), SOM.letras(p.h)) === 1 ? 2 : 1, "", v === p.h ? "" : `<p>${L("Você montou", "You built")} <b lang="ko">${esc(v)}</b>.</p>`); };
  pinta();
  $(".pecas").onclick = e => { const b = e.target.closest("[data-i]"); if (b) bate(pecas.find(x => x.i === +b.dataset.i)); };
  $("#apaga").onclick = tira; $("#conf").onclick = confere; $("#nsei").onclick = () => fim(1, "");
  tecla = e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Backspace") { e.preventDefault(); tira(); } else if (e.key === "Enter" && e.target.tagName !== "BUTTON") confere();
    else if (porLetra) { const k = QWERTY[e.key] || QWERTY[e.key.toLowerCase()]; if (k) bate(pecas.find(x => x.t === k && !posta.includes(x))); }
  };
}

/* ---------- letras, uma a uma ---------- */
function mostraLetras(ls, g, topo, liga, fim) {
  desenha(`${topo()}<div class="pergunta esquerda"><p class="peq suave">${L("Letras novas", "New letters")} · ${esc(g.t)}</p>${ls.map(htmlLetra).join("")}<p class="peq suave">${L("Diga cada uma em voz alta.", "Say each one aloud.")}</p></div><button class="prim" id="ok">${L("Já disse", "Done")}</button>`, true);
  liga(); $("#ok").onclick = fim;
}
function exercLetra(it, topo, liga, fim) {
  const l = it.l, f = it.f === "ouvir" && !temSom(l.e) ? "letra" : it.f, deSom = f === "som";
  usaCat(f === "ouvir" ? "ouvir" : "reconhecer");
  pergunta({
    topo, liga, duas: !deSom,
    html: deSom ? `<p class="suave">${L("Que som tem?", "What sound does it make?")}</p><div class="gigante" lang="ko">${l.h}</div>` : f === "ouvir" ? `<p class="suave">${L("Qual letra você ouviu?", "Which letter did you hear?")}</p><div>${botaoSom(l.e, "grande")}</div>` : `<p class="suave">${L("Qual letra tem este som?", "Which letter has this sound?")}</p><p class="sentido grandao">${esc(l.s)}</p>`,
    ops: embaralha([l, ...outrasLetras(l, it.g || [], 3, x => f !== "ouvir" || !confunde(x.h, l.h))]).map(x => ({ r: deSom ? esc(x.s) : `<span class="han letrona" lang="ko">${x.h}</span>`, ok: x === l })),
    responde: ok => {
      registra(ok ? 3 : 1, it.repete);
      if (!it.repete && (it.vale || !ok)) S.letras[l.h] = FSRS.revisar(S.letras[l.h] || null, ok ? 3 : 1, Date.now());
      salva(); mostra(ok ? 3 : 1, "", htmlLetra(l), l.e, () => fim(ok));
    },
  });
  if (f === "ouvir") toca(l.e);
}
function licaoCurta(g, topo, liga, fim) {
  desenha(`${topo()}<div class="licao-c"><p class="peq suave">${L("Uma regra nova", "A new rule")}</p><h1>${esc(g.t)}</h1><p class="cartao centro"><b>${esc(g.s)}</b></p><p>${esc(g.i[0])}</p>${g.e.slice(0, 2).map(x => `<div class="fala"><div class="cresce">${htmlFrase(x.f)}<div class="trad">${esc(x.ft)}</div></div>${botaoSom(textoDe(x.f), "mini")}</div>`).join("")}${g.i.length > 1 ? `<details><summary>${L("Mais detalhes", "More detail")}</summary>${g.i.slice(1).map(t => `<p>${esc(t)}</p>`).join("")}</details>` : ""}</div><button class="prim" id="ok">${L("Experimentar", "Try it")}</button>`, true);
  liga(); $("#ok").onclick = fim;
}

/* ---------- o que entra na fase ---------- */
function montaFase() {
  viraDia();
  const agora = Date.now(), taxa = acertoRecente(), cansado = taxa !== null && taxa < .78, afiado = taxa !== null && taxa > .92, i = S.dia.fases;
  const lembra = p => FSRS.lembranca(carta(p.h), agora), vistas_ = P.filter(p => carta(p.h)).sort((a, b) => lembra(a) - lembra(b)), f = fimDoDia();
  const devidas = vistas_.filter(p => carta(p.h).vence < f), firmes = vistas_.filter(p => carta(p.h).vence >= f), treino = embaralha(firmes.slice(0, 14)).map(p => ({ t: "ex", p, leve: true }));
  const ex = [...devidas.map(p => ({ t: "ex", p })), ...treino], tira = n => ex.splice(0, n);
  const letrasDev = vencidas(S.letras, LETRAS.map(l => l.h)).map(h => LETRAS.find(l => l.h === h));
  const cota = Math.max(0, (S.cfg.novas || 14) - S.dia.novas), resta = P.length - vistas_.length;
  const grupo = GRUPOS.find(x => x.l.some(l => !S.letras[l.h])), gi = G.findIndex(g => !S.gram[g.id]);
  const gdev = vencidas(S.gram, G.map(g => g.id)).map(id => G.find(g => g.id === id))[0];
  // 1. Letras novas, três por vez, enquanto o alfabeto não estiver completo.
  if (grupo && S.dia.letras < 4 && i % 2 === 0) {
    const l = grupo.l.filter(x => !S.letras[x.h]).slice(0, 3), v = embaralha(l), [a, b] = tira(2);
    S.dia.letras++;
    return { fila: [a, { t: "letranova", l, g: grupo }, ...v.map(x => ({ t: "letra", l: x, g: grupo.l, f: "som", vale: true })), b, ...embaralha(l).map((x, k) => ({ t: "letra", l: x, g: grupo.l, f: k % 2 ? "letra" : "ouvir" })), ...tira(1)].filter(Boolean), novas: 0 };
  }
  // 2. Uma regra de gramática por dia, depois da primeira fase e quando já há palavras para entender os exemplos.
  if (gi >= 0 && i > 0 && !S.dia.gram && vistas_.length >= 6 + gi * 8 && devidas.length < 40) return { fila: [...tira(2), { t: "licao", g: G[gi] }, ...tira(3)], novas: 0 };
  // 3. Fase comum: revisões, uma ou duas letras, uma de gramática e palavras novas.
  const k = Math.min(cota, resta, devidas.length > 60 ? 0 : devidas.length > 25 || cansado ? 1 : afiado && devidas.length < 8 ? 3 : 2), novas = k ? escolheNovas(k) : [];
  const extras = [...letrasDev.slice(0, novas.length ? 1 : 2).map((l, j) => ({ t: "letra", l, f: j ? "som" : "ouvir", vale: true })), ...(gdev ? [{ t: "gram1", g: gdev }] : [])];
  const miolo = tira(Math.max(vistas_.length ? 2 : 0, 8 - novas.length * 2 - extras.length));
  const fila = []; let j = 0;
  if (miolo.length) fila.push(miolo.shift());
  novas.forEach(p => { fila.push({ t: "nova", p }); const m = extras.shift() || miolo.shift(); if (m) fila.push(m); fila.push({ t: "ex", p, etapa: 1 }); });
  const fim = novas.map(p => ({ t: "ex", p, etapa: 2 }));
  while (extras.length || miolo.length || fim.length) { const x = [extras, miolo, fim][j++ % 3].shift(); if (x) fila.push(x); }
  return { fila, novas: novas.length };
}

/* ---------- a fase ---------- */
const estrada = frac => `<div class="topo"><button class="fechar" aria-label="${L("Sair", "Exit")}">×</button><div class="estrada-p" role="progressbar" aria-label="${L("Progresso", "Progress")}" aria-valuenow="${Math.round(frac * 100)}"><i style="width:${frac * 100}%"></i><span class="anda" style="left:${frac * 100}%">${par()}</span></div></div>`;
const marcaFase = k => { const h = hoje(), x = S.fases[h] ||= [0, 0, 0]; x[k]++; };
function fase(treino = false) {
  const m = montaFase();
  if (!m.fila.length) { avisa(L("Tudo em dia. Que tal um minijogo?", "All caught up. How about a minigame?")); return vai("jogos"); }
  Object.assign(FA, { cats: {}, ult: "", cat: "", humor: 0 }); combo = 0;
  delete S.cfg.recado; marcaFase(0); salva();
  sessao({ lrev: [], grev: [], fala: [], rev: [], lista: [], fila: m.fila, quantasNovas: m.novas, topo: estrada, aoSair: () => vai("inicio"), fim: r => fimDaFase(r, treino) });
}
function sorteiaAchado() {
  const falta = Object.keys(ACHADOS).filter(k => !S.achados[k]), desde = Object.values(S.fases).reduce((a, x) => a + x[1], 0) - (S.cfg.achou || 0);
  if (!falta.length || !(desde >= 4 || desde >= 2 && Math.random() < .45)) return null;
  const k = sorteia(falta); S.achados[k] = { ult: Date.now() }; S.cfg.achou = Object.values(S.fases).reduce((a, x) => a + x[1], 0);
  return k;
}
function fimDaFase({ certos, total, novas }, treino) {
  viraDia(); paraSom();
  const antes = lugar(), pc = total ? certos / total : 1, est = pc >= .9 ? 3 : pc >= .7 ? 2 : 1;
  marcaFase(1); if (!treino && antes.no < FOLGA - 1) marcaFase(2);
  S.dia.fases++; if (total && certos === total) S.dia.perfeita = (S.dia.perfeita || 0) + 1;
  S.hist[hoje()] ||= [0, 0];
  const a = sorteiaAchado(), selo = selaDia(), l = lugar(), fera = l.no === FOLGA - 1; salva();
  desenha(`<div class="chegada"><div class="grande-e">${estrelas(est)}</div><h1>${est === 3 ? L("Que passo firme!", "Sure-footed!") : est === 2 ? L("Mais um trecho vencido!", "Another stretch done!") : L("Você seguiu em frente.", "You kept going.")}</h1>
    <p class="suave">${L(`${certos} de ${total} certas`, `${certos} of ${total} correct`)}${novas ? ` · ${pl(novas, L("palavra nova", "new word"), L("palavras novas", "new words"))}` : ""}</p>
    ${trilha(l.no, l.cidade)}<p class="peq suave"><span lang="ko">${l.cidade.h}</span> ${l.cidade.nome}</p>
    ${a ? `<section class="cartao achou">${achado(a)}<p><b>${L("Você achou algo na estrada!", "You found something on the road!")}</b><br><span lang="ko">${ACHADOS[a][0]}</span> · ${EN ? ACHADOS[a][2] : ACHADOS[a][1]}</p></section>` : ""}
    <section class="cartao">${selo ? `<div class="linha selo-novo">${carimbo()}<b>${L("Missões do dia completas!", "Today's missions complete!")}</b></div>` : ""}${htmlMissoes()}</section></div>
    <button class="prim" id="mais">${fera ? L(`Encontrar ${FICHA[l.cidade.b].n}`, `Meet ${FICHA[l.cidade.b].n}`) : L("Mais uma fase", "One more stage")}</button><button class="link largo" id="ok">${L("Parar por aqui", "Stop here")}</button>`, true);
  SONS.festa(); if (est === 3 || a || selo) festa();
  $("#mais").onclick = () => fera ? desafio(l.cidade.b, true) : fase();
  $("#ok").onclick = () => vai("inicio");
  if (CONTA.id) sincroniza();
}
