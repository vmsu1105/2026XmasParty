// === 2026 聖誕火鍋派對 前端核心邏輯 === //

document.addEventListener('DOMContentLoaded', () => {
  initSnowEffect();
  initCountdown();
  initDonationDock();
  initModals();
  initAdminTabs();
  initTagSelectors();
  initCowInteractions();
  loadDonations();
  loadPublicStats(); // 公開僅載入出席總人數
  setInterval(loadPublicStats, 8000); // 每 8 秒自動檢查更新人數
});

/* ========================================================
   1. 聖誕雪花飄落特效 (Canvas)
======================================================== */
function initSnowEffect() {
  const canvas = document.getElementById('snowCanvas');
  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const flakes = [];
  const flakeCount = Math.min(width > 768 ? 65 : 30, 80);

  for (let i = 0; i < flakeCount; i++) {
    flakes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 3 + 1,
      speedY: Math.random() * 1.2 + 0.5,
      speedX: Math.random() * 0.8 - 0.4,
      opacity: Math.random() * 0.7 + 0.3
    });
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    flakes.forEach(f => {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();

      f.y += f.speedY;
      f.x += f.speedX;

      if (f.y > height) {
        f.y = -5;
        f.x = Math.random() * width;
      }
      if (f.x > width) f.x = 0;
      if (f.x < 0) f.x = width;
    });
    requestAnimationFrame(render);
  }
  render();
}

/* ========================================================
   2. 倒數計時器 (目標 2026/12/26 14:00:00)
======================================================== */
function initCountdown() {
  const targetDate = new Date('2026-12-26T14:00:00').getTime();

  function update() {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (distance <= 0) {
      document.getElementById('countdownBar').innerHTML = 
        '<div style="font-weight:900; color:#FFF; font-size:1.1rem;">🎉 派對正在熱烈進行中！快加入我們！ 🍲</div>';
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    document.getElementById('cdDays').textContent = String(days).padStart(2, '0');
    document.getElementById('cdHours').textContent = String(hours).padStart(2, '0');
    document.getElementById('cdMinutes').textContent = String(minutes).padStart(2, '0');
    document.getElementById('cdSeconds').textContent = String(seconds).padStart(2, '0');
  }

  update();
  setInterval(update, 1000);
}

/* ========================================================
   3. 右上角斗內榜功能
======================================================== */
function initDonationDock() {
  const openBtn = document.getElementById('openDonationBtn');
  const panel = document.getElementById('donationPanel');
  const closeBtn = document.getElementById('closeDonationBtn');
  const openAddBtn = document.getElementById('openAddDonationBtn');
  const donationModal = document.getElementById('donationModal');

  openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('show');
    playTone(523.25, 0.1); // C5 音效
  });

  closeBtn.addEventListener('click', () => {
    panel.classList.remove('show');
  });

  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && !openBtn.contains(e.target)) {
      panel.classList.remove('show');
    }
  });

  openAddBtn.addEventListener('click', () => {
    panel.classList.remove('show');
    openModal('donationModal');
  });

  // 斗內送出表單
  const donationForm = document.getElementById('donationForm');
  donationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const donor = document.getElementById('donDonor').value.trim();
    const item = document.getElementById('donItem').value.trim();
    const message = document.getElementById('donMessage').value.trim();

    if (!donor || !item) {
      showToast('請填寫大名與斗內項目唷！', 'error');
      return;
    }

    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donor, item, message })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
        donationForm.reset();
        closeModal('donationModal');
        loadDonations();
        loadPublicStats();
        playCheerSound();
      } else {
        showToast(data.error || '送出失敗，請稍後再試', 'error');
      }
    } catch (err) {
      showToast('網路連線失敗，請檢查伺服器是否正常', 'error');
    }
  });
}

// 載入斗內資料
async function loadDonations() {
  try {
    const res = await fetch('/api/donations');
    const data = await res.json();
    const donations = data.donations || [];

    const summaryEl = document.getElementById('donationCountSummary');
    if (donations.length === 0) {
      summaryEl.textContent = '快來搶頭香！';
    } else {
      summaryEl.textContent = `${donations.length} 筆暖心贊助`;
    }

    const listEl = document.getElementById('donationList');
    if (donations.length === 0) {
      listEl.innerHTML = '<div class="empty-tip" style="text-align:center; padding:24px 10px; color:#A0AEC0;">目前尚無斗內項目，快點擊下方按鈕搶頭香！🐮🥩🍺</div>';
      return;
    }

    listEl.innerHTML = donations.map(d => `
      <div class="donation-item">
        <div class="don-top">
          <span class="don-donor">🐮 ${escapeHtml(d.donor)}</span>
          <span class="don-time">${escapeHtml(d.time || '')}</span>
        </div>
        <div class="don-item-text">🎁 <strong>${escapeHtml(d.item)}</strong></div>
        ${d.message ? `<div class="don-msg">💬 "${escapeHtml(d.message)}"</div>` : ''}
      </div>
    `).join('');
  } catch (err) {
    console.error('載入斗內失敗:', err);
  }
}

