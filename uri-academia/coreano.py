"""Reduz formas escritas no padrão de Pyongyang (문화어) ao lema do curso.

    lemas("학교에서는", {"학교"})  -> "학교"
    lemas("하시였다", {"하다"})    -> "하다"
    lemas("비빔국수", {"학교"})    -> None

Em vez de cortar terminações às cegas, gera os radicais de cada verbo conhecido e confere se o resto da
forma é uma terminação válida. Rode `python coreano.py` para o autoteste.
"""
import re
import sys
import unicodedata
from functools import lru_cache

PONTUACAO = "《》〈〉「」“”‘’\"'()[]{}<>,.?!:;·…―—-~～、。，"
nfd = lambda s: unicodedata.normalize("NFD", s)
nfc = lambda s: unicodedata.normalize("NFC", s)


def normaliza(texto):
    """Algarismos e letras de largura total viram normais; espaços repetidos somem."""
    texto = "".join(chr(ord(c) - 0xFEE0) if "！" <= c <= "～" else c for c in texto)
    return re.sub(r"\s+", " ", nfc(texto).replace("\u3000", " ")).strip()


def palavras(texto):
    """Separa em palavras escritas, mantendo a pontuação junto da palavra."""
    texto = re.sub(r"([,·])(?=[가-힣《])", r"\1 ", normaliza(texto))
    return [p for p in texto.split() if re.search(r"[가-힣\w]", p)]


def limpa(forma):
    return normaliza(forma).strip(PONTUACAO)


def tem_batchim(s):
    return "가" <= s[-1:] <= "힣" and (ord(s[-1]) - 0xAC00) % 28 > 0


def fim_l(s):
    return "가" <= s[-1:] <= "힣" and (ord(s[-1]) - 0xAC00) % 28 == 8


# ---------- partículas ----------
P_CASO = ("에게서|에서부터|으로부터|로부터|으로써|로써|으로서|로서|에서|에게|에로|에는|께서|에|께|으로|로|을|를|의|과|와|"
          "이|가|은|는|도|만|까지|부터|마다|처럼|보다|밖에|조차|마저|이나|나|이란|란|이라도|라도|하고|한테|이여|여|아|야")
P_FIM = "는|은|도|만|의|부터|까지|나|서|써"
COPULA = (r"(이)?(다|였다|였습니다|며|고|지만|라고|라는|면|니|니까|자|였던|라|라면|던|였고|였으며)|입니다|입니까|인|인데|인가|일|일가|임|"
          r"(이)?(시다|시며|신|십니다|시고|시였다)")
RE_PART = re.compile(rf"(들)?(({P_CASO})({P_FIM})?|{COPULA})?")


def _particula_ok(base, resto):
    """Confere a concordância das partículas que dependem de consoante final."""
    if resto.startswith("들"):
        return True
    b = tem_batchim(base)
    if resto[:1] in ("을", "은", "과") or resto in ("이", "이나", "이란", "이라도"):
        return b
    if resto[:1] in ("를", "와", "가", "는") or resto in ("나", "란", "라도", "다", "며", "고", "였다"):
        return not b
    if resto.startswith("으로"):
        return b and not fim_l(base)
    if resto.startswith("로"):
        return not b or fim_l(base)
    return True


# ---------- verbos ----------
def _tail(*xs):
    return "(" + "|".join(xs) + ")?"


_SUF = rf"(({P_CASO})({P_FIM})?)"
# 것, 때, 수, 줄... escrevem-se colados à palavra anterior na norma do Norte.
_NOM = rf"(것|데|때|수|줄|바|지|중|속|만큼|대로|듯|동안|족족|체|터|번|이상|정도|가운데|곳|가)(들)?({_SUF}|{COPULA}|하.*|같.*)?"
_E0 = re.compile(nfd(
    r"(다" + _tail("가", "고", "는", "는것.*", "면", "니", "시피")
    + "|고" + _tail("있.*", "계.*", "싶.*", "서", "나.*", "야", "말.*", "는", "도", "저.*", "들")
    + "|는" + _tail(_NOM, "다", "구나", "군")
    + "|던" + _tail(_NOM)
    + "|기" + _tail(_SUF, "때문.*", "위.*", "시작.*", COPULA)
    + "|지" + _tail("만", "는", "도", "를", "않.*", "못.*", "말.*", "요", "오")
    + "|게" + _tail("되.*", "하.*", "는", "도", "끔", "나")
    + "|겠.*|자" + _tail("고", "면", "마자", "요", "구요?")
    + "|군요?|구만요?|구려|냐|나요|거나|도록|습니다|습니까|습니다만|소|네|느냐|는가|니|든지|건만|더니|더라도|더라|듯이?|자마자|음" + _tail(_SUF) + ")"))
