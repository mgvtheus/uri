// Cole no console do navegador com o portal aberto em localhost, ou carregue com <script>.
// Um aluno-robô estuda vários dias seguidos (o relógio é adiantado) e anota qualquer erro. Apaga o progresso local!
async function robo({ dias = 30, acerto = .9, min = 20, comVoz = true, nivel = false } = {}) {
  const erros = [], visto = {}, resumo = [], agora = Date.now.bind(Date); let passa = 0, certa = [], musicas = 0;
  const anota = e => { if (erros.length < 20) erros.push(String(e)); };
  addEventListener("error", e => anota(e.message + " linha " + e.lineno)); addEventListener("unhandledrejection", e => anota("P " + (e.reason && e.reason.stack)));
  Date.now = () => agora() + passa;
  const p0 = pergunta; pergunta = o => { certa = o.ops.map(x => !!x.ok); if (certa.filter(Boolean).length !== 1) anota("sem uma única certa"); if (new Set(o.ops.map(x => x.r)).size < o.ops.length) anota("opções iguais: " + o.ops.map(x => x.r)); p0(o); };
  if (comVoz) { vozes = [{ lang: "ko-KR" }]; toca = t => { if (!t) anota("som vazio"); pedido++; return Promise.resolve(); }; }
  const espera = ms => new Promise(r => setTimeout(r, ms)), q = s => tela.querySelector(s);
  async function joga() {
    for (let n = 0; n < 900; n++) {
      await espera(1);
      if (q("#feita")) { musicas++; q("#toca") || anota("música sem vídeo"); q("#fichas button").click(); q("#conf").click(); q("#feita").click(); continue; }
      if (!tela.classList.contains("cheia")) return;
      const t = (q(".pergunta .suave") || q(".pergunta b") || q("h1") || {}).textContent || "?", k = t.replace(/·.*/, "").slice(0, 34); visto[k] = (visto[k] || 0) + 1;
      if (/undefined|NaN|\[object/.test(tela.textContent)) anota("texto estranho: " + tela.textContent.slice(0, 120));
      for (const x of tela.querySelectorAll("button, p, .frase")) if (x.offsetWidth > innerWidth) { anota("largo: " + x.textContent.slice(0, 50)); break; }
      const sabe = Math.random() < acerto, seg = q("#seg");
      if (seg && !seg.hidden) { seg.click(); continue; }
      const ops = [...tela.querySelectorAll("[data-o]")];
      if (ops.some(b => !b.disabled)) { const i = q("#falas") ? 0 : sabe ? certa.indexOf(true) : Math.floor(Math.random() * ops.length); ops[i].click(); if (/Parte/.test(t)) await espera(360); continue; }
      if (q("#tec")) { const pt = q(".pergunta .sentido").textContent, p = P.find(x => x.pt === pt), alvo = sabe ? p.h : Math.random() < .5 ? grafiaSul(p.h) : "가나"; for (const l of SOM.letras(alvo)) { const b = () => q(`[data-k="${l}"]`); if (!b()) q('[data-k="alto"]').click(); if (!b()) { anota("sem tecla " + l); break; } b().click(); } if (SOM.compoe(SOM.letras(p.h)) !== p.h) anota("não se digita " + p.h); q("#area .prim").click(); if (q("#nsei")) q("#nsei").click(); if (sabe && q(".resultado.mau")) anota("certa virou errada " + p.h); continue; }
      if (q("#conf")) { while (q(".pecas .peca")) q(".pecas .peca").click(); q("#conf").click(); continue; }
      const b = q("#ok") || q("#pra"); if (b) { const acaba = /Sessão concluída|ponto de partida/.test(tela.textContent); b.click(); if (acaba) return; continue; }
      return anota("preso: " + tela.textContent.slice(0, 100));
    }
    anota("sessão sem fim");
  }
  S.cfg.auto = false; S.cfg.min = min;
  if (nivel) { nivelamento(); await joga(); }
  for (let d = 0; d < dias; d++) {
    vai("inicio"); const pl = plano();
    if (!pl.vazio) { sessao(pl); await joga(); }
    if (d % 5 === 4 || d === dias - 1) resumo.push([d + 1, pl.min, Object.keys(S.cartas).length, Object.keys(S.letras).length, Object.keys(S.gram).length, Object.keys(S.lidos).length, pl.rev.length]);
    passa += DIA;
  }
  Date.now = agora; pergunta = p0;
  return { erros, visto, resumo, musicas, colunas: "dia,min,palavras,letras,lições,textos,revisões" };
}
