# Formato do conteúdo

Arquivos de texto UTF-8, uma entrada por linha. `//` no início é comentário. Campos separados por ` | `.

**Norma:** 문화어 (Pyongyang), conforme o 조선말 규범집 de 2026 (3ª revisão), disponível no Wikisource coreano. Nada de grafia ou vocabulário do Sul
(로동, 녀자, 력사, 리해, 되였다, 하시였다, 안해, 뻐스, 텔레비죤, 콤퓨터, 남새, 닭알, 손전화, 위생실).
Espaçamento: 것/수/줄/때문 e contadores colados à palavra anterior (먹는것, 할수 있다, 세개); verbo + auxiliar
colado (먹고싶다, 가르쳐주다, 하고있다); `우리 나라` separado. Aspas 《 》.

**Frase marcada** (usada em palavras, gramática `e`, textos e músicas): palavras separadas por espaço. Cada uma é
`forma` (quando a forma já é o lema) ou `forma=lema`, com a pontuação sempre no fim:
`저는=저 학교에=학교 갑니다=가다.`
Um lema por palavra escrita. Todo lema precisa existir em palavras.txt ou apoio.txt.

## palavras.txt
`# Título da unidade`
`lema | classe | português | frase marcada | tradução | dica (opcional)`
classe: s substantivo, v verbo, a adjetivo, d advérbio, n número/contador, p pronome/demonstrativo, x expressão.
A frase de exemplo tem de conter o lema e usar, fora ele, só palavras de unidades anteriores ou da mesma unidade (ou apoio).
A dica explica a pronúncia real (ex.: 있습니다 soa [읻씀니다]), o registro ou um falso cognato. Nunca compare com o Sul nem diga como se fala lá.

## apoio.txt
`palavra | português` (nomes próprios e palavras de frase que não viram carta)

## gramatica.txt
`= título | estrutura`
`t | explicação` (1 a 4 linhas, comparando com o português)
`x | errada | certa | por quê` (texto comum, sem marcação)
`e | frase marcada | tradução` (no mínimo 3)
`q | frase com ___ | certa | errada ; errada | tradução` (texto comum; ___ pode ser só a partícula: `저는 학교___ 갑니다.`; no mínimo 2)

## textos.txt
`= título em português | pergunta | resposta certa | errada | errada`
`A | frase marcada | tradução` (A, B ou N para narração)

## canal.txt

Uma música do canal por linha: `título em coreano, igual ao da descrição do vídeo | título em português`. Depois de mudar, rode `python canal.py`.

## musicas.txt
`= título original | título em português | tradicional ou moderna | link ou vazio`
`n | nota de contexto`
`g | o que a música ensina de gramática`
`l | verso marcado | tradução` — SÓ em canções tradicionais de domínio público. Em modernas, só título e notas.
