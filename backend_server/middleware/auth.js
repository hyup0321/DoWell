const jwt = require('jsonwebtoken');
require('dotenv').config();

// API Token验证中间件
function authToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ code: 401, msg: '未提供认证Token' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ code: 403, msg: 'Token无效或已过期' });
    req.user = user;
    next();
  });
}

// 管理后台Session验证中间件
function authAdmin(req, res, next) {
  if (req.session && req.session.admin) {
    next();
  } else {
    res.redirect('/admin/login');
  }
}

module.exports = { authToken, authAdmin };
