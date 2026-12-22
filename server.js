// 零外部相依 (Zero Dependencies) 的純 Node.js 原生伺服器
// 無需 npm install，隨點即用！
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const gameEngine = require('./game-engine');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const REG_FILE = path.join(DATA_DIR, 'registrations.json');
const DONATION_FILE = path.join(DATA_DIR, 'donations.json');

// Google Sheets 雲端資料庫接口 (支援環境變數覆蓋)
const GOOGLE_SHEET_URL = process.env.GOOGLE_SHEET_URL || 'https://script.google.com/macros/s/AKfycbz5Izlk0riyhhzW4DFrVnRgfUFR3sFdlfarIHjNxk4nq1iMxJjfKxLlNui0JY8q2kSV/exec';

// 正規化抵達時間 (防止試算表自動轉為 Date 字串)
function normalizeArrivalTime(val) {
  const str = String(val || '');
  if (str.includes('18:00')) return '18:00';
  return '14:00';
}

// 記錄是否已成功從 Google 試算表同步過基準資料 (防呆鎖)
let hasSyncedFromSheet = false;

// 同步資料至 Google Sheets
async function syncToGoogleSheet(payload) {
  if (!GOOGLE_SHEET_URL) return;
  if (!hasSyncedFromSheet) {
    console.warn('⚠️ 尚未成功從 Google 試算表取得基準資料，已阻止覆蓋寫回以保護遠端名單！');
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GOOGLE_SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!res.ok) {
      console.error('Google Sheet POST 失敗:', res.status);
    }
  } catch (err) {
    console.error('Google Sheet 同步發生錯誤 (已保留本地快取):', err.message);
  } finally {
    clearTimeout(timer);
  }
}

// 開機時從 Google Sheets 載入最新資料還原本地快取
let initialSyncPromise = Promise.resolve();
async function initSyncFromGoogleSheet() {
  if (!GOOGLE_SHEET_URL) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    console.log('☁️ 正在從 Google 試算表同步最新名單與斗內資料...');
    const res = await fetch(GOOGLE_SHEET_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data && data.status === 'success') {
      if (Array.isArray(data.registrations)) {
        const cleanedReg = data.registrations.map(r => ({
          ...r,
          count: parseInt(r.count, 10) || 1,
          arrivalTime: normalizeArrivalTime(r.arrivalTime)
        }));
        writeJson(REG_FILE, cleanedReg);
      }
      if (Array.isArray(data.donations)) {
        writeJson(DONATION_FILE, data.donations);
      }
      hasSyncedFromSheet = true;
      console.log(`✅ Google 試算表同步完成！(報名 ${(data.registrations || []).length} 組, 斗內 ${(data.donations || []).length} 筆)`);
    }
  } catch (err) {
    console.warn('⚠️ 開機無法連線 Google 試算表，暫時使用本地快取檔案:', err.message);
  } finally {
    clearTimeout(timer);
  }
}

// 寫入前雙重防呆鎖：若先前尚未同步成功，寫入前先強制補拉一次遠端資料
async function ensureSyncedBeforeWrite() {
  if (hasSyncedFromSheet) return true;
  await initSyncFromGoogleSheet();
  return hasSyncedFromSheet;
}

// MIME 類型對照
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v'
};

// 輔助讀寫 JSON 檔案
function readJson(filePath, defaultVal = []) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultVal, null, 2), 'utf-8');
      return defaultVal;
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data || '[]');
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return defaultVal;
  }
}

function writeJson(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
    return false;
  }
}

// 格式化當前時間 (台北時間)
function getNowString() {
  const now = new Date();
  return now.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false });
}

// 解析 Request Body
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', err => reject(err));
  });
}

