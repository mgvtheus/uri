# Portal Uri Academia

Site que também se instala no celular. Ensina o coreano de Pyongyang a partir do português.
Você só precisa de Python para manter o conteúdo. Não há nada para compilar.

## Ver no seu computador

```
python construir.py
python -m http.server 8000 --directory site
```

Abra http://localhost:8000.

## Mudar o conteúdo

Os textos ficam em `conteudo/`, e o formato está em `conteudo/FORMATO.md`. Depois de editar, rode `python construir.py`: ele confere tudo, aponta a linha de cada erro e atualiza a versão, para os celulares baixarem a novidade.

- **Manchetes novas:** `python coletar.py`, depois `python construir.py` e publique. Ele guarda só o título, o link e a contagem de palavras, nunca o artigo. No fim, mostra as palavras frequentes que ainda faltam no curso.
- **Mais vocabulário:** `python coletar.py --fundo 6` lê também as páginas antigas da KCNA, o Rodong e a Voice of Korea (leva uns 15 minutos) e atualiza `conteudo/_corpus/frequencia.csv`. As unidades “Leitura” de `palavras.txt` estão em ordem de frequência, com uma palavra do dia a dia a cada três da imprensa.
- **Raízes hanja:** ficam em `conteudo/hanja.txt` (o formato está no alto do arquivo). `construir.py` lê cada palavra raiz por raiz e recusa a que não der o hangul de uma palavra do curso.
- **Livros escolares da RPDC:** 25 lições de gramática, as unidades “Vida e livros”, “Livros” e as unidades por matéria (matemática, física, química, biologia, geografia, história, informática, máquinas, música e arte, céu e espaço), as raízes hanja e os provérbios foram escritos a partir dos livros das séries 1 a 6 do ensino médio (교육도서출판사, 2011 e 2012). As palavras novas foram escolhidas pela frequência em 101 livros com texto legível (1,84 milhão de palavras); o curso cobre 69% delas. Os livros têm direitos da editora: servem de referência, e o texto deles não entra no site nem no repositório. Provérbios são de domínio popular.
- **Aulas da Voice of Korea:** `python aulas.py` mostra as que ainda não foram vistas. Acrescente a linha em `conteudo/aulas.txt`, publique e rode `python aulas.py --marca`.
- **Músicas:** `conteudo/canal.txt` tem os títulos e as traduções das músicas do canal Songs from the DPRK. `python canal.py` lê as descrições no YouTube (precisa de `pip install -U yt-dlp` e leva uns 15 minutos) e guarda só contagens de palavras e as lições que cada música ilustra, nunca a letra. Rode de novo depois de acrescentar muitas palavras, e em seguida `python construir.py`.
- **Voz nativa:** grave cada palavra ou frase em MP3 com o próprio texto no nome, como `안녕하십니까.mp3`, e coloque em `conteudo/gravacoes/`. A gravação passa a tocar no lugar da voz sintética.
- **Ícone:** o atual é provisório. Troque os arquivos `site/icone-*.png` pelo logo da Uri, nos mesmos tamanhos.

Mudar o título de uma lição de gramática ou o texto de uma palavra reinicia o progresso dos alunos nela.

## Jornada, criaturas e músicas (dezembro de 2026)

- `site/jornada.js`: cidades, textos das criaturas, missões, sequência e telas. `site/fase.js`: o que entra em cada fase curta. `site/jogos.js`: os 12 desafios e os minijogos. `site/cantos.js`: letras coladas pelo aluno. `site/arte.js`: todos os desenhos, em SVG. `site/revamp.css`: visual e animações.
- As letras coladas ficam em `cantos`, dentro do progresso do aluno, na linha dele no Supabase. Nunca ponha letras protegidas no código.
- Fonte dos títulos: Gowun Batang (licença em `site/titulo-LICENCA.txt`), só com as sílabas usadas nas telas. Cidade ou criatura nova pode pedir sílabas novas: até lá, o aparelho usa a fonte dele.
- Pintura `site/tigre.jpg`: Tigre e pega, época Joson, domínio público (Wikimedia Commons, Minhwa-Tiger_and_magpie-02.jpg).
- **Voltar à versão anterior:** na Vercel, Deployments, escolha a publicação anterior e clique em Instant Rollback. O código dela está no ramo `versao-anterior-2026-12`. O progresso vale nas duas.

## Versão em inglês

O portal tem duas línguas de explicação, português e inglês. O coreano é o mesmo nas duas, então o progresso do aluno vale nas duas.
- Os textos em inglês ficam em `conteudo/en/`, com os mesmos arquivos e as mesmas linhas da pasta `conteudo/`. Só as colunas em português mudam.
- Ao acrescentar uma palavra, ponha a linha nos dois `palavras.txt`, com o coreano idêntico. O `construir.py` recusa se o coreano das duas versões divergir ou se duas palavras tiverem a mesma tradução.
- O `construir.py` gera `site/dados.js` (português) e `site/dados-en.js` (inglês). O `site/lingua.js` escolhe qual carregar.
- Em inglês a romanização segue o McCune-Reischauer.

