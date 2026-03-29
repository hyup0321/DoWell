// 测试新 Prompt 的 AI 出图
const mysql = require('mysql2/promise');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

async function test() {
  const db = await mysql.createConnection({
    host: 'localhost', user: 'root', password: '123456', database: 'dowell'
  });
  const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const s = {};
  rows.forEach(r => s[r.setting_key] = r.setting_value);

  const prompt = s.ai_prompt_template
    .replace('{drink}', '黑豆水')
    .replace('{fruit}', '青苹果')
    .replace('{meat}', '番茄土豆炖牛腩')
    .replace('{vegetable}', '西葫芦炒鸡蛋')
    .replace('{staple}', '窝窝头');

  console.log('Prompt:', prompt);
  console.log('Model:', s.ai_model_name);

  const body = JSON.stringify({
    model: s.ai_model_name, prompt, size: '1920x1920', response_format: 'url', watermark: false
  });

  const options = {
    hostname: 'ark.cn-beijing.volces.com', path: '/api/v3/images/generations', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.volcengine_api_key, 'Content-Length': Buffer.byteLength(body) }
  };

  console.log('\n发起请求...');
  const req = https.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', async () => {
      console.log('HTTP', res.statusCode);
      try {
        const result = JSON.parse(data);
        if (result.data && result.data[0] && result.data[0].url) {
          const url = result.data[0].url;
          console.log('✅ 成功!');
          // 下载图片
          const file = fs.createWriteStream('./public/images/trays/ai_test.png');
          https.get(url, (resp) => {
            resp.pipe(file);
            file.on('finish', () => { console.log('已保存到 public/images/trays/ai_test.png'); db.end(); });
          });
        } else {
          console.log('Response:', JSON.stringify(result, null, 2).substring(0, 500));
          db.end();
        }
      } catch (e) { console.log('Raw:', data.substring(0, 500)); db.end(); }
    });
  });
  req.on('error', (e) => { console.error('FAIL:', e.message); db.end(); });
  req.write(body);
  req.end();
}
test();
