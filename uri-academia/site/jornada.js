// Jornada de Seul a Busan: cidades, criaturas, missões do dia, sequência, achados e álbum.
// Cada cidade tem 6 fases curtas e o desafio de uma criatura. Desenhos em arte.js, fases em fase.js, desafios em jogos.js.
const CIDADES = [
  { h: "서울", pt: "Seul", en: "Seoul", b: "haetae", marco: "portao" }, { h: "수원", pt: "Suwon", en: "Suwon", b: "dokkaebi", marco: "pavilhao" },
  { h: "룡인", pt: "Yongin", en: "Yongin", b: "coelho", marco: "mascara" }, { h: "충주", pt: "Chungju", en: "Chungju", b: "imugi", marco: "pagode", x: 120 },
  { h: "문경", pt: "Mungyeong", en: "Mungyeong", b: "tigre", marco: "portao", x: 130 }, { h: "안동", pt: "Andong", en: "Andong", b: "gumiho", marco: "mascara", x: 120 },
  { h: "상주", pt: "Sangju", en: "Sangju", b: "pulgasari", marco: "pavilhao", x: 120 }, { h: "대구", pt: "Daegu", en: "Daegu", b: "corvo", marco: "portao" },
  { h: "경주", pt: "Gyeongju", en: "Gyeongju", b: "ryong", marco: "pagode", x: 290 }, { h: "밀양", pt: "Miryang", en: "Miryang", b: "eoduksini", marco: "pavilhao" },
  { h: "김해", pt: "Gimhae", en: "Gimhae", b: "geobugi", marco: "colina", x: 250 }, { h: "부산", pt: "Busan", en: "Busan", b: "ineo", marco: "barco", mar: true, x: 270 },
].map((c, n) => ({ ...c, n, nome: EN ? c.en : c.pt }));
const FOLGA = 7, TOTAL = CIDADES.length * FOLGA;
const FICHA = {
  haetae: { h: "해태", n: "Haetae", o: L("Guardião que separa o certo do errado e protege do fogo. Há um par de pedra diante do palácio Kyongbok, em Seul.", "A guardian that tells right from wrong and protects against fire. A stone pair stands before Kyongbok Palace in Seoul."), d: L("O julgamento: a tradução é verdadeira ou falsa?", "The judgement: is the translation true or false?") },
  dokkaebi: { h: "도깨비", n: "Dokkaebi", o: L("Duende brincalhão que nasce de objetos velhos esquecidos. Carrega um porrete mágico e adora pregar peças.", "A playful goblin born from old, forgotten objects. It carries a magic club and loves pranks."), d: L("Ele embaralhou as frases. Ponha tudo em ordem.", "It scrambled the sentences. Put them back in order.") },
  coelho: { h: "옥토끼", n: L("Coelho da lua", "Moon rabbit"), o: L("Mora na lua, debaixo de uma árvore, e passa a noite batendo no pilão.", "Lives on the moon, under a tree, and pounds its mortar all night."), d: L("O pilão: bata as letras até a palavra ficar pronta.", "The mortar: pound the letters until the word is ready.") },
  imugi: { h: "이무기", n: "Imugi", o: L("Serpente enorme que espera mil anos para virar dragão.", "A huge serpent that waits a thousand years to become a dragon."), d: L("A subida: cada palavra é mais difícil que a anterior.", "The climb: each word is harder than the last.") },
  tigre: { h: "범", n: L("Tigre", "Tiger"), o: L("“Quando o tigre fumava” é o “era uma vez” coreano. No conto, ele pede bolinhos de arroz na trilha da montanha.", "“When tigers smoked” is the Korean “once upon a time”. In the tale, it demands rice cakes on the mountain path."), d: L("A perseguição: responda antes que ele chegue.", "The chase: answer before it reaches you."), pintura: "tigre.jpg", legenda: L("Tigre e pega, pintura popular da época Joson, autor desconhecido. Domínio público, via Wikimedia Commons.", "Tiger and magpie, Joson-era folk painting, unknown artist. Public domain, via Wikimedia Commons.") },
  gumiho: { h: "구미호", n: "Gumiho", o: L("Raposa de nove caudas que muda de forma e engana os viajantes.", "A nine-tailed fox that changes shape and fools travellers."), d: L("O disfarce: só uma das palavras está escrita certo.", "The disguise: only one of the words is spelled right.") },
  pulgasari: { h: "불가사리", n: "Pulgasari", o: L("Monstro que come ferro e cresce a cada bocado. Ganhou um filme na RPDC em 1985.", "A monster that eats iron and grows with every bite. It got a DPRK film in 1985."), d: L("A fome: alimente-o ligando cada palavra ao seu sentido.", "The hunger: feed it by matching each word to its meaning.") },
  corvo: { h: "세발까마귀", n: L("Corvo de três patas", "Three-legged crow"), o: L("Vive dentro do sol. Aparece nas pinturas dos túmulos de Koguryo.", "Lives inside the sun. It appears in the tomb paintings of Koguryo."), d: L("As três patas: leia, ouça e escreva a mesma palavra.", "The three legs: read, hear and write the same word.") },
  ryong: { h: "룡", n: L("Dragão", "Dragon"), o: L("Senhor da chuva e do mar. Dizem que o rei Munmu virou dragão para guardar a costa de Gyeongju.", "Lord of rain and sea. King Munmu is said to have become a dragon to guard the Gyeongju coast."), d: L("A voz da tempestade: entenda a frase inteira.", "The voice of the storm: understand the whole sentence.") },
  eoduksini: { h: "어둑시니", n: "Eoduksini", o: L("Feito de escuridão. Quanto mais você olha para ele, maior ele fica.", "Made of darkness. The longer you look at it, the bigger it gets."), d: L("A palavra some no escuro. O que ela dizia?", "The word fades into the dark. What did it say?") },
  geobugi: { h: "거부기", n: L("Tartaruga", "Turtle"), o: L("No mito de Gimhae, o povo canta para a tartaruga mostrar a cabeça, e então chega o rei Suro.", "In the Gimhae myth, people sing for the turtle to show its head, and then King Suro arrives."), d: L("A canção incompleta: ponha a palavra que falta.", "The unfinished song: put in the missing word.") },
  ineo: { h: "인어", n: L("Sereia", "Mermaid"), o: L("Na praia de Haeundae conta-se da princesa Hwangok, que olha o mar com saudade da sua terra.", "At Haeundae beach they tell of Princess Hwangok, who gazes at the sea and misses her homeland."), d: L("O mar aberto: um pouco de tudo o que você aprendeu.", "The open sea: a bit of everything you have learned.") },
};

