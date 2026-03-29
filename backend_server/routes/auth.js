const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/connection');
const axios = require('axios');
const router = express.Router();
// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.json({ code: 1, msg: '请填写完整信息' });
    }
    const [exist] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exist.length > 0) return res.json({ code: 1, msg: '邮箱已被注册' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, hash]
    );
    const userId = result.insertId;
    // 创建空健康档案
    await db.query('INSERT INTO health_profiles (user_id) VALUES (?)', [userId]);

    const token = jwt.sign({ id: userId, email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.json({ code: 0, msg: '注册成功', data: { token, user: { id: userId, username, email } } });
  } catch (e) {
    res.json({ code: 1, msg: '注册失败: ' + e.message });
  }
});

// 登录
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.json({ code: 1, msg: '请填写邮箱和密码' });

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.json({ code: 1, msg: '用户不存在' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.json({ code: 1, msg: '密码错误' });

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
    res.json({
      code: 0, msg: '登录成功',
      data: { token, user: { id: user.id, username: user.username, email: user.email, points: user.points, badges: user.badges } }
    });
  } catch (e) {
    res.json({ code: 1, msg: '登录失败: ' + e.message });
  }
});

// 微信静默一键登录
router.post('/wxlogin', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.json({ code: 1, msg: '缺少授权码' });

    // 从 system_settings 获取 AppID 和 AppSecret
    const [settingsRows] = await db.query('SELECT setting_key, setting_value FROM system_settings WHERE setting_key IN ("wx_appid", "wx_secret")');
    const settings = {};
    settingsRows.forEach(r => settings[r.setting_key] = r.setting_value);
    
    if (!settings.wx_appid || !settings.wx_secret) {
      return res.json({ code: 1, msg: '服务器尚未配置微信 AppID 与 Secret，一键登录不可用。请在管理后台配置。' });
    }

    const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${settings.wx_appid}&secret=${settings.wx_secret}&js_code=${code}&grant_type=authorization_code`;
    const wxRes = await axios.get(wxUrl);
    const { openid, session_key, errcode, errmsg } = wxRes.data;

    // 微信接口可能返回 errcode (如果正常是 undefined/0)
    if (errcode || !openid) {
      console.error('WX API Error:', wxRes.data);
      return res.json({ code: 1, msg: `微信服务异常: ${errmsg || '获取openid失败'} (ErrCode: ${errcode})` });
    }

    // 查询该 OpenID 是否存在数据库
    const [rows] = await db.query('SELECT * FROM users WHERE openid = ?', [openid]);
    let user;
    
    if (rows.length === 0) {
      // 首次静默注册：生成默认名
      const randomName = '微信用户_' + Math.floor(1000 + Math.random() * 9000);
      const [result] = await db.query(
        'INSERT INTO users (username, openid) VALUES (?, ?)',
        [randomName, openid]
      );
      const userId = result.insertId;
      // 立即为新用户建立健康档案占位 (重要：确保 Profile 关联)
      await db.query('INSERT INTO health_profiles (user_id) VALUES (?)', [userId]);

      user = { id: userId, username: randomName, points: 0, badges: 0 };
    } else {
      user = rows[0];
    }

    // 颁发 Token 给小程序端
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '15d' });
    res.json({
      code: 0, msg: '一键鉴权成功',
      data: { token, user: { id: user.id, username: user.username, points: user.points, badges: user.badges } }
    });
  } catch (e) {
    console.error(e);
    res.json({ code: 1, msg: '一键登录后台严重异常: ' + e.message });
  }
});

module.exports = router;
