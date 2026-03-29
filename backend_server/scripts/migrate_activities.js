const axios = require('axios');
const fs = require('fs');
const path = require('path');
const db = require('../db/connection');
const COS = require('cos-nodejs-sdk-v5');

async function run() {
  const [settings] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const config = {};
  settings.forEach(s => config[s.setting_key] = s.setting_value);

  if (!config.cos_enabled || config.cos_enabled === '0' || !config.cos_secret_id) {
    console.log('❌ 未配置或未开启 COS！请先在后台系统设置页面填好 COS 密钥兵保存后重试。');
    process.exit(1);
  }

  const cos = new COS({
    SecretId: config.cos_secret_id,
    SecretKey: config.cos_secret_key,
  });

  const [announcements] = await db.query('SELECT * FROM announcements WHERE image_url LIKE "%unsplash%" OR image_url NOT LIKE "%cos%"');
  console.log(`🔍 找到 ${announcements.length} 个需要迁移的历史活动图...`);

  const tmpdir = path.join(__dirname, '../public/images/activities');
  if (!fs.existsSync(tmpdir)) {
    fs.mkdirSync(tmpdir, { recursive: true });
  }

  for (const act of announcements) {
    if (!act.image_url || !act.image_url.startsWith('http')) continue;

    console.log(`⬇️ 正在下载: ${act.title}`);
    const localPath = path.join(tmpdir, `tmp_act_${act.id}.jpg`);
    
    try {
      const response = await axios({ url: act.image_url, method: 'GET', responseType: 'stream' });
      const writer = fs.createWriteStream(localPath);
      response.data.pipe(writer);
      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      console.log(`☁️ 正在同步到腾讯云 COS...`);
      const filename = `history_act_${act.id}.jpg`;
      await new Promise((resolve, reject) => {
        cos.putObject({
          Bucket: config.cos_bucket,
          Region: config.cos_region,
          Key: `activities/${filename}`,
          StorageClass: 'STANDARD',
          Body: fs.createReadStream(localPath),
        }, (err, data) => {
          if (err) reject(err); else resolve();
        });
      });

      const finalUrl = `${config.cos_base_url}/activities/${filename}`;
      await db.query('UPDATE announcements SET image_url = ? WHERE id = ?', [finalUrl, act.id]);
      console.log(`✅ 已迁移成功: ${finalUrl}`);
      
      fs.unlinkSync(localPath);
    } catch (e) {
      console.error(`❌ 处理 ${act.title} 失败:`, e.message);
    }
  }

  console.log('🎉 历史活动图全部无缝同步至 COS 完成！数据库已经自动更新。');
  process.exit(0);
}

run();
