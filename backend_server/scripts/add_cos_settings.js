const db = require('./db/connection');

async function initCosConfig() {
  const configs = [
    { key: 'cos_enabled', value: '1', desc: '是否开启COS云存储加速(1是，0否)' },
    { key: 'cos_base_url', value: '', desc: '腾讯云COS加速公网URL，末尾不要带斜杠(例如: https://xxx.cos.ap-guangzhou.myqcloud.com)' },
    { key: 'cos_bucket', value: '', desc: '腾讯云COS存储桶名字(例如: dowell-1250000000)' },
    { key: 'cos_region', value: '', desc: '腾讯云COS地域(例如: ap-guangzhou)' },
    { key: 'cos_secret_id', value: '', desc: '腾讯云COS SecretId' },
    { key: 'cos_secret_key', value: '', desc: '腾讯云COS SecretKey' }
  ];

  try {
    for (const c of configs) {
      await db.query(
        'INSERT IGNORE INTO system_settings (setting_key, setting_value, description) VALUES (?, ?, ?)',
        [c.key, c.value, c.desc]
      );
    }
    console.log('✅ COS 初始化配置键已添加进数据库');
  } catch (err) {
    console.error('❌ 添加配置失败:', err.message);
  } finally {
    process.exit(0);
  }
}

initCosConfig();
