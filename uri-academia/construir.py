"""Transforma os textos de conteudo/ no arquivo site/dados.js e atualiza a versão do app.

Uso:  python construir.py
Só usa a biblioteca padrão. Se o Pillow estiver instalado, também desenha os ícones.
Gravações de um falante nativo: coloque arquivos em conteudo/gravacoes/ com o próprio texto
no nome (ex.: "안녕하십니까.mp3"). Elas passam a tocar no lugar da voz sintética.
"""
import hashlib
import json
import re
import shutil
import sys
import coreano
from pathlib import Path

RAIZ = Path(__file__).parent
CONTEUDO, SITE = RAIZ / "conteudo", RAIZ / "site"
CLASSES = {"s": "substantivo", "v": "verbo", "a": "adjetivo", "d": "advérbio", "n": "número ou contador",
           "p": "pronome ou demonstrativo", "x": "expressão"}
CLASSES_EN = {"s": "noun", "v": "verb", "a": "adjective", "d": "adverb", "n": "number or counter",
              "p": "pronoun or demonstrative", "x": "expression"}
erros = []
LINGUA = "pt"  # "en": lê de conteudo/en/ o que houver lá (mesmo coreano, explicações em inglês)


def linhas(nome):
    arq = CONTEUDO / nome
    if LINGUA == "en" and (CONTEUDO / "en" / nome).exists():
        arq = CONTEUDO / "en" / nome
    if not arq.exists():
        erros.append(f"falta o arquivo {nome}")
        return
    for n, l in enumerate(arq.read_text(encoding="utf-8-sig").splitlines(), 1):
        l = l.strip()
        if l and not l.startswith("//"):
            yield f"{nome}:{n}", l


def campos(l):
    return [x.strip() for x in l.split("|")]


def frase(txt, lemas, onde):
    """'저는=저 갑니다=가다.' -> [[forma, lema, pontuação], ...]"""
    saida = []
    for ped in txt.split():
        m = re.fullmatch(r"([^=]+?)(?:=([^=]+?))?([.,?!:]*)", ped)
        if not m:
            erros.append(f"{onde}: não entendi '{ped}'")
            continue
        forma, lema, p = m[1], m[2], m[3]
        lema = lema or forma.strip("《》〈〉()")
        if lema not in lemas:
            erros.append(f"{onde}: '{lema}' não está em palavras.txt nem em apoio.txt")
        saida.append([forma, lema, p])
    return saida


