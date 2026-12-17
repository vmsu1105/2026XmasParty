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

  // 故事 2：《自由曲線 12/26 密室大逃脫》 (模式C：《Scam Line》熱線互騙積分戰！)
  escape_room: {
    id: 'escape_room',
    mode: 'scam_line',
    title: '自由曲線 12/26 密室大逃脫',
    badge: 'Scam Line 熱線詐騙 6 回合 X 積分逃生',
    emoji: '📞🔐',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '自由曲線電子門反鎖！「我愛阿秋霸」發給每人 100 逃脫積分與一支熱線手機！每回合可選擇「📞 打電話給某人」（對方接聽你 +30、對方 +10；不可連打同一人），或「🍵 不打電話」穩拿 +20 分！接著看來電顯示決定要接聽哪 1 通，或按「📵 拒接」卡住領先者不讓他賺分！6 回合後最高分逃出！',
    factions: {
      good: { name: '密室熱線玩家', emoji: '📞', color: '#2F855A', goal: '靠口才談判互接電話或拒接卡分，累積最高逃脫積分！' },
      evil: { name: '密室熱線玩家', emoji: '📞', color: '#2F855A', goal: '靠口才談判互接電話或拒接卡分，累積最高逃脫積分！' }
    },
    maxRounds: 6,
    puzzleHintTitle: 'Scam Line 熱線談判（最高分勝）',
    rounds: [
      { round: 1, title: '第 1 回合：📞 熱線開通・誰要接我電話？', publicBrief: '【現場聊天話題】大喊「誰這回合跟我互接電話！」打通電話自己 +30、接聽 +10，不打穩拿 +20，但小心大家都打給同一個人會佔線喔！' },
      { round: 2, title: '第 2 回合：🤝 信任與佔線・人情大考驗', publicBrief: '【現場聊天話題】上回合你打給的那個人這回合不能連打囉！快找下一個合作對象！' },
      { round: 3, title: '第 3 回合：🎭 該不該接領先者的電話？', publicBrief: '【現場聊天話題】看看積分榜！目前第一名打電話給你時，你要賺那 +10 分，還是直接「📵 拒接」讓他拿 0 分？' },
      { round: 4, title: '第 4 回合：🛡️ 拒接卡分與佔線博弈', publicBrief: '【現場聊天話題】如果兩個人同時打給你，你只能接其中 1 通！另一通會直接變佔線 0 分喔！' },
      { round: 5, title: '第 5 回合：🔥 積分衝刺・最後談判時刻', publicBrief: '【現場聊天話題】只剩最後兩回合！落後的人快大膽送陷阱卡搶分，領先的人要小心被大家圍剿！' },
      { round: 6, title: '第 6 回合：🏆 終極熱線・誰才是派對大騙神？', publicBrief: '最後一通電話！6 回合結束後積分最高的玩家將奪得「👑 逃脫大騙神」冠軍！' }
    ]
  },

  // 故事 3：《聖誕老人失蹤之夜：禮物大亂鬥》 (模式B：3陣營少數決・人少的贏！)
  santa_chaos: {
    id: 'santa_chaos',
    mode: 'minority_3',
    title: '聖誕老人失蹤之夜：禮物大亂鬥',
    badge: '3陣營少數決 6 回合 X 人少就贏',
    emoji: '🎁😈',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '聖誕老人留下一座分成【紅帽派 / 馴鹿派 / 精靈派】三堆禮物的雪橇後消失了！「我愛阿秋霸」宣布啟動《少數決大亂鬥》：6 回合後，選擇「人數最少（且至少 1 人）」的那個陣營全體獨得大獎！快跟大家聊天結盟、互騙或暗中偷跑吧！',
    factions: {
      good: { name: '自由選邊競爭者', emoji: '🎁', color: '#2B6CB0', goal: '透過現場聊天互騙與觀察人數分布，最終站進人數最少（≥1人）的陣營！' },
      evil: { name: '自由選邊競爭者', emoji: '🎁', color: '#805AD5', goal: '透過現場聊天互騙與觀察人數分布，最終站進人數最少（≥1人）的陣營！' }
    },
    minorityTeams: [
      { id: 'A', name: '🎅 紅帽聖誕派', desc: '看起來最熱門的傳統派系' },
      { id: 'B', name: '🦌 馴鹿急先鋒', desc: '行動派的雪橇護衛隊' },
      { id: 'C', name: '🧝 精靈反抗軍', desc: '神祕又低調的冷門勢力' }
    ],
    maxRounds: 6,
    puzzleHintTitle: '3 陣營少數決（人少者勝）',
    rounds: [
      { round: 1, title: '第 1 回合：💬 破冰放話・先選一個初步意向', publicBrief: '【現場聊天話題】請大家抬頭輪流說一句：「你覺得這場哪一隊人會最少？你發誓自己絕對不會去哪一隊？」然後秘密選出初步意向！' },
      { round: 2, title: '第 2 回合：👀 第一波人數公布・誰在說謊？', publicBrief: '【現場聊天話題】看看剛剛公共板公布的三隊人數！有人嘴上說不要，手卻很誠實？你可以偷窺一個人或調整意向！' },
      { round: 3, title: '第 3 回合：🤝 臨時結盟與背刺試探', publicBrief: '【現場聊天話題】現在大家可以自由找人「公開或私下約定平分人數」！但小心，說好一起去紅帽派的人隨時會偷溜！' },
      { round: 4, title: '第 4 回合：🌫️ 迷霧降臨・隱身煙霧彈', publicBrief: '【現場聊天話題】剩下最後兩輪調整機會！誰剛剛眼神一直在飄？快用說話套出對方的真正意向！' },
      { round: 5, title: '第 5 回合：⚡ 最終決戰前夕・最後一次偷窺與試探', publicBrief: '【現場聊天話題】下一回合就要最終鎖定陣營了！現場大喊一聲你最後的立場吧（當然，你可以說謊）！' },
      { round: 6, title: '第 6 回合：🏆 最終鎖定陣營・少數派大開獎！', publicBrief: '最後鎖定時刻！選出你最終要加入的陣營，人數最少（≥1人）的陣營將獲得最終勝利！' }
    ]
  },

  // 故事 4：《貝克街的霧夜亡靈：開膛手傑克的邀請函》 (模式D：開膛手 vs 警長・每回合少數贏計勝場！)
  london_ripper: {
    id: 'london_ripper',
    mode: 'apple_banana',
    title: '貝克街的霧夜亡靈：開膛手傑克的邀請函',
    badge: '開膛手vs警長 6 回合 X 每回合少數贏+1勝',
    emoji: '🔪🕵️',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '倫敦霧夜降臨！「我愛阿秋霸」開啟《🔪 開膛手 vs 🕵️ 警長》霧夜少數決！每回合所有人面對面談判放話，接著秘密站邊選擇「🔪 開膛手」或「🕵️ 警長」——人數嚴格較少的那一邊全員直接獲得 +1 勝場！結束時累積勝場最高者獲勝！',
    factions: {
      good: { name: '霧夜少數決玩家', emoji: '🕵️', color: '#2B6CB0', goal: '每回合精準站進人數較少的那一邊，累積最多勝利回合數！' },
      evil: { name: '霧夜少數決玩家', emoji: '🔪', color: '#C53030', goal: '每回合精準站進人數較少的那一邊，累積最多勝利回合數！' }
    },
    maxRounds: 6,
    puzzleHintTitle: '開膛手 vs 警長（每回合少數贏 +1 勝場）',
    rounds: [
      { round: 1, title: '第 1 回合：🔪 開膛手 vs 🕵️ 警長・初試水溫', publicBrief: '【現場聊天話題】大聲喊出你這回合要站開膛手還是警長吧！（人數較少的那邊直接拿 +1 勝場，平手無人得分！）' },
      { round: 2, title: '第 2 回合：🗣️ 假結盟與互相試探', publicBrief: '【現場聊天話題】找幾個朋友約好「我們一起去警長那邊！」，但你心裡真的要去嗎？' },
      { round: 3, title: '第 3 回合：⚡ 雙倍賭注戰術開放！', publicBrief: '【現場聊天話題】本回合起可考慮使用整場限 1 次的「⚡ 雙倍勝場押注」（選中少數派直接 +2 勝場，選錯變多數則倒扣 1 勝場！）' },
      { round: 4, title: '第 4 回合：🔥 霧夜雙倍・中場勝場拉鋸戰', publicBrief: '【現場聊天話題】第 4 回合基礎獎勵翻倍 +2 勝！看看目前誰勝場領先，該聯手把領先者擠進多數派囉！' },
      { round: 5, title: '第 5 回合：🎯 倒數第二戰・逆轉關鍵！', publicBrief: '【現場聊天話題】落後的人還有雙倍押注嗎？最後兩回合抓準人少的一方搶分！' },
      { round: 6, title: '第 6 回合：🏆 最終回・誰是貝克街少數決之王？', publicBrief: '最後一回合！🔪 開膛手還是 🕵️ 警長？累積勝場最高者將成為最終大贏家！' }
    ]
  },

  // 故事 5：《西部荒野傳說：組隊討伐黃金魔龍》 (模式E：12回合 TRPG 分路打怪 X 裝備勝率 X 暗殺者任務)
  wild_west: {
    id: 'wild_west',
    mode: 'trpg_raid',
    title: '西部荒野傳說：組隊討伐黃金魔龍',
    badge: 'TRPG 分路打怪 12 回合 X 暗殺者 X 屠龍',
    emoji: '🐉⚔️',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '荒野深處的廢棄古宅與龍巢同時甦醒！12 回合冒險中，大家每回合自由選擇前往「🌲 迷霧森林（低風險）」、「🔥 熔岩峽谷（高風險高報酬）」、「🏚️ 荒野廢棄古宅（抽山中小屋道具／水晶球驗人／預兆）」或「⛺ 營地鍛造」。裝備與道具越多勝率越高！失敗可能受傷不能動或死亡（陣亡者可在靈界祝福隊友！）。小心 10% 低機率出現的【🗡️ 暗殺者】：剛好 2 人同行就能殺掉同伴，殺滿 2 人並活到最後即可同贏！',
    factions: {
      good: { name: '荒野討伐冒險隊', emoji: '⚔️', color: '#2F855A', goal: '提升裝備並在第 12 回合合力擊殺黃金魔龍！' },
      evil: { name: '暗影暗殺者', emoji: '🗡️', color: '#9B2C2C', goal: '趁剛好 2 人出任務時暗殺同伴！殺滿 2 人並活到遊戲結束即可獲勝（可與屠龍者同贏）！' }
    },
    maxRounds: 12,
    puzzleHintTitle: 'TRPG 12 回合分路打怪・暗殺者・終極屠龍',
    rounds: [
      { round: 1, title: '第 1 回合：🌲 出發！選擇你要前往的路線', publicBrief: '【冒險討論】大家口頭約一約這回合要去「🌲 低風險森林」還是「🔥 高風險火山」？' },
      { round: 2, title: '第 2 回合：🛡️ 裝備決定勝率・小心雙人同行！', publicBrief: '【冒險討論】有人說要跟你 2 個人單獨去打怪嗎？小心暗殺者就在 2 人小隊裡伺機而動！' },
      { round: 3, title: '第 3 回合：🐺 荒野遭遇戰・受傷與戰利品', publicBrief: '【冒險討論】裝備越好打怪越穩！看看誰已經刷到高裝備了，快揪他一起衝高風險路線！' },
      { round: 4, title: '第 4 回合：🔥 熔岩峽谷的誘惑', publicBrief: '【冒險討論】去熔岩峽谷能快速壓低魔龍血量與升等裝備，但失敗可能重傷不能動甚至死亡！' },
      { round: 5, title: '第 5 回合：🗡️ 暗處的殺意', publicBrief: '【冒險討論】如果有人在雙人任務後離奇死亡，現場誰最可疑？還是只是單純打怪失敗？' },
      { round: 6, title: '第 6 回合：⛺ 中場整備與路線分配', publicBrief: '【冒險討論】冒險已過半！計算一下大家的裝備戰力，該多派人去火山削弱魔龍了！' },
      { round: 7, title: '第 7 回合：🌋 深入魔龍領地', publicBrief: '【冒險討論】三人成行最安全，兩人同行有殺機！這回合你們要怎麼分隊？' },
      { round: 8, title: '第 8 回合：⚔️ 神裝鍛造與精英討伐', publicBrief: '【冒險討論】如果有人受傷不能動，這回合隊伍戰力會少一人，出征前請確認好人數！' },
      { round: 9, title: '第 9 回合：🩸 誰已達成殺戮條件？', publicBrief: '【冒險討論】如果場上已經死了不少人，暗殺者可能只差一個人頭了，別輕易落單雙人同行！' },
      { round: 10, title: '第 10 回合：🐉 魔龍咆哮・最後兩輪練等', publicBrief: '【冒險討論】距離第 12 回合決戰只剩最後幾次出征！裝備還不夠的人快把握機會！' },
      { round: 11, title: '第 11 回合：🔥 決戰前夕・最後出征與保命', publicBrief: '【冒險討論】下回合就是終極屠龍戰！如果暗殺者還沒殺滿 2 人，這回合是他最後機會！' },
      { round: 12, title: '第 12 回合：🐉 終極屠龍決戰！', publicBrief: '黃金魔龍現身！所有存活冒險者全力輸出討伐魔龍！遊戲結束時活著的屠龍者與達標暗殺者皆可獲勝！' }
    ]
  },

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
