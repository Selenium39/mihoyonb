/**
 * 虚构假文语料（en / zh / ja / ko）。
 *
 * 全部内容为编造的示例：刊名、标题、正文、图注都不对应任何真实报刊、人物或机构；
 * 每个版面底部另有一行 colophon 注明「虚构示例版面」。
 * 句子保持中性、略带荒诞的日常口吻，避免被误读为真实新闻。
 */

import type { FillerLang } from './types'

export interface LangCorpus {
  /** 虚构刊名 */
  mastheads: readonly string[]
  headlines: readonly string[]
  subheads: readonly string[]
  /** 栏目名 */
  sections: readonly string[]
  /** 正文句子（按 2–4 句拼成段落） */
  sentences: readonly string[]
  captions: readonly string[]
  bylines: readonly string[]
  /** 书籍页眉 / 杂志栏目标题 */
  runningHeads: readonly string[]
  pullQuotes: readonly string[]
  /** 终端主题的假命令行输出 */
  terminalLines: readonly string[]
  /** 版面底部「虚构示例」声明 */
  colophon: string
  dateline: (date: Date) => string
}

const EN_WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const EN_MONTHS = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
]
const ZH_WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
const JA_WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']
const KO_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

const EN: LangCorpus = {
  mastheads: [
    'The Lantern & Tide',
    'The Quiet Meridian',
    'The Saltmarsh Courier',
    'The Ninth Bell Gazette',
    'The Paper Kite Ledger',
  ],
  headlines: [
    'Town Clock Strikes Thirteen, Nobody Looks Up',
    'Rain Postpones The Rain Forecast Again',
    'Library Buys 400 Books Nobody Requested',
    'Committee Votes To Keep The Committee',
    'Umbrella Sales Rise As Forecast Stays Vague',
    'Tram Arrives Two Minutes Early, Riders Uneasy',
    'Harbor Lights Return After Long Winter',
    'Lost Umbrella Found Exactly Where It Was Left',
    'Square Pigeon Count Holds Steady At Twelve',
    'Weather Office Confirms It Is, In Fact, Weather',
  ],
  subheads: [
    'Officials describe the incident as “mostly harmless”',
    'Residents say they had “other things to do”',
    'A follow-up meeting is scheduled for next Tuesday',
    'No further questions were asked, and none were answered',
  ],
  sections: ['Local', 'Weather', 'Notices', 'Letters', 'Tides', 'Market', 'Gardening'],
  sentences: [
    'The harbor clock struck thirteen on Tuesday, and not a single citizen looked up from their tea.',
    'Rain postponed the rain forecast for the third time this season, leaving forecasters mildly embarrassed.',
    'The library acquired four hundred new books, none of which anyone had requested.',
    'A committee has been formed to decide whether the committee should continue to exist.',
    'Market stalls reported brisk trade in small umbrellas and very large hats.',
    'The tram line will run two minutes early, a decision passengers described as unsettling.',
    'The lighthouse keeper has repainted the lighthouse the same color it already was.',
    'A lost umbrella was returned to the lost property office, which had been looking for it.',
    'The town band has agreed to practice quietly, a compromise nobody finds satisfying.',
    'Fishing boats returned with fewer fish than expected and more stories than usual.',
    'The new bench outside the post office has been declared a public success.',
    'Gardeners report that the carrots are doing what carrots do.',
    'The ferry timetable has been revised to match the tide, which refuses to be revised.',
    'A cat was elected assistant supervisor, without opposition.',
    'The bakery has introduced a bread that is slightly more bread than before.',
    'Street lamps will be repainted in the spring, weather permitting and budget pending.',
    'The annual pie contest ended in a tie, as it has for eleven consecutive years.',
    'A local mathematician has confirmed that the number of steps to the lighthouse is still a number.',
    'The post office reminds residents that letters require stamps, a detail some had forgotten.',
    'The fountain in the square has been turned on, then off, then on again.',
    'Residents are advised that the notice about the notice has been postponed.',
    'The clockmaker says the clock is fine and that everyone else is early.',
  ],
  captions: [
    'The square at dawn, as it appeared on Tuesday.',
    'A bench, photographed from a respectful distance.',
    'The harbor, moments before nothing happened.',
    'File photo of a cloud, taken last week.',
  ],
  bylines: ['By A. Reporter', 'By Our Correspondent', 'By The Desk', 'Staff Report'],
  runningHeads: ['The Quiet Atlas', 'Notes on Tides', 'A Small History of Clocks', 'The Long Way Round'],
  pullQuotes: ['“The anchor does not move.”', '“Every page is a different page.”', '“Center is a decision.”'],
  terminalLines: [
    '$ grep -rn "signal" ./logs | tail -n 3',
    'logs/0412.txt:17: signal acquired, retrying',
    'logs/0413.txt:04: signal steady',
    '$ ./render --frames 30 --fps 30',
    'ok  frame 01/30  1920x1080',
    'ok  frame 02/30  1920x1080',
    'ok  frame 03/30  1920x1080',
    '$ tail -f /var/log/tide.log',
    'tide  rising  +0.4 m  06:12',
    'tide  slack   +0.0 m  09:40',
    '$ echo "the anchor holds"',
    'the anchor holds',
  ],
  colophon: 'Fictional sample layout — not a real publication',
  dateline: (date) =>
    `${EN_WEEKDAYS[date.getDay()]}, ${EN_MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`,
}