/* ---------- onde a pessoa está ---------- */
// O estudo feito antes da jornada vale fases da primeira cidade, até a porta do primeiro desafio.
function preparaJornada() {
  if (S.base !== undefined) return;
  if (Object.keys(S.fases).length) { S.base = 0; return; }
  const antes = Object.values(S.hist).reduce((a, x) => a + x[0], 0);
  if (!antes) return;
  try { localStorage.setItem("uri1-antes-da-jornada", JSON.stringify(S)); } catch { /* sem espaço para a cópia */ }
  S.base = Math.min(FOLGA - 1, Math.floor(antes / 15));
  if (S.base) S.cfg.recado = S.base;
  salva();
}
const andadas = () => (S.base || 0) + Object.values(S.fases).reduce((a, x) => a + (x[2] || 0), 0);
function lugar(n = andadas()) { return { n, volta: Math.floor(n / TOTAL), cidade: CIDADES[Math.floor(n / FOLGA) % CIDADES.length], no: n % FOLGA }; }
const ceuDeAgora = () => ({ manha: "manha", tarde: "dia", ocaso: "tarde", noite: "noite" })[hora()];
const amigos = () => CIDADES.filter(c => S.bichos[c.b]?.n).map(c => c.b);
const PEREGRINO = `<svg class="bicho peregrino" viewBox="0 0 200 200" aria-hidden="true"><g class="corpo">${pt_("M54 184c2-44 14-66 46-66s44 22 46 66z", CORES.branco)}${pt_("M84 120l16 26 16-26", "#fff", 2.8)}${risco("M60 152h80", 7, CORES.azul)}${risco("M104 154l6 22", 5, CORES.azul)}${pt_("M136 128c14 6 18 20 14 32-10 0-16-6-18-14z", CORES.branco)}</g>${risco("M156 92v94", 6, "#8d5a2e")}<g class="cabeca">${bola(100, 88, 34, "#f7d9be")}${pt_("M66 82c4-20 18-28 34-28s30 8 34 28c-20-8-48-8-68 0z", "#2c2430", 2.6)}${bola(88, 92, 3.8, T, 0)}${bola(112, 92, 3.8, T, 0)}${risco("M92 104c5 5 11 5 16 0", 3)}${oval(78, 102, 6, 4, CORES.rosa, 0)}${oval(122, 102, 6, 4, CORES.rosa, 0)}${oval(100, 64, 62, 13, "#3a3340")}${pt_("M76 62V28c10-8 38-8 48 0v34c-12 6-36 6-48 0z", "#4a4252")}${risco("M76 54c12 6 36 6 48 0", 5, CORES.verm)}</g></svg>`;
const par = () => S.cfg.par && S.bichos[S.cfg.par]?.n ? bicho(S.cfg.par) : PEREGRINO;

