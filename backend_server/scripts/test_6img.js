// 测试：6张图直发AI合成（不用sharp）
const mysql = require('mysql2/promise');
const https = require('https');
const fs = require('fs');
const path = require('path');

const FOODS_DIR = path.resolve(__dirname, '../food_images_named');
const TRAY_BG = path.join(__dirname, 'public/images/tray_background.png');

function toBase64(filePath) {
  return 'data:image/png;base64,' + fs.readFileSync(filePath).toString('base64');
}

async function test() {
  const db = await mysql.createConnection({ host: 'localhost', user: 'root', password: '123456', database: 'dowell' });
  const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const s = {};
  rows.forEach(r => s[r.setting_key] = r.setting_value);

  // 6 张图：餐盘底 + 5 道菜
  const images = [
    toBase64(TRAY_BG),
    toBase64(path.join(FOODS_DIR, 'black_饮品_黑豆水.png')),
    toBase64(path.join(FOODS_DIR, 'yellow_荤菜_番茄土豆炖牛腩.png')),
    toBase64(path.join(FOODS_DIR, 'green_素菜_西葫芦炒鸡蛋.png')),
    toBase64(path.join(FOODS_DIR, 'green_水果_青苹果.png')),
    toBase64(path.join(FOODS_DIR, 'yellow_主食_窝窝头.png')),
  ];

  console.log('图片数量:', images.length);
  console.log('总 base64 大小:', Math.round(images.reduce((a, b) => a + b.length, 0) / 1024), 'KB');

  const prompt = '将后面5张食物图片自然地摆放到第1张木质圆形餐盘上。每道菜用白色小碟或小碗盛放，合理均匀地分布在餐盘上。添加真实的自然光线和柔和阴影。俯视视角，高端美食摄影风格，浅灰色桌面背景，画面干净温馨。';

  console.log('Prompt:', prompt);
  console.log('\n发起请求...');

  const body = JSON.stringify({
    model: s.ai_model_name || 'doubao-seedream-5-0-260128',
    prompt,
    image: images,
    size: '1920x1920',
    response_format: 'url',
    watermark: false
  });

  console.log('请求体大小:', Math.round(body.length / 1024), 'KB');

  const options = {
    hostname: 'ark.cn-beijing.volces.com', path: '/api/v3/images/generations', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.volcengine_api_key, 'Content-Length': Buffer.byteLength(body) }
  };

  const req = https.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('\nHTTP', res.statusCode);
      try {
        const result = JSON.parse(data);
        if (result.data && result.data[0] && result.data[0].url) {
          console.log('✅ 成功!');
          const file = fs.createWriteStream('./public/images/trays/tray_6img_test.png');
          https.get(result.data[0].url, (resp) => {
            resp.pipe(file);
            file.on('finish', () => { console.log('已保存: tray_6img_test.png'); db.end(); });
          });
        } else {
          console.log('Response:', JSON.stringify(result, null, 2).substring(0, 800));
          db.end();
        }
      } catch (e) { console.log('Raw:', data.substring(0, 800)); db.end(); }
    });
  });
  req.on('error', (e) => { console.error('FAIL:', e.message); db.end(); });
  req.write(body);
  req.end();
}
test();
