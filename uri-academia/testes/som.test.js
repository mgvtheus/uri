// Exemplos tirados do 문화어발음법. Uso: node testes/som.test.js
const S = require("../site/som.js");
const casos = `계속 게속|례절 레절|은혜 은헤|늙다 늑따|닭 닥|맑고 말꼬|밝게 발께|밭갈이 받까리|있다 읻따|꽃 꼳|없다 업따|높다 놉따|값 갑|넓게 널께|짧고 짤꼬|핥다 할따|옳네 올레|젊다 점따|앉다 안따|많다 만타|많네 만네|좋소 졷쏘|좋니 존니|높이 노피|몸에 모메|밭으로 바트로|갔었다 가썯따|닭을 달글|값에 갑세|맑은 말근|젊은이 절므니|월요일 워료일|국밥 국빱|많습니다 만씀니다|좋다 조타|옳지 올치|먹히다 머키다|특히 트키|역할 여칼|맏형 마텽|앉혔다 안쳗따|밝히다 발키다|밟히다 발피다|굳이 구지|해돋이 해도지|같이 가치|붙이다 부치다|핥이다 할치다|익는다 잉는다|격멸 경멸|식료품 싱료품|부엌문 부엉문|받는다 반는다|꽃눈 꼰눈|앞마을 암마을|근로자 글로자|천리마 철리마|진리 질리|백로주 뱅노주|낳아 나아|많아 마나|싫어 시러|싫네 실레|있습니다 읻씀니다|로동신문 로동신문`.split("|");
let mau = 0;
for (const c of casos) { const [a, b] = c.split(" "), r = S.pronuncia(a); if (r !== b) { mau++; console.log(a, "esperado", b, "veio", r); } }
for (const w of "조선말 괜찮습니다 안녕하십니까 학교 뻐스 의사 왜냐하면 닭알 값이 읽었습니다 쐐기 앉아 위생실 력사 꽃잎 까치 있어".split(" ")) { const r = S.compoe(S.letras(w)); if (r !== w) { mau++; console.log("compõe", w, r); } }
console.log(casos.length + " casos de pronúncia,", mau, "falhas"); process.exit(mau ? 1 : 0);
