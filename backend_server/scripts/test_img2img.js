// 测试优化后的五角布局 + AI精修
const { composeTrayImage } = require('./services/trayComposite');
const mysql = require('mysql2/promise');
const https = require('https');
const fs = require('fs');
const path = require('path');

async function test() {
  const testTray = {
    drink:     { image_file: 'black_饮品_黑豆水.png',           name: '黑豆水' },
    meat:      { image_file: 'yellow_荤菜_番茄土豆炖牛腩.png',   name: '番茄土豆炖牛腩' },
    vegetable: { image_file: 'green_素菜_西葫芦炒鸡蛋.png',     name: '西葫芦炒鸡蛋' },
    fruit:     { image_file: 'green_水果_青苹果.png',           name: '青苹果' },
    staple:    { image_file: 'yellow_主食_窝窝头.png',           name: '窝窝头' }
  };
  
  // 删除旧测试文件
  try { fs.unlinkSync('./public/images/trays/tray_v2_rough.png'); } catch(e) {}
  try { fs.unlinkSync('./public/images/trays/tray_v2_final.png'); } catch(e) {}

  console.log('Step1: Sharp 五角均匀布局...');
  const roughPath = await composeTrayImage(testTray, 'v2_rough');
  console.log('粗合成:', roughPath);
  
  const roughFullPath = path.join(__dirname, 'public', roughPath);
  const imageBase64 = 'data:image/png;base64,' + fs.readFileSync(roughFullPath).toString('base64');
  console.log('Base64:', Math.round(imageBase64.length / 1024), 'KB');

  const db = await mysql.createConnection({ host: 'localhost', user: 'root', password: '123456', database: 'dowell' });
  const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const s = {};
  rows.forEach(r => s[r.setting_key] = r.setting_value);

  const prompt = '以这张图片为基准进行美化。一个木质圆形餐盘上均匀摆放着五道菜品，每道菜用白色小碟盛放。严格保持每道菜的位置、种类和摆放布局不变，仅增强画面的光影质感：添加柔和的自然侧光、真实的投射阴影、木纹细节和食物质感。俯视视角，高端美食摄影风格，画面干净温馨。';
  
  console.log('\nStep2: AI 图生图精修...');
  const body = JSON.stringify({
    model: s.ai_model_name, prompt, image: [imageBase64], size: '1920x1920', response_format: 'url', watermark: false
  });
  const options = {
    hostname: 'ark.cn-beijing.volces.com', path: '/api/v3/images/generations', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.volcengine_api_key, 'Content-Length': Buffer.byteLength(body) }
  };

  const req = https.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('HTTP', res.statusCode);
      try {
        const result = JSON.parse(data);
        if (result.data && result.data[0] && result.data[0].url) {
          console.log('✅ 成功!');
          const file = fs.createWriteStream('./public/images/trays/tray_v2_final.png');
          https.get(result.data[0].url, (resp) => {
            resp.pipe(file);
            file.on('finish', () => { console.log('已保存: tray_v2_final.png'); db.end(); });
          });
        } else { console.log('Resp:', JSON.stringify(result, null, 2).substring(0, 500)); db.end(); }
      } catch (e) { console.log('Raw:', data.substring(0, 500)); db.end(); }
    });
  });
  req.on('error', (e) => { console.error('FAIL:', e.message); db.end(); });
  req.write(body);
  req.end();
}
test();
