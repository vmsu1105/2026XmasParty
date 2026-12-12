// ========================================================
// 2026 聖誕火鍋派對 - 同步密室劇本殺 3 大故事劇本庫
// 主角：我愛阿秋霸
// 串場 NPC：正在喝獺祭的鹿厚厚、愛睡覺的牛牛、喜歡酪梨的傑瑞、
//           身上有氣味護身符的幼鴿、已讀不回訊息的 Functional
// ========================================================

const NPCS = {
  luhou: {
    name: '正在喝獺祭的鹿厚厚',
    emoji: '🍶',
    title: '微醺見證人'
  },
  cow: {
    name: '愛睡覺的牛牛',
    emoji: '🐮',
    title: '夢話預言家'
  },
  jerry: {
    name: '喜歡酪梨的傑瑞',
    emoji: '🥑',
    title: '酪梨狂熱者'
  },
  dove: {
    name: '身上有氣味護身符的幼鴿',
    emoji: '🕊️',
    title: '氣味守護者'
  },
  functional: {
    name: '已讀不回訊息的 Functional',
    emoji: '📱',
    title: '神祕已讀王'
  }
};

const STORIES = {
  // ========================================================
  // 故事 1：《牛牛暴風雪山莊：極品和牛失蹤案》
  // ========================================================
  wagyu_mystery: {
    id: 'wagyu_mystery',
    title: '牛牛暴風雪山莊：極品和牛失蹤案',
    badge: '歡樂懸疑 X 火鍋主題',
    emoji: '🐮🥩',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '暴風雪夜，「我愛阿秋霸」率領眾人來到自由曲線山莊準備開鍋，沒想到廚房突然斷電，鎮店之寶「A5 極品和牛」竟然不翼而飛，只留下一個上鎖的 4 位數密碼冷凍櫃！究竟是誰偷藏了和牛？',
    factions: {
      good: {
        name: '吃貨偵探團',
        emoji: '🐮',
        color: '#2B6CB0',
        goal: '在 4 回合內拼湊出冷凍櫃 4 位數密碼並解鎖，或透過線索守住真相！'
      },
      evil: {
        name: '暗影偷吃黨',
        emoji: '🦊',
        color: '#C53030',
        goal: '暗中誤導密碼、製造假線索混淆視聽，阻止冷凍櫃被打開，或把分數拖入己方！'
      }
    },
    maxRounds: 4,
    puzzleTargetRound: 4,
    puzzleAnswer: '2312', // 獺祭「二割三分」(23) + 聖誕節「12」月
    puzzleHintTitle: '🔐 極品和牛冷凍櫃（4 位數密碼鎖）',
    rounds: [
      {
        round: 1,
        title: '第一回合：暴風雪斷電夜・現場初探',
        publicBrief:
          '「我愛阿秋霸」拿著手電筒衝進廚房，發現冷凍櫃被鎖上 4 位數密碼。大廳裡幾位神祕 NPC 似乎各自看到了某些端倪…',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】晃著酒杯打嗝：「我只看到有人抱著一盒肉跑過走廊…對了，這瓶『獺祭二割三分』的數字（23），好像跟密碼前兩碼有關喔！」',
          '🐮【愛睡覺的牛牛】在沙發上說夢話：「呼嚕…聖誕節…12 月…最後兩碼就是 12 啦…不要吵我睡覺…」',
          '🥑【喜歡酪梨的傑瑞】一邊挖酪梨一邊碎念：「剛剛廚房燈滅前，我看到有個黑影穿過走道，身上絕對不是酪梨味，是和牛油花味！」',
          '🕊️【身上有氣味護身符的幼鴿】拍拍翅膀：「我的氣味護身符剛才震動了一下，隊伍裡確實藏著偷吃黨的氣味！」'
        ],
        evilClues: [
          '🦊【暗影密報】你們偷偷把和牛藏進冷凍櫃了！真正的密碼是【2312】，但千萬別讓好人太快湊齊！本回合可選擇散播假情報混淆他們。',
          '📱【已讀不回訊息的 Functional】突然傳來一張模糊截圖然後秒已讀不回：上面寫著一個假的誘餌數字「8888」，剛好拿去騙偵探團！'
        ],
        actions: [
          { id: 'search_kitchen', label: '🔍 搜查廚房流理台（取得線索）', type: 'clue', desc: '仔細檢查冷凍櫃周邊痕跡' },
          { id: 'ask_cow', label: '🐮 搖醒「愛睡覺的牛牛」問夢話', type: 'clue', desc: '也許能問出更清楚的密碼提示' },
          { id: 'protect_self', label: '🕊️ 借用「幼鴿的氣味護身符」防身', type: 'shield', desc: '本回合免疫任何查驗或栽贓' }
        ],
        rareActions: [
          {
            id: 'bribe_defection',
            label: '🥩【稀有】收到私房和牛賄賂 ➔ 秘密跳槽成偷吃黨！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.45,
            desc: '桌底下有人塞給你一盤私藏和牛，是否背叛偵探團？（其他人不會知道）'
          },
          {
            id: 'fake_clue_drop',
            label: '💣【稀有】丟出假情報混淆公共情報板',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.7,
            fakeText: '📢【神祕紙條】剛在酪梨皮底下發現寫著「密碼後兩碼好像是 26」的紙條！',
            desc: '在回合結算時誤導全場好人'
          }
        ]
      },
      {
        round: 2,
        title: '第二回合：客廳對質・真假線索大亂鬥',
        publicBrief:
          '「我愛阿秋霸」把大家聚集到客廳圓桌。有人私下傳訊息給「已讀不回訊息的 Functional」求證，結果他竟然破天荒回了一個表情符號…',
        goodClues: [
          '📱【已讀不回訊息的 Functional】對你的提問全部已讀不回，但在群組相簿上傳了一張「獺祭瓶身 23% 標誌」的特寫照後又下線了。',
          '🕊️【身上有氣味護身符的幼鴿】飛到你肩上：「剛才經過某位同學身邊時，護身符發出了紅光！大家討論時小心點！」',
          '🥑【喜歡酪梨的傑瑞】：「我發誓誰敢偷吃和牛，我就把酪梨醬倒進他的麻辣鍋！前兩碼確定是『二割三分』的 23！」'
        ],
        evilClues: [
          '🦊【暗影密報】偵探團已經開始接近前兩碼的真相了！你們可以趁本回合把某位好人鎖進雜物間干擾行動，或利用「偷窺」找出誰能被拉攏！',
          '🍶【正在喝獺祭的鹿厚厚】醉醺醺地撞倒酒瓶：「嗝～誰拿走了我的冰塊？是不是偷吃黨！」'
        ],
        actions: [
          { id: 'interrogate_jerry', label: '🥑 找「喜歡酪梨的傑瑞」交換情報', type: 'clue', desc: '試探傑瑞剛才看到的黑影方向' },
          { id: 'verify_player', label: '🔍 使用「氣味護身符」查驗一位玩家陣營', type: 'inspect', needsTarget: true, desc: '偷偷得知目標目前是好人還是偷吃黨' },
          { id: 'skip_action', label: '🍵 先喝杯熱茶觀察全場表情', type: 'none', desc: '低調行事，不留下任何行動破綻' }
        ],
        rareActions: [
          {
            id: 'bribe_defection_2',
            label: '🥩【稀有】深夜和牛誘惑 ➔ 秘密跳槽到偷吃黨！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.45,
            desc: '偷吃黨承諾分你一半極品和牛，點下去立刻悄悄換邊站！'
          },
          {
            id: 'redeem_to_good',
            label: '🕊️【稀有】被「幼鴿護身符」淨化 ➔ 秘密洗白回偵探團！',
            type: 'defect_to_good',
            allowedFaction: 'evil',
            chance: 0.4,
            desc: '良心發現（其實是聞到香味受不了），決定暗中幫好人破案！'
          }
        ]
      },
      {
        round: 3,
        title: '第三回合：密碼倒數・暗潮洶湧的廚房',
        publicBrief:
          '離 18:00 開鍋只剩最後時刻！「我愛阿秋霸」站在冷凍櫃前準備輸入密碼，但空氣中似乎有人剛改變了立場…',
        goodClues: [
          '🐮【愛睡覺的牛牛】伸了個懶腰醒來三秒：「前兩碼是鹿厚厚手上的獺祭（23），後兩碼是聖誕月（12）…我沒說錯吧…ZZZ」',
          '🍶【正在喝獺祭的鹿厚厚】：「再不解開密碼，我這瓶獺祭都要喝完啦！趕快準備輸入密碼吧！」',
          '📱【已讀不回訊息的 Functional】依然已讀不回，但在狀態欄悄悄寫著：「2312？還是 2326？」'
        ],
        evilClues: [
          '🦊【暗影密報】下一回合就是最終決戰！快在公共線索區放假消息，或是直接查驗誰已經悄悄變成你的新隊友了！',
          '🥑【喜歡酪梨的傑瑞】不小心把酪梨掉在地上，正好遮住了冷凍櫃上的幾個按鍵…'
        ],
        actions: [
          { id: 'inspect_suspect', label: '🕵️ 秘密查驗一名嫌疑人的真實陣營', type: 'inspect', needsTarget: true, desc: '這能抓出剛才偷偷跳槽的人！' },
          { id: 'guard_freezer', label: '🛡️ 守在冷凍櫃前保護線索', type: 'shield', desc: '避免本回合自己被栽贓或干擾' },
          { id: 'unlock_attempt', label: '🔐 搶先嘗試輸入 4 位數冷凍櫃密碼', type: 'unlock', desc: '若輸入正確密碼 (4位數) 將直接為好人加分！' }
        ],
        rareActions: [
          {
            id: 'fake_clue_3',
            label: '💣【稀有】冒名發送假情報到全場公告板',
            type: 'plant_fake',
            allowedFaction: 'any',
            chance: 0.55,
            fakeText: '📢【緊急目擊】幼鴿說最後兩碼其實是牛牛的生日 04，不是 12！',
            desc: '製造混亂的絕佳機會！'
          },
          {
            id: 'late_defection',
            label: '🎭【稀有】臨陣倒戈！秘密跳槽至對方陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.4,
            desc: '看哪邊贏面大就跳去哪邊，誰也別想猜透你！'
          }
        ]
      },
      {
        round: 4,
        title: '第四回合：最終解鎖・誰是偷肉大魔王？',
        publicBrief:
          '最後機會！「我愛阿秋霸」大喊一聲：「所有人最後一次行動！」冷凍櫃能否順利打開，還是一切都是偷吃黨的計謀？',
        goodClues: [
          '🕊️【身上有氣味護身符的幼鴿】全力鳴叫：「就是現在！輸入最終密碼【2312】或指出你心中的頭號嫌疑人！」',
          '🐮【愛睡覺的牛牛】終於徹底醒來：「我的火鍋肉呢？！快打開冷凍櫃！！」'
        ],
        evilClues: [
          '🦊【暗影密報】撐過這一回合就贏了！想辦法投給無辜的好人背黑鍋，或者干擾解鎖！'
        ],
        actions: [
          { id: 'final_unlock', label: '🔐 輸入冷凍櫃 4 位數最終密碼', type: 'unlock', desc: '輸入 4 位數密碼解救 A5 極品和牛！' },
          { id: 'final_vote', label: '👉 投票指認誰是暗影偷吃黨', type: 'vote', needsTarget: true, desc: '投出你最懷疑的偷吃黨成員' }
        ],
        rareActions: [
          {
            id: 'ultimate_betrayal',
            label: '⚡【稀有】終極反轉！最後一秒跳槽至對方陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.35,
            desc: '全場最狠的尾盤背刺，結算時絕對讓大家下巴掉下來！'
          }
        ]
      }
    ]
  },

  // ========================================================
  // 故事 2：《自由曲線 12/26 密室大逃脫》（開局隱藏內鬼！）
  // ========================================================
  escape_room: {
    id: 'escape_room',
    title: '自由曲線 12/26 密室大逃脫',
    badge: '純合作假象 X 隱藏內鬼',
    emoji: '🔐🎄',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: true, // ⭐ 核心設定：開局不告訴好人有內鬼！
    intro:
      '「我愛阿秋霸」與大家一踏進自由曲線大門，電子門突然「喀噠」反鎖！螢幕顯示必須解開密室機關才能逃出吃火鍋。請大家齊心協力交換線索、破解密碼逃脫吧！（表面上看起來是一個純合作解謎遊戲…嗎？）',
    factions: {
      good: {
        name: '逃脫者聯盟',
        emoji: '🏃',
        color: '#2F855A',
        goal: '與所有夥伴合作交換線索碎片，在 4 回合內輸入正確逃脫密碼，順利逃出密室！'
      },
      evil: {
        name: '潛伏聖誕怪客（隱藏內鬼）',
        emoji: '🎭',
        color: '#9B2C2C',
        goal: '【絕對機密】其實逃脫者不知道隊伍中有內鬼！假裝幫忙解謎並暗中破壞進度、或拉攏其他人加入你們！'
      }
    },
    maxRounds: 4,
    puzzleTargetRound: 4,
    puzzleAnswer: '1226', // 派對日期 12/26
    puzzleHintTitle: '🚪 自由曲線總控制門鎖（4 位數逃脫密碼）',
    rounds: [
      {
        round: 1,
        title: '第一回合：玄關密碼鎖・合作的假象',
        publicBrief:
          '大門上閃著四個空格的紅色LED燈。「我愛阿秋霸」四處張望，發現房間角落散落著不同 NPC 留下的紙條。大家快把各自拿到的情報拼起來吧！',
        goodClues: [
          '🥑【喜歡酪梨的傑瑞】在鞋櫃旁留下一張便條：「門鎖的前兩碼，是每年最冷、有聖誕節的那個月份（12）！」',
          '🍶【正在喝獺祭的鹿厚厚】晃了晃空酒瓶：「別看我，門的開關好像跟我們今天聚會的『幾月幾號』有關喔…」',
          '🐮【愛睡覺的牛牛】趴在玄關地毯上：「前面是 12…後面是什麼呢…我數羊數到 26 隻就睡著了…」',
          '📱【已讀不回訊息的 Functional】傳來一張自由曲線大門照片，下面寫著「日期密碼？」後就再也不回訊息了。'
        ],
        evilClues: [
          '🎭【隱藏內鬼絕密提示】其他玩家畫面都寫著「齊心協力純合作」，完全不知道有內鬼存在！真正的密碼是【1226】。你可以裝作熱心幫忙，趁機給錯誤數字誤導他們！',
          '🕊️【身上有氣味護身符的幼鴿】其實早就聞出你的怪客氣味，但暫時沒有開口告訴其他人。'
        ],
        actions: [
          { id: 'search_hallway', label: '🔎 搜查玄關鞋櫃與牆壁提示', type: 'clue', desc: '尋找更多與電子門相關的線索' },
          { id: 'ping_functional', label: '📱 密訊「已讀不回訊息的 Functional」求救', type: 'clue', desc: '看看他會不會奇蹟似地丟出關鍵線索' },
          { id: 'check_lock', label: '🔧 研究電子門鎖構造', type: 'shield', desc: '專心檢查門鎖線路（同時保護自己免於干擾）' }
        ],
        rareActions: [
          {
            id: 'plant_fake_2_1',
            label: '💣【稀有】暗中修改牆上的提示數字（干擾線索）',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.85,
            fakeText: '📢【密室牆壁字跡】牆角用粉筆寫著：逃脫密碼後兩碼好像是「25」（聖誕節當天）？',
            desc: '只有內鬼能幹的好事，讓大家算出錯誤密碼！'
          }
        ]
      },
      {
        round: 2,
        title: '第二回合：陰影中的異常・誰在說謊？',
        publicBrief:
          '「我愛阿秋霸」越想越不對勁：為什麼剛剛大家對到的線索互相矛盾？「身上有氣味護身符的幼鴿」突然發出一陣不安的咕咕聲…難道這間密室裡並不只有逃脫者？',
        goodClues: [
          '🕊️【身上有氣味護身符的幼鴿】低聲對你說：「注意聽大家講話！我聞到這間房間裡有一股不屬於逃脫者的味道…我們之中，會不會其實藏著『內鬼』？」',
          '🥑【喜歡酪梨的傑瑞】：「奇怪！我明明記得後兩碼是派對當天 26 號，怎麼有人說別的數字？」',
          '🐮【愛睡覺的牛牛】揉揉眼睛：「嗯？剛剛是不是有人偷偷改了牆上的字…？」'
        ],
        evilClues: [
          '🎭【隱藏內鬼絕密提示】有少數聰明的玩家開始懷疑隊伍裡有「內鬼」了！快演得更像好人一點，或者在選項中試著拉攏動搖的逃脫者！'
        ],
        actions: [
          { id: 'discuss_logic', label: '🗣️ 與身邊的人核對線索一致性', type: 'clue', desc: '比對誰說的數字與 NPC 提示對不上' },
          { id: 'observe_reactions', label: '👀 靜靜觀察大家的微表情', type: 'none', desc: '看誰在講密碼時眼神閃爍' }
        ],
        rareActions: [
          {
            id: 'discover_and_join_traitor',
            label: '🕵️‍♂️【發現內鬼存在！】看破真相 ➔ 選擇秘密加入內鬼陣營！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.75,
            desc: '你驚覺這根本不是純合作遊戲，居然有內鬼！與其幫大家解謎，不如悄悄加入內鬼一起搞破壞？'
          },
          {
            id: 'investigate_traitor',
            label: '🔍【發現內鬼存在！】保持正義 ➔ 秘密查驗一名可疑玩家！',
            type: 'inspect',
            allowedFaction: 'good',
            needsTarget: true,
            chance: 0.75,
            desc: '你察覺真的有內鬼！暗中確認某人是不是潛伏的聖誕怪客！'
          }
        ]
      },
      {
        round: 3,
        title: '第三回合：密碼試錯・信任崩盤邊緣',
        publicBrief:
          '時間一分一秒流逝，冷凍庫傳來開鍋倒數聲！「我愛阿秋霸」舉起手電筒大喊：「有人暗中在搞鬼！」全場氣氛瞬間緊繃！',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】舉起酒杯：「不管有沒有內鬼，我們今天聚會是【12/26】，密碼一定是 1226 吧！別被騙了！」',
          '📱【已讀不回訊息的 Functional】難得傳了一個「👌」貼圖，隨後又進入無限已讀不回模式。'
        ],
        evilClues: [
          '🎭【隱藏內鬼絕密提示】就算被懷疑有內鬼也沒關係，只要他們沒猜對密碼或互相內鬥，就是你們的勝利！'
        ],
        actions: [
          { id: 'try_unlock_r3', label: '🔐 嘗試輸入總控制門鎖 4 位數密碼', type: 'unlock', desc: '直接輸入你認為正確的 4 位數逃脫密碼' },
          { id: 'inspect_r3', label: '🕊️ 借幼鴿護身符查驗一人是否為內鬼', type: 'inspect', needsTarget: true, desc: '揪出隱藏在身邊的聖誕怪客！' },
          { id: 'guard_r3', label: '🛡️ 守住自己剛拿到的線索', type: 'shield', desc: '本回合免疫查驗與干擾' }
        ],
        rareActions: [
          {
            id: 'discover_join_r3',
            label: '🎭【看破內鬼・臨陣倒戈】既然有內鬼，那我也加入內鬼！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.6,
            desc: '誰說好人一定要當到最後？秘密切換成聖誕怪客！'
          },
          {
            id: 'fake_r3_escape',
            label: '💣【稀有】丟出假系統提示干擾密碼判斷',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.7,
            fakeText: '📢【密室廣播干擾】偵測到輸入錯誤次數過多，正確密碼需倒過來輸入或加 1！',
            desc: '讓好人不敢輕易輸入正確密碼！'
          }
        ]
      },
      {
        round: 4,
        title: '第四回合：終極破門・逃出自由曲線！',
        publicBrief:
          '大門警報聲響起！「我愛阿秋霸」把手指放在最後的確認鍵上：到底是齊心逃脫成功，還是全體被內鬼關在密室裡？',
        goodClues: [
          '🥑【喜歡酪梨的傑瑞】：「最後一次機會了，相信 12/26（1226）吧！順便投出你覺得是內鬼的人！」'
        ],
        evilClues: [
          '🎭【隱藏內鬼絕密提示】做最後的投票陷害與混淆，把黑鍋甩給最吵的好人！'
        ],
        actions: [
          { id: 'final_unlock_escape', label: '🔐 輸入最終逃脫密碼（4位數）', type: 'unlock', desc: '解鎖大門！' },
          { id: 'final_vote_escape', label: '👉 投票指認誰是隱藏內鬼', type: 'vote', needsTarget: true, desc: '投出你心中的聖誕怪客！' }
        ],
        rareActions: [
          {
            id: 'last_minute_join_evil',
            label: '⚡【稀有】最後一秒背刺！秘密加入內鬼陣營',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.4,
            desc: '在終點線前突然黑化！'
          }
        ]
      }
    ]
  },

  // ========================================================
  // 故事 3：《聖誕老人失蹤之夜：禮物大亂鬥》（超高心機 X 雙向跳槽）
  // ========================================================
  santa_chaos: {
    id: 'santa_chaos',
    title: '聖誕老人失蹤之夜：禮物大亂鬥',
    badge: '超高心機 X 隨時雙向跳槽',
    emoji: '🎁😈',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '聖誕老人突然在煙囪旁消失，只留下一袋沉甸甸的「終極神祕禮物箱」和兩封密信！「我愛阿秋霸」必須與大家一邊找出聖誕老人去哪了，一邊提防身邊所有人——因為在這場局裡，好人隨時會黑化，反派也隨時可能洗白！',
    factions: {
      good: {
        name: '馴鹿守護隊',
        emoji: '🦌',
        color: '#2B6CB0',
        goal: '守護禮物箱密碼（4位數）並解鎖，或投出真正的黑化精靈！'
      },
      evil: {
        name: '黑化精靈團',
        emoji: '😈',
        color: '#805AD5',
        goal: '把全場搞亂、用假情報分化大家並搶奪禮物箱控制權！'
      }
    },
    maxRounds: 4,
    puzzleTargetRound: 4,
    puzzleAnswer: '0126', // 幼鴿護身符「01」+ 聖誕火鍋「26」
    puzzleHintTitle: '🎁 聖誕老人禮物保險箱（4 位數密碼）',
    rounds: [
      {
        round: 1,
        title: '第一回合：煙囪旁的密信・全員心機開局',
        publicBrief:
          '「我愛阿秋霸」撿起兩封染著酪梨味與獺祭酒氣的信。禮物箱上寫著 4 位數密碼，但每個人心裡似乎都打著自己的算盤…',
        goodClues: [
          '🕊️【身上有氣味護身符的幼鴿】咕咕叫著：「我這枚護身符編號是【01】，這正是禮物箱的前兩碼！」',
          '🐮【愛睡覺的牛牛】翻了個身：「後兩碼不用猜啦…就是我們開鍋的日子【26】號…不要搶我被子…」',
          '🍶【正在喝獺祭的鹿厚厚】舉杯：「聖誕老人其實是偷跑去買下酒菜了？還是被黑化精靈綁架了？」'
        ],
        evilClues: [
          '😈【黑化精靈密電】禮物箱密碼是【0126】，別讓馴鹿隊輕鬆打開！本回合就能直接開始放煙霧彈！',
          '🥑【喜歡酪梨的傑瑞】偷偷遞給你一顆酪梨：「只要分我一半禮物，我可以假裝幫你們作證。」'
        ],
        actions: [
          { id: 'search_chimney', label: '🧦 搜查煙囪與聖誕襪線索', type: 'clue', desc: '看看聖誕老人留下了什麼提示' },
          { id: 'inspect_r1', label: '🔍 搶先查驗一名玩家的真實陣營', type: 'inspect', needsTarget: true, desc: '先確認誰是你的真朋友！' },
          { id: 'shield_r1', label: '🕊️ 請求幼鴿氣味護身符庇護', type: 'shield', desc: '本回合防範偷窺與陷害' }
        ],
        rareActions: [
          {
            id: 'chaos_flip_1',
            label: '🔄【雙向稀有跳槽】立場大反轉！秘密切換至對立陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.7,
            desc: '好人變黑化精靈，或精靈洗白成馴鹿隊！馬上拿到新隊友視野！'
          },
          {
            id: 'chaos_fake_1',
            label: '💣【稀有】利用「Functional 的已讀截圖」製造假線索',
            type: 'plant_fake',
            allowedFaction: 'any',
            chance: 0.65,
            fakeText: '📢【截圖外流】已讀不回訊息的 Functional 剛剛誤傳一張寫著密碼是「2501」的紙條！',
            desc: '把水攪渾，讓所有人開始互猜！'
          }
        ]
      },
      {
        round: 2,
        title: '第二回合：茶水間密謀・誰剛剛跳槽了？',
        publicBrief:
          '系統剛才似乎閃過一陣詭異的鈴聲！「我愛阿秋霸」眯起眼睛掃視全場：剛剛有人的手機畫面是不是悄悄變色了？！',
        goodClues: [
          '📱【已讀不回訊息的 Functional】對你的十條問題全部已讀不回，最後只傳了一個「🦌➡️😈？」就離線了。',
          '🥑【喜歡酪梨的傑瑞】：「我發誓！我剛剛看到有人跟黑化精靈交換眼神！密碼前兩碼真的是幼鴿的 01！」'
        ],
        evilClues: [
          '😈【黑化精靈密電】隨時注意看看有沒有新跳槽進來的盟友！也可以考慮要不要反過來洗白背刺你現在的隊友！'
        ],
        actions: [
          { id: 'inspect_r2', label: '🔍 查驗一位你覺得「剛才眼神不對勁」的人', type: 'inspect', needsTarget: true, desc: '確認他是否已經跳槽！' },
          { id: 'ask_luhou_r2', label: '🍶 灌「鹿厚厚」一口獺祭套話', type: 'clue', desc: '微醺的鹿厚厚總是知道最多八卦' },
          { id: 'chill_r2', label: '🛋️ 躲在沙發後面觀察局勢', type: 'none', desc: '明哲保身，等待時機' }
        ],
        rareActions: [
          {
            id: 'chaos_flip_2',
            label: '🔄【雙向稀有跳槽】內心動搖！秘密跳槽到另一邊',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.75,
            desc: '這場劇本就是要跳來跳去才好玩！立刻切換陣營！'
          },
          {
            id: 'chaos_fake_2',
            label: '💣【稀有】匿名在公告板散播「牛牛夢話假消息」',
            type: 'plant_fake',
            allowedFaction: 'any',
            chance: 0.6,
            fakeText: '📢【夢話紀錄】愛睡覺的牛牛剛才改口說後兩碼好像是 12 號不是 26 號！',
            desc: '真假難辨的夢話，看誰會上當！'
          }
        ]
      },
      {
        round: 3,
        title: '第三回合：鈴聲大作・全場信任大考驗',
        publicBrief:
          '「我愛阿秋霸」把禮物箱抱到桌上，宣布誰都不能相信任何人！距離真相揭曉只剩最後兩步！',
        goodClues: [
          '🐮【愛睡覺的牛牛】打著哈欠：「別聽假消息…幼鴿編號【01】＋聖誕派對【26】，就是 0126…讓我繼續睡…」',
          '🕊️【身上有氣味護身符的幼鴿】：「大家冷靜，查驗功能是找出叛徒的唯一方法！」'
        ],
        evilClues: [
          '😈【黑化精靈密電】穩住陣腳，看準時機把票灌給最可憐的無辜好人，或再來一次驚天跳槽！'
        ],
        actions: [
          { id: 'unlock_r3_santa', label: '🎁 搶先嘗試輸入禮物箱 4 位數密碼', type: 'unlock', desc: '正確解開禮物箱將為馴鹿隊帶來重大優勢！' },
          { id: 'inspect_r3_santa', label: '🔍 查驗一位玩家的最新陣營（抓最新叛徒）', type: 'inspect', needsTarget: true, desc: '剛跳槽的人無所遁形！' },
          { id: 'shield_r3_santa', label: '🛡️ 開啟聖誕鐘聲護盾', type: 'shield', desc: '本回合保護自己不被查驗' }
        ],
        rareActions: [
          {
            id: 'chaos_flip_3',
            label: '🔄【雙向稀有跳槽】再次倒戈！秘密切換陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.7,
            desc: '就算已經跳過一次，還是可以再跳回來！（影帝就是你）'
          }
        ]
      },
      {
        round: 4,
        title: '第四回合：終局之夜・聖誕老人現身！',
        publicBrief:
          '大門轟然打開——原來聖誕老人只是去買了更多火鍋肉片！但在那之前，「我愛阿秋霸」要結算這場最混亂的禮物爭奪戰！',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】：「乾杯！快輸入最後密碼【0126】或投出你心目中的大魔王吧！」'
        ],
        evilClues: [
          '😈【黑化精靈密電】最後一搏！投票並阻止他們，或是趁最後一秒跳回贏家陣營！'
        ],
        actions: [
          { id: 'final_unlock_santa', label: '🎁 輸入禮物箱 4 位數最終密碼', type: 'unlock', desc: '輸入 4 位數密碼打開禮物箱！' },
          { id: 'final_vote_santa', label: '👉 投票指認誰是黑化精靈團', type: 'vote', needsTarget: true, desc: '投出最可疑的人！' }
        ],
        rareActions: [
          {
            id: 'chaos_flip_4',
            label: '⚡【終極稀有】壓哨跳槽！最後一秒倒戈至對方陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.55,
            desc: '全場最刺激的壓哨絕殺！'
          }
        ]
      }
    ]
  },

  // ========================================================
  // 故事 4：《貝克街的霧夜亡靈：開膛手傑克的邀請函》（開膛手傑克 X 柯南風格）
  // ========================================================
  london_ripper: {
    id: 'london_ripper',
    title: '貝克街的霧夜亡靈：開膛手傑克的邀請函',
    badge: '1888倫敦霧夜 X 貝克街推理',
    emoji: '🎩🔍',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '濃霧籠罩 1888 年的倫敦白教堂！「我愛阿秋霸」收到人工智慧『諾亞方舟』傳來的破關條件：必須在 4 回合內解開倫敦鐘樓的 4 位數密室暗門並揪出潛伏在我們之中、接收「開膛手傑克」指令的共犯，否則全體將無法登出回到 12/26 吃火鍋！',
    factions: {
      good: {
        name: '貝克街偵探團',
        emoji: '🕵️',
        color: '#2B6CB0',
        goal: '拼湊倫敦霧夜線索解開鐘樓 4 位數密碼，並指認出開膛手的共犯！'
      },
      evil: {
        name: '莫里亞蒂暗影共犯',
        emoji: '🎩',
        color: '#702459',
        goal: '聽從開膛手傑克的密令製造倫敦恐慌、投放假線索，阻止偵探團登出！'
      }
    },
    maxRounds: 4,
    puzzleTargetRound: 4,
    puzzleAnswer: '1888', // 開膛手傑克活躍於 1888 年倫敦
    puzzleHintTitle: '🕰️ 貝克街鐘樓暗門（4 位數年份密碼鎖）',
    rounds: [
      {
        round: 1,
        title: '第一回合：倫敦霧夜・白教堂的第一封血字電報',
        publicBrief:
          '煤氣街燈在濃霧中忽明忽暗，「我愛阿秋霸」踏過濕冷石板路，從倫敦 NPC 口中打聽這場世紀懸案的關鍵年份數字…',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】穿著維多利亞大衣在酒吧微醺：「別問我為什麼倫敦酒吧有清酒…我只記得報紙頭條寫著十九世紀最恐怖的那一年是『18』開頭！」',
          '🕊️【身上有氣味護身符的幼鴿】站在大笨鐘上咕咕叫：「後兩碼成雙成對，像是兩個幸運的發財數字（88）！」',
          '🥑【喜歡酪梨的傑瑞】推著倫敦報童車喊著：「號外！號外！倫敦街頭居然買得到酪梨，而且剛才有人影閃進貝克街 221B！」'
        ],
        evilClues: [
          '🎩【莫里亞蒂密令】真正的登出密碼是【1888】。你們的任務是在霧中掩護開膛手，讓貝克街偵探團猜錯年份！',
          '📱【已讀不回訊息的 Functional】化身倫敦摩斯電報員，對所有人已讀不回，只偷偷留給你一張寫著「1889」的假電報方便栽贓！'
        ],
        actions: [
          { id: 'search_baker', label: '🔍 搜查貝克街 221B 書房', type: 'clue', desc: '翻找福爾摩斯留下的報紙剪報' },
          { id: 'ask_cow_london', label: '🐮 搖醒馬車上「愛睡覺的牛牛」問路', type: 'clue', desc: '也許車夫牛牛剛才載過可疑人物' },
          { id: 'shield_london_1', label: '🕊️ 舉起氣味護身符驅散倫敦濃霧', type: 'shield', desc: '本回合保護自己不被查驗身分' }
        ],
        rareActions: [
          {
            id: 'ripper_recruit_1',
            label: '🎩【稀有】收到莫里亞蒂教授的邀請函 ➔ 秘密跳槽成共犯！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.45,
            desc: '教授答應只要背叛偵探團，回到現實就請你吃全套頂級和牛！'
          },
          {
            id: 'ripper_fake_1',
            label: '💣【稀有】在倫敦霧中散播假報紙頭條',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.7,
            fakeText: '📢【倫敦泰晤士報號外】開膛手活躍的年代據說是 1899 年，請大家修正密碼！',
            desc: '讓偵探團算錯年份密碼！'
          }
        ]
      },
      {
        round: 2,
        title: '第二回合：泰晤士河碼頭・霧中足跡追蹤',
        publicBrief:
          '碼頭傳來汽船鳴笛聲。「我愛阿秋霸」拿著放大鏡發現泥地上有兩組方向相反的腳印——難道剛才有人在黑暗中倒戈了嗎？',
        goodClues: [
          '🐮【愛睡覺的牛牛】在馬車座墊上喃喃自語：「1888…開膛手就是 1888 年出現的吧…這都要背不起來嗎…ZZZ」',
          '📱【已讀不回訊息的 Functional】突然發來一串摩斯密碼「.---- ---.. ---.. ---..」（翻譯出來正是 1888）後立刻切斷電報線。'
        ],
        evilClues: [
          '🎩【莫里亞蒂密令】現在可以把懷疑目標引導向最安靜或最愛講話的好人！趁霧大快查驗看看誰是軟柿子！'
        ],
        actions: [
          { id: 'inspect_london_2', label: '🔍 用放大鏡查驗一位嫌疑人的真實陣營', type: 'inspect', needsTarget: true, desc: '確認他到底是偵探還是共犯！' },
          { id: 'interrogate_jerry_2', label: '🥑 找「酪梨報童傑瑞」打聽碼頭目擊情報', type: 'clue', desc: '看看剛才誰從碼頭跑出來' },
          { id: 'observe_fog', label: '🌫️ 隱身在霧中靜觀其變', type: 'none', desc: '不暴露任何行動' }
        ],
        rareActions: [
          {
            id: 'noah_ark_flip',
            label: '🎭【稀有】諾亞方舟系統閃爍 ➔ 秘密跳槽至對立陣營！',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.45,
            desc: '黑化加入開膛手，或浪子回頭幫「我愛阿秋霸」破案！'
          }
        ]
      },
      {
        round: 3,
        title: '第三回合：特拉法加廣場・鐘聲前的最後線索',
        publicBrief:
          '大笨鐘距離敲響午夜只剩最後倒數，「我愛阿秋霸」帶著眾人衝向鐘樓暗門！',
        goodClues: [
          '🥑【喜歡酪梨的傑瑞】：「我剛才用一顆熟透的酪梨跟守門人換到情報：年份絕對是 1888！」',
          '🕊️【身上有氣味護身符的幼鴿】：「這回合抓緊查驗，別讓剛跳槽的人混水摸魚！」'
        ],
        evilClues: [
          '🎩【莫里亞蒂密令】最後關頭，投假線索或直接跳槽偷襲，決定全場勝負！'
        ],
        actions: [
          { id: 'unlock_london_3', label: '🕰️ 搶先輸入鐘樓暗門 4 位數密碼', type: 'unlock', desc: '輸入 4 位數密碼開啟逃生通道！' },
          { id: 'inspect_london_3', label: '🕵️ 秘密查驗一名玩家是否為共犯', type: 'inspect', needsTarget: true, desc: '驗出誰是莫里亞蒂暗樁！' },
          { id: 'guard_london_3', label: '🛡️ 守住鐘樓大門免疫干擾', type: 'shield', desc: '保護自己本回合不受查驗' }
        ],
        rareActions: [
          {
            id: 'ripper_fake_3',
            label: '💣【稀有】偽造「開膛手預告信」貼在公共牆上',
            type: 'plant_fake',
            allowedFaction: 'any',
            chance: 0.55,
            fakeText: '📢【血紅預告信】開膛手笑你們連 1886 年跟 1888 年都分不清楚！',
            desc: '製造極大心理壓力讓大家猶豫！'
          }
        ]
      },
      {
        round: 4,
        title: '第四回合：終局列車・揭開開膛手面具！',
        publicBrief:
          '蒸氣火車即將發車！「我愛阿秋霸」站在控制室前做最後一次密碼確認與全場指認！',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】：「再不輸入【1888】登出，我的火鍋肉都要被你們吃光啦！」'
        ],
        evilClues: [
          '🎩【莫里亞蒂密令】全力投票誤導，讓無辜的偵探留在虛擬倫敦裡！'
        ],
        actions: [
          { id: 'final_unlock_london', label: '🕰️ 輸入鐘樓暗門 4 位數最終密碼', type: 'unlock', desc: '輸入 4 位數密碼登出遊戲！' },
          { id: 'final_vote_london', label: '👉 投票指認誰是開膛手共犯', type: 'vote', needsTarget: true, desc: '投出最可疑的共犯！' }
        ],
        rareActions: [
          {
            id: 'london_last_flip',
            label: '⚡【終極稀有】列車發車前秘密跳槽！',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.4,
            desc: '最後一秒立場大翻轉！'
          }
        ]
      }
    ]
  },

  // ========================================================
  // 故事 5：《西部荒野大對決：黃金牛鎮的午後槍響》（美國西部牛仔風）
  // ========================================================
  wild_west: {
    id: 'wild_west',
    title: '西部荒野大對決：黃金牛鎮的午後槍響',
    badge: '美國西部牛仔 X 酒館金庫',
    emoji: '🤠🌵',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '黃沙漫天的美國西部荒野！「我愛阿秋霸」警長押送的黃金牛鎮金庫居然在酒館午睡時被盜，還被加上了 4 位數轉盤鎖！酒館裡的牛仔們各自握著左輪手槍互相瞄準，究竟誰是維護和平的治安官，誰又是想劫走黃金的荒野響尾蛇幫？',
    factions: {
      good: {
        name: '黃金牛鎮治安官',
        emoji: '🤠',
        color: '#D69E2E',
        goal: '從西部 NPC 手中問出 4 位數金庫密碼並解鎖，或把荒野劫匪送上絞刑架！'
      },
      evil: {
        name: '荒野響尾蛇劫匪幫',
        emoji: '🐍',
        color: '#C53030',
        goal: '趁沙塵暴混淆視聽、阻止治安官打開金庫，並把黑鍋甩給最吵的牛仔！'
      }
    },
    maxRounds: 4,
    puzzleTargetRound: 4,
    puzzleAnswer: '0745', // 西部黃金馬刺 07 + 左輪四五口徑 .45 (45)
    puzzleHintTitle: '💰 西部酒館黃金金庫（4 位數轉盤鎖）',
    rounds: [
      {
        round: 1,
        title: '第一回合：沙塵暴來襲・酒館推門的對峙',
        publicBrief:
          '木頭旋轉門吱呀作響，風滾草滾過吧台。「我愛阿秋霸」警長把警徽拍在桌上：全員不准離開酒館，找出金庫轉盤密碼！',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】穿著牛仔皮靴在吧台乾杯：「誰規定西部酒館不能喝獺祭？對了，我看到劫匪的通緝令編號前兩碼是『07』！」',
          '🥑【喜歡酪梨的傑瑞】端出一盤酪梨玉米餅：「治安官的左輪手槍口徑是經典的『.45』口徑吧？後兩碼就是 45！」',
          '🐮【愛睡覺的牛牛】戴著超大牛仔帽在馬廄打呼：「我的馬兒跑得最快…但別問我密碼…ZZZ」'
        ],
        evilClues: [
          '🐍【響尾蛇幫密報】金庫真正轉盤密碼是【0745】！先別急著動手，假裝跟治安官一起罵酒保吧！',
          '📱【已讀不回訊息的 Functional】身為小鎮電報站站長，收了你的電報費卻已讀不回，只在桌上留下一枚寫著「0738」的假子彈殼。'
        ],
        actions: [
          { id: 'search_saloon', label: '🥃 搜查酒館吧台與通緝海報', type: 'clue', desc: '尋找荒野劫匪留下的馬刺痕跡' },
          { id: 'check_stable', label: '🐴 去馬廄問「愛睡覺的牛牛」', type: 'clue', desc: '看看剛才誰偷偷牽走了馬' },
          { id: 'shield_west_1', label: '🕊️ 把「幼鴿護身符」掛在牛仔帽上防身', type: 'shield', desc: '本回合免疫其他牛仔偷窺查驗' }
        ],
        rareActions: [
          {
            id: 'bounty_defect_1',
            label: '💰【稀有】響尾蛇幫分你一半金幣 ➔ 秘密跳槽當劫匪！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.45,
            desc: '當治安官薪水太少了，不如直接搶金庫？！'
          },
          {
            id: 'west_fake_1',
            label: '💣【稀有】在酒館懸賞欄貼上假通緝線索',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.7,
            fakeText: '📢【懸賞通告】警長愛用的手槍聽說是 .38 口徑，密碼後兩碼可能是 38！',
            desc: '讓治安官輸入錯誤轉盤數字！'
          }
        ]
      },
      {
        round: 2,
        title: '第二回合：荒野撲克牌局・眼神心理戰',
        publicBrief:
          '大家圍著德州撲克牌桌坐下，「我愛阿秋霸」警長把左輪放在桌面正中央：「有人剛才發牌時偷看了別人的籌碼！」',
        goodClues: [
          '🕊️【身上有氣味護身符的幼鴿】飛進酒館大喊：「剛才跟你們說 .38 口徑的是騙人的！經典西部左輪就是【45】口徑！」',
          '📱【已讀不回訊息的 Functional】默默把電報條推過來：「07 + 45 = ？」後又低頭假裝睡著。'
        ],
        evilClues: [
          '🐍【響尾蛇幫密報】牌桌上有人的眼神在閃爍！可以用查驗抓出最關鍵的線索者，或等著接應想跳槽的新劫匪！'
        ],
        actions: [
          { id: 'inspect_west_2', label: '🔍 拔槍對峙・秘密查驗一名牛仔的身分', type: 'inspect', needsTarget: true, desc: '確認牌桌對面的人是不是劫匪！' },
          { id: 'ask_jerry_west', label: '🥑 拿一塊酪梨塔可賄賂傑瑞打聽消息', type: 'clue', desc: '獲得額外西部密報' },
          { id: 'poker_face', label: '🃏 保持撲克臉喝牛奶（不採取行動）', type: 'none', desc: '不讓任何人猜出你的陣營' }
        ],
        rareActions: [
          {
            id: 'west_toggle_2',
            label: '🤠【稀有】牛仔的覺悟！秘密跳槽切換陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.45,
            desc: '治安官下海搶錢，或劫匪看上治安官榮譽章決定洗白！'
          }
        ]
      },
      {
        round: 3,
        title: '第三回合：正午決鬥前夕・金庫警報響起',
        publicBrief:
          '太陽升到最高點，西部決鬥的鐘聲即將敲響！「我愛阿秋霸」警長準備在沙塵暴消散前轉開金庫大門！',
        goodClues: [
          '🐮【愛睡覺的牛牛】騎著小馬跑進來：「別猜了！通緝令 07 加左輪口徑 45，就是 0745 啦！快開鎖吃晚餐了！」'
        ],
        evilClues: [
          '🐍【響尾蛇幫密報】最後一回合前的最後阻撓機會！干擾轉盤密碼！'
        ],
        actions: [
          { id: 'unlock_west_3', label: '💰 搶先旋轉金庫 4 位數轉盤鎖', type: 'unlock', desc: '輸入 4 位數密碼奪回黃金！' },
          { id: 'inspect_west_3', label: '🔍 查驗一位你懷疑剛才跳槽的牛仔', type: 'inspect', needsTarget: true, desc: '抓出剛剛叛變的雙面間諜！' },
          { id: 'shield_west_3', label: '🛡️ 躲進酒館橡木桶後方警戒', type: 'shield', desc: '免疫本回合任何查驗' }
        ],
        rareActions: [
          {
            id: 'west_fake_3',
            label: '💣【稀有】朝天花板開一槍並丟出假線索紙條',
            type: 'plant_fake',
            allowedFaction: 'any',
            chance: 0.55,
            fakeText: '📢【槍聲混亂】有人喊金庫密碼其實是牛牛的幸運數字 7045！',
            desc: '製造現場極度混亂！'
          }
        ]
      },
      {
        round: 4,
        title: '第四回合：荒野大對決・誰先扣下扳機？',
        publicBrief:
          '全場屏氣凝神！「我愛阿秋霸」警長倒數三秒：「開鎖或是投票揪出響尾蛇！」',
        goodClues: [
          '🍶【正在喝獺祭的鹿厚厚】：「兄弟們！密碼【0745】轉下去，把響尾蛇幫抓起來！」'
        ],
        evilClues: [
          '🐍【響尾蛇幫密報】把所有仇恨值甩給最沉默或最吵的治安官！'
        ],
        actions: [
          { id: 'final_unlock_west', label: '💰 輸入金庫 4 位數最終密碼', type: 'unlock', desc: '打開黃金金庫！' },
          { id: 'final_vote_west', label: '👉 舉槍指認誰是響尾蛇劫匪', type: 'vote', needsTarget: true, desc: '投出你心中的荒野大盜！' }
        ],
        rareActions: [
          {
            id: 'west_final_flip',
            label: '⚡【終極稀有】牛仔大逆轉！最後一秒倒戈跳槽',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.4,
            desc: '荒野上沒有永遠的敵人，只有最後的贏家！'
          }
        ]
      }
    ]
  },

  // ========================================================
  // 故事 6：《西部水泥王國危機：鹿厚厚國王的王冠密室》（8回合深度推理版）
  // ========================================================
  cement_kingdom: {
    id: 'cement_kingdom',
    title: '西部水泥王國危機：鹿厚厚國王的王冠密室',
    badge: '中世紀城堡 8 回合推理 X 國王鹿厚厚',
    emoji: '👑🏰',
    protagonist: '我愛阿秋霸',
    hideTraitorFromGood: false,
    intro:
      '壯麗的中世紀城堡「西部水泥王國」今日舉辦皇家聖誕盛宴！沒想到英明又微醺的國王「鹿厚厚」在城堡大廳喝著御用獺祭時，鎮國「純金水泥王冠」竟被暗影篡位黨鎖進了石牆密室裡！首席皇家大偵探「我愛阿秋霸」奉命帶領眾人歷經 8 回合搜查與討論，集齊「6 位數石門密碼」才能迎回王冠！',
    factions: {
      good: {
        name: '西部水泥皇家騎士團',
        emoji: '🛡️',
        color: '#2B6CB0',
        goal: '效忠「鹿厚厚」國王！歷經 8 回合拼出分散在大家手上的 6 位數密碼（第 7～8 回合才開放開鎖），並揪出篡位貴族！'
      },
      evil: {
        name: '暗影篡位貴族黨',
        emoji: '🗡️',
        color: '#9B2C2C',
        goal: '趁「鹿厚厚」國王喝醉時混淆 6 位數密碼碎片、放出假聖旨誤導討論，阻止騎士團打開密室！'
      }
    },
    maxRounds: 8,
    puzzleTargetRound: 8,
    puzzleAnswer: '102326', // 建國10週年(10) + 獺祭二割三分(23) + 聖誕盛宴日期(26)
    puzzleHintTitle: '🏰 西部水泥王冠石牆密室（6 位數密碼鎖・R7 開放解鎖）',
    rounds: [
      {
        round: 1,
        title: '第 1 回合：水泥城堡大廳・國王鹿厚厚的敕令',
        publicBrief:
          '火把在厚實的水泥石牆上劈啪作響。國王「鹿厚厚」拍著王座對「我愛阿秋霸」大喊：「密室密碼共 6 位數！前 2 碼跟本王建國年份有關，快分頭去查！」',
        goodClues: [
          '🍶【國王・正在喝獺祭的鹿厚厚】微醺比出手指：「第 1 碼是最小的正整數（1）…至於第 2 碼嘛，我忘記了…嗝！」',
          '🐮【城堡衛兵・愛睡覺的牛牛】靠著長矛打瞌睡：「我只記得西部水泥王國建國滿好幾個五年…第 2 碼好像是個圓圓的 0…呼…」',
          '🥑【御膳房主廚・喜歡酪梨的傑瑞】：「我看到黑斗篷貴族往西邊走廊跑了！對了，這 6 位數密碼絕對不會在第 1 回合就給齊喔！」'
        ],
        evilClues: [
          '🗡️【篡位黨密函】你們已鎖死王冠密室！真正 6 碼密碼是【102326】。前兩回合大家只拿得到碎片，裝作幫忙推算但偷偷把 10 講成 12 或 15 吧！',
          '📱【宮廷電報官・已讀不回訊息的 Functional】悄悄遞給你一張假羊皮紙：「前 2 碼寫著 12」，拿去騙好人剛好！'
        ],
        actions: [
          { id: 'c_r1_throne', label: '👑 搜查鹿厚厚國王的王座周邊', type: 'clue', desc: '尋找建國紀念碑或皇家酒杯線索' },
          { id: 'c_r1_kitchen', label: '🥑 去御膳房問主廚傑瑞黑衣人動向', type: 'clue', desc: '調查是誰偷偷溜過廚房' },
          { id: 'c_r1_shield', label: '🕊️ 求取皇家幼鴿氣味護身符', type: 'shield', desc: '本回合保護自身不被偷窺' }
        ],
        rareActions: [
          {
            id: 'c_r1_fake',
            label: '💣【稀有】冒用皇家印章貼出假告示',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.65,
            fakeText: '📢【王座旁字條】有人看到紀念碑上刻著「西部水泥王國建國 12 週年」！',
            desc: '在第一回合就先埋下錯誤的前 2 碼陷阱！'
          }
        ]
      },
      {
        round: 2,
        title: '第 2 回合：王國檔案室・核對第 1～2 碼真相',
        publicBrief:
          '「我愛阿秋霸」打開皇家檔案室大門，大家開始互相核對「第 1～2 碼」到底是不是大家想的那樣！',
        goodClues: [
          '🕊️【身上有氣味護身符的幼鴿】飛上書架：「我聞到了建國碑文的年份！比一打（12）整整少兩年，這就是第 1～2 碼的數字！」',
          '🐮【愛睡覺的牛牛】伸懶腰：「對啦…比 12 少 2 不就是整整十週年嗎…前兩碼確定是兩位數的整十…」',
          '📱【已讀不回訊息的 Functional】對所有人已讀不回，只在黑板上畫了「1_ _ _ _ _」後離開。'
        ],
        evilClues: [
          '🗡️【篡位黨密函】有人快要猜出前兩碼了！趁這回合查驗一位積極發言的騎士，看看他是不是你的主要威脅！'
        ],
        actions: [
          { id: 'c_r2_inspect', label: '🔍 秘密查驗一名玩家的真實陣營', type: 'inspect', needsTarget: true, desc: '先確認身邊討論的對象可不可信！' },
          { id: 'c_r2_search', label: '📜 翻找檔案室的建國紀錄捲軸', type: 'clue', desc: '確認目前全場有幾位潛伏者' },
          { id: 'c_r2_wait', label: '🍺 靜靜喝麥酒聽大家討論', type: 'none', desc: '觀察誰講的數字跟大家對不上' }
        ],
        rareActions: []
      },
      {
        round: 3,
        title: '第 3 回合：皇家酒窖・探尋第 3～4 碼的酒香秘密',
        publicBrief:
          '為了追查中間兩碼，「我愛阿秋霸」帶著眾人走下微涼的水泥酒窖。空氣中飄散著國王最愛的清酒香氣…',
        goodClues: [
          '🍶【國王・正在喝獺祭的鹿厚厚】舉起御用酒瓶：「密碼的第 3～4 碼，藏在這瓶本王最愛的清酒精米步合裡！…『二割』代表第 3 碼喔！」',
          '🥑【喜歡酪梨的傑瑞】拿著空酒瓶看標籤：「第 4 碼是『三分』的那個數字！別跟我說你不知道獺祭二割三分是多少！」',
          '🕊️【身上有氣味護身符的幼鴿】：「請把剛才聽到的『第 3 碼』與『第 4 碼』跟手上有前兩碼的人核對看看！」'
        ],
        evilClues: [
          '🗡️【篡位黨密函】好人正試圖拼湊第 3～4 碼！快散播「國王其實喝的是三割九分（39）」的謠言！'
        ],
        actions: [
          { id: 'c_r3_cellar', label: '🍶 檢查國王的酒窖藏酒清單', type: 'clue', desc: '從酒瓶標籤確認現場線索' },
          { id: 'c_r3_inspect', label: '🔍 查驗一位在酒窖裡講話可疑的人', type: 'inspect', needsTarget: true, desc: '看看剛才誰在帶錯誤風向！' },
          { id: 'c_r3_shield', label: '🛡️ 躲在橡木酒桶後保護自身', type: 'shield', desc: '本回合免疫查驗與栽贓' }
        ],
        rareActions: [
          {
            id: 'c_r3_bribe',
            label: '🗡️【超稀有】篡位黨開出水泥公爵爵位 ➔ 秘密跳槽背叛國王！',
            type: 'defect_to_evil',
            allowedFaction: 'good',
            chance: 0.18,
            desc: '（全場極少數人才會觸發）是否悄悄投靠暗影篡位貴族黨？'
          },
          {
            id: 'c_r3_fake',
            label: '💣【稀有】偷換酒窖標籤貼上假數字',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.65,
            fakeText: '📢【酒窖酒單】皇家總管記載國王最近改喝「獺祭三割九分（39）」，中兩碼可能是 39！',
            desc: '讓騎士團誤以為第 3～4 碼是 39！'
          }
        ]
      },
      {
        round: 4,
        title: '第 4 回合：騎士圓桌大對質・中場信任危機',
        publicBrief:
          '大家回到城堡大廳圓桌旁。「我愛阿秋霸」發現有人在酒窖偷偷變換了態度，必須立刻透過討論與查驗抓出內鬼！',
        goodClues: [
          '🐮【愛睡覺的牛牛】揉眼睛：「別被騙了…鹿厚厚國王從頭到尾只喝『二割三分』…第 3～4 碼湊起來就是二開頭的那個兩位數…」',
          '📱【已讀不回訊息的 Functional】突然丟出一張截圖：「39 ❌ ｜ 2? ✅」後再度神隱。'
        ],
        evilClues: [
          '🗡️【篡位黨密函】如果剛才有幸運拉攏到新跳槽的公爵，你們現在在暗處有更強的優勢了！穩住演戲！'
        ],
        actions: [
          { id: 'c_r4_inspect', label: '🕵️ 奉國王之命查驗一名圓桌騎士', type: 'inspect', needsTarget: true, desc: '抓出剛剛有沒有人偷偷跳槽！' },
          { id: 'c_r4_guard', label: '🕊️ 使用氣味護身符防禦偷窺', type: 'shield', desc: '本回合保護自身陣營不被看見' },
          { id: 'c_r4_listen', label: '👀 保持沉默記錄每個人的數字', type: 'none', desc: '記下誰曾經講過 39 或 12！' }
        ],
        rareActions: [
          {
            id: 'c_r4_redeem',
            label: '🛡️【超稀有】感念國王鹿厚厚恩情 ➔ 秘密洗白效忠騎士團！',
            type: 'defect_to_good',
            allowedFaction: 'evil',
            chance: 0.18,
            desc: '（極低機率良心發現）暗中回到皇家騎士團陣營！'
          }
        ]
      },
      {
        round: 5,
        title: '第 5 回合：城堡鐘塔・尋找最後兩碼（第 5～6 碼）',
        publicBrief:
          '夜色已深，只剩最後兩碼還沒解開！「我愛阿秋霸」爬上西部水泥王國的鐘塔，尋找代表今日慶典的最後線索…',
        goodClues: [
          '🥑【喜歡酪梨的傑瑞】指著城堡月曆：「最後兩碼（第 5～6 碼）正是我們舉辦這場聖誕火鍋盛宴的日子！第 5 碼是偶數 2！」',
          '🕊️【身上有氣味護身符的幼鴿】：「聖誕節隔天開鍋的日子，個位數字比一週七天還少一天！」'
        ],
        evilClues: [
          '🗡️【篡位黨密函】他們快拼齊所有 6 碼了！第 5～6 碼是 26，快用假月曆說今天慶典是 25 號（25）來混淆他們！'
        ],
        actions: [
          { id: 'c_r5_tower', label: '🔔 搜查鐘塔上的節慶月曆與機關', type: 'clue', desc: '獲得目前全場跳槽次數或節慶線索' },
          { id: 'c_r5_inspect', label: '🔍 查驗一位對「最後兩碼」閃爍其詞的人', type: 'inspect', needsTarget: true, desc: '確認他到底是忠臣還是叛黨！' },
          { id: 'c_r5_shield', label: '🛡️ 開啟水泥塔樓戒備護盾', type: 'shield', desc: '本回合免於查驗' }
        ],
        rareActions: [
          {
            id: 'c_r5_toggle',
            label: '🎭【超稀有】關鍵立場動搖！秘密跳槽至對立陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.18,
            desc: '（每人整場限跳 1 次）看準哪邊會贏，悄悄站過去！'
          },
          {
            id: 'c_r5_fake',
            label: '💣【稀有】在鐘塔公告板寫下假日期',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.65,
            fakeText: '📢【鐘塔鐘面】上面似乎寫著皇家聖誕盛宴是 12 月 25 日（25）！',
            desc: '誘導騎士團把最後兩碼填成 25！'
          }
        ]
      },
      {
        round: 6,
        title: '第 6 回合：密室走廊前・全員碎片總核對',
        publicBrief:
          '下一回合就要正式嘗試開鎖了！「我愛阿秋霸」要求全場把第 1～6 碼碎片全部攤在陽光下交叉比對——誰一直在說謊？',
        goodClues: [
          '🐮【愛睡覺的牛牛】終於清醒大喊：「快記下來！前面是建國週年、中間是鹿厚厚喝的酒、最後是 12 月幾號的火鍋派對…三段合起來共 6 碼！」',
          '🍶【國王・正在喝獺祭的鹿厚厚】：「別聽 25 號的假消息！我們 12/26 才吃火鍋，最後兩碼肯定是 26！」'
        ],
        evilClues: [
          '🗡️【篡位黨密函】最後一輪口頭誤導！就算大家都知道碎片了，也可以製造「順序倒反」或「懷疑誰剛跳槽」的混亂！'
        ],
        actions: [
          { id: 'c_r6_inspect', label: '🔍 終極查驗！揪出最新潛伏的篡位貴族', type: 'inspect', needsTarget: true, desc: '這可能是鎖定公投目標的最後情報！' },
          { id: 'c_r6_shield', label: '🕊️ 配戴氣味護身符防範偵查', type: 'shield', desc: '本回合保持低調神秘' },
          { id: 'c_r6_note', label: '🗣️ 整理全部筆記準備下回合開鎖', type: 'none', desc: '跟可信的夥伴核對 6 位數最終密碼' }
        ],
        rareActions: [
          {
            id: 'c_r6_toggle',
            label: '🎭【超稀有】最後倒戈機會！秘密切換陣營',
            type: 'defect_toggle',
            allowedFaction: 'any',
            chance: 0.15,
            desc: '（全場跳槽名額極度有限）趁現在換邊站，準備迎戰第 7 回合！'
          }
        ]
      },
      {
        round: 7,
        title: '第 7 回合：石牆密室門前・正式開放嘗試開鎖！',
        publicBrief:
          '塵封的水泥石盤終於升起！「我愛阿秋霸」宣布：**現在正式開放輸入 6 位數密碼嘗試開鎖！**（但若輸錯可是會響起全場警報的！）',
        goodClues: [
          '🕊️【身上有氣味護身符的幼鴿】：「請把『建國週年』+『獺祭數字』+『開鍋日期』共 6 位數準確輸入進去吧！」'
        ],
        evilClues: [
          '🗡️【篡位黨密函】阻擋他們輸對密碼，或者假裝去輸入錯誤密碼觸發警報搞亂心態！'
        ],
        actions: [
          { id: 'c_r7_unlock', label: '🏰 嘗試輸入 6 位數石門密碼鎖', type: 'unlock', desc: '填入大家討論拼出的 6 位數密碼迎回水泥王冠！' },
          { id: 'c_r7_inspect', label: '🔍 查驗一位剛才不敢去開鎖的人', type: 'inspect', needsTarget: true, desc: '鎖定最後公投的處決名單！' },
          { id: 'c_r7_shield', label: '🛡️ 舉盾防禦等待最終決戰', type: 'shield', desc: '保護自己免於查驗' }
        ],
        rareActions: [
          {
            id: 'c_r7_fake',
            label: '💣【稀有】篡改石門旁最後一道提示符文',
            type: 'plant_fake',
            allowedFaction: 'evil',
            chance: 0.6,
            fakeText: '📢【石門警報】符文顯示順序應為：酒名 + 建國年 + 日期！請重新排列！',
            desc: '做最後一次數字順序的干擾！'
          }
        ]
      },
      {
        round: 8,
        title: '第 8 回合：加冕大典最終章・開鎖與叛徒大公投！',
        publicBrief:
          '午夜鐘聲敲響西部水泥王國！國王「鹿厚厚」與「我愛阿秋霸」宣布最終決斷：最後一次開啟石牆密室機會＋全員投票抓出暗影篡位黨！',
        goodClues: [
          '🥑【喜歡酪梨的傑瑞】：「最後機會了！若上回合還沒打開，趕快輸入正確 6 位數密碼，或把最可疑的篡位黨投出去！」'
        ],
        evilClues: [
          '🗡️【篡位黨密函】全部火力集中投票給無辜的騎士背黑鍋，奪取西部水泥王國！'
        ],
        actions: [
          { id: 'c_r8_unlock', label: '🏰 輸入石牆密室 6 位數最終密碼', type: 'unlock', desc: '解救國王鹿厚厚的純金水泥王冠！' },
          { id: 'c_r8_vote', label: '👉 投票指認誰是暗影篡位貴族黨', type: 'vote', needsTarget: true, desc: '投出你心中的叛國大魔王！' }
        ],
        rareActions: []
      }
    ]
  }
};

module.exports = {
  NPCS,
  STORIES
};
