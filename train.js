// 기술 중심 훈련. *별표* 안이 늘이는 음절. ex: [트랙, 구간, 문장]
const SKILLS = [
  ['고무줄', '중요한 단어 늘이기', 3], ['계단', '문장 억양 내려오기'], ['깃발', '새 정보 강조하기'], ['짝꿍 단어', '두 단어 강세'],
  ['속삭임', '작은 단어 약하게'], ['다리 놓기', '끊지 않고 잇기'], ['물수제비 T', 'water의 T'], ['숨은 T', 'button의 T'],
  ['둥근 R', '혀를 말아 R'], ['여운 L', '끝에 남는 L'], ['활짝 모음', 'æ, ä, ə'], ['힘 빼기', 'bit과 beat']
];
const N7 = 'CD1/07 Statement Intonation With Nouns', N9 = 'CD1/09 Noun And Pronoun Intonation', N26 = 'CD1/26 Staircase Intonation Practice', B10 = 'CD2/10 Supporting Words', B13 = 'CD2/13 Building an Intonation Sentence';
const BASE_TEXT = 'Last weekend, my friend and I drove to a little town by the water. We bought coffee at a small store and sat on a bench. A dog ran up and took half of my sandwich! I thought it was funny, but my friend was really upset. We laughed about it all the way home.';
const TR = [
  { sk: 0, step: '배우기', rule: '중요한 단어는 고무줄처럼 늘여요', text: '영어는 모든 단어를 똑같은 힘으로 말하지 않아요. 새로운 내용을 담은 단어, 보통 사람이나 물건의 이름을 길고 높게 말해요. 크게 소리치는 것과는 달라요.', words: ['car', 'bike', 'book'],
    feel: [[N7, 's121', '*Dogs* eat *bones*.'], [N7, 's157', '*Mike* likes *bikes*.'], [N7, 's476', '*Keys* open *locks*.']],
    body: [[N7, 's274', '*Bob*by needs some *mon*ey.'], [N7, 's354', '*John* lives in *France*.'], [N7, 's520', '*Jer*ry makes *mu*sic.'], [N7, 's733', 'The *kids* like the *can*dy.'], [N7, 's312', '*Su*sie combs her *hair*.']],
    move: [['My *sis*ter bought a *car*.', '언니가 차를 샀어요.'], ['The *ba*by dropped the *cup*.', '아기가 컵을 떨어뜨렸어요.'], ['Our *teach*er lost her *keys*.', '우리 선생님이 열쇠를 잃어버렸어요.'], ['The *dog* chased a *squir*rel.', '개가 다람쥐를 쫓아갔어요.'], ['My *neigh*bor sells *flow*ers.', '우리 이웃은 꽃을 팔아요.'], ['The *store* closed at *noon*.', '가게가 정오에 문을 닫았어요.'], ['*Dad* cooked some *noo*dles.', '아빠가 국수를 만들었어요.'], ['The *kids* found a *tur*tle.', '아이들이 거북이를 찾았어요.']],
    own: ['어제 산 물건 하나를 이야기해 보세요.', 'Yesterday, I bought a ...', '무엇을, 어디서, 왜 샀는지 말해보세요.'] },
  { sk: 0, step: '새 문장에 쓰기', rule: '늘이려면 나머지를 줄여요', text: '고무줄은 한쪽을 당기면 나머지가 얇아져요. a, the, some, in 같은 작은 단어는 짧고 낮게 지나가요. 작은 단어까지 또박또박 말하면 늘인 단어가 묻혀버려요.', words: ['a car', 'the beach', 'some help'],
    feel: [[N7, 's197', '*El*sa wants a *book*.'], [N7, 's604', '*Car*ol paints the *car*.'], [N7, 's816', 'The *boys* need some *help*.']],
    body: [[N7, 's775', 'The *girls* have a *choice*.'], [B13, 's1033', 'I want a *ball*.'], [N7, 's560', '*Jean* sells some *ap*ples.'], [B13, 's90', 'I bought a *sand*wich.'], [N7, 's688', '*Ann* and *Ed* call the *kids*.']],
    move: [['I left my *phone* in the *car*.', '휴대폰을 차에 두고 왔어요.'], ["There's a *let*ter on the *ta*ble.", '탁자 위에 편지가 있어요.'], ['We took the *train* to the *beach*.', '우리는 기차를 타고 바닷가에 갔어요.'], ['My *broth*er works at a *bank*.', '형은 은행에서 일해요.'], ['She put the *milk* in the *fridge*.', '그녀가 우유를 냉장고에 넣었어요.'], ['The *boss* sent us an *e*mail.', '사장님이 우리에게 이메일을 보냈어요.'], ['They had a *par*ty for the *man*ager.', '그들이 매니저를 위해 파티를 열었어요.'], ['He forgot his *jack*et at the *of*fice.', '그는 사무실에 재킷을 두고 왔어요.']],
    own: ['집에서 나와 어디로 가는지 이야기해 보세요.', 'In the morning, I leave my house and ...', '무엇을 타고, 가는 길에 무엇이 보이나요?'] },
  { sk: 0, step: '시험', test: 1, rule: '오늘은 고무줄 시험 날이에요', text: '이번에는 글자를 먼저 보지 않아요. 소리만 듣고 늘인 단어를 찾아 따라 말해요. 원어민 따라 하기 평균이 75점을 넘고, 새 문장 8개 중 6개를 잘 늘였으면 고무줄 마스터예요.', words: ['sister', 'shopping', 'kitchen'],
    feel: [[N9, 's147', '*Bob* sees *Bet*ty.'], [N9, 's203', '*Bet*ty knows *Bob*.'], [N7, 's437', '*Ben* writes *ar*ticles.']],
    body: [[N9, 's793', '*El*len should call her *sis*ter.'], [N9, 's922', 'The *tour*ist went *shop*ping.'], [N26, 's385', 'My *name* is *Ann*.'], [B10, 's210', 'The *dogs* eat the *bones* every *day*.'], [N26, 's454', "There's a *lot* to *learn*."]],
    move: [['My *cous*in opened a *ba*kery.', '사촌이 빵집을 열었어요.'], ["There's a *spi*der on your *shoul*der.", '어깨에 거미가 있어요.'], ['The *doc*tor gave me some *med*icine.', '의사가 약을 주었어요.'], ['We watched the *sun*set from the *roof*.', '옥상에서 해 지는 것을 봤어요.'], ['The *driv*er waited at the *cor*ner.', '운전기사가 모퉁이에서 기다렸어요.'], ['My *par*ents moved to the *cit*y.', '부모님이 도시로 이사하셨어요.'], ['The *cat* slept on my *lap*top.', '고양이가 내 노트북 위에서 잤어요.'], ['The *stu*dents cleaned the *kitch*en.', '학생들이 부엌을 청소했어요.']],
    own: ['내 방에 있는 물건 세 가지를 소개해 보세요.', 'In my room, there is a ...', '어디에 있고, 왜 좋아하는지 말해보세요.'] }
];
