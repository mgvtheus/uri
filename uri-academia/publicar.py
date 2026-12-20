"""Confere tudo, envia ao GitHub e publica o portal na Vercel.

Uso:  python publicar.py "o que mudou"

Precisa de Git e Node, com o acesso ao GitHub e à Vercel já feito neste computador.
Nunca envia .env, .vercel nem zips, e para se achar uma chave secreta.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
REPO = "https://github.com/mgvtheus/uri.git"
PASTA = "uri-academia"
FORA = shutil.ignore_patterns(".env*", ".vercel", "__pycache__", "*.zip", ".git")


def roda(*cmd, pasta=AQUI):
    print(">", " ".join(cmd[:4]), flush=True)
    exe = shutil.which(cmd[0]) or sys.exit(f"Não achei o programa {cmd[0]}.")
    r = subprocess.run([exe, *cmd[1:]], cwd=pasta, capture_output=True, text=True, encoding="utf-8", errors="replace", env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
    if r.returncode:
        sys.exit(f"Parou aqui, e os passos seguintes não foram feitos:\n{(r.stdout + r.stderr)[-1500:]}")
    return r.stdout


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) < 2:
        sys.exit('Diga o que mudou: python publicar.py "Aula nova da Voice of Korea"')
    print(roda(sys.executable, "construir.py"))
    for t in sorted((AQUI / "testes").glob("*.test.js")):
        roda("node", str(t))
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        clone = Path(tmp) / "uri"
        roda("git", "clone", "--depth", "1", REPO, str(clone))
        shutil.copytree(AQUI, clone / PASTA, ignore=FORA, dirs_exist_ok=True)
        for f in (clone / PASTA).rglob("*"):
            if f.is_file() and re.search(rb"sb_secret_\w{8}", f.read_bytes()):
                sys.exit(f"PARE: há uma chave secreta em {f.relative_to(clone)}.")
        roda("git", "add", "-A", pasta=clone)
        if roda("git", "status", "--porcelain", pasta=clone).strip():
            quem = ["-c", "user.name=mgvtheus", "-c", "user.email=42505253+mgvtheus@users.noreply.github.com"]
            roda("git", *quem, "commit", "-m", sys.argv[1], pasta=clone)
            roda("git", "push", "origin", "HEAD:main", pasta=clone)
        else:
            print("GitHub já estava igual.")
    roda("npx", "--yes", "vercel", "--prod", "--yes", pasta=AQUI / "site")
    print("Publicado: https://uri-academia.vercel.app")


if __name__ == "__main__":
    main()
