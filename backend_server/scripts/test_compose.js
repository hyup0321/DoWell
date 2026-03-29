// 用正确的文件名测试餐盘合成
const { composeTrayImage } = require('./services/trayComposite');
const fs = require('fs');

const testTray = {
  drink:     { image_file: 'black_饮品_黑豆水.png',             name: '黑豆水' },
  meat:      { image_file: 'yellow_荤菜_番茄土豆炖牛腩.png',     name: '番茄土豆炖牛腩' },
  vegetable: { image_file: 'green_素菜_西葫芦炒鸡蛋.png',       name: '西葫芦炒鸡蛋' },
  fruit:     { image_file: 'green_水果_青苹果.png',             name: '青苹果' },
  staple:    { image_file: 'yellow_主食_窝窝头.png',             name: '窝窝头' }
};

// 先清除上次的测试文件
try { fs.unlinkSync('./public/images/trays/tray_test456.png'); } catch(e) {}

composeTrayImage(testTray, 'test456').then(result => {
  console.log('合成结果:', result);
  if (result) {
    const stats = fs.statSync('./public/images/trays/tray_test456.png');
    console.log('文件大小:', Math.round(stats.size / 1024), 'KB');
  }
}).catch(err => {
  console.error('错误:', err);
});
