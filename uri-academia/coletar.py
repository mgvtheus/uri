"""Coleta manchetes e estatísticas de vocabulário da imprensa da RPDC.

Uso:  python coletar.py            (manchetes + até 30 artigos novos da KCNA)
      python coletar.py --artigos 10
      python coletar.py --so-manchetes
      python coletar.py --offline    (só refaz os lemas e relatórios, depois de mudar palavras.txt)

Guarda apenas título, link e data das manchetes e CONTAGENS de palavras e padrões gramaticais.
O texto dos artigos é lido na memória e descartado: nunca vai para o disco.
"""
import argparse
import csv
import html
import json
import re
import sys
import threading
import time
import urllib.error
import urllib.request
import urllib.robotparser
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import coreano

RAIZ = Path(__file__).parent
CONTEUDO = RAIZ / "conteudo"
CORPUS = CONTEUDO / "_corpus"
NOTICIAS = RAIZ / "site" / "noticias.json"
AGENTE = "Mozilla/5.0 (compatible; leitor-educacional/1.0)"
KCNA, RODONG = "http://www.kcna.kp/", "http://www.rodong.rep.kp/ko/"
MAX_MANCHETES, INTERVALO, LIMITE = 60, 1.0, 20

# Padrões do estilo jornalístico, contados nos artigos. Servem para decidir a ordem das lições.
PADROES = {
    "-기 위하여 (para, a fim de)": r"기 ?위하여|기 ?위한|기 ?위해",
    "-을/를 위하여 (por, para)": r"[을를] ?위하여|[을를] ?위한",
    "-에 대하여 / 대한 (sobre)": r"에 ?대하여|에 ?대한|에 ?대해",
    "-에 즈음하여 (por ocasião de)": r"에 ?즈음하여|에 ?즈음한",
    "-에 의하여 / 의한 (por, conforme)": r"에 ?의하여|에 ?의한|에 ?의해",
    "-에 따라 / 따르면 (segundo)": r"에 ?따라|에 ?따르면|에 ?따른",
    "-로서 / -로써 (como; por meio de)": r"[가-힣]로서|[가-힣]로써",
    "-께서 (sujeito honorífico)": r"께서",
    "-시- (honorífico)": r"시였다|시며|시고|십니다|시는|하신",
    "-고있다 (estar fazendo)": r"고 ?있[다는으었습]",
    "-여/아/어 있다 (estado)": r"[여아어] ?있[다는으었습]",
    "-는것 (o que, o fato de)": r"[는은한된할될]것",
    "-ㄴ다 / -는다 (presente declarativo)": r"[한된간온준난른는]다(?=[.》\s])",
    "-였다 / -았다 / -었다 (passado)": r"[였았었]다(?=[.》\s])",
    "-면서 / -며 (enquanto, e)": r"[가-힣]면서|[가-힣]며(?=[\s,])",
    "-ㄹ데 대하여 (sobre como, ordem)": r"[할될갈]데 ?대[하한]",
    "-지 않다 / 못하다 (negação)": r"지 ?않|지 ?못하",
    "-ㄴ/는 가운데, -는 속에 (em meio a)": r"[는한된] ?가운데|[는한된] ?속에",
    "-라고 / -다고 (citação)": r"[가-힣](라고|다고) ?(말|하|강조|지적|언급|밝)",
}


class Educado:
    """Um pedido por vez a cada INTERVALO segundos por servidor, obedecendo ao robots.txt."""

    def __init__(self):
        self.geral, self.travas, self.proximo, self.robos = threading.Lock(), {}, {}, {}

    def _robo(self, base):
        if base not in self.robos:
            rp = urllib.robotparser.RobotFileParser()
            try:
                rp.parse(self._abre(base + "/robots.txt").splitlines())
            except urllib.error.HTTPError as e:
                # 403/404 aqui significa que o site não publica regras (o Rodong responde 403).
                rp.parse([]) if e.code < 500 else rp.parse(["User-agent: *", "Disallow: /"])
            self.robos[base] = rp
        return self.robos[base]

    @staticmethod
    def _abre(url):
        pedido = urllib.request.Request(url, headers={"User-Agent": AGENTE})
        with urllib.request.urlopen(pedido, timeout=LIMITE) as r:
            return r.read(6_000_000).decode("utf-8", "replace")

    def baixa(self, url):
        p = urlsplit(url)
        base = f"{p.scheme}://{p.netloc}"
        with self.geral:
            trava = self.travas.setdefault(base, threading.Lock())  # um site lento não segura o outro
        with trava:
            if not self._robo(base).can_fetch(AGENTE, url):
                raise PermissionError("bloqueado pelo robots.txt")
            espera = self.proximo.get(base, 0) - time.monotonic()
            self.proximo[base] = max(time.monotonic(), self.proximo.get(base, 0)) + INTERVALO
        if espera > 0:
            time.sleep(espera)
        return self._abre(url)


