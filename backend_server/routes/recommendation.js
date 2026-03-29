const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const { authToken } = require('../middleware/auth');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const COS = require('cos-nodejs-sdk-v5');

const FOODS_DIR = path.resolve(__dirname, '../../food_images_named');
const TRAY_BG = path.join(__dirname, '../public/images/tray_background.png');
const TRAYS_DIR = path.join(__dirname, '../public/images/trays');

// 图片转 base64 (data URI)
function toBase64(filePath) {
  return 'data:image/png;base64,' + fs.readFileSync(filePath).toString('base64');
}

// 调用火山引擎多图合成 API
function callVolcengineMultiImg(apiKey, model, prompt, images) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model, prompt, image: images, size: '1920x1920', response_format: 'url', watermark: false
    });
    const options = {
      hostname: 'ark.cn-beijing.volces.com', path: '/api/v3/images/generations', method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey,
        'Content-Length': Buffer.byteLength(body)
      }
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          if (result.data && result.data.length > 0 && result.data[0].url) {
            resolve(result.data[0].url);
          } else {
            reject(new Error('AI合成失败: ' + JSON.stringify(result).substring(0, 300)));
          }
        } catch (e) { reject(new Error('解析AI响应失败')); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// 下载远程图片到本地
function downloadImage(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    https.get(url, (res) => {
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', (err) => {
      fs.unlink(destPath, () => { }); reject(err);
    });
  });
}

// 获取系统设置
async function getSettings() {
  const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const s = {};
  rows.forEach(r => s[r.setting_key] = r.setting_value);
  return s;
}

// 上传到COS的辅助函数
async function uploadToCos(filePath, filename, settings) {
  return new Promise((resolve, reject) => {
    const cos = new COS({
      SecretId: settings.cos_secret_id,
      SecretKey: settings.cos_secret_key,
    });
    cos.putObject({
      Bucket: settings.cos_bucket,
      Region: settings.cos_region,
      Key: `ai-trays/${filename}`,
      StorageClass: 'STANDARD',
      Body: fs.createReadStream(filePath),
    }, function(err, data) {
      if (err) return reject(err);
      resolve(`${settings.cos_base_url}/ai-trays/${filename}`);
    });
  });
}