## Contato

Erros, inconsistências e sugestões: jameltan@proton.me (aparece no rodapé de todas as telas e em Conta e ajustes).

## Ligar as contas (Supabase, grátis)

1. Crie um projeto em https://supabase.com, de preferência na região de São Paulo.
2. Em **SQL Editor**, cole `supabase/esquema.sql` e execute. Cada aluno só consegue ler e gravar a própria linha.
3. Em **Authentication**, escolha uma opção:
   - desligar a confirmação de e-mail, mais simples para começar; ou
   - configurar um servidor de e-mail (SMTP) próprio. O de fábrica é só para testes e envia poucas mensagens. Sem SMTP, "Esqueci a senha" também pode falhar.
4. Em **Authentication > URL Configuration**, ponha `https://uri-academia.vercel.app` em **Site URL** e `https://uri-academia.vercel.app/**` em **Redirect URLs**. Sem isso, os links dos e-mails abrem no lugar errado.
5. Copie a URL do projeto (`https://xxxx.supabase.co`, não o endereço do site) e a chave pública (`anon` ou `publishable`) para `site/config.js`. Nunca use a chave `secret` nem a `service_role`: elas dão acesso aos dados de todos.
6. Rode `python construir.py`, que avisa se as contas ficaram ligadas, e publique.

No plano grátis, o Supabase pausa o projeto depois de cerca de uma semana quase sem uso. O portal continua funcionando nos aparelhos e volta a sincronizar quando você reativar no painel.

## Publicar (Vercel, grátis para uso não comercial)

O jeito mais simples, neste computador: `python publicar.py "o que mudou"`. Ele confere tudo, envia ao GitHub e publica.

Com a pasta em um repositório do GitHub, cada envio ao ramo `main` publica sozinho na Vercel. O `vercel.json` da raiz aponta para `uri-academia/site`; os cabeçalhos devem ficar iguais aos de `site/vercel.json`.

Sem GitHub, com o Node instalado: `npx vercel --prod`, executado dentro de `site/`.

## Netlify e anúncios

A Vercel grátis não permite uso comercial, então os anúncios só aparecem fora dela.

1. Em https://app.netlify.com/start importe `mgvtheus/uri`, com **Base directory** `uri-academia/site` (publish: a mesma pasta, sem comando de build). Cada envio do `publicar.py` publica sozinho (15 créditos; o plano grátis dá 300 por mês).
2. No Supabase, **Authentication > URL Configuration**: acrescente o endereço novo em **Redirect URLs** (e, na mudança definitiva, em **Site URL**).
3. Anúncios: o código do banner 320x50 fica em `site/anuncio.html` e roda no endereço fixo de uma publicação (`origem` em `site/config.js`), separado do login. Mudou um código? Publique, copie o ID da publicação para `origem` e publique de novo.

## Celular e lojas

Publicado, o portal já se instala: no Android, pelo botão Instalar; no iPhone, pelo Safari em Compartilhar > Adicionar à Tela de Início.

- **Play Store:** gere o pacote em https://www.pwabuilder.com. A conta de desenvolvedor custa US$ 25, uma vez. Contas pessoais novas precisam de um teste fechado com 12 pessoas por 14 dias.
- **App Store:** cerca de US$ 99 por ano, e a Apple pode recusar apps que são só um site empacotado.
- **Antes das duas:** falta criar a exclusão de conta dentro do app, que as lojas costumam exigir. Hoje o aluno pede pelo Instagram da Uri.

Confira custos e regras antes de pagar, porque mudam.

## Testes

```
node testes/som.test.js
node testes/junta.test.js
node testes/conta.test.js
```

`testes/robo.js` é um aluno automático que estuda vários dias seguidos no navegador.

## O que ainda falta saber

- Nenhum falante nativo revisou o conteúdo.
- A voz sintética tem sotaque de Seul, e nem todo aparelho tem voz em coreano.
- As contas foram testadas contra um servidor simulado, não contra o Supabase real.
- As músicas foram analisadas por programa, a partir das letras publicadas no canal. Uma ou outra contagem pode estar errada, e as traduções dos títulos precisam de revisão.
- O curso tem 3.749 palavras, 58 lições de gramática e 160 raízes hanja. As palavras cobrem 64% das palavras dos 891 textos contados (KCNA e Voice of Korea), mais 7% que são compostas só de palavras do curso, e 69% das palavras das músicas analisadas. Para ler jornal com conforto é preciso passar de 90%; boa parte do que falta são nomes de pessoas e de órgãos.
- O Rodong Sinmun entra nas manchetes, mas o site estava fora do ar na contagem grande de 20/12/2026.