def ler():
    unidades, brutas, apoio = [], [], {}
    for onde, l in linhas("palavras.txt"):
        if l.startswith("#"):
            unidades.append(l[1:].strip())
            continue
        c = campos(l)
        if len(c) not in (5, 6) or c[1] not in CLASSES or not unidades:
            erros.append(f"{onde}: linha fora do formato")
            continue
        brutas.append((onde, len(unidades) - 1, c + [""] * (6 - len(c))))
    for onde, l in linhas("apoio.txt"):
        c = campos(l)
        apoio[c[0]] = c[1] if len(c) > 1 else ""
    nivel = {}
    for onde, u, c in brutas:
        if c[0] in nivel or c[0] in apoio:
            erros.append(f"{onde}: '{c[0]}' repetida")
        nivel.setdefault(c[0], u)
    lemas = set(nivel) | set(apoio)
    palavras = []
    for onde, u, (h, cl, pt, fr, tr, dica) in brutas:
        f = frase(fr, lemas, onde)
        if h not in [t[1] for t in f]:
            erros.append(f"{onde}: a frase não usa '{h}'")
        for t in f:
            if nivel.get(t[1], 0) > u:
                erros.append(f"{onde}: '{t[1]}' só é ensinada depois")
        p = {"h": h, "c": cl, "pt": pt, "f": f, "ft": tr, "u": u}
        if dica:
            p["d"] = dica
        palavras.append(p)

    gramatica = []
    for onde, l in linhas("gramatica.txt"):
        if l.startswith("="):
            t, s = (campos(l[1:]) + [""])[:2]
            # O id vem do título: mudar o título reinicia o progresso da lição.
            gramatica.append({"id": hashlib.sha1(t.encode()).hexdigest()[:6], "t": t, "s": s, "i": [], "x": [], "e": [], "q": []})
            continue
        tipo, *c = campos(l)
        g = gramatica[-1]
        if tipo == "t":
            g["i"].append(" | ".join(c))
        elif tipo == "x" and len(c) == 3:
            g["x"].append({"m": c[0], "b": c[1], "p": c[2]})
        elif tipo == "e" and len(c) == 2:
            g["e"].append({"f": frase(c[0], lemas, onde), "ft": c[1]})
        elif tipo == "q" and len(c) == 4 and c[0].count("___") == 1:
            g["q"].append({"f": c[0], "c": c[1], "o": [x.strip() for x in c[2].split(";")], "ft": c[3]})
        else:
            erros.append(f"{onde}: linha de gramática fora do formato")
    for g in gramatica:
        if not (g["i"] and len(g["e"]) >= 3 and len(g["q"]) >= 2):
            erros.append(f"gramatica.txt: lição incompleta: {g['t']}")

    textos = []
    for onde, l in linhas("textos.txt"):
        c = campos(l.lstrip("="))
        if l.startswith("="):
            if len(c) < 4:
                erros.append(f"{onde}: faltam alternativas")
                c += [""] * 4
            textos.append({"t": c[0], "q": c[1], "o": c[2:], "l": []})
        elif len(c) == 3:
            textos[-1]["l"].append({"q": c[0], "f": frase(c[1], lemas, onde), "ft": c[2]})
        else:
            erros.append(f"{onde}: linha fora do formato")

    musicas = []
    for onde, l in linhas("musicas.txt"):
        c = campos(l.lstrip("="))
        if l.startswith("="):
            c += [""] * (4 - len(c))
            musicas.append({"t": c[0], "pt": c[1], "k": c[2], "u": c[3], "n": [], "g": [], "l": []})
        elif c[0] in ("n", "g") and len(c) >= 2:
            musicas[-1][c[0]].append(" | ".join(c[1:]))
        elif c[0] == "l" and len(c) == 3:
            if musicas[-1]["k"] not in ("tradicional", "traditional"):
                erros.append(f"{onde}: letra só em canção tradicional (domínio público)")
            musicas[-1]["l"].append({"f": frase(c[1], lemas, onde), "ft": c[2]})
        else:
            erros.append(f"{onde}: linha fora do formato")

    aulas = []
    for onde, l in linhas("aulas.txt"):
        c = campos(l)
        aulas.append({"t": c[0], "u": c[1], "n": c[2], "p": [x for x in c[3].split() if x in nivel] if len(c) > 3 else []})

    alfabeto = []
    for onde, l in linhas("alfabeto.txt"):
        c = campos(l.lstrip("#"))
        if l.startswith("#"):
            alfabeto.append({"t": c[0], "i": c[1] if len(c) > 1 else "", "l": []})
        elif len(c) == 5:
            alfabeto[-1]["l"].append(dict(zip(("h", "n", "s", "e", "p"), c)))
        else:
            erros.append(f"{onde}: linha fora do formato")
    return dict(unidades=unidades, palavras=palavras, apoio=apoio, gramatica=gramatica, textos=textos,
                musicas=musicas, aulas=aulas, alfabeto=alfabeto, classes=CLASSES_EN if LINGUA == "en" else CLASSES)