router.post('/daily', authToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const settings = await getSettings();

    // 1. 获取用户最偏颇的体质
    const [results] = await db.query(
      'SELECT top_results_json, main_type FROM constitution_results WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    if (results.length === 0) {
      return res.status(400).json({ code: 1, msg: '请先完成体质测试' });
    }
    const mainType = results[0].main_type || '平和质';

    // 2-4: 体质+天气 → 颜色 → 食物
    const CONSTITUTION_COLORS = {
      '气虚质': ['yellow', 'black', 'white'], '阳虚质': ['yellow', 'black'],
      '阴虚质': ['red', 'yellow', 'green', 'black', 'white'], '痰湿质': ['yellow', 'black', 'white'],
      '湿热质': ['yellow', 'green'], '血瘀质': ['red', 'yellow', 'green'],
      '气郁质': ['red', 'green'], '特禀质': ['yellow', 'black'],
      '平和质': ['red', 'yellow', 'green', 'black', 'white']
    };
    const wuqi = req.body.wuqi || '平';
    const WUQI_COLORS = {
      '风': ['green'], '暑': ['red', 'white'], '湿': ['yellow'], '燥': ['white'], '寒': ['black'], '平': []
    };
    let mergedColors = [...new Set([...(CONSTITUTION_COLORS[mainType] || []), ...(WUQI_COLORS[wuqi] || [])])];
    if (mergedColors.length === 0) mergedColors = ['red', 'yellow', 'green', 'black', 'white'];

    const ALL_REGIONS = ['drink', 'meat', 'vegetable', 'fruit', 'staple'];
    let availableRegions = [...ALL_REGIONS];
    for (let i = availableRegions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableRegions[i], availableRegions[j]] = [availableRegions[j], availableRegions[i]];
    }
    const regionColors = {};
    const colorsToAssign = mergedColors.slice(0, 5);
    for (const color of colorsToAssign) { regionColors[availableRegions.pop()] = color; }
    for (const region of availableRegions) { regionColors[region] = mergedColors[Math.floor(Math.random() * mergedColors.length)]; }

    // 5. 从数据库获取对应食物
    const tray = {};
    for (const region of ALL_REGIONS) {
      let [foods] = await db.query(
        'SELECT * FROM food_recommendations WHERE color = ? AND category = ? ORDER BY RAND() LIMIT 1',
        [regionColors[region], region]
      );
      if (foods.length === 0) {
        [foods] = await db.query('SELECT * FROM food_recommendations WHERE category = ? ORDER BY RAND() LIMIT 1', [region]);
      }
      if (foods.length > 0) {
        if (settings.cos_enabled === '1' && settings.cos_base_url) {
          foods[0].image_url = `${settings.cos_base_url}/food_images_named/${foods[0].image_file}`;
        } else {
          foods[0].image_url = `${req.protocol}://${req.get('host')}/images/foods/${foods[0].image_file}`;
        }
        tray[region] = foods[0];
      } else { tray[region] = null; }
    }

    // 6. 多图直发 AI 合成（餐盘 + 5道菜 = 6张图）
    let aiTrayImageUrl = null;
    try {
      const foodIds = ALL_REGIONS.map(r => tray[r] ? tray[r].id : 0).sort().join('-');
      const trayHash = crypto.createHash('md5').update(foodIds).digest('hex');

      // 查缓存
      const [cached] = await db.query('SELECT image_url FROM ai_generated_trays WHERE tray_hash = ?', [trayHash]);
      if (cached.length > 0) {
        aiTrayImageUrl = cached[0].image_url;
        console.log('[Tray] 缓存命中:', trayHash);
      } else {
        console.log('[Tray] 多图AI合成, 6张图直发...');

        // 准备 6 张 base64 图片: 餐盘底 + 5道菜
        const images = [toBase64(TRAY_BG)];
        for (const region of ALL_REGIONS) {
          if (tray[region] && tray[region].image_file) {
            const foodPath = path.join(FOODS_DIR, tray[region].image_file);
            if (fs.existsSync(foodPath)) {
              images.push(toBase64(foodPath));
            }
          }
        }

        const apiKey = settings.volcengine_api_key;
        const model = settings.ai_model_name || 'doubao-seedream-5-0-260128';

        const foodNames = ALL_REGIONS.map(r => tray[r] ? tray[r].name : '').filter(Boolean).join('、');
        const foodDescs = [];
        if (tray.drink) foodDescs.push(`1.一杯${tray.drink.name}（玻璃杯）`);
        if (tray.meat) foodDescs.push(`2.一盘${tray.meat.name}（白色深盘）`);
        if (tray.vegetable) foodDescs.push(`3.一碗${tray.vegetable.name}（白色圆碗）`);
        if (tray.fruit) foodDescs.push(`4.一碟${tray.fruit.name}（白色小碟）`);
        if (tray.staple) foodDescs.push(`5.一份${tray.staple.name}（白色小碗）`);
        const prompt = `参考提供的图片，在木质D字形餐盘（左下有直线切口）上摆放食物。严格只放以下5样，绝对不允许重复任何一道菜：${foodDescs.join('，')}。画面中必须恰好5个容器，多一个少一个都不行。俯视视角，真实自然光线，柔和阴影，高端美食摄影，浅灰色桌面。`;

        const aiUrl = await callVolcengineMultiImg(apiKey, model, prompt, images);

        // 下载到本地
        if (!fs.existsSync(TRAYS_DIR)) fs.mkdirSync(TRAYS_DIR, { recursive: true });
        const filename = `tray_${trayHash}.png`;
        const localPath = path.join(TRAYS_DIR, filename);
        await downloadImage(aiUrl, localPath);

        let finalUrl = `/images/trays/${filename}`; // 默认走本地

        // 如果配置了 COS，直接全自动同步上传
        if (settings.cos_enabled === '1' && settings.cos_secret_id && settings.cos_secret_key) {
          try {
            console.log('[COS] 正在自动上传到云存储...');
            finalUrl = await uploadToCos(localPath, filename, settings);
            console.log('[COS] 上传成功:', finalUrl);
          } catch (e) {
            console.error('[COS] 上传失败，降级使用本地URL:', e.message);
          }
        }

        await db.query(
          'INSERT INTO ai_generated_trays (tray_hash, image_url, prompt_used, ai_provider) VALUES (?, ?, ?, ?)',
          [trayHash, finalUrl, `多图合成 | ${foodNames}`, 'volcengine_multi']
        );
        aiTrayImageUrl = finalUrl;
        console.log('[Tray] 最终图片地址:', aiTrayImageUrl);
      }
    } catch (aiErr) {
      console.error('[Tray] 合成失败:', aiErr.message);
    }

    res.json({
      code: 0,
      data: {
        constitution: mainType, wuqi, mergedColors, tray,
        aiTrayImage: aiTrayImageUrl ? (aiTrayImageUrl.startsWith('http') ? aiTrayImageUrl : `${req.protocol}://${req.get('host')}${aiTrayImageUrl}`) : null
      }
    });
  } catch (error) {
    console.error('获取饮食推荐失败:', error);
    res.status(500).json({ code: 1, msg: '服务器错误' });
  }
});

module.exports = router;