_EU = re.compile(nfd(
    "(니|니까|면|면서|며|면서도|려고|려는|려면|러|라|라고|나|므로|리(라|까|오)?|세|ᆫ".replace("ᆫ", "\u11ab") + _tail(_NOM, "다.*", "가", "들")
    + "|\u11af" + _tail(_NOM, "가", "지", "가요", "뿐.*", "수록", "듯.*")
    + "|\u11b7" + _tail(_SUF, COPULA)
    + "|\u11b8(니다|니까|시다|시오)|시(다|고|며|면|면서|던|지.*|기.*|는.*|게.*|려.*|여.*|였.*|오|자.*|니|니까|도록)|신" + _tail(_NOM, "다") + "|실" + _tail(_NOM) + "|십.*|셨.*|세.*|오)"))
_EA = re.compile(nfd(
    "(서|서도|서는|도|야|요|라|다|다가|야만|"
    "\u11bb(다.*|습.*|고|던.*|지.*|으.*|을.*|는.*|기.*|구나|군요?|구만요?|냐|니|나요?|네|소|음.*|더.*))?"))
# Auxiliares que se escrevem colados depois de 아/어: 도와주었다, 전해지고있다, 높아가는.
_AUX = ("보다", "주다", "있다", "지다", "가다", "오다", "나다", "내다", "놓다", "두다", "버리다", "하다", "드리다", "나가다", "나오다", "들다", "대다")
# Palavras comuns que, sem esta lista, pareceriam formas de 하다, 가다, 오다, 살다...
_NAO_VERBO = ("하지만", "함께", "한번", "해", "사실", "삼가", "가지", "사이", "온", "지난", "보도", "사리원", "오지", "주인", "가슴", "자기", "섬", "선수")
_RE_NAO = re.compile("(" + "|".join(_NAO_VERBO) + ")(들)?" + f"(({P_CASO})({P_FIM})?)?")

_VOGAIS_A = set("ㅏㅗㅑㅛ")
_V = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"


def _partes(c):
    n = ord(c) - 0xAC00
    return n // 588, _V[n % 588 // 28], n % 28


def _junta(ini, vog, fim=0):
    return chr(0xAC00 + ini * 588 + _V.index(vog) * 28 + fim)


@lru_cache(maxsize=20000)
def radicais(verbo):
    """(radicais antes de consoante, antes de 으, antes de 아/어) do verbo no dicionário."""
    r = verbo[:-1]
    if not r or not "가" <= r[-1] <= "힣":
        return (), (), ()
    ini, vog, fim = _partes(r[-1])
    a, c0, u, inf = r[:-1], {r}, set(), set()
    ant = _partes(r[-2])[1] if len(r) > 1 and "가" <= r[-2] <= "힣" else ""
    if r.endswith("하"):
        u, inf = {r}, {r + "여", a + "해"}
    elif fim == 0:
        u.add(r)
        if vog in "ㅣㅐㅔㅚㅟㅢㅖ":  # no Norte: 되여, 보내여, 쉬여
            inf |= {r + "여", r + "어"}
            if vog == "ㅣ":
                inf.add(a + _junta(ini, "ㅕ"))
            if vog in "ㅐㅔ":
                inf.add(r)
            if vog == "ㅚ":
                inf.add(a + _junta(ini, "ㅙ"))
        elif vog == "ㅡ":
            if r[-1] == "르" and a:
                x, y, _ = _partes(a[-1])
                inf |= {a[:-1] + _junta(x, y, 8) + ("라" if y in _VOGAIS_A else "러"), r + "러"}
            inf.add(a + _junta(ini, "ㅏ" if ant in _VOGAIS_A else "ㅓ"))
        elif vog == "ㅗ":
            inf |= {r + "아", a + _junta(ini, "ㅘ")}
        elif vog == "ㅜ":
            inf |= {r + "어", a + _junta(ini, "ㅝ")}
            if r[-1] == "푸":
                inf.add(a + "퍼")
        else:
            inf |= {r, r + "여"}
    else:
        aa = "아" if vog in _VOGAIS_A else "어"
        u.add(r + "으")
        inf.add(r + aa)
        nu = a + _junta(ini, vog)
        if fim == 8:  # ㄹ some antes de ㄴ, ㅂ, ㅅ, 오
            u = {r, nu}
            c0.add(nu)
        elif fim == 17:  # ㅂ irregular: 도와, 아름다와, 추워
            u.add(nu + "우")
            inf |= {nu + "와", nu + "워"}
        elif fim == 7:  # ㄷ irregular: 들어
            lu = a + _junta(ini, vog, 8)
            u.add(lu + "으")
            inf.add(lu + aa)
        elif fim == 19:  # ㅅ irregular: 지어
            u.add(nu + "으")
            inf |= {nu + aa, nu + "여"}
        elif fim == 27 and r not in ("놓", "넣", "쌓", "좋", "낳", "닿"):  # ㅎ: 그런, 그래
            u.add(nu)
            inf.add(a + _junta(ini, "ㅐ"))
    return tuple(map(nfd, c0)), tuple(map(nfd, u)), tuple(map(nfd, inf))