def hanja(d):
    """Lições de raízes. Confere se cada palavra, lida raiz por raiz, é mesmo uma palavra do curso."""
    sabe = {p["h"] for p in d["palavras"]} | set(d["apoio"])
    licoes, raiz, palavras, fora = [], {}, {}, []
    eh = lambda c: "一" <= c <= "鿿"
    for onde, l in linhas("hanja.txt"):
        if l[0] == "+":
            _, c, som, pt = l.split(" ", 3)
            if c in raiz:
                erros.append(f"{onde}: {c} repetida")
            raiz[c] = [som, pt]
            continue
        c = campos(l.lstrip("#? "))
        if l[0] == "#":
            licoes.append({"t": c[0], "i": c[1], "r": [], "q": []})
        elif l[0] == "?":
            licoes[-1]["q"].append({"c": c[0], "pt": c[1]})
        else:
            if c[0] in raiz:
                erros.append(f"{onde}: {c[0]} repetida")
            raiz[c[0]] = [c[1].split()[-1], c[2]]
            licoes[-1]["r"].append({"c": c[0], "k": c[1], "s": c[1].split()[-1], "pt": c[2], "w": [], "_": (onde, c[3].split())})
    def le(t):
        for c in t:
            if eh(c) and c not in raiz:
                fora.append(c)
        return "".join(raiz[c][0] if c in raiz else c for c in re.sub(r"[一-鿿]\((.)\)", r"\1", t))
    for x in licoes:
        for r in x["r"]:
            onde, ws = r.pop("_")
            for w in ws:
                h, limpo = le(w), re.sub(r"\(.\)", "", w)
                l = next((h + f for f in ("", "하다", "되다", "적", "히") if h + f in sabe), None)
                if not l:
                    erros.append(f"{onde}: {w} = {h} não está no curso")
                    continue
                r["w"].append(l)
                palavras.setdefault(l, limpo + l[len(h):])
                if palavras[l] != limpo + l[len(h):]:
                    erros.append(f"{onde}: {l} escrito de dois jeitos: {palavras[l]} e {w}")
            if len(r["w"]) < 2:
                erros.append(f"{onde}: {r['c']} precisa de 2 palavras")
        for q in x["q"]:
            q["h"] = le(q["c"])
    if fora:
        erros.append("hanja.txt: raízes sem som: " + " ".join(sorted(set(fora))))
    usadas = {c for t in palavras.values() for c in t if eh(c)} | {c for x in licoes for q in x["q"] for c in q["c"]}
    d["hanja"], d["raizes"], d["emhanja"] = licoes, {c: v for c, v in raiz.items() if c in usadas}, palavras


def frequencias(d):
    """Quantas vezes cada palavra apareceu nos textos contados por coletar.py."""
    arq = CONTEUDO / "_corpus" / "estado.json"
    if not arq.exists():
        return
    estado, conta = json.loads(arq.read_text(encoding="utf-8")), {}
    sabe = {p["h"] for p in d["palavras"]} | set(d["apoio"])
    for forma, (n, _) in estado["formas"].items():
        l = coreano.lemas(forma, sabe)
        conta[l] = conta.get(l, 0) + n
    for p in d["palavras"]:
        if conta.get(p["h"]):
            p["n"] = conta[p["h"]]
    d["lidos"] = len(estado["vistos"])
    # Quantas vezes cada palavra aparece nos livros escolares da RPDC (só a contagem, sem texto).
    livros = CONTEUDO / "_corpus" / "livros.json"
    if livros.exists():
        lv = json.loads(livros.read_text(encoding="utf-8"))
        for p in d["palavras"]:
            if lv["conta"].get(p["h"]):
                p["nl"] = lv["conta"][p["h"]]
        d["livros"] = lv["livros"]


def canal(d):
    """Músicas do canal, analisadas por canal.py. Só contagens de palavras do curso; a letra não passa por aqui."""
    arq = CONTEUDO / "_corpus" / "canal.json"
    if not arq.exists():
        return []
    sabe = {p["h"] for p in d["palavras"]} | set(d["apoio"])
    licao = lambda t: next((i for i, g in enumerate(d["gramatica"]) if g["t"].startswith(t)), None)
    saida = []
    for m in json.loads(arq.read_text(encoding="utf-8")):
        g = [licao(t) for t in m["g"]]
        if None in g:
            erros.append(f"canal.json: lição não encontrada para {m['t']}: {m['g']}")
        saida.append({"t": m["t"], "pt": m["pt"], "v": m["v"], "d": m["d"], "n": m["n"], "g": sorted(x for x in g if x is not None), **({"i_": m["i"]} if "i" in m else {}),
                      "w": {l: n for l, n in sorted(m["w"].items(), key=lambda x: (-x[1], x[0])) if l in sabe}})
    return saida


def gravacoes():
    origem, destino = CONTEUDO / "gravacoes", SITE / "audio"
    indice = {}
    if origem.exists():
        destino.mkdir(exist_ok=True)
        for a in sorted(origem.glob("*.mp3")):
            nome = hashlib.sha1(a.read_bytes()).hexdigest()[:12] + ".mp3"
            shutil.copyfile(a, destino / nome)
            indice[re.sub(r"[\s.,?!]", "", a.stem)] = nome
    return indice


