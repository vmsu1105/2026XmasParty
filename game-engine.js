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
    this.roundDefectedFlag = false;
    this.roundPendingFakes = [];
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
    this.roundDefectedFlag = false;
    this.roundPendingFakes = [];
    this.winnerFaction = null;
    this.winnerSummary = '';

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
      p.actedRound = 0;
      p.shieldedRound = 0;
      p.voteTarget = null;
      p.personalLog = [];
    });

    this.assignRoundDataForAll();
    this.touch();
    return { ok: true };
  }

  // 為全體玩家派發當前回合情報與選項（含稀有事件機率抽取）
  assignRoundDataForAll() {
    const story = this.getStory();
    const roundCfg = story.rounds.find(r => r.round === this.round);
    if (!roundCfg) return;

    const allPlayers = Object.values(this.players);
    const goodPool = shuffleArray(roundCfg.goodClues || []);
    const evilPool = shuffleArray(roundCfg.evilClues || []);

    let goodIdx = 0;
    let evilIdx = 0;

    allPlayers.forEach(p => {
      const clues = [];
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

      // 組合本回合選項：基本選項 + 依機率出現的稀有/隱藏選項
      const options = [...(roundCfg.actions || [])].map(opt => ({ ...opt, isRare: false }));
      (roundCfg.rareActions || []).forEach(rare => {
        const isDefect = ['defect_to_evil', 'defect_to_good', 'defect_toggle'].includes(rare.type);
        if (isDefect && (p.defected || this.defectionCount >= this.getMaxDefectionsAllowed())) {
          return; // 每人限跳1次，且全場達跳槽上限就不再刷出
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
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要查驗的對象！' };
        if (target.key === player.key) return { ok: false, error: '不用查自己啦！請選其他玩家！' };
        if (target.shieldedRound === this.round) {
          feedback = `🛡️ 你試圖查驗「${target.name}」，但他身上散發幼鴿氣味護身符的強光，查驗無效！`;
        } else {
          const fInfo = story.factions[target.faction];
          feedback = `🔍【秘密查驗結果】「${target.name}」目前屬於：${fInfo.emoji} ${fInfo.name}！`;
          this.historyLogs.push(`[R${this.round}] ${player.name} 查驗了 ${target.name}（結果：${fInfo.name}）`);
        }
        break;
      }

      case 'plant_fake': {
        const fakeText = opt.fakeText || `📢【神祕紙條】似乎有人看到密碼根本不是大家想的那樣…`;
        this.roundPendingFakes.push(fakeText);
        feedback = `💣 你已悄悄將假情報塞進了本回合公共情報板，等結算時大家就會看到了！`;
        this.historyLogs.push(`[R${this.round}] ${player.name} 投放了假情報：「${fakeText}」`);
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
        const cleanCode = String(inputCode || '').trim();
        if (!cleanCode) return { ok: false, error: '請輸入密碼再送出！' };
        if (cleanCode === story.puzzleAnswer) {
          if (!this.puzzleUnlocked) {
            this.puzzleUnlocked = true;
            this.puzzleUnlockedBy = player.name;
            this.publicFeed.push(`🔓【重大突破！】有人成功輸入正確密碼【${cleanCode}】解開了「${story.puzzleHintTitle}」！！`);
            this.historyLogs.push(`[R${this.round}] 🔓 ${player.name} 輸入正確密碼 ${cleanCode} 成功解鎖！`);
          }
          feedback = `🎉 喀噠一聲！密碼【${cleanCode}】完全正確！密室鎖已被成功解開！`;
        } else {
          this.publicFeed.push(`❌ 有人嘗試輸入密碼但觸發了錯誤警報…（看來線索還不夠齊全）`);
          feedback = `❌ 密碼【${cleanCode}】錯誤！請再核對大家手上的 NPC 線索！`;
        }
        break;
      }

      case 'vote': {
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要投票指認的對象！' };
        player.voteTarget = target.key;
        feedback = `👉 你已秘密投票指認「${target.name}」為可疑對象！`;
        this.historyLogs.push(`[R${this.round}] 👉 ${player.name} 投票指認了 ${target.name}`);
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

    if (this.round < story.maxRounds) {
      this.round++;
      this.publicFeed.push(`🔔 進入第 ${this.round} 回合！所有玩家已收到新的私密情報。`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round };
    }

    // 進入最終結局結算
    this.finishGame();
    return { ok: true, ended: true };
  }

  finishGame() {
    const story = this.getStory();
    this.phase = 'ended';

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

  // 取得單一玩家的即時狀態（嚴格保護其他人隱私 & 故事 2 隱藏內鬼）
  getPlayerState(rawName) {
    const story = this.getStory();
    const key = String(rawName || '').trim().toLowerCase();
    const player = this.players[key] || null;
    const allPlayerNames = Object.values(this.players).map(p => ({
      key: p.key,
      name: p.name,
      acted: this.phase === 'playing' && p.actedRound >= this.round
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
        puzzleHintTitle: story.puzzleHintTitle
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

    // 只有反派互相看得到隊友名單
    const teammates =
      player.faction === 'evil'
        ? Object.values(this.players)
            .filter(p => p.faction === 'evil' && p.key !== player.key)
            .map(p => p.name)
        : [];

    const factionInfo = story.factions[player.faction];

    const state = {
      ...base,
      joined: true,
      me: {
        name: player.name,
        key: player.key,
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
      state.ending = {
        winnerFaction: this.winnerFaction,
        winnerSummary: this.winnerSummary,
        puzzleAnswer: story.puzzleAnswer,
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
      puzzleAnswer: story.puzzleAnswer,
      defectionCount: this.defectionCount,
      players: Object.values(this.players).map(p => ({
        name: p.name,
        initialFaction: story.factions[p.initialFaction].emoji + ' ' + story.factions[p.initialFaction].name,
        currentFaction: story.factions[p.faction].emoji + ' ' + story.factions[p.faction].name,
        defected: p.defected,
        actedThisRound: this.phase === 'playing' && p.actedRound >= this.round
      })),
      publicFeed: this.publicFeed,
      historyLogs: this.historyLogs,
      winnerSummary: this.winnerSummary
    };
  }
}

module.exports = new GameEngine();