/* ---------- missões do dia ---------- */
const MISSOES = {
  novas: [4, L("Conheça 4 palavras novas", "Meet 4 new words")], ouvir: [4, L("Acerte 4 de ouvido", "Get 4 right by ear")], escrever: [4, L("Escreva 4 palavras em coreano", "Write 4 words in Korean")],
  montar: [3, L("Complete ou monte 3 frases", "Complete or build 3 sentences")], combo: [7, L("Acerte 7 seguidas", "Get 7 in a row")], jogo: [1, L("Jogue um minijogo", "Play a minigame")], perfeita: [1, L("Termine uma fase sem errar", "Finish a stage with no mistakes")],
};
function missoes() {
  const semente = [...hoje()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), ks = Object.keys(MISSOES).filter(k => k !== "ouvir" || temSom("가"));
  const a = ks[semente % ks.length], r = ks.filter(k => k !== a), b = r[(semente >>> 5) % r.length];
  const valor = k => S.dia.data === hoje() ? S.dia[k] || 0 : 0;
  return [["fases", 3, L("Complete 3 fases", "Complete 3 stages")], [a, ...MISSOES[a]], [b, ...MISSOES[b]]].map(([k, alvo, t]) => ({ k, alvo, t, v: Math.min(alvo, valor(k)) }));
}
// Dia completo ganha um selo no calendário. Devolve verdadeiro só na hora em que ele é ganho.
function selaDia() {
  if (S.selos[hoje()] || missoes().some(m => m.v < m.alvo)) return false;
  S.selos[hoje()] = 1; salva(); return true;
}
const htmlMissoes = () => `<ul class="missoes">${missoes().map(m => `<li class="${m.v >= m.alvo ? "feita" : ""}"><span class="marca-m" aria-hidden="true"></span><span class="cresce">${m.t}<span class="trilho"><i style="width:${m.v / m.alvo * 100}%"></i></span></span><b class="peq">${m.v}/${m.alvo}</b></li>`).join("")}</ul>`;
function semana() {
  const dias = [...Array(7)].map((_, i) => Date.now() - (6 - i) * DIA);
  return `<div class="semana">${dias.map(t => { const d = hoje(t), [a, m, x] = d.split("-"), nome = new Date(+a, m - 1, +x).toLocaleDateString(LOCAL, { weekday: "short" }).replace(".", "").slice(0, 3); return `<span class="${d === hoje() ? "agora" : ""}"><small>${nome}</small>${S.selos[d] ? carimbo() : `<i class="${S.hist[d] ? "foi" : ""}"></i>`}</span>`; }).join("")}</div>`;
}

