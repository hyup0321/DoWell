const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const { auth } = require('../middleware/auth');

// 生成一个测试用户的临时 user_id
// 因为之前的接口有些为了方便体验并没有强校验，所以这里如果没登录就当做演示用户(user_id=2)
const getUserId = (req) => {
  return (req.session && req.session.user && req.session.user.id) || 2;
};

// 获取某年某月的打卡记录
router.get('/month', async (req, res) => {
  try {
    const userId = getUserId(req);
    // 简单起见，这里直接取用户最近几个月的所有记录或者按时间范围查
    // 这里做范围查询：返回 user 的近 60 天打卡
    const [logs] = await db.query(
      `SELECT id, DATE_FORMAT(record_date, '%Y-%m-%d') as date, color, recipe_name, image_url 
       FROM diet_logs 
       WHERE user_id = ? AND record_date >= DATE_SUB(CURDATE(), INTERVAL 60 DAY)
       ORDER BY record_date ASC`,
      [userId]
    );
    res.json({ code: 0, data: logs });
  } catch (error) {
    console.error('Fetch calendar error:', error);
    res.json({ code: 1, msg: '获取日历失败' });
  }
});

// 获取指定日期的打卡记录详情
router.get('/day', async (req, res) => {
  try {
    const userId = getUserId(req);
    const date = req.query.date; // format: 'YYYY-MM-DD'
    if (!date) return res.json({ code: 1, msg: '缺少日期' });

    const [logs] = await db.query(
      `SELECT * FROM diet_logs WHERE user_id = ? AND record_date = ?`,
      [userId, date]
    );
    
    if (logs.length > 0) {
      res.json({ code: 0, data: logs[0] });
    } else {
      res.json({ code: 0, data: null }); // 未打卡
    }
  } catch (error) {
    console.error('Fetch day log error:', error);
    res.json({ code: 1, msg: '获取每日详情失败' });
  }
});

// 模拟一键打卡演示
router.post('/checkin', async (req, res) => {
  try {
    const userId = getUserId(req);
    let date = req.body.date; 
    if(!date) {
      date = new Date().toISOString().split('T')[0];
    }

    // 随机生成一个五色养生配方用于演示
    const recipes = [
      { color: 'yellow', name: '健脾养胃：小米南瓜核桃豆浆', img: 'https://images.unsplash.com/photo-1543362906-acfc16c67564?w=800&q=80' },
      { color: 'red', name: '养心安神：红豆红枣枸杞养生糊', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80' },
      { color: 'black', name: '益肾强根：黑豆黑芝麻核桃饮', img: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&q=80' },
      { color: 'green', name: '疏肝解郁：绿豆百合薄荷清火羹', img: 'https://images.unsplash.com/photo-1584285418504-03f8f12c8b0e?w=800&q=80' },
      { color: 'white', name: '润肺化痰：银耳雪梨杏仁奶露', img: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80' },
    ];
    // 根据日期算个哈希，保证同一天点出来的通常是一种随机颜色，但为了好玩直接随机也行
    const index = Math.floor(Math.random() * recipes.length);
    const chosen = recipes[index];

    // 插入或更新由于存在 UNIQUE 约束
    await db.query(`
      INSERT INTO diet_logs (user_id, record_date, color, recipe_name, image_url)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE 
      color = VALUES(color), recipe_name = VALUES(recipe_name), image_url = VALUES(image_url)
    `, [userId, date, chosen.color, chosen.name, chosen.img]);

    res.json({ code: 0, msg: '打卡体验成功', data: chosen });
  } catch (error) {
    console.error('Mock checkin error:', error);
    res.json({ code: 1, msg: '打卡失败' });
  }
});

module.exports = router;