def icones():
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return
    fonte = Path("C:/Windows/Fonts/malgunbd.ttf")
    if not fonte.exists():
        return
    for nome, lado, escala in (("icone-180", 180, .46), ("icone-192", 192, .46), ("icone-512", 512, .46), ("icone-mascara-512", 512, .36)):
        img = Image.new("RGB", (lado, lado), "#1d3f72")
        d = ImageDraw.Draw(img)
        d.rectangle((0, lado * .84, lado, lado), fill="#c9402f")
        d.text((lado / 2, lado * .44), "우리", font=ImageFont.truetype(str(fonte), int(lado * escala)), fill="#fff9ee", anchor="mm")
        img.save(SITE / f"{nome}.png")


def sentidos(d, onde=""):
    vistos = {}
    for p in d["palavras"]:  # escrever a palavra a partir da tradução exige sentidos diferentes
        if p["pt"].lower() in vistos:
            erros.append(f"{onde}'{p['h']}' e '{vistos[p['pt'].lower()]}' têm a mesma tradução: {p['pt']}")
        vistos[p["pt"].lower()] = p["h"]


def ingles(pt):
    """A mesma base em inglês: o coreano tem de ser idêntico ao do português, só mudam as explicações."""
    global LINGUA
    LINGUA = "en"
    d = ler()
    if [p["h"] for p in d["palavras"]] != [p["h"] for p in pt["palavras"]] or [p["f"] for p in d["palavras"]] != [p["f"] for p in pt["palavras"]]:
        erros.append("en/palavras.txt: as palavras ou frases coreanas não batem com palavras.txt")
    for k in ("gramatica", "textos", "unidades", "musicas", "aulas"):
        if len(d[k]) != len(pt[k]):
            erros.append(f"en: {k} tem {len(d[k])} itens e o português tem {len(pt[k])}")
    titulos = {}
    for _, l in linhas("canal.txt"):
        c = campos(l)
        if len(c) == 2:
            titulos[c[0]] = c[1]
    d["canal"] = [{**m, "pt": titulos.get(m["t"], m["pt"])} for m in pt["canal"]]
    hanja(d)
    frequencias(d)
    sentidos(d, "en: ")
    LINGUA = "pt"
    return d


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    d = ler()
    d["canal"] = canal(d)
    hanja(d)
    frequencias(d)
    sentidos(d)
    en = ingles(d) if (CONTEUDO / "en" / "palavras.txt").exists() else None
    if erros:
        sys.exit(f"{len(erros)} problema(s). Corrija antes de continuar:\n" + "\n".join(erros[:60]))
    d["gravacoes"] = gravacoes()
    if not (SITE / "icone-512.png").exists() or "--icones" in sys.argv:
        icones()
    (SITE / "dados.js").write_text("const DADOS=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    if en:
        en["gravacoes"] = d["gravacoes"]
        (SITE / "dados-en.js").write_text("const DADOS=" + json.dumps(en, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    # A versão muda quando qualquer arquivo do app muda, para os aparelhos se atualizarem.
    for f in SITE.glob("*.js*"):
        if re.search(r"sb_secret_\w{8}", f.read_text(encoding="utf-8")):
            sys.exit(f"PARE: há uma chave secreta do Supabase em {f.name}. Apague-a do arquivo e gere outra no painel.")
    url = re.search(r'url:\s*"(.*?)"', (SITE / "config.js").read_text(encoding="utf-8"))[1]
    print("Contas:", "ligadas em " + url if re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co/*", url) else "DESLIGADAS. Em site/config.js falta o endereço https://xxxx.supabase.co do projeto.")
    casca = [f for f in sorted(SITE.iterdir()) if f.is_file() and not f.name.startswith(".") and f.name not in ("sw.js", "noticias.json")]
    versao = hashlib.sha1(b"".join(f.read_bytes() for f in casca)).hexdigest()[:10]
    sw = (SITE / "sw.js").read_text(encoding="utf-8")
    (SITE / "sw.js").write_text(re.sub(r'const VERSAO = ".*?"', f'const VERSAO = "{versao}"', sw), encoding="utf-8")
    print(f"{len(d['palavras'])} palavras em {len(d['unidades'])} unidades, {len(d['gramatica'])} lições, {len(d['textos'])} textos, {sum(len(x['r']) for x in d['hanja'])} raízes hanja, "
          f"{len(d['musicas'])} canções comentadas, {len(d['canal'])} músicas do canal, {len(d['gravacoes'])} gravações. Versão {versao}")


if __name__ == "__main__":
    main()
