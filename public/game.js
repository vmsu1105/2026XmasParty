// ========================================================
// 2026 聖誕火鍋派對 - 同步密室劇本殺 前端核心邏輯
// ========================================================

let myName = localStorage.getItem('xmas_game_player_name') || '';
let adminAuthKey = '';
let hideSpoilers = true;
let lastRenderedSignature = '';
let lastOptionsSignature = '';
let pendingOption = null;
let lastFeedbackText = '';
let currentCasePools = null;

document.addEventListener('DOMContentLoaded', () => {
  initJoinForm();
  initActionExtraBox();
  initAdminModal();
  syncGameState();
  setInterval(syncGameState, 1800);
});

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const box = document.getElementById('toastBox');
  box.textContent = msg;
  box.classList.add('show');
  setTimeout(() => box.classList.remove('show'), 2800);
}

/* ========================================================
   1. 進房與斷線重連
======================================================== */
function initJoinForm() {
  const form = document.getElementById('joinForm');
  const input = document.getElementById('playerNameInput');
  if (myName) input.value = myName;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;

    try {
      const res = await fetch('/api/game/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        myName = data.player.name;
        localStorage.setItem('xmas_game_player_name', myName);
        lastRenderedSignature = ''; // 強制重繪
        showToast(data.reconnected ? `🔄 歡迎回來，${myName}！` : `🎉 已進入遊戲大廳，${myName}！`);
        syncGameState();
      } else {
        showToast(data.error || '加入失敗，請重試');
      }
    } catch (err) {
      showToast('網路連線失敗');
    }
  });
}

/* ========================================================
   2. 定期同步遊戲狀態 (僅在狀態變化時更新畫面防閃爍)
======================================================== */
async function syncGameState() {
  try {
    const res = await fetch(`/api/game/state?name=${encodeURIComponent(myName)}`);
    if (!res.ok) return;
    const state = await res.json();

    // 若之前存的暱稱在伺服器重置後已不在房內，清空本地等候狀態
    if (myName && !state.joined && state.phase === 'lobby') {
      document.getElementById('joinPanel').style.display = 'block';
      document.getElementById('joinedBanner').style.display = 'none';
    }

    const sig = `${state.phase}_${state.updatedAt}_${state.joined}_${state.me ? state.me.actedThisRound : ''}_${state.me ? state.me.eliminated : ''}`;
    if (sig !== lastRenderedSignature) {
      lastRenderedSignature = sig;
      renderGameState(state);
    }

    // 若主持人彈窗打開中，同步更新上帝視角
    if (adminAuthKey && document.getElementById('adminModal').classList.contains('show')) {
      loadAdminState();
    }
  } catch (err) {
    console.error('同步失敗:', err);
  }
}

