// ケリタイ！ の言葉（5 言語：日本語・English・한국어・简体中文・繁體中文・2026-12-16・本人）
// KL.t('キー', 入れる値…) で今の言語の文を返す（{0}{1}… を入れかえ）。ない言語は日本語
(function (root) {
  const LANGS = [['ja', '日本語'], ['en', 'English'], ['ko', '한국어'], ['zh', '简体中文'], ['tw', '繁體中文']];
  const KEY = 'keritai-lang';
  function detect() {
    if (typeof location === 'undefined') return 'ja';               // Node（テスト）
    const q = /[?&]lang=(ja|en|ko|zh|tw)\b/.exec(location.search); if (q) return q[1];
    try { const v = localStorage.getItem(KEY); if (LANGS.some(l => l[0] === v)) return v; } catch (e) {}
    for (const l of (navigator.languages || [navigator.language || 'ja'])) {
      const s = String(l).toLowerCase();
      if (s.startsWith('ja')) return 'ja';
      if (s.startsWith('ko')) return 'ko';
      if (s.startsWith('zh')) return /tw|hk|mo|hant/.test(s) ? 'tw' : 'zh';
      if (s.startsWith('en')) return 'en';
    }
    return 'en';
  }
  let cur = detect();
  // [ja, en, ko, zh, tw]
  const S = {
    subtitle: ['落ちてくるボールを<br>タップor長押しでけり上げろ', 'Tap or hold to kick<br>the falling ball back up!', '떨어지는 공을<br>탭 또는 꾹 눌러 차올려라', '点击或长按<br>把落下的球踢上去', '點擊或長按<br>把落下的球踢上去'],
    kickoff: ['キックオフ', 'Kick off', '킥오프', '开球', '開球'],
    rankBtn: ['🏆 ランキング', '🏆 Ranking', '🏆 랭킹', '🏆 排行榜', '🏆 排行榜'],
    zukanBtn: ['📖 ずかん', '📖 Ball Book', '📖 도감', '📖 图鉴', '📖 圖鑑'],
    fsOn: ['⛶ 全画面', '⛶ Fullscreen', '⛶ 전체 화면', '⛶ 全屏', '⛶ 全螢幕'],
    fsOff: ['✕ 全画面をやめる', '✕ Exit fullscreen', '✕ 전체 화면 끄기', '✕ 退出全屏', '✕ 退出全螢幕'],
    fsNo: ['ここでは全画面にできません。ブラウザで直接開くと全画面にできます', 'Fullscreen isn\'t available here. Open the page directly in your browser', '여기서는 전체 화면을 쓸 수 없어요. 브라우저에서 직접 열어 주세요', '这里无法全屏。请在浏览器中直接打开', '這裡無法全螢幕。請在瀏覽器中直接開啟'],
    fsIos: ['iPhone は 共有ボタン →「ホーム画面に追加」で、全画面で遊べます', 'On iPhone, tap Share → "Add to Home Screen" to play fullscreen', 'iPhone은 공유 → "홈 화면에 추가"로 전체 화면으로 즐길 수 있어요', 'iPhone 请点「分享」→「添加到主屏幕」即可全屏游玩', 'iPhone 請點「分享」→「加入主畫面」即可全螢幕遊玩'],
    pwBtn: ['⚡ 必殺技（テスト用）', '⚡ Specials (test)', '⚡ 필살기 (테스트용)', '⚡ 必杀技（测试用）', '⚡ 必殺技（測試用）'],
    pwFull: ['ゲージ満タン！', 'Gauge full!', '게이지 가득!', '能量满了！', '能量滿了！'],
    pw_big: ['デカ足！', 'Big foot!', '왕발!', '大脚！', '大腳！'],
    pw_mag: ['マグネット！', 'Magnet!', '자석!', '磁铁！', '磁鐵！'],
    pw_slow: ['スロー！', 'Slow-mo!', '슬로모션!', '慢动作！', '慢動作！'],
    pw_x2: ['点数2倍！', 'Double points!', '점수 2배!', '分数翻倍！', '分數加倍！'],
    pw_life: ['ライフ復活！', 'Extra life!', '라이프 회복!', '生命恢复！', '生命恢復！'],
    pw_all: ['ぜんぶのせ！', 'Everything!', '전부 다!', '全都来！', '全都來！'],
    robitBtn: ['⭐ ROBIT（テスト用）', '⭐ ROBIT (test)', '⭐ ROBIT (테스트용)', '⭐ ROBIT（测试用）', '⭐ ROBIT（測試用）'],
    cubeOk: ['そろった！', 'Solved!', '다 맞췄다!', '拼好了！', '拼好了！'],
    whereRare: ['ボールの切りかえのときに、ごくまれに', 'Very rarely, when the ball changes', '공이 바뀔 때 아주 가끔', '换球时极少出现', '換球時極少出現'],
    yarnBtn: ['🧪 キューブ・ROBIT・シャトル（テスト用）', '🧪 Cube, ROBIT & shuttle (test)', '🧪 큐브·ROBIT·셔틀콕 (테스트용)', '🧪 魔方・ROBIT・羽毛球（测试用）', '🧪 魔術方塊・ROBIT・羽球（測試用）'],
    randomBtn: ['🎲 ランダム（テスト用）', '🎲 Random (test)', '🎲 랜덤 (테스트용)', '🎲 随机（测试用）', '🎲 隨機（測試用）'],
    how: ['タップでける・長押しで強くける<br>けれるのは線より下だけ', 'Tap to kick · hold for a power kick<br>You can only kick below the line', '탭으로 차기 · 꾹 누르면 강하게<br>선 아래에서만 찰 수 있다', '点击踢球・长按大力踢<br>只能在线以下踢', '點擊踢球・長按大力踢<br>只能在線以下踢'],
    lifting: ['リフティング', 'Keepy-uppy', '리프팅', '颠球', '顛球'],
    unit: ['回', 'kicks', '회', '次', '次'],
    scoreL: ['スコア', 'Score', '점수', '得分', '得分'],
    score: ['スコア {0}', 'Score {0}', '점수 {0}', '得分 {0}', '得分 {0}'],
    hiScore: ['ハイスコア {0}', 'High score {0}', '최고 점수 {0}', '最高分 {0}', '最高分 {0}'],
    retry: ['↻ やりなおす', '↻ Retry', '↻ 다시 하기', '↻ 重来', '↻ 重來'],
    again: ['もう一回', 'Again', '한 번 더', '再来一次', '再來一次'],
    share: ['📤 シェア', '📤 Share', '📤 공유', '📤 分享', '📤 分享'],
    toTitle: ['↩ タイトルへ', '↩ Title', '↩ 타이틀로', '↩ 返回标题', '↩ 返回標題'],
    back: ['タイトルへ', 'Title', '타이틀로', '返回标题', '返回標題'],
    close: ['とじる', 'Close', '닫기', '关闭', '關閉'],
    zukanH: ['📖 ボールずかん', '📖 Ball Book', '📖 공 도감', '📖 球图鉴', '📖 球圖鑑'],
    noname: ['名なし', 'No name', '이름 없음', '无名', '無名'],
    saveName: ['名前を保存', 'Save name', '이름 저장', '保存名字', '儲存名字'],
    saved: ['保存した！', 'Saved!', '저장했다!', '已保存！', '已儲存！'],
    nameErr: ['その名前は使えません。ちがう名前にしてね', "That name can't be used. Please pick another", '그 이름은 쓸 수 없어요. 다른 이름으로 해 주세요', '这个名字不能用，请换一个', '這個名字不能用，請換一個'],
    // 遊んでいるとき
    zNew: ['📖 NEW！ {0} をずかんに登録', '📖 NEW! {0} added to the Ball Book', '📖 NEW! {0} 도감 등록', '📖 NEW！{0} 已收录进图鉴', '📖 NEW！{0} 已收錄進圖鑑'],
    power: ['強キック！', 'Power kick!', '강슛!', '大力踢！', '大力踢！'],
    miles: ['{0} 回！', '{0} kicks!', '{0}회!', '{0} 次！', '{0} 次！'],
    windUp: ['風が吹いてきた…', 'The wind is picking up…', '바람이 불기 시작했다…', '起风了…', '起風了…'],
    changeTo: ['{0}に！', '{0}!', '{0} 등장!', '变成{0}！', '變成{0}！'],
    changeGold: ['{0}！', '{0}!', '{0}!', '{0}！', '{0}！'],
    heavy: ['重い！ ためて強くけろ', 'Heavy! Hold to charge a power kick', '무겁다! 꾹 눌러 모았다가 세게 차자', '好重！长按蓄力用力踢', '好重！長按蓄力用力踢'],
    lap: ['{0} 周目！ もっと速く', 'Lap {0}! Even faster', '{0}바퀴째! 더 빠르게', '第 {0} 圈！更快了', '第 {0} 圈！更快了'],
    backSoccer: ['サッカーボールにもどった', 'Back to the soccer ball', '축구공으로 돌아왔다', '变回足球了', '變回足球了'],
    ufoIn: ['!? UFO 出現！', '!? A UFO appeared!', '!? UFO 출현!', '!? UFO 出现！', '!? UFO 出現！'],
    bossIn: ['👽 宇宙人が攻めてきた！ 強くけって太陽をぶつけろ！', '👽 Aliens are invading! Kick hard and smash them with the Sun!', '👽 외계인이 쳐들어왔다! 세게 차서 태양을 부딪쳐라!', '👽 外星人来袭！用力踢，用太阳砸飞它们！', '👽 外星人來襲！用力踢，用太陽砸飛牠們！'],
    wave2: ['👽 第 2 波が来た！', '👽 Here comes wave 2!', '👽 제2파가 왔다!', '👽 第 2 波来了！', '👽 第 2 波來了！'],
    mother: ['🛸 親玉の UFO が来た！ 4 回当てろ！', '🛸 The mothership! Hit it 4 times!', '🛸 대장 UFO가 왔다! 4번 맞혀라!', '🛸 母舰来了！打中 4 次！', '🛸 母艦來了！打中 4 次！'],
    alienLeft: ['👽 のこり {0}', '👽 {0} left', '👽 남은 수 {0}', '👽 剩余 {0}', '👽 剩餘 {0}'],
    invaded: ['宇宙人に侵略された…', 'The aliens invaded…', '외계인에게 침략당했다…', '被外星人入侵了…', '被外星人入侵了…'],
    bossClear: ['🎉 宇宙人をやっつけた！ 地球は救われた！', '🎉 You beat the aliens! Earth is saved!', '🎉 외계인을 물리쳤다! 지구는 구해졌다!', '🎉 打败了外星人！地球得救了！', '🎉 打敗了外星人！地球得救了！'],
    heroTitle: ['地球を救ったリフター', 'The lifter who saved Earth', '지구를 구한 리프터', '拯救地球的颠球王', '拯救地球的顛球王'],
    endSaved: ['宇宙人は逃げていった', 'The aliens fled', '외계인은 도망쳤다', '外星人逃走了', '外星人逃走了'],
    endPeace: ['地球の平和は、あなたの足が守った', 'Your feet kept the Earth safe', '지구의 평화는 당신의 발이 지켰다', '是你的脚守护了地球的和平', '是你的腳守護了地球的和平'],
    endKicks: ['けった回数　{0}', 'Kicks　{0}', '찬 횟수　{0}', '颠球次数　{0}', '顛球次數　{0}'],
    endScore: ['スコア　{0}', 'Score　{0}', '점수　{0}', '分数　{0}', '分數　{0}'],
    endBalls: ['けったボール　{0} 種類', 'Balls kicked　{0} kinds', '찬 공　{0}종류', '踢过的球　{0} 种', '踢過的球　{0} 種'],
    endMade: ['つくった人', 'Made by', '만든 사람', '制作', '製作'],
    endThanks: ['THANK YOU FOR PLAYING!', 'THANK YOU FOR PLAYING!', 'THANK YOU FOR PLAYING!', 'THANK YOU FOR PLAYING!', 'THANK YOU FOR PLAYING!'],
    endTap: ['タップでとばす', 'Tap to skip', '탭해서 건너뛰기', '点击跳过', '點擊跳過'],
    ufoDown: ['UFO 撃墜！ +300', 'UFO shot down! +300', 'UFO 격추! +300', '击落 UFO！+300', '擊落 UFO！+300'],
    random: ['ランダム：{0}', 'Random: {0}', '랜덤: {0}', '随机：{0}', '隨機：{0}'],
    meow: ['ニャッ', 'Meow!', '냥!', '喵！', '喵！'],
    fuwa: ['ふわっ', 'Float~', '둥실', '飘～', '飄～'],
    flap: ['バタバタ', 'Flap flap', '푸드덕', '扑腾扑腾', '撲騰撲騰'],
    cluck: ['コケッ', 'Cluck!', '꼬꼬!', '咯咯！', '咯咯！'],
    pickBtn: ['▶ あそぶ（テスト）', '▶ Play (test)', '▶ 플레이 (테스트)', '▶ 开始（测试）', '▶ 開始（測試）'],
    pinsLeft: ['のこりピン {0} 本', '{0} pins left', '남은 핀 {0}개', '剩余球瓶 {0} 个', '剩餘球瓶 {0} 個'],
    staff: ['※スタッフがおいしくいただきました', '*The staff ate it afterwards. Delicious.', '※스태프가 맛있게 먹었습니다', '※工作人员已美味地吃掉了', '※工作人員已美味地吃掉了'],
    piyo: ['ピヨ', 'Peep!', '삐약', '叽', '嘰'],
    twinYolk: ['ふたごの黄身！', 'Double yolk!', '쌍란이다!', '双黄蛋！', '雙黃蛋！'],
    hatched: ['ひよこがかえった！', 'A chick hatched!', '병아리가 태어났다!', '小鸡孵出来了！', '小雞孵出來了！'],
    hah: ['ハッッ！', 'HAH!!', '핫!!', '哈！！', '哈！！'],
    absCatch: ['腹筋で受け止められた…', 'Caught by someone\'s abs…', '복근으로 받아냈다…', '被腹肌接住了…', '被腹肌接住了…'],
    momo: ['桃太郎！', 'Momotaro!', '모모타로!', '桃太郎！', '桃太郎！'],
    strike: ['ストライク！ +100 点', 'STRIKE! +100 pts', '스트라이크! +100점', '全倒！+100 分', '全倒！+100 分'],
    daruma: ['だるまさんが ころんだ！', 'Red light… FREEZE!', '무궁화 꽃이 피었습니다!', '一二三木头人！', '一二三木頭人！'],
    lifeLeft: ['💔 のこり {0}　{1}', '💔 {0} left  {1}', '💔 남은 목숨 {0}  {1}', '💔 剩余 {0}  {1}', '💔 剩餘 {0}  {1}'],
    oneMore: ['もう一回！', 'One more try!', '한 번 더!', '再来一次！', '再來一次！'],
    kickLine: ['▼ キックライン', '▼ Kick line', '▼ 킥 라인', '▼ 踢球线', '▼ 踢球線'],
    wind: ['風', 'Wind', '바람', '风', '風'],
    hudLap: ['回・{0} 周目', 'kicks · lap {0}', '회 · {0}바퀴째', '次・第 {0} 圈', '次・第 {0} 圈'],
    // 結果
    longest: ['いちばん長く続いた：{0} 回', 'Longest streak: {0}', '최장 연속: {0}회', '最长连续：{0} 次', '最長連續：{0} 次'],
    quit: ['やめた', 'Quit', '그만뒀다', '放弃了', '放棄了'],
    boom: ['ばくだんが爆発した！', 'The bomb exploded!', '폭탄이 터졌다!', '炸弹爆炸了！', '炸彈爆炸了！'],
    catRan: ['ねこが毛糸玉にじゃれついた…', 'The cat pounced on the yarn…', '고양이가 털실에 달려들었다…', '猫扑向了毛线球…', '貓撲向了毛線球…'],
    phoneCrack: ['スマホの画面がバキバキに…', 'The phone screen shattered…', '폰 화면이 박살났다…', '手机屏幕碎成渣…', '手機螢幕碎成渣…'],
    ojiOuch: ['おじさん「いてて…」', 'Old man: "Ow ow ow…"', '아저씨 "아이고…"', '大叔：「哎哟…」', '大叔：「哎喲…」'],
    tpOut: ['トイレットペーパーがほどけた…', 'The toilet paper unrolled…', '휴지가 다 풀렸다…', '卫生纸散开了…', '衛生紙散開了…'],
    planetFell: ['{0}が落ちた…（世界の終わり）', '{0} fell… (the end of the world)', '{0}이(가) 떨어졌다… (세계의 끝)', '{0}掉下来了…（世界末日）', '{0}掉下來了…（世界末日）'],
    broke: ['{0}が割れた…', '{0} broke…', '{0}이(가) 깨졌다…', '{0}碎了…', '{0}碎了…'],
    dropped: ['{0}を落とした…', '{0} hit the ground…', '{0}을(를) 떨어뜨렸다…', '{0}掉了…', '{0}掉了…'],
    hiNew: ['ハイスコア更新！', 'New high score!', '최고 점수 경신!', '刷新最高分！', '刷新最高分！'],
    randomMode: ['ランダムモード・', 'Random mode · ', '랜덤 모드 · ', '随机模式・', '隨機模式・'],
    zukanLine: ['📖 ずかん {0} / {1}', '📖 Ball Book {0} / {1}', '📖 도감 {0} / {1}', '📖 图鉴 {0} / {1}', '📖 圖鑑 {0} / {1}'],
    zukanNew: ['（{0} 種類 NEW！）', '({0} new!)', '({0}종 NEW!)', '（新增 {0} 种！）', '（新增 {0} 種！）'],
    // ずかん
    zCnt: ['{0} / {1} 種類', '{0} / {1} balls', '{0} / {1}종', '{0} / {1} 种', '{0} / {1} 種'],
    zTap: ['ボールをタップすると説明が出る', 'Tap a ball to see its info', '공을 탭하면 설명이 나온다', '点击球查看说明', '點擊球查看說明'],
    zKicked: ['（{0} 回けった）', ' (kicked {0} times)', ' ({0}회 찼다)', '（踢了 {0} 次）', '（踢了 {0} 次）'],
    zWhere: ['出てくる所：{0}', 'Appears: {0}', '등장: {0}', '出现：{0}', '出現：{0}'],
    whereGold: ['ボールの切りかえのときに、ときどき', 'Sometimes, when the ball changes', '공이 바뀔 때 가끔', '换球时偶尔出现', '換球時偶爾出現'],
    wherePlanet: ['{0} 周目の最後（{1} 回目）', 'End of lap {0} (kick {1})', '{0}바퀴째 마지막 ({1}회째)', '第 {0} 圈最后（第 {1} 次）', '第 {0} 圈最後（第 {1} 次）'],
    whereSun: ['・そのあとずっと', ', and forever after', ' · 그 후로 계속', '・之后一直', '・之後一直'],
    tooWeak: ['ビクともしない！ 長押しで強く', 'Won\'t budge! Hold for power', '꿈쩍도 안 해! 길게 눌러 세게', '纹丝不动！长按用力踢', '紋絲不動！長按用力踢'],
    tooWeakM: ['ビクともしない！ ちょっとためてける', 'Won\'t budge! Hold a little', '꿈쩍도 안 해! 살짝 눌러 모아서', '纹丝不动！稍微按住再踢', '紋絲不動！稍微按住再踢'],
    tooWeakS: ['フルパワーで蹴れ！', 'Full power kick!', '풀파워로 차라!', '全力踢！', '全力踢！'],
    momoFell: ['鬼退治はもうできない…', 'No more ogre hunting…', '이제 도깨비 퇴치는 못 한다…', '再也去不了打鬼了…', '再也去不了打鬼了…'],
    rkMiss: ['スカッ！ 空ぶり', 'Whiff! Missed', '헛스윙!', '挥空了！', '揮空了！'],
    smash: ['スマッシュ！', 'SMASH!', '스매시!', '扣杀！', '扣殺！'],
    shareGo: ['📤 シェアする', '📤 Share', '📤 공유하기', '📤 分享', '📤 分享'],
    pracBtn: ['▶ このボールで練習（10 回でクリア）', '▶ Practice this ball (clear at 10)', '▶ 이 공으로 연습 (10번이면 클리어)', '▶ 用这个球练习（10 次过关）', '▶ 用這個球練習（10 次過關）'],
    pracStart: ['練習：{0}（10 回でクリア）', 'Practice: {0} (clear at 10)', '연습: {0} (10번이면 클리어)', '练习：{0}（10 次过关）', '練習：{0}（10 次過關）'],
    pracBoss: ['▶ ラスボス戦を練習（宇宙人を全部たおしたらクリア）', '▶ Practice the final boss (clear when all aliens are down)', '▶ 라스트 보스 연습 (외계인을 모두 쓰러뜨리면 클리어)', '▶ 练习最终头目战（打倒所有外星人过关）', '▶ 練習最終頭目戰（打倒所有外星人過關）'],
    pracClear: ['🎉 練習クリア！', '🎉 Practice cleared!', '🎉 연습 클리어!', '🎉 练习过关！', '🎉 練習過關！'],
    pracFail: ['練習失敗…もう一回！', 'Practice failed… try again!', '연습 실패… 한 번 더!', '练习失败…再来一次！', '練習失敗…再來一次！'],
    pracMode: ['練習（記録なし）', 'Practice (not recorded)', '연습 (기록 없음)', '练习（不记录）', '練習（不記錄）'],
    pracCnt: ['練習 {0} / 10', 'Practice {0} / 10', '연습 {0} / 10', '练习 {0} / 10', '練習 {0} / 10'],
    runBalls: ['今回けったボール {0} 種類', 'Balls kicked this run: {0}', '이번에 찬 공 {0}종류', '本局踢过的球 {0} 种', '本局踢過的球 {0} 種'],
    whereMid: ['1 周目は {0}〜{1} 回目のどこか（順番はランダム）', 'Lap 1: somewhere in kicks {0}–{1} (random order)', '1바퀴째 {0}~{1}회 사이 어딘가 (순서는 랜덤)', '第 1 圈第 {0}～{1} 次之间（顺序随机）', '第 1 圈第 {0}～{1} 次之間（順序隨機）'],
    whereSun2: ['・2 周目からは毎周の最後', ', then the end of every lap from lap 2', ' · 2바퀴째부터는 매번 마지막', '・第 2 圈起每圈最后', '・第 2 圈起每圈最後'],
    whereFrom: ['{0} 回目から（{1} 番目）', 'From kick {0} (#{1})', '{0}회째부터 ({1}번째)', '第 {0} 次起（第 {1} 个）', '第 {0} 次起（第 {1} 個）'],
    normalBall: ['ふつうのボール', 'A normal ball', '평범한 공', '普通的球', '普通的球'],
    // ランキング
    you: ['（あなた）', ' (you)', ' (나)', '（你）', '（你）'],
    rankN: ['{0}位', '#{0}', '{0}위', '第{0}名', '第{0}名'],
    kicksN: ['{0}回', '{0}', '{0}회', '{0}次', '{0}次'],
    empty: ['まだ記録がない', 'No records yet', '아직 기록이 없다', '还没有记录', '還沒有記錄'],
    noteFb: ['スコアが高いほど上（みんなの記録・上位 100 位まで）', 'Higher score ranks higher (everyone · top 100)', '점수가 높을수록 위 (모두의 기록 · 상위 100위)', '分数越高排名越前（所有人・前 100 名）', '分數越高排名越前（所有人・前 100 名）'],
    noteLocal: ['スコアが高いほど上（この端末の記録・みんなのランキングは公開版で）', 'Higher score ranks higher (this device · global ranking on the web version)', '점수가 높을수록 위 (이 기기의 기록 · 전체 랭킹은 공개판에서)', '分数越高排名越前（本机记录・全球排名请在公开版查看）', '分數越高排名越前（本機記錄・全球排名請在公開版查看）'],
    loading: ['読みこんでいます…', 'Loading…', '불러오는 중…', '加载中…', '載入中…'],
    youRank: ['あなた <b>{0}位</b> / {1}人（上位 {2}%）', 'You <b>#{0}</b> / {1} players (top {2}%)', '나 <b>{0}위</b> / {1}명 (상위 {2}%)', '你 <b>第{0}名</b> / {1}人（前 {2}%）', '你 <b>第{0}名</b> / {1}人（前 {2}%）'],
    players: ['{0}人が記録', '{0} players', '{0}명이 기록', '{0}人有记录', '{0}人有記錄'],
    near: ['⋮ あなたのまわり ⋮', '⋮ Around you ⋮', '⋮ 내 주변 ⋮', '⋮ 你的附近 ⋮', '⋮ 你的附近 ⋮'],
    fbFail: ['みんなの記録が読めなかったので、この端末の記録を出しています', "Couldn't load everyone's records, so this device's are shown", '모두의 기록을 불러오지 못해 이 기기의 기록을 표시합니다', '无法读取所有人的记录，显示本机记录', '無法讀取所有人的記錄，顯示本機記錄'],
    oRLocal: ['🏆 この端末で {0}位', '🏆 #{0} on this device', '🏆 이 기기에서 {0}위', '🏆 本机第{0}名', '🏆 本機第{0}名'],
    oRSaving: ['🏆 ランキングに記録しています…', '🏆 Saving to the ranking…', '🏆 랭킹에 기록 중…', '🏆 正在记录到排行榜…', '🏆 正在記錄到排行榜…'],
    oRAll: ['🏆 みんなの中で <span class="new">{0}位</span> / {1}人', '🏆 <span class="new">#{0}</span> of {1} players', '🏆 전체 <span class="new">{0}위</span> / {1}명', '🏆 全体 <span class="new">第{0}名</span> / {1}人', '🏆 全體 <span class="new">第{0}名</span> / {1}人'],
    oRFail: ['🏆 ランキングにつながりませんでした', "🏆 Couldn't connect to the ranking", '🏆 랭킹에 연결하지 못했다', '🏆 无法连接排行榜', '🏆 無法連接排行榜'],
    // シェア
    gameName: ['リフティングの達人', 'KEEPY-UPPY MASTER', 'KEEPY-UPPY MASTER', 'KEEPY-UPPY MASTER', 'KEEPY-UPPY MASTER'],
    rankLine: ['🏆 みんなの中で {0}位（{1}人中）', '🏆 #{0} of {1} players', '🏆 전체 {0}위 ({1}명 중)', '🏆 全体第{0}名（共{1}人）', '🏆 全體第{0}名（共{1}人）'],
    zukanShare: ['📖 ボールずかん {0} / {1}', '📖 Ball Book {0} / {1}', '📖 공 도감 {0} / {1}', '📖 球图鉴 {0} / {1}', '📖 球圖鑑 {0} / {1}'],
    shareFoot: ['あなたは何回けれる？ ▶ ブラウザで無料', 'How many can you do? ▶ Free in your browser', '당신은 몇 번? ▶ 브라우저에서 무료', '你能踢几次？▶ 浏览器免费玩', '你能踢幾次？▶ 瀏覽器免費玩'],
    shareText: ['{0}で {1} 回リフティング！（スコア {2}・最長 {3} 回連続）', 'I did {1} kicks in {0} (score {2}, best streak {3})', '{0}에서 리프팅 {1}회! (점수 {2} · 최장 {3}회 연속)', '在{0}颠球 {1} 次！（得分 {2}・最长连续 {3} 次）', '在{0}顛球 {1} 次！（得分 {2}・最長連續 {3} 次）'],
    titleL: ['称号：{0}', 'Title: {0}', '칭호: {0}', '称号：{0}', '稱號：{0}'],
    tags: ['#リフティングの達人', '#KeepyUppyMaster #リフティングの達人', '#KeepyUppyMaster #リフティングの達人', '#KeepyUppyMaster #リフティングの達人', '#KeepyUppyMaster #リフティングの達人'],
  };
  // ボールの名前（日本語は logic.js の name）
  const BALL = {
    soccer: ['Soccer ball', '축구공', '足球', '足球'], giant: ['Giant soccer ball', '거대 축구공', '巨型足球', '巨型足球'],
    balloon: ['Balloon', '풍선', '气球', '氣球'], melon: ['Watermelon', '수박', '西瓜', '西瓜'], tennis: ['Tennis ball', '테니스공', '网球', '網球'],
    rugby: ['Rugby ball', '럭비공', '橄榄球', '橄欖球'], cat: ['Yarn ball', '털실 뭉치', '毛线球', '毛線球'], tp: ['Toilet paper', '두루마리 휴지', '卫生纸', '衛生紙'],
    baseball: ['Boomerang', '부메랑', '回旋镖', '迴力鏢'], ojisan: ['Old man', '아저씨', '大叔', '大叔'], medicine: ['Medicine ball', '메디신볼', '药球', '藥球'],
    onigiri: ['Rubik\'s Cube', '루빅스 큐브', '魔方', '魔術方塊'], beach: ['Beach ball', '비치볼', '沙滩球', '沙灘球'], phone: ['Smartphone', '스마트폰', '手机', '手機'],
    octopus: ['Octopus', '문어', '章鱼', '章魚'], chicken: ['Shuttlecock', '셔틀콕', '羽毛球', '羽球'], fugu: ['Pufferfish', '가시복', '刺鲀', '刺魨'],
    pingpong: ['Ping-pong ball', '탁구공', '乒乓球', '乒乓球'], snow: ['Snowball', '눈덩이', '雪球', '雪球'], daruma: ['Daruma doll', '다루마 인형', '达摩不倒翁', '達摩不倒翁'],
    bomb: ['Bomb', '폭탄', '炸弹', '炸彈'], bowling: ['Bowling ball', '볼링공', '保龄球', '保齡球'], egg: ['Raw egg', '날달걀', '生鸡蛋', '生雞蛋'],
    peach: ['Peach', '복숭아', '桃子', '桃子'], clock: ['Clock', '시계', '时钟', '時鐘'],
    planet: ['Planet', '행성', '行星', '行星'], earth: ['Earth', '지구', '地球', '地球'], moon: ['Moon', '달', '月亮', '月亮'],
    saturn: ['Saturn', '토성', '土星', '土星'], sun: ['Sun', '태양', '太阳', '太陽'], gold: ['Golden ball', '황금 공', '金球', '金球'], robit: ['ROBIT', 'ROBIT', 'ROBIT', 'ROBIT'],
  };
  // 称号（日本語は logic.js の TITLES）
  const TITLE = {
    'ボールに嫌われた人': ['Hated by the ball', '공에게 미움받는 사람', '被球讨厌的人', '被球討厭的人'],
    '休み時間の人': ['Recess kicker', '쉬는 시간의 사람', '课间玩球的人', '下課玩球的人'],
    '部活の一年生': ['Club rookie', '동아리 1학년', '社团新人', '社團新人'],
    'レギュラー': ['Starter', '주전 선수', '正式队员', '正式隊員'],
    'エースストライカー': ['Ace striker', '에이스 스트라이커', '王牌前锋', '王牌前鋒'],
    '球技なんでも屋': ['Master of all balls', '구기 만능맨', '球类万事通', '球類萬事通'],
    'なんでもける人': ['Kicks anything', '뭐든 차는 사람', '什么都踢的人', '什麼都踢的人'],
    '町内のリフティング王': ['Neighborhood keepy-uppy king', '동네 리프팅 왕', '街区颠球王', '街區顛球王'],
    'リフティングの鬼': ['Keepy-uppy demon', '리프팅의 귀신', '颠球狂魔', '顛球狂魔'],
    '伝説のリフター': ['Legendary juggler', '전설의 리프터', '传说中的颠球手', '傳說中的顛球手'],
    '世界のリフター': ['World-class juggler', '세계적인 리프터', '世界级颠球手', '世界級顛球手'],
    '地球をけった人': ['Kicked the Earth', '지구를 찬 사람', '踢过地球的人', '踢過地球的人'],
    '2 周目の人': ['Lap 2 player', '2바퀴째의 사람', '第 2 圈的人', '第 2 圈的人'],
    '月までけった人': ['Kicked to the Moon', '달까지 찬 사람', '踢上月球的人', '踢上月球的人'],
    '3 周目の人': ['Lap 3 player', '3바퀴째의 사람', '第 3 圈的人', '第 3 圈的人'],
    '土星の輪をくぐった人': ["Through Saturn's rings", '토성 고리를 통과한 사람', '穿过土星环的人', '穿過土星環的人'],
    '太陽をけった人': ['Kicked the Sun', '태양을 찬 사람', '踢过太阳的人', '踢過太陽的人'],
  };
  // 言葉のならび（おじさん・スマホの通知）
  const LIST = {
    oji: [
      ['いたっ', 'ちょっと', 'やめて', '腰が…', 'まだ月曜だよ', '会議に遅れる', 'ネクタイが', '昔はやんちゃしてた', 'もう一回！', 'たかいたかーい', '酔ってきた', '家族には内緒で', 'わし、ボールじゃないよ', '部長に言いつける', 'ありがとう…？'],
      ['Ouch', 'Hey now', 'Stop it', 'My back…', "It's only Monday", "I'll be late for my meeting", 'My tie!', 'I was wild once', 'One more!', 'Wheee!', "I'm getting dizzy", "Don't tell my family", "I'm not a ball, you know", "I'm telling the boss", 'Thanks…?'],
      ['아야', '잠깐만', '그만해', '허리가…', '아직 월요일인데', '회의에 늦겠어', '넥타이가', '왕년엔 좀 놀았지', '한 번 더!', '높이높이~', '어지러워', '가족한텐 비밀로', '난 공이 아니라고', '부장님한테 이를 거야', '고마워…?'],
      ['好痛', '喂喂', '别踢了', '我的腰…', '才星期一啊', '开会要迟到了', '我的领带', '我年轻时也很野', '再来一次！', '举高高～', '有点晕了', '别告诉我家人', '我可不是球啊', '我要告诉部长', '谢谢…？'],
      ['好痛', '喂喂', '別踢了', '我的腰…', '才星期一啊', '開會要遲到了', '我的領帶', '我年輕時也很野', '再來一次！', '舉高高～', '有點暈了', '別告訴我家人', '我可不是球啊', '我要告訴部長', '謝謝…？'],
    ],
    notif: [   // 0「好きだよ」の次は、かならず 1「まちがえて送った」（game.js・2026-12-18・本人：もっとおもしろく）
      ['先輩：好きだよ', '先輩：↑ まちがえて送った', '元カノ：元気？', 'お母さん：部屋そうじしたよ', '上司：明日 5 時集合で', '銀行：残高 3 円', '犬：散歩まだ？', '歩数計：今日は 3 歩です', '推しが配信を始めました', '未来の自分：まだけってるの？', '宅配：ボールをお届けしました', 'スマホ：けらないでください', '充電 残り 1%'],
      ['Senpai: I love you', 'Senpai: oops, wrong person', 'Ex: hey, u up?', 'Mom: I cleaned your room', 'Boss: meeting at 5 a.m.', 'Bank: balance $0.03', 'Dog: walk?? walk???', 'Steps today: 3', 'Your fave just went live', 'Future you: still kicking?', 'Delivered: 1 ball', 'Phone: please stop kicking me', 'Battery 1%'],
      ['선배: 좋아해', '선배: ↑ 잘못 보냈어', '전 애인: 잘 지내?', '엄마: 네 방 청소했다', '부장님: 내일 5시 집합', '은행: 잔액 30원', '강아지: 산책 아직?', '오늘 걸음 수: 3보', '최애가 방송을 시작했습니다', '미래의 나: 아직도 차?', '택배: 공을 배달했습니다', '폰: 차지 말아 주세요', '배터리 1%'],
      ['学长：我喜欢你', '学长：↑ 发错人了', '前任：在吗？', '妈妈：帮你打扫房间了', '上司：明天 5 点集合', '银行：余额 0.3 元', '狗狗：还不去散步？', '今日步数：3 步', '你推的主播开播了', '未来的你：还在踢？', '快递：球已送达', '手机：请不要踢我', '电量剩 1%'],
      ['學長：我喜歡你', '學長：↑ 傳錯人了', '前任：在嗎？', '媽媽：幫你打掃房間了', '上司：明天 5 點集合', '銀行：餘額 1 元', '狗狗：還不去散步？', '今日步數：3 步', '你推的主播開台了', '未來的你：還在踢？', '宅配：球已送達', '手機：請不要踢我', '電量剩 1%'],
    ],
  };
  // ライフを失ったときのひとこと・ボールの説明（ボールの id ごと）
  const LOST = {
    cat: ['ねこから取り返した', 'Got it back from the cat', '고양이한테서 되찾았다', '从猫那里抢回来了', '從貓那裡搶回來了'],
    chicken: ['シャトルを拾った', 'Picked up the shuttle', '셔틀콕을 주웠다', '捡起了羽毛球', '撿起了羽球'],
    egg: ['新しいたまご', 'A new egg', '새 달걀', '新的鸡蛋', '新的雞蛋'],
    melon: ['新しいスイカ', 'A new watermelon', '새 수박', '新的西瓜', '新的西瓜'],
    phone: ['機種変した', 'Got a new phone', '기종 변경했다', '换了新手机', '換了新手機'],
    bomb: ['新しいばくだん', 'A new bomb', '새 폭탄', '新的炸弹', '新的炸彈'],
    ojisan: ['おじさん「まだまだ！」', 'Old man: "Not done yet!"', '아저씨 "아직이야!"', '大叔：「还没完！」', '大叔：「還沒完！」'],
    invade: ['宇宙人を押しもどした', 'Pushed the aliens back', '외계인을 밀어냈다', '把外星人推回去了', '把外星人推回去了'],
    tp: ['新しいロール', 'A new roll', '새 휴지', '新的一卷', '新的一捲'],
  };
  const HINT = {
    giant: ['でかい！', 'Huge!', '크다!', '好大！', '好大！'],
    balloon: ['ふわふわ…風に注意', 'Floaty… watch the wind', '둥실둥실… 바람 조심', '轻飘飘…小心风', '輕飄飄…小心風'],
    melon: ['つるっとすべる', 'Slippery!', '미끌미끌', '滑溜溜', '滑溜溜'],
    cat: ['ねこがちょっかいを出してくる', 'The cat keeps batting at it', '고양이가 자꾸 건드린다', '猫会来捣乱', '貓會來搗亂'],
    onigiri: ['10 回けるとそろう！ どこへとぶかは…', '10 kicks solves it! Where it flies is…', '10번 차면 다 맞춰진다! 어디로 튈지는…', '踢 10 次就能拼好！会飞去哪…', '踢 10 次就能拼好！會飛去哪…'],
    tp: ['けるほどほどける', 'Unrolls as you kick', '찰수록 풀린다', '越踢越散开', '越踢越散開'],
    ojisan: ['…おじさん？', '…an old man?', '…아저씨?', '…大叔？', '…大叔？'],
    phone: ['落とすと画面が割れる', 'Drop it and the screen cracks', '떨어뜨리면 화면이 깨진다', '掉了屏幕会碎', '掉了螢幕會碎'],
    chicken: ['ときどきふわっと浮く', 'Floats up now and then', '가끔 둥실 떠오른다', '偶尔会飘起来', '偶爾會飄起來'],
    earth: S.heavy,
    moon: ['重力 1/6…ふわーっ', '1/6 gravity… floaty', '중력 1/6… 둥실~', '重力 1/6…飘起来了', '重力 1/6…飄起來了'],
    saturn: ['フルパワーでけらないと上がらない！', "Won't rise unless you kick at full power!", '풀파워로 차야만 올라간다!', '不全力踢就上不去！', '不全力踢就上不去！'],
    medicine: ['重い！ タップだけでは動かない。ちょっとでも長押しすればける', 'Heavy! A tap won\'t move it — hold even a little', '무겁다! 탭만으로는 안 움직인다. 살짝만 길게 눌러도 찬다', '好重！只点一下踢不动，稍微按住就能踢', '好重！只點一下踢不動，稍微按住就能踢'],
    peach: ['10 回けると…？', '10 kicks and…?', '10번 차면…?', '踢 10 次会…？', '踢 10 次會…？'],
    clock: ['けるたびに速くなる！', 'Speeds up with every kick!', '찰 때마다 빨라진다!', '每踢一次就变快！', '每踢一次就變快！'],
    bowling: ['上のピンをたおせ！ 1 本 10 点・ストライクで +100', 'Knock down the pins! 10 pts each, STRIKE +100', '위의 핀을 쓰러뜨려라! 1개 10점・스트라이크 +100', '撞倒上面的球瓶！每个 10 分・全倒 +100', '撞倒上面的球瓶！每個 10 分・全倒 +100'],
    pingpong: ['ラケットが打ち返してくる。マックスまでためて、はしをけってラケットから離せば空ぶり（+30）', 'A paddle hits it back — a full-power smash off the edge, away from it, makes it whiff (+30)', '라켓이 받아친다. 끝까지 모아 가장자리를 차서 라켓에서 멀어지면 헛스윙 (+30)', '球拍会打回来。蓄满力踢边缘让球远离球拍就会挥空（+30）', '球拍會打回來。蓄滿力踢邊緣讓球遠離球拍就會揮空（+30）'],
    baseball: ['弧をえがいてもどってくる', 'Curves out and comes back', '호를 그리며 돌아온다', '划个弧又飞回来', '劃個弧又飛回來'],
    rugby: ['ど真ん中でまっすぐ上。少しずれると大きく横へ', 'Hit dead center to go straight up — a little off and it flies sideways', '정중앙이면 똑바로 위로. 조금만 빗나가도 크게 옆으로', '踢正中间就直直往上，稍偏一点就大大飞向旁边', '踢正中間就直直往上，稍偏一點就大大飛向旁邊'],
    sun: ['ラスボス！ 強くけって太陽を宇宙人にぶつけろ', 'FINAL BOSS! Kick hard to hit the aliens with the Sun', '최종 보스! 세게 차서 태양을 외계인에게 부딪쳐라', '最终 BOSS！用力踢，用太阳砸外星人', '最終 BOSS！用力踢，用太陽砸外星人'],
    octopus: ['墨に注意！', 'Watch out for ink!', '먹물 주의!', '小心墨汁！', '小心墨汁！'],
    fugu: ['ふくらむと当てやすい', 'Easier to hit when puffed up', '부풀면 맞히기 쉽다', '鼓起来更好踢', '鼓起來更好踢'],
    snow: ['けるたびに小さくなる', 'Shrinks with every kick', '찰 때마다 작아진다', '每踢一次就变小', '每踢一次就變小'],
    daruma: ['だるまさんが…', 'Red light…', '무궁화 꽃이…', '一二三…', '一二三…'],
    bomb: ['けり続けないと爆発！', 'Keep kicking or it explodes!', '계속 안 차면 폭발!', '不一直踢就会爆炸！', '不一直踢就會爆炸！'],
    robit: ['レア！ けるたびに +30', 'Rare! +30 per kick', '레어! 찰 때마다 +30', '稀有！每踢一次 +30', '稀有！每踢一次 +30'],
    gold: ['けるたびにコイン！', 'Coins with every kick!', '찰 때마다 코인!', '每踢一次都有金币！', '每踢一次都有金幣！'],
  };
  const idx = () => Math.max(0, LANGS.findIndex(l => l[0] === cur));
  function t(k) {
    const row = S[k]; let s = row ? (row[idx()] != null ? row[idx()] : row[0]) : k;
    for (let i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(arguments[i]);
    // 韓国語の助詞：前の字にパッチムがあるかで 이/가・을/를 をえらぶ（ハングル以外の後ろはそのまま）
    if (cur === 'ko') s = s.replace(/([가-힣])(이\(가\)|을\(를\))/g, (m, c, p) => { const b = (c.charCodeAt(0) - 0xAC00) % 28 > 0; return c + (p[0] === '이' ? (b ? '이' : '가') : (b ? '을' : '를')); });
    return s;
  }
  const pick = (row, ja) => !row ? ja : idx() === 0 ? (ja != null ? ja : row[0]) : (row.length === 5 ? row[idx()] : row[idx() - 1]);
  const KL = {
    LANGS, t,
    get cur() { return cur; },
    set(l) { if (!LANGS.some(x => x[0] === l)) return; cur = l; try { localStorage.setItem(KEY, l); } catch (e) {} KL.apply(); },
    ball: (b) => pick(BALL[b.id], b.name),
    title: (ja) => pick(TITLE[ja], ja),
    list: (k) => LIST[k][idx()],
    lost: (id) => LOST[id] ? LOST[id][idx()] : t('oneMore'),
    hint: (id) => HINT[id] ? HINT[id][idx()] : '',
    // 画面の文字：data-t（文字）・data-th（<br> つき）・data-tp（入力の見本）
    apply() {
      if (typeof document === 'undefined') return;
      document.documentElement.lang = ['ja', 'en', 'ko', 'zh-Hans', 'zh-Hant'][idx()];
      for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
      for (const el of document.querySelectorAll('[data-th]')) el.innerHTML = t(el.dataset.th);
      for (const el of document.querySelectorAll('[data-tp]')) el.placeholder = t(el.dataset.tp);
    },
    _S: S, _BALL: BALL, _TITLE: TITLE, _LIST: LIST, _LOST: LOST, _HINT: HINT,
  };
  if (typeof module !== 'undefined') module.exports = KL; else root.KL = KL;
})(typeof window !== 'undefined' ? window : globalThis);
