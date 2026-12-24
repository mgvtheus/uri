// Pronúncia aproximada de uma palavra em coreano, pelas regras do 문화어발음법 (padrão de Pyongyang).
// pronuncia("있습니다") -> "읻씀니다"   leitura("읻씀니다") -> "it-ssûm-ni-da"
const SOM = (() => {
  const L = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"], V = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"],
    T = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  const DUPLA = { ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ" };
  const VOGAL2 = { ㅘ: "ㅗㅏ", ㅙ: "ㅗㅐ", ㅚ: "ㅗㅣ", ㅝ: "ㅜㅓ", ㅞ: "ㅜㅔ", ㅟ: "ㅜㅣ", ㅢ: "ㅡㅣ" };
  const FECHA = { ㄳ: "ㄱ", ㄺ: "ㄱ", ㅋ: "ㄱ", ㄲ: "ㄱ", ㅅ: "ㄷ", ㅈ: "ㄷ", ㅊ: "ㄷ", ㅌ: "ㄷ", ㅆ: "ㄷ", ㅎ: "ㄷ", ㄼ: "ㅂ", ㄿ: "ㅂ", ㅄ: "ㅂ", ㅍ: "ㅂ", ㄽ: "ㄹ", ㄾ: "ㄹ", ㅀ: "ㄹ", ㄻ: "ㅁ", ㄵ: "ㄴ", ㄶ: "ㄴ" };
  const TENSA = { ㄱ: "ㄲ", ㄷ: "ㄸ", ㅂ: "ㅃ", ㅅ: "ㅆ", ㅈ: "ㅉ" }, ASPIRA = { ㄱ: "ㅋ", ㄷ: "ㅌ", ㅂ: "ㅍ", ㅈ: "ㅊ" }, NASAL = { ㄱ: "ㅇ", ㄷ: "ㄴ", ㅂ: "ㅁ" };
  const eh = c => c >= "가" && c <= "힣";
  const abre = c => { const n = c.charCodeAt(0) - 0xAC00; return [L[Math.floor(n / 588)], V[Math.floor(n % 588 / 28)], T[n % 28]]; };
  const fecha = ([l, v, t]) => String.fromCharCode(0xAC00 + L.indexOf(l) * 588 + V.indexOf(v) * 28 + T.indexOf(t));

  function pedaco(txt) {
    const s = [...txt].map(abre);
    for (let i = 0; i < s.length; i++) {
      const a = s[i], b = s[i + 1];
      if (a[1] === "ㅖ" && "ㄱㄹㅎ".includes(a[0])) a[1] = "ㅔ";
      let t = a[2];
      if (!t) continue;
      if (!b) { a[2] = FECHA[t] || t; continue; }
      const n = b[0], par = DUPLA[t];
      if (n === "ㅇ") {
        if (t === "ㅇ") continue;
        const fica = par ? par[0] : "", vai = par ? par[1] : t;
        if (vai === "ㅎ") { if (fica) { a[2] = ""; b[0] = fica; } else a[2] = ""; continue; }
        a[2] = fica;
        b[0] = b[1] === "ㅣ" && vai === "ㄷ" ? "ㅈ" : b[1] === "ㅣ" && vai === "ㅌ" ? "ㅊ" : vai;
        continue;
      }
      if (t === "ㅎ" || t === "ㄶ" || t === "ㅀ") {
        const fica = par ? par[0] : "";
        if (ASPIRA[n]) { a[2] = fica; b[0] = ASPIRA[n]; continue; }
        if (n === "ㅅ") { a[2] = fica || "ㄷ"; b[0] = "ㅆ"; continue; }
        if (n === "ㄴ") { if (fica === "ㄹ") b[0] = "ㄹ"; a[2] = fica || "ㄴ"; continue; }
      }
      if (n === "ㅎ") {
        const f = par && ASPIRA[par[1]] ? par[1] : ASPIRA[t] ? t : FECHA[t] || t;
        if (ASPIRA[f]) {
          a[2] = par && ASPIRA[par[1]] ? par[0] : "";
          b[0] = f === "ㄷ" && b[1] === "ㅣ" ? "ㅊ" : ASPIRA[f];
          continue;
        }
      }
      if ((t === "ㄺ" || t === "ㄼ") && n === "ㄱ") { a[2] = "ㄹ"; b[0] = "ㄲ"; continue; }
      const f = FECHA[t] || t;
      a[2] = f;
      const y = "ㅑㅕㅛㅠㅖ".includes(b[1]);
      if (NASAL[f]) {
        if (TENSA[n]) b[0] = TENSA[n];
        else if (n === "ㄴ" || n === "ㅁ") a[2] = NASAL[f];
        else if (n === "ㄹ") { a[2] = NASAL[f]; if (!y) b[0] = "ㄴ"; }
      } else if ((t === "ㄵ" || t === "ㄻ" || t === "ㄾ") && TENSA[n]) b[0] = TENSA[n];
      else if (f === "ㄴ" && n === "ㄹ") a[2] = "ㄹ";
      else if (f === "ㄹ" && n === "ㄴ") b[0] = "ㄹ";
      else if ((f === "ㅁ" || f === "ㅇ") && n === "ㄹ" && !y) b[0] = "ㄴ";
    }
    return s.map(fecha).join("");
  }
  const pronuncia = t => t.replace(/[가-힣]+/g, pedaco);

  // Em inglês, a romanização McCune-Reischauer, base da usada na própria RPDC; em português, uma leitura para brasileiros.
  const EN = typeof window !== "undefined" && window.LINGUA === "en";
  const INI = EN ? { ㄱ: "k", ㄲ: "kk", ㄴ: "n", ㄷ: "t", ㄸ: "tt", ㄹ: "r", ㅁ: "m", ㅂ: "p", ㅃ: "pp", ㅅ: "s", ㅆ: "ss", ㅇ: "", ㅈ: "ch", ㅉ: "tch", ㅊ: "ch'", ㅋ: "k'", ㅌ: "t'", ㅍ: "p'", ㅎ: "h" }
    : { ㄱ: "k", ㄲ: "kk", ㄴ: "n", ㄷ: "t", ㄸ: "tt", ㄹ: "r", ㅁ: "m", ㅂ: "p", ㅃ: "pp", ㅅ: "s", ㅆ: "ss", ㅇ: "", ㅈ: "tch", ㅉ: "ttch", ㅊ: "tchh", ㅋ: "kh", ㅌ: "th", ㅍ: "ph", ㅎ: "h" };
  const MEIO = { ㄱ: "g", ㄷ: "d", ㅂ: "b", ㅈ: EN ? "j" : "dj" }; // entre sons vozeados
  const VOG = EN ? { ㅏ: "a", ㅑ: "ya", ㅓ: "ŏ", ㅕ: "yŏ", ㅗ: "o", ㅛ: "yo", ㅜ: "u", ㅠ: "yu", ㅡ: "ŭ", ㅣ: "i", ㅐ: "ae", ㅒ: "yae", ㅔ: "e", ㅖ: "ye", ㅚ: "oe", ㅟ: "wi", ㅢ: "ŭi", ㅘ: "wa", ㅝ: "wŏ", ㅙ: "wae", ㅞ: "we" }
    : { ㅏ: "a", ㅑ: "ya", ㅓ: "ó", ㅕ: "yó", ㅗ: "ô", ㅛ: "yô", ㅜ: "u", ㅠ: "yu", ㅡ: "û", ㅣ: "i", ㅐ: "é", ㅒ: "yé", ㅔ: "ê", ㅖ: "yê", ㅚ: "oê", ㅟ: "wi", ㅢ: "ûi", ㅘ: "wa", ㅝ: "wó", ㅙ: "wé", ㅞ: "wê" };
  const FIM = { ㄱ: "k", ㄴ: "n", ㄷ: "t", ㄹ: "l", ㅁ: "m", ㅂ: "p", ㅇ: "ng" };
  // Leitura em letras latinas, só para apoio no alfabeto. Recebe o resultado de pronuncia().
  function leitura(t) {
    return t.replace(/[가-힣]+/g, w => {
      let antes = null;
      return [...w].map(c => {
        const [l, v, f] = abre(c), voz = antes !== null && (antes === "" || "ㄴㄹㅁㅇ".includes(antes));
        const ini = l === "ㄹ" && antes === "ㄹ" ? "l" : l === "ㅅ" && "ㅣㅑㅕㅛㅠㅖㅒㅟ".includes(v) ? "sh" : (voz && MEIO[l]) || INI[l];
        antes = f;
        return ini + VOG[v] + (f ? FIM[FECHA[f] || f] : "");
      }).join("-");
    });
  }

  // Letras soltas -> sílabas, para o teclado da tela. Aceita vogais e finais compostos.
  const juntaV = Object.fromEntries(Object.entries(VOGAL2).map(([k, v]) => [v, k])), juntaT = Object.fromEntries(Object.entries(DUPLA).map(([k, v]) => [v, k]));
  const ehV = c => V.includes(c);
  function compoe(letras) {
    let out = "", l = "", v = "", t = "";
    const solta = () => { out += l && v ? fecha([l, v, t]) : l + v; l = v = t = ""; };
    for (const c of letras) {
      if (ehV(c)) {
        if (t) { // a última consoante passa para a sílaba nova
          const p = DUPLA[t], vai = p ? p[1] : t; t = p ? p[0] : "";
          solta(); l = vai; v = c;
        } else if (v) { if (juntaV[v + c]) v = juntaV[v + c]; else { solta(); v = c; } }
        else v = c;
      } else if (!v) { if (l) solta(); l = c; }
      else if (!l) { solta(); l = c; }
      else if (!t) { if (T.includes(c)) t = c; else { solta(); l = c; } }
      else if (juntaT[t + c]) t = juntaT[t + c];
      else { solta(); l = c; }
    }
    solta();
    return out;
  }
  // Sílabas -> letras como se digitam.
  const letras = t => [...t].flatMap(c => eh(c) ? abre(c).flatMap(x => x ? [...(VOGAL2[x] || DUPLA[x] || x)] : []) : c === " " ? [] : [c]);
  return { pronuncia, leitura, compoe, letras, abre, fecha, L, V };
})();
if (typeof module !== "undefined") module.exports = SOM;
