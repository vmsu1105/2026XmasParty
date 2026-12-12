// ========================================================
// 2026 聖誕火鍋派對 - 同步密室劇本殺 6 大故事劇本庫
// (10回合動態四要素真相拼圖版：誰 / 什麼時候 / 在什麼地方 / 做什麼)
// 主角：我愛阿秋霸
// ========================================================

const NPCS = {
  luhou: { name: '正在喝獺祭的鹿厚厚', emoji: '🍶', title: '微醺見證人' },
  cow: { name: '愛睡覺的牛牛', emoji: '🐮', title: '夢話預言家' },
  jerry: { name: '喜歡酪梨的傑瑞', emoji: '🥑', title: '酪梨狂熱者' },
  dove: { name: '身上有氣味護身符的幼鴿', emoji: '🕊️', title: '氣味守護者' },
  functional: { name: '已讀不回訊息的 Functional', emoji: '📱', title: '神祕已讀王' }
};

function buildCluedoStory(cfg) {
  const {
    id, title, badge, emoji, hideTraitorFromGood = false,
    intro, factions, puzzleHintTitle, casePools,
    defectToEvilLabel, defectToGoodLabel, defectToggleLabel,
    extraDiscoverTraitor = false
  } = cfg;

  const evilNotice = hideTraitorFromGood
    ? '🎭【隱藏內鬼絕密提示】其他人以為這是純合作密室！你開局並不知道完整真相拼圖，請演戲假裝一起討論排除線索，並用假情報誤導他們！'
    : `🗡️【${factions.evil.name}密電】為了公平競技，你開局並不知道「誰/何時/何地/做什麼」的完整真相！請邊演戲邊偷聽好人的排除法，趁機放假消息攪局並活過公投！`;

  return {
    id,
    title,
    badge,
    emoji,
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood,
    intro,
    factions,
    maxRounds: 10,
    puzzleHintTitle,
    casePools,
    rounds: [
      {
        round: 1,
        title: '第 1 回合：案發初期・搜查「是誰（Who）」的第一手線索',
        publicBrief: `「我愛阿秋霸」號召眾人調查「${puzzleHintTitle}」！本局真相由【誰 / 什麼時候 / 在什麼地方 / 做什麼】4 大要素組成，每場答案皆不同！本回合先從「嫌疑對象」查起！`,
        focusElement: 'who',
        evilClues: [evilNotice],
        actions: [
          { id: `${id}_r1_clue_a`, label: '🔎 搜查【👤 誰 / 🕒 時間】方向線索', type: 'clue', categories: ['who', 'when'], desc: '調查嫌疑人與案發時間的不在場證明' },
          { id: `${id}_r1_clue_b`, label: '🔎 搜查【📍 地點 / 🎬 手法】方向線索', type: 'clue', categories: ['where', 'what'], desc: '採證案發現場空間與手法細節' },
          { id: `${id}_r1_shield`, label: '🕊️ 求取「幼鴿氣味護身符」防身', type: 'shield', desc: '本回合免疫查驗與情報污染' }
        ],
        rareActions: [
          {
            id: `${id}_r1_corrupt`,
            label: '💉【反派專屬】秘密污染一名玩家的搜查情報',
            type: 'corrupt_clue',
            allowedFaction: 'evil',
            needsTarget: true,
            chance: 1.0,
            desc: '若目標本回合有搜查拿情報且未開盾，將收到假線索誤導！'
          }
        ]
      },
      {
        round: 2,
        title: '第 2 回合：交叉對質・核對「誰（Who）」的不在場證明',
        publicBrief: '「我愛阿秋霸」要求大家各自報出手上的「人物排除線索」，縮小到底是誰幹的範圍！',
        focusElement: 'who',
        evilClues: [evilNotice, '🗣️ 聽聽好人排除了哪幾個人，記住剩下的嫌疑人！'],
        actions: [
          { id: `${id}_r2_clue_a`, label: '🔎 搜查【👤 誰 / 🕒 時間】方向線索', type: 'clue', categories: ['who', 'when'], desc: '繼續深入追查嫌疑人與作案時間' },
          { id: `${id}_r2_clue_b`, label: '🔎 搜查【📍 地點 / 🎬 手法】方向線索', type: 'clue', categories: ['where', 'what'], desc: '追查案發地點與作案手段' },
          { id: `${id}_r2_shield`, label: '🕊️ 配戴氣味護身符防身', type: 'shield', desc: '本回合免疫查驗與情報污染' }
        ],
        rareActions: [
          {
            id: `${id}_r2_corrupt`,
            label: '💉【反派專屬】秘密污染一名玩家的搜查情報',
            type: 'corrupt_clue',
            allowedFaction: 'evil',
            needsTarget: true,
            chance: 1.0,
            desc: '讓目標這回合拿到的線索變成假排除證詞，由他自己報出來誤導大家！'
          },
          {
            id: `${id}_r2_reveal_truth`,
            label: '📢【超稀有・公開鐵證】鎖定一項正確真相並公布給全場！',
            type: 'reveal_truth',
            allowedFaction: 'good',
            chance: 0.12,
            desc: '（全場極低機率 12% 出現、限 1 次）直接抽出並公開四要素其中一項 100% 正解！'
          }
        ]
      },
      {
        round: 3,
        title: '第 3 回合：時間線拼圖・追查「什麼時候（When）」',
        publicBrief: '人物線索逐漸明朗，接下來進入「時間線」追查！同時暗處似乎有人蠢蠢欲動…',
        focusElement: 'when',
        evilClues: [evilNotice, '⚖️ 下一回合就是第 1 次公投處決！快利用假情報或演戲把仇恨引導到好人身上！'],
        actions: [
          { id: `${id}_r3_clue_a`, label: '🔎 搜查【👤 誰 / 🕒 時間】方向線索', type: 'clue', categories: ['who', 'when'], desc: '收集人物與時間排除證詞' },
          { id: `${id}_r3_clue_b`, label: '🔎 搜查【📍 地點 / 🎬 手法】方向線索', type: 'clue', categories: ['where', 'what'], desc: '收集地點與手法排除證詞' },
          { id: `${id}_r3_shield`, label: '🛡️ 開啟氣味護身符防禦', type: 'shield', desc: '本回合免疫查驗與情報污染' }
        ],
        rareActions: [
          {
            id: `${id}_r3_rare_inspect`,
            label: '🔍【超稀有技能】真實之眼・查驗一位玩家的真實陣營',
            type: 'inspect',
            allowedFaction: 'any',
            needsTarget: true,
            chance: 0.22,
            desc: '（全場僅極少數人才能刷到的稀有技能，用完即消！）'
          },
          {
            id: `${id}_r3_defect_e`,
            label: defectToEvilLabel,
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.16,
            desc: '（超稀有・每人限1次）收到對立陣營秘密招攬，換邊站嗎？'
          },
          {
            id: `${id}_r3_corrupt`,
            label: '💉【反派專屬】秘密污染一名玩家的搜查情報',
            type: 'corrupt_clue',
            allowedFaction: 'evil',
            needsTarget: true,
            chance: 1.0,
            desc: '在第一次公投前偷偷替換目標的搜查線索！'
          }
        ]
      },
      {
        round: 4,
        title: '第 4 回合：⚖️ 第一次全場公投處決！',
        publicBrief: '緊張時刻！「我愛阿秋霸」宣布啟動【第 1 次公投處決】！大家必須討論後投票選出最可疑的人關進小黑屋（最高票出局，平票則無人出局）！',
        focusElement: 'when',
        evilClues: ['⚖️【生存危機】如果不想被投進小黑屋，趕快把票灌給某位無辜的好人！'],
        actions: [
          { id: `${id}_r4_vote`, label: '⚖️ 投票處決一名嫌疑人（關進小黑屋）', type: 'vote', needsTarget: true, desc: '獲得最高票者本回合結束將出局觀戰！' }
        ],
        rareActions: []
      },
      {
        round: 5,
        title: '第 5 回合：空間搜證・追查「在什麼地方（Where）」',
        publicBrief: '第一次公投落幕，「我愛阿秋霸」帶著倖存者前往各地點採證，找出真正的案發地點！',
        focusElement: 'where',
        evilClues: [evilNotice, '💣 本回合依然無法結案，快趁大家剛經歷公投人心惶惶時打探地點線索！'],
        actions: [
          { id: `${id}_r5_clue_a`, label: '🔎 搜查【👤 誰 / 🕒 時間】方向線索', type: 'clue', categories: ['who', 'when'], desc: '追查未齊全的人物或時間線索' },
          { id: `${id}_r5_clue_b`, label: '🔎 搜查【📍 地點 / 🎬 手法】方向線索', type: 'clue', categories: ['where', 'what'], desc: '追查案發地點與犯案經過線索' },
          { id: `${id}_r5_shield`, label: '🛡️ 舉起護盾保護自己', type: 'shield', desc: '本回合免疫查驗與情報污染' }
        ],
        rareActions: [
          {
            id: `${id}_r5_defect_g`,
            label: defectToGoodLabel,
            type: 'defect_to_good',
            allowedFaction: 'evil',
            chance: 0.16,
            desc: '（超稀有・每人限1次）良心發現，決定秘密洗白幫好人破案！'
          },
          {
            id: `${id}_r5_corrupt`,
            label: '💉【反派專屬】秘密污染一名玩家的搜查情報',
            type: 'corrupt_clue',
            allowedFaction: 'evil',
            needsTarget: true,
            chance: 1.0,
            desc: '讓目標拿到假線索誤導大家！（亦可選擇改拿武器）'
          },
          {
            id: `${id}_r5_reveal_truth`,
            label: '📢【超稀有・公開鐵證】鎖定一項正確真相並公布給全場！',
            type: 'reveal_truth',
            allowedFaction: 'good',
            chance: 0.12,
            desc: '（全場極低機率 12% 出現、限 1 次）直接抽出並公開四要素其中一項 100% 正解！'
          }
        ]
      },
      {
        round: 6,
        title: '第 6 回合：犯案手法・追查「做什麼（What）」',
        publicBrief: '大家開始拼湊最後一塊拼圖——犯人到底做了什麼事？同時下回合將迎來第 2 次公投！',
        focusElement: 'what',
        evilClues: [evilNotice, '💣 下回合就是第 2 次公投！趁這回合再丟一次假情報把犯案動作攪渾！'],
        actions: [
          { id: `${id}_r6_clue_a`, label: '🔎 搜查【👤 誰 / 🕒 時間】方向線索', type: 'clue', categories: ['who', 'when'], desc: '補齊人物或時間排除線索' },
          { id: `${id}_r6_clue_b`, label: '🔎 搜查【📍 地點 / 🎬 手法】方向線索', type: 'clue', categories: ['where', 'what'], desc: '補齊地點或手法排除線索' },
          { id: `${id}_r6_shield`, label: '🕊️ 求取氣味護身符防身', type: 'shield', desc: '防止別人查驗或污染自己' }
        ],
        rareActions: [
          {
            id: `${id}_r6_rare_inspect`,
            label: '🕵️【超稀有技能】真實之眼・查驗一名玩家的最新立場',
            type: 'inspect',
            allowedFaction: 'any',
            needsTarget: true,
            chance: 0.22,
            desc: '（全場僅 1～2 人有機會刷到，可抓出剛跳槽者！）'
          },
          {
            id: `${id}_r6_toggle`,
            label: defectToggleLabel,
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.15,
            desc: '（最後跳槽機會・每人限1次）看準局勢悄悄換邊站！'
          },
          {
            id: `${id}_r6_corrupt`,
            label: '💉【反派專屬】秘密污染一名玩家的搜查情報',
            type: 'corrupt_clue',
            allowedFaction: 'evil',
            needsTarget: true,
            chance: 1.0,
            desc: '在第二次公投前干擾好人手上的線索！'
          }
        ]
      },
      {
        round: 7,
        title: '第 7 回合：⚖️ 第二次全場公投處決！',
        publicBrief: '第二次關鍵公投開始！「我愛阿秋霸」要求大家在正式結案指認前，先把藏在暗處的叛徒投票關進小黑屋！',
        focusElement: 'what',
        evilClues: ['⚖️【關鍵一票】只要能把無辜好人投出去讓存活人數拉近，反派馬上就能人數壓制獲勝！'],
        actions: [
          { id: `${id}_r7_vote`, label: '⚖️ 投票處決一名嫌疑人（關進小黑屋）', type: 'vote', needsTarget: true, desc: '投出你心中最後的叛徒或阻礙者！' }
        ],
        rareActions: []
      },
      {
        round: 8,
        title: '第 8 回合：全場大對質・四要素最後核對',
        publicBrief: '下回合就要正式開放【真相拼圖結案】！所有人把「誰 / 什麼時候 / 在哪裡 / 做什麼」的排除結果做最後交叉確認！',
        focusElement: 'all',
        evilClues: ['🗡️【最後準備】下回合好人就可以送出四要素拼圖結案了！快觀察誰講出了最接近真相的組合，做好最後干擾！'],
        actions: [
          { id: `${id}_r8_clue_a`, label: '🔎 最後搜查【👤 誰 / 🕒 時間】線索', type: 'clue', categories: ['who', 'when'], desc: '做最後人物與時間確認' },
          { id: `${id}_r8_clue_b`, label: '🔎 最後搜查【📍 地點 / 🎬 手法】線索', type: 'clue', categories: ['where', 'what'], desc: '做最後地點與手法確認' },
          { id: `${id}_r8_shield`, label: '🛡️ 開啟防禦護盾防身', type: 'shield', desc: '本回合免疫查驗與情報污染' }
        ],
        rareActions: [
          {
            id: `${id}_r8_corrupt`,
            label: '💉【反派專屬】秘密污染一名玩家的最後搜查情報',
            type: 'corrupt_clue',
            allowedFaction: 'evil',
            needsTarget: true,
            chance: 1.0,
            desc: '讓他在最後一刻拿到假情報，在 R10 選錯拼圖！'
          },
          {
            id: `${id}_r8_group_corrupt`,
            label: '🌫️【反派終極干擾】群體認知污染！（隨機干擾 2 位搜查者）',
            type: 'group_corrupt',
            allowedFaction: 'evil',
            chance: 1.0,
            desc: '在 R10 最終結案前，隨機讓 2 位沒開盾搜查的好人拿到 50% 真/假干擾線索！'
          }
        ]
      },
      {
        round: 9,
        title: '第 9 回合：🌑 黎明前的黑暗・最終佈局與防禦之夜',
        publicBrief: `距離最終結案只剩最後一回合！「我愛阿秋霸」提醒全場：暗處準備好武器的人隨時可能趁夜動手！請好人做好最後查驗或開盾防身，下回合正式拼圖結案！`,
        focusElement: 'all',
        evilClues: ['🩸【最後暗殺機會】如果你前幾回合有花 2 回合準備好武器，這回合與下回合都可以發動致命刺殺！'],
        actions: [
          { id: `${id}_r9_shield`, label: '🛡️ 開啟「氣味護身符防禦護盾」防範暗殺', type: 'shield', desc: '若這回合遭到壞人刺殺，護盾將為你擋下致命一擊！' },
          { id: `${id}_r9_emergency_clue`, label: '🔎【冒死抉擇】最後緊急搜查！（放棄開盾拿最後線索）', type: 'clue', categories: ['who', 'when', 'where', 'what'], desc: '可補拿 1 條線索，但本回合沒有護盾保護，小心被壞人刺殺！' }
        ],
        rareActions: []
      },
      {
        round: 10,
        title: '第 10 回合：🏆 阿瓦隆式終極決戰・唯一拼圖結案！',
        publicBrief: '最終回合來臨！「我愛阿秋霸」正式開啟結案報告：好人請提交【誰 + 什麼時候 + 在什麼地方 + 做什麼】完整四要素真相（拼對即獲勝！）；若壞人備有武器，這也是最後刺殺機會！',
        focusElement: 'all',
        evilClues: ['🗡️【終極一戰】若已備妥武器請發動致命刺殺嘗試人數反超；若好人這回合沒能拼對完整真相，就是你們的勝利！'],
        actions: [
          { id: `${id}_r10_unlock`, label: '🧩 提交最終「案件真相四要素」結案（唯一機會！）', type: 'unlock', desc: '最後一回合拼對四項真相，帶領好人贏得最終勝利！' },
          { id: `${id}_r10_shield`, label: '🛡️ 潛伏警戒等待最終結算', type: 'shield', desc: '穩住陣腳，靜候這場博弈的最後真相揭曉！' }
        ],
        rareActions: []
      }
    ]
  };
}