/* ========================================================
   4. 彈窗 Modal 開關與報名邏輯 (含同名覆蓋提醒)
======================================================== */
function initModals() {
  // 報名彈窗
  document.getElementById('openRegisterModalBtn').addEventListener('click', () => {
    openModal('registerModal');
    playTone(659.25, 0.12);
  });
  document.getElementById('closeRegisterModalBtn').addEventListener('click', () => {
    closeModal('registerModal');
  });

  // 新增斗內彈窗
  document.getElementById('closeAddDonationModalBtn').addEventListener('click', () => {
    closeModal('donationModal');
  });

  // 主辦人登入彈窗
  const openAdminBtn = document.getElementById('openAdminLoginBtn');
  if (openAdminBtn) {
    openAdminBtn.addEventListener('click', () => {
      openModal('adminLoginModal');
      playTone(587.33, 0.1);
    });
  }
  const closeAdminBtn = document.getElementById('closeAdminLoginModalBtn');
  if (closeAdminBtn) {
    closeAdminBtn.addEventListener('click', () => {
      closeModal('adminLoginModal');
    });
  }

  // 切換密碼可見度 (眼睛按鈕)
  const togglePwdBtn = document.getElementById('toggleAdminPwdBtn');
  const adminPwdInput = document.getElementById('adminAuthKey');
  if (togglePwdBtn && adminPwdInput) {
    togglePwdBtn.addEventListener('click', () => {
      const isPwd = adminPwdInput.type === 'password';
      adminPwdInput.type = isPwd ? 'text' : 'password';
      togglePwdBtn.textContent = isPwd ? '🙈' : '👁️';
      playTone(493.88, 0.06);
    });
  }

  // 主辦人密碼驗證送出
  const adminLoginForm = document.getElementById('adminLoginForm');
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pwd = document.getElementById('adminAuthKey').value.trim();
      if (!pwd) return;

      const success = await loadAdminStats(pwd);
      if (success) {
        closeModal('adminLoginModal');
        openModal('statsModal');
        adminLoginForm.reset();
        showToast('我愛阿秋霸', 'success');
        playCheerSound();
      } else {
        showToast('❌ 通關密碼錯誤！請向甯甯確認密碼', 'error');
      }
    });
  }

  // 即時戰況彈窗關閉按鈕
  document.getElementById('closeStatsModalBtn').addEventListener('click', () => {
    closeModal('statsModal');
  });

  // 點擊背景關閉
  ['registerModal', 'donationModal', 'statsModal', 'adminLoginModal'].forEach(id => {
    const modal = document.getElementById(id);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(id);
      }
    });
  });

  // 人數加減按鈕
  const countInput = document.getElementById('regCount');
  document.getElementById('decreaseCountBtn').addEventListener('click', () => {
    let val = parseInt(countInput.value, 10) || 1;
    if (val > 1) countInput.value = val - 1;
  });
  document.getElementById('increaseCountBtn').addEventListener('click', () => {
    let val = parseInt(countInput.value, 10) || 1;
    if (val < 15) countInput.value = val + 1;
  });

  // 送出報名
  const regForm = document.getElementById('registerForm');
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('submitRegBtn');
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.7';

    const arrivalRadio = document.querySelector('input[name="arrivalTime"]:checked');
    const arrivalTime = arrivalRadio ? arrivalRadio.value : '14:00';

    const payload = {
      name: document.getElementById('regName').value.trim(),
      count: parseInt(document.getElementById('regCount').value, 10) || 1,
      arrivalTime: arrivalTime,
      soup: document.getElementById('regSoup').value.trim(),
      ingredients: document.getElementById('regIngredients').value.trim(),
      dislikes: document.getElementById('regDislikes').value.trim(),
      comment: document.getElementById('regComment').value.trim()
    };

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json();

      if (res.ok) {
        const isUpdate = result.action === 'updated';
        showToast(result.message, isUpdate ? 'update' : 'success');
        playCheerSound();
        regForm.reset();
        document.querySelectorAll('#registerModal .tag-chip').forEach(c => c.classList.remove('active'));
        closeModal('registerModal');
        loadPublicStats();
        if (currentAdminAuth) loadAdminStats(currentAdminAuth);
      } else {
        showToast(result.error || '報名失敗，請稍候重試', 'error');
      }
    } catch (err) {
      showToast('網路連線失敗，請確認伺服器運作正常', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.style.opacity = '1';
    }
  });
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('show');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('show');
}

