// ========================================================
// 2026 聖誕火鍋派對 - 同步密室劇本殺 核心遊戲引擎
// ========================================================
const { NPCS, STORIES } = require('./game-stories');

const ADMIN_KEYS = ['1234'];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

class GameEngine {
  constructor() {
    this.resetToLobby('wagyu_mystery');
  }

  resetToLobby(storyId = 'wagyu_mystery') {
    const validStoryId = STORIES[storyId] ? storyId : 'wagyu_mystery';
    this.phase = 'lobby'; // 'lobby' | 'playing' | 'ended'
    this.storyId = validStoryId;
    this.round = 0;
    this.puzzleUnlocked = false;
    this.puzzleUnlockedBy = null;
    this.players = {}; // key: normalizedName -> playerObj
    this.publicFeed = [];
    this.historyLogs = []; // 上帝視角與大結局復盤日誌
    this.defectionCount = 0;
    this.inspectUsedCount = 0;
    this.roundDefectedFlag = false;
    this.roundPendingFakes = [];
    this.roundPendingKills = [];
    this.roundPendingInspects = [];
    this.roundVotes = {};
    this.secretCase = null;
    this.winnerFaction = null;
    this.winnerSummary = '';
    this.updatedAt = Date.now();
  }

  clearPlayers(authKey) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '僅限遊戲管理員密碼可清空玩家！' };
    }
    this.resetToLobby(this.storyId);
    return { ok: true };
  }

  getStory() {
    return STORIES[this.storyId] || STORIES.wagyu_mystery;
  }

  touch() {
    this.updatedAt = Date.now();
  }

  // 玩家加入房間 (支援同名斷線重連)
  joinPlayer(rawName) {
    const name = String(rawName || '').trim();
    if (!name) {
      return { ok: false, error: '請輸入你的大名或綽號！' };
    }
    if (name.length > 20) {
      return { ok: false, error: '名字太長啦，請控制在 20 字以內！' };
    }

    const key = name.toLowerCase();
    // 若已存在同名玩家，直接視為重連回原角色
    if (this.players[key]) {
      this.players[key].lastSeen = Date.now();
      this.touch();
      return { ok: true, reconnected: true, player: this.players[key] };
    }

    if (this.phase !== 'lobby') {
      return { ok: false, error: '目前這一局已經開始囉！請等下一局大廳重開，或輸入你原本進房的暱稱重連。' };
    }

    const player = {
      key,
      name,
      joinedAt: Date.now(),
      lastSeen: Date.now(),
      initialFaction: 'good',
      faction: 'good',
      defected: false,
      eliminated: false,
      weaponStep: 0,
      inspectCount: 0,
      actedRound: 0,
      shieldedRound: 0,
      voteTarget: null,
      personalLog: [], // 只有自己看得到的秘密歷史情報
      currentClues: [],
      currentOptions: []
    };

    this.players[key] = player;
    this.touch();
    return { ok: true, reconnected: false, player };
  }

  // 主持人切換劇本 (大廳狀態下)
  selectStory(authKey, storyId) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '僅限主持人密碼可切換劇本！' };
    }
    if (!STORIES[storyId]) {
      return { ok: false, error: '找不到指定的劇本！' };
    }
    if (this.phase !== 'lobby') {
      return { ok: false, error: '請先重置回大廳再切換新劇本！' };
    }
    this.storyId = storyId;
    this.touch();
    return { ok: true, story: this.getStory() };
  }

  // 主持人開始遊戲
  startGame(authKey) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '僅限主持人密碼可開始遊戲！' };
    }
    const playerKeys = Object.keys(this.players);
    if (playerKeys.length < 2) {
      return { ok: false, error: '至少需要 2 位玩家加入大廳才能開局唷！' };
    }

    const story = this.getStory();
    this.phase = 'playing';
    this.round = 1;
    this.puzzleUnlocked = false;
    this.puzzleUnlockedBy = null;
    this.publicFeed = [
      `🎬【開局序幕】主角「${story.protagonist}」號召共 ${playerKeys.length} 位玩家進入《${story.title}》！`
    ];
    this.historyLogs = [`開局人數：${playerKeys.length} 人，劇本：《${story.title}》`];
    this.defectionCount = 0;
    this.inspectUsedCount = 0;
    this.roundDefectedFlag = false;
    this.roundPendingFakes = [];
    this.roundPendingKills = [];
    this.roundPendingInspects = [];
    this.roundVotes = {};
    this.winnerFaction = null;
    this.winnerSummary = '';

    // 動態隨機抽出本局案件真相四要素 (每場答案完全不同)
    const pools = story.casePools || { who: ['神祕客'], when: ['午夜'], where: ['大廳'], what: ['犯案'] };
    const pickRandom = arr => arr[Math.floor(Math.random() * arr.length)];
    this.secretCase = {
      who: pickRandom(pools.who),
      when: pickRandom(pools.when),
      where: pickRandom(pools.where),
      what: pickRandom(pools.what)
    };

    // 彈性分配反派人數
    const total = playerKeys.length;
    const evilCount = total <= 4 ? 1 : total <= 8 ? 2 : total <= 12 ? 3 : 4;
    const shuffled = shuffleArray(playerKeys);

    shuffled.forEach((k, idx) => {
      const p = this.players[k];
      const faction = idx < evilCount ? 'evil' : 'good';
      p.initialFaction = faction;
      p.faction = faction;
      p.defected = false;
      p.eliminated = false;
      p.weaponStep = 0;
      p.inspectCount = 0;
      p.actedRound = 0;
      p.shieldedRound = 0;
      p.voteTarget = null;
      p.personalLog = [];
    });

    this.assignRoundDataForAll();
    this.touch();
    return { ok: true };
  }

  // 依當前回合焦點，動態產生分散式「排除法線索」讓玩家聊天核對
  buildDynamicCluesForRound(story, focusElement) {
    if (!this.secretCase || !story.casePools) return [];
    const labelMap = { who: '誰（嫌疑人）', when: '什麼時候', where: '在什麼地方', what: '做什麼' };
    const targets = focusElement === 'all' ? ['who', 'when', 'where', 'what'] : [focusElement];
    const clues = [];

    targets.forEach(cat => {
      const pool = story.casePools[cat] || [];
      const trueVal = this.secretCase[cat];
      const wrongs = shuffleArray(pool.filter(item => item !== trueVal));
      if (wrongs[0]) {
        clues.push(`${NPCS.luhou.emoji}【${NPCS.luhou.name}】目擊證詞（關於「${labelMap[cat]}」）：「我有不在場證明可以排除【${wrongs[0]}】，絕對不是這個！」`);
      }
      if (wrongs[1]) {
        clues.push(`${NPCS.cow.emoji}【${NPCS.cow.name}】夢話提示（關於「${labelMap[cat]}」）：「呼…剛檢查過線索，也可以排除【${wrongs[1]}】喔…ZZZ」`);
      }
      if (wrongs[2]) {
        clues.push(`${NPCS.dove.emoji}【${NPCS.dove.name}】氣味辨識（關於「${labelMap[cat]}」）：「護身符顯示【${wrongs[2]}】是清白的！剩下沒被排除的那個就是真相！」`);
      }
    });
    return shuffleArray(clues);
  }

  // 為全體玩家派發當前回合情報與選項（含稀有事件機率抽取）
  assignRoundDataForAll() {
    const story = this.getStory();
    const roundCfg = story.rounds.find(r => r.round === this.round);
    if (!roundCfg) return;

    const allPlayers = Object.values(this.players);
    const dynamicPool = this.buildDynamicCluesForRound(story, roundCfg.focusElement || 'who');
    const goodPool = shuffleArray(dynamicPool.length > 0 ? dynamicPool : (roundCfg.goodClues || []));
    const evilPool = shuffleArray(roundCfg.evilClues || []);

    // 山中小屋式現場氛圍線索池（讓每個人拿到不同聊天話題）
    const chatFlavorPool = shuffleArray([
      `${NPCS.luhou.emoji}【${NPCS.luhou.name}】端著酒杯晃過來說：「我剛剛好像看到有人躲在角落偷笑，大家快問問剛剛誰沒講話！」`,
      `${NPCS.cow.emoji}【${NPCS.cow.name}】翻身打呼：「誰身上有牛肉味跟水泥味…喔不，這回合大家討論時記得核對前面拿到的數字順序喔…」`,
      `${NPCS.jerry.emoji}【${NPCS.jerry.name}】拿著酪梨盤：「剛才我經過大門時聽到門鎖『喀』了一聲！這回合共有 ${allPlayers.filter(x => !x.eliminated).length} 人還活著，小心彼此！」`,
      `${NPCS.dove.emoji}【${NPCS.dove.name}】拍翅膀：「氣味護身符感應到場上有人在演戲！建議大家可以輪流報出自己知道的線索來對質！」`,
      `${NPCS.functional.emoji}【${NPCS.functional.name}】把手機螢幕亮給你看一眼又收回去：『目前全場共發生過 ${this.defectionCount} 次跳槽，別輕易相信任何人。』`
    ]);

    let goodIdx = 0;
    let evilIdx = 0;
    let chatIdx = 0;

    allPlayers.forEach(p => {
      if (p.eliminated) {
        p.currentClues = [];
        p.currentOptions = [];
        return;
      }
      const clues = [];
      if (p.pendingInspectResult) {
        clues.push(p.pendingInspectResult);
        p.pendingInspectResult = '';
      }
      if (p.faction === 'good') {
        if (goodPool.length > 0) {
          clues.push(goodPool[goodIdx % goodPool.length]);
          goodIdx++;
        }
      } else {
        // 反派拿反派密報，同時給一條好人線索方便假裝
        if (evilPool.length > 0) {
          clues.push(evilPool[evilIdx % evilPool.length]);
          evilIdx++;
        }
        if (goodPool.length > 0) {
          clues.push(`💡【偽裝參考線索】好人可能會聊到：「${goodPool[goodIdx % goodPool.length]}」`);
        }
      }
      // 幫每個人補上一條專屬聊天觀察情報，讓現場更有話題討論
      if (chatFlavorPool.length > 0) {
        clues.push(chatFlavorPool[chatIdx % chatFlavorPool.length]);
        chatIdx++;
      }

      // 組合本回合選項：基本選項（僅好人可提交破案拼圖、每人限查驗1次）+ 壞人武器籌備/刺殺 + 稀有選項
      const options = (roundCfg.actions || [])
        .filter(opt => {
          if (opt.type === 'unlock' && p.faction !== 'good') return false;
          if (opt.type === 'inspect' && (p.inspectCount || 0) >= 1) return false;
          return true;
        })
        .map(opt => ({ ...opt, isRare: false }));

      // 壞人專屬武器系統：R5~R8 可花 2 回合準備武器；R9~R10 備妥武器後可發動刺殺
      if (p.faction === 'evil' && this.round >= 5 && this.round <= 8 && p.weaponStep < 2) {
        if (p.weaponStep === 0) {
          options.push({
            id: 'evil_prep_weapon_1',
            label: '🗡️【暗中籌備 (1/2)】潛入暗處偷取武器部件',
            type: 'prep_weapon',
            isRare: true,
            desc: '需花費兩回合籌備武器，才能在最後開門階段進行致命刺殺！'
          });
        } else if (p.weaponStep === 1) {
          options.push({
            id: 'evil_prep_weapon_2',
            label: '⚔️【暗中籌備 (2/2)】組裝並磨利致命武器',
            type: 'prep_weapon',
            isRare: true,
            desc: '完成最後一步準備！第 9～10 回合即可解鎖「致命刺殺」能力！'
          });
        }
      } else if (p.faction === 'evil' && this.round >= 9 && p.weaponStep >= 2) {
        options.push({
          id: 'evil_assassinate',
          label: '🩸【致命刺殺】趁開門混亂暗殺一名玩家！（嘗試平衡人數）',
          type: 'assassinate',
          needsTarget: true,
          isRare: true,
          desc: '若目標該回合沒有開啟護盾防禦，將直接被刺殺出局！（武器限用 1 次）'
        });
      }
      (roundCfg.rareActions || []).forEach(rare => {
        const isDefect = ['defect_to_evil', 'defect_to_good', 'defect_toggle'].includes(rare.type);
        if (isDefect && (p.defected || this.defectionCount >= this.getMaxDefectionsAllowed())) {
          return; // 每人限跳1次，且全場達跳槽上限就不再刷出
        }
        if (rare.type === 'inspect' && ((p.inspectCount || 0) >= 1 || this.inspectUsedCount >= this.getMaxInspectsAllowed())) {
          return; // 全場僅限1~2人可使用稀有查驗，達上限就不再刷出
        }
        const factionOk = rare.allowedFaction === 'any' || rare.allowedFaction === p.faction;
        if (factionOk && Math.random() <= (rare.chance || 0.2)) {
          options.push({ ...rare, isRare: true });
        }
      });

      p.currentClues = clues;
      p.currentOptions = options;
      p.personalLog.push(`--- 第 ${this.round} 回合 ---\n${clues.join('\n')}`);
    });
  }

  // 玩家提交行動
  submitAction(rawName, actionId, targetKey = '', inputCode = '') {
    if (this.phase !== 'playing') {
      return { ok: false, error: '目前不在進行回合中！' };
    }
    const key = String(rawName || '').trim().toLowerCase();
    const player = this.players[key];
    if (!player) {
      return { ok: false, error: '找不到你的玩家紀錄，請重新輸入名字加入！' };
    }
    if (player.eliminated) {
      return { ok: false, error: '你已被公投放逐進小黑屋，目前為觀戰模式！' };
    }
    if (player.actedRound >= this.round) {
      return { ok: false, error: '你這一回合已經完成行動囉，請等待其他同學或主持人推進！' };
    }

    const opt = (player.currentOptions || []).find(o => o.id === actionId);
    if (!opt) {
      return { ok: false, error: '無效的行動選項！' };
    }

    const story = this.getStory();
    let feedback = '';

    // 處理各類型行動
    switch (opt.type) {
      case 'clue': {
        const counts = this.getCurrentFactionCounts();
        const bonusPool = [
          `${NPCS.luhou.emoji}【${NPCS.luhou.name}】悄悄拉住你：「別跟別人說，我用酒杯反光數了一下，目前暗處潛伏著 ${counts.evil} 位敵對陣營的人！」`,
          `${NPCS.cow.emoji}【${NPCS.cow.name}】夢囈：「呼…密碼有好幾段，第 1 回合一定拼不出來，耐心等到第 5～6 回合集齊大家的線索再說…ZZZ」`,
          `${NPCS.jerry.emoji}【${NPCS.jerry.name}】：「剛才我聞到有人身上有神祕氣味，大家討論時記得互相查驗身分確認立場！」`,
          `${NPCS.dove.emoji}【${NPCS.dove.name}】：「氣味護身符感應報告：這場遊戲開局至今，全場一共發生過 ${this.defectionCount} 次【陣營跳槽】！」`,
          `${NPCS.functional.emoji}【${NPCS.functional.name}】依然已讀不回你的問題，只在狀態欄留下一個「🔒 需要集齊多段碎片才能解開」的提示。`
        ];
        const picked = bonusPool[Math.floor(Math.random() * bonusPool.length)];
        feedback = `🔎 搜查成功！獲得額外私密情報：\n${picked}`;
        break;
      }

      case 'shield': {
        player.shieldedRound = this.round;
        feedback = `🕊️ 已啟動「氣味護身符庇護」！本回合任何查驗都無法看穿你的真實陣營。`;
        break;
      }

      case 'inspect': {
        if ((player.inspectCount || 0) >= 1 || this.inspectUsedCount >= this.getMaxInspectsAllowed()) {
          return { ok: false, error: '本局稀有查驗名額已達上限或你已使用過囉！' };
        }
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要查驗的對象！' };
        if (target.key === player.key) return { ok: false, error: '不用查自己啦！請選其他玩家！' };
        player.inspectCount = (player.inspectCount || 0) + 1;
        this.inspectUsedCount = (this.inspectUsedCount || 0) + 1;
        this.roundPendingInspects.push({ inspector: player.key, target: target.key });
        feedback = `🔍 你已鎖定秘密查驗「${target.name}」！為公平防護身符時間差，結果將於本回合結算時送入你的下一回合秘密情報與筆記本！（本局唯一 1 次查驗已消耗）`;
        break;
      }

      case 'plant_fake': {
        let fakeText = opt.fakeText || '';
        if (!fakeText && opt.fakeCategory && this.secretCase) {
          const catMap = { who: '誰（嫌疑人）', when: '時間', where: '地點', what: '犯案手法' };
          const trueVal = this.secretCase[opt.fakeCategory];
          const pool = (story.casePools && story.casePools[opt.fakeCategory]) || [];
          const pickFake = pool[Math.floor(Math.random() * pool.length)] || trueVal;
          fakeText = `📢【神祕目擊紙條】有人作證關於「${catMap[opt.fakeCategory]}」可以確定排除【${pickFake}】！`;
        }
        this.roundPendingFakes.push(fakeText || `📢【神祕紙條】現場證詞出現嚴重矛盾！`);
        feedback = `💣 你已悄悄將假排除情報塞進了本回合公共情報板，等結算時大家就會看到了！`;
        this.historyLogs.push(`[R${this.round}] ${player.name} 投放了假情報`);
        break;
      }

      case 'defect_to_evil':
      case 'defect_to_good':
      case 'defect_toggle': {
        if (player.defected || this.defectionCount >= this.getMaxDefectionsAllowed()) {
          feedback = `🎭 你試圖改變立場，但命運已鎖定，本局無法再次跳槽！`;
          break;
        }
        const prev = player.faction;
        let next = prev;
        if (opt.type === 'defect_to_evil') next = 'evil';
        else if (opt.type === 'defect_to_good') next = 'good';
        else next = prev === 'good' ? 'evil' : 'good';

        if (next !== prev) {
          player.faction = next;
          player.defected = true;
          this.defectionCount++;
          this.roundDefectedFlag = true;
          const newFaction = story.factions[next];
          feedback = `🎭【秘密跳槽成功！】你已悄悄加入 ${newFaction.emoji} ${newFaction.name}！你的手機畫面與隊友視野已即時切換，全場沒人知道是你！`;
          this.historyLogs.push(`[R${this.round}] ⚡ ${player.name} 秘密跳槽：${story.factions[prev].name} ➔ ${newFaction.name}`);
        } else {
          feedback = `🎭 你維持了現有陣營立場。`;
        }
        break;
      }

      case 'unlock': {
        if (player.faction !== 'good') {
          return { ok: false, error: '只有正義陣營的玩家可以提交真相拼圖結案唷！' };
        }
        const guess = (inputCode && typeof inputCode === 'object') ? inputCode : null;
        if (!guess || !guess.who || !guess.when || !guess.where || !guess.what) {
          return { ok: false, error: '請完整選擇「誰 / 什麼時候 / 在什麼地方 / 做什麼」四項拼圖！' };
        }
        const sc = this.secretCase;
        const matches = ['who', 'when', 'where', 'what'].filter(k => guess[k] === sc[k]).length;
        if (matches === 4) {
          if (!this.puzzleUnlocked) {
            this.puzzleUnlocked = true;
            this.puzzleUnlockedBy = player.name;
            this.publicFeed.push(`🔓【破案成功！】有偵探完整拼出了案件真相：【${sc.who}】在【${sc.when}】於【${sc.where}】【${sc.what}】！！`);
            this.historyLogs.push(`[R${this.round}] 🔓 ${player.name} 成功拼出完整四要素真相破案！`);
          }
          feedback = `🎉 完全正確（4/4 吻合）！你成功還原了整起事件的真相！`;
        } else {
          this.publicFeed.push(`❌ 有人嘗試提交結案報告但推理不完全正確…（看來討論還需要再仔細一點！）`);
          feedback = `❌ 拼圖還不完全正確（僅有部分項目吻合）！請再跟大家核對排除線索！`;
        }
        break;
      }

      case 'vote': {
        if (targetKey === '__ABSTAIN__') {
          player.voteTarget = null;
          this.roundVotes[player.key] = '__ABSTAIN__';
          feedback = `🙅 你在本輪公投選擇了「棄票」，不投給任何人！`;
          this.historyLogs.push(`[R${this.round}] 🙅 ${player.name} 選擇棄票`);
          break;
        }
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要投票指認的對象！' };
        if (target.eliminated) return { ok: false, error: '該玩家已經被關進小黑屋了，請改投其他人！' };
        player.voteTarget = target.key;
        this.roundVotes[player.key] = target.key;
        feedback = `⚖️ 你已秘密投票處決「${target.name}」！`;
        this.historyLogs.push(`[R${this.round}] ⚖️ ${player.name} 投票處決 ${target.name}`);
        break;
      }

      case 'prep_weapon': {
        if (player.faction !== 'evil') {
          return { ok: false, error: '僅限反派可籌備暗殺武器！' };
        }
        player.weaponStep = Math.min(2, (player.weaponStep || 0) + 1);
        feedback = player.weaponStep >= 2
          ? '⚔️【武器就緒！】你已徹底磨利武器，第 9～10 回合即可發動致命刺殺！'
          : '🗡️【進度 1/2】你已悄悄取得武器部件，還需再花 1 回合組裝完成！';
        this.historyLogs.push(`[R${this.round}] 🗡️ ${player.name} 暗中籌備武器（進度 ${player.weaponStep}/2）`);
        break;
      }

      case 'assassinate': {
        if (player.faction !== 'evil' || (player.weaponStep || 0) < 2) {
          return { ok: false, error: '你尚未備妥暗殺武器！' };
        }
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要刺殺的目標！' };
        if (target.key === player.key) return { ok: false, error: '不能刺殺自己！' };
        if (target.eliminated) return { ok: false, error: '該玩家已經出局了，請改選其他人！' };
        player.weaponStep = 0; // 消耗武器
        this.roundPendingKills.push({ killer: player.key, target: target.key });
        feedback = `🩸 你已悄悄朝「${target.name}」發動暗殺！結果將於本回合結算時揭曉…`;
        break;
      }

      default: {
        feedback = `🍵 你冷靜地觀察了大家一輪，等待下一回合展開。`;
        break;
      }
    }

    player.actedRound = this.round;
    player.personalLog.push(`✅ 行動結果：${feedback}`);
    this.touch();
    return { ok: true, feedback };
  }

  // 主持人推進下一回合 / 結算結局
  nextRound(authKey) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '僅限主持人密碼可推進回合！' };
    }
    if (this.phase !== 'playing') {
      return { ok: false, error: '遊戲尚未開始或已經結束！' };
    }

    const story = this.getStory();

    // 結算剛剛這回合的公共事件
    if (this.roundPendingFakes.length > 0) {
      this.roundPendingFakes.forEach(txt => this.publicFeed.push(txt));
      this.roundPendingFakes = [];
    }
    if (this.roundDefectedFlag) {
      this.publicFeed.push(`⚠️【系統異象警報】第 ${this.round} 回合暗處似乎有人悄悄發生了「陣營跳槽」…但系統無法辨識是誰！`);
      this.roundDefectedFlag = false;
    }

    // 結算本回合查驗結果（與護盾統一對決，徹底消除先按後按手速誤差）
    if (this.roundPendingInspects && this.roundPendingInspects.length > 0) {
      this.roundPendingInspects.forEach(({ inspector, target }) => {
        const inspPlayer = this.players[inspector];
        const targetPlayer = this.players[target];
        if (!inspPlayer || !targetPlayer) return;
        let msg = '';
        if (targetPlayer.shieldedRound === this.round) {
          msg = `🛡️【第 ${this.round} 回合查驗結果】你試圖查驗「${targetPlayer.name}」，但他身上的氣味護身符擋住了視線，查驗無效！`;
          this.historyLogs.push(`[R${this.round}] 🛡️ ${inspPlayer.name} 查驗 ${targetPlayer.name} 被護身符擋下`);
        } else {
          const fInfo = story.factions[targetPlayer.faction];
          msg = `🔍【第 ${this.round} 回合秘密查驗結果】「${targetPlayer.name}」目前屬於：${fInfo.emoji} ${fInfo.name}！`;
          this.historyLogs.push(`[R${this.round}] 🔍 ${inspPlayer.name} 查驗了 ${targetPlayer.name}（結果：${fInfo.name}）`);
        }
        inspPlayer.pendingInspectResult = msg;
        inspPlayer.personalLog.push(msg);
      });
      this.roundPendingInspects = [];
    }

    // 結算本回合致命刺殺（與護盾防禦統一對決，完全公平不拚手速）
    if (this.roundPendingKills && this.roundPendingKills.length > 0) {
      this.roundPendingKills.forEach(({ killer, target }) => {
        const victim = this.players[target];
        const killerPlayer = this.players[killer];
        if (!victim || victim.eliminated) return;
        if (victim.shieldedRound === this.round) {
          this.publicFeed.push(`🛡️【暗夜交鋒】有人在混亂中試圖暗殺「${victim.name}」，但被他身上的護身符／防禦護盾當場擋下了！`);
          this.historyLogs.push(`[R${this.round}] 🛡️ ${killerPlayer ? killerPlayer.name : '?'} 刺殺 ${victim.name} 失敗（被護盾擋下）`);
        } else {
          victim.eliminated = true;
          this.publicFeed.push(`🩸【致命暗殺警報】趁著門鎖開啟的混亂，「${victim.name}」在暗處遭到刺殺出局（關進小黑屋）！`);
          this.historyLogs.push(`[R${this.round}] 🩸 ${killerPlayer ? killerPlayer.name : '?'} 成功刺殺 ${victim.name}`);
        }
      });
      this.roundPendingKills = [];
    }

    // 結算本回合公投處決票
    const voteEntries = Object.values(this.roundVotes || {});
    if (voteEntries.length > 0) {
      const tally = {};
      voteEntries.forEach(tKey => {
        tally[tKey] = (tally[tKey] || 0) + 1;
      });
      let maxV = 0;
      let leaders = [];
      Object.entries(tally).forEach(([k, cnt]) => {
        if (cnt > maxV) {
          maxV = cnt;
          leaders = [k];
        } else if (cnt === maxV) {
          leaders.push(k);
        }
      });

      if (leaders.length === 1 && leaders[0] !== '__ABSTAIN__' && this.players[leaders[0]]) {
        const victim = this.players[leaders[0]];
        victim.eliminated = true;
        this.publicFeed.push(`⚖️【第 ${this.round} 回合公投處決】全場以 ${maxV} 票決定將「${victim.name}」關進小黑屋（出局觀戰）！真實身分將於大結局揭曉！`);
        this.historyLogs.push(`[R${this.round}] ⚖️ ${victim.name} 獲得 ${maxV} 票被放逐進小黑屋`);
      } else if (leaders.includes('__ABSTAIN__')) {
        this.publicFeed.push(`⚖️【第 ${this.round} 回合公投結果】本輪「棄票」票數最多或平手（${maxV} 票），無人被關進小黑屋！`);
      } else {
        this.publicFeed.push(`⚖️【第 ${this.round} 回合公投結果】最高票平手，本輪無人被關進小黑屋！`);
      }
      this.roundVotes = {};
    }

    // 檢查存活人數是否已觸發提早勝負判定 (反派全滅 或 反派人數 >= 好人人數)
    const alivePlayers = Object.values(this.players).filter(p => !p.eliminated);
    const aliveGood = alivePlayers.filter(p => p.faction === 'good').length;
    const aliveEvil = alivePlayers.filter(p => p.faction === 'evil').length;

    if (aliveEvil === 0) {
      this.finishGame('good', `${story.factions.good.emoji}【${story.factions.good.name} 提前大獲全勝！】所有潛伏反派皆已被淘汰出局，「${story.protagonist}」守護了全場！`);
      return { ok: true, ended: true };
    }
    if (aliveEvil >= aliveGood) {
      this.finishGame('evil', `${story.factions.evil.emoji}【${story.factions.evil.name} 提前獲勝！】好人減員過多（存活 ${aliveGood} vs 反派 ${aliveEvil}），反派已掌控全場！`);
      return { ok: true, ended: true };
    }

    if (this.round < story.maxRounds) {
      this.round++;
      this.publicFeed.push(`🔔 進入第 ${this.round} 回合！所有存活玩家已收到新的私密情報。`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round };
    }

    // 進入最終結局結算
    this.finishGame();
    return { ok: true, ended: true };
  }

  finishGame(forcedWinner = null, forcedSummary = '') {
    const story = this.getStory();
    this.phase = 'ended';

    if (forcedWinner) {
      this.winnerFaction = forcedWinner;
      this.winnerSummary = forcedSummary;
      this.publicFeed.push(`🏆 ${this.winnerSummary}`);
      this.touch();
      return;
    }

    // 統計投票結果
    const voteCounts = {};
    Object.values(this.players).forEach(p => {
      if (p.voteTarget && this.players[p.voteTarget]) {
        voteCounts[p.voteTarget] = (voteCounts[p.voteTarget] || 0) + 1;
      }
    });

    let topVotedKey = null;
    let topVotes = 0;
    Object.entries(voteCounts).forEach(([k, cnt]) => {
      if (cnt > topVotes) {
        topVotes = cnt;
        topVotedKey = k;
      }
    });

    const caughtEvil = topVotedKey && this.players[topVotedKey].faction === 'evil';

    // 好人獲勝條件：成功解鎖密碼 OR 成功投出一名現任反派
    if (this.puzzleUnlocked || caughtEvil) {
      this.winnerFaction = 'good';
      const reasons = [];
      if (this.puzzleUnlocked) reasons.push(`成功解開密碼鎖（由 ${this.puzzleUnlockedBy} 破解）`);
      if (caughtEvil) reasons.push(`精準揪出並投中了「${this.players[topVotedKey].name}」`);
      this.winnerSummary = `${story.factions.good.emoji}【${story.factions.good.name} 獲勝！】「${story.protagonist}」帶領大家${reasons.join('，並')}！`;
    } else {
      this.winnerFaction = 'evil';
      const votedInfo = topVotedKey ? `好人誤投了「${this.players[topVotedKey].name}」` : '無人被成功指認';
      this.winnerSummary = `${story.factions.evil.emoji}【${story.factions.evil.name} 獲勝！】密碼鎖未被解開且${votedInfo}，全場陷入反派的計謀之中！`;
    }

    this.publicFeed.push(`🏆 ${this.winnerSummary}`);
    this.touch();
  }

  getCurrentFactionCounts() {
    let good = 0;
    let evil = 0;
    Object.values(this.players).forEach(p => {
      if (p.faction === 'good') good++;
      else evil++;
    });
    return { good, evil };
  }

  // 全場最多允許跳槽次數（5人以下最多1次，6人以上最多2次）
  getMaxDefectionsAllowed() {
    return Object.keys(this.players).length <= 5 ? 1 : 2;
  }

  // 全場最多允許稀有查驗次數（5人以下最多1人，6人以上最多2人）
  getMaxInspectsAllowed() {
    return Object.keys(this.players).length <= 5 ? 1 : 2;
  }

  // 取得單一玩家的即時狀態（嚴格保護其他人隱私 & 故事 2 隱藏內鬼）
  getPlayerState(rawName) {
    const story = this.getStory();
    const key = String(rawName || '').trim().toLowerCase();
    const player = this.players[key] || null;
    const allPlayerNames = Object.values(this.players).map(p => ({
      key: p.key,
      name: p.name,
      eliminated: !!p.eliminated,
      acted: this.phase === 'playing' && !p.eliminated && p.actedRound >= this.round
    }));

    const base = {
      phase: this.phase,
      updatedAt: this.updatedAt,
      round: this.round,
      maxRounds: story.maxRounds,
      puzzleUnlocked: this.puzzleUnlocked,
      story: {
        id: story.id,
        title: story.title,
        badge: story.badge,
        emoji: story.emoji,
        protagonist: story.protagonist,
        intro: story.intro,
        puzzleHintTitle: story.puzzleHintTitle,
        casePools: story.casePools
      },
      playerCount: allPlayerNames.length,
      playersList: allPlayerNames,
      publicFeed: this.publicFeed
    };

    if (!player) {
      return { ...base, joined: false };
    }

    const roundCfg = story.rounds.find(r => r.round === this.round) || null;

    // 判斷是否要對好人隱藏內鬼存在（故事 2 第 1 回合）
    const hideTraitorUI =
      story.hideTraitorFromGood &&
      player.faction === 'good' &&
      this.phase === 'playing' &&
      this.round <= 1;

    // 類似《山中小屋》孤立潛伏：反派彼此開局不知道隊友是誰，需靠查驗或討論認親！
    const teammates = [];

    const factionInfo = story.factions[player.faction];

    const state = {
      ...base,
      joined: true,
      me: {
        name: player.name,
        key: player.key,
        eliminated: !!player.eliminated,
        actedThisRound: player.actedRound >= this.round,
        defected: player.defected,
        factionKey: hideTraitorUI ? 'coop' : player.faction,
        factionName: factionInfo.name,
        factionEmoji: factionInfo.emoji,
        factionColor: factionInfo.color,
        factionGoal: factionInfo.goal,
        teammates,
        currentClues: player.currentClues,
        currentOptions: player.currentOptions,
        personalLog: player.personalLog
      },
      roundInfo: roundCfg
        ? {
            round: roundCfg.round,
            title: roundCfg.title,
            publicBrief: roundCfg.publicBrief
          }
        : null
    };

    // 若遊戲已結束，公開所有真相與誰跳槽了！
    if (this.phase === 'ended') {
      const sc = this.secretCase;
      const secretCaseText = sc ? `【${sc.who}】在【${sc.when}】於【${sc.where}】【${sc.what}】` : '';
      state.ending = {
        winnerFaction: this.winnerFaction,
        winnerSummary: this.winnerSummary,
        puzzleAnswer: secretCaseText,
        defectionCount: this.defectionCount,
        revealPlayers: Object.values(this.players).map(p => ({
          name: p.name,
          initialFaction: story.factions[p.initialFaction].emoji + ' ' + story.factions[p.initialFaction].name,
          finalFaction: story.factions[p.faction].emoji + ' ' + story.factions[p.faction].name,
          defected: p.defected
        })),
        historyLogs: this.historyLogs
      };
    }

    return state;
  }

  // 主持人上帝視角狀態
  getAdminState(authKey) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '主持人密碼錯誤！' };
    }
    const story = this.getStory();
    return {
      ok: true,
      phase: this.phase,
      storyId: this.storyId,
      stories: Object.values(STORIES).map(s => ({
        id: s.id,
        title: s.title,
        badge: s.badge,
        emoji: s.emoji
      })),
      round: this.round,
      maxRounds: story.maxRounds,
      puzzleUnlocked: this.puzzleUnlocked,
      puzzleAnswer: this.secretCase ? `${this.secretCase.who} / ${this.secretCase.when} / ${this.secretCase.where} / ${this.secretCase.what}` : '尚未開局',
      defectionCount: this.defectionCount,
      players: Object.values(this.players).map(p => ({
        name: p.name,
        initialFaction: story.factions[p.initialFaction].emoji + ' ' + story.factions[p.initialFaction].name,
        currentFaction: story.factions[p.faction].emoji + ' ' + story.factions[p.faction].name,
        defected: p.defected,
        eliminated: !!p.eliminated,
        actedThisRound: this.phase === 'playing' && !p.eliminated && p.actedRound >= this.round
      })),
      publicFeed: this.publicFeed,
      historyLogs: this.historyLogs,
      winnerSummary: this.winnerSummary
    };
  }
}

module.exports = new GameEngine();
