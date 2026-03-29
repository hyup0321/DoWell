const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const jwt = require('jsonwebtoken'); // 确保安装了 jsonwebtoken，如果没安装我们会 fallback

// 获取 Secret (通常放在环境变量里)
const JWT_SECRET = process.env.JWT_SECRET || 'dowell-super-secret-key-2026';

// 微信一键登录/注册统一下行接口
router.post('/wxlogin', async (req, res) => {
  try {
    const { code, userInfo } = req.body;
    if (!code) return res.status(400).json({ code: 1, msg: '缺少授权码' });

    // 这里原本需要调用微信官方接口:
    // GET https://api.weixin.qq.com/sns/jscode2session?appid=APPID&secret=SECRET&js_code=${code}&grant_type=authorization_code
    // 但是由于环境通常没有完整的企业 AppID, 我们这里实行 Mock (模拟下发)

    console.log(`[WX Login] Received code: ${code}`);
    console.log(`[WX Login] Received userInfo:`, userInfo);
    
    // 模拟从微信换取到的唯一标识
    const mockOpenId = 'wx_mock_openid_' + (userInfo?.nickName || Math.random().toString(36).substr(2, 9));

    // 1. 查询数据库里有没有这个 openid
    let [users] = await db.query('SELECT * FROM users WHERE openid = ?', [mockOpenId]);
    let user = users[0];

    // 2. 如果没有注册过，则直接新建用户
    if (!user) {
      const defaultUsername = userInfo?.nickName || '微信匿名用户';
      const defaultAvatar = userInfo?.avatarUrl || '';
      
      const [insertResult] = await db.query(
        `INSERT INTO users (username, openid, avatar, points, badges) VALUES (?, ?, ?, 0, 0)`,
        [defaultUsername, mockOpenId, defaultAvatar]
      );
      
      // 拿到新插入用户的完整信息
      const [newUsers] = await db.query('SELECT * FROM users WHERE id = ?', [insertResult.insertId]);
      user = newUsers[0];
      console.log(`[WX Login] Created new user: ${user.id}`);
    } else {
      // 3. 如果已经存在，可以静默更新最新头像昵称（可选）
      if (userInfo && userInfo.nickName) {
        await db.query(`UPDATE users SET username=?, avatar=? WHERE id=?`, [userInfo.nickName, userInfo.avatarUrl, user.id]);
        user.username = userInfo.nickName;
        user.avatar = userInfo.avatarUrl;
      }
      console.log(`[WX Login] Existing user logged in: ${user.id}`);
    }

    // 4. 下发自定义登录态 (JWT或者Session)
    const tokenPayload = {
      id: user.id,
      openid: user.openid,
      username: user.username,
      role: user.role
    };
    
    // 我们用一个简单的 token (不用严格的jwt包也行，这里假设用简易编码防止没装依赖报错)
    // 为了不引起外围报错，我们手动组装一个 base64 假 token 或者依赖 jsonwebtoken
    let token;
    try {
      token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });
    } catch(err) {
      // Fallback 如果项目没有 jsonwebtoken 包
      token = 'mock_token_' + Buffer.from(JSON.stringify(tokenPayload)).toString('base64');
    }

    res.json({
      code: 0,
      msg: '登录成功',
      data: {
        token: token,
        userInfo: {
          id: user.id,
          username: user.username,
          avatarUrl: user.avatar,
          points: user.points,
          badges: user.badges
        }
      }
    });

  } catch (error) {
    console.error('[WX Login] Error:', error);
    res.status(500).json({ code: 1, msg: '服务器登录异常' });
  }
});

module.exports = router;
