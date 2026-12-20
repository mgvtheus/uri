"""Analisa as músicas do canal Songs from the DPRK e grava só contagens, nunca a letra.

Uso:  python canal.py                (lê as descrições no YouTube; precisa do yt-dlp e demora uns 15 minutos)
      python canal.py --de PASTA     (usa arquivos .jsonl já baixados pelo yt-dlp)

Para cada música de conteudo/canal.txt: vídeo, duração, versão instrumental, quantas vezes cada palavra aparece
e quais lições de gramática ela ilustra. Resultado em conteudo/_corpus/canal.json, usado pelo construir.py.
Rode de novo depois de acrescentar muitas palavras ao curso.
"""
import json
import re
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path

import coreano
from coletar import CONTEUDO, CORPUS, grava, lemas_do_curso

CANAL = "https://www.youtube.com/@SongsfromtheDPRK/videos"
F = r"(?=[\s!.,]|$)"
# começo do título da lição -> padrão no texto
LICOES = {
    "Nas canções: vontade e convite": rf"(?:가|하|되|나|들|키|내|모시|날려 ?가|않으)(?:리라|리){F}|(?:가|추|하|들|키|르)자{F}|[가나하르]세{F}",
    "Nas canções: emoção e chamado": rf"[가-힣]{{2,}}네{F}|(?:빛나|있어|들어|하여|해|울려|가거)라{F}|[가-힣]이여{F}",
    "Ao mesmo tempo": rf"[르리치고키하나우]며{F}",
    "Mesmo que": rf"(?:어|아|여|해|려|쳐|워)도{F}",
    "Marcar o objeto": rf"[가-힣][을를]{F}",
    "Lugar, destino": rf"[가-힣](?:에|에서){F}",
    "E, mas": rf"(?:안|믿|들|잡|솟|치|싣|넘|지니|모시)고{F}",
    "Se, quando": rf"(?:하|가|으|나|르)면{F}",
    "Mostrar respeito": r"께서|으?시(?:네|며|는|고)|신다",
    "O estilo escrito": rf"(?:난|간|한|친|린|른|온|진|는)다{F}",
    "Sobre e para": r"위하여|위해|위한",
    "Negar uma ação": r"지 ?(?:않|못|말)|[가-힣]치 ?(?:않|못)",
}


def baixa(pasta):
    subprocess.run([sys.executable, "-m", "yt_dlp", "--skip-download", "--ignore-errors", "--sleep-requests", "0.3", "--print-to-file",
                    "%(.{id,title,description,duration,playable_in_embed})j", str(pasta / "v.jsonl"), CANAL], check=False)


def chave(t):
    return re.sub(r"[\s().\d０-９]", "", t)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if "--de" in sys.argv:
        pasta = Path(sys.argv[sys.argv.index("--de") + 1])
    else:
        pasta = Path(tempfile.mkdtemp())
        baixa(pasta)
    videos = {}
    for arq in pasta.glob("*.jsonl"):
        for l in arq.read_text(encoding="utf-8").splitlines():
            v = json.loads(l)
            videos[v["id"]] = v
    if not videos:
        sys.exit("Nenhum vídeo lido. Instale ou atualize o yt-dlp: pip install -U yt-dlp")
    titulos = {}
    for l in (CONTEUDO / "canal.txt").read_text(encoding="utf-8").splitlines():
        if "|" in l and not l.startswith("//"):
            ko, pt = (x.strip() for x in l.split("|"))
            titulos[chave(ko)] = (ko, pt)
    curso, musicas, fora = lemas_do_curso(), {}, Counter()
    for v in videos.values():
        d = v["description"] or ""
        m = re.search(r"Kor\w*\s+tit\w*[.: ]+(.*)", d)
        k = chave(m[1]) if m else ""
        if k not in titulos or not v["playable_in_embed"] or re.search(r"Eng?li?sh", v["title"]):
            continue
        x = musicas.setdefault(k, {"t": titulos[k][0], "pt": titulos[k][1]})
        if "nstru" in v["title"]:
            x["i"] = v["id"]
        elif "v" not in x:
            x["v"], x["d"] = v["id"], v["duration"]
        else:
            continue
        if "w" not in x:
            letra = [l for l in d.splitlines() if re.search("[가-힣]", l) and "itle" not in l and "itel" not in l]
            formas = [coreano.limpa(p) for l in letra for p in coreano.palavras(l) if re.search("[가-힣]", p)]
            if len(formas) < 20:
                continue
            lem = [coreano.lemas(p, curso) for p in formas]
            x["n"], x["w"] = len(formas), dict(Counter(l for l in lem if l).most_common())
            fora.update(coreano.candidato(p) or p for p, l in zip(formas, lem) if not l)
            x["g"] = [t for t, r in LICOES.items() if len(re.findall(r, "\n".join(letra))) >= (2 if t in ("Marcar o objeto", "Lugar, destino") else 1)]
    boas = [x for x in musicas.values() if "v" in x and "w" in x]
    grava(CORPUS / "canal.json", json.dumps(boas, ensure_ascii=False, separators=(",", ":")))
    n = sum(x["n"] for x in boas)
    print(f"{len(boas)} músicas de {len(titulos)}. O curso cobre {sum(sum(x['w'].values()) for x in boas) / n:.0%} das {n} palavras.")
    print("Sem vídeo cantado ou sem letra:", [t[0] for k, t in titulos.items() if not any(b["t"] == t[0] for b in boas)])
    print("Frequentes que faltam:", ", ".join(f"{w} ({c})" for w, c in fora.most_common(60)))


if __name__ == "__main__":
    main()
