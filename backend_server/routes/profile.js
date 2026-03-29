const express = require('express');
const db = require('../db/connection');
const { authToken } = require('../middleware/auth');
const router = express.Router();

// 获取用户信息+健康档案
router.get('/', authToken, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id,username,email,avatar,points,badges FROM users WHERE id=?', [req.user.id]);
    const [profiles] = await db.query('SELECT * FROM health_profiles WHERE user_id=?', [req.user.id]);
    res.json({ code: 0, data: { user: users[0] || {}, health: profiles[0] || {} } });
  } catch (e) {
    res.json({ code: 1, msg: e.message });
  }
});

// 更新健康档案
router.put('/health', authToken, async (req, res) => {
  try {
    const { gender, birthday, diseases, dislikedFoods, allergies } = req.body;
    const [exist] = await db.query('SELECT id FROM health_profiles WHERE user_id=?', [req.user.id]);
    if (exist.length === 0) {
      await db.query(
        'INSERT INTO health_profiles (user_id, gender, birthday, diseases, disliked_foods, allergies) VALUES (?,?,?,?,?,?)',
        [req.user.id, gender || '', birthday || null, JSON.stringify(diseases || []), JSON.stringify(dislikedFoods || []), JSON.stringify(allergies || [])]
      );
    } else {
      await db.query(
        'UPDATE health_profiles SET gender=?, birthday=?, diseases=?, disliked_foods=?, allergies=? WHERE user_id=?',
        [gender || '', birthday || null, JSON.stringify(diseases || []), JSON.stringify(dislikedFoods || []), JSON.stringify(allergies || []), req.user.id]
      );
    }
    res.json({ code: 0, msg: '健康档案更新成功' });
  } catch (e) {
    res.json({ code: 1, msg: e.message });
  }
});

module.exports = router;
