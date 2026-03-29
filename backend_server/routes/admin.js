const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/connection');
const { authAdmin } = require('../middleware/auth');
const router = express.Router();
const multer = require('multer');
const os = require('os');
const path = require('path');
const fs = require('fs');
const COS = require('cos-nodejs-sdk-v5');

const upload = multer({ dest: os.tmpdir() });

async function getAdminSettings() {
  const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
  const s = {};
  rows.forEach(r => s[r.setting_key] = r.setting_value);
  return s;
}

async function uploadToCos(filePath, filename, settings) {
  return new Promise((resolve, reject) => {
    const cos = new COS({
      SecretId: settings.cos_secret_id,
      SecretKey: settings.cos_secret_key,
    });
    cos.putObject({
      Bucket: settings.cos_bucket,
      Region: settings.cos_region,
      Key: `activities/${filename}`,
      StorageClass: 'STANDARD',
      Body: fs.createReadStream(filePath),
    }, function(err, data) {
      if (err) return reject(err);
      resolve(`${settings.cos_base_url}/activities/${filename}`);
    });
  });
}


// 登录页
router.get('/login', (req, res) => {
  res.render('admin/login', { error: null });
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE email=? AND role="admin"', [email]);
    if (rows.length === 0) return res.render('admin/login', { error: '管理员账号不存在' });
    const valid = await bcrypt.compare(password, rows[0].password_hash);
    if (!valid) return res.render('admin/login', { error: '密码错误' });
    req.session.admin = { id: rows[0].id, username: rows[0].username };
    res.redirect('/admin');
  } catch (e) {
    res.render('admin/login', { error: e.message });
  }
});

// 退出
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/admin/login');
});

// 仪表盘
router.get('/', authAdmin, async (req, res) => {
  try {
    const [[{ userCount }]] = await db.query('SELECT COUNT(*) as userCount FROM users WHERE role="user"');
    const [[{ testCount }]] = await db.query('SELECT COUNT(*) as testCount FROM constitution_results');
    const [[{ chatCount }]] = await db.query('SELECT COUNT(*) as chatCount FROM chat_messages');
    const [[{ todayUsers }]] = await db.query('SELECT COUNT(*) as todayUsers FROM users WHERE DATE(created_at)=CURDATE()');
    // 体质分布
    const [typeStats] = await db.query(
      'SELECT main_type, COUNT(*) as cnt FROM constitution_results WHERE main_type!="" GROUP BY main_type ORDER BY cnt DESC'
    );
    // 最近用户
    const [recentUsers] = await db.query(
      'SELECT id,username,email,points,created_at FROM users WHERE role="user" ORDER BY created_at DESC LIMIT 10'
    );
    res.render('admin/dashboard', {
      admin: req.session.admin, userCount, testCount, chatCount, todayUsers, typeStats, recentUsers
    });
  } catch (e) {
    res.render('admin/dashboard', {
      admin: req.session.admin, userCount: 0, testCount: 0, chatCount: 0, todayUsers: 0, typeStats: [], recentUsers: [], error: e.message
    });
  }
});

// 用户管理
router.get('/users', authAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM users WHERE role="user"');
    const [users] = await db.query(
      'SELECT u.*, hp.gender, hp.birthday FROM users u LEFT JOIN health_profiles hp ON u.id=hp.user_id WHERE u.role="user" ORDER BY u.created_at DESC LIMIT ? OFFSET ?',
      [limit, (page - 1) * limit]
    );
    res.render('admin/users', { admin: req.session.admin, users, total, page, limit });
  } catch (e) {
    res.render('admin/users', { admin: req.session.admin, users: [], total: 0, page: 1, limit: 20 });
  }
});

// 用户详情
router.get('/users/:id', authAdmin, async (req, res) => {
  try {
    const [users] = await db.query('SELECT * FROM users WHERE id=?', [req.params.id]);
    const [profiles] = await db.query('SELECT * FROM health_profiles WHERE user_id=?', [req.params.id]);
    const [results] = await db.query('SELECT * FROM constitution_results WHERE user_id=? ORDER BY created_at DESC LIMIT 5', [req.params.id]);
    res.render('admin/user-detail', { admin: req.session.admin, user: users[0], profile: profiles[0], results });
  } catch (e) {
    res.redirect('/admin/users');
  }
});

// 删除用户
router.post('/users/:id/delete', authAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id=? AND role="user"', [req.params.id]);
    res.redirect('/admin/users');
  } catch (e) {
    res.redirect('/admin/users');
  }
});