// 建立 HTTP 伺服器
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  // 設置通用 CORS 與安全標頭
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // --- 派對同步劇本殺遊戲專屬路由 (獨立於報名資料庫，極速回應) ---
  const sendGameJson = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  };

  if (pathname === '/game' && method === 'GET') {
    const gameHtml = path.join(PUBLIC_DIR, 'game.html');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });
    fs.createReadStream(gameHtml).pipe(res);
    return;
  }

  if (pathname === '/origin' && method === 'GET') {
    const originHtml = path.join(PUBLIC_DIR, 'origin.html');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });
    fs.createReadStream(originHtml).pipe(res);
    return;
  }

  if (pathname === '/api/game/state' && method === 'GET') {
    const playerName = parsedUrl.query.name || '';
    return sendGameJson(200, gameEngine.getPlayerState(playerName));
  }

  if (pathname === '/api/game/join' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.joinPlayer(body.name);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/action' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.submitAction(body.name, body.actionId, body.targetKey, body.guess || body.code);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/admin/state' && method === 'GET') {
    const authKey = parsedUrl.query.auth || '';
    const result = gameEngine.getAdminState(authKey);
    return sendGameJson(result.ok ? 200 : 401, result);
  }

  if (pathname === '/api/game/admin/select-story' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.selectStory(body.authKey, body.storyId);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/admin/set-difficulty' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.setDifficulty(body.authKey, body.difficulty);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/admin/set-max-rounds' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.setMaxRounds(body.authKey, body.maxRounds);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/admin/start' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.startGame(body.authKey);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/admin/next' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.nextRound(body.authKey);
    return sendGameJson(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/game/admin/reset' && method === 'POST') {
    const body = await getRequestBody(req);
    const GAME_ADMIN_KEYS = ['1234'];
    if (!GAME_ADMIN_KEYS.includes(body.authKey)) {
      return sendGameJson(401, { ok: false, error: '僅限遊戲管理員密碼（1234）可重置房間！' });
    }
    gameEngine.resetToLobby(body.storyId || gameEngine.storyId);
    return sendGameJson(200, { ok: true });
  }

  if (pathname === '/api/game/admin/clear-players' && method === 'POST') {
    const body = await getRequestBody(req);
    const result = gameEngine.clearPlayers(body.authKey);
    return sendGameJson(result.ok ? 200 : 401, result);
  }

  // --- API 路由處理 ---
  if (pathname.startsWith('/api/')) {
    await initialSyncPromise;
    if (method === 'POST') {
      await ensureSyncedBeforeWrite();
    }
  }
  
  // 1. GET /api/public-stats (一般同學公開數據：僅顯示總人數，不外洩個人名單)
  if (pathname === '/api/public-stats' && method === 'GET') {
    const registrations = readJson(REG_FILE, []);
    let totalPeople = 0;
    registrations.forEach(r => {
      totalPeople += (parseInt(r.count, 10) || 1);
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      totalRegistrations: registrations.length,
      totalPeople
    }));
    return;
  }

  // 2. GET /api/admin/registrations (主辦人密碼專區：需要通行密碼)
  if (pathname === '/api/admin/registrations' && method === 'GET') {
    const authKey = parsedUrl.query.auth || '';
    const ADMIN_KEYS = ['1', '1226', 'ningning', '8888'];

    if (!ADMIN_KEYS.includes(authKey)) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '密碼錯誤！此為牛牛旅行社主辦人（甯甯）專屬後台。' }));
      return;
    }

    const registrations = readJson(REG_FILE, []);
    let totalPeople = 0;
    const soupStats = {};
    const ingredientStats = {};
    const dislikeStats = {};

    registrations.forEach(r => {
      const count = parseInt(r.count, 10) || 1;
      totalPeople += count;

      if (r.soup) {
        const soups = Array.isArray(r.soup) ? r.soup : r.soup.split(/[,，、\s]+/);
        soups.forEach(s => {
          const trimmed = s.trim();
          if (trimmed) soupStats[trimmed] = (soupStats[trimmed] || 0) + 1;
        });
      }

      if (r.ingredients) {
        const ingList = Array.isArray(r.ingredients) ? r.ingredients : r.ingredients.split(/[,，、\s]+/);
        ingList.forEach(item => {
          const trimmed = item.trim();
          if (trimmed) ingredientStats[trimmed] = (ingredientStats[trimmed] || 0) + 1;
        });
      }

      if (r.dislikes) {
        const disList = Array.isArray(r.dislikes) ? r.dislikes : r.dislikes.split(/[,，、\s]+/);
        disList.forEach(item => {
          const trimmed = item.trim();
          if (trimmed) dislikeStats[trimmed] = (dislikeStats[trimmed] || 0) + 1;
        });
      }
    });

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      registrations,
      summary: {
        totalRegistrations: registrations.length,
        totalPeople,
        soupStats,
        ingredientStats,
        dislikeStats
      }
    }));
    return;
  }

  // 3. POST /api/admin/delete-registration (主辦人專用：刪除報名紀錄)
  if (pathname === '/api/admin/delete-registration' && method === 'POST') {
    const body = await getRequestBody(req);
    const { authKey, id, name } = body;
    const ADMIN_KEYS = ['1', '1226', 'ningning', '8888'];

    if (!ADMIN_KEYS.includes(authKey)) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '權限不足！無刪除授權。' }));
      return;
    }

    let registrations = readJson(REG_FILE, []);
    const initialLen = registrations.length;

    // 依據 id 或 name 進行精確刪除
    registrations = registrations.filter(r => {
      if (id && r.id === id) return false;
      if (name && r.name.toLowerCase() === name.toLowerCase()) return false;
      return true;
    });

    writeJson(REG_FILE, registrations);
    await syncToGoogleSheet({ registrations });

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      status: 'success',
      message: registrations.length < initialLen ? '已成功刪除該筆報名紀錄！' : '查無該筆紀錄',
      deletedCount: initialLen - registrations.length
    }));
    return;
  }

  // 3-2. POST /api/admin/delete-donation (主辦人專用：刪除斗內紀錄)
  if (pathname === '/api/admin/delete-donation' && method === 'POST') {
    const body = await getRequestBody(req);
    const { authKey, id } = body;
    const ADMIN_KEYS = ['1', '1226', 'ningning', '8888'];

    if (!ADMIN_KEYS.includes(authKey)) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '權限不足！無刪除授權。' }));
      return;
    }

    let donations = readJson(DONATION_FILE, []);
    const initialLen = donations.length;

    donations = donations.filter(d => {
      if (id && d.id === id) return false;
      return true;
    });

    writeJson(DONATION_FILE, donations);
    await syncToGoogleSheet({ donations });

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      status: 'success',
      message: donations.length < initialLen ? '已成功刪除該筆斗內紀錄！' : '查無該筆紀錄',
      deletedCount: initialLen - donations.length
    }));
    return;
  }

  // 舊 API 相容保留（重定向至公開安全統計）
  if (pathname === '/api/registrations' && method === 'GET') {
    const registrations = readJson(REG_FILE, []);
    let totalPeople = 0;
    registrations.forEach(r => {
      totalPeople += (parseInt(r.count, 10) || 1);
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      registrations: [], // 保護名單不回傳
      summary: {
        totalRegistrations: registrations.length,
        totalPeople,
        soupStats: {},
        ingredientStats: {},
        dislikeStats: {}
      }
    }));
    return;
  }

  // 2. POST /api/register (送出報名 / 重複姓名自動覆蓋)
  if (pathname === '/api/register' && method === 'POST') {
    const body = await getRequestBody(req);
    const { name, count, arrivalTime, soup, ingredients, dislikes, comment } = body;

    if (!name || !name.trim()) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '請填寫姓名或綽號唷！🐮' }));
      return;
    }

    const cleanName = name.trim();
    const cleanCount = Math.max(1, parseInt(count, 10) || 1);
    const cleanArrival = arrivalTime === '18:00' ? '18:00' : '14:00';
    const registrations = readJson(REG_FILE, []);

    // 比對是否有相同姓名 (不分大小寫)
    const existingIndex = registrations.findIndex(
      r => r.name.toLowerCase() === cleanName.toLowerCase()
    );

    let isUpdate = false;
    const now = getNowString();

    const newEntry = {
      id: existingIndex >= 0 ? registrations[existingIndex].id : 'reg-' + Date.now(),
      name: cleanName,
      count: cleanCount,
      arrivalTime: cleanArrival,
      soup: (typeof soup === 'string') ? soup.trim() : '',
      ingredients: ingredients || '',
      dislikes: dislikes || '',
      comment: comment || '',
      updatedAt: now,
      createdAt: existingIndex >= 0 ? registrations[existingIndex].createdAt : now
    };

    if (existingIndex >= 0) {
      // 覆蓋舊資料
      registrations[existingIndex] = newEntry;
      isUpdate = true;
    } else {
      // 新增紀錄
      registrations.push(newEntry);
    }

    writeJson(REG_FILE, registrations);
    await syncToGoogleSheet({ registrations });

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      status: 'success',
      action: isUpdate ? 'updated' : 'created',
      message: isUpdate
        ? `【更新成功】已覆蓋更新「${cleanName}」的報名資料！`
        : `【報名成功】歡迎「${cleanName}」加入聖誕火鍋派對！🐮🍲`,
      data: newEntry
    }));
    return;
  }

  // 3. GET /api/donations (取得愛心斗內榜清單)
  if (pathname === '/api/donations' && method === 'GET') {
    const donations = readJson(DONATION_FILE, []);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ donations }));
    return;
  }

  // 4. POST /api/donations (新增愛心斗內項目)
  if (pathname === '/api/donations' && method === 'POST') {
    const body = await getRequestBody(req);
    const { donor, item, message } = body;

    if (!donor || !item) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '請填寫贊助人大名與斗內好康項目！' }));
      return;
    }

    const donations = readJson(DONATION_FILE, []);
    const newDonation = {
      id: 'don-' + Date.now(),
      donor: donor.trim(),
      item: item.trim(),
      message: (message || '').trim(),
      time: getNowString()
    };

    donations.unshift(newDonation);
    writeJson(DONATION_FILE, donations);
    await syncToGoogleSheet({ donations });

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      status: 'success',
      message: `感謝「${donor.trim()}」的熱情斗內！大家有福啦～🎉`,
      data: newDonation
    }));
    return;
  }

  // --- 靜態檔案伺服器處理 ---
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);

  // 安全檢查：防止路徑跳脫
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // 找不到檔案回傳 404
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes'
    };
    if (['.html', '.js', '.css'].includes(ext)) {
      headers['Cache-Control'] = 'no-store, no-cache, must-revalidate';
    }

    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
      if (isNaN(start) || start >= stats.size || end >= stats.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${stats.size}` });
        res.end();
        return;
      }
      const chunksize = (end - start) + 1;
      res.writeHead(206, {
        ...headers,
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Content-Length': chunksize
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    headers['Content-Length'] = stats.size;
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`🐮 聖誕火鍋派對伺服器已就緒！http://localhost:${PORT}`);
  initialSyncPromise = initSyncFromGoogleSheet();
});