function renderGameState(state) {
  const lobbySec = document.getElementById('lobbySection');
  const playingSec = document.getElementById('playingSection');
  const endingSec = document.getElementById('endingSection');

  // 1. 大廳階段
  if (state.phase === 'lobby') {
    lastOptionsSignature = '';
    pendingOption = null;
    lobbySec.style.display = 'flex';
    playingSec.style.display = 'none';
    endingSec.style.display = 'none';

    document.getElementById('lobbyStoryBadge').textContent = state.story.badge;
    document.getElementById('lobbyStoryEmoji').textContent = state.story.emoji;
    document.getElementById('lobbyStoryTitle').textContent = `《${state.story.title}》`;
    document.getElementById('lobbyStoryIntro').textContent = state.story.intro;
    document.getElementById('lobbyProtagonist').textContent = state.story.protagonist;

    if (state.joined) {
      document.getElementById('joinPanel').style.display = 'none';
      document.getElementById('joinedBanner').style.display = 'block';
      document.getElementById('myJoinedName').textContent = state.me.name;
    } else {
      document.getElementById('joinPanel').style.display = 'block';
      document.getElementById('joinedBanner').style.display = 'none';
    }

    document.getElementById('lobbyPlayerCount').textContent = state.playerCount;
    const listEl = document.getElementById('lobbyPlayersList');
    if (state.playersList.length === 0) {
      listEl.innerHTML = '<span class="empty-tip">尚未有玩家進房，快輸入名字搶頭香！</span>';
    } else {
      listEl.innerHTML = state.playersList
        .map(p => `<span class="player-chip ${p.name === myName ? 'is-me' : ''}">🐮 ${escapeHtml(p.name)}</span>`)
        .join('');
    }
    return;
  }

  // 2. 遊戲進行中
  if (state.phase === 'playing') {
    if (!state.joined) {
      // 尚未加入的旁觀提示
      lobbySec.style.display = 'flex';
      playingSec.style.display = 'none';
      endingSec.style.display = 'none';
      return;
    }

    lobbySec.style.display = 'none';
    playingSec.style.display = 'flex';
    endingSec.style.display = 'none';
    currentCasePools = state.story.casePools || null;

    // 回合進度
    document.getElementById('playingRoundBadge').textContent = `第 ${state.round} / ${state.maxRounds} 回合`;
    const lockPill = document.getElementById('playingLockStatus');
    if (state.puzzleUnlocked) {
      lockPill.textContent = '🎉 案件真相已成功還原！';
      lockPill.classList.add('unlocked');
    } else {
      lockPill.textContent = `🧩 ${state.story.puzzleHintTitle}`;
      lockPill.classList.remove('unlocked');
    }

    if (state.roundInfo) {
      document.getElementById('playingRoundTitle').textContent = state.roundInfo.title;
      document.getElementById('playingRoundBrief').textContent = state.roundInfo.publicBrief;
    }

    // 身分卡片
    const me = state.me;
    const idCard = document.getElementById('identityCard');
    idCard.className = 'identity-card';
    if (me.factionKey === 'evil') idCard.classList.add('faction-evil');
    if (me.factionKey === 'coop') idCard.classList.add('faction-coop');

    document.getElementById('idPlayerName').textContent = me.name;
    document.getElementById('idDefectedTag').style.display = me.defected ? 'inline-block' : 'none';
    document.getElementById('idFactionTitle').textContent = `${me.factionEmoji} ${me.factionName}`;
    document.getElementById('idFactionGoal').textContent = `🎯 你的目標：${me.factionGoal}`;

    const matesBox = document.getElementById('idTeammates');
    if (me.factionKey === 'evil') {
      matesBox.style.display = 'block';
      matesBox.textContent = '🕵️【孤立潛伏規則】場上可能還潛伏著其他同夥（但你們彼此不知道對方是誰）！請從討論中聽出同伴，或用「🔍 查驗」主動認親！';
    } else {
      matesBox.style.display = 'none';
    }

    // 視覺化陣營人數統計看板（蘋果香蕉 / 聖誕少數決專用）
    const vsBox = document.getElementById('visualStatsBox');
    if (vsBox) {
      const vs = state.visualStats;
      if (!vs || !vs.items) {
        vsBox.style.display = 'none';
      } else if (vs.masked) {
        vsBox.style.display = 'block';
        vsBox.innerHTML = `
          <h3 style="margin-bottom:8px;">${escapeHtml(vs.title)}</h3>
          <div style="padding:12px; border-radius:10px; background:rgba(255,255,255,0.06); text-align:center; color:#F6E05E; font-weight:700;">
            🌪️ 暴風雪掩護中！本輪精確人數暫時保密${vs.hiddenCount > 0 ? `（另有 ${vs.hiddenCount} 人隱身）` : ''}
          </div>
        `;
      } else {
        vsBox.style.display = 'block';
        const total = vs.items.reduce((s, it) => s + it.count, 0) || 1;
        const cardsHtml = vs.items.map(it => {
          const pct = Math.round((it.count / total) * 100);
          return `
            <div style="flex:1; min-width:110px; background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.14); border-radius:12px; padding:10px 12px;">
              <div style="font-size:0.9rem; font-weight:700; margin-bottom:4px;">${escapeHtml(it.name)}</div>
              <div style="font-size:1.65rem; font-weight:900; color:#FFF; line-height:1.1;">${it.count} <span style="font-size:0.85rem; font-weight:500; opacity:0.8;">人</span></div>
              <div style="margin-top:8px; height:8px; border-radius:999px; background:rgba(255,255,255,0.12); overflow:hidden;">
                <div style="width:${pct}%; height:100%; background:${it.color || '#4299E1'}; border-radius:999px; transition:width 0.3s;"></div>
              </div>
            </div>
          `;
        }).join('');
        vsBox.innerHTML = `
          <h3 style="margin-bottom:10px;">${escapeHtml(vs.title)}${vs.hiddenCount > 0 ? ` <small style="color:#A0AEC0;">(另有 ${vs.hiddenCount} 人隱身)</small>` : ''}</h3>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">${cardsHtml}</div>
        `;
      }
    }

    // 本回合情報
    const cluesList = document.getElementById('myCluesList');
    cluesList.innerHTML = (me.currentClues || [])
      .map(c => `<div class="clue-bubble">${escapeHtml(c)}</div>`)
      .join('');

    // 行動選項 vs 已行動完成 vs 小黑屋觀戰（僅在自己的選項/回合/階段真正改變時重繪，避免別人操作打斷選單！）
    const optList = document.getElementById('actionOptionsList');
    const extraBox = document.getElementById('actionExtraBox');
    const doneBox = document.getElementById('actedDoneBox');
    const elimBox = document.getElementById('eliminatedBanner');
    const myOptionsSig = `${state.round}_${me.actedThisRound}_${me.eliminated}_${JSON.stringify(me.currentOptions || [])}`;

    if (myOptionsSig !== lastOptionsSignature) {
      lastOptionsSignature = myOptionsSig;
      if (me.eliminated && (!me.currentOptions || me.currentOptions.length === 0 || me.actedThisRound)) {
        pendingOption = null;
        optList.style.display = 'none';
        extraBox.style.display = 'none';
        doneBox.style.display = me.actedThisRound ? 'block' : 'none';
        if (me.actedThisRound) {
          document.getElementById('lastActionFeedback').textContent = lastFeedbackText || '你已完成本回合選擇！';
        }
        if (elimBox) elimBox.style.display = 'block';
      } else if (me.actedThisRound) {
        pendingOption = null;
        optList.style.display = 'none';
        extraBox.style.display = 'none';
        if (elimBox) elimBox.style.display = 'none';
        doneBox.style.display = 'block';
        document.getElementById('lastActionFeedback').textContent = lastFeedbackText || '你已完成本回合選擇，請靜待回合結算！';
      } else {
        pendingOption = null;
        optList.style.display = 'flex';
        extraBox.style.display = 'none';
        doneBox.style.display = 'none';
        if (elimBox) elimBox.style.display = 'none';

        optList.innerHTML = (me.currentOptions || []).map(opt => `
          <button type="button" class="option-btn ${opt.isRare ? 'is-rare' : ''}" data-opt-id="${escapeHtml(opt.id)}">
            <div class="opt-title">${escapeHtml(opt.label)}</div>
            <div class="opt-desc">${escapeHtml(opt.desc || '')}</div>
          </button>
        `).join('');

        optList.querySelectorAll('.option-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const optId = btn.getAttribute('data-opt-id');
            const opt = me.currentOptions.find(o => o.id === optId);
            if (opt) handleOptionClick(opt, state.playersList);
          });
        });
      }
    }

    // 全場公共情報板
    const feedEl = document.getElementById('publicFeedList');
    feedEl.innerHTML = [...(state.publicFeed || [])]
      .reverse()
      .map(f => `<div class="feed-item">${escapeHtml(f)}</div>`)
      .join('');

    // 個人秘密筆記本
    const logEl = document.getElementById('personalLogList');
    logEl.innerHTML = [...(me.personalLog || [])]
      .reverse()
      .map(l => `<div class="log-item">${escapeHtml(l)}</div>`)
      .join('');
    return;
  }

  // 3. 大結局階段
  if (state.phase === 'ended' && state.ending) {
    lobbySec.style.display = 'none';
    playingSec.style.display = 'none';
    endingSec.style.display = 'flex';

    document.getElementById('endingWinnerSummary').textContent = state.ending.winnerSummary;
    document.getElementById('endingPuzzleAnswer').textContent = state.ending.puzzleAnswer;
    document.getElementById('endingDefectionCount').textContent = state.ending.defectionCount;

    const revEl = document.getElementById('endingRevealList');
    revEl.innerHTML = state.ending.revealPlayers.map(p => `
      <div class="reveal-row">
        <div>
          <strong>🐮 ${escapeHtml(p.name)}</strong>
          <span style="margin-left:8px; color:#A0AEC0;">${escapeHtml(p.initialFaction)}</span>
          ${p.defected ? ` ➔ <strong style="color:#FAF089;">${escapeHtml(p.finalFaction)}</strong>` : ''}
        </div>
        ${p.defected ? '<span class="reveal-defected">⚡ 偷偷跳槽者</span>' : '<span style="color:#68D391; font-size:0.8rem;">忠誠到底</span>'}
      </div>
    `).join('');

    const histEl = document.getElementById('endingHistoryLogs');
    histEl.innerHTML = (state.ending.historyLogs || [])
      .map(h => `<div class="log-item">${escapeHtml(h)}</div>`)
      .join('');
  }
}