// 食谱管理
router.get('/foods', authAdmin, async (req, res) => {
  try {
    const color = req.query.color || '';
    const category = req.query.category || '';
    let sql = 'SELECT * FROM food_recommendations WHERE 1=1';
    const params = [];
    if (color) { sql += ' AND color=?'; params.push(color); }
    if (category) { sql += ' AND category=?'; params.push(category); }
    sql += ' ORDER BY color, category, name';
    const [foods] = await db.query(sql, params);
    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM food_recommendations');
    
    const [settingsRows] = await db.query('SELECT setting_key, setting_value FROM system_settings WHERE setting_key IN ("cos_enabled", "cos_base_url")');
    const sysSettings = {};
    settingsRows.forEach(r => sysSettings[r.setting_key] = r.setting_value);
    
    res.render('admin/foods', { admin: req.session.admin, foods, total, color, category, sysSettings });
  } catch (e) {
    res.render('admin/foods', { admin: req.session.admin, foods: [], total: 0, color: '', category: '', error: e.message, sysSettings: {} });
  }
});

// 系统设置
router.get('/settings', authAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT setting_key, setting_value, description FROM system_settings');
    let settings = {};
    rows.forEach(r => settings[r.setting_key] = r.setting_value);
    res.render('admin/settings', { admin: req.session.admin, settings, success: req.query.success });
  } catch (e) {
    res.status(500).send('加载设置失败: ' + e.message);
  }
});

router.post('/settings', authAdmin, async (req, res) => {
  try {
    const data = req.body;
    for (const key in data) {
      await db.query(`
        INSERT INTO system_settings (setting_key, setting_value, description) 
        VALUES (?, ?, '') 
        ON DUPLICATE KEY UPDATE setting_value = ?
      `, [key, data[key], data[key]]);
    }
    res.redirect('/admin/settings?success=1');
  } catch (e) {
    res.status(500).send('保存失败: ' + e.message);
  }
});

// AI 生图记录
router.get('/ai-trays', authAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    
    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM ai_generated_trays');
    const [trays] = await db.query('SELECT * FROM ai_generated_trays ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
    
    res.render('admin/ai-trays', { 
      admin: req.session.admin, 
      trays, 
      total, 
      page, 
      limit 
    });
  } catch (e) {
    res.status(500).send('加载记录失败: ' + e.message);
  }
});

// 活动管理
router.get('/activities', authAdmin, async (req, res) => {
  try {
    const [activities] = await db.query('SELECT * FROM announcements ORDER BY created_at DESC');
    res.render('admin/activities', { admin: req.session.admin, activities });
  } catch (e) {
    res.status(500).send('加载活动失败: ' + e.message);
  }
});

router.post('/activities', authAdmin, upload.single('image_file'), async (req, res) => {
  try {
    const { title, content, is_active } = req.body;
    let finalUrl = req.body.image_url || '';

    if (req.file) {
      const settings = await getAdminSettings();
      const ext = path.extname(req.file.originalname) || '';
      const filename = `act_${Date.now()}${ext}`;

      if (settings.cos_enabled === '1' && settings.cos_secret_id && settings.cos_secret_key) {
        try {
          finalUrl = await uploadToCos(req.file.path, filename, settings);
        } catch (e) {
          console.error('[COS] 活动图上传失败:', e.message);
        }
      } 
      
      // 如果未启用 COS 或 COS 上传失败（且没有填写 URL），降级本地存储
      if (!finalUrl.startsWith('http')) {
        const destDir = path.join(__dirname, '../public/images/activities');
        if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
        const destPath = path.join(destDir, filename);
        fs.copyFileSync(req.file.path, destPath);
        finalUrl = `/images/activities/${filename}`;
      }
      
      // 清理临时文件
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    }

    await db.query('INSERT INTO announcements (title, content, image_url, is_active) VALUES (?, ?, ?, ?)', 
      [title, content, finalUrl, is_active === 'on' ? 1 : 0]);
    res.redirect('/admin/activities');
  } catch (e) {
    res.status(500).send('添加活动失败: ' + e.message);
  }
});

router.post('/activities/:id/delete', authAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM announcements WHERE id=?', [req.params.id]);
    res.redirect('/admin/activities');
  } catch (e) {
    res.status(500).send('删除失败: ' + e.message);
  }
});

module.exports = router;
