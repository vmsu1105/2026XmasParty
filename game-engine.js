// ========================================================
// 2026 聖誕火鍋派對 - 同步密室劇本殺 核心遊戲引擎
// ========================================================
const { NPCS, STORIES } = require('./game-stories');

const ADMIN_KEYS = ['1234'];

const WORLD_EVENTS = [
  { id: 'classic', name: '👑 經典標準局', desc: '標準平衡規則，考驗最純粹的邏輯推理與演技！' },
  { id: 'double_defect', name: '🎭 暗影狂歡夜', desc: '本局全場最大跳槽名額額外 +1，隨時提防身邊戰友倒戈！' },
  { id: 'extra_inspect', name: '🔍 真實之眼覺醒夜', desc: '本局全場稀有查驗名額額外 +1，更多真相可能被看穿！' },
  { id: 'tipsy_night', name: '🍶 鹿厚厚微醺之夜', desc: '鹿厚厚喝醉了，大家討論線索時請特別留意細節！' }
];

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
    if (!this.difficulty) this.difficulty = 'normal';
    this.customMaxRounds = null;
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
    this.roundPendingClues = [];
    this.roundPendingCorruptions = {};
    this.roundPendingPeeks = [];
    this.roundGroupCorruptCount = 0;
    this.roundPendingScams = [];
    this.scamPhase = 'call';
    this.roundScamAnswers = {};
    this.roundScamPasses = {};
    this.roundPendingAB = {};
    this.lastMinorityStats = null;
    this.lastABStats = null;
    this.raidTeamBonus = 0;
    this.dragonHp = 100;
    this.raidOmenCount = 0;
    this.raidLuckBonus = 0;
    this.roundRaidSabotage = 0;
    this.roundRaidVotes = {};
    this.roundRaidFinale = {};
    this.roundRaidBlessings = {};
    this.roundRaidEvent = null;
    this.roundVotes = {};
    this.revealedTruthKeys = [];
    this.worldEvent = WORLD_EVENTS[0];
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
      ghostVoteUsed: false,
      minorityChoice: null,
      minorityShieldUsed: false,
      scamScore: 100,
      scamCard: null,
      abWins: 0,
      abChoice: null,
      abDoubleUsed: false,
      abDoubleActive: false,
      minorityBluffUsed: false,
      scamTraceUsed: false,
      lastScamSummary: '',
      lastScamTarget: null,
      abPeekUsed: false,
      lastAbChoice: null,
      raidPower: 2,
      secretMission: null,
      stunnedUntilRound: 0,
      assassinKills: 0,
      raidItems: [],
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
    this.customMaxRounds = null;
    this.touch();
    return { ok: true, story: this.getStory() };
  }

  // 取得目前劇本實際總回合數
  getEffectiveMaxRounds(story) {
    if ((story.mode === 'minority_3' || story.mode === 'apple_banana') && this.customMaxRounds) {
      return this.customMaxRounds;
    }
    return story.maxRounds;
  }

  // 主持人自訂回合數 (僅大廳且適用 3陣營少數決 / 蘋果香蕉)
  setMaxRounds(authKey, maxRounds) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '僅限主持人密碼可設定回合數！' };
    }
    if (this.phase !== 'lobby') {
      return { ok: false, error: '請先重置回大廳再設定回合數！' };
    }
    const story = this.getStory();
    if (story.mode !== 'minority_3' && story.mode !== 'apple_banana') {
      return { ok: false, error: '僅「蘋果 vs 香蕉」與「聖誕少數決」支援自訂回合數！' };
    }
    const n = Math.max(3, Math.min(12, parseInt(maxRounds, 10) || story.maxRounds));
    this.customMaxRounds = n;
    this.touch();
    return { ok: true, maxRounds: n };
  }

  // 主持人切換難度 (大廳狀態下: 'normal' | 'hard')
  setDifficulty(authKey, difficulty) {
    if (!ADMIN_KEYS.includes(authKey)) {
      return { ok: false, error: '僅限主持人密碼可切換難度！' };
    }
    if (this.phase !== 'lobby') {
      return { ok: false, error: '請先重置回大廳再切換難度！' };
    }
    this.difficulty = difficulty === 'hard' ? 'hard' : 'normal';
    this.touch();
    return { ok: true, difficulty: this.difficulty };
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
    this.roundPendingClues = [];
    this.roundPendingCorruptions = {};
    this.roundPendingPeeks = [];
    this.roundGroupCorruptCount = 0;
    this.roundPendingScams = [];
    this.scamPhase = 'call';
    this.roundScamAnswers = {};
    this.roundScamPasses = {};
    this.roundPendingAB = {};
    this.lastMinorityStats = null;
    this.lastABStats = null;
    this.raidTeamBonus = 0;
    this.dragonHp = 100;
    this.raidOmenCount = 0;
    this.raidLuckBonus = 0;
    this.roundRaidSabotage = 0;
    this.roundRaidVotes = {};
    this.roundRaidFinale = {};
    this.roundRaidBlessings = {};
    this.roundRaidEvent = null;
    this.roundVotes = {};
    this.revealedTruthKeys = [];
    this.winnerFaction = null;
    this.winnerSummary = '';

    if (story.mode === 'minority_3') {
      this.worldEvent = { id: 'minority_3', name: '⚖️ 3陣營少數決', desc: '最終站進人數最少（≥1人）的陣營即可全體獲勝！' };
      this.secretCase = null;
      this.roundPendingScams = [];
      this.roundPendingAB = {};
      this.publicFeed.push(`🎲【本局模式：${this.worldEvent.name}】${this.worldEvent.desc}`);
      playerKeys.forEach(k => {
        const p = this.players[k];
        p.initialFaction = 'good';
        p.faction = 'good';
        p.defected = false;
        p.eliminated = false;
        p.ghostVoteUsed = false;
        p.minorityChoice = null;
        p.minorityShieldUsed = false;
        p.scamScore = 100;
        p.scamCard = null;
        p.lastScamTarget = null;
        p.lastScamSummary = '';
        p.scamTraceUsed = false;
        p.abWins = 0;
        p.abChoice = null;
        p.abDoubleUsed = false;
        p.abDoubleActive = false;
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

    if (story.mode === 'trpg_raid') {
      this.worldEvent = { id: 'trpg_raid', name: '🐉 山中小屋：12回合荒野屠龍冒險', desc: '分路打怪提升裝備與勝率！小心低機率暗殺者會在「剛好 2 人出任務」時殺掉同伴，殺滿 2 人且活到最後即可獲勝（可與屠龍者同贏）！' };
      this.secretCase = null;
      this.raidTeamBonus = 0;
      this.dragonHp = 100;
      this.raidOmenCount = 0;
      this.raidLuckBonus = 0;
      this.roundRaidSabotage = 0;
      this.roundRaidVotes = {};
      this.roundRaidFinale = {};
      this.roundRaidBlessings = {};
      this.roundRaidEvent = null;
      this.publicFeed.push(`🎲【本局模式：${this.worldEvent.name}】${this.worldEvent.desc}`);

      const hasSecretTraitor = playerKeys.length >= 3 && Math.random() < 0.10;
      const traitorKey = hasSecretTraitor ? playerKeys[Math.floor(Math.random() * playerKeys.length)] : null;

      playerKeys.forEach(k => {
        const p = this.players[k];
        const isTraitor = k === traitorKey;
        p.initialFaction = isTraitor ? 'evil' : 'good';
        p.faction = p.initialFaction;
        p.defected = false;
        p.eliminated = false;
        p.ghostVoteUsed = false;
        p.minorityChoice = null;
        p.minorityShieldUsed = false;
        p.scamScore = 100;
        p.scamCard = null;
        p.lastScamTarget = null;
        p.lastScamSummary = '';
        p.scamTraceUsed = false;
        p.abWins = 0;
        p.abChoice = null;
        p.abDoubleUsed = false;
        p.abDoubleActive = false;
        p.raidPower = 2;
        p.secretMission = isTraitor ? 'assassin' : null;
        p.stunnedUntilRound = 0;
        p.assassinKills = 0;
        p.raidItems = [];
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

    if (story.mode === 'scam_line') {
      this.worldEvent = { id: 'scam_line', name: '📞 詐騙熱線 Scam Line', desc: '每人起始 100 分！每回合先抽牌撥電話，接著看來電顯示決定「接聽」或「拒接」，6 回合後最高分獲勝！' };
      this.secretCase = null;
      this.roundPendingScams = [];
      this.scamPhase = 'call';
      this.roundScamAnswers = {};
      this.roundScamPasses = {};
      this.roundPendingAB = {};
      this.publicFeed.push(`🎲【本局模式：${this.worldEvent.name}】${this.worldEvent.desc}`);
      playerKeys.forEach(k => {
        const p = this.players[k];
        p.initialFaction = 'good';
        p.faction = 'good';
        p.defected = false;
        p.eliminated = false;
        p.ghostVoteUsed = false;
        p.minorityChoice = null;
        p.minorityShieldUsed = false;
        p.scamScore = 100;
        p.scamCard = null;
        p.lastScamTarget = null;
        p.lastScamSummary = '';
        p.scamTraceUsed = false;
        p.abWins = 0;
        p.abChoice = null;
        p.abDoubleUsed = false;
        p.abDoubleActive = false;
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

    if (story.mode === 'apple_banana') {
      this.worldEvent = { id: 'apple_banana', name: '🔪🕵️ 開膛手 vs 警長少數派', desc: '每回合秘密站邊「開膛手」或「警長」，人數嚴格較少的一方全體 +1 勝場！R3 起可用一次雙倍押注！' };
      this.secretCase = null;
      this.roundPendingScams = [];
      this.roundPendingAB = {};
      this.publicFeed.push(`🎲【本局模式：${this.worldEvent.name}】${this.worldEvent.desc}`);
      playerKeys.forEach(k => {
        const p = this.players[k];
        p.initialFaction = 'good';
        p.faction = 'good';
        p.defected = false;
        p.eliminated = false;
        p.ghostVoteUsed = false;
        p.minorityChoice = null;
        p.minorityShieldUsed = false;
        p.scamScore = 100;
        p.scamCard = null;
        p.lastScamTarget = null;
        p.lastScamSummary = '';
        p.scamTraceUsed = false;
        p.abWins = 0;
        p.abChoice = null;
        p.abDoubleUsed = false;
        p.abDoubleActive = false;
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

    // 隨機抽取本局世界事件，讓每場體驗更多元
    this.worldEvent = WORLD_EVENTS[Math.floor(Math.random() * WORLD_EVENTS.length)];
    this.publicFeed.push(`🎲【本局隨機規則：${this.worldEvent.name}】${this.worldEvent.desc}`);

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
      p.ghostVoteUsed = false;
      p.minorityChoice = null;
      p.minorityShieldUsed = false;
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

  // 依指定維度為單一玩家產生 1 條真實或被污染的排除法線索
  generateSingleExclusionClue(story, categories = ['who', 'when'], isCorrupted = false) {
    if (!this.secretCase || !story.casePools) return '';
    const labelMap = { who: '誰（嫌疑人）', when: '什麼時候', where: '在什麼地方', what: '做什麼' };
    const cat = categories[Math.floor(Math.random() * categories.length)];
    const pool = story.casePools[cat] || [];
    const trueVal = this.secretCase[cat];
    const npcs = [NPCS.luhou, NPCS.cow, NPCS.jerry, NPCS.dove];
    const npc = npcs[Math.floor(Math.random() * npcs.length)];

    let pickedItem = '';
    if (isCorrupted) {
      // 被壞人認知污染時：50% 給真實排除線索、50% 給偽造排除線索（假）
      const giveFalse = Math.random() < 0.5;
      if (giveFalse) {
        pickedItem = trueVal;
      } else {
        const wrongs = pool.filter(item => item !== trueVal);
        pickedItem = wrongs.length > 0 ? wrongs[Math.floor(Math.random() * wrongs.length)] : trueVal;
      }
      return `⚠️【情報遭干擾・50% 正確 / 50% 錯誤】${npc.emoji}【${npc.name}】調查線索（關於「${labelMap[cat]}」）：「已核對證詞，可以排除【${pickedItem}】！」`;
    }
    const wrongs = pool.filter(item => item !== trueVal);
    pickedItem = wrongs.length > 0 ? wrongs[Math.floor(Math.random() * wrongs.length)] : '';
    return `${npc.emoji}【${npc.name}】調查線索（關於「${labelMap[cat]}」）：「已核對證詞，可以排除【${pickedItem}】！」`;
  }

  // 3陣營少數決專屬回合情報與選項派發
  assignMinorityRoundData(story) {
    const teams = story.minorityTeams || [];
    const allPlayers = Object.values(this.players);
    allPlayers.forEach(p => {
      const clues = [];
      if (p.pendingInspectResult) {
        clues.push(p.pendingInspectResult);
        p.pendingInspectResult = '';
      }
      const curTeam = teams.find(t => t.id === p.minorityChoice);
      clues.push(curTeam
        ? `📌 你目前暫定的陣營是：【${curTeam.name}】（隨時可改邊，R6 最終鎖定！）`
        : '📌 你目前尚未選擇任何陣營，請先選一個初步立場並開始聊天互騙吧！'
      );

      const options = teams.map(t => ({
        id: `minority_pick_${t.id}`,
        label: `${this.round >= this.getEffectiveMaxRounds(story) ? '🔒【最終鎖定】加入：' : '📝 選擇 / 切換至：'}${t.name}`,
        type: 'pick_minority',
        teamId: t.id,
        isRare: false,
        desc: t.desc
      }));

      if (this.round >= 2 && this.round < this.getEffectiveMaxRounds(story)) {
        if ((p.inspectCount || 0) < 1) {
          options.push({
            id: 'minority_peek',
            label: '🔍【整場限 1 次】偷窺一位玩家目前的意向陣營',
            type: 'peek_minority',
            needsTarget: true,
            isRare: true,
            desc: '抓出嘴上說一套、手機按另一套的騙子！'
          });
        }
        if (!p.minorityShieldUsed) {
          options.push({
            id: 'minority_shield',
            label: '🌫️【整場限 1 次】隱身煙霧彈（本輪隱藏意向＋防偷窺）',
            type: 'shield_minority',
            isRare: true,
            desc: '維持目前選擇但不計入本輪人數統計，且免疫偷窺！'
          });
        }
        if (!p.minorityBluffUsed) {
          options.push({
            id: 'minority_bluff',
            label: '📢【免費・限 1 次】匿名放假風聲誤導全場！',
            type: 'minority_bluff',
            isRare: true,
            desc: '不消耗本回合選隊機會！在公共板匿名喊一句隨機陣營人超少的假情報！'
          });
        }
      }

      p.currentClues = clues;
      p.currentOptions = options;
      p.personalLog.push(`--- 第 ${this.round} 回合 ---\n${clues.join('\n')}`);
    });
  }

  // 派發 Scam Line 詐騙熱線回合手牌與選項（階段1: call 撥號 / 階段2: answer 接聽拒接）
  assignScamLineRoundData(story) {
    if (this.scamPhase === 'answer') {
      this.assignScamLineAnswerData(story);
      return;
    }
    const roundCfg = story.rounds.find(r => r.round === this.round) || {};
    const allPlayers = Object.values(this.players);
    const ranked = [...allPlayers].sort((a, b) => b.scamScore - a.scamScore);
    const topScore = ranked[0] ? ranked[0].scamScore : 100;

    allPlayers.forEach(p => {
      p.scamCard = 'call';
      const lastTargetPlayer = p.lastScamTarget ? this.players[p.lastScamTarget] : null;
      const clues = [
        `💰【目前積分】你現在有 ${p.scamScore} 分（全場最高：${topScore} 分）`,
        `📞【目前階段：第 1 步・撥號階段】主動打電話且對方接聽：你 +30 分、對方 +10 分；若不主動打電話：穩拿 +20 分！`,
        lastTargetPlayer
          ? `🚫【連打限制】你上回合打給了「${lastTargetPlayer.name}」，本回合不可連續打給他！`
          : (roundCfg.flavor ? `📢 ${roundCfg.flavor}` : `💬 口頭談判看看：誰願意這回合接你的電話？`)
      ];

      const options = [
        {
          id: 'scam_send',
          label: '📞 主動打電話給一位玩家（接通你 +30 / 對方 +10）',
          type: 'scam_send',
          needsTarget: true,
          desc: '選擇一位玩家撥出本回合電話（不可連打上回合對象；若被拒接或佔線則雙方 +0 分）！'
        },
        {
          id: 'scam_pass',
          label: '🍵 本回合不主動打電話（穩拿 +20 分）',
          type: 'scam_pass',
          needsTarget: false,
          desc: '不打電話給任何人，本回合結算穩穩獲得 +20 分！'
        }
      ];

      if (this.round >= 2 && !p.scamTraceUsed) {
        options.push({
          id: 'scam_trace',
          label: '🕵️【免費・限 1 次】調閱一位玩家上回合的通話紀錄',
          type: 'scam_trace',
          needsTarget: true,
          isRare: true,
          desc: '不消耗本回合出牌機會！立即查看對方上回合打了真心卡、陷阱卡還是拒接！'
        });
      }

      p.currentClues = clues;
      p.currentOptions = options;
      p.personalLog.push(`--- 第 ${this.round} 回合（目前 ${p.scamScore} 分）---`);
    });
  }

  // 派發 Scam Line 階段 2：來電顯示與接聽/拒接選擇
  assignScamLineAnswerData(story) {
    const allPlayers = Object.values(this.players);
    const scams = this.roundPendingScams || [];

    allPlayers.forEach(p => {
      const incoming = scams.filter(s => s.targetKey === p.key);

      if (incoming.length === 0) {
        p.currentClues = [
          `💰【目前積分】你現在有 ${p.scamScore} 分`,
          `📵【目前階段：第 2 步・接聽階段】本回合沒有人打電話給你！`,
          `☕ 請安心等待其他玩家決定是否接聽來電！`
        ];
        p.currentOptions = [
          {
            id: 'scam_wait',
            label: '🍵 無人來電・等待結算積分',
            type: 'scam_wait',
            needsTarget: false,
            desc: '本回合沒有人對你撥號，等待主持人結算！'
          }
        ];
      } else {
        const callerNames = incoming.map(s => {
          const sender = this.players[s.senderKey];
          return sender ? sender.name : '神秘人';
        }).join('、');

        const clues = [
          `💰【目前積分】你現在有 ${p.scamScore} 分`,
          `📲【來電顯示！】第 ${this.round} 回合有 ${incoming.length} 通電話打給你：來自【${callerNames}】！`,
          `🤔 現場談判看看！本回合你只能「✅ 選擇接聽其中 1 通（你 +10 / 對方 +30）」，或「📵 全部拒接（雙方 +0 分，不讓對方賺分）」！`
        ];

        const options = incoming.map(s => {
          const sender = this.players[s.senderKey];
          const sName = sender ? sender.name : s.senderKey;
          return {
            id: `scam_accept_${s.senderKey}`,
            label: `✅ 接聽【${sName}】的電話（你 +10 / 對方 +30）`,
            type: 'scam_accept_one',
            senderKey: s.senderKey,
            needsTarget: false,
            desc: `選擇接聽 ${sName} 的來電！${incoming.length > 1 ? '（其他未選的來電將顯示佔線未接通）' : ''}`
          };
        });
        options.push({
          id: 'scam_reject',
          label: `📵 全部拒接！（雙方 +0 分・不讓對方賺分）`,
          type: 'scam_reject',
          needsTarget: false,
          desc: '一通都不接，卡住所有打給你的人不讓他們賺 +30 分！'
        });

        p.currentClues = clues;
        p.currentOptions = options;
        p.personalLog.push(`📲 第 ${this.round} 回合來電：${callerNames}`);
      }
    });
  }

  // 派發紅蘋果 vs 黃香蕉回合情報與選項
  assignAppleBananaRoundData(story) {
    const roundCfg = story.rounds.find(r => r.round === this.round) || {};
    const allPlayers = Object.values(this.players);
    const ranked = [...allPlayers].sort((a, b) => b.abWins - a.abWins);
    const topWins = ranked[0] ? ranked[0].abWins : 0;

    allPlayers.forEach(p => {
      p.abChoice = null;
      p.abDoubleActive = false;

      const isDoubleRound = this.round % 3 === 0;
      const clues = [
        `🏆【目前勝場】你已累積 ${p.abWins} 勝（全場最高：${topWins} 勝）`,
        isDoubleRound
          ? `🔥【第 ${this.round} 回合・每 3 回合分數加倍！】本回合少數派基礎獎勵直接翻倍（+2 勝）！開雙倍押注贏了直接 +4 勝！`
          : `⚖️【規則提醒】每回合嚴格少數的一邊全體 +1 勝（每 3 回合加倍為 +2 勝）！平手則無人得分。`,
        roundCfg.flavor ? `📢 ${roundCfg.flavor}` : `💬 觀察大家眼神與話術，猜猜這回合哪邊人會比較少？`
      ];

      const options = [
        {
          id: 'ab_pick_A',
          label: '🔪 站邊【開膛手】',
          type: 'pick_ab',
          choice: 'A',
          isDouble: false,
          desc: '若本回合選擇開膛手的人數嚴格少於警長，獲得 +1 勝場！'
        },
        {
          id: 'ab_pick_B',
          label: '🕵️ 站邊【警長】',
          type: 'pick_ab',
          choice: 'B',
          isDouble: false,
          desc: '若本回合選擇警長的人數嚴格少於開膛手，獲得 +1 勝場！'
        }
      ];

      if (this.round >= 3 && !p.abDoubleUsed) {
        options.push(
          {
            id: 'ab_double_A',
            label: '⚡【整場限 1 次】雙倍押注 🔪 開膛手（勝 +2 / 敗 -1）',
            type: 'pick_ab',
            choice: 'A',
            isDouble: true,
            isRare: true,
            desc: '賭開膛手是少數派！贏了 +2 勝，輸了倒扣 1 勝！'
          },
          {
            id: 'ab_double_B',
            label: '⚡【整場限 1 次】雙倍押注 🕵️ 警長（勝 +2 / 敗 -1）',
            type: 'pick_ab',
            choice: 'B',
            isDouble: true,
            isRare: true,
            desc: '賭警長是少數派！贏了 +2 勝，輸了倒扣 1 勝！'
          }
        );
      }

      if (this.round >= 2 && !p.abPeekUsed) {
        options.push({
          id: 'ab_peek',
          label: '🔎【免費・限 1 次】偷窺一位玩家上回合站開膛手還是警長',
          type: 'ab_peek',
          needsTarget: true,
          isRare: true,
          desc: '不消耗本回合選擇機會！抓出誰總是喜歡走冷門！'
        });
      }

      p.currentClues = clues;
      p.currentOptions = options;
      p.personalLog.push(`--- 第 ${this.round} 回合（目前 ${p.abWins} 勝）---`);
    });
  }

  // 派發 TRPG 分路打怪回合情報與選項
  assignTrpgRaidRoundData(story) {
    const roundCfg = story.rounds.find(r => r.round === this.round) || {};
    const allPlayers = Object.values(this.players);
    const alive = allPlayers.filter(p => !p.eliminated);
    const totalPower = alive.reduce((s, p) => s + p.raidPower, 0) + this.raidTeamBonus;
    const isHard = this.difficulty === 'hard';
    const dragonThreshold = isHard
      ? Math.max(allPlayers.length * 14, Math.round(this.dragonHp * 1.15))
      : Math.max(allPlayers.length * 10, Math.round(this.dragonHp * 0.9));

    const itemNames = {
      potion: '💊 治療藥水(擋1次傷/死)',
      crystal: '🔮 真實水晶球(驗暗殺者)'
    };

    allPlayers.forEach(p => {
      if (p.eliminated) {
        p.currentClues = [
          `💀【已陣亡】你在荒野冒險中不幸犧牲，目前在靈界守護隊友！`,
          `🐉 魔龍目前剩餘 HP：${this.dragonHp} / 100 ｜ 存活隊友：${alive.length} 人`
        ];
        p.currentOptions = alive.length > 0 ? [
          {
            id: 'raid_ghost_bless',
            label: '👻【靈界祝福】守護一位存活隊友（本回合免傷＋輸出支援）',
            type: 'raid_ghost_bless',
            needsTarget: true,
            desc: '陣亡後仍可參與！選擇一位活著的夥伴，保護他本回合不受打怪傷害！'
          }
        ] : [];
        p.personalLog.push(`--- 第 ${this.round} 回合（靈界守護）---`);
        return;
      }

      if (p.stunnedUntilRound === this.round) {
        p.currentClues = [
          `🤕【受傷不能動】你上回合冒險受傷，本回合強制在營地休養（無法出征或鍛造）！`,
          `🐉 魔龍目前 HP：${this.dragonHp} / 100 ｜ ⚔️ 你的裝備等級：Lv.${p.raidPower}`
        ];
        p.currentOptions = [];
        p.personalLog.push(`--- 第 ${this.round} 回合（受傷休養不能動）---`);
        return;
      }

      const myItemsText = (p.raidItems && p.raidItems.length > 0)
        ? p.raidItems.map(i => itemNames[i] || i).join('、')
        : '無';

      const clues = [
        `🐉【黃金魔龍 HP】${this.dragonHp} / 100（目前預估擊殺需 ${dragonThreshold} 總戰力）｜ 👁️ 預兆：${this.raidOmenCount}`,
        `⚔️【你的裝備】Lv.${p.raidPower} ｜ 🎒【道具】${myItemsText} ｜ 🛡️【團隊加成】+${this.raidTeamBonus}（存活總戰力 ${totalPower}）`,
        p.secretMission === 'assassin'
          ? `🗡️【秘密任務：暗殺者】只要跟「剛好 1 名同伴（合計 2 人）」走同一條路線即可暗殺他！殺滿 2 人（目前 ${p.assassinKills}/2）並活到最後即可獲勝（可與屠龍者同贏）！`
          : `📜【團隊目標】你是一般冒險者！裝備越好打怪成功率越高，第 12 回合合力擊殺魔龍即獲勝！`,
        this.roundRaidEvent ? `⚡【本回合山中小屋事件】${this.roundRaidEvent.name}：${this.roundRaidEvent.desc}` : (roundCfg.flavor ? `📢 ${roundCfg.flavor}` : `💬 跟隊友討論這回合誰要去森林、火山或古宅尋寶？小心別只有 2 人同行！`)
      ];

      let options = [];
      if (this.round < story.maxRounds) {
        options = [
          {
            id: 'raid_forest',
            label: '🌲 前往【迷霧森林】（低風險穩健團戰）',
            type: 'raid_vote',
            route: 'forest',
            desc: '基礎 70%+裝備加成：贏了裝備 +1、團隊 +2、30%機率撿💊藥水！失敗僅 1 人受傷不能動！'
          },
          {
            id: 'raid_volcano',
            label: '🔥 前往【熔岩峽谷】（高風險高報酬）',
            type: 'raid_vote',
            route: 'volcano',
            desc: '贏了裝備 +2、團隊 +2、魔龍 -15 HP！失敗隨機 1 人重傷不能動或死亡！'
          },
          {
            id: 'raid_mansion',
            label: '🏚️ 前往【荒野廢棄古宅】（抽道具／預兆／水晶球）',
            type: 'raid_vote',
            route: 'mansion',
            desc: '山中小屋式探索！有機會拿到💊治療藥水、🔮真實水晶球或🗡️聖劍(+2)！'
          },
          {
            id: 'raid_camp',
            label: '⛺ 留守營地【鍛造裝備】',
            type: 'raid_camp',
            desc: '不出征打怪，直接讓自己裝備 +1（完全安全）！'
          }
        ];
        if (p.raidItems && p.raidItems.includes('crystal')) {
          options.push({
            id: 'raid_use_crystal',
            label: '🔮【使用道具】真實水晶球・立即查驗一名隊友是否為暗殺者',
            type: 'raid_use_crystal',
            needsTarget: true,
            isRare: true,
            desc: '消耗水晶球，立刻看穿一名隊友是「⚔️ 冒險隊員」還是「🗡️ 暗殺者」！'
          });
        }
        if (p.secretMission === 'assassin') {
          options.push(
            {
              id: 'raid_assassin_forest',
              label: '🗡️【暗殺潛行】前往🌲迷霧森林（若剛好 2 人同行即暗殺！）',
              type: 'raid_assassin_route',
              route: 'forest',
              isRare: true,
              desc: '若只有你跟另 1 人去森林，直接殺掉他（+1 擊殺數）！否則正常打怪不暴露！'
            },
            {
              id: 'raid_assassin_volcano',
              label: '🗡️【暗殺潛行】前往🔥熔岩峽谷（若剛好 2 人同行即暗殺！）',
              type: 'raid_assassin_route',
              route: 'volcano',
              isRare: true,
              desc: '若只有你跟另 1 人去峽谷，直接殺掉他（+1 擊殺數）！否則正常打怪不暴露！'
            },
            {
              id: 'raid_assassin_mansion',
              label: '🗡️【暗殺潛行】前往🏚️廢棄古宅（若剛好 2 人同行即暗殺！）',
              type: 'raid_assassin_route',
              route: 'mansion',
              isRare: true,
              desc: '若只有你跟另 1 人去古宅，直接殺掉他（+1 擊殺數）！否則正常尋寶不暴露！'
            }
          );
        }
      } else {
        options = [
          {
            id: 'raid_strike',
            label: '⚔️ 全力揮劍突擊魔龍！（戰力額外 +2）',
            type: 'raid_finale',
            stance: 'strike',
            desc: '為團隊貢獻額外 +2 戰力擊殺魔龍！'
          },
          {
            id: 'raid_guard',
            label: '🛡️ 舉盾穩健輸出（正常計算戰力）',
            type: 'raid_finale',
            stance: 'guard',
            desc: '以目前裝備戰力協助屠龍！'
          }
        ];
      }

      p.currentClues = clues;
      p.currentOptions = options;
      p.personalLog.push(`--- 第 ${this.round} 回合（裝備 Lv.${p.raidPower} / 魔龍 HP ${this.dragonHp}）---`);
    });
  }

  // 為全體玩家派發當前回合情報與選項（不免費發真線索，需靠玩家行動搜查取得）
  assignRoundDataForAll() {
    const story = this.getStory();
    if (story.mode === 'minority_3') {
      this.assignMinorityRoundData(story);
      return;
    }
    if (story.mode === 'scam_line') {
      this.assignScamLineRoundData(story);
      return;
    }
    if (story.mode === 'apple_banana') {
      this.assignAppleBananaRoundData(story);
      return;
    }
    if (story.mode === 'trpg_raid') {
      this.assignTrpgRaidRoundData(story);
      return;
    }
    const roundCfg = story.rounds.find(r => r.round === this.round);
    if (!roundCfg) return;

    const allPlayers = Object.values(this.players);
    const evilPool = shuffleArray(roundCfg.evilClues || []);

    // 山中小屋式現場氛圍線索池（讓每個人拿到不同聊天話題）
    const chatFlavorPool = shuffleArray([
      `${NPCS.luhou.emoji}【${NPCS.luhou.name}】端著酒杯晃過來說：「我剛剛好像看到有人躲在角落偷笑，記得用搜查功能找線索對質！」`,
      `${NPCS.cow.emoji}【${NPCS.cow.name}】翻身打呼：「誰身上有奇怪的味道…這回合大家要拿情報還是開護盾呢…ZZZ」`,
      `${NPCS.jerry.emoji}【${NPCS.jerry.name}】拿著酪梨盤：「剛才我經過大門時聽到門鎖『喀』了一聲！大家快討論各自手上的排除線索！」`,
      `${NPCS.dove.emoji}【${NPCS.dove.name}】拍翅膀：「氣味護身符提醒：如果懷疑情報被污染，記得跟其他搜查同方向的夥伴交叉比對！」`,
      `${NPCS.functional.emoji}【${NPCS.functional.name}】把手機螢幕亮給你看一眼又收回去：『目前全場共發生過 ${this.defectionCount} 次跳槽，別輕易相信任何人。』`
    ]);

    let evilIdx = 0;
    let chatIdx = 0;

    const hasVoteAction = (roundCfg.actions || []).some(opt => opt.type === 'vote');

    allPlayers.forEach(p => {
      if (p.eliminated) {
        p.currentClues = [];
        // 幽靈關鍵一票：小黑屋玩家在公投回合若還沒用過幽靈票，可投出最後關鍵一票！
        if (hasVoteAction && !p.ghostVoteUsed) {
          p.currentOptions = [{
            id: 'ghost_final_vote',
            label: '👻【幽靈關鍵一票（整場限 1 次）】從小黑屋投出神聖一票！',
            type: 'vote',
            needsTarget: true,
            isRare: true,
            desc: '《血染鐘樓》特別規則：即使已出局，你仍擁有一次影響公投結果的機會！'
          }];
        } else {
          p.currentOptions = [];
        }
        return;
      }
      const clues = [];
      if (p.pendingInspectResult) {
        clues.push(p.pendingInspectResult);
        p.pendingInspectResult = '';
      }
      if (p.pendingClueResult) {
        clues.push(p.pendingClueResult);
        p.pendingClueResult = '';
      }
      if (p.faction === 'evil') {
        if (evilPool.length > 0) {
          clues.push(evilPool[evilIdx % evilPool.length]);
          evilIdx++;
        }
        // 自動幫壞人生成現成演技台詞，聊天討論絕不詞窮
        if (this.secretCase && story.casePools) {
          const cats = ['who', 'when', 'where', 'what'];
          const catMap = { who: '誰（嫌疑人）', when: '什麼時候', where: '在什麼地方', what: '做什麼' };
          const c = cats[Math.floor(Math.random() * cats.length)];
          const pool = story.casePools[c] || [];
          const pickAct = pool[Math.floor(Math.random() * pool.length)] || '';
          clues.push(`🎭【演技台詞參考】討論時可假裝說你搜查到（關於「${catMap[c]}」）：「已核對證詞，可以排除【${pickAct}】！」`);
        }
      }
      // 幫每個人補上一條專屬聊天觀察情報
      if (chatFlavorPool.length > 0) {
        clues.push(chatFlavorPool[chatIdx % chatFlavorPool.length]);
        chatIdx++;
      }

      // 組合本回合選項：基本選項（僅好人可提交破案拼圖、過濾已用查驗、好人動態2選1/3選1搜查）+ 壞人武器/干擾 + 稀有選項
      const hasClueAction = (roundCfg.actions || []).some(opt => opt.type === 'clue');
      let options = (roundCfg.actions || [])
        .filter(opt => {
          if (opt.type === 'unlock' && p.faction !== 'good') return false;
          if (opt.type === 'clue') return false; // 改為下方動態機率生成 2選1 或 3選1
          if (opt.type === 'inspect' && (p.inspectCount || 0) >= 1) return false;
          return true;
        })
        .map(opt => ({ ...opt, isRare: false }));

      // 為好人隨機以機率產生 2選1 或 3選1 的搜查情報選項
      if (p.faction === 'good' && hasClueAction) {
        const cluePools = shuffleArray([
          { id: `dyn_clue_who`, label: '🔎 搜查【👤 誰（嫌疑人）】方向線索', type: 'clue', categories: ['who'], desc: '追查誰有不在場證明' },
          { id: `dyn_clue_when`, label: '🔎 搜查【🕒 什麼時候】方向線索', type: 'clue', categories: ['when'], desc: '核對案發時間軸證詞' },
          { id: `dyn_clue_where`, label: '🔎 搜查【📍 在什麼地方】方向線索', type: 'clue', categories: ['where'], desc: '採證案發現場空間痕跡' },
          { id: `dyn_clue_what`, label: '🔎 搜查【🎬 做什麼】方向線索', type: 'clue', categories: ['what'], desc: '調查犯案手法與經過' }
        ]);
        const pickCount = Math.random() < 0.5 ? 2 : 3; // 機率給 2選1 或 3選1
        const dynamicClues = cluePools.slice(0, pickCount).map(o => ({ ...o, isRare: false }));
        options = [...dynamicClues, ...options];
      }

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
        // 小局平衡保護：若跳槽成反派會讓存活好人少於 2 人，則不刷出跳槽成反派
        if ((rare.type === 'defect_to_evil' || (rare.type === 'defect_toggle' && p.faction === 'good')) &&
            Object.values(this.players).filter(x => !x.eliminated && x.faction === 'good').length <= 2) {
          return;
        }
        if (rare.type === 'inspect' && ((p.inspectCount || 0) >= 1 || this.inspectUsedCount >= this.getMaxInspectsAllowed())) {
          return; // 全場僅限1~2人可使用稀有查驗，達上限就不再刷出
        }
        if (rare.type === 'reveal_truth' && (this.revealedTruthKeys || []).length >= 1) {
          return; // 全場最多只允許公開 1 項確定真相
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
      return { ok: false, error: '無效的行動選項（或你目前為觀戰狀態無法執行此動作）！' };
    }

    const story = this.getStory();
    let feedback = '';

    // 處理各類型行動
    switch (opt.type) {
      case 'clue': {
        const cats = Array.isArray(opt.categories) && opt.categories.length > 0 ? opt.categories : ['who', 'when', 'where', 'what'];
        this.roundPendingClues.push({ playerKey: player.key, categories: cats });
        feedback = `🔎 你已前往搜查指定方向的線索！調查結果將於本回合結算時送入你的下一回合專屬情報！`;
        break;
      }

      case 'corrupt_clue': {
        if (player.faction !== 'evil') {
          return { ok: false, error: '僅限反派可施放認知污染！' };
        }
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要污染情報的目標玩家！' };
        if (target.key === player.key) return { ok: false, error: '不用污染自己啦！' };
        if (target.eliminated) return { ok: false, error: '該玩家已出局，請選其他人！' };
        this.roundPendingCorruptions[target.key] = player.key;
        feedback = `💉 你已鎖定對「${target.name}」施放認知污染！若他本回合有搜查情報且未開護盾，就會拿到假線索！`;
        this.historyLogs.push(`[R${this.round}] 💉 ${player.name} 對 ${target.name} 施放情報污染`);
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

      case 'group_corrupt': {
        if (player.faction !== 'evil') {
          return { ok: false, error: '僅限反派可發動群體認知污染！' };
        }
        this.roundGroupCorruptCount = (this.roundGroupCorruptCount || 0) + 2;
        feedback = `🌫️ 你已發動「群體認知污染」！系統將於回合結算時隨機干擾最多 2 位本回合搜查的好人！`;
        this.historyLogs.push(`[R${this.round}] 🌫️ ${player.name} 發動群體認知污染`);
        break;
      }

      case 'plant_fake': {
        const catMap = { who: '誰（嫌疑人）', when: '時間', where: '地點', what: '犯案手法' };
        const cats = ['who', 'when', 'where', 'what'];
        const count = opt.doubleSmoke ? 2 : 1;
        for (let i = 0; i < count; i++) {
          let fakeText = opt.fakeText || '';
          if (!fakeText && this.secretCase) {
            const targetCat = (opt.fakeCategory && opt.fakeCategory !== 'all')
              ? opt.fakeCategory
              : cats[Math.floor(Math.random() * cats.length)];
            const trueVal = this.secretCase[targetCat];
            const pool = (story.casePools && story.casePools[targetCat]) || [];
            // 70% 機率精準替真相打掩護（把正解偽裝成「已排除」），30% 挑其他選項混淆，不劇透壞人但干擾力極強！
            const pickFake = (Math.random() < 0.7 || pool.length === 0)
              ? trueVal
              : pool[Math.floor(Math.random() * pool.length)];
            const npcList = [NPCS.luhou, NPCS.cow, NPCS.dove, NPCS.jerry];
            const npc = npcList[Math.floor(Math.random() * npcList.length)];
            fakeText = `📢【現場目擊紙條】${npc.emoji} ${npc.name} 似乎說關於「${catMap[targetCat]}」可以排除【${pickFake}】！`;
          }
          this.roundPendingFakes.push(fakeText || `📢【神祕紙條】現場證詞出現嚴重矛盾！`);
        }
        feedback = opt.doubleSmoke
          ? `🌫️ 你已悄悄引爆「雙重煙霧彈」，本回合結算時會同時出現 2 條假線索混淆全場！`
          : `💣 你已悄悄將假排除情報塞進了本回合公共情報板，等結算時大家就會看到了！`;
        this.historyLogs.push(`[R${this.round}] 💣 ${player.name} 投放了${opt.doubleSmoke ? '雙重' : ''}假情報`);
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

      case 'reveal_truth': {
        if ((this.revealedTruthKeys || []).length >= 1) {
          return { ok: false, error: '本局的公開鐵證名額已經使用過囉！' };
        }
        const catMap = { who: '👤 誰（嫌疑人）', when: '🕒 什麼時候', where: '📍 在什麼地方', what: '🎬 做什麼' };
        const available = Object.keys(catMap).filter(k => !this.revealedTruthKeys.includes(k));
        const pickedCat = available[Math.floor(Math.random() * available.length)] || 'who';
        this.revealedTruthKeys.push(pickedCat);
        const trueVal = this.secretCase ? this.secretCase[pickedCat] : '';
        this.publicFeed.push(`📢【超稀有・全場公開鐵證！】「${player.name}」在現場發現了無法偽造的決定性證據——本局「${catMap[pickedCat]}」100% 確定就是：【${trueVal}】！！`);
        this.historyLogs.push(`[R${this.round}] 📢 ${player.name} 觸發公開鐵證，揭曉 ${catMap[pickedCat]} = ${trueVal}`);
        feedback = `📢【公開成功！】你已將「${catMap[pickedCat]} = ${trueVal}」的鐵證公布在全場公共情報板，幫大家直接鎖定了一項正解！`;
        break;
      }

      case 'vote': {
        if (player.eliminated) {
          if (player.ghostVoteUsed) {
            return { ok: false, error: '你本局的幽靈關鍵一票已經使用過囉！' };
          }
          player.ghostVoteUsed = true;
        }
        if (targetKey === '__ABSTAIN__') {
          player.voteTarget = null;
          this.roundVotes[player.key] = '__ABSTAIN__';
          feedback = player.eliminated
            ? `👻 你使用幽靈關鍵一票選擇「棄票」！`
            : `🙅 你在本輪公投選擇了「棄票」，不投給任何人！`;
          this.historyLogs.push(`[R${this.round}] 🙅 ${player.name} 選擇棄票`);
          break;
        }
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要投票指認的對象！' };
        if (target.eliminated) return { ok: false, error: '該玩家已經被關進小黑屋了，請改投其他人！' };
        player.voteTarget = target.key;
        this.roundVotes[player.key] = target.key;
        feedback = player.eliminated
          ? `👻【幽靈關鍵一票】你從小黑屋投出了神聖一票給「${target.name}」！`
          : `⚖️ 你已秘密投票處決「${target.name}」！`;
        this.historyLogs.push(`[R${this.round}] ⚖️ ${player.name}${player.eliminated ? '(幽靈票)' : ''} 投票處決 ${target.name}`);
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

      case 'pick_minority': {
        const team = (story.minorityTeams || []).find(t => t.id === opt.teamId);
        if (!team) return { ok: false, error: '無效的陣營選項！' };
        player.minorityChoice = team.id;
        feedback = this.round >= this.getEffectiveMaxRounds(story)
          ? `🔒【最終鎖定】你已將最終站隊鎖定為【${team.name}】！開牌時刻即將來臨…`
          : `📝 你已暫時將意向切換至【${team.name}】！小心別被別人猜出來囉！`;
        this.historyLogs.push(`[R${this.round}] 📝 ${player.name} 選擇意向：${team.name}`);
        break;
      }

      case 'peek_minority': {
        if ((player.inspectCount || 0) >= 1) {
          return { ok: false, error: '你本局唯一的 1 次偷窺機會已用完囉！' };
        }
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target) return { ok: false, error: '請選擇要偷窺的對象！' };
        if (target.key === player.key) return { ok: false, error: '不用偷窺自己啦！' };
        player.inspectCount = 1;
        this.roundPendingPeeks.push({ inspector: player.key, target: target.key });
        feedback = `🔍 你已鎖定偷窺「${target.name}」的陣營意向！結果將於本回合結算時送入你的下一回合情報…`;
        break;
      }

      case 'shield_minority': {
        player.minorityShieldUsed = true;
        player.shieldedRound = this.round;
        feedback = `🌫️ 已啟動「隱身煙霧彈」！本回合你將不計入公開人數統計，並免疫所有人的偷窺！`;
        this.historyLogs.push(`[R${this.round}] 🌫️ ${player.name} 使用隱身煙霧彈`);
        break;
      }

      case 'scam_send': {
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target || target.key === player.key) {
          return { ok: false, error: '請選擇一位其他玩家撥打電話！' };
        }
        if (player.lastScamTarget && target.key === player.lastScamTarget) {
          return { ok: false, error: `不能連續兩回合打電話給「${target.name}」！請換一位玩家撥打！` };
        }
        delete this.roundScamPasses[player.key];
        this.roundPendingScams = (this.roundPendingScams || []).filter(s => s.senderKey !== player.key);
        this.roundPendingScams.push({
          senderKey: player.key,
          targetKey: target.key,
          card: 'call'
        });
        feedback = `📞 你已撥打電話給 ${target.name}！稍後對方將決定是否接聽！`;
        this.historyLogs.push(`[R${this.round}] 📞 ${player.name} 撥號給 ${target.name}`);
        break;
      }

      case 'scam_trace': {
        if (player.scamTraceUsed) return { ok: false, error: '你本局已經調閱過通話紀錄了！' };
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target || target.key === player.key) return { ok: false, error: '請選擇一位其他玩家進行調閱！' };
        player.scamTraceUsed = true;
        player.currentOptions = player.currentOptions.filter(o => o.id !== 'scam_trace');
        feedback = `🕵️【免費調閱結果】「${target.name}」上回合行為：${target.lastScamSummary || '尚未有紀錄（剛開局觀望）'}（你本回合仍可繼續出牌或拒接！）`;
        player.personalLog.push(feedback);
        this.touch();
        return { ok: true, feedback };
      }

      case 'minority_bluff': {
        if (player.minorityBluffUsed) return { ok: false, error: '你本局已經放過假風聲了！' };
        const teams = story.minorityTeams || [];
        const fakeTeam = teams[Math.floor(Math.random() * teams.length)];
        player.minorityBluffUsed = true;
        player.currentOptions = player.currentOptions.filter(o => o.id !== 'minority_bluff');
        this.publicFeed.push(`📢【匿名小道消息】有人偷偷爆料：「據說目前【${fakeTeam ? fakeTeam.name : '某陣營'}】人數最少，快衝啊！」（可信度未知…）`);
        feedback = `📢 已匿名發出假風聲誤導全場！（不消耗本回合行動，請繼續選擇你的陣營！）`;
        this.touch();
        return { ok: true, feedback };
      }

      case 'ab_peek': {
        if (player.abPeekUsed) return { ok: false, error: '你本局已經偷窺過一次了！' };
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target || target.key === player.key) return { ok: false, error: '請選擇一位其他玩家偷窺！' };
        player.abPeekUsed = true;
        player.currentOptions = player.currentOptions.filter(o => o.id !== 'ab_peek');
        const prev = target.lastAbChoice === 'A' ? '🔪 開膛手' : (target.lastAbChoice === 'B' ? '🕵️ 警長' : '未選擇');
        feedback = `🔎【免費偷窺結果】「${target.name}」上回合站了：【${prev}】！（你本回合仍可繼續選擇！）`;
        player.personalLog.push(feedback);
        this.touch();
        return { ok: true, feedback };
      }

      case 'scam_pass': {
        this.roundPendingScams = (this.roundPendingScams || []).filter(s => s.senderKey !== player.key);
        this.roundScamPasses[player.key] = true;
        feedback = `🍵 本回合你選擇不主動打電話，結算時將穩穩獲得 +20 分！`;
        this.historyLogs.push(`[R${this.round}] 🍵 ${player.name} 不主動撥號 (+20)`);
        break;
      }

      case 'scam_accept_one': {
        const caller = this.players[opt.senderKey];
        this.roundScamAnswers[player.key] = { mode: 'accept_one', senderKey: opt.senderKey };
        feedback = `✅ 你已選擇接聽【${caller ? caller.name : opt.senderKey}】的電話！（其餘來電將顯示佔線未接通）`;
        this.historyLogs.push(`[R${this.round}] ✅ ${player.name} 選擇接聽 ${caller ? caller.name : opt.senderKey}`);
        break;
      }

      case 'scam_reject':
      case 'scam_block': {
        this.roundScamAnswers[player.key] = { mode: 'reject_all' };
        player.shieldedRound = this.round;
        feedback = `📵 已選擇「全部拒接」！本回合打給你的人都將無法賺取分數！`;
        this.historyLogs.push(`[R${this.round}] 📵 ${player.name} 選擇全部拒接`);
        break;
      }

      case 'scam_wait': {
        feedback = `🍵 本回合無人打給你，等待主持人結算積分！`;
        break;
      }

      case 'pick_ab': {
        const choice = opt.choice === 'B' ? 'B' : 'A';
        player.abChoice = choice;
        this.roundPendingAB[player.key] = choice;
        const choiceLabel = choice === 'A' ? '🔪 開膛手' : '🕵️ 警長';
        if (opt.isDouble && !player.abDoubleUsed) {
          player.abDoubleUsed = true;
          player.abDoubleActive = true;
          feedback = `⚡ 已鎖定「雙倍押注」選擇【${choiceLabel}】！（勝 +2 / 敗 -1）`;
          this.historyLogs.push(`[R${this.round}] ⚡ ${player.name} 雙倍押注 ${choiceLabel}`);
        } else {
          feedback = `✅ 你已選擇【${choiceLabel}】，等待全體結算本回合人數！`;
          this.historyLogs.push(`[R${this.round}] 🎯 ${player.name} 選擇 ${choiceLabel}`);
        }
        break;
      }

      case 'raid_vote': {
        if (player.stunnedUntilRound === this.round) {
          return { ok: false, error: '🤕 你本回合受傷不能動，正在營地休養！' };
        }
        const route = ['volcano', 'mansion'].includes(opt.route) ? opt.route : 'forest';
        this.roundRaidVotes[player.key] = { route, assassinate: false };
        const routeMap = { volcano: '🔥 熔岩峽谷', mansion: '🏚️ 荒野廢棄古宅', forest: '🌲 迷霧森林' };
        feedback = `🗺️ 你已選擇前往【${routeMap[route]}】！等待本回合各路隊伍結算！`;
        this.historyLogs.push(`[R${this.round}] 🗺️ ${player.name} 前往 ${routeMap[route]}`);
        break;
      }

      case 'raid_assassin_route': {
        if (player.stunnedUntilRound === this.round) {
          return { ok: false, error: '🤕 你本回合受傷不能動，無法執行暗殺！' };
        }
        const route = ['volcano', 'mansion'].includes(opt.route) ? opt.route : 'forest';
        this.roundRaidVotes[player.key] = { route, assassinate: true };
        const routeMap = { volcano: '🔥 熔岩峽谷', mansion: '🏚️ 荒野廢棄古宅', forest: '🌲 迷霧森林' };
        feedback = `🗡️ 你已潛行前往【${routeMap[route]}】！若剛好只有 2 人同行，你將趁機暗殺同伴！`;
        this.historyLogs.push(`[R${this.round}] 🗡️ ${player.name} 暗殺潛行前往 ${routeMap[route]}`);
        break;
      }

      case 'raid_use_crystal': {
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target || target.key === player.key) {
          return { ok: false, error: '請選擇一位其他隊友進行水晶球查驗！' };
        }
        const idx = (player.raidItems || []).indexOf('crystal');
        if (idx === -1) return { ok: false, error: '你身上沒有真實水晶球！' };
        player.raidItems.splice(idx, 1);
        const isAssassin = target.secretMission === 'assassin';
        feedback = isAssassin
          ? `🔮【真實水晶球顯靈】「${target.name}」身上散發濃烈殺氣——他是【🗡️ 暗殺者】！`
          : `🔮【真實水晶球顯靈】「${target.name}」內心坦蕩，確定是一般【⚔️ 冒險隊員】！`;
        player.personalLog.push(feedback);
        this.historyLogs.push(`[R${this.round}] 🔮 ${player.name} 用水晶球查驗 ${target.name}（${isAssassin ? '暗殺者' : '冒險隊員'}）`);
        break;
      }

      case 'raid_ghost_bless': {
        const target = this.players[String(targetKey || '').toLowerCase()];
        if (!target || target.eliminated) {
          return { ok: false, error: '請選擇一位存活的隊友給予靈界祝福！' };
        }
        this.roundRaidBlessings[player.key] = target.key;
        feedback = `👻 你已對「${target.name}」施放靈界祝福！本回合他將獲得保護免於打怪傷亡！`;
        this.historyLogs.push(`[R${this.round}] 👻 ${player.name} 靈界祝福 ${target.name}`);
        break;
      }

      case 'raid_camp': {
        if (player.stunnedUntilRound === this.round) {
          return { ok: false, error: '🤕 你本回合受傷不能動，只能休養！' };
        }
        delete this.roundRaidVotes[player.key];
        player.raidPower += 1;
        player.shieldedRound = this.round;
        feedback = `⛺ 你留守營地鍛造裝備，個人裝備提升至 Lv.${player.raidPower}！`;
        this.historyLogs.push(`[R${this.round}] ⛺ ${player.name} 留守鍛造（Lv.${player.raidPower}）`);
        break;
      }

      case 'raid_finale': {
        if (player.stunnedUntilRound === this.round) {
          return { ok: false, error: '🤕 你本回合受傷不能動，無法出戰！' };
        }
        const stance = opt.stance === 'strike' ? 'strike' : 'guard';
        this.roundRaidFinale[player.key] = stance;
        feedback = stance === 'strike'
          ? `⚔️ 你已舉劍衝鋒！本回合將以【${player.raidPower} + 2】戰力猛攻魔龍！`
          : `🛡️ 你穩健舉盾應戰！將以【${player.raidPower}】戰力支援團隊！`;
        this.historyLogs.push(`[R${this.round}] 🐉 ${player.name} 決戰姿態：${stance}`);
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

    if (story.mode === 'minority_3') {
      return this.nextMinorityRound(story);
    }
    if (story.mode === 'scam_line') {
      return this.nextScamLineRound(story);
    }
    if (story.mode === 'apple_banana') {
      return this.nextAppleBananaRound(story);
    }
    if (story.mode === 'trpg_raid') {
      return this.nextTrpgRaidRound(story);
    }

    // 結算剛剛這回合的公共事件
    if (this.roundPendingFakes.length > 0) {
      this.roundPendingFakes.forEach(txt => this.publicFeed.push(txt));
      this.roundPendingFakes = [];
    }
    if (this.roundDefectedFlag) {
      this.publicFeed.push(`⚠️【系統異象警報】第 ${this.round} 回合暗處似乎有人悄悄發生了「陣營跳槽」…但系統無法辨識是誰！`);
      this.roundDefectedFlag = false;
    }

    // 結算本回合主動搜查情報（搭配反派單體 + 群體認知污染判斷）
    if (this.roundPendingClues && this.roundPendingClues.length > 0) {
      if (this.roundGroupCorruptCount > 0) {
        const candidates = shuffleArray(this.roundPendingClues.filter(c => {
          const sp = this.players[c.playerKey];
          return sp && !sp.eliminated && sp.shieldedRound !== this.round && !this.roundPendingCorruptions[c.playerKey];
        }));
        candidates.slice(0, this.roundGroupCorruptCount).forEach(c => {
          this.roundPendingCorruptions[c.playerKey] = '__GROUP__';
        });
      }
      this.roundPendingClues.forEach(({ playerKey, categories }) => {
        const searcher = this.players[playerKey];
        if (!searcher || searcher.eliminated) return;
        const isTargeted = !!this.roundPendingCorruptions[playerKey];
        const isShielded = searcher.shieldedRound === this.round;
        const isCorrupted = isTargeted && !isShielded;
        const clueText = this.generateSingleExclusionClue(story, categories, isCorrupted);
        searcher.pendingClueResult = clueText;
        searcher.personalLog.push(`🔎【第 ${this.round} 回合搜查結果】${clueText}`);
        if (isCorrupted) {
          this.historyLogs.push(`[R${this.round}] 💉 ${searcher.name} 的搜查線索被成功污染（50%真/假）`);
        }
      });
    }
    this.roundPendingClues = [];
    this.roundPendingCorruptions = {};
    this.roundGroupCorruptCount = 0;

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
    if (aliveGood === 0) {
      this.finishGame('evil', `${story.factions.evil.emoji}【${story.factions.evil.name} 提前獲勝！】所有正義陣營玩家皆已出局，反派徹底掌控全場！`);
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

  // 3陣營少數決專屬回合結算與結局判定
  nextMinorityRound(story) {
    const teams = story.minorityTeams || [];
    // 結算偷窺
    if (this.roundPendingPeeks && this.roundPendingPeeks.length > 0) {
      this.roundPendingPeeks.forEach(({ inspector, target }) => {
        const inspPlayer = this.players[inspector];
        const targetPlayer = this.players[target];
        if (!inspPlayer || !targetPlayer) return;
        let msg = '';
        if (targetPlayer.shieldedRound === this.round) {
          msg = `🌫️【第 ${this.round} 回合偷窺結果】「${targetPlayer.name}」本回合使用了隱身煙霧彈，無法看穿他的意向！`;
        } else {
          const team = teams.find(t => t.id === targetPlayer.minorityChoice);
          msg = team
            ? `🔍【第 ${this.round} 回合偷窺結果】「${targetPlayer.name}」目前選擇了：【${team.name}】！`
            : `🔍【第 ${this.round} 回合偷窺結果】「${targetPlayer.name}」目前尚未選擇任何陣營！`;
        }
        inspPlayer.pendingInspectResult = msg;
        inspPlayer.personalLog.push(msg);
      });
      this.roundPendingPeeks = [];
    }

    if (this.round < this.getEffectiveMaxRounds(story)) {
      // 統計本回合公開人數（隱身者不計入）
      const counts = {};
      teams.forEach(t => { counts[t.id] = 0; });
      let hiddenCount = 0;
      Object.values(this.players).forEach(p => {
        if (p.shieldedRound === this.round) {
          hiddenCount++;
        } else if (p.minorityChoice && counts[p.minorityChoice] !== undefined) {
          counts[p.minorityChoice]++;
        }
      });
      const hiddenTip = hiddenCount > 0 ? `（另有 ${hiddenCount} 人隱身未計入）` : '';
      const summaryLine = this.round === 3
        ? `🌪️【第 3 回合暴風雪掩護】目前僅知某派系人數領先，精確人數暫時保密！${hiddenTip}`
        : `📊【第 ${this.round} 回合匿名意向統計】${teams.map(t => `${t.name}: ${counts[t.id]} 人`).join(' ｜ ')} ${hiddenTip}`;
      this.publicFeed.push(summaryLine);
      this.lastMinorityStats = {
        title: `📊 第 ${this.round} 回合各陣營人數統計`,
        round: this.round,
        masked: this.round === 3,
        hiddenCount,
        items: teams.map((t, idx) => ({
          name: t.name,
          count: counts[t.id],
          color: ['#E53E3E', '#D69E2E', '#38A169'][idx % 3]
        }))
      };

      this.round++;
      this.publicFeed.push(`🔔 進入第 ${this.round} 回合！快看看剛出爐的人數統計繼續互騙吧！`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round };
    }

    // 第 6 回合最終結算：人數最少（且 >= 1 人）的陣營獲勝！
    this.phase = 'ended';
    const finalCounts = {};
    teams.forEach(t => { finalCounts[t.id] = 0; });
    Object.values(this.players).forEach(p => {
      // 若到最後一刻都還沒選，隨機分配一隊避免逃避
      if (!p.minorityChoice && teams.length > 0) {
        p.minorityChoice = teams[Math.floor(Math.random() * teams.length)].id;
      }
      if (p.minorityChoice && finalCounts[p.minorityChoice] !== undefined) {
        finalCounts[p.minorityChoice]++;
      }
    });

    const nonZero = teams.filter(t => finalCounts[t.id] > 0);
    let minCount = Infinity;
    nonZero.forEach(t => { if (finalCounts[t.id] < minCount) minCount = finalCounts[t.id]; });
    const winners = nonZero.filter(t => finalCounts[t.id] === minCount);
    const statLine = teams.map(t => `${t.name} (${finalCounts[t.id]}人)`).join(' vs ');

    if (winners.length === teams.length && teams.length > 1) {
      this.winnerFaction = 'tie';
      this.winnerSummary = `🤝【三強平手局！】${statLine} — 所有陣營人數完全相同，無人獨贏！快重置再開一局分高下！`;
    } else {
      const winnerNames = winners.map(w => w.name).join('、');
      this.winnerFaction = 'minority';
      this.winnerSummary = `🏆【少數決勝利！${winnerNames} 獲勝！】最終開牌：${statLine}！恭喜少數派以 ${minCount} 人成功逆襲！`;
    }
    this.publicFeed.push(this.winnerSummary);
    this.touch();
    return { ok: true, ended: true };
  }

  // Scam Line 詐騙熱線回合結算與結局判定（先 call 切 answer，再 answer 結算推進下一回合）
  nextScamLineRound(story) {
    if (this.scamPhase === 'call') {
      this.scamPhase = 'answer';
      this.roundScamAnswers = {};
      Object.values(this.players).forEach(p => { p.actedRound = 0; });
      const callCount = (this.roundPendingScams || []).length;
      this.publicFeed.push(`📲【第 ${this.round} 回合・來電鈴聲響起！】共有 ${callCount} 通電話撥出！快看自己手機上的來電顯示，決定要「✅ 接聽」還是「📵 拒接」！`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round, scamPhase: 'answer' };
    }

    const scams = this.roundPendingScams || [];
    const passes = this.roundScamPasses || {};
    const passNames = [];
    Object.values(this.players).forEach(p => {
      p.lastScamTarget = null;
      if (passes[p.key]) {
        p.scamScore += 20;
        passNames.push(p.name);
      }
      const ans = this.roundScamAnswers[p.key];
      if (ans && ans.mode === 'reject_all') {
        p.lastScamSummary = '📵 全部拒接了來電';
      } else if (ans && ans.mode === 'accept_one') {
        const c = this.players[ans.senderKey];
        p.lastScamSummary = `✅ 接聽了 ${c ? c.name : ans.senderKey} 的來電`;
      } else {
        p.lastScamSummary = '🍵 觀望或自動接聽';
      }
    });
    if (passNames.length > 0) {
      this.publicFeed.push(`🍵【不主動撥號獎勵】${passNames.join('、')} 本回合沒打電話，各穩拿 +20 分！`);
    }
    if (scams.length === 0) {
      this.publicFeed.push(`📵【第 ${this.round} 回合結算】本回合沒有人撥打任何電話！`);
    } else {
      scams.forEach(({ senderKey, targetKey, card }) => {
        const sender = this.players[senderKey];
        const target = this.players[targetKey];
        if (!sender || !target) return;
        sender.lastScamTarget = target.key;
        const ans = this.roundScamAnswers[target.key];
        const isBusy = ans && ans.mode === 'accept_one' && ans.senderKey !== senderKey;
        if (isBusy) {
          this.publicFeed.push(`📵【佔線未接】${sender.name} 撥給 ${target.name}，但對方正在跟別人講電話（雙方 +0 分）！`);
          this.historyLogs.push(`[R${this.round}] 📵 ${sender.name} -> ${target.name} 佔線未接`);
          return;
        }
        const isBlocked = ans && ans.mode === 'reject_all';
        sender.lastScamSummary = `📞 撥打電話給 ${target.name}`;
        if (!isBlocked) {
          sender.scamScore += 30;
          target.scamScore += 10;
          this.publicFeed.push(`📞【通話成功！】${sender.name} 撥給 ${target.name} 並順利接通！${sender.name} +30 分，${target.name} +10 分！`);
          this.historyLogs.push(`[R${this.round}] 📞 ${sender.name} -> ${target.name} 通話成功 (+30/+10)`);
        } else {
          this.publicFeed.push(`📵【遭到拒接】${sender.name} 撥給 ${target.name}，但對方拒接了來電（雙方 +0 分）！`);
          this.historyLogs.push(`[R${this.round}] 📵 ${sender.name} -> ${target.name} 遭到拒接`);
        }
      });
    }
    this.roundPendingScams = [];
    this.roundScamAnswers = {};
    this.roundScamPasses = {};
    this.scamPhase = 'call';

    const ranked = Object.values(this.players).sort((a, b) => b.scamScore - a.scamScore);
    const boardLine = ranked.map(p => `${p.name}(${p.scamScore}分)`).join('、');

    if (this.round < story.maxRounds) {
      this.publicFeed.push(`💰【第 ${this.round} 回合積分榜】${boardLine}`);
      this.round++;
      this.publicFeed.push(`🔔 進入第 ${this.round} 回合！重新發牌中…看看誰的話最不能信！`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round };
    }

    this.phase = 'ended';
    const maxScore = ranked[0] ? ranked[0].scamScore : 100;
    const winners = ranked.filter(p => p.scamScore === maxScore);
    const winnerNames = winners.map(w => w.name).join('、');
    this.winnerFaction = 'scam_line';
    this.winnerSummary = `🏆【詐騙熱線結算！${winnerNames} 以 ${maxScore} 分奪冠！】最終積分：${boardLine}`;
    this.publicFeed.push(this.winnerSummary);
    this.touch();
    return { ok: true, ended: true };
  }

  // 紅蘋果 vs 黃香蕉少數派回合結算與結局判定
  nextAppleBananaRound(story) {
    const allPlayers = Object.values(this.players);
    let countA = 0;
    let countB = 0;
    allPlayers.forEach(p => {
      if (p.abChoice === 'A') countA++;
      else if (p.abChoice === 'B') countB++;
    });

    if (countA > 0 && countB > 0 && countA !== countB) {
      const winChoice = countA < countB ? 'A' : 'B';
      const winLabel = winChoice === 'A' ? '🔪 開膛手' : '🕵️ 警長';
      const baseReward = this.round % 3 === 0 ? 2 : 1;
      allPlayers.forEach(p => {
        p.lastAbChoice = p.abChoice;
        if (p.abChoice === winChoice) {
          const gain = p.abDoubleActive ? baseReward * 2 : baseReward;
          p.abWins += gain;
        } else if (p.abChoice && p.abDoubleActive) {
          p.abWins -= 1;
        }
      });
      this.publicFeed.push(`⚖️【第 ${this.round} 回合開牌】🔪 開膛手 ${countA} 人 vs 🕵️ 警長 ${countB} 人 → 少數派【${winLabel}】全體 +${baseReward} 勝場！`);
      this.historyLogs.push(`[R${this.round}] ⚖️ 開膛手 ${countA} vs 警長 ${countB} -> ${winLabel} 勝(+${baseReward})`);
    } else {
      allPlayers.forEach(p => { p.lastAbChoice = p.abChoice; });
      this.publicFeed.push(`🤝【第 ${this.round} 回合開牌】🔪 開膛手 ${countA} 人 vs 🕵️ 警長 ${countB} 人 → 未分出嚴格少數派，本回合無人得分！`);
      this.historyLogs.push(`[R${this.round}] 🤝 開膛手 ${countA} vs 警長 ${countB} -> 無人得分`);
    }
    this.roundPendingAB = {};
    this.lastABStats = {
      title: `📊 第 ${this.round} 回合開牌人數統計`,
      round: this.round,
      masked: false,
      hiddenCount: 0,
      items: [
        { name: '🔪 開膛手', count: countA, color: '#E53E3E' },
        { name: '🕵️ 警長', count: countB, color: '#3182CE' }
      ]
    };

    const ranked = [...allPlayers].sort((a, b) => b.abWins - a.abWins);
    const boardLine = ranked.map(p => `${p.name}(${p.abWins}勝)`).join('、');

    if (this.round < this.getEffectiveMaxRounds(story)) {
      this.publicFeed.push(`🏅【第 ${this.round} 回合勝場榜】${boardLine}`);
      this.round++;
      const nextIsDouble = this.round % 3 === 0;
      this.publicFeed.push(`🔔 進入第 ${this.round} 回合！${nextIsDouble ? '🔥【每 3 回合加倍！】本回合少數派基礎獎勵 +2 勝場！' : (this.round === 2 ? '繼續用話術騙大家選同一邊吧！' : '繼續用話術騙大家選同一邊吧！')}`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round };
    }

    this.phase = 'ended';
    const maxWins = ranked[0] ? ranked[0].abWins : 0;
    const winners = ranked.filter(p => p.abWins === maxWins);
    const winnerNames = winners.map(w => w.name).join('、');
    this.winnerFaction = 'apple_banana';
    this.winnerSummary = `🏆【開膛手 vs 警長少數派結算！${winnerNames} 以 ${maxWins} 勝稱王！】最終戰績：${boardLine}`;
    this.publicFeed.push(this.winnerSummary);
    this.touch();
    return { ok: true, ended: true };
  }

  // TRPG 分路打怪 + 山中小屋道具事件 + 2人暗殺者 + 終極屠龍結算
  nextTrpgRaidRound(story) {
    const allPlayers = Object.values(this.players);
    const alive = allPlayers.filter(p => !p.eliminated);
    const blessedSet = new Set(Object.values(this.roundRaidBlessings || {}));
    const hardShift = this.difficulty === 'hard' ? -0.10 : 0;
    const eventRateShift = (this.roundRaidEvent && this.roundRaidEvent.rateShift ? this.roundRaidEvent.rateShift : 0) + hardShift;

    const tryProtectFromHarm = (victim) => {
      if (!victim) return false;
      if (blessedSet.has(victim.key)) {
        this.publicFeed.push(`👻【靈界守護顯靈】「${victim.name}」原本將遭遇危機，但亡靈隊友的祝福替他擋下了一劫！`);
        return true;
      }
      const pIdx = (victim.raidItems || []).indexOf('potion');
      if (pIdx !== -1) {
        victim.raidItems.splice(pIdx, 1);
        this.publicFeed.push(`💊【治療藥水自動發動】「${victim.name}」在千鈞一髮之際喝下治療藥水，免疫了受傷／死亡！`);
        return true;
      }
      return false;
    };

    if (this.round < story.maxRounds) {
      const votes = this.roundRaidVotes || {};
      const routes = [
        { id: 'forest', name: '🌲 迷霧森林' },
        { id: 'volcano', name: '🔥 熔岩峽谷' },
        { id: 'mansion', name: '🏚️ 荒野廢棄古宅' }
      ];

      let anyAction = false;
      routes.forEach(rt => {
        const teamKeys = Object.keys(votes).filter(k => {
          const v = votes[k];
          const p = this.players[k];
          return v && v.route === rt.id && p && !p.eliminated && p.stunnedUntilRound !== this.round;
        });
        if (teamKeys.length === 0) return;
        anyAction = true;

        // 檢查雙人出任務暗殺：剛好 2 人且其中有人發動暗殺
        const assassinKey = teamKeys.length === 2
          ? teamKeys.find(k => votes[k].assassinate && this.players[k].secretMission === 'assassin')
          : null;

        if (assassinKey) {
          const victimKey = teamKeys.find(k => k !== assassinKey);
          const assassin = this.players[assassinKey];
          const victim = this.players[victimKey];
          if (victim) {
            victim.eliminated = true;
            assassin.assassinKills += 1;
            this.publicFeed.push(`💀【任務離奇失聯】本回合僅 2 人前往【${rt.name}】，「${victim.name}」在半途遇害身亡，該路線任務中斷！`);
            this.historyLogs.push(`[R${this.round}] 🗡️ ${assassin.name} 於 ${rt.name} 暗殺 ${victim.name}（累積 ${assassin.assassinKills} 殺）`);
          }
          return;
        }

        // 團員裝備越好，成功率越高
        const avgEquip = teamKeys.reduce((s, k) => s + this.players[k].raidPower, 0) / teamKeys.length;
        if (rt.id === 'forest') {
          const winRate = Math.min(0.95, Math.max(0.20, 0.70 + avgEquip * 0.04 + teamKeys.length * 0.02 + eventRateShift));
          if (Math.random() < winRate) {
            this.raidTeamBonus += 2;
            const bonusPotions = [];
            teamKeys.forEach(k => {
              this.players[k].raidPower += 1;
              if (Math.random() < 0.30) {
                this.players[k].raidItems.push('potion');
                bonusPotions.push(this.players[k].name);
              }
            });
            const potionMsg = bonusPotions.length > 0 ? `，${bonusPotions.join('、')} 額外撿到💊治療藥水` : '';
            this.publicFeed.push(`🌲【森林討伐成功】${teamKeys.length} 名隊員（均裝 Lv.${avgEquip.toFixed(1)}，勝率 ${Math.round(winRate * 100)}%）凱旋歸來！隊員裝備 +1、團隊加成 +2${potionMsg}！`);
            this.historyLogs.push(`[R${this.round}] 🌲 迷霧森林成功（${teamKeys.length}人）`);
          } else {
            const victim = this.players[teamKeys[Math.floor(Math.random() * teamKeys.length)]];
            if (!tryProtectFromHarm(victim)) {
              if (victim) victim.stunnedUntilRound = this.round + 1;
              this.publicFeed.push(`🤕【森林遭遇埋伏】前往迷霧森林的隊伍失利！「${victim ? victim.name : '隊員'}」受傷，下回合不能動 1 輪！`);
              this.historyLogs.push(`[R${this.round}] 🤕 迷霧森林失敗，${victim ? victim.name : '?'} 受傷不能動`);
            }
          }
        } else if (rt.id === 'volcano') {
          const winRate = Math.min(0.90, Math.max(0.15, 0.35 + avgEquip * 0.06 + teamKeys.length * 0.03 + eventRateShift));
          if (Math.random() < winRate) {
            this.raidTeamBonus += 2;
            this.dragonHp = Math.max(0, this.dragonHp - 15);
            teamKeys.forEach(k => { this.players[k].raidPower += 2; });
            this.publicFeed.push(`🔥【熔岩峽谷大捷】${teamKeys.length} 名勇士（均裝 Lv.${avgEquip.toFixed(1)}，勝率 ${Math.round(winRate * 100)}%）斬殺精英怪！裝備 +2、團隊 +2、魔龍 -15 HP（剩 ${this.dragonHp}）！`);
            this.historyLogs.push(`[R${this.round}] 🔥 熔岩峽谷成功（魔龍HP ${this.dragonHp}）`);
          } else {
            const victim = this.players[teamKeys[Math.floor(Math.random() * teamKeys.length)]];
            if (!tryProtectFromHarm(victim) && victim) {
              if (Math.random() < 0.5) {
                victim.eliminated = true;
                this.publicFeed.push(`💀【熔岩峽谷慘敗】精英怪狂暴反撲，前往峽谷的「${victim.name}」不幸陣亡出局！`);
                this.historyLogs.push(`[R${this.round}] 💀 熔岩峽谷失敗，${victim.name} 陣亡`);
              } else {
                victim.stunnedUntilRound = this.round + 1;
                this.publicFeed.push(`🤕【熔岩峽谷重傷】前往峽谷的「${victim.name}」逃出但重傷，下回合不能動 1 輪！`);
                this.historyLogs.push(`[R${this.round}] 🤕 熔岩峽谷失敗，${victim.name} 重傷不能動`);
              }
            }
          }
        } else {
          // 🏚️ 荒野廢棄古宅（山中小屋尋寶／預兆）
          const winRate = Math.min(0.95, Math.max(0.25, 0.75 + avgEquip * 0.03 + eventRateShift));
          if (Math.random() < winRate) {
            const finds = [];
            teamKeys.forEach(k => {
              const p = this.players[k];
              const roll = Math.random();
              if (roll < 0.30) {
                p.raidItems.push('potion');
                finds.push(`${p.name} 撿到【💊 治療藥水】`);
              } else if (roll < 0.58) {
                p.raidItems.push('crystal');
                finds.push(`${p.name} 撿到【🔮 真實水晶球】`);
              } else if (roll < 0.82) {
                p.raidPower += 2;
                finds.push(`${p.name} 拾獲【🗡️ 聖劍殘片(裝備+2)】`);
              } else {
                this.raidOmenCount += 1;
                this.raidTeamBonus += 2;
                finds.push(`${p.name} 發現【👁️ 古宅預兆(團隊+2)】`);
              }
            });
            this.publicFeed.push(`🏚️【古宅探索收穫】${finds.join('、')}！`);
            if (this.raidOmenCount >= 3 && this.raidOmenCount % 3 === 0) {
              this.publicFeed.push(`👁️【預兆共鳴】古宅已累積 ${this.raidOmenCount} 個預兆！魔龍在遠處發出震耳欲聾的咆哮…`);
            }
            this.historyLogs.push(`[R${this.round}] 🏚️ 古宅探索：${finds.join('、')}`);
          } else {
            const victim = this.players[teamKeys[Math.floor(Math.random() * teamKeys.length)]];
            if (!tryProtectFromHarm(victim)) {
              if (victim) victim.stunnedUntilRound = this.round + 1;
              this.publicFeed.push(`👻【古宅鬼影驚嚇】「${victim ? victim.name : '隊員'}」觸發古宅機關，嚇得下回合不能動 1 輪！`);
              this.historyLogs.push(`[R${this.round}] 👻 古宅機關，${victim ? victim.name : '?'} 不能動`);
            }
          }
        }
      });

      if (!anyAction) {
        this.publicFeed.push(`⛺【第 ${this.round} 回合報告】本回合無人出征，大家都在營地鍛造裝備！`);
      }

      this.roundRaidVotes = {};
      this.roundRaidSabotage = 0;
      this.roundRaidBlessings = {};

      const stillAlive = allPlayers.filter(p => !p.eliminated);
      if (stillAlive.length === 0) {
        this.phase = 'ended';
        this.winnerFaction = 'trpg_dragon';
        this.winnerSummary = `🐉【全隊團滅！黃金魔龍獲勝！】冒險者在半路上已全數陣亡，無人能挑戰魔龍！`;
        this.publicFeed.push(this.winnerSummary);
        this.touch();
        return { ok: true, ended: true };
      }

      // 抽取下一回合山中小屋全場突發事件
      const raidEventsPool = [
        { name: '🌟 旅人營火的祝福', desc: '全場存活者裝備 +1！', rateShift: 0, onStart: () => { stillAlive.forEach(p => { p.raidPower += 1; }); } },
        { name: '🌫️ 荒野濃霧籠罩', desc: '本回合所有路線出征勝率 -10%！', rateShift: -0.10 },
        { name: '🍀 幸運四葉草之風', desc: '本回合所有路線出征勝率 +10%！', rateShift: 0.10 },
        { name: '💎 龍脈結晶共鳴', desc: '團隊加成 +1！魔龍似乎焦躁不安…', rateShift: 0, onStart: () => { this.raidTeamBonus += 1; } },
        { name: '🦇 幽靈蝙蝠盤旋', desc: '山中小屋氣氛詭異，小心身邊的同伴！', rateShift: 0 }
      ];
      const nextEv = raidEventsPool[Math.floor(Math.random() * raidEventsPool.length)];
      if (nextEv.onStart) nextEv.onStart();
      this.roundRaidEvent = { name: nextEv.name, desc: nextEv.desc, rateShift: nextEv.rateShift };

      this.round++;
      this.publicFeed.push(`🔔 進入第 ${this.round} 回合！存活 ${stillAlive.length}/${allPlayers.length} 人、魔龍 HP ${this.dragonHp}｜⚡事件【${nextEv.name}】：${nextEv.desc}`);
      this.assignRoundDataForAll();
      this.touch();
      return { ok: true, ended: false, round: this.round };
    }

    // R12 終極屠龍結算
    this.phase = 'ended';
    const activeFighters = alive.filter(p => p.stunnedUntilRound !== this.round);
    const totalDamage = activeFighters.reduce((s, p) => {
      const strikeBonus = this.roundRaidFinale[p.key] === 'strike' ? 2 : 0;
      return s + p.raidPower + strikeBonus;
    }, 0) + this.raidTeamBonus;

    const isHard = this.difficulty === 'hard';
    const dragonThreshold = isHard
      ? Math.max(allPlayers.length * 14, Math.round(this.dragonHp * 1.15))
      : Math.max(allPlayers.length * 10, Math.round(this.dragonHp * 0.9));
    const dragonSlain = activeFighters.length > 0 && totalDamage >= dragonThreshold;
    const assassinWinners = alive.filter(p => p.secretMission === 'assassin' && p.assassinKills >= 2);

    if (dragonSlain && assassinWinners.length > 0) {
      const aNames = assassinWinners.map(a => a.name).join('、');
      const heroNames = alive.filter(p => !assassinWinners.includes(p)).map(p => p.name).join('、');
      this.winnerFaction = 'trpg_joint';
      this.winnerSummary = `🏆🗡️【共同勝利！屠龍成功且暗殺者達標！】總輸出 ${totalDamage} 擊殺魔龍（門檻 ${dragonThreshold}）！屠龍者【${heroNames}】與 2 殺暗殺者【${aNames}】共同獲勝！`;
    } else if (dragonSlain) {
      const survivorNames = alive.map(p => p.name).join('、');
      this.winnerFaction = 'trpg_team';
      this.winnerSummary = `🏆【屠龍成功！冒險團隊全體獲勝！】總輸出 ${totalDamage} 擊潰黃金魔龍（門檻 ${dragonThreshold}）！生還英雄：${survivorNames}`;
    } else if (assassinWinners.length > 0) {
      const aNames = assassinWinners.map(a => a.name).join('、');
      this.winnerFaction = 'trpg_secret';
      this.winnerSummary = `🗡️【暗殺者任務勝利！】雖然團隊屠龍失敗（輸出 ${totalDamage} / 門檻 ${dragonThreshold}），但暗殺者【${aNames}】殺滿 2 人且存活至終局，單獨獲勝！`;
    } else {
      this.winnerFaction = 'trpg_dragon';
      this.winnerSummary = `🐉【屠龍失敗！黃金魔龍獲勝！】最終總輸出 ${totalDamage} 未達擊殺門檻（需 ${dragonThreshold}），且無人達成暗殺任務！`;
    }

    this.publicFeed.push(this.winnerSummary);
    this.touch();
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

    // 好人獲勝條件：成功拼出完整案件真相四要素（或先前已透過公投全滅反派）
    if (this.puzzleUnlocked) {
      this.winnerFaction = 'good';
      this.winnerSummary = `${story.factions.good.emoji}【${story.factions.good.name} 獲勝！】「${story.protagonist}」帶領大家成功還原完整四要素真相（由 ${this.puzzleUnlockedBy} 結案破解）！`;
    } else {
      this.winnerFaction = 'evil';
      this.winnerSummary = `${story.factions.evil.emoji}【${story.factions.evil.name} 獲勝！】直到最終回合結束，好人仍未能拼出完整案件真相，全場陷入反派的迷霧之中！`;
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

  // 全場最多允許跳槽次數（5人以下最多1次，6人以上最多2次，若為暗影狂歡夜再+1）
  getMaxDefectionsAllowed() {
    const base = Object.keys(this.players).length <= 5 ? 1 : 2;
    return base + (this.worldEvent && this.worldEvent.id === 'double_defect' ? 1 : 0);
  }

  // 全場最多允許稀有查驗次數（5人以下最多1人，6人以上最多2人，若為真實之眼覺醒夜再+1）
  getMaxInspectsAllowed() {
    const base = Object.keys(this.players).length <= 5 ? 1 : 2;
    return base + (this.worldEvent && this.worldEvent.id === 'extra_inspect' ? 1 : 0);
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
      maxRounds: this.getEffectiveMaxRounds(story),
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
        ghostVoteUsed: !!player.ghostVoteUsed,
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

    // 若遊戲已結束，公開所有真相與誰跳槽了（特殊模式則公開對應分數/勝場/陣營）！
    if (this.phase === 'ended') {
      const sc = this.secretCase;
      const isMinority = story.mode === 'minority_3';
      const isScamLine = story.mode === 'scam_line';
      const isAB = story.mode === 'apple_banana';
      const isRaid = story.mode === 'trpg_raid';
      const teams = story.minorityTeams || [];
      let secretCaseText = sc ? `【${sc.who}】在【${sc.when}】於【${sc.where}】【${sc.what}】` : '';
      if (isMinority) secretCaseText = '人少者勝（3 陣營少數決）';
      else if (isScamLine) secretCaseText = '詐騙熱線積分戰（最高分獲勝）';
      else if (isAB) secretCaseText = '開膛手 vs 警長（累積最多勝場獲勝）';
      else if (isRaid) secretCaseText = `TRPG 荒野屠龍冒險（團隊加成 +${this.raidTeamBonus} / 魔龍剩餘 HP ${this.dragonHp}）`;

      state.ending = {
        winnerFaction: this.winnerFaction,
        winnerSummary: this.winnerSummary,
        puzzleAnswer: secretCaseText,
        defectionCount: this.defectionCount,
        revealPlayers: Object.values(this.players).map(p => {
          if (isMinority) {
            const team = teams.find(t => t.id === p.minorityChoice);
            return {
              name: p.name,
              initialFaction: team ? team.name : '未選',
              finalFaction: team ? team.name : '未選',
              defected: false
            };
          }
          if (isScamLine) {
            return {
              name: p.name,
              initialFaction: '起始 100 分',
              finalFaction: `最終 ${p.scamScore} 分`,
              defected: false
            };
          }
          if (isAB) {
            return {
              name: p.name,
              initialFaction: '0 勝',
              finalFaction: `累積 ${p.abWins} 勝`,
              defected: false
            };
          }
          if (isRaid) {
            const roleLabel = p.secretMission === 'assassin' ? `🗡️ 暗殺者（${p.assassinKills}殺）` : '⚔️ 冒險隊員';
            const statusLabel = p.eliminated ? `💀 陣亡（Lv.${p.raidPower}）` : `❤️ 存活（Lv.${p.raidPower}）`;
            return {
              name: p.name,
              initialFaction: roleLabel,
              finalFaction: statusLabel,
              defected: p.secretMission === 'assassin'
            };
          }
          return {
            name: p.name,
            initialFaction: story.factions[p.initialFaction].emoji + ' ' + story.factions[p.initialFaction].name,
            finalFaction: story.factions[p.faction].emoji + ' ' + story.factions[p.faction].name,
            defected: p.defected
          };
        }),
        historyLogs: this.historyLogs
      };
    }

    if (story.mode === 'minority_3') state.visualStats = this.lastMinorityStats || null;
    else if (story.mode === 'apple_banana') state.visualStats = this.lastABStats || null;
    else state.visualStats = null;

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
      difficulty: this.difficulty || 'normal',
      stories: Object.values(STORIES).map(s => ({
        id: s.id,
        title: s.title,
        badge: s.badge,
        emoji: s.emoji
      })),
      round: this.round,
      maxRounds: this.getEffectiveMaxRounds(story),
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
