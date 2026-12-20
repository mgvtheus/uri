// Estudo por música. O vídeo toca no player do YouTube; aqui ficam só contagens de palavras e lições, nunca a letra.
// Ordem: palavras antes, ouvir procurando por elas, cantar, lembrar. Depois a música volta espaçada, como tudo no portal.
const CANAL = DADOS.canal.map((m, i) => ({ ...m, i, id: "m:" + m.v }));
const ESPERA = [1, 4, 10, 25, 60]; // dias até ouvir de novo
const ouvida = m => S.lidos[m.id], vezes = n => pl(n, "vez", "vezes");
const pctMusica = m => Object.entries(m.w).reduce((a, [l, n]) => a + (conhece(l) ? n : 0), 0) / m.n;
const ordenaCanal = () => CANAL.map(m => [m, pctMusica(m)]).sort((a, b) => b[1] - a[1]);
const doCurso = m => Object.keys(m.w).map(l => MAPA.get(l)).filter(Boolean).sort((a, b) => m.w[b.h] - m.w[a.h] || a.i - b.i);
const tempoDe = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
// Para o plano do dia: primeiro a que está na hora de voltar; depois a nova mais fácil, no máximo uma por dia.
function musicaDoDia() {
  if (!navigator.onLine) return null;
  const f = fimDoDia(), volta = CANAL.filter(m => ouvida(m)?.vence < f).sort((a, b) => ouvida(a).vence - ouvida(b).vence)[0];
  if (volta) return { m: volta, volta: true };
  if (CANAL.some(m => ouvida(m) && hoje(ouvida(m).ult) === hoje())) return null;
  const x = ordenaCanal().find(([m]) => !ouvida(m));
  return x && x[1] >= .4 ? { m: x[0], volta: false } : null;
}
function listaCanal() {
  const l = ordenaCanal();
  return `<h2>Do canal Songs from the DPRK</h2><p class="suave peq">${l.length} canções, das mais fáceis para você às mais difíceis. A porcentagem é quanto das palavras cantadas você já viu. São canções oficiais, quase todas políticas ou militares; aqui servem como material de língua.</p>
    <ul class="lista">${l.map(([m, p]) => `<li><button class="item" data-c="${m.i}"><span class="cresce"><b lang="ko">${esc(m.t)}</b><br><span class="peq suave">${esc(m.pt)} · ${tempoDe(m.d)}${ouvida(m) ? ` · ouvida ${vezes(ouvida(m).n)}` : ""}</span></span>${pct(p)}</button></li>`).join("")}</ul>`;
}
// Metade das fichas é da música e já foi vista, se possível; o resto não aparece nela.
function fichasDe(m) {
  const dela = doCurso(m).sort((a, b) => (b.h.length > 1) - (a.h.length > 1)), vistasNela = dela.filter(p => carta(p.h)), sim = [...vistasNela, ...dela.filter(p => !carta(p.h))].slice(0, 6);
  const nao = embaralha(P.filter(p => !(p.h in m.w) && "snva".includes(p.c) && p.h.length > 1 && (carta(p.h) || p.i < 120) && !sim.some(q => parecidas(p, q)))).slice(0, 4);
  return embaralha([...sim.map(p => ({ p, ok: true })), ...nao.map(p => ({ p }))]);
}
function abreCanal(m, fim, sai = fim) {
  const fichas = fichasDe(m), chaves = doCurso(m).filter(p => !carta(p.h)).slice(0, 6), sabidas = doCurso(m).filter(p => carta(p.h)).slice(0, 10), ja = ouvida(m);
  const quadro = v => `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?rel=0&playsinline=1&autoplay=1" title="${esc(m.t)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const refaz = () => abreCanal(m, fim, sai);
  const treina = pl => sessao({ lrev: [], grev: [], fala: [], rev: [], novas: 0, ...pl, sai: refaz });
  desenha(`<div class="linha"><button class="fechar" aria-label="Voltar" id="volta">‹</button><div class="cresce"><h1 style="margin:0" lang="ko">${esc(m.t)}</h1><p class="suave" style="margin:0">${esc(m.pt)}</p></div></div>
    <div class="musica"><div class="fixo"><div class="video"><button id="toca">▶ Tocar o vídeo (${tempoDe(m.d)})</button></div>
      <div class="linha quebra">${m.i_ ? `<button id="inst">Versão instrumental</button>` : ""}${link(`https://www.youtube.com/watch?v=${m.v}`, "Abrir no YouTube, com a letra", "botao")}</div>
      <p class="peq suave">A letra em coreano está na descrição do vídeo, no YouTube. Não a copiamos aqui por causa dos direitos autorais. Ao tocar, o YouTube recebe dados da sua visita.</p></div>
    <div class="passos">
      <section class="cartao"><h2>Antes de ouvir</h2>${chaves.length ? `<p class="suave">Palavras frequentes nesta música que você ainda não viu. Toque para conferir.</p><div class="fichas">${chaves.map(p => `<button data-pal="${esc(p.h)}" lang="ko">${esc(p.h)}</button>`).join("")}</div><button class="largo" id="aprende">Aprender ${chaves.length > 1 ? `estas ${chaves.length}` : "esta"}</button>` : `<p class="suave">Você já viu todas as palavras do curso que aparecem aqui.</p>`}</section>
      <section class="cartao"><h2>Ouça e marque</h2><p class="suave">Toque nas palavras que você ouvir. Algumas não estão na música.</p><div class="fichas" id="fichas">${fichas.map((x, i) => `<button data-f="${i}" aria-pressed="false" lang="ko">${esc(x.p.h)}</button>`).join("")}</div><div id="res"><button class="largo" id="conf" disabled>Conferir</button></div></section>
      <section class="cartao"><h2>Cante junto</h2><p class="suave">Na segunda vez, acompanhe a letra no YouTube e cante.${m.i_ ? " Na terceira, tente com a versão instrumental." : " Na terceira, tente sem ler."} A repetição é boa parte do que faz a música ensinar.</p></section>
      ${m.g.length ? `<section class="cartao"><h2>Gramática desta música</h2><ul class="lista">${m.g.map(k => `<li><button class="item" data-g="${k}"><span class="cresce">${esc(G[k].t)}<br><span class="peq suave">${esc(G[k].s)}</span></span><span class="ponto ${grau(S.gram[G[k].id])}" role="img" aria-label="${NOME[grau(S.gram[G[k].id])]}"></span></button></li>`).join("")}</ul></section>` : ""}
      ${sabidas.length > 2 ? `<section class="cartao"><h2>Lembre</h2><p class="suave">Sem ouvir, tente lembrar ${sabidas.length} palavras desta música que você já viu.</p><button class="largo" id="lembra">Praticar</button></section>` : ""}
    </div></div>
    <button class="prim" id="feita">Concluir</button><p class="peq suave centro">${ja ? `Ouvida ${vezes(ja.n)}. ` : ""}Ao concluir, ela volta para você em alguns dias.</p>`);
  const toca_ = v => { paraSom(); $(".video").innerHTML = quadro(v); };
  $("#volta").onclick = sai;
  $("#toca").onclick = () => toca_(m.v);
  if ($("#inst")) $("#inst").onclick = () => toca_(m.i_);
  if ($("#aprende")) $("#aprende").onclick = () => treina({ lista: chaves });
  if ($("#lembra")) $("#lembra").onclick = () => treina({ rev: sabidas });
  $("#fichas").onclick = e => {
    const b = e.target.closest("[data-f]"); if (!b || !$("#conf")) return;
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
    $("#conf").disabled = !$("#fichas [aria-pressed=true]");
  };
  $("#conf").onclick = () => {
    const bs = [...tela.querySelectorAll("#fichas [data-f]")], marcou = bs.map(b => b.getAttribute("aria-pressed") === "true"), ok = fichas.filter((x, i) => marcou[i] === !!x.ok).length;
    bs.forEach((b, i) => { b.disabled = true; b.classList.add(fichas[i].ok ? "certa" : "fora"); if (marcou[i] && !fichas[i].ok) b.classList.add("errada"); });
    $("#res").innerHTML = `<p role="status"><b>${ok} de ${fichas.length}.</b> Em verde, as que estão na música: ${fichas.filter(x => x.ok).map(x => `<span lang="ko">${esc(x.p.h)}</span> (${esc(x.p.pt.split(/[,;]/)[0])}, ${vezes(m.w[x.p.h])})`).join(", ")}.</p><p class="peq suave">Ouça de novo procurando as que escaparam.</p>`;
  };
  tela.onclick = e => { const b = e.target.closest("[data-g]"); if (b) abreLicao(G[+b.dataset.g], refaz); };
  $("#feita").onclick = () => {
    const n = (ouvida(m)?.n || 0) + 1, dias = ESPERA[Math.min(n, ESPERA.length) - 1];
    S.lidos[m.id] = { ult: Date.now(), n, vence: Date.now() + dias * DIA };
    viraDia(); S.hist[hoje()] ||= [0, 0]; salva();
    avisa(`Esta música volta em ${pl(dias, "dia", "dias")}`); fim();
  };
}
