/**
 * 导入150道五色饮食推荐数据到MySQL
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const db = require('./connection');
const fs = require('fs');
const path = require('path');

const COLOR_MAP = { yellow: 'yellow', black: 'black', white: 'white', red: 'red', green: 'green' };
const CAT_MAP = { '饮品': 'drink', '荤菜': 'meat', '素菜': 'vegetable', '水果': 'fruit', '主食': 'staple' };

async function seed() {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'food_mapping_v2.json'), 'utf-8'));

  // 清空旧数据
  await db.query('DELETE FROM food_recommendations');

  let count = 0;
  for (const item of raw) {
    const color = COLOR_MAP[item.color];
    const category = CAT_MAP[item.category];
    if (!color || !category) {
      console.log(`跳过: ${item.name} (color=${item.color}, cat=${item.category})`);
      continue;
    }

    // 生成图片文件名
    const safeName = item.name.replace(/\s+/g, '_').replace(/[\/\\]/g, '_');
    const imageFile = `${item.color}_${item.category}_${safeName}.png`;

    await db.query(
      'INSERT INTO food_recommendations (name, color, category, image_file) VALUES (?, ?, ?, ?)',
      [item.name, color, category, imageFile]
    );
    count++;
  }

  console.log(`✅ 成功导入 ${count} 条饮食推荐数据`);
  process.exit(0);
}

seed().catch(e => { console.error('❌ 导入失败:', e); process.exit(1); });