/* ========================================================
   3. 處理玩家行動選擇
======================================================== */
function handleOptionClick(opt, playersList) {
  if (opt.needsTarget || opt.type === 'unlock') {
    pendingOption = opt;
    document.getElementById('actionOptionsList').style.display = 'none';
    const extraBox = document.getElementById('actionExtraBox');
    extraBox.style.display = 'flex';

    const targetWrap = document.getElementById('targetPickerWrap');
    const codeWrap = document.getElementById('codeInputWrap');

    if (opt.needsTarget) {
      targetWrap.style.display = 'block';
      const sel = document.getElementById('targetPlayerSelect');
      const abstainOpt = opt.type === 'vote'
        ? '<option value="__ABSTAIN__">🙅 棄票（本輪不投任何人）</option>'
        : '';
      sel.innerHTML = abstainOpt + playersList
        .filter(p => p.name !== myName && !p.eliminated)
        .map(p => `<option value="${escapeHtml(p.key)}">${escapeHtml(p.name)}</option>`)
        .join('');
    } else {
      targetWrap.style.display = 'none';
    }

    if (opt.type === 'unlock') {
      codeWrap.style.display = 'flex';
      const fillSelect = (selId, items) => {
        const el = document.getElementById(selId);
        if (el) el.innerHTML = (items || []).map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
      };
      if (currentCasePools) {
        fillSelect('guessWho', currentCasePools.who);
        fillSelect('guessWhen', currentCasePools.when);
        fillSelect('guessWhere', currentCasePools.where);
        fillSelect('guessWhat', currentCasePools.what);
      }
    } else {
      codeWrap.style.display = 'none';
    }
    return;
  }

  // 不需額外輸入的行動，直接送出
  submitPlayerAction(opt.id, '', '');
}