# Formas de dois verbos (사다 comprar, 살다 morar): fica o mais comum. 삽니다 também é ambígua e sai como 사다.
# Formas encurtadas da conversa: 누가 = 누구 + 가, 이건 = 이것은
_IRREG = {"사는": "살다", "아는": "알다", **{f: l for l, fs in {
    "저": "제 제가", "나": "내 내가 난 날", "너": "네 네가 넌 널", "누구": "누가 누군", "우리": "우린", "무엇": "뭐 뭘 무얼 뭐가 무어", "이것": "이건 이게 이걸 이거",
    "그것": "그건 그게 그걸 그거", "저것": "저건 저게 저걸", "여기": "여기서", "거기": "거기서", "저기": "저기서", "어디": "어디서 어데 어데서",
    "이제": "이젠 인제", "그": "그의"}.items() for f in fs.split()}}


def _e_verbo(forma_nfd, verbo, aux=2):
    c0, u, inf = radicais(verbo)
    for rads, regra in ((c0, _E0), (u, _EU), (inf, _EA)):
        for r in rads:
            if not forma_nfd.startswith(r):
                continue
            resto = forma_nfd[len(r):]
            if regra is _EA and aux and resto and any(_e_verbo(resto, v, aux - 1) for v in _AUX):
                return True
            if regra.fullmatch(resto):
                # "사" só vale como radical de 살다 antes de ㄴ, ㅂ, ㅅ, 오
                if regra is _E0 and r != nfd(verbo[:-1]) and not nfc(forma_nfd[len(r):]).startswith(("는", "네", "느", "니")):
                    continue
                return True
    return False


class _Indice:
    def __init__(self, conhecidos):
        self.todos = frozenset(conhecidos)
        self.verbos = {}
        for w in self.todos:
            if len(w) > 1 and w.endswith("다") and w not in ("바다", "저마다"):
                # Indexa pela consoante inicial: contrações mudam a vogal (보다 -> 봤다), nunca ela.
                self.verbos.setdefault(nfd(w)[0], []).append(w)


_ultimo = [None, None]


def _indice(conhecidos):
    if isinstance(conhecidos, _Indice):
        return conhecidos
    chave = (id(conhecidos), len(conhecidos))
    if _ultimo[0] != chave:
        _ultimo[:] = [chave, _Indice(conhecidos)]
    return _ultimo[1]


