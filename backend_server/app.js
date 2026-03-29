require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./db/connection');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
// 将外部图片文件夹挂载为静态资源
app.use('/images/foods', express.static(path.resolve(__dirname, '../food_images_named')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dowell_secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// EJS模板引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// API路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/constitution', require('./routes/constitution'));
app.use('/api/recommendation', require('./routes/recommendation'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/calendar', require('./routes/calendar'));
app.use('/api/user', require('./routes/user'));

// 管理后台路由
app.use('/admin', require('./routes/admin'));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ code: 0, msg: 'DoWell API 运行正常', time: new Date().toISOString() });
});

// 初始化管理员账号
async function initAdmin() {
  try {
    const [rows] = await db.query('SELECT id FROM users WHERE role = "admin" LIMIT 1');
    if (rows.length === 0) {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
      await db.query(
        'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [process.env.ADMIN_USERNAME || 'admin', 'admin@dowell.com', hash, 'admin']
      );
      console.log('✅ 默认管理员账号已创建');
    }
  } catch (e) {
    console.log('⚠️ 初始化管理员跳过:', e.message);
  }
}

app.listen(PORT, async () => {
  console.log(`🚀 DoWell Server 运行在 http://localhost:${PORT}`);
  console.log(`📊 管理后台: http://localhost:${PORT}/admin`);
  await initAdmin();
});