function initActionExtraBox() {
  document.getElementById('cancelExtraBtn').addEventListener('click', () => {
    pendingOption = null;
    document.getElementById('actionExtraBox').style.display = 'none';
    document.getElementById('actionOptionsList').style.display = 'flex';
  });

  document.getElementById('confirmExtraBtn').addEventListener('click', () => {
    if (!pendingOption) return;
    const targetKey = pendingOption.needsTarget ? document.getElementById('targetPlayerSelect').value : '';
    const guess = pendingOption.type === 'unlock' ? {
      who: document.getElementById('guessWho').value,
      when: document.getElementById('guessWhen').value,
      where: document.getElementById('guessWhere').value,
      what: document.getElementById('guessWhat').value
    } : null;
    submitPlayerAction(pendingOption.id, targetKey, guess);
  });
}

async function submitPlayerAction(actionId, targetKey, guess) {
  try {
    const res = await fetch('/api/game/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: myName, actionId, targetKey, guess })
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      lastFeedbackText = data.feedback;
      lastRenderedSignature = '';
      lastOptionsSignature = '';
      showToast('✅ 行動送出成功！');
      syncGameState();
    } else {
      showToast(data.error || '送出失敗');
    }
  } catch (err) {
    showToast('網路連線失敗');
  }
}