def lemas(forma, conhecidos):
    """Lema de `forma` entre os `conhecidos` (conjunto de lemas), ou None se nenhum servir."""
    ind = _indice(conhecidos)
    f = limpa(forma)
    if f in ind.todos:
        return f
    if not re.search("[가-힣]", f):
        return None
    sem = re.sub(r"^[\d.,% ]+", "", f)
    if sem != f:  # 15돐 -> 돐, 19일 -> 일, 3명의 -> 명. Mas 1위를 não é 위하다.
        m = re.match("(년|월|일|시|분|명|개|톤|원|살|번)(.*)", sem)
        if m and m[1] in ind.todos and RE_PART.fullmatch(m[2]):
            return m[1]
        if re.match("[일월년기차시분대도위]", sem):
            return None
        f = sem
    if f in ind.todos:
        return f
    if _IRREG.get(f) in ind.todos:
        return _IRREG[f]
    for k in range(len(f) - 1, 0, -1):  # substantivo + partículas, do mais longo ao mais curto
        base, resto = f[:k], f[k:]
        if base in ind.todos and RE_PART.fullmatch(resto) and _particula_ok(base, resto):
            if k == 1 and len(f) > 2:  # 만나서 é 만나다, não 만 (dez mil)
                longos = [v for v in ind.verbos.get(nfd(f)[0], ()) if len(v) > 2 and _e_verbo(nfd(f), v)]
                if longos:
                    return max(longos, key=lambda v: (len(v), v))
            return base
    d = nfd(f)
    if d and not _RE_NAO.fullmatch(f):
        achados = [v for v in ind.verbos.get(d[0], ()) if _e_verbo(d, v)]
        if achados:
            # Vence o mais longo; no empate, o radical que aparece inteiro na forma (가다 antes de 갈다).
            return max(achados, key=lambda v: (len(v), d.startswith(nfd(v[:-1])), v))
    # Substantivo + 하다/되다: 공부합니다 -> 공부, se o curso só ensina o substantivo.
    for k in range(len(f) - 1, 1, -1):
        if f[:k] in ind.todos and any(_e_verbo(nfd(f[k:]), v) for v in ("하다", "되다", "시키다")):
            return f[:k]
    # E o contrário: 공부를 -> 공부하다
    m = candidato(f)
    if m and m + "하다" in ind.todos:
        return m + "하다"
    # 이룩되였다, 강화시키다 -> 이룩하다, 강화하다; 철저히 -> 철저하다; 끊임없이 -> 끊임없다
    for fim in ("되다", "시키다"):
        if m and m.endswith(fim) and m[:-len(fim)] + "하다" in ind.todos:
            return m[:-len(fim)] + "하다"
    if len(f) > 2:
        for fim, dic in (("히", "하다"), ("없이", "없다"), ("있게", "있다")):
            if f.endswith(fim) and f[:-len(fim)] + dic in ind.todos:
                return f[:-len(fim)] + dic
    return None


def partes(forma, conhecidos):
    """Palavra composta escrita sem espaço: 경공업공장들 -> ["경공업", "공장"]. None se sobrar pedaço desconhecido.

    Só aceita pedaços de duas sílabas ou mais, para não inventar composição onde não há."""
    ind = _indice(conhecidos)
    f = limpa(forma)
    m = _CONTA.match(f)  # numeral e contador colados: 두개, 여러번, 몇가지
    if m and _NUM[m[1]] in ind.todos and m[2] in ind.todos:
        r = f[m.end():]
        if not r or lemas(m[2] + r, ind) == m[2]:
            return [_NUM[m[1]], m[2]]
    if not re.fullmatch("[가-힣]{4,}", f):
        return None
    for k in range(len(f) - 2, 1, -1):
        base = f[:k] if f[:k] in ind.todos else f[:k] + "하다" if f[:k] + "하다" in ind.todos else None
        if base:
            resto = lemas(f[k:], ind)
            # O resto precisa ser palavra de verdade, não uma terminação parecida com uma.
            if resto and len(resto) > 1 and resto not in _GENERICOS and f[k:].startswith(re.sub("(하|되)?다$", "", resto)[:2]) and len(re.sub("(하|되)?다$", "", resto)) > 1:
                return [base, resto]
            mais = partes(f[k:], ind)
            if mais:
                return [base, *mais]
    return None


_NUM = {"한": "하나", "두": "둘", "세": "셋", "네": "넷", "다섯": "다섯", "여섯": "여섯", "일곱": "일곱", "여덟": "여덟", "아홉": "아홉", "열": "열",
        "몇": "몇", "여러": "여러", "매": "매일"}
_CONTA = re.compile("(" + "|".join(_NUM) + ")(개|번|가지|명|살|시간|년|달|사람|권|마디|곳|원|메터|톤)")
_GENERICOS = ("하다", "되다", "시키다", "있다", "없다", "이다", "아니다", "보다", "주다", "가다", "오다")


