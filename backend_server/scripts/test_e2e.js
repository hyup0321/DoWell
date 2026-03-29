// 端到端测试-v4：强力不重复 prompt
const mysql = require('mysql2/promise');
const https = require('https');
const fs = require('fs');
const path = require('path');

const FOODS_DIR = path.resolve(__dirname, '../food_images_named');
const TRAY_BG = path.join(__dirname, 'public/images/tray_background.png');
function toBase64(fp) { return 'data:image/png;base64,' + fs.readFileSync(fp).toString('base64'); }
function downloadImage(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, r => { r.pipe(file); file.on('finish', () => { file.close(); resolve(); }); })
      .on('error', e => { fs.unlink(dest, () => {}); reject(e); });
  });
}

async function test() {
  const db = await mysql.createConnection({ host: 'localhost', user: 'root', password: '123456', database: 'dowell' });
  const mergedColors = ['yellow', 'black', 'white'];
  const ALL_REGIONS = ['drink', 'meat', 'vegetable', 'fruit', 'staple'];
  let availableRegions = [...ALL_REGIONS];
  for (let i = availableRegions.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [availableRegions[i], availableRegions[j]] = [availableRegions[j], availableRegions[i]]; }
  const regionColors = {};
  const colorsToAssign = mergedColors.slice(0, 5);
  for (const color of colorsToAssign) { regionColors[availableRegions.pop()] = color; }
  for (const region of availableRegions) { regionColors[region] = mergedColors[Math.floor(Math.random() * mergedColors.length)]; }

  const tray = {};
  for (const region of ALL_REGIONS) {
    let [foods] = await db.query('SELECT * FROM food_recommendations WHERE color = ? AND category = ? ORDER BY RAND() LIMIT 1', [regionColors[region], region]);
    if (foods.length === 0) [foods] = await db.query('SELECT * FROM food_recommendations WHERE category = ? ORDER BY RAND() LIMIT 1', [region]);
    if (foods.length > 0) tray[region] = foods[0];
  }
  console.log('选中的菜品:');
  for (const r of ALL_REGIONS) console.log(`  ${r}: ${tray[r] ? tray[r].name : '无'}`);

  const images = [toBase64(TRAY_BG)];
  for (const r of ALL_REGIONS) {
    if (tray[r]) {
      const fp = path.join(FOODS_DIR, tray[r].image_file);
      if (fs.existsSync(fp)) images.push(toBase64(fp));
      else console.warn('缺失:', tray[r].image_file);
    }
  }

  const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const s = {}; rows.forEach(r => s[r.setting_key] = r.setting_value);

  const foodDescs = [];
  if (tray.drink) foodDescs.push(`1.一杯${tray.drink.name}（玻璃杯）`);
  if (tray.meat) foodDescs.push(`2.一盘${tray.meat.name}（白色深盘）`);
  if (tray.vegetable) foodDescs.push(`3.一碗${tray.vegetable.name}（白色圆碗）`);
  if (tray.fruit) foodDescs.push(`4.一碟${tray.fruit.name}（白色小碟）`);
  if (tray.staple) foodDescs.push(`5.一份${tray.staple.name}（白色小碗）`);
  const prompt = `参考提供的图片，在木质D字形餐盘（左下有直线切口）上摆放食物。严格只放以下5样，绝对不允许重复任何一道菜：${foodDescs.join('，')}。画面中必须恰好5个容器，多一个少一个都不行。俯视视角，真实自然光线，柔和阴影，高端美食摄影，浅灰色桌面。`;
  console.log('\nPrompt:', prompt.substring(0, 120) + '...');
  console.log('图片数:', images.length, '\n发起请求...');

  const body = JSON.stringify({ model: s.ai_model_name, prompt, image: images, size: '1920x1920', response_format: 'url', watermark: false });
  const options = { hostname: 'ark.cn-beijing.volces.com', path: '/api/v3/images/generations', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.volcengine_api_key, 'Content-Length': Buffer.byteLength(body) } };
  const req = https.request(options, (res) => {
    let data = ''; res.on('data', chunk => data += chunk);
    res.on('end', async () => {
      console.log('HTTP', res.statusCode);
      try {
        const result = JSON.parse(data);
        if (result.data && result.data[0] && result.data[0].url) {
          console.log('✅ 成功!');
          await downloadImage(result.data[0].url, './public/images/trays/tray_v4_test.png');
          console.log('已保存: tray_v4_test.png');
        } else console.log('Resp:', JSON.stringify(result, null, 2).substring(0, 500));
      } catch (e) { console.log('Raw:', data.substring(0, 500)); }
      db.end();
    });
  });
  req.on('error', e => { console.error('FAIL:', e.message); db.end(); });
  req.write(body); req.end();
}
test();