/* ---------- tela da jornada ---------- */
const trilha = (no, cidade) => `<ol class="trilha" aria-label="${L("Fases desta cidade", "Stages in this city")}">${[...Array(FOLGA)].map((_, i) => `<li class="${i < no ? "feito" : i === no ? "aqui" : ""} ${i === FOLGA - 1 ? "fera" : ""}">${i === FOLGA - 1 ? bicho(cidade.b) : i < no ? "<b>✓</b>" : `<b>${i + 1}</b>`}</li>`).join("")}</ol>`;
function telaJornada(quieta = false) {
  if (!S.inicio) return telaBoasVindas();
  preparaJornada();
  const { cidade, no, volta: v } = lugar(), seq = sequencia(), fera = no === FOLGA - 1, f = FICHA[cidade.b], feitas = S.dia.data === hoje() ? S.dia.fases : 0;
  desenha(`<section class="palco ${fera ? "com-fera" : ""}">${cena(cidade, ceuDeAgora())}<div class="placa"><b lang="ko">${cidade.h}</b><span>${cidade.nome}${v ? ` · ${L("volta", "lap")} ${v + 1}` : ""}</span></div>
      <button class="ver-mapa" data-aba="mapa">${L("Mapa", "Map")}</button><div class="viajante">${par()}</div><div class="fera-palco">${bicho(cidade.b, fera ? "" : "espreita")}</div></section>
    <div class="colunas jornada"><section class="cartao seguir">${trilha(no, cidade)}
      ${S.cfg.recado ? `<p class="recado">${L(`Seu progresso está todo aqui. O estudo anterior já valeu ${pl(S.cfg.recado, "fase", "fases")} em Seul.`, `All your progress is here. Your earlier study already counted as ${pl(S.cfg.recado, "stage", "stages")} in Seoul.`)}</p>` : ""}
      ${fera ? `<p class="convite"><b>${f.n}</b> <span lang="ko">${f.h}</span> ${L("espera você no portão.", "is waiting at the gate.")} ${f.d}</p><button class="prim grande-b" id="ir">${L("Aceitar o desafio", "Take the challenge")}</button><button class="link largo" id="treino">${L("Antes, uma fase de treino", "First, a practice stage")}</button>`
      : `<button class="prim grande-b" id="ir">${feitas ? L("Próxima fase", "Next stage") : L("Seguir viagem", "Set off")}<small>${L("uns 2 minutos", "about 2 minutes")}</small></button>`}</section>
    <section class="cartao dia"><div class="linha entre"><h2>${L("Missões de hoje", "Today's missions")}</h2>${S.selos[hoje()] ? carimbo() : ""}</div>${htmlMissoes()}</section>
    <section class="cartao fogo"><div class="linha"><span class="brasa ${seq ? "" : "fria"}" aria-hidden="true"><svg viewBox="0 0 40 48"><path d="M20 2c3 10 15 15 15 28 0 9-7 16-15 16S5 39 5 30c0-6 3-9 6-13 1 4 3 6 5 6 2-7-1-13 4-21z" fill="#d9452f" ${tr(2.4)}/><path d="M20 24c2 5 7 7 7 13 0 4-3 7-7 7s-7-3-7-7c0-5 5-7 7-13z" fill="#f3b84a"/></svg></span><p><b>${seq ? pl(seq, L("dia seguido", "day in a row"), L("dias seguidos", "days in a row")) : L("Comece uma sequência hoje", "Start a streak today")}</b><br><span class="peq suave">${L("Um dia de descanso por semana não quebra a sequência.", "One rest day a week does not break it.")}</span></p></div>${semana()}</section>
    ${cartaoInstalar()}</div>`, false, quieta);
  $("#ir").onclick = () => fera ? desafio(cidade.b, true) : fase();
  if ($("#treino")) $("#treino").onclick = () => fase(true);
  $(".ver-mapa").onclick = () => vai("mapa");
  ligaInstalar();
}

