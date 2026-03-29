const express = require('express');
const router = express.Router();
const db = require('../db/connection');

// 获取所有激活状态的官方活动
router.get('/', async (req, res) => {
  try {
    const [activities] = await db.query(
      'SELECT id, title, content, image_url, created_at FROM announcements WHERE is_active = 1 ORDER BY created_at DESC'
    );
    res.json({ code: 0, data: activities });
  } catch (error) {
    console.error('Fetch activities error:', error);
    res.json({ code: 1, msg: '获取官方活动失败' });
  }
});

// 获取单一活动详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query(
      'SELECT id, title, content, image_url, created_at FROM announcements WHERE id = ? AND is_active = 1',
      [id]
    );
    if (rows.length === 0) {
      return res.json({ code: 1, msg: '未找到该活动或已下线' });
    }
    res.json({ code: 0, data: rows[0] });
  } catch (error) {
    console.error('Fetch activity detail error:', error);
    res.json({ code: 1, msg: '获取活动详情失败' });
  }
});

module.exports = router;