/* ========================================================
   4-2. 管理員分頁切換 (報名名單 vs 愛心斗內)
======================================================== */
function initAdminTabs() {
  const tabBtnReg = document.getElementById('tabBtnRegistrations');
  const tabBtnDon = document.getElementById('tabBtnDonations');
  const tabContentReg = document.getElementById('tabContentRegistrations');
  const tabContentDon = document.getElementById('tabContentDonations');

  const cardReg = document.getElementById('cardRegSummary');
  const cardDon = document.getElementById('cardDonationSummary');
  const refreshDonBtn = document.getElementById('refreshAdminDonBtn');

  function switchToReg() {
    if (tabBtnReg) tabBtnReg.classList.add('active');
    if (tabBtnDon) tabBtnDon.classList.remove('active');
    if (tabContentReg) tabContentReg.style.display = 'block';
    if (tabContentDon) tabContentDon.style.display = 'none';
    playTone(523.25, 0.05);
  }

  function switchToDon() {
    if (tabBtnDon) tabBtnDon.classList.add('active');
    if (tabBtnReg) tabBtnReg.classList.remove('active');
    if (tabContentDon) tabContentDon.style.display = 'block';
    if (tabContentReg) tabContentReg.style.display = 'none';
    playTone(659.25, 0.05);
  }

  if (tabBtnReg) tabBtnReg.addEventListener('click', switchToReg);
  if (tabBtnDon) tabBtnDon.addEventListener('click', switchToDon);

  if (cardReg) cardReg.addEventListener('click', switchToReg);
  if (cardDon) cardDon.addEventListener('click', switchToDon);

  if (refreshDonBtn) {
    refreshDonBtn.addEventListener('click', () => {
      if (typeof currentAdminAuth !== 'undefined' && currentAdminAuth) {
        loadAdminStats(currentAdminAuth);
        showToast('已更新斗內清單！', 'success');
      }
    });
  }

  // 一鍵下載資料備份
  const exportBtn = document.getElementById('btnExportDataBackup');
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      try {
        const auth = currentAdminAuth || '1';
        const [regRes, donRes] = await Promise.all([
          fetch(`/api/admin/registrations?auth=${encodeURIComponent(auth)}`),
          fetch('/api/donations')
        ]);
        const regData = await regRes.json();
        const donData = await donRes.json();

        const backupPayload = {
          exportedAt: new Date().toISOString(),
          totalRegistrations: (regData.registrations || []).length,
          totalDonations: (donData.donations || []).length,
          registrations: regData.registrations || [],
          donations: donData.donations || []
        };

        const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const nowStr = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_');
        a.href = url;
        a.download = `火鍋派對名單備份_${nowStr}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast('✅ 備份下載成功！名單已妥善保存', 'success');
        playCheerSound();
      } catch (err) {
        showToast('下載備份失敗，請稍後重試', 'error');
      }
    });
  }
}

/* ========================================================
   5. 標籤選擇器聯動 (鍋底 / 食材 / 忌口)
======================================================== */
function initTagSelectors() {
  // 輔助標籤清單更新
  function setupTagGroup(containerId, inputId) {
    const container = document.getElementById(containerId);
    const input = document.getElementById(inputId);
    if (!container || !input) return;

    container.addEventListener('click', (e) => {
      const chip = e.target.closest('.tag-chip');
      if (!chip) return;

      chip.classList.toggle('active');
      playTone(440, 0.05);

      // 重新計算被選取的標籤
      const activeChips = Array.from(container.querySelectorAll('.tag-chip.active'))
        .map(el => el.getAttribute('data-val'));
      
      // 合併原有自填（保留不是透過標籤加入的字詞）
      const currentManual = input.value
        .split(/[,，、\s]+/)
        .map(s => s.trim())
        .filter(s => s && !Array.from(container.querySelectorAll('.tag-chip')).some(c => c.getAttribute('data-val') === s));

      const merged = [...new Set([...activeChips, ...currentManual])];
      input.value = merged.join(', ');
    });
  }

  setupTagGroup('soupTags', 'regSoup');
  setupTagGroup('ingredientTags', 'regIngredients');
  setupTagGroup('dislikeTags', 'regDislikes');
}

/* ========================================================
   6. 公開人數載入與主辦人密碼專區載入
======================================================== */
// 公開輕量人數更新 (保護同學個人隱私，具備新舊伺服器自動向下相容)
async function loadPublicStats() {
  try {
    let res = await fetch('/api/public-stats');
    // 若伺服器未重啟回傳 404，自動回退相容請求舊端點
    if (!res.ok && res.status === 404) {
      res = await fetch('/api/registrations');
    }
    if (!res.ok) return;

    const data = await res.json();
    let totalPeople = 0;

    if (data.totalPeople !== undefined) {
      totalPeople = data.totalPeople;
    } else if (data.summary && data.summary.totalPeople !== undefined) {
      totalPeople = data.summary.totalPeople;
    } else if (Array.isArray(data.registrations)) {
      totalPeople = data.registrations.reduce((sum, r) => sum + (parseInt(r.count, 10) || 1), 0);
    }

    const publicEl = document.getElementById('publicTotalPeople');
    if (publicEl) {
      const oldVal = publicEl.textContent;
      publicEl.textContent = totalPeople;
      // 若人數增加觸發可愛彈跳高亮
      if (oldVal !== String(totalPeople) && oldVal !== '0') {
        publicEl.style.transition = 'transform 0.25s ease, color 0.25s ease';
        publicEl.style.transform = 'scale(1.35)';
        publicEl.style.color = '#E53E3E';
        setTimeout(() => {
          publicEl.style.transform = 'scale(1)';
          publicEl.style.color = '';
        }, 300);
      }
    }
  } catch (err) {
    console.error('載入公開人數失敗:', err);
  }
}

// 主辦人（甯甯）密碼驗證載入完整名單與菜單統計
let currentAdminAuth = '';
async function loadAdminStats(authKey) {
  const cleanKey = (authKey || '').trim();
  const VALID_KEYS = ['1', '1226', 'ningning', '8888'];

  // 前端先驗證密碼是否正確
  if (!VALID_KEYS.includes(cleanKey)) {
    return false;
  }

  currentAdminAuth = cleanKey;

  try {
    // 優先請求新版安全端點，若伺服器未重啟 (404) 則自動相容請求舊端點
    let res = await fetch(`/api/admin/registrations?auth=${encodeURIComponent(cleanKey)}`);
    if (!res.ok && (res.status === 404 || res.status === 401)) {
      res = await fetch('/api/registrations');
    }

    let data = { registrations: [], summary: {} };
    if (res.ok) {
      data = await res.json();
    }

    const registrations = data.registrations || [];
    const summary = data.summary || {
      totalRegistrations: registrations.length,
      totalPeople: registrations.reduce((sum, r) => sum + (parseInt(r.count, 10) || 1), 0),
      soupStats: {},
      ingredientStats: {},
      dislikeStats: {}
    };

    // 數字指標
    document.getElementById('statTotalReg').textContent = summary.totalRegistrations || 0;
    document.getElementById('statTotalPeople').textContent = summary.totalPeople || 0;

    // 斗內筆數與明細渲染
    const donRes = await fetch('/api/donations');
    const donData = await donRes.json();
    const donations = donData.donations || [];
    document.getElementById('statTotalDonations').textContent = donations.length;
    const adminDonTabCount = document.getElementById('adminDonationTabCount');
    if (adminDonTabCount) adminDonTabCount.textContent = donations.length;

    // 渲染管理員斗內明細表格
    const donTableBody = document.getElementById('donTableBody');
    if (donTableBody) {
      if (donations.length === 0) {
        donTableBody.innerHTML = '<tr><td colspan="5" class="empty-cell" style="text-align:center; padding:16px;">目前還沒有同學斗內，快來當第一個贊助英雄！🎁</td></tr>';
      } else {
        donTableBody.innerHTML = donations.map(d => `
          <tr>
            <td><strong>🐮 ${escapeHtml(d.donor)}</strong></td>
            <td><span class="don-item-badge">🎁 ${escapeHtml(d.item)}</span></td>
            <td>${d.message ? `<span class="don-msg-quote">“${escapeHtml(d.message)}”</span>` : '<span style="color:#A0AEC0;">-</span>'}</td>
            <td><small style="color:#A0AEC0;">${escapeHtml(d.time || '')}</small></td>
            <td style="text-align:center;">
              <button type="button" class="btn-delete-reg btn-delete-don" data-id="${d.id}" data-donor="${escapeHtml(d.donor)}" data-item="${escapeHtml(d.item)}" title="主辦人權限：刪除此筆斗內紀錄">
                🗑️ 刪除
              </button>
            </td>
          </tr>
        `).join('');
      }

      // 綁定斗內刪除按鈕事件 (事件委派)
      if (!donTableBody.dataset.hasDeleteListener) {
        donTableBody.dataset.hasDeleteListener = 'true';
        donTableBody.addEventListener('click', async (e) => {
          const btn = e.target.closest('.btn-delete-don');
          if (!btn) return;

          const donId = btn.getAttribute('data-id');
          const donor = btn.getAttribute('data-donor');
          const item = btn.getAttribute('data-item');

          if (!confirm(`確定要刪除「${donor}」贊助的「${item}」嗎？（刪除後斗內總筆數將即時更新）`)) {
            return;
          }

          try {
            const res = await fetch('/api/admin/delete-donation', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                authKey: currentAdminAuth || '1',
                id: donId
              })
            });

            if (!res.ok) {
              showToast('刪除失敗，請檢查主辦人金鑰權限', 'error');
              return;
            }

            const result = await res.json();
            showToast(result.message || '已成功刪除該筆斗內紀錄！', 'update');
            playTone(440, 0.1);
            // 重新載入主辦人數據與全站斗內榜
            loadAdminStats(currentAdminAuth || '1');
            loadDonations();
          } catch (err) {
            showToast('連線失敗，請檢查伺服器連線狀態', 'error');
          }
        });
      }
    }

    // 鍋底排行
    const soupList = document.getElementById('statSoupList');
    const soupEntries = Object.entries(summary.soupStats || {}).sort((a, b) => b[1] - a[1]);
    const maxSoupVotes = soupEntries.length > 0 ? soupEntries[0][1] : 1;

    if (soupEntries.length === 0) {
      soupList.innerHTML = '<div class="empty-tip">目前尚無人填寫鍋底偏好</div>';
    } else {
      soupList.innerHTML = soupEntries.map(([name, count]) => {
        const percent = Math.round((count / maxSoupVotes) * 100);
        return `
          <div class="stat-bar-item">
            <span class="stat-bar-label">${escapeHtml(name)}</span>
            <div class="stat-bar-track">
              <div class="stat-bar-fill" style="width: ${percent}%;"></div>
            </div>
            <span class="stat-bar-val">${count} 票</span>
          </div>
        `;
      }).join('');
    }

    // 食材雲
    const ingList = document.getElementById('statIngredientList');
    const ingEntries = Object.entries(summary.ingredientStats || {}).sort((a, b) => b[1] - a[1]);
    if (ingEntries.length === 0) {
      ingList.innerHTML = '<div class="empty-tip">目前尚無食材心願清單</div>';
    } else {
      ingList.innerHTML = ingEntries.map(([name, count]) => `
        <span class="cloud-chip">🥩 ${escapeHtml(name)} <small>(${count})</small></span>
      `).join('');
    }

    // 忌口避雷
    const disList = document.getElementById('statDislikeList');
    const disEntries = Object.entries(summary.dislikeStats || {}).sort((a, b) => b[1] - a[1]);
    if (disEntries.length === 0) {
      disList.innerHTML = '<div class="empty-tip">大家都很隨和、無忌口！🎉</div>';
    } else {
      disList.innerHTML = disEntries.map(([name, count]) => `
        <span class="cloud-chip dislike">⚠️ ${escapeHtml(name)} <small>(${count}人避開)</small></span>
      `).join('');
    }

    // 表格清單
    const tableBody = document.getElementById('regTableBody');
    if (registrations.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="8" class="empty-cell" style="text-align:center; padding:16px;">目前還沒有同學報名，快當第一個！🐮</td></tr>';
    } else {
      tableBody.innerHTML = registrations.map(r => `
        <tr>
          <td><strong>${escapeHtml(r.name)}</strong></td>
          <td><span style="color:#C53030; font-weight:800;">${r.count}</span> 位</td>
          <td><span style="font-weight:700; color:#2B6CB0; background:#EBF8FF; padding:3px 8px; border-radius:6px;">${escapeHtml(r.arrivalTime || '14:00')}</span></td>
          <td>${escapeHtml(r.soup || '-')}</td>
          <td>${escapeHtml(r.ingredients || '-')}</td>
          <td><span style="color:#DD6B20;">${escapeHtml(r.dislikes || '無')}</span></td>
          <td><small style="color:#A0AEC0;">${escapeHtml(r.updatedAt || r.createdAt || '')}</small></td>
          <td style="text-align:center;">
            <button type="button" class="btn-delete-reg" data-id="${r.id}" data-name="${escapeHtml(r.name)}" title="主辦人權限：刪除此筆紀錄">
              🗑️ 刪除
            </button>
          </td>
        </tr>
      `).join('');
    }

    // 綁定刪除按鈕事件 (事件委派)
    if (!tableBody.dataset.hasDeleteListener) {
      tableBody.dataset.hasDeleteListener = 'true';
      tableBody.addEventListener('click', async (e) => {
        const btn = e.target.closest('.btn-delete-reg');
        if (!btn) return;

        const regId = btn.getAttribute('data-id');
        const regName = btn.getAttribute('data-name');

        if (!confirm(`確定要刪除「${regName}」的這筆報名資料嗎？（刪除後人數與食材統計將自動重算）`)) {
          return;
        }

        try {
          const res = await fetch('/api/admin/delete-registration', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              authKey: currentAdminAuth || '1',
              id: regId,
              name: regName
            })
          });

          if (!res.ok) {
            if (res.status === 404) {
              showToast('⚠️ 伺服器程式已更新，請將黑底視窗關閉重新雙擊 start.bat 即可生效！', 'error');
            } else {
              showToast('刪除失敗，請檢查主辦人金鑰權限', 'error');
            }
            return;
          }

          const result = await res.json();
          showToast(result.message || '已成功刪除該筆資料！', 'update');
          playTone(440, 0.1);
          // 重新載入主辦人數據與首頁總人數
          loadAdminStats(currentAdminAuth || '1');
          loadPublicStats();
        } catch (err) {
          showToast('連線失敗，請確認伺服器黑底視窗是否正常運行', 'error');
        }
      });
    }

    return true;
  } catch (err) {
    console.error('載入主辦人數據失敗:', err);
    return false;
  }
}

/* ========================================================
   7. 可愛牛牛特遣隊點擊與音效
======================================================== */
function initCowInteractions() {
  const cowBoxes = document.querySelectorAll('.cow-interactive-box');
  const quotes = [
    "哞～～～！肉片準備下鍋啦！🥩",
    "阿瓦隆誰是莫德雷德！快自首！🎲",
    "重複報名會自動幫你更新唷！別擔心填錯！💡",
    "新竹東區自由曲線，12/26 準時見！📍",
    "到大門警衛室報找「甯甯」就能進來囉！🔔",
    "聖誕禮物盒已經包裝好囉，大家準備好了嗎！🎁",
    "這首歌我一定搶得到麥克風！🎤🎶",
    "熱紅酒跟熱可可管夠！冬天就是要暖暖的！☕"
  ];

  cowBoxes.forEach((box, idx) => {
    box.addEventListener('click', () => {
      // 隨機搖晃動畫
      box.style.transform = 'scale(1.15) rotate(' + (Math.random() > 0.5 ? 8 : -8) + 'deg)';
      setTimeout(() => { box.style.transform = ''; }, 300);

      // 播放音效
      playCowMooTone();

      // 隨機更換對話
      const dialogue = box.querySelector('.cow-dialogue');
      if (dialogue) {
        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        dialogue.textContent = randomQuote;
      }
    });
  });
}

/* ========================================================
   8. Web Audio API 音效生成器 (免載音訊檔案)
======================================================== */
let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq, duration) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // 忽略不支援瀏覽器
  }
}

function playCheerSound() {
  // 和弦跳動音
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.2), i * 90);
  });
}

function playCowMooTone() {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    // 哞～音調：從 220Hz 緩降至 130Hz
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(130, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch (e) {}
}

/* ========================================================
   9. 通用工具函式 (Toast, HTML Escape)
======================================================== */
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icon = type === 'update' ? '🔄' : (type === 'error' ? '⚠️' : '🎉');
  toast.innerHTML = `<span>${icon}</span> <span>${escapeHtml(message)}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
