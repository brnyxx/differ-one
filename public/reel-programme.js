// GenRank 항목과 관람할 판본을 연결한다. 작품 정보와 출처는 docs/reel-sources.md에 함께 기록한다.
const kmdb = code => 'https://www.kmdb.or.kr/db/kor/detail/movie/' + code
const kobiz = code => 'https://www.koreanfilm.or.kr/eng/films/index/filmsView.jsp?movieCd=' + code

function viewing(watch, watchLabel, source) {
  return { watch, watchLabel, source }
}

function justWatch(slug, source) {
  return viewing('https://www.justwatch.com/kr/영화/' + slug, '볼 수 있는 곳 찾기', source)
}

export const programme = {
  // 한국 영화와 세계 영화의 첫 목록
  '기생충': {
    title: '기생충', age: '15세 이상', year: 2019, director: '봉준호', minutes: 133,
    intro: '반지하에 사는 기우가 언덕 위 저택에 영어 과외를 하러 갑니다. 그 집 아들에게 미술 선생님이 필요하다는 말에 동생 기정을 떠올립니다.',
    ...justWatch('gisaengcung', kmdb('K/17748'))
  },
  '살인의-추억': {
    title: '살인의 추억', age: '15세 이상', year: 2003, director: '봉준호', minutes: 131,
    intro: '얼굴만 봐도 범인을 안다는 박두만과 서류부터 뒤지는 서태윤이 연쇄 살인범을 쫓습니다. 두 형사가 찾은 단서는 비 오는 밤과 빨간 옷입니다.',
    ...justWatch('memories-of-murder', kmdb('K/05928'))
  },
  '올드보이': {
    title: '올드보이', year: 2003, director: '박찬욱', minutes: 120,
    intro: '이유도 모른 채 방에 갇혀 군만두만 먹던 오대수가 15년 만에 풀려납니다. 누가 그를 가뒀고, 왜 하필 오늘 풀어 줬을까요?',
    ...justWatch('oldeuboi', kmdb('K/06066'))
  },
  '시': {
    title: '시', age: '15세 이상', year: 2010, director: '이창동', minutes: 139,
    intro: '물건 이름을 자꾸 잊어버리는 미자가 난생처음 시를 쓰게 됩니다. 문화원에서 시 수업을 듣고 돌아와 사과 한 알을 한참 들여다봅니다.',
    ...justWatch('poetry', kobiz('20100191'))
  },
  '하녀': {
    title: '하녀', age: '15세 이상', year: 1960, director: '김기영', minutes: 111,
    intro: '음악 선생 동식이 새로 지은 이층집에 하녀를 들입니다. 어느 날 하녀가 발코니로 나가 동식의 피아노 수업을 엿봅니다.',
    ...viewing('https://www.kmdb.or.kr/db/kor/detail/movie/K/00609', 'KMDb에서 본편 보기', kobiz('19600018'))
  },
  '명량': {
    title: '명량', year: 2014, director: '김한민', minutes: 128,
    intro: '이순신에게 남은 배는 열두 척뿐입니다. 수백 척의 적선이 밀려오는 명량에서 그는 좁은 물길의 물살이 돌아설 때를 기다립니다.',
    ...justWatch('the-admiral-roaring-currents', kmdb('K/13963'))
  },
  '헤어질-결심': {
    title: '헤어질 결심', year: 2022, director: '박찬욱', minutes: 139,
    intro: '형사 해준은 산에서 떨어져 숨진 남자의 아내를 의심합니다. 잠복이 길어질수록 남편이 죽은 날보다 그 여자의 오늘이 더 궁금해집니다.',
    ...justWatch('decision-to-leave', kobiz('20209654'))
  },
  '오발탄': {
    title: '오발탄', year: 1961, director: '유현목', minutes: 107,
    intro: '회계 사무소에서 일하는 철호는 하루 종일 남의 장부를 맞춥니다. 식구들 먹여 살리고 나면 썩은 이를 뽑을 돈도 남지 않습니다.',
    ...viewing('https://www.youtube.com/watch?v=LfxIfK8ThFc', '유튜브에서 본편 보기', kobiz('20100477'))
  },
  '공동경비구역-jsa': {
    title: '공동경비구역 JSA', year: 2000, director: '박찬욱', minutes: 108,
    intro: '한밤중에 판문점 초소에서 총성이 울립니다. 살아남은 남북의 두 병사는 그날 밤에 대해 전혀 다른 이야기를 들려줍니다.',
    ...justWatch('gongdonggyeongbiguyeog-jsa', kmdb('K/05257'))
  },
  '극한직업': {
    title: '극한직업', year: 2019, director: '이병헌', minutes: 111,
    intro: '마약반 형사들이 잠복 수사를 하려고 범죄 조직의 아지트 앞 치킨집을 인수합니다. 그런데 치킨이 너무 잘 팔려서 범인을 쫓을 틈이 없습니다.',
    ...justWatch('geughanjigeob', kmdb('K/18606'))
  },
  '라디오-스타-영화': {
    title: '라디오 스타', year: 2006, director: '이준익', minutes: 115,
    intro: '한때 가요왕이었던 최곤이 매니저와 함께 강원도 영월로 내려갑니다. 작은 라디오 방송국에서 마이크를 잡자 동네 사람들이 하나둘 찾아옵니다.',
    ...justWatch('radio-seuta', kobiz('20060284'))
  },
  '완득이': {
    title: '완득이', year: 2011, director: '이한', minutes: 110,
    intro: '학교에서 담임에게 시달리다 집에 왔더니, 옆집에도 담임이 삽니다. 완득이는 오늘도 선생님을 제발 데려가 달라고 기도합니다.',
    ...justWatch('punch', kmdb('K/12927'))
  },
  '7번방의-선물': {
    title: '7번방의 선물', year: 2013, director: '이환경', minutes: 127,
    intro: '교도소 7번방에 새로 들어온 용구의 소원은 어린 딸 예승이를 만나는 겁니다. 같은 방 사람들이 아이를 몰래 데려올 궁리를 시작합니다.',
    ...justWatch('miracle-in-cell-no-7', kmdb('K/13368'))
  },
  '국제시장': {
    title: '국제시장', age: '12세 이상', year: 2014, director: '윤제균', minutes: 126,
    intro: '흥남부두에서 아버지와 헤어진 덕수는 어린 나이에 가장이 됩니다. 동생의 학비를 벌려고 친구 달구와 서독의 탄광으로 떠납니다.',
    ...justWatch('ode-to-my-father', kmdb('K/14109'))
  },
  '아이-캔-스피크-2017년-영화': {
    title: '아이 캔 스피크', year: 2017, director: '김현석', minutes: 119,
    intro: '민원을 넣으러 매일 구청에 오는 옥분이 담당 공무원에게 영어를 가르쳐 달라고 합니다. 옥분에게는 꼭 자기 목소리로 전해야 할 이야기가 있습니다.',
    ...justWatch('ai-kaen-seupikeu', kmdb('K/16480'))
  },
  '수상한-그녀': {
    title: '수상한 그녀', year: 2014, director: '황동혁', minutes: 124,
    intro: '영정 사진을 찍고 나온 일흔 살 말순이 버스 창에 비친 스무 살의 자신을 봅니다. 말순은 새 이름을 짓고 그동안 못다 부른 노래를 시작합니다.',
    ...justWatch('miss-granny', kmdb('K/14056'))
  },
  '리틀-포레스트': {
    title: '리틀 포레스트', year: 2018, director: '임순례', minutes: 103,
    intro: '고향에 잠깐만 머물 생각이던 혜원이 언 땅에서 배추를 꺼내 국을 끓입니다. 한 끼가 한 계절이 되고, 어느새 다시 겨울입니다.',
    ...justWatch('riteul-poreseuteu', kmdb('K/16928'))
  },
  '시민-케인': {
    title: '시민 케인', age: '12세 이상', year: 1941, director: '오슨 웰스', minutes: 119,
    intro: '신문 재벌 케인이 죽기 직전 남긴 말은 ‘로즈버드’였습니다. 그 뜻을 찾아 나선 기자에게 사람들은 저마다 다른 케인을 그려 보입니다.',
    ...justWatch('citizen-kane', kmdb('F/05726'))
  },
  '잔느-딜망': {
    title: '잔느 딜망', year: 1975, director: '샹탈 아커만', minutes: 201,
    intro: '아들과 단둘이 사는 잔느의 사흘을 따라갑니다. 둘째 날 저녁, 감자를 너무 오래 삶은 잔느가 냄비를 들고 집 안을 서성입니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1155912', '상암 영상도서관 소장 정보', 'https://chantalakerman.foundation/works/jeanne-dielman-23-rue-du-commerce-1080-bruxelles/')
  },
  '대부': {
    title: '대부', age: '청소년 관람불가', year: 1972, director: '프랜시스 포드 코폴라', minutes: 175,
    intro: '동생의 결혼식에서 마이클은 연인에게 아버지의 사업과 자신은 아무 상관이 없다고 말합니다. 얼마 뒤 아버지가 거리에서 총을 맞습니다.',
    ...justWatch('the-godfather', kmdb('F/01538'))
  },
  '대부-2': {
    title: '대부 2', year: 1974, director: '프랜시스 포드 코폴라', minutes: 202,
    intro: '뉴욕에 홀로 도착한 소년 비토는 낯선 땅에서 가정을 꾸립니다. 수십 년 뒤 아들 마이클은 아버지가 남긴 제국을 지키려 애씁니다.',
    ...justWatch('the-godfather-part-ii', kmdb('F/01909'))
  },
  '현기증': {
    title: '현기증', year: 1958, director: '앨프리드 히치콕', minutes: 128,
    intro: '높은 곳에만 서면 눈앞이 아찔해지는 전직 형사가 친구의 아내를 미행합니다. 여자는 미술관에 앉아 자신과 꼭 닮은 초상화를 바라봅니다.',
    ...justWatch('hyeongijeung', kmdb('F/00899'))
  },
  '쇼생크-탈출': {
    title: '쇼생크 탈출', year: 1994, director: '프랭크 다라본트', minutes: 143,
    intro: '쇼생크 교도소에서 레드는 뭐든 구해 주는 사람으로 통합니다. 새로 들어온 은행원 앤디가 그에게 부탁한 건 돌을 다듬을 작은 망치입니다.',
    ...justWatch('syosaengkeu-talcul', kmdb('F/04476'))
  },
  '2001-스페이스-오디세이-2': {
    title: '2001: 스페이스 오디세이', year: 1968, director: '스탠리 큐브릭', minutes: 149,
    intro: '인류의 먼 조상 앞에 새까만 돌기둥이 나타납니다. 수백만 년 뒤 달에 묻혀 있던 돌기둥이 목성을 향해 신호를 보냅니다.',
    ...justWatch('2001-a-space-odyssey', kmdb('F/06395'))
  },

  // 역대 최고의 한국 영화는?
  '버닝': {
    title: '버닝', year: 2018, director: '이창동', minutes: 148,
    intro: '종수는 여행을 떠난 옛 친구 해미의 부탁으로 매일 고양이 밥을 챙깁니다. 그런데 빈 그릇을 몇 번이나 새로 채워도 고양이는 보이지 않습니다.',
    ...justWatch('burning', kmdb('K/17159'))
  },
  '왕과-사는-남자': {
    title: '왕과 사는 남자', year: 2026, director: '장항준', minutes: 116,
    intro: '영월의 촌장 엄흥도는 마을 살림에 보탬이 될까 싶어 높은 분을 유배객으로 모시려 합니다. 정작 마을에 온 건 왕위에서 쫓겨난 소년입니다.',
    ...viewing('https://www.tving.com/contents/M000380281', '티빙에서 보기', kmdb('K/40652'))
  },
  '8월의-크리스마스': {
    title: '8월의 크리스마스', year: 1998, director: '허진호', minutes: 97,
    intro: '정원은 오래된 사진관에서 주변 사람들과 작별할 준비를 합니다. 그런 그에게 주차 단속원 다림이 매일같이 사진을 맡기러 옵니다.',
    ...justWatch('christmas-in-august', kmdb('K/04938'))
  },
  '아가씨': {
    title: '아가씨', year: 2016, director: '박찬욱', minutes: 145,
    intro: '소매치기 숙희가 막대한 유산을 물려받을 히데코의 하녀가 됩니다. 가짜 백작과 아가씨를 맺어 줘야 하는데, 자꾸만 히데코에게 마음이 갑니다.',
    ...justWatch('agassi', kmdb('K/14382'))
  },
  '가능한-사랑': {
    title: '가능한 사랑', year: 2026, director: '이창동', minutes: 164,
    intro: '다큐멘터리 감독 예지는 해고 노동자 호석과 그의 아내 미옥을 만납니다. 얼마 뒤 예지는 두 부부가 함께 여름휴가를 떠나자고 제안합니다.',
    ...viewing('https://www.netflix.com/kr/title/82106490', '넷플릭스에서 보기', kobiz('20254904'))
  },
  '바보들의-행진': {
    title: '바보들의 행진', year: 1975, director: '하길종', minutes: 105,
    intro: '철학과 학생 병태는 미팅에서 만난 영자에게 마음을 빼앗깁니다. 친구 영철은 술만 마시면 동해로 고래를 잡으러 떠나겠다고 합니다.',
    ...viewing('https://www.youtube.com/watch?v=4PvzT5WnNrA', '유튜브에서 본편 보기', kobiz('20100265'))
  },
  '타짜': {
    title: '타짜', year: 2006, director: '최동훈', minutes: 139,
    intro: '가구 공장에서 일하던 고니는 화투판에서 3년간 모은 돈을 잃습니다. 자신을 속인 사람들을 찾던 고니는 전설의 타짜 평경장을 만납니다.',
    ...justWatch('tajja', kmdb('K/07435'))
  },
  '괴물': {
    title: '괴물', age: '12세 이상', year: 2006, director: '봉준호', minutes: 119,
    intro: '한강 둔치에 나타난 괴물을 피해 달아나던 강두가 딸 현서의 손을 놓칩니다. 그날 밤, 죽은 줄만 알았던 현서에게서 전화가 걸려 옵니다.',
    ...justWatch('goemul', kmdb('K/07273'))
  },
  '돼지가-우물에-빠진-날': {
    title: '돼지가 우물에 빠진 날', age: '청소년 관람불가', year: 1996, director: '홍상수', minutes: 116,
    intro: '극장 매표원 민재는 소설가 효섭의 원고를 교정하며 그와 결혼할 날을 꿈꿉니다. 정작 효섭은 남편이 있는 보경을 몰래 만납니다.',
    ...justWatch('the-day-a-pig-fell-into-the-well', kmdb('K/04824'))
  },
  '서울의-봄': {
    title: '서울의 봄', age: '12세 이상', year: 2023, director: '김성수', minutes: 142,
    intro: '1979년 12월 12일 밤, 전두광이 군사 반란을 일으킵니다. 수도경비사령관 이태신은 병력을 보내 달라며 각 부대에 전화를 돌립니다.',
    ...justWatch('seoul-spring', kmdb('K/35416'))
  },
  '쉬리': {
    title: '쉬리', year: 1999, director: '강제규', minutes: 125,
    intro: '비밀 요원 중원과 장길의 눈앞에서 제보자가 총에 맞아 쓰러집니다. 총알 한 발이 두 사람이 오랫동안 쫓던 저격수의 귀환을 알립니다.',
    ...justWatch('swiri', kmdb('K/04983'))
  },
  '신세계-2013년-영화': {
    title: '신세계', age: '청소년 관람불가', year: 2013, director: '박훈정', minutes: 134,
    intro: '경찰 신분을 숨긴 자성은 8년 동안 범죄 조직의 실세 정청과 형제처럼 지냈습니다. 회장이 갑자기 숨지자 경찰이 후계자 싸움에 끼어듭니다.',
    ...justWatch('new-world-2013', kmdb('K/13394'))
  },
  '태극기-휘날리며': {
    title: '태극기 휘날리며', age: '15세 이상', year: 2004, director: '강제규', minutes: 148,
    intro: '동생을 대학에 보내려고 구두를 닦던 진태가 동생과 함께 전쟁터로 끌려갑니다. 훈장을 타면 동생은 집에 갈 수 있다는 말에 형은 맨 앞에 섭니다.',
    ...justWatch('taegeuggi-hwinalrimyeo', kmdb('K/06113'))
  },

  // 가족이랑 같이 보기 좋은 한국 영화 추천해 줘
  '마당을-나온-암탉': {
    title: '마당을 나온 암탉', year: 2011, director: '오성윤', minutes: 93,
    intro: '태어나서 한 번도 알을 품어 본 적 없는 암탉 잎싹이 양계장을 뛰쳐나옵니다. 마침내 제 품에서 깨어난 아기는 헤엄을 좋아하는 청둥오리입니다.',
    ...justWatch('leafie-a-hen-into-the-wild', kmdb('K/12669'))
  },
  '담보': {
    title: '담보', year: 2020, director: '강대규', minutes: 113,
    intro: '빚을 받으러 갔던 두석과 종배가 얼떨결에 아홉 살 승이를 맡습니다. 돈만 받으면 끝날 줄 알았는데, 당장 아이가 학교에 갈 걱정부터 해야 합니다.',
    ...justWatch('dambo', kmdb('K/20550'))
  },
  '엑시트': {
    title: '엑시트', year: 2019, director: '이상근', minutes: 103,
    intro: '어머니 칠순 잔치에서 산악 동아리 후배 의주를 만난 용남은 괜히 잘나가는 척합니다. 그때 창밖으로 정체 모를 가스가 차오르기 시작합니다.',
    ...justWatch('egsiteu', kmdb('K/20773'))
  },
  '기적': {
    title: '기적', year: 2021, director: '이장훈', minutes: 117,
    intro: '준경이 사는 마을에는 기찻길만 있고 기차가 설 역이 없습니다. 학교에 가려면 철길을 걸어야 하는 준경은 오늘도 대통령에게 편지를 씁니다.',
    ...justWatch('gijeog', kmdb('K/23913'))
  },
  '집으로': {
    title: '집으로…', year: 2002, director: '이정향', minutes: 86,
    intro: '일곱 살 상우가 시골 외할머니 집에 맡겨집니다. 오락기 건전지조차 살 곳이 없는 산골에서 상우는 할머니에게 치킨이 먹고 싶다고 조릅니다.',
    ...justWatch('the-way-home', kmdb('K/05555'))
  },
  '과속스캔들': {
    title: '과속스캔들', age: '12세 이상', year: 2008, director: '강형철', minutes: 108,
    intro: '라디오 진행자 현수는 아버지를 찾는다는 애청자에게 용기를 내라고 말합니다. 얼마 뒤 그 애청자가 아이 손을 잡고 현수의 집 초인종을 누릅니다.',
    ...justWatch('speed-scandal', kmdb('K/09869'))
  },
  '그것만이-내-세상': {
    title: '그것만이 내 세상', year: 2018, director: '최성현', minutes: 120,
    intro: '전직 복서 조하가 17년 만에 다시 만난 어머니의 집에 얹혀살게 됩니다. 그 집엔 피아노를 기막히게 치는 동생이 살고 있습니다.',
    ...justWatch('geugeosmani-nae-sesang', kmdb('K/16816'))
  },
  '말모이': {
    title: '말모이', year: 2019, director: '엄유나', minutes: 135,
    intro: '일자리를 구하러 간 판수 앞에 얼마 전 가방을 훔치려던 남자가 앉아 있습니다. 글을 읽을 줄 모르는 판수가 면접을 보러 간 곳은 조선어학회입니다.',
    ...justWatch('malmoi', kmdb('K/18029'))
  },
  '20세기-소녀': {
    title: '20세기 소녀', year: 2022, director: '방우리', minutes: 119,
    intro: '1999년, 보라는 단짝이 외국에 간 사이 그 애가 반한 남학생을 관찰하기로 합니다. 친구에게 소식을 전할 때마다 자기 마음이 헷갈립니다.',
    ...viewing('https://www.netflix.com/kr/title/81472752', '넷플릭스에서 보기', kmdb('K/32038'))
  },
  '나의-특별한-형제': {
    title: '나의 특별한 형제', year: 2019, director: '육상효', minutes: 114,
    intro: '세하와 동구는 보호시설에서 만나 20년을 형제로 지냈습니다. 시설이 문을 닫게 되자 두 사람은 함께 살 집을 지키려고 머리를 맞댑니다.',
    ...justWatch('nayi-teugbyeolhan-hyeongje', kmdb('K/17747'))
  },
  '대가족': {
    title: '대가족', year: 2024, director: '양우석', minutes: 107,
    intro: '무옥의 뒤를 이어 만두를 빚을 줄 알았던 외아들이 스님이 됐습니다. 만둣집에 어느 날 그 스님을 아빠라고 부르는 아이들이 찾아옵니다.',
    ...justWatch('about-family', kmdb('K/37401'))
  },
  '삼진그룹-영어토익반': {
    title: '삼진그룹 영어토익반', year: 2020, director: '이종필', minutes: 110,
    intro: '토익 600점이면 승진할 수 있다는 말에 입사 동기 세 명이 새벽 영어반에 모입니다. 공장에서 새어 나오는 폐수를 본 뒤로는 공부가 뒷전입니다.',
    ...justWatch('samjingeurub-yeongeotoigban', kmdb('K/22315'))
  },
  '시민덕희': {
    title: '시민덕희', year: 2024, director: '박영주', minutes: 114,
    intro: '대출을 받으려다 전화 사기로 돈을 잃은 덕희에게 그 사기꾼이 다시 전화를 겁니다. 이번에는 자기를 좀 구해 달라고 합니다.',
    ...viewing('https://www.netflix.com/kr/title/81779692', '넷플릭스에서 보기', kmdb('K/23727'))
  },
  '써니-2011년-영화': {
    title: '써니', year: 2011, director: '강형철', minutes: 136,
    intro: '나미는 어머니를 보러 간 병원에서 고등학교 시절 단짝 춘화를 만납니다. 춘화가 보고 싶다는 친구들을 찾아 25년 전 일곱 소녀의 시간을 더듬습니다.',
    ...justWatch('sseoni', kmdb('K/12657'))
  },
  '웰컴-투-동막골': {
    title: '웰컴 투 동막골', age: '12세 이상', year: 2005, director: '박광현', minutes: 133,
    intro: '산골 마을 동막골에 국군과 인민군, 미군 조종사가 모입니다. 병사들은 서로 총을 겨누지만 정작 주민들은 총이 어디 쓰는 물건인지도 모릅니다.',
    ...justWatch('welcome-to-dongmakgol', kobiz('20050180'))
  },
  '육사오': {
    title: '육사오', year: 2022, director: '박규태', minutes: 113,
    intro: '말년 병장 천우가 주운 복권이 1등에 당첨됩니다. 군사분계선 너머로 날아간 복권을 북한 병사가 주우면서 당첨금 협상이 시작됩니다.',
    ...justWatch('6-45', kmdb('K/27551'))
  },
  '증인': {
    title: '증인', year: 2019, director: '이한', minutes: 129,
    intro: '변호사 순호는 살인 사건의 유일한 목격자 지우를 찾아갑니다. 준비한 질문을 꺼내기 전에 지우와 인사를 나누는 법부터 배워야 합니다.',
    ...justWatch('jeungin', kmdb('K/19406'))
  },
  '헬로-고스트': {
    title: '헬로우 고스트', year: 2010, director: '김영탁', minutes: 111,
    intro: '혼자 살던 상만이 병원에서 눈을 뜬 날부터 귀신 넷이 졸졸 따라다닙니다. 이들과 헤어지려면 저마다 품은 소원을 하나씩 들어줘야 합니다.',
    ...justWatch('hello-ghost', kmdb('K/12547'))
  },
  '미나문방구': {
    title: '미나문방구', year: 2013, director: '정익환', minutes: 106,
    intro: '아버지가 쓰러지자 미나는 고향으로 돌아와 학교 앞 문방구를 맡습니다. 가게를 얼른 팔고 떠나려는데 꼬마 단골들이 순순히 보내 줄 생각이 없습니다.',
    ...viewing('https://www.tving.com/contents/M000310834', '티빙에서 보기', kmdb('K/13554'))
  },
  '넘버원': {
    title: '넘버원', year: 2026, director: '김태용', minutes: 105,
    intro: '엄마가 차린 밥을 먹을 때마다 하민의 눈앞에서 숫자가 하나씩 줄어듭니다. 그 숫자의 뜻을 알아챈 날부터 하민은 집밥을 피할 핑계를 찾습니다.',
    ...viewing('https://www.tving.com/contents/M000380176', '티빙에서 보기', kmdb('K/40756'))
  },
  '괜찮아-괜찮아-괜찮아': {
    title: '괜찮아 괜찮아 괜찮아!', year: 2025, director: '김혜영', minutes: 102,
    intro: '갈 곳을 잃은 고등학생 인영은 무용단 연습실에 몰래 이불을 폅니다. 하필 그 모습을 들킨 상대가 단원들이 가장 무서워하는 선생님입니다.',
    ...viewing('https://www.netflix.com/kr/title/82131627', '넷플릭스에서 보기', 'https://www.koreanfilm.or.kr/eng/news/newfilm.jsp?mode=VIEW&seq=623')
  },
  '나만-없어-고양이': {
    title: '나만 없어 고양이', year: 2019, director: '복운석·신혜진', minutes: 97,
    intro: '첫 이별을 겪은 스무 살에게도, 아내를 먼저 떠나보낸 할아버지에게도 말 못 할 사정이 있습니다. 네 사람의 이야기를 고양이 넷이 들려줍니다.',
    ...viewing('https://www.tving.com/contents/M000377513', '티빙에서 보기', kmdb('K/20936'))
  },
  '남편들-2026-넷플릭스': {
    title: '남편들', year: 2026, director: '박규태', minutes: 110,
    intro: '형사 충식은 이혼한 아내 시내가 납치됐다는 소식을 듣습니다. 시내를 구하려면 하필 시내의 지금 남편과 손발을 맞춰야 합니다.',
    ...viewing('https://www.netflix.com/kr/title/82025112', '넷플릭스에서 보기', kmdb('K/41485'))
  },
  '우리는-형제입니다': {
    title: '우리는 형제입니다', year: 2014, director: '장진', minutes: 101,
    intro: '어릴 적 헤어진 형제가 방송국에서 다시 만나 보니 형은 목사, 동생은 무당입니다. 인사를 나눌 틈도 없이 둘은 사라진 어머니를 찾으러 떠납니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1176940', '상암 영상도서관 소장 정보', kmdb('K/14417'))
  },
  '어부바': {
    title: '어부바', year: 2022, director: '최종학', minutes: 107,
    intro: '부산 바닷가에서 배를 모는 종범은 동생의 결혼과 늦둥이 아들의 첫사랑으로 정신이 없습니다. 이번에는 두 부자의 보물인 어부바호를 잃을 판입니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1201241', '상암 영상도서관 소장 정보', kmdb('K/28453'))
  },
  '언더독': {
    title: '언더독', year: 2019, director: '오성윤·이춘백', minutes: 102,
    intro: '주인을 기다리던 뭉치가 재개발 동네의 빈집에 사는 개들을 만납니다. 사람 손을 타지 않고 숲에서 자란 밤이를 만나면서 뭉치의 세상이 넓어집니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1210561', '상암 영상도서관 소장 정보', kmdb('K/17352'))
  },
  '범죄도시2': {
    title: '범죄도시2', year: 2022, director: '이상용', minutes: 106,
    intro: '마석도와 전일만이 자수한 용의자를 데려오러 베트남으로 떠납니다. 제 발로 찾아온 용의자가 정작 경찰보다 무서워하는 사람이 따로 있습니다.',
    ...justWatch('the-roundup', kmdb('K/28220'))
  },

  // 역대 최고의 영화는?
  '화양연화': {
    title: '화양연화', year: 2000, director: '왕가위', minutes: 99,
    intro: '같은 날 이웃이 된 두 사람이 국수를 사러 가는 골목에서 자주 마주칩니다. 어느 날 여자의 가방과 남자의 넥타이가 대화에 오릅니다.',
    ...justWatch('in-the-mood-for-love', kmdb('F/07294'))
  },
  '동경-이야기': {
    title: '동경 이야기', year: 1953, director: '오즈 야스지로', minutes: 136,
    intro: '노부부가 장성한 자식들을 보러 도쿄에 갑니다. 다들 바쁜 가운데 하루 휴가를 낸 사람은 전쟁에서 남편을 잃은 며느리입니다.',
    ...justWatch('donggyeong-iyagi', kmdb('F/09838'))
  },
  '멀홀랜드-드라이브': {
    title: '멀홀랜드 드라이브', year: 2001, director: '데이비드 린치', minutes: 147,
    intro: '배우를 꿈꾸며 로스앤젤레스에 도착한 베티는 이모의 빈집에서 낯선 여자를 만납니다. 자기 이름조차 모르는 여자는 벽에 걸린 영화 포스터를 봅니다.',
    ...justWatch('meolholraendeu-deuraibeu', kmdb('F/07760'))
  },
  'man-with-a-movie-camera-2': {
    title: '카메라를 든 사나이', year: 1929, director: '지가 베르토프', minutes: 68,
    intro: '영사기가 돌아가자 잠든 도시가 기지개를 켭니다. 눈을 뜨는 사람과 창문을 여는 손, 달리기 시작한 전차가 편집대 위에서 한 박자로 움직입니다.',
    ...justWatch('chelovek-s-kinoapparatom', kmdb('B/03970'))
  },
  '5시부터-7시까지의-클레오': {
    title: '5시부터 7시까지의 클레오', year: 1962, director: '아녜스 바르다', minutes: 90,
    intro: '가수 클레오가 병원 검사 결과를 기다리며 파리 거리를 걷습니다. 거울을 들여다보고 택시를 잡는 그 몇 분을 관객도 고스란히 함께 보냅니다.',
    ...justWatch('cleo-de-cinq-a-sept', kmdb('F/08498'))
  },
  '자전거-도둑': {
    title: '자전거 도둑', year: 1948, director: '비토리오 데 시카', minutes: 89,
    intro: '벽보 붙이는 일을 겨우 구한 안토니오가 첫 출근 날 자전거를 도둑맞습니다. 내일도 일하려면 오늘 안에 찾아야 해서 어린 아들과 로마를 뒤집니다.',
    ...justWatch('jajeongeo-dodug', kmdb('F/05730'))
  },
  '게임의-규칙': {
    title: '게임의 규칙', year: 1939, director: '장 르누아르', minutes: 110,
    intro: '주말 사냥을 즐기러 시골 저택에 모인 손님 중에는 안주인을 짝사랑하는 비행사도 있습니다. 정작 그를 초대한 건 안주인의 남편입니다.',
    ...justWatch('the-rules-of-the-game', kmdb('F/06279'))
  },
  '사랑은-비를-타고': {
    title: '사랑은 비를 타고', year: 1952, director: '스탠리 도넌·진 켈리', minutes: 103,
    intro: '소리 없는 영화의 스타 돈과 리나가 처음으로 카메라 앞에서 대사를 합니다. 화려한 화면에 리나의 목소리가 얹히는 순간 영화사에 비상이 걸립니다.',
    ...justWatch('sarangeun-bireul-tago', kmdb('F/05741'))
  },
  '서편제': {
    title: '서편제', year: 1993, director: '임권택', minutes: 112,
    intro: '남도의 한 주막에 들른 동호가 주인에게 판소리 한 자락을 청합니다. 북을 치다 보니 누이와 함께 아버지를 따라 걷던 길이 떠오릅니다.',
    ...viewing('https://www.youtube.com/watch?v=sdjwD4jW4XY', '유튜브에서 본편 보기', kobiz('19930025'))
  },
  '아름다운-직업': {
    title: '아름다운 직업', year: 1999, director: '클레르 드니', minutes: 92,
    intro: '지부티에 주둔한 프랑스 외인부대에 한 신병이 들어옵니다. 나란히 걷고 몸을 맞대며 훈련을 거듭할수록 부사관 갈루의 시선은 신병에게 머뭅니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1151492', '상암 영상도서관 소장 정보', kmdb('F/12125'))
  },
  '8과-1-2': {
    title: '8과 1/2', year: 1963, director: '페데리코 펠리니', minutes: 138,
    intro: '촬영을 앞둔 감독 귀도에게는 아직 찍고 싶은 이야기가 없습니다. 머리를 식히러 온 온천에도 배우와 제작자가 줄줄이 찾아옵니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1127640', '상암 영상도서관 소장 정보', kmdb('F/06045'))
  },
  '다크-나이트': {
    title: '다크 나이트', year: 2008, director: '크리스토퍼 놀란', minutes: 152,
    intro: '배트맨은 고담의 범죄 조직을 무너뜨릴 검사 하비 덴트에게 희망을 겁니다. 그때 돈에도 권력에도 관심 없는 범죄자가 나타납니다.',
    ...justWatch('the-dark-knight', kmdb('F/21819'))
  },
  '반지의-제왕-왕의-귀환': {
    title: '반지의 제왕: 왕의 귀환', year: 2003, director: '피터 잭슨', minutes: 201,
    intro: '곤도르의 성벽 앞으로 적군이 몰려듭니다. 모두가 그곳을 바라보는 사이 프로도와 샘은 반지를 없앨 수 있는 유일한 곳으로 향합니다.',
    ...justWatch('the-lord-of-the-rings-the-return-of-the-king', kmdb('F/09308'))
  },
  '아바타': {
    title: '아바타', year: 2009, director: '제임스 카메론', minutes: 162,
    intro: '제이크가 눈을 뜨자 낯선 푸른 몸이 자기 뜻대로 움직입니다. 판도라의 숲에 사는 나비족을 조사하러 온 그는 첫날부터 길을 잃습니다.',
    ...justWatch('avatar', kmdb('F/24464'))
  },
  '블레이드-러너': {
    title: '블레이드 러너', age: '15세 이상', year: 1982, director: '리들리 스콧', minutes: 117,
    intro: '복제인간 넷을 쫓는 데커드가 그들을 만든 회사를 찾아갑니다. 그곳에서 만난 레이첼에게 질문을 던지며 눈동자의 변화를 살핍니다.',
    ...justWatch('beulreideu-reoneo', kmdb('F/02824'))
  },
  '샤이닝': {
    title: '샤이닝', year: 1980, director: '스탠리 큐브릭', minutes: 144,
    intro: '겨울 내내 문을 닫는 산속 호텔에 관리인 잭과 가족이 들어갑니다. 텅 빈 복도에서 세발자전거를 타던 아들이 낯선 아이들을 마주칩니다.',
    ...justWatch('the-shining', kmdb('F/05771'))
  },
  '쉰들러-리스트': {
    title: '쉰들러 리스트', age: '15세 이상', year: 1993, director: '스티븐 스필버그', minutes: 196,
    intro: '독일군이 점령한 폴란드에서 쉰들러는 돈을 벌려고 공장을 엽니다. 유대인 회계사와 함께 적어 나가는 직원 명단에 어느새 사람들의 목숨이 걸립니다.',
    ...justWatch('swindeulreo-riseuteu', kmdb('F/03329'))
  },
  '싸이코': {
    title: '싸이코', year: 1960, director: '앨프리드 히치콕', minutes: 109,
    intro: '회삿돈을 들고 도시를 벗어난 마리온이 쏟아지는 비를 피해 길가 모텔에 들어갑니다. 텅 빈 모텔의 주인은 언덕 위 집에서 어머니와 단둘이 삽니다.',
    ...justWatch('ssaiko', kmdb('F/01123'))
  },
  '엑소시스트': {
    title: '엑소시스트', year: 1973, director: '윌리엄 프리드킨', minutes: 122,
    intro: '다락방에서 수상한 소리가 들리기 시작한 뒤 열두 살 레건의 말투와 행동이 달라집니다. 병원을 전전하던 어머니는 마침내 한 신부를 찾아갑니다.',
    ...justWatch('egsosiseuteu', kmdb('F/01815'))
  },
  '카사블랑카': {
    title: '카사블랑카', year: 1942, director: '마이클 커티즈', minutes: 102,
    intro: '전쟁을 피해 모로코로 온 사람들이 릭의 카페에서 통행증을 구합니다. 어느 밤, 파리에서 헤어진 연인이 남편과 함께 그 문을 엽니다.',
    ...justWatch('casablanca', kmdb('F/01076'))
  },
  '데어-윌-비-블러드': {
    title: '데어 윌 비 블러드', age: '15세 이상', year: 2007, director: '폴 토머스 앤더슨', minutes: 158,
    intro: '석유가 난다는 소문을 듣고 다니엘은 어린 아들과 함께 작은 마을을 찾아갑니다. 땅을 사들이려는 그 앞에 젊은 설교자가 나타납니다.',
    ...viewing('https://www.kmdb.or.kr/db/videos/1145898', '상암 영상도서관 소장 정보', kmdb('F/21606'))
  }
}
