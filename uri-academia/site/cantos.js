// Minhas músicas: a pessoa cola a letra, e só a conta dela a vê (fica no progresso, protegido por regra no banco).
// O passo a passo segue o que a pesquisa sustenta: palavras antes, ouvir lendo, cantar, lembrar sem ler e voltar dias depois.
// Ludke et al. 2014 (cantar frases curtas fixou mais que falar); Pavia et al. 2019 (repetir a mesma música ajuda);
// Pavia 2023 (ouvir + ler + cantar, com lembrança no meio e dias de intervalo). Música com letra como fundo atrapalha, por isso não há trilha nas fases.
let FORMAS = null;
// Lema de uma palavra da letra: formas vistas nas frases do curso, depois partículas e raízes de verbos.
function lemaDe(w) {
  if (!FORMAS) { FORMAS = new Map(); for (const x of FRASES) for (const [f, l] of x.f) if (l && MAPA.has(l) && !FORMAS.has(f)) FORMAS.set(f, l); }
  if (MAPA.has(w)) return w; if (FORMAS.has(w)) return FORMAS.get(w);
  for (let i = w.length - 1; i > 0; i--) if (MAPA.has(w.slice(0, i)) && PARTICULAS[w.slice(i)] && "snp".includes(MAPA.get(w.slice(0, i)).c)) return w.slice(0, i);
  for (let i = w.length - 1; i > 1; i--) if (MAPA.get(w.slice(0, i) + "다")) return w.slice(0, i) + "다";
  return null;
}
const limpaP = w => w.replace(/[^가-힣]/g, "");
const linhaTk = t => t.trim().split(/\s+/).map(w => { const m = w.match(/^([^가-힣]*)([가-힣]*)(.*)$/), l = m[2] && lemaDe(m[2]); return [m[1] + m[2] || w, l || null, m[2] ? m[3] : ""]; });
const idVideo = u => (String(u).match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1] || "";
const meusCantos = () => Object.entries(S.cantos).filter(([, m]) => !m.fora).map(([id, m]) => ({ id, ...m }));
const guardaCanto = (id, x) => { S.cantos[id] = { ...S.cantos[id], ...x, ult: Date.now() }; salva(); };
const palavrasDe = m => { const c = {}; m.l.forEach(l => l[0].split(/\s+/).forEach(w => { const h = lemaDe(limpaP(w)); if (h) c[h] = (c[h] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a]).map(h => MAPA.get(h)); };

function telaCantos() {
  const l = meusCantos().sort((a, b) => (a.vence || 0) - (b.vence || 0)), f = fimDoDia();
  desenha(`<h1>${L("Músicas", "Songs")}</h1><p class="suave">${L("Cole a letra de uma música que você gosta e aprenda com ela: palavras antes, ouvir lendo, cantar e lembrar.", "Paste the lyrics of a song you like and learn from it: words first, listen while reading, sing, recall.")}</p>
    ${l.length ? `<div class="cancoes">${l.map(m => { const ps = palavrasDe(m), v = ps.filter(p => carta(p.h)).length; return `<button class="cartao cancao" data-c="${m.id}"><span class="disco" aria-hidden="true">${achado("buk")}</span><span class="cresce"><b>${esc(m.t)}</b><br><span class="peq suave">${ps.length ? L(`${v} de ${ps.length} palavras do curso já vistas`, `${v} of ${ps.length} course words seen`) : pl(m.l.length, L("verso", "line"), L("versos", "lines"))}</span>${m.vence && m.vence < f ? `<br><span class="peq recorde">${L("Hora de cantar de novo", "Time to sing it again")}</span>` : ""}</span></button>`; }).join("")}</div>` : ""}
    <button class="prim" id="nova">${L("Adicionar uma música", "Add a song")}</button><p class="peq suave">${CONTA.id ? L("As letras ficam só na sua conta. Ninguém mais as vê.", "Lyrics stay in your account only. No one else sees them.") : L("Sem conta, a letra fica só neste aparelho.", "Without an account, lyrics stay on this device only.")}</p>
    <h2>${L("Prontas para estudar", "Ready to study")}</h2><button class="atalho" id="canal"><span class="selo han" lang="ko" aria-hidden="true">곡</span><span class="cresce"><b>${L("Canções da RPDC", "Songs from the DPRK")}</b><br><span class="peq suave">${L("Tradicionais com letra comentada e as do canal no YouTube", "Annotated traditional songs and the YouTube channel")}</span></span><span aria-hidden="true" class="seta">›</span></button>
    <details class="cartao"><summary>${L("O que a pesquisa diz sobre música", "What research says about music")}</summary><ul class="pesquisa">
      <li><b>${L("Ajuda:", "Helps:")}</b> ${L("cantar frases curtas. Num estudo com 60 adultos, quem cantou lembrou mais do que quem só falou.", "singing short phrases. In a study of 60 adults, those who sang recalled more than those who only spoke.")}</li>
      <li><b>${L("Ajuda:", "Helps:")}</b> ${L("repetir a mesma música, em dias diferentes, ouvindo, lendo e cantando, com um momento de lembrar sem olhar.", "repeating the same song on different days, listening, reading and singing, with a moment of recall without looking.")}</li>
      <li><b>${L("Não basta:", "Not enough:")}</b> ${L("só deixar tocar. Música com letra ao fundo atrapalha a memória e a leitura, por isso as fases não têm trilha.", "just letting it play. Background music with lyrics hurts memory and reading, so stages have no soundtrack.")}</li>
      <li><b>${L("Limite:", "Limit:")}</b> ${L("muitos estudos são pequenos ou fracos. A música complementa as fases, não as substitui.", "many studies are small or weak. Songs complement the stages, they do not replace them.")}</li></ul>
      <p class="peq suave">${link("https://www.eurekalert.org/news-releases/713232", "Ludke, Ferreira & Overy, 2014")} · ${link("https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/incidental-vocabulary-learning-through-listening-to-songs/24418DF071558AE40C2D429B6868F8B9", "Pavia, Webb & Faez, 2019")} · ${link("https://ir.lib.uwo.ca/etd/9510", "Pavia, 2023")} · ${link("https://www.eurekalert.org/news-releases/941130", "Murphy Odo, 2021")} · ${link("https://ora.ox.ac.uk/objects/uuid:76786352-3b9c-4c89-a967-a454fd9635d9", "Hamilton et al., 2024")} · ${link("https://pmc.ncbi.nlm.nih.gov/articles/PMC10162369/", L("música de fundo, 2023", "background music, 2023"))}</p></details>`);
  $("#nova").onclick = () => editaCanto(); $("#canal").onclick = () => { parteLer = "musicas"; vai("ler"); };
  tela.onclick = e => { const b = e.target.closest("[data-c]"); if (b) abreCanto(b.dataset.c); };
}
function editaCanto(id) {
  const m = id ? S.cantos[id] : { t: "", y: "", l: [] };
  desenha(`${volta("cantos", id ? L("Editar música", "Edit song") : L("Nova música", "New song"))}<form class="cartao" id="fc"><label class="campo">${L("Título", "Title")}<input type="text" id="ct" maxlength="80" required value="${esc(m.t)}"></label><label class="campo">${L("Link do YouTube (opcional)", "YouTube link (optional)")}<input type="text" inputmode="url" id="cy" value="${m.y ? "https://youtu.be/" + esc(m.y) : ""}"></label>
    <label class="campo">${L("Letra em coreano, um verso por linha", "Korean lyrics, one line per verse")}<textarea id="cl" lang="ko" rows="9" maxlength="8000" required>${esc(m.l.map(x => x[0]).join("\n"))}</textarea></label><label class="campo">${L("Tradução (opcional), na mesma ordem", "Translation (optional), same order")}<textarea id="cp" rows="6" maxlength="9000">${esc(m.l.some(x => x[1]) ? m.l.map(x => x[1] || "").join("\n") : "")}</textarea></label>
    <p class="peq suave">${L("Só você vê esta letra. O portal não a publica nem a envia a outros alunos.", "Only you can see these lyrics. The portal never publishes them or sends them to other students.")}</p><p id="erro" role="alert" class="erro-t"></p><button class="prim">${L("Salvar", "Save")}</button>${id ? `<button type="button" class="link largo erro-t" id="tira">${L("Apagar esta música", "Delete this song")}</button>` : ""}</form>`);
  $("#fc").onsubmit = e => {
    e.preventDefault();
    const ko = $("#cl").value.split("\n").map(x => x.trim()).filter(Boolean), pt = $("#cp").value.split("\n").map(x => x.trim()).filter(Boolean), y = $("#cy").value.trim();
    if (!ko.some(x => /[가-힣]/.test(x))) return void ($("#erro").textContent = L("Cole a letra em coreano.", "Paste the lyrics in Korean."));
    if (y && !idVideo(y)) return void ($("#erro").textContent = L("Não reconheci esse link do YouTube.", "I don't recognise that YouTube link."));
    const k = id || "c" + Date.now().toString(36);
    guardaCanto(k, { t: $("#ct").value.trim(), y: idVideo(y), l: ko.map((x, i) => [x, pt[i] || ""]) });
    if (pt.length && pt.length !== ko.length) avisa(L(`Salvo. São ${ko.length} versos e ${pt.length} linhas de tradução: confira a ordem.`, `Saved. There are ${ko.length} verses and ${pt.length} translation lines: check the order.`));
    abreCanto(k);
  };
  if ($("#tira")) $("#tira").onclick = () => { if (confirm(L("Apagar esta música?", "Delete this song?"))) { S.cantos[id] = { fora: 1, ult: Date.now() }; salva(); vai("cantos"); } };
}
function abreCanto(id) {
  const m = { id, ...S.cantos[id] }, ps = palavrasDe(m), novas = ps.filter(p => !carta(p.h)).slice(0, 5), temTr = m.l.some(x => x[1]);
  desenha(`${volta("cantos", m.t)}<div class="musica"><div class="fixo">${m.y ? `<div class="video"><button id="toca">▶ ${L("Tocar o vídeo", "Play the video")}</button></div>` : `<p class="dica">${L("Sem link do YouTube. Toque a música em outro aplicativo ou acrescente o link em Editar.", "No YouTube link. Play the song in another app or add the link under Edit.")}</p>`}</div>
    <div class="passos"><section class="cartao"><h2>${L("Palavras antes", "Words first")}</h2>${novas.length ? `<div class="fichas">${novas.map(p => `<button data-pal="${esc(p.h)}" lang="ko">${esc(p.h)}</button>`).join("")}</div><button class="largo" id="aprende">${L(`Aprender ${novas.length > 1 ? "estas " + novas.length : "esta"}`, `Learn ${novas.length > 1 ? "these " + novas.length : "this one"}`)}</button>` : `<p class="suave">${ps.length ? L("Você já viu as palavras do curso que aparecem aqui.", "You have seen the course words that appear here.") : L("Nenhuma palavra do curso reconhecida nesta letra.", "No course words recognised in these lyrics.")}</p>`}</section>
    <section class="cartao"><h2>${L("Ouça lendo", "Listen while reading")}</h2><div class="linha quebra">${temTr ? `<button id="tr" aria-pressed="false">${L("Ver tradução", "Show translation")}</button>` : ""}<button id="edita">${L("Editar", "Edit")}</button></div><div class="letra">${m.l.map(l => `<div class="verso">${htmlFrase(linhaTk(l[0]))}<div class="trad" hidden>${esc(l[1])}</div></div>`).join("")}</div></section>
    <section class="cartao"><h2>${L("Cante", "Sing")}</h2><p class="suave">${L("Verso por verso. Na segunda passada, só o começo de cada palavra aparece.", "Line by line. The second time round, only the start of each word shows.")}</p><button class="largo" id="canta">${L("Cantar verso a verso", "Sing line by line")}</button></section>
    <section class="cartao"><h2>${L("Lembre", "Recall")}</h2><p class="suave">${L("Dois minutos: complete os versos sem olhar a letra.", "Two minutes: complete the lines without looking at the lyrics.")}</p><button class="prim" id="lembra">${L("Fase da música", "Song stage")}</button>${m.vence ? `<p class="peq suave">${L("Volta em", "Comes back on")} ${new Date(m.vence).toLocaleDateString(LOCAL)}. ${pl(m.n, L("vez", "time"), L("vezes", "times"))}.</p>` : ""}</section></div></div>`);
  const refaz = () => abreCanto(id);
  if ($("#toca")) $("#toca").onclick = () => { paraSom(); $(".video").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.y)}?rel=0&playsinline=1&autoplay=1" title="${esc(m.t)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; };
  if ($("#aprende")) $("#aprende").onclick = () => sessao({ lrev: [], grev: [], fala: [], rev: [], novas: 0, lista: novas, sai: refaz });
  if ($("#tr")) $("#tr").onclick = e => { const v = e.target.getAttribute("aria-pressed") !== "true"; e.target.setAttribute("aria-pressed", v); e.target.textContent = v ? L("Esconder tradução", "Hide translation") : L("Ver tradução", "Show translation"); tela.querySelectorAll(".trad").forEach(x => { x.hidden = !v; }); };
  $("#edita").onclick = () => editaCanto(id); $("#canta").onclick = () => cantaVersos(m, refaz); $("#lembra").onclick = () => faseCanto(m, refaz);
}
const unicos = m => m.l.filter((l, i, a) => /[가-힣]/.test(l[0]) && a.findIndex(x => x[0] === l[0]) === i);
function cantaVersos(m, sai) {
  const vs = unicos(m).slice(0, 12); let k = 0, volta_ = 0;
  const passo = () => {
    paraSom();
    if (k === vs.length) { if (volta_) { viraDia(); S.dia.canto++; S.hist[hoje()] ||= [0, 0]; salva(); avisa(L("Cantada duas vezes!", "Sung twice!")); return sai(); } volta_ = 1; k = 0; }
    const [ko, pt] = vs[k], mostra_ = volta_ ? ko.split(/\s+/).map(w => w[0] + w.slice(1).replace(/[가-힣]/g, "·")).join(" ") : ko;
    desenha(`${barra((volta_ * vs.length + k) / vs.length / 2)}<div class="pergunta"><p class="suave">${volta_ ? L("Agora de memória. Cante o verso inteiro", "Now from memory. Sing the whole line") : L("Cante em voz alta, no ritmo da música", "Sing it aloud, in the song's rhythm")}</p><p class="han verso-g" lang="ko">${esc(mostra_)}</p>${pt ? `<p class="sentido">${esc(pt)}</p>` : ""}<div class="linha" style="justify-content:center">${botaoSom(ko)}${botaoLento(ko)}</div>${volta_ ? `<button class="link" id="ve">${L("Espiar o verso", "Peek at the line")}</button>` : ""}</div><button class="prim" id="ok">${L("Cantei", "Sung")}</button>`, true);
    $(".fechar").onclick = sai; if ($("#ve")) $("#ve").onclick = () => { $(".verso-g").textContent = ko; $("#ve").remove(); };
    $("#ok").onclick = () => { k++; passo(); };
  };
  passo();
}
// Lembrar sem ler: lacunas, o verso seguinte e montar o verso. O que não couber na letra fica de fora.
function faseCanto(m, sai) {
  const vs = unicos(m), todas = [...new Set(vs.flatMap(l => l[0].split(/\s+/).map(limpaP)).filter(w => w.length > 1))], fila = [];
  const comLacuna = embaralha(vs.filter(l => l[0].split(/\s+/).map(limpaP).filter(w => w.length > 1).length && l[0].split(/\s+/).length > 1)).slice(0, 4), montaveis = embaralha(vs.filter(l => { const n = l[0].split(/\s+/).length; return n > 2 && n < 8; })).slice(0, 2);
  if (todas.length > 3) comLacuna.forEach(l => fila.push({ t: "lac", l }));
  montaveis.forEach((l, i) => fila.splice(1 + i * 2, 0, { t: "mon", l }));
  if (vs.length > 3) embaralha(vs.slice(0, -1)).slice(0, 2).forEach((l, i) => fila.splice(2 + i * 3, 0, { t: "seg", l }));
  if (!fila.length) return avisa(L("Esta letra é curta demais para a fase. Acrescente mais versos.", "These lyrics are too short for a stage. Add more lines."));
  let k = 0, ok = 0; combo = 0; FA.cat = "";
  const topo = () => estrada(k / fila.length), liga = () => { $(".fechar").onclick = sai; }, corpo = l => `<span class="han" lang="ko" style="font-size:23px">${esc(l[0])}</span><div class="trad">${esc(l[1])}</div>`;
  const responde = (n, l) => { k++; if (n > 1) ok++; registra(n); mostra(n, "", corpo(l), temSom(l[0]) ? l[0] : "", passo); };
  function passo() {
    paraSom();
    if (k === fila.length) {
      const n = (m.n || 0) + 1, dias = ESPERA[Math.min(n, ESPERA.length) - 1]; guardaCanto(m.id, { n, vence: Date.now() + dias * DIA });
      viraDia(); S.dia.canto++; S.dia.fases++; marcaFase(0); marcaFase(1); const selo = selaDia(); salva();
      desenha(`<div class="chegada"><div class="retrato vence">${achado("buk")}</div><div class="grande-e">${estrelas(ok / k >= .9 ? 3 : ok / k >= .7 ? 2 : 1)}</div><h1>${L(`${ok} de ${k} versos`, `${ok} of ${k} lines`)}</h1><p class="suave">${L(`A música volta em ${pl(dias, "dia", "dias")}.`, `The song comes back in ${pl(dias, "day", "days")}.`)}</p>${selo ? `<div class="linha selo-novo">${carimbo()}<b>${L("Missões do dia completas!", "Today's missions complete!")}</b></div>` : ""}</div><button class="prim" id="ok">${L("Voltar à música", "Back to the song")}</button>`, true);
      SONS.festa(); festa(); $("#ok").onclick = sai; return;
    }
    const { t, l } = fila[k];
    if (t === "mon") return montaFrase({ f: l[0].split(/\s+/).map(w => [w, null, ""]), ft: l[1] || L("Verso da música", "Line from the song") }, topo, liga, n => responde(n === 2 ? 1 : n, l));
    if (t === "seg") { const i = vs.indexOf(l), certo = vs[i + 1]; return pergunta({ topo, liga, html: `<p class="suave">${L("Que verso vem depois?", "Which line comes next?")}</p><p class="han verso-g" lang="ko">${esc(l[0])}</p>`, ops: embaralha([{ r: koBtn(certo[0]), ok: true }, ...embaralha(vs.filter(x => x !== l && x !== certo)).slice(0, 2).map(x => ({ r: koBtn(x[0]) }))]), responde: c => responde(c ? 3 : 1, certo) }); }
    const ws = l[0].split(/\s+/), i = sorteia(ws.map((w, j) => limpaP(w).length > 1 ? j : -1).filter(j => j >= 0)), alvo = limpaP(ws[i]);
    pergunta({ topo, liga, duas: true, html: `<p class="suave">${L("Complete o verso", "Complete the line")}</p><p class="han verso-g" lang="ko">${esc(ws.map((w, j) => j === i ? "＿＿" : w).join(" "))}</p>${l[1] ? `<p class="sentido">${esc(l[1])}</p>` : ""}`, ops: embaralha([{ r: koBtn(alvo), ok: true }, ...embaralha(todas.filter(w => w !== alvo && !l[0].includes(w))).slice(0, 3).map(w => ({ r: koBtn(w) }))]), responde: c => responde(c ? 3 : 1, l) });
  }
  passo();
}
