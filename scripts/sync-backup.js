// ========================================================
// 2026 聖誕火鍋派對 - 線上資料自動同步與備份腳本
// ========================================================
const https = require('https');
const fs = require('fs');
const path = require('path');

const RENDER_BASE_URL = 'https://two026xmasparty.onrender.com';
const ADMIN_KEY = '1';

const DATA_DIR = path.join(__dirname, '..', 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const REG_FILE = path.join(DATA_DIR, 'registrations.json');
const DON_FILE = path.join(DATA_DIR, 'donations.json');

// 確保目錄存在
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

function getTimestamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  const Y = d.getFullYear();
  const M = pad(d.getMonth() + 1);
  const D = pad(d.getDate());
  const h = pad(d.getHours());
  const m = pad(d.getMinutes());
  const s = pad(d.getSeconds());
  return `${Y}${M}${D}_${h}${m}${s}`;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(JSON.parse(data));
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function runSync() {
  console.log('========================================================');
  console.log('🐮 牛牛旅行社 - 線上資料同步與備份工具');
  console.log(`📡 目標伺服器: ${RENDER_BASE_URL}`);
  console.log('========================================================\n');

  try {
    console.log('⏳ 正在連線 Render 下載最新報名名單與斗內資料...');
    
    // 1. 下載報名資料 (帶主辦人金鑰以取得完整名單)
    const regUrl = `${RENDER_BASE_URL}/api/admin/registrations?auth=${encodeURIComponent(ADMIN_KEY)}`;
    const regData = await fetchJson(regUrl);
    const registrations = regData.registrations || [];

    // 2. 下載斗內資料
    const donUrl = `${RENDER_BASE_URL}/api/donations`;
    const donData = await fetchJson(donUrl);
    const donations = donData.donations || [];

    // 3. 寫入本地工作資料 (供下次 push 隨附最新資料)
    fs.writeFileSync(REG_FILE, JSON.stringify(registrations, null, 2), 'utf8');
    fs.writeFileSync(DON_FILE, JSON.stringify(donations, null, 2), 'utf8');

    // 4. 同步儲存一份帶時間戳記的歷史備份檔 (安全雙重防護)
    const ts = getTimestamp();
    const backupRegFile = path.join(BACKUP_DIR, `registrations_${ts}.json`);
    const backupDonFile = path.join(BACKUP_DIR, `donations_${ts}.json`);
    fs.writeFileSync(backupRegFile, JSON.stringify(registrations, null, 2), 'utf8');
    fs.writeFileSync(backupDonFile, JSON.stringify(donations, null, 2), 'utf8');

    console.log('\n🎉 【同步完成！資料安全入庫】');
    console.log(`📋 最新報名組數: ${registrations.length} 組`);
    console.log(`🎁 最新斗內筆數: ${donations.length} 筆`);
    console.log(`📁 本地最新檔案: data/registrations.json, data/donations.json`);
    console.log(`💾 歷史快照存檔: data/backups/registrations_${ts}.json\n`);
    console.log('👉 現在您的本地檔案已經與線上最新資料完全同步！');
    console.log('👉 下次升級 push 時，這些最新名單就會一起推上 Render，完全不怕掉資料！\n');
  } catch (err) {
    console.error('\n❌ 同步失敗:', err.message);
    console.error('💡 提示: 若 Render 伺服器正在休眠，首次喚醒需要約 30 秒，請稍後再次嘗試。');
    process.exit(1);
  }
}

runSync();
