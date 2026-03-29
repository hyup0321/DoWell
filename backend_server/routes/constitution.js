const express = require('express');
const db = require('../db/connection');
const { authToken } = require('../middleware/auth');
const router = express.Router();

// 保存体质测试结果
router.post('/save', authToken, async (req, res) => {
  try {
    const { scoresJson, topResultsJson, mainType } = req.body;
    await db.query(
      'INSERT INTO constitution_results (user_id, scores_json, top_results_json, main_type) VALUES (?,?,?,?)',
      [req.user.id, JSON.stringify(scoresJson), JSON.stringify(topResultsJson), mainType || '']
    );
    res.json({ code: 0, msg: '体质结果保存成功' });
  } catch (e) {
    res.json({ code: 1, msg: e.message });
  }
});

// 获取最近一次体质结果
router.get('/result', authToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM constitution_results WHERE user_id=? ORDER BY created_at DESC LIMIT 1',
      [req.user.id]
    );
    res.json({ code: 0, data: rows[0] || null });
  } catch (e) {
    res.json({ code: 1, msg: e.message });
  }
});

// 获取历史体质记录
router.get('/history', authToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, main_type, created_at FROM constitution_results WHERE user_id=? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ code: 0, data: rows });
  } catch (e) {
    res.json({ code: 1, msg: e.message });
  }
});

module.exports = router;
