// Dicas curtas: metade sobre como estudar (com base em pesquisas), metade sobre o coreano de Pyongyang.
const DICAS = [
  ["Errar numa pergunta e ver a resposta certa ensina mais do que reler a lista. Tente lembrar antes de virar o cartão.", "Getting a question wrong and then seeing the answer teaches more than rereading a list. Try to recall before you flip the card."],
  ["Pouco todo dia rende mais do que muito de uma vez. Dez minutos diários vencem uma hora no domingo.", "A little every day beats a lot at once. Ten minutes a day beats one hour on Sunday."],
  ["Revisões em dias diferentes seguram a memória por muito mais tempo. Se faltar tempo, faça só as revisões.", "Reviews on different days make memories last much longer. If you are short of time, do only the reviews."],
  ["Para ler sem dicionário, é preciso conhecer quase todas as palavras do texto. Escolha textos com 95% ou mais de palavras conhecidas.", "To read without a dictionary you need to know almost every word in the text. Pick texts where you know 95% or more."],
  ["Leia as frases de exemplo em voz alta. Falar a frase inteira fixa a palavra junto com a gramática.", "Read the example sentences aloud. Saying the whole sentence fixes the word together with its grammar."],
  ["Quando uma palavra não entra, invente uma imagem ou uma história que ligue o som ao sentido.", "When a word won't stick, make up an image or a story linking its sound to its meaning."],
  ["Dormir bem depois de estudar ajuda a guardar o que você aprendeu.", "Sleeping well after studying helps you keep what you learned."],
  ["Misture assuntos numa mesma sessão. Alternar palavras, gramática e leitura parece mais difícil, mas fixa melhor.", "Mix topics within a session. Switching between words, grammar and reading feels harder but sticks better."],
  ["Escrever a palavra em coreano custa mais do que reconhecê-la, e por isso ensina mais.", "Typing the word in Korean takes more effort than recognising it, and that is why it teaches more."],
  ["Regra explicada e praticada logo depois costuma funcionar melhor para adultos do que só ouvir a língua.", "For adults, a rule explained and practised right away usually works better than exposure alone."],
  ["Ouça a mesma canção várias vezes. A repetição é o que faz as palavras ficarem.", "Listen to the same song several times. Repetition is what makes the words stay."],
  ["Diga em voz alta o que está fazendo, em coreano: 밥을 먹습니다, 책을 읽습니다. Pequenas frases todos os dias.", "Say what you are doing aloud, in Korean: 밥을 먹습니다, 책을 읽습니다. Short sentences every day."],
  ["No Norte se escreve o ㄹ e o ㄴ no começo das palavras de origem chinesa: 로동, 력사, 녀성, 래일.", "In the North, ㄹ and ㄴ are written at the start of Sino-Korean words: 로동, 력사, 녀성, 래일."],
  ["A norma de Pyongyang escreve 였 depois de ㅣ, ㅐ, ㅔ, ㅚ, ㅟ, ㅢ: 되였다, 피였다, 내였다.", "The Pyongyang standard writes 였 after ㅣ, ㅐ, ㅔ, ㅚ, ㅟ, ㅢ: 되였다, 피였다, 내였다."],
  ["것, 수, 줄, 때문 se escrevem colados à palavra anterior: 할수 있다, 먹는것, 비때문에.", "것, 수, 줄, 때문 are written attached to the word before: 할수 있다, 먹는것, 비때문에."],
  ["우리 나라 se escreve separado: são duas palavras.", "우리 나라 is written as two separate words."],
  ["As aspas do Norte são 《 》. Nos jornais, títulos de obras e citações vêm entre elas.", "Northern quotation marks are 《 》. In newspapers, titles and quotations go between them."],
  ["동무 é o tratamento comum entre colegas e pessoas da mesma idade. Cola-se ao nome: 영남동무.", "동무 is the common form of address among colleagues and people of the same age. It attaches to the name: 영남동무."],
  ["일없습니다 é a resposta educada a um pedido de desculpas: \"não tem problema\".", "일없습니다 is the polite reply to an apology: \"no problem\"."],
  ["Em Pyongyang se pergunta e se convida com 자요 e 라요: 가자요! 들어오라요.", "In Pyongyang people suggest and invite with 자요 and 라요: 가자요! 들어오라요."],
  ["A terminação ㄹ가요 se escreve com 가 na norma do Norte: 갈가요?, 할가요?", "The ending ㄹ가요 is written with 가 in the Northern standard: 갈가요?, 할가요?"],
  ["Com ㅏ ou ㅗ na raiz, o ㅂ vira 와: 고마와요, 아름다와요, 가까와요.", "With ㅏ or ㅗ in the stem, ㅂ becomes 와: 고마와요, 아름다와요, 가까와요."],
  ["Os livros da RPDC chamam partículas e terminações de 토. 맺음토 fecha a frase, 이음토 liga frases.", "DPRK books call particles and endings 토. 맺음토 closes a sentence, 이음토 joins sentences."],
  ["As manchetes do 로동신문 costumam terminar num nome de ação: 진행, 발표, 준공. Leia como \"foi realizado\", \"foi anunciado\".", "Rodong Sinmun headlines often end in an action noun: 진행, 발표, 준공. Read them as \"was held\", \"was announced\"."],
  ["O estilo escrito dos jornais usa 한다 e 하였다. Na conversa educada, 합니다 e 했습니다.", "Newspaper writing uses 한다 and 하였다. In polite conversation, 합니다 and 했습니다."],
  ["Muitas palavras de jornal têm raízes hanja que se repetem: 사회, 회의, 대회. Aprender a raiz abre dezenas de palavras.", "Many newspaper words share hanja roots: 사회, 회의, 대회. Learning the root unlocks dozens of words."],
  ["있습니다 soa [읻씀니다]: a consoante final se fecha e a seguinte fica tensa.", "있습니다 sounds like [읻씀니다]: the final consonant closes and the next one becomes tense."],
  ["Antes de 이 e 히, ㄷ e ㅌ viram ㅈ e ㅊ na fala: 같이 soa [가치], 굳이 soa [구지].", "Before 이 and 히, ㄷ and ㅌ become ㅈ and ㅊ in speech: 같이 sounds like [가치], 굳이 like [구지]."],
  ["Nomes de lugares do Norte aparecem muito nas notícias: 평양, 원산, 함흥, 개성. Vale aprender cedo.", "Northern place names come up a lot in the news: 평양, 원산, 함흥, 개성. Worth learning early."],
  ["Para números de dinheiro e datas, use os números de origem chinesa: 삼천원, 2026년.", "For money and dates, use the Sino-Korean numbers: 삼천원, 2026년."],
  ["Para contar coisas e dizer as horas, os números nativos: 세개, 다섯시.", "To count things and tell the hour, use native numbers: 세개, 다섯시."],
  ["As aulas da Voice of Korea são a melhor fonte de pronúncia de Pyongyang dentro do portal. Ouça e repita.", "The Voice of Korea lessons are the best source of Pyongyang pronunciation in the portal. Listen and repeat."],
];
const dicaDoDia = (k = Math.floor(Date.now() / 864e5)) => {
  const d = DICAS[((k % DICAS.length) + DICAS.length) % DICAS.length];
  return `<section class="cartao dica"><b>${L("Dica", "Tip")}</b><p>${esc(EN ? d[1] : d[0])}</p></section>`;
};