/* ---------- mapa ---------- */
function telaMapa() {
  const { n, volta: v } = lugar(), feito = n - v * TOTAL, atual = Math.floor(feito / FOLGA);
  desenha(`${volta("inicio", L("De Seul a Busan", "From Seoul to Busan"))}<p class="suave">${L(`${feito} de ${TOTAL} fases nesta viagem.`, `${feito} of ${TOTAL} stages on this trip.`)}</p>
    <ol class="mapa">${CIDADES.map((c, i) => `<li class="${i % 2 ? "dir" : "esq"} ${i < atual ? "feito" : i === atual ? "aqui" : "longe"}">${i ? `<svg class="curva-m" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${i % 2 ? "M25 0C25 60 75 40 75 100" : "M75 0C75 60 25 40 25 100"}"/></svg>` : ""}
      <div class="parada"><button class="medalha" data-b="${c.b}" ${i > atual && !S.bichos[c.b]?.n ? "disabled" : ""} aria-label="${c.nome}">${bicho(c.b)}</button><span><b lang="ko">${c.h}</b> ${c.nome}<br><span class="peq suave">${i < atual ? L("concluída", "done") : i === atual ? L(`fase ${feito % FOLGA + 1} de ${FOLGA}`, `stage ${feito % FOLGA + 1} of ${FOLGA}`) : L("mais adiante", "further on")}</span></span></div></li>`).join("")}</ol>`);
  tela.onclick = e => { const b = e.target.closest("[data-b]"); if (b) telaBicho(b.dataset.b, "mapa"); };
  $(".mapa .aqui")?.scrollIntoView({ block: "center" });
}

/* ---------- álbum de criaturas e achados ---------- */
const estrelas = n => `<span class="estrelas" role="img" aria-label="${pl(n, L("estrela", "star"), L("estrelas", "stars"))}">${[1, 2, 3].map(i => `<i class="${i <= n ? "cheia" : ""}">★</i>`).join("")}</span>`;
function telaBichos() {
  const am = amigos(), tem = Object.keys(ACHADOS).filter(k => S.achados[k]);
  desenha(`<h1>${L("Criaturas", "Creatures")}</h1><p class="suave">${am.length ? L(`${am.length} de 12 já são suas amigas. Toque para jogar de novo ou levar uma junto na viagem.`, `${am.length} of 12 are already your friends. Tap to play again or take one along.`) : L("Cada cidade guarda uma criatura das lendas coreanas. Vença o desafio dela para fazer amizade.", "Each city holds a creature from Korean legend. Win its challenge to make friends.")}</p>
    <div class="album">${CIDADES.map(c => { const s = S.bichos[c.b], f = FICHA[c.b]; return `<button class="carta-b ${s?.n ? "" : "oculta"}" data-b="${c.b}">${bicho(c.b)}<b>${s?.n ? f.n : "?"}</b><span class="peq suave" lang="${s?.n ? "ko" : ""}">${s?.n ? f.h : c.nome}</span>${estrelas(s?.est || 0)}</button>`; }).join("")}</div>
    <h2>${L("Achados da estrada", "Roadside finds")} <span class="peq suave">${tem.length}/${Object.keys(ACHADOS).length}</span></h2><p class="suave peq">${L("Objetos que aparecem de surpresa no fim de algumas fases.", "Objects that turn up by surprise at the end of some stages.")}</p>
    <div class="album pequeno">${Object.entries(ACHADOS).map(([k, a]) => `<div class="carta-b ${S.achados[k] ? "" : "oculta"}">${achado(k)}<b lang="ko">${S.achados[k] ? a[0] : "?"}</b><span class="peq suave">${S.achados[k] ? EN ? a[2] : a[1] : ""}</span></div>`).join("")}</div>`);
  tela.onclick = e => { const b = e.target.closest("[data-b]"); if (b) telaBicho(b.dataset.b); };
}
function telaBicho(id, de = "bichos") {
  const f = FICHA[id], s = S.bichos[id], c = CIDADES.find(x => x.b === id), l = lugar(), aqui = l.cidade === c && l.no === FOLGA - 1, leva = S.cfg.par === id;
  desenha(`${volta(de, s?.n || aqui ? f.n : c.nome)}<div class="ficha-b"><div class="retrato ${s?.n || aqui ? "" : "oculta"}">${bicho(id)}</div><div>
    <p class="nome-ko" lang="ko">${s?.n || aqui ? f.h : "?"} ${s?.n || aqui ? botaoSom(f.h, "mini") : ""}</p>${estrelas(s?.est || 0)}<p>${s?.n || aqui ? f.o : L("Você ainda não chegou até esta criatura.", "You have not reached this creature yet.")}</p><p class="dica">${f.d}</p>
    ${s?.n || aqui ? `<button class="prim" id="jogar">${aqui && !s?.n ? L("Aceitar o desafio", "Take the challenge") : L("Jogar", "Play")}</button>` : ""}${s?.n ? `<button class="largo" id="levar">${leva ? L("Viajar sem ela", "Travel without it") : L("Levar na viagem", "Take on the trip")}</button>` : ""}</div></div>
    ${f.pintura && s?.n ? `<figure class="pintura"><img src="${f.pintura}" alt="${esc(f.legenda)}" loading="lazy" width="620" height="747"><figcaption class="peq suave">${f.legenda}</figcaption></figure>` : ""}`);
  if ($("#jogar")) $("#jogar").onclick = () => desafio(id, aqui);
  if ($("#levar")) $("#levar").onclick = () => { S.cfg.par = leva ? "" : id; salva(); telaBicho(id, de); };
}