/* ========================================================
   4. 主持人控場台（選劇本 / 開始 / 推進回合 / 重置）
======================================================== */
function initAdminModal() {
  const modal = document.getElementById('adminModal');
  document.getElementById('openAdminCtrlBtn').addEventListener('click', () => {
    modal.classList.add('show');
    if (adminAuthKey) loadAdminState();
  });

  document.getElementById('closeAdminModalBtn').addEventListener('click', () => {
    modal.classList.remove('show');
  });

  const toggleSpoilerBtn = document.getElementById('toggleSpoilerBtn');
  if (toggleSpoilerBtn) {
    toggleSpoilerBtn.addEventListener('click', () => {
      hideSpoilers = !hideSpoilers;
      toggleSpoilerBtn.textContent = hideSpoilers ? '🛡️ 防爆雷：開啟中（點此看劇透）' : '👁️ 劇透已顯示（點此開啟防爆雷）';
      toggleSpoilerBtn.style.background = hideSpoilers ? '#2B6CB0' : '#9B2C2C';
      if (adminAuthKey) loadAdminState();
    });
  }

  document.getElementById('adminAuthForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = document.getElementById('adminKeyInput').value.trim();
    if (!key) return;
    adminAuthKey = key;
    const ok = await loadAdminState();
    if (ok) {
      document.getElementById('adminAuthForm').style.display = 'none';
      document.getElementById('adminControlsBody').style.display = 'block';
      showToast('👑 管理員場控台已解鎖！');
    } else {
      adminAuthKey = '';
      showToast('❌ 遊戲管理員密碼錯誤！');
    }
  });

  document.getElementById('btnAdminStart').addEventListener('click', () => adminCommand('/api/game/admin/start'));
  document.getElementById('btnAdminNext').addEventListener('click', () => adminCommand('/api/game/admin/next'));
  document.getElementById('btnAdminReset').addEventListener('click', () => {
    if (confirm('確定要重置整場遊戲回到大廳嗎？')) {
      adminCommand('/api/game/admin/reset');
    }
  });
  document.getElementById('btnAdminClearPlayers').addEventListener('click', () => {
    if (confirm('確定要清空房間內的所有玩家名單並回到大廳嗎？（已進房的玩家將需重新輸入名字加入）')) {
      adminCommand('/api/game/admin/clear-players');
    }
  });
}

