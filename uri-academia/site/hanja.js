// Raízes hanja: lições, prática e revisão. Usa as funções de app.js e estudo.js.
const HJ = DADOS.hanja, RAIZ = DADOS.raizes, EMHJ = DADOS.emhanja, TODAS = HJ.flatMap(x => x.r), ROOT = new Map(TODAS.map(r => [r.c, r]));
const ehHanja = c => c in RAIZ, sentidoRaiz = c => RAIZ[c][1];
const partesHanja = t => [...t].filter(ehHanja).map(c => `<span class="raiz"><b class="han" lang="ko">${c}</b> ${RAIZ[c][0]} <span class="suave">${esc(sentidoRaiz(c))}</span></span>`).join(`<span class="suave"> + </span>`);
const caraHanja = c => `<div class="gigante hanja" lang="ko">${c}</div>`;
const devidasHanja = () => vencidas(S.hanja, TODAS.map(r => r.c)).map(c => ROOT.get(c));

function telaHanja() {
  const vistasH = TODAS.filter(r => S.hanja[r.c]).length, dev = devidasHanja(), conhecidas = P.filter(p => carta(p.h)).length;
  desenha(`${volta("palavras", L("Raízes hanja", "Hanja roots"))}
    <p>${L(`Para quem já tem vocabulário. Cada raiz chinesa é uma sílaba com sentido próprio. Com ${TODAS.length} delas, você passa a deduzir palavras que nunca estudou.`, `For those who already have some vocabulary. Each Chinese root is a syllable with its own meaning. With ${TODAS.length} of them, you can work out words you have never studied.`)}</p>
    <p class="peq suave">${L("Na RPDC escreve-se só em hangul. O hanja é matéria da escola, para entender as palavras por dentro. Você não precisa desenhar os caracteres, só reconhecer o som e o sentido.", "In the DPRK, everything is written in hangul only. Hanja is a school subject, for understanding words from the inside. You don't need to draw the characters, only recognise their sound and meaning.")}</p>
    ${conhecidas < 500 && !vistasH ? `<p class="dica">${L(`Rende mais a partir de umas 500 palavras. Você tem ${conhecidas}. Pode olhar à vontade, mas o vocabulário básico vem antes.`, `Works best from about 500 words. You have ${conhecidas}. Feel free to look, but basic vocabulary comes first.`)}</p>` : ""}
    ${dev.length ? `<button class="prim" id="rev">${L("Revisar", "Review")} ${pl(dev.length, L("raiz", "root"), L("raízes", "roots"))}</button>` : ""}
    <p class="peq suave">${L(`${vistasH} de ${TODAS.length} raízes vistas`, `${vistasH} of ${TODAS.length} roots seen`)}</p>
    <ul class="lista">${HJ.map((x, i) => { const v = x.r.filter(r => S.hanja[r.c]).length; return `<li><button class="item" data-h="${i}"><span class="suave peq" style="min-width:24px">${i + 1}</span><span class="cresce">${esc(x.t)}<br><span class="han suave" lang="ko" style="font-size:18px">${x.r.map(r => r.c).join(" ")}</span></span><span class="pct suave peq">${v}/${x.r.length}</span></button></li>`; }).join("")}</ul>
    <p class="peq suave">${L("Os sons e os nomes das raízes seguem os livros de hanja", "The sounds and names of the roots follow the DPRK secondary-school hanja textbooks")} (<span lang="ko">한문</span>)${L(" do ensino médio da RPDC. As explicações são nossas e ainda não foram revisadas por um professor.", ". The explanations are our own and have not yet been reviewed by a teacher.")}</p>`);
  if ($("#rev")) $("#rev").onclick = () => treinaHanja(dev.slice(0, 15), [], telaHanja);
  tela.onclick = e => { const b = e.target.closest("[data-h]"); if (b) abreHanja(+b.dataset.h); };
}
function treinaHanja(rs, q, sai) {
  praticaHanja(rs, q, f => barra(f), () => { $(".fechar").onclick = sai; }, (ok, n) => { sai(); avisa(L(`${ok} de ${n} certas`, `${ok} of ${n} correct`)); });
}
function abreHanja(i) {
  const x = HJ[i];
  desenha(`<button class="fechar" aria-label="${L("Voltar", "Back")}" id="volta">‹</button><div class="texto"><h1>${esc(x.t)}</h1><p>${esc(x.i)}</p>
    ${x.r.map(r => `<section class="cartao"><div class="linha"><span class="han hanja" lang="ko" style="font-size:52px">${r.c}</span><div class="cresce"><b class="han" lang="ko">${esc(r.k)}</b><div>${esc(r.pt)}</div></div><span class="ponto ${grau(S.hanja[r.c])}" role="img" aria-label="${NOME[grau(S.hanja[r.c])]}"></span></div>
      <ul class="lista">${r.w.map(w => `<li><button class="item" data-pal="${esc(w)}"><span class="cresce"><span class="han" lang="ko">${esc(w)}</span> <span class="han suave" lang="ko" style="font-size:17px">${esc(EMHJ[w])}</span><br><span class="peq">${esc(MAPA.get(w)?.pt || DADOS.apoio[w] || "")}</span></span></button></li>`).join("")}</ul></section>`).join("")}
    <button class="prim" id="pra">${L("Praticar esta lição", "Practise this lesson")}</button></div>`);
  $("#volta").onclick = telaHanja;
  $("#pra").onclick = () => treinaHanja(x.r, x.q, () => abreHanja(i));
}
// Três tipos de pergunta, do reconhecimento à dedução. Acertar a palavra pela raiz vale mais do que decorar o desenho.
function praticaHanja(rs, qs, topo, liga, fim) {
  const ptDe = w => MAPA.get(w)?.pt || DADOS.apoio[w], palavras = Object.keys(EMHJ).filter(ptDe);
  const fila = [...embaralha(rs).map((r, k) => ({ r, t: k % 2 ? "sentido" : "onde" })), ...embaralha(rs).slice(0, 6).map(r => ({ r, t: "soma" })), ...embaralha(qs).map(q => ({ q, t: "deduz" }))], notas = new Map(rs.map(r => [r, 3])), total = fila.length;
  let ok = 0, n = 0;
  const han = s => `<span class="han" lang="ko">${esc(s)}</span>`;
  const passo = () => {
    paraSom();
    const it = fila.shift();
    if (!it) { for (const [r, nt] of notas) S.hanja[r.c] = FSRS.revisar(S.hanja[r.c] || null, nt, Date.now()); salva(); return fim(ok, n); }
    const r = it.r, frente = () => topo(1 - (fila.length + 1) / total);
    const fecha = (certo, corpo, som) => {
      registra(certo ? 3 : 1, it.repete); n++;
      if (certo) ok++; else { if (r) notas.set(r, 1); if (!it.repete) fila.splice(Math.min(3, fila.length), 0, { ...it, repete: true }); }
      mostra(certo ? 3 : 1, "", corpo, som, passo);
    };
    const ficha = (w, t = EMHJ[w]) => `<div class="linha"><div class="cresce"><span class="han" lang="ko" style="font-size:28px">${esc(w)}</span> <span class="han suave" lang="ko">${esc(t)}</span><div>${esc(ptDe(w) || it.q?.pt || "")}</div></div>${botaoSom(w, "mini")}</div><p>${partesHanja(t)}</p>`;
    const usa = r && sorteia(r.w);
    if (it.t === "sentido") {
      const outras = embaralha(TODAS.filter(x => x !== r && x.pt !== r.pt)).slice(0, 3);
      return pergunta({ topo: frente, liga, html: `<p class="suave">${L("O que quer dizer esta raiz?", "What does this root mean?")}</p>${caraHanja(r.c)}<p class="sentido">${r.s}, ${L("como em", "as in")} ${han(usa)}</p>`, ops: embaralha([r, ...outras]).map(x => ({ r: esc(x.pt), ok: x === r })), responde: c => fecha(c, ficha(usa), usa) });
    }
    if (it.t === "onde") {
      // Primeiro palavras com a mesma sílaba e outra raiz: é aí que o hanja ajuda de verdade.
      const sem = embaralha(palavras.filter(w => !EMHJ[w].includes(r.c) && w !== usa)), gemeas = sem.filter(w => w.includes(r.s)), outras = [...gemeas, ...sem.filter(w => !gemeas.includes(w))].slice(0, 3);
      return pergunta({ topo: frente, liga, duas: true, html: `<p class="suave">${L("Em qual palavra entra esta raiz?", "Which word contains this root?")}</p>${caraHanja(r.c)}<p class="sentido">${r.s}: ${esc(r.pt)}</p>`, ops: embaralha([usa, ...outras]).map(w => ({ r: `${han(w)}<br><span class="peq suave">${esc(ptDe(w))}</span>`, ok: w === usa })),
        responde: c => fecha(c, `${ficha(usa)}${gemeas.length ? `<p class="peq suave">${L("Mesmo som, outra raiz:", "Same sound, different root:")} ${outras.filter(w => gemeas.includes(w)).map(w => `${han(w)} ${esc(EMHJ[w])}`).join(", ")}</p>` : ""}`, usa) });
    }
    const w = it.t === "soma" ? usa : it.q.h, t = it.t === "soma" ? EMHJ[w] : it.q.c, certo = it.t === "soma" ? ptDe(w) : semDica(it.q.pt);
    const fonte = it.t === "soma" ? embaralha(palavras.filter(x => x !== w && ptDe(x) !== certo && !parecidas({ pt: ptDe(x) }, { pt: certo }))).sort((a, b) => [...EMHJ[b]].some(c => t.includes(c)) - [...EMHJ[a]].some(c => t.includes(c))).map(ptDe) : embaralha(HJ.flatMap(x => x.q).filter(x => x !== it.q)).map(x => semDica(x.pt));
    pergunta({ topo: frente, liga, html: `<p class="suave">${it.t === "soma" ? L("Some as raízes. O que a palavra significa?", "Add up the roots. What does the word mean?") : L("Palavra nova! Deduza pelas raízes:", "New word! Work it out from the roots:")}</p><div class="gigante ${w.length > 4 ? "longo" : ""}" lang="ko">${esc(w)}</div><p>${partesHanja(t)}</p>`, ops: embaralha([{ r: esc(certo), ok: true }, ...fonte.slice(0, 3).map(x => ({ r: esc(x) }))]), responde: c => fecha(c, ficha(w, t), w) });
  };
  passo();
}
