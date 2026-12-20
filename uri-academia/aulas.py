"""Confere se a Voice of Korea publicou aulas novas de coreano ("Lessons of Korean Language").

Uso:  python aulas.py            (mostra as aulas que ainda não foram vistas)
      python aulas.py --marca    (o mesmo, e anota todas como vistas; use só depois de publicar as novas)

Só lê a lista: código, título e data. O vídeo continua no site da emissora.
"""
import html
import json
import re
import sys
import urllib.request
from pathlib import Path

LISTA = "http://www.vok.rep.kp/index.php/Colist/korelist/35/en"
VIDEO = "http://www.vok.rep.kp/index.php/detail_com/vi_video/"
CONTEUDO = Path(__file__).parent / "conteudo"
VISTAS = CONTEUDO / "_corpus" / "aulas_vistas.json"


def extrai(pagina):
    """[(código, título, data)] da mais nova para a mais antiga."""
    saida = []
    for linha in re.findall(r"<tr class=\"odd gradeX\">(.*?)</tr>", pagina, re.S):
        m = re.search(r"overlay-wrapper'[^>]*vi_video/(\w+)'>(.*?)<i ", linha, re.S)
        d = re.search(r"(\d{4})\.(\d{1,2})\.(\d{1,2})", linha)
        if m and d:
            titulo = re.sub(r"<[^>]+>|\s+", " ", html.unescape(m[2]).replace("\xa0", " ")).strip()
            saida.append((m[1], titulo, "{}-{:0>2}-{:0>2}".format(*d.groups())))
    return saida


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        with urllib.request.urlopen(LISTA, timeout=90) as r:
            lista = extrai(r.read().decode("utf-8", "replace"))
    except OSError as e:
        sys.exit(f"ERRO: o site da Voice of Korea não respondeu ({e}).")
    if not lista:
        sys.exit("ERRO: nenhuma aula encontrada. A página da Voice of Korea deve ter mudado; ajuste extrai().")
    vistas = set(json.loads(VISTAS.read_text(encoding="utf-8"))) if VISTAS.exists() else set()
    no_portal = (CONTEUDO / "aulas.txt").read_text(encoding="utf-8")
    novas = [a for a in lista if a[0] not in vistas]
    print(f"{len(lista)} aulas na lista. A mais recente é de {lista[0][2]}.")
    print("NOVAS:" if novas else "NENHUMA AULA NOVA")
    for codigo, titulo, data in novas:
        print(f"{data} | {titulo} | {VIDEO}{codigo}" + (" | JÁ ESTÁ em aulas.txt, falta publicar" if codigo in no_portal else ""))
    if "--marca" in sys.argv:
        VISTAS.write_text(json.dumps(sorted(vistas | {a[0] for a in lista}), indent=0), encoding="utf-8")


if __name__ == "__main__":
    main()