const ZH: LangCorpus = {
  mastheads: ['栖梧晨报', '澄砚日报', '禾屿晚报', '霁川时报', '松间日报'],
  headlines: [
    '钟楼多敲了一声 全城无人察觉',
    '天气预报说下雨 雨推迟到下周',
    '图书馆新进四百本书 无人预约',
    '委员会投票决定 保留委员会',
    '雨伞销量上升 预报依旧含糊',
    '电车提前两分钟到站 乘客表示不安',
    '港口灯火在漫长的冬季后重新亮起',
    '丢失的雨伞在原处被找到',
    '广场鸽子数量稳定在十二只',
    '气象台确认 这确实是天气',
  ],
  subheads: [
    '有关方面称此事“基本无害”',
    '居民表示当时“在忙别的事”',
    '后续会议定于下周二举行',
    '没有人提问，也没有人回答',
  ],
  sections: ['本地', '天气', '启事', '读者来信', '潮汐', '市集', '园艺'],
  sentences: [
    '港口的钟楼在周二多敲了一声，城里没有一个人抬头。',
    '天气预报说今天有雨，于是雨推迟到了下周。',
    '图书馆新进了四百本书，没有一本是读者点名要的。',
    '镇上新成立了一个委员会，用来决定委员会是否继续存在。',
    '集市摊位说小号雨伞和特大号帽子的生意都不错。',
    '电车将提前两分钟到站，乘客形容这个决定让人不安。',
    '灯塔看守人把灯塔重新刷成了它原本的颜色。',
    '一把丢失的雨伞被送到了失物招领处，而招领处正好在找它。',
    '镇上的乐队同意小声排练，这个折中方案没有人满意。',
    '渔船带回来的鱼比预想的少，故事比预想的多。',
    '邮局门口的新长椅被宣布为公共设施的成功案例。',
    '园丁们报告说，胡萝卜正在做胡萝卜该做的事。',
    '渡轮时刻表已按潮汐修订，而潮汐拒绝配合修订。',
    '一只猫在没有竞争对手的情况下当选为副监督员。',
    '面包店推出了一款比原来更像面包的面包。',
    '路灯将在春天重新粉刷，前提是天气允许、预算到位。',
    '年度馅饼大赛再次以平局收场，这已经是第十一年。',
    '当地一位数学爱好者确认，通往灯塔的台阶数仍然是一个数。',
    '邮局提醒居民，寄信需要贴邮票，这个细节有人忘了。',
    '广场上的喷泉被打开，然后关掉，然后又打开了。',
    '居民被告知，关于通知的那份通知已经推迟。',
    '钟表匠说钟没有问题，是其他人来早了。',
  ],
  captions: [
    '周二的广场，摄于清晨。',
    '一张长椅，保持礼貌距离拍摄。',
    '港口，什么都没发生之前的那一刻。',
    '一朵云的资料照片，摄于上周。',
  ],
  bylines: ['本报记者', '本刊记者', '编辑部', '特约撰稿'],
  runningHeads: ['静默地图集', '潮汐笔记', '钟表小史', '绕远路'],
  pullQuotes: ['“锚点不动。”', '“每一页都是新的一页。”', '“居中是一种决定。”'],
  terminalLines: [
    '$ grep -rn "信号" ./logs | tail -n 3',
    'logs/0412.txt:17: 信号已捕获，正在重试',
    'logs/0413.txt:04: 信号稳定',
    '$ ./render --frames 30 --fps 30',
    'ok  第 01/30 帧  1920x1080',
    'ok  第 02/30 帧  1920x1080',
    'ok  第 03/30 帧  1920x1080',
    '$ tail -f /var/log/tide.log',
    '潮位  上涨  +0.4 m  06:12',
    '潮位  平潮  +0.0 m  09:40',
    '$ echo "锚点不动"',
    '锚点不动',
  ],
  colophon: '虚构示例版面 · 非真实报刊',
  dateline: (date) =>
    `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 星期${ZH_WEEKDAYS[date.getDay()]}`,
}

