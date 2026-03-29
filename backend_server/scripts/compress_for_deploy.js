const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputDir = path.resolve(__dirname, '../../food_images_named');
const outputDir = path.resolve(__dirname, '../../food_images_named_deploy');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function compressAll() {
  const files = fs.readdirSync(inputDir).filter(f => f.endsWith('.png') || f.endsWith('.jpg'));
  let totalSaved = 0;

  console.log(`🚀 开始压缩 ${files.length} 张图片，专供服务器低配带宽使用...`);

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const inPath = path.join(inputDir, file);
    const outPath = path.join(outputDir, file);

    // 压缩为宽400像素，保留png透明度
    await sharp(inPath)
      .resize(400)
      .png({ quality: 70, compressionLevel: 9 })
      .toFile(outPath);

    const inSize = fs.statSync(inPath).size;
    const outSize = fs.statSync(outPath).size;
    totalSaved += (inSize - outSize);

    if (i % 20 === 0) console.log(`已处理 ${i}/${files.length}...`);
  }

  console.log(`✅ 压缩完成! 存放在: ${outputDir}`);
  console.log(`📉 总共为您节省了 ${(totalSaved / 1024 / 1024).toFixed(2)} MB 的服务器带宽体积!`);
}

compressAll().catch(console.error);