def texto_puro(trecho):
    trecho = re.sub(r"<br ?/?>|</p>", " ", trecho)
    return coreano.normaliza(html.unescape(re.sub(r"<[^>]+>", "", trecho)))


def manchetes(pagina, base, fonte):
    """[{t, u, f, d}] sem repetição. O mesmo padrão (link seguido da data) serve aos dois sites."""
    if fonte == "KCNA":
        padrao = r'<a href="(/kp/article/detail/[0-9a-f]{32})"[^>]*>(.*?)</a>(?:(?!<a ).){0,300}?(\d{4})\.(\d\d)\.(\d\d)'
    else:
        padrao = r'<a href="(index\.php\?MT[^"]+)"[^>]*>(.*?)</a>(?:(?!<a ).){0,300}?(\d{4})\.(\d\d)\.(\d\d)'
    vistos, saida = set(), []
    for m in re.finditer(padrao, pagina, re.S):
        t, u = texto_puro(m[2]), urljoin(base, html.unescape(m[1]))
        t = re.sub(r"^(.{5,}) \1$", r"\1", t)  # o Rodong repete o título do destaque
        if len(t) < 5 or t in vistos or u in vistos:
            continue
        vistos |= {t, u}
        item = {"t": t, "u": u, "f": fonte, "d": f"{m[3]}-{m[4]}-{m[5]}"}
        if fonte == "KCNA":
            item["es"] = u.replace("/kp/article/", "/es/article/")
        saida.append(item)
    return saida


def lemas_do_curso():
    """Lemas de palavras.txt e apoio.txt. Arquivo ausente ou linha incompleta não atrapalha."""
    s = set()
    for nome in ("palavras.txt", "apoio.txt"):
        arq = CONTEUDO / nome
        if arq.exists():
            for linha in arq.read_text(encoding="utf-8").splitlines():
                linha = linha.strip()
                if linha and not linha.startswith(("//", "#")) and "|" in linha:
                    s.add(linha.split("|")[0].strip())
    return s


def grava(arq, texto):
    """Escreve ao lado e troca no fim, para uma falha não deixar o arquivo pela metade."""
    arq.parent.mkdir(parents=True, exist_ok=True)
    tmp = arq.with_suffix(arq.suffix + ".tmp")
    tmp.write_text(texto, encoding="utf-8", newline="\n")
    tmp.replace(arq)


def le_estado():
    arq = CORPUS / "estado.json"
    if arq.exists():
        return json.loads(arq.read_text(encoding="utf-8"))
    return {"vistos": [], "formas": {}, "padroes": {}}


def le_artigo(rede, url):
    """(contagem de formas, contagem de padrões). O texto morre ao fim desta função."""
    pagina = rede.baixa(url)
    corpo = re.search(r"<article>(.*?)</article>", pagina, re.S)
    paragrafos = re.findall(r"<p>(.*?)</p>", corpo[1] if corpo else "", re.S)
    texto = texto_puro(" ".join(p + " " for p in paragrafos if "조선중앙통신)" not in p)).replace("(끝)", "")
    if len(texto) < 40:
        raise ValueError("página sem texto de artigo")
    formas = Counter(f for p in coreano.palavras(texto) if re.search("[가-힣]", f := coreano.limpa(p)))
    return formas, Counter({n: len(re.findall(r, texto)) for n, r in PADROES.items()})


def soma(destino, contagem):
    for k, n in contagem.items():
        if n:
            c = destino.setdefault(k, [0, 0])
            c[0] += n
            c[1] += 1


def csv_texto(cabecalho, linhas):
    import io

    b = io.StringIO()
    w = csv.writer(b, lineterminator="\n")
    w.writerow(cabecalho)
    w.writerows(linhas)
    return "\ufeff" + b.getvalue()  # com BOM, o Excel abre o coreano certo