async function loadAdminState() {
  try {
    const res = await fetch(`/api/game/admin/state?auth=${encodeURIComponent(adminAuthKey)}`);
    if (!res.ok) return false;
    const data = await res.json();

    const phaseMap = { lobby: '大廳等候中', playing: `進行中 (第 ${data.round}/${data.maxRounds} 回合)`, ended: '已結束' };
    document.getElementById('adminPhaseLabel').textContent = phaseMap[data.phase] || data.phase;

    const ansPill = document.getElementById('adminAnswerPill');
    if (ansPill) ansPill.style.display = hideSpoilers ? 'none' : 'inline-block';
    document.getElementById('adminAnswerVal').textContent = data.puzzleAnswer;

    // 按鈕啟用狀態
    document.getElementById('btnAdminStart').disabled = data.phase !== 'lobby';
    document.getElementById('btnAdminNext').disabled = data.phase !== 'playing';

    // 劇本清單
    const storiesGrid = document.getElementById('adminStoriesGrid');
    storiesGrid.innerHTML = data.stories.map(s => `
      <button type="button" class="admin-story-btn ${s.id === data.storyId ? 'active' : ''}" data-story="${s.id}" ${data.phase !== 'lobby' ? 'disabled' : ''}>
        ${s.emoji} 《${escapeHtml(s.title)}》 <small style="opacity:0.7;">(${escapeHtml(s.badge)})</small>
      </button>
    `).join('');

    storiesGrid.querySelectorAll('.admin-story-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        adminCommand('/api/game/admin/select-story', { storyId: btn.getAttribute('data-story') });
      });
    });

    // 難度切換按鈕（僅對 PvE 冒險劇本「荒野屠龍」顯示）
    const diffWrap = document.getElementById('adminDifficultyWrap');
    const supportsDiff = data.storyId === 'wild_west';
    if (diffWrap) diffWrap.style.display = supportsDiff ? 'block' : 'none';
    const diff = data.difficulty || 'normal';
    const btnDiffNormal = document.getElementById('btnDiffNormal');
    const btnDiffHard = document.getElementById('btnDiffHard');
    if (supportsDiff && btnDiffNormal && btnDiffHard) {
      btnDiffNormal.classList.toggle('active', diff === 'normal');
      btnDiffHard.classList.toggle('active', diff === 'hard');
      btnDiffNormal.disabled = data.phase !== 'lobby';
      btnDiffHard.disabled = data.phase !== 'lobby';
      btnDiffNormal.onclick = () => adminCommand('/api/game/admin/set-difficulty', { difficulty: 'normal' });
      btnDiffHard.onclick = () => adminCommand('/api/game/admin/set-difficulty', { difficulty: 'hard' });
    }

    // 自訂回合數按鈕（僅對 蘋果香蕉 / 聖誕少數決 顯示）
    const roundsWrap = document.getElementById('adminMaxRoundsWrap');
    const supportsCustomRounds = ['london_ripper', 'santa_chaos'].includes(data.storyId);
    if (roundsWrap) {
      roundsWrap.style.display = supportsCustomRounds ? 'block' : 'none';
      if (supportsCustomRounds) {
        roundsWrap.querySelectorAll('.admin-round-btn').forEach(btn => {
          const rVal = Number(btn.getAttribute('data-rounds'));
          btn.classList.toggle('active', data.maxRounds === rVal);
          btn.disabled = data.phase !== 'lobby';
          btn.onclick = () => adminCommand('/api/game/admin/set-max-rounds', { maxRounds: rVal });
        });
      }
    }

    // 玩家名單 (預設防爆雷不顯示陣營與跳槽狀態)
    const pList = document.getElementById('adminPlayersList');
    if (data.players.length === 0) {
      pList.innerHTML = '<div class="empty-tip">目前大廳尚無玩家進房</div>';
    } else {
      pList.innerHTML = data.players.map(p => `
        <div class="admin-player-row">
          <div>
            <strong>${escapeHtml(p.name)}</strong>
            ${p.eliminated ? '<span style="color:#FEB2B2; font-size:0.78rem;"> 👻小黑屋</span>' : ''}
            ${!hideSpoilers ? `<span style="margin-left:6px; color:#A0AEC0;">${escapeHtml(p.currentFaction)}</span>${p.defected ? '<span style="color:#F6E05E;"> ⚡已跳槽</span>' : ''}` : ''}
          </div>
          <span>${p.eliminated ? '👻 出局' : (data.phase === 'playing' ? (p.actedThisRound ? '✅ 已行動' : '⏳ 思考中') : '🟢 在線')}</span>
        </div>
      `).join('');
    }
    return true;
  } catch (err) {
    return false;
  }
}

async function adminCommand(url, extraBody = {}) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authKey: adminAuthKey, ...extraBody })
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      lastRenderedSignature = '';
      await loadAdminState();
      await syncGameState();
      showToast('✅ 操作成功！已同步所有玩家畫面');
    } else {
      showToast(data.error || '操作失敗');
    }
  } catch (err) {
    showToast('連線失敗');
  }
}