const STORIES = {
  // 故事 1：《牛牛暴風雪山莊：極品和牛失蹤案》
  wagyu_mystery: buildCluedoStory({
    id: 'wagyu_mystery',
    title: '牛牛暴風雪山莊：極品和牛失蹤案',
    badge: '歡樂懸疑 10 回合 X 動態真相拼圖',
    emoji: '🐮🥩',
    intro:
      '暴風雪夜，「我愛阿秋霸」率領眾人來到自由曲線山莊準備開鍋，沒想到鎮店之寶「A5 極品和牛」竟在混亂中神秘失蹤！每場真相都不一樣，大家必須透過 10 回合搜查與 2 次公投，拼出【是誰 / 什麼時候 / 在哪裡 / 做了什麼】！',
    factions: {
      good: { name: '吃貨偵探團', emoji: '🐮', color: '#2B6CB0', goal: '結合大家手上的排除線索拼出本局四要素真相，或以公投處決所有偷吃黨！' },
      evil: { name: '暗影偷吃黨', emoji: '🦊', color: '#C53030', goal: '在不知道完整真相的情況下演戲混水摸魚、散播假排除線索並活過公投！' }
    },
    puzzleHintTitle: '極品和牛失蹤案（四要素拼圖結案）',
    casePools: {
      who: ['正在喝獺祭的鹿厚厚', '愛睡覺的牛牛', '喜歡酪梨的傑瑞', '身上有氣味護身符的幼鴿'],
      when: ['14:00 歡唱開始前', '16:30 桌遊激戰時', '18:00 準備開鍋瞬間', '20:00 暴風雪斷電夜'],
      where: ['山莊廚房冷凍櫃旁', '客廳聖誕樹底下', '地下室紅酒儲藏間', '玄關大門鞋櫃後'],
      what: ['把 A5 和牛偷偷涮來吃掉', '把和牛藏進聖誕禮物盒', '將和牛與酪梨醬掉包', '鎖死冷凍櫃並剪斷電線']
    },
    defectToEvilLabel: '🥩【超稀有】收到私房和牛賄賂 ➔ 秘密跳槽成偷吃黨！',
    defectToGoodLabel: '🕊️【超稀有】聞到香味良心發現 ➔ 秘密洗白回偵探團！',
    defectToggleLabel: '🎭【超稀有】臨陣倒戈！秘密跳槽至對方陣營'
  }),

  // 故事 2：《自由曲線 12/26 密室大逃脫》（開局隱藏內鬼！）
  escape_room: buildCluedoStory({
    id: 'escape_room',
    title: '自由曲線 12/26 密室大逃脫',
    badge: '純合作假象 10 回合 X 隱藏內鬼',
    emoji: '🔐🎄',
    hideTraitorFromGood: true,
    extraDiscoverTraitor: true,
    intro:
      '「我愛阿秋霸」與大家一踏進自由曲線大門，電子門突然反鎖！必須在 10 回合內拼出【誰鎖的門 / 什麼時候動手 / 在哪個位置 / 怎麼破壞機關】才能逃出吃火鍋！（表面上看起來是純合作解謎…但暗處真的沒有內鬼嗎？）',
    factions: {
      good: { name: '逃脫者聯盟', emoji: '🏃', color: '#2F855A', goal: '收集線索拼出鎖門真相逃出密室（若發現隊中有內鬼，可透過公投放逐他們）！' },
      evil: { name: '潛伏聖誕怪客（隱藏內鬼）', emoji: '🎭', color: '#9B2C2C', goal: '好人開局不知道你們的存在！假裝純合作並伺機誤導真相拼圖！' }
    },
    puzzleHintTitle: '自由曲線密室反鎖案（四要素拼圖結案）',
    casePools: {
      who: ['已讀不回訊息的 Functional', '喜歡酪梨的傑瑞', '正在喝獺祭的鹿厚厚', '愛睡覺的牛牛'],
      when: ['13:50 大家剛進門時', '14:15 拿起麥克風前', '15:30 燈光閃爍瞬間', '17:45 火鍋備料空檔'],
      where: ['一樓大門電子鎖面板', '交誼廳卡拉OK機台後方', '電梯廳總電源配電箱', '陽台聖誕燈飾開關處'],
      what: ['拔掉門禁卡感應線圈', '把備用鑰匙冰進冷凍庫', '更改電子鎖主機設定', '用氣味護身符擋住感應器']
    },
    defectToEvilLabel: '🎭【超稀有】看穿密室其實有內鬼 ➔ 秘密加入聖誕怪客！',
    defectToGoodLabel: '🏃【超稀有】受不了被關在密室 ➔ 秘密洗白協助逃脫！',
    defectToggleLabel: '🎭【超稀有】密室立場反轉！秘密跳槽至對方陣營'
  }),

  // 故事 3：《聖誕老人失蹤之夜：禮物大亂鬥》
  santa_chaos: buildCluedoStory({
    id: 'santa_chaos',
    title: '聖誕老人失蹤之夜：禮物大亂鬥',
    badge: '心機博弈 10 回合 X 動態禮物真相',
    emoji: '🎁😈',
    intro:
      '聖誕老人突然在煙囪旁消失，只留下一袋「終極神祕禮物」！「我愛阿秋霸」必須與大家透過 10 回合推理拼出聖誕老人失蹤的【主謀 / 時間 / 地點 / 經過】，同時小心隨時發生的跳槽與公投！',
    factions: {
      good: { name: '馴鹿守護隊', emoji: '🦌', color: '#2B6CB0', goal: '集齊四要素真相揭開聖誕老人去向，或用公投抓光黑化精靈！' },
      evil: { name: '黑化精靈團', emoji: '😈', color: '#805AD5', goal: '在未知完整真相下用假消息分裂大家，透過公投把馴鹿隊員投出局！' }
    },
    puzzleHintTitle: '聖誕老人失蹤懸案（四要素拼圖結案）',
    casePools: {
      who: ['身上有氣味護身符的幼鴿', '已讀不回訊息的 Functional', '愛睡覺的牛牛', '正在喝獺祭的鹿厚厚'],
      when: ['平安夜 23:55 分', '聖誕節清晨 06:00', '派對當日 14:00 暖場前', '17:59 開鍋前一分鐘'],
      where: ['頂樓壁爐大煙囪旁', '茶水間聖誕襪掛架區', '門口麋鹿雪橇停放處', '禮物包裝工作桌底下'],
      what: ['把聖誕老人騙去買火鍋料', '偷偷把禮物袋全部調包', '將馴鹿鈴鐺藏進雪堆裡', '用獺祭把聖誕老人灌醉']
    },
    defectToEvilLabel: '😈【超稀有】受不了禮物箱誘惑 ➔ 秘密跳槽成黑化精靈！',
    defectToGoodLabel: '🦌【超稀有】被聖誕鐘聲感化 ➔ 秘密洗白加入馴鹿守護隊！',
    defectToggleLabel: '🔄【超稀有】立場大反轉！秘密跳槽至對立陣營'
  }),

  // 故事 4：《貝克街的霧夜亡靈：開膛手傑克的邀請函》
  london_ripper: buildCluedoStory({
    id: 'london_ripper',
    title: '貝克街的霧夜亡靈：開膛手傑克的邀請函',
    badge: '1888倫敦霧夜 10 回合 X 貝克街推理',
    emoji: '🎩🔍',
    intro:
      '濃霧籠罩 1888 年的倫敦白教堂！「我愛阿秋霸」收到『諾亞方舟』的破關條件：必須歷經 10 回合與 2 次霧夜公投，拼出這場世紀懸案的【真兇 / 作案時間 / 犯案地點 / 關鍵手法】才能順利登出！',
    factions: {
      good: { name: '貝克街偵探團', emoji: '🕵️', color: '#2B6CB0', goal: '透過排除法拼出開膛手四要素真相登出倫敦，或公投處決所有共犯！' },
      evil: { name: '莫里亞蒂暗影共犯', emoji: '🎩', color: '#702459', goal: '隱藏在濃霧中打聽偵探手上的情報並放假報紙誤導，阻止偵探團登出！' }
    },
    puzzleHintTitle: '1888 倫敦霧夜懸案（四要素拼圖結案）',
    casePools: {
      who: ['莫里亞蒂親信・傑瑞', '霧夜酒鬼・鹿厚厚', '馬車車夫・牛牛', '神祕電報員・Functional'],
      when: ['1888 年秋夜 22:00', '大笨鐘敲響午夜 00:00', '濃霧最深的凌晨 02:30', '倫敦清晨第一班馬車時'],
      where: ['貝克街 221B 書房門口', '泰晤士河迷霧碼頭邊', '白教堂煤氣燈巷弄內', '特拉法加廣場鐘樓頂'],
      what: ['發送血字偽造電報信', '偷走蘇格蘭場機密卷宗', '在馬車輪上塗抹神祕氣味', '鎖死諾亞方舟登出閘門']
    },
    defectToEvilLabel: '🎩【超稀有】收到莫里亞蒂教授密函 ➔ 秘密跳槽成共犯！',
    defectToGoodLabel: '🕵️【超稀有】受福爾摩斯精神感召 ➔ 秘密洗白協助破案！',
    defectToggleLabel: '🎭【超稀有】諾亞方舟系統閃爍 ➔ 秘密跳槽至對立陣營'
  }),

  // 故事 5：《西部荒野大對決：黃金牛鎮的午後槍響》
  wild_west: buildCluedoStory({
    id: 'wild_west',
    title: '西部荒野大對決：黃金牛鎮的午後槍響',
    badge: '美國西部牛仔 10 回合 X 荒野劫案拼圖',
    emoji: '🤠🌵',
    intro:
      '黃沙漫天的美國西部荒野！「我愛阿秋霸」警長押送的黃金不翼而飛！牛仔們將在 10 回合與 2 次荒野公投對決中，拼出這場黃金劫案的【主謀 / 時機 / 藏金地點 / 盜竊手法】！',
    factions: {
      good: { name: '黃金牛鎮治安官', emoji: '🤠', color: '#D69E2E', goal: '拼齊劫案四要素真相奪回黃金，或透過公投把響尾蛇劫匪全部送上絞刑架！' },
      evil: { name: '荒野響尾蛇劫匪幫', emoji: '🐍', color: '#C53030', goal: '在未知完整真相下假扮治安官混入討論、用假通緝令誤導並削弱治安官人數！' }
    },
    puzzleHintTitle: '黃金牛鎮搶案真相（四要素拼圖結案）',
    casePools: {
      who: ['酒吧醉漢・鹿厚厚', '馬廄睡神・牛牛', '塔可大廚・傑瑞', '沙漠信差・幼鴿'],
      when: ['正午烈日 12:00 決鬥前', '沙塵暴來襲的 15:15', '黃昏酒館開張的 18:00', '深夜營火熄滅的 23:00'],
      where: ['黃金牛鎮酒館橡木桶後', '荒野鐵路蒸汽火車車廂', '小鎮警長辦公室金庫旁', '仙人掌峽谷舊馬廄內'],
      what: ['用炸藥炸開金庫後門', '拿酪梨泥糊住金庫轉盤', '把黃金裝進酒桶偷運走', '偽造警長簽名領走押金']
    },
    defectToEvilLabel: '💰【超稀有】劫匪幫分你一半金幣 ➔ 秘密跳槽當響尾蛇劫匪！',
    defectToGoodLabel: '🤠【超稀有】看上警長榮譽徽章 ➔ 秘密洗白加入治安官！',
    defectToggleLabel: '🤠【超稀有】西部牛仔立場大逆轉 ➔ 秘密切換陣營'
  }),

  // 故事 6：《西部水泥王國危機：鹿厚厚國王的王冠密室》
  cement_kingdom: buildCluedoStory({
    id: 'cement_kingdom',
    title: '西部水泥王國危機：鹿厚厚國王的王冠密室',
    badge: '中世紀城堡 10 回合 X 國王鹿厚厚',
    emoji: '👑🏰',
    intro:
      '壯麗的中世紀城堡「西部水泥王國」今日舉辦皇家聖誕盛宴！沒想到英明又微醺的國王「鹿厚厚」喝著御用獺祭時，鎮國「純金水泥王冠」竟神秘失蹤！首席皇家大偵探「我愛阿秋霸」奉命歷經 10 回合搜查與 2 次皇家公投，拼出【盜冠者 / 時辰 / 藏匿地點 / 犯案經過】！',
    factions: {
      good: { name: '西部水泥皇家騎士團', emoji: '🛡️', color: '#2B6CB0', goal: '效忠「鹿厚厚」國王！拼出王冠失蹤四要素真相，或透過公投放逐所有篡位貴族！' },
      evil: { name: '暗影篡位貴族黨', emoji: '🗡️', color: '#9B2C2C', goal: '在未知完整真相下潛伏演戲、放出假聖旨混淆碎片並趁公投除掉忠誠騎士！' }
    },
    puzzleHintTitle: '鹿厚厚國王王冠失蹤案（四要素拼圖結案）',
    casePools: {
      who: ['城堡衛兵・愛睡覺的牛牛', '御膳主廚・喜歡酪梨的傑瑞', '皇家信使・氣味護身符幼鴿', '宮廷電報官・Functional'],
      when: ['國王早朝喝第一杯獺祭時', '午間騎士圓桌會議空檔', '傍晚城堡點起火把的 18:00', '午夜城堡鐘樓敲響 12 下時'],
      where: ['西部水泥王座後方暗道', '城堡地下皇家獺祭酒窖', '御膳房烤爐旁的儲藏室', '北側高塔瞭望台石柱下'],
      what: ['用水泥把王冠封進牆壁', '拿假王冠把真王冠掉包', '趁國王微醺偷偷抱走王冠', '把王冠塞進皇家火鍋湯底']
    },
    defectToEvilLabel: '🗡️【超稀有】篡位黨封你為水泥公爵 ➔ 秘密跳槽背叛鹿厚厚國王！',
    defectToGoodLabel: '🛡️【超稀有】感念國王鹿厚厚恩情 ➔ 秘密洗白效忠騎士團！',
    defectToggleLabel: '⚔️【超稀有】圓桌騎士立場動搖 ➔ 秘密跳槽切換陣營'
  })
};

module.exports = {
  NPCS,
  STORIES
};