def candidato(forma):
    """Melhor palpite de lema sem dicionário. Serve para contar frequências, não para ensinar."""
    f = re.sub(r"^[\d.,%]+", "", limpa(forma))
    if not re.fullmatch("[가-힣]+", f):
        return None
    d = nfd(f)
    for v in _GENERICOS:
        if d[0] == nfd(v)[0] and _e_verbo(d, v):
            return v
    for k in range(1, len(f)):  # X + 하다/되다
        for v in ("하다", "되다", "시키다"):
            if len(f[:k]) >= 1 and f[k] in "하한할함합해했되된될됨됩돼시" and _e_verbo(nfd(f[k:]), v):
                return f[:k] + v
    m = re.fullmatch(r"(.+?)(였|았|었)(다|습니다|고|으며|던|지만|을|는데)", f)
    if m:
        return m[1] + "다"
    for suf in re.findall(r"[^|]+", P_CASO):
        if f.endswith(suf) and len(f) - len(suf) >= (2 if len(suf) == 1 and suf not in "을를의에" else 1):
            b = f[: -len(suf)]
            if _particula_ok(b, suf):
                # Partículas empilhadas: 동지께서는, 대회에서도
                m = re.fullmatch("(.{2,}?)(께서|에서|에게|에)", b) if suf in "는도만의" else None
                return re.sub("(?<=..)들$", "", m[1] if m else b)
    return re.sub("(?<=..)들$", "", f)


_CASOS = """학교에서는 학교|학교에 학교|저는 저|사람들이 사람|책을 책|평양으로 평양|서울로 서울|동무에게 동무|학생입니다 학생|인민의 인민|공장에서 공장|15돐 돐
갑니다 가다|갔습니다 가다|하시였다 하다|하였습니다 하다|해서 하다|합니다 하다|되였다 되다|되는 되다|먹고있다 먹다|먹고싶습니다 먹다|먹는것이 먹다|먹을수 먹다
도와주었다 돕다|아름다운 아름답다|고마와서 고맙다|추워서 춥다|들었습니다 듣다|들으면 듣다|사는 살다|살면 살다|만드는 만들다|몰라서 모르다|불렀다 부르다|배웁시다 배우다|해보면서 하다
마시였다 마시다|마셨습니다 마시다|써서 쓰다|바빠서 바쁘다|왔다 오다|보내였다 보내다|지어 짓다|그런 그렇다|찾으시였다 찾다|있습니까 있다|읽으십시오 읽다|공부를 공부하다
봤다 보다|놉니다 놀다|이룩되였다 이룩하다|철저히 철저하다|끊임없이 끊임없다|3명의 명|놓은 놓다|만나서 만나다|비빔국수 -|가방 -|도서관 -|가수 -|되돌이 -|돼지고기 -|19일에 일|함께 -|하지만 -|사실은 -|1위를 -|반대로 -|전해지고있습니다 전하다|안겨주시며 안기다|사과가 사과"""


def _autoteste():
    casos = [c.rsplit(" ", 1) for l in _CASOS.splitlines() for c in l.split("|")]
    todos = {b for _, b in casos if b != "-"} | {"가", "수", "일", "만", "만나다", "놓다", "놀다", "이룩하다", "명의", "도", "물", "나", "이", "바다", "위하다", "사다", "갈다", "걷다", "보다"}
    ruins = [(f, b, r) for f, b in casos if (r := lemas(f, todos)) != (None if b == "-" else b)]
    for f, b, r in ruins:
        print(f"ERRO {f}: esperava {b}, veio {r}")
    for f, b in (("경공업공장들을", ["경공업", "공장"]), ("로씨야련방", ["로씨야", "련방"]), ("도서관에서", None)):
        if partes(f, {"경공업", "공장", "로씨야", "련방", "도서관", "관"}) != b:
            ruins.append((f, b, "partes"))
            print("ERRO em partes:", f, partes(f, {"경공업", "공장", "로씨야", "련방", "도서관", "관"}))
    print(f"{len(casos) - len(ruins)} de {len(casos)} casos certos")
    return not ruins


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(0 if _autoteste() else 1)