def relatorio(estado, curso):
    """Agrupa as formas por lema (do curso, ou um palpite) e grava os CSV."""
    freq = {}
    for forma, (n, arts) in estado["formas"].items():
        lema = coreano.lemas(forma, curso)
        chave = (lema, True) if lema else (coreano.candidato(forma) or forma, False)
        x = freq.setdefault(chave, [0, 0, Counter()])
        x[0] += n
        x[1] = max(x[1], arts)  # mínimo garantido: as formas podem cair nos mesmos artigos
        x[2][forma] += n
    ordem = sorted(freq.items(), key=lambda i: (-i[1][0], i[0][0]))
    grava(CORPUS / "frequencia.csv", csv_texto(
        ["lema", "contagem", "artigos_no_minimo", "no_curso", "formas_vistas"],
        [[l, n, a, "sim" if c else "não", " ".join(f for f, _ in fs.most_common(4))] for (l, c), (n, a, fs) in ordem]))
    grava(CORPUS / "gramatica.csv", csv_texto(
        ["padrao", "contagem", "artigos"],
        sorted(([p, *c] for p, c in estado["padroes"].items()), key=lambda x: -x[1])))
    return ordem


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Coleta manchetes e frequências da KCNA e do Rodong Sinmun.")
    ap.add_argument("--artigos", type=int, default=30, help="máximo de artigos novos da KCNA (padrão 30)")
    ap.add_argument("--so-manchetes", action="store_true")
    ap.add_argument("--offline", action="store_true", help="não acessa a internet")
    a = ap.parse_args()
    rede, curso = Educado(), lemas_do_curso()
    print(f"{len(curso)} lemas no curso.")

    def inicio(par):
        url, fonte = par
        for tentativa in (1, 2):
            try:
                return manchetes(rede.baixa(url), url, fonte)
            except PermissionError as e:
                print(f"{fonte}: {e}")
                break
            except Exception as e:
                print(f"{fonte}: falhou na tentativa {tentativa} ({e!r})")
        return []

    kcna, rodong = [], []
    if not a.offline:
        with ThreadPoolExecutor(2) as ex:
            kcna, rodong = ex.map(inicio, [(KCNA, "KCNA"), (RODONG, "Rodong Sinmun")])
        print(f"Manchetes: {len(kcna)} da KCNA, {len(rodong)} do Rodong Sinmun.")

    recente = lambda l: sorted(l, key=lambda x: x["d"], reverse=True)
    metade = MAX_MANCHETES // 2
    k, r = recente(kcna), recente(rodong)
    nk = min(len(k), max(metade, MAX_MANCHETES - len(r)))
    itens = recente(k[:nk] + r[:MAX_MANCHETES - nk])
    if NOTICIAS.exists() and not (kcna and rodong):
        # Um site caiu: as manchetes antigas dele continuam valendo.
        novos = {i["f"] for i in itens}
        antigos = [i for i in json.loads(NOTICIAS.read_text(encoding="utf-8"))["itens"] if i["f"] not in novos]
        itens = recente(itens + antigos)[:MAX_MANCHETES]
    if itens:
        for i in itens:
            i["tk"] = [[p, coreano.lemas(p, curso)] for p in coreano.palavras(i["t"])]
        if kcna or rodong or a.offline:
            agora = datetime.now(timezone.utc).isoformat(timespec="seconds")
            if a.offline:
                agora = json.loads(NOTICIAS.read_text(encoding="utf-8"))["atualizado"]
            grava(NOTICIAS, json.dumps({"atualizado": agora, "itens": itens}, ensure_ascii=False, separators=(",", ":")))
            print(f"Gravei {len(itens)} manchetes em {NOTICIAS.relative_to(RAIZ)}")

    estado = le_estado()
    if not (a.so_manchetes or a.offline):
        vistos = set(estado["vistos"])
        fila = [i["u"] for i in k if i["u"].rsplit("/", 1)[1] not in vistos][: max(0, a.artigos)]

        def um(url):
            try:
                return url, le_artigo(rede, url)
            except Exception as e:
                print(f"  pulei {url[-8:]}: {e!r}")
                return url, None

        with ThreadPoolExecutor(3) as ex:
            lidos = [x for x in ex.map(um, fila) if x[1]]
        for url, (formas, padroes) in lidos:
            soma(estado["formas"], formas)
            soma(estado["padroes"], padroes)
            estado["vistos"].append(url.rsplit("/", 1)[1])
        if lidos:
            grava(CORPUS / "estado.json", json.dumps(estado, ensure_ascii=False, separators=(",", ":")))
        print(f"Artigos novos: {len(lidos)} de {len(fila)}. Total já contado: {len(estado['vistos'])}.")
    if not estado["formas"]:
        return
    ordem = relatorio(estado, curso)
    total, sabe = sum(x[0] for _, x in ordem), sum(x[0] for (_, c), x in ordem if c)
    print(f"O curso cobre {sabe / total:.0%} das {total} palavras lidas.")
    print("Frequentes que faltam:", ", ".join(f"{l} ({x[0]})" for (l, c), x in [o for o in ordem if not o[0][1]][:30]))


if __name__ == "__main__":
    main()