const JA: LangCorpus = {
  mastheads: ['灯里日報', '汐凪新聞', '星屑通信', '朝凪時報'],
  headlines: [
    '時計が一度多く鳴る 誰も気づかず',
    '天気予報は雨 雨は来週へ',
    '図書館に四百冊 予約はゼロ',
    '委員会が委員会の存続を決定',
    '傘の売上増 予報はあいまい',
    '路面電車が二分早く到着 乗客は不安',
    '港の灯りが長い冬を終えて点灯',
    'なくした傘が見つかる なくした場所で',
    '広場の鳩は十二羽で安定',
    '気象台が確認「これは天気です」',
  ],
  subheads: [
    '関係者は「ほぼ無害」と説明',
    '住民は「ほかの仕事があった」と話す',
    '次回の会議は来週火曜に予定',
    '質問は出ず、回答もなかった',
  ],
  sections: ['地域', '天気', 'お知らせ', '投書', '潮汐', '市場', '園芸'],
  sentences: [
    '港の時計が火曜日に一度多く鳴ったが、誰も顔を上げなかった。',
    '天気予報が雨を告げたので、雨は来週へ延期された。',
    '図書館に四百冊の新しい本が届いた。予約した人はひとりもいなかった。',
    '委員会の存続を決めるための委員会が設置された。',
    '市場では小さな傘と大きな帽子がよく売れている。',
    '路面電車は二分早く到着する。乗客は落ち着かない様子だった。',
    '灯台守は灯台を、もとの色と同じ色に塗り直した。',
    'なくした傘が落とし物係に届いた。落とし物係はちょうどそれを探していた。',
    '町の吹奏楽部は静かに練習することに同意した。誰も満足していない。',
    '漁船は想定より少ない魚と、想定より多い物語を持ち帰った。',
    '郵便局の前の新しいベンチは公共の成功と発表された。',
    '庭師によると、にんじんはにんじんらしいことをしている。',
    'フェリーの時刻表は潮汐に合わせて改定された。潮汐は改定を拒んだ。',
    '猫が対抗馬なしで副監督に選出された。',
    'パン屋は、以前よりパンらしいパンを売り出した。',
    '街灯は春に塗り直される。天気と予算が許せば。',
    '恒例のパイコンテストは十一連続で引き分けとなった。',
    '地元の数学者が確認した。灯台までの段数は今も数である。',
    '郵便局は住民に、手紙には切手が必要だと注意した。',
    '広場の噴水は止められ、また動かされた。',
    'お知らせのお知らせは延期された。',
    '時計屋は言った。時計は正しく、みんなが早い。',
  ],
  captions: [
    '火曜の広場、朝の撮影。',
    'ベンチを礼儀正しい距離から撮影。',
    '港。何も起きる前のひととき。',
    '雲の資料写真。先週撮影。',
  ],
  bylines: ['本报記者', '編集部', '通信員'],
  runningHeads: ['静かな地図帳', '潮汐の覚書', '時計の小史', '遠回りの道'],
  pullQuotes: ['「錨は動かない。」', '「どのページも新しいページだ。」', '「中央は決意である。」'],
  terminalLines: [
    '$ grep -rn "signal" ./logs | tail -n 3',
    'logs/0412.txt:17: 信号を取得、再試行中',
    'logs/0413.txt:04: 信号は安定',
    '$ ./render --frames 30 --fps 30',
    'ok  frame 01/30  1920x1080',
    'ok  frame 02/30  1920x1080',
    'ok  frame 03/30  1920x1080',
    '$ tail -f /var/log/tide.log',
    '潮位  上昇  +0.4 m  06:12',
    '潮位  停潮  +0.0 m  09:40',
    '$ echo "錨は動かない"',
    '錨は動かない',
  ],
  colophon: '架空のサンプル紙面 · 実在の新聞ではありません',
  dateline: (date) =>
    `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${JA_WEEKDAYS[date.getDay()]}）`,
}