/* ---------- aba Estudo: tudo o que já existia ---------- */
function telaEstudo() {
  const lv = LETRAS.filter(l => S.letras[l.h]).length, gv = G.filter(g => S.gram[g.id]).length, sei = P.filter(p => grau(carta(p.h)) === "sei").length, vis = P.filter(p => carta(p.h)).length;
  const itens = [["alfabeto", "글", L("Alfabeto", "Alphabet"), L(`${lv} de ${LETRAS.length} letras`, `${lv} of ${LETRAS.length} letters`)], ["gramatica", "문", L("Gramática", "Grammar"), L(`${gv} de ${G.length} lições`, `${gv} of ${G.length} lessons`)], ["palavras", "말", L("Palavras", "Words"), L(`${vis} vistas, ${sei} firmes, de ${P.length}`, `${vis} seen, ${sei} solid, of ${P.length}`)],
    ["ler", "읽", L("Ler e ouvir", "Read & listen"), L("Textos, manchetes e aulas da Voice of Korea", "Texts, headlines and Voice of Korea lessons")], ["hanja", "漢", L("Raízes hanja", "Hanja roots"), L("Avançado", "Advanced")], ["longa", "학", L("Sessão longa", "Long session"), L("O plano completo do dia, de 5 a 30 minutos", "The full plan for the day, 5 to 30 minutes")], ["conta", "나", L("Conta e ajustes", "Account and settings"), L("Sincronizar, cópia do progresso, sons, língua", "Sync, backup, sounds, language")]];
  desenha(`<h1>${L("Estudo", "Study")}</h1><p class="suave">${L("Consulta e estudo por assunto. A jornada já traz tudo isto aos poucos.", "Reference and study by topic. The journey already brings all this in small doses.")}</p><div class="atalhos lista-e">${itens.map(([ir, h, t, s]) => `<button class="atalho" data-ir="${ir}"><span class="selo han" lang="ko" aria-hidden="true">${h}</span><span class="cresce"><b>${t}</b><br><span class="peq suave">${s}</span></span><span aria-hidden="true" class="seta">›</span></button>`).join("")}</div>${dicaDoDia()}<p class="peq suave">${avisoVoz()}</p>`);
  tela.onclick = e => { const b = e.target.closest("[data-ir]"); if (b) b.dataset.ir === "longa" ? telaInicio() : vai(b.dataset.ir); };
}
