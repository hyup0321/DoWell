/**
 * 餐盘图片合成服务
 * 将5道菜的图片合成到木质餐盘背景上
 */
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const TRAY_BG = path.join(__dirname, '../public/images/tray_background.png');
const TRAYS_DIR = path.join(__dirname, '../public/images/trays');
const FOODS_DIR = path.resolve(__dirname, '../../food_images_named');

// 餐盘尺寸 (输出为正方形)
const OUTPUT_SIZE = 800;

// 5 个食物在餐盘上的布局 —— 五角星均匀分布
// 以餐盘中心 (390, 370) 为圆心，半径 165px 的正五边形顶点
// 所有食物统一尺寸 150px，视觉均衡
const FOOD_SIZE = 150;
const FOOD_SLOTS = {
  drink:     { x: 315, y: 115, size: FOOD_SIZE },   // 正上方
  meat:      { x: 465, y: 238, size: FOOD_SIZE },   // 右上
  vegetable: { x: 415, y: 430, size: FOOD_SIZE },   // 右下
  fruit:     { x: 215, y: 430, size: FOOD_SIZE },   // 左下
  staple:    { x: 163, y: 238, size: FOOD_SIZE },   // 左上
};

/**
 * 将食物图片裁切为圆形
 */
async function makeCircle(imagePath, size) {
  const circle = Buffer.from(
    `<svg><circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="white"/></svg>`
  );

  try {
    const resized = await sharp(imagePath)
      .resize(size, size, { fit: 'cover' })
      .toBuffer();

    return sharp(resized)
      .composite([{ input: circle, blend: 'dest-in' }])
      .png()
      .toBuffer();
  } catch (err) {
    console.error(`[TrayComposite] 读取食物图片失败: ${imagePath}`, err.message);
    return null;
  }
}

/**
 * 合成餐盘图
 * @param {Object} tray - { drink: {image_file}, meat: {}, vegetable: {}, fruit: {}, staple: {} }
 * @param {string} trayHash - 缓存哈希值
 * @returns {string|null} 合成图片的本地路径 (相对于 public)
 */
async function composeTrayImage(tray, trayHash) {
  if (!fs.existsSync(TRAYS_DIR)) {
    fs.mkdirSync(TRAYS_DIR, { recursive: true });
  }

  const outputFilename = `tray_${trayHash}.png`;
  const outputPath = path.join(TRAYS_DIR, outputFilename);

  // 如果文件已存在，直接返回
  if (fs.existsSync(outputPath)) {
    return `/images/trays/${outputFilename}`;
  }

  try {
    // 1. 加载餐盘背景并调整为输出尺寸
    let base = sharp(TRAY_BG).resize(OUTPUT_SIZE, OUTPUT_SIZE, { fit: 'contain', background: { r: 245, g: 240, b: 235, alpha: 1 } });
    const baseBuffer = await base.png().toBuffer();

    // 2. 准备每道菜的圆形图片叠加层
    const composites = [];
    const categories = ['drink', 'meat', 'vegetable', 'fruit', 'staple'];

    for (const cat of categories) {
      if (!tray[cat] || !tray[cat].image_file) continue;

      const slot = FOOD_SLOTS[cat];
      const foodPath = path.join(FOODS_DIR, tray[cat].image_file);
      
      if (!fs.existsSync(foodPath)) {
        console.warn(`[TrayComposite] 图片不存在: ${foodPath}`);
        continue;
      }

      const circleBuffer = await makeCircle(foodPath, slot.size);
      if (circleBuffer) {
        composites.push({
          input: circleBuffer,
          left: slot.x,
          top: slot.y
        });
      }
    }

    // 3. 合成
    await sharp(baseBuffer)
      .composite(composites)
      .png({ quality: 90 })
      .toFile(outputPath);

    console.log(`[TrayComposite] 合成成功: ${outputFilename}`);
    return `/images/trays/${outputFilename}`;

  } catch (err) {
    console.error('[TrayComposite] 合成失败:', err);
    return null;
  }
}

module.exports = { composeTrayImage };