const KO: LangCorpus = {
  mastheads: ['가온빛 신문', '물결 일보', '달무리 시보', '별빛여울 보도'],
  headlines: [
    '시계가 한 번 더 울렸다 아무도 몰랐다',
    '일기예보는 비, 비는 다음 주로',
    '도서관에 새 책 400권 예약은 0건',
    '위원회가 위원회 유지를 결정',
    '우산 판매 증가 예보는 여전히 모호',
    '전차가 2분 일찍 도착 승객은 불안',
    '항구 불빛이 긴 겨울 끝에 다시 켜졌다',
    '잃어버린 우산을 잃어버린 곳에서 찾았다',
    '광장 비둘기 열두 마리로 안정',
    '기상청 확인 "이것은 날씨입니다"',
  ],
  subheads: [
    '관계자는 "대체로 무해하다"고 밝혔다',
    '주민들은 "다른 일이 있었다"고 말했다',
    '후속 회의는 다음 주 화요일로 예정',
    '질문은 없었고 답변도 없었다',
  ],
  sections: ['지역', '날씨', '공지', '독자편지', '조위', '장터', '원예'],
  sentences: [
    '항구의 시계가 화요일에 한 번 더 울렸지만 아무도 고개를 들지 않았다.',
    '일기예보가 비를 예보했기 때문에 비는 다음 주로 미뤄졌다.',
    '도서관에 새 책 사백 권이 도착했다. 예약한 사람은 한 명도 없었다.',
    '위원회를 유지할지 정하기 위한 위원회가 새로 구성되었다.',
    '장터에서는 작은 우산과 아주 큰 모자가 잘 팔린다.',
    '전차는 2분 일찍 도착한다. 승객들은 불안해했다.',
    '등대지기는 등대를 원래 색과 같은 색으로 다시 칠했다.',
    '잃어버린 우산이 분실물 센터로 돌아왔다. 센터는 마침 그 우산을 찾고 있었다.',
    '마을 악단은 조용히 연습하기로 합의했다. 아무도 만족하지 못했다.',
    '어선은 예상보다 적은 물고기와 예상보다 많은 이야기를 싣고 돌아왔다.',
    '우체국 앞 새 벤치는 공공의 성공 사례로 선언되었다.',
    '정원사들은 당근이 당근다운 일을 하고 있다고 보고했다.',
    '페리 시간표는 조위에 맞춰 개정되었다. 조위는 개정을 거부했다.',
    '고양이가 경쟁자 없이 부감독으로 선출되었다.',
    '빵집은 이전보다 빵다운 빵을 출시했다.',
    '가로등은 봄에 다시 칠해진다. 날씨와 예산이 허락하면.',
    '연례 파이 대회는 11년 연속 무승부로 끝났다.',
    '지역 수학 애호가가 확인했다. 등대까지의 계단 수는 여전히 수이다.',
    '우체국은 편지에 우표가 필요하다고 주민들에게 상기시켰다.',
    '광장의 분수는 꺼졌다가 다시 켜졌다.',
    '공지에 대한 공지는 연기되었다.',
    '시계공은 말했다. 시계는 정확하고 모두들이 일찍 온 것이다.',
  ],
  captions: [
    '화요일 광장, 아침에 촬영.',
    '벤치를 예의 있는 거리에서 촬영.',
    '항구, 아무 일도 일어나기 직전.',
    '구름 자료 사진, 지난주 촬영.',
  ],
  bylines: ['본지 기자', '편집부', '통신원'],
  runningHeads: ['조용한 지도책', '조위 기록', '시계의 작은 역사', '먼 길'],
  pullQuotes: ['“닻은 움직이지 않는다.”', '“모든 페이지는 새로운 페이지다.”', '“중앙은 결정이다.”'],
  terminalLines: [
    '$ grep -rn "signal" ./logs | tail -n 3',
    'logs/0412.txt:17: 신호 확보, 재시도 중',
    'logs/0413.txt:04: 신호 안정',
    '$ ./render --frames 30 --fps 30',
    'ok  frame 01/30  1920x1080',
    'ok  frame 02/30  1920x1080',
    'ok  frame 03/30  1920x1080',
    '$ tail -f /var/log/tide.log',
    '조위  상승  +0.4 m  06:12',
    '조위  정지  +0.0 m  09:40',
    '$ echo "닻은 움직이지 않는다"',
    '닻은 움직이지 않는다',
  ],
  colophon: '허구의 샘플 지면 · 실제 신문이 아닙니다',
  dateline: (date) =>
    `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${KO_WEEKDAYS[date.getDay()]}요일`,
}

export const CORPORA: Readonly<Record<FillerLang, LangCorpus>> = {
  en: EN,
  zh: ZH,
  ja: JA,
  ko: KO,
}

/** 拼段落：每段 2–4 句，句子不重复 */
export function buildParagraphs(
  sentences: readonly string[],
  rng: () => number,
  count: number,
  joiner = ' ',
): string[] {
  const pool = sentences.slice()
  const paragraphs: string[] = []
  for (let p = 0; p < count; p++) {
    const size = 2 + Math.floor(rng() * 3)
    const parts: string[] = []
    for (let i = 0; i < size; i++) {
      if (pool.length === 0) {
        // 句子用尽时从原表重新补
        for (const s of sentences) pool.push(s)
      }
      const index = Math.floor(rng() * pool.length)
      parts.push(pool.splice(index, 1)[0])
    }
    paragraphs.push(parts.join(joiner))
  }
  return paragraphs
}
