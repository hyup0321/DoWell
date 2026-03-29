-- DoWell 智能豆浆机数据库
CREATE DATABASE IF NOT EXISTS dowell DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dowell;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  openid VARCHAR(100) UNIQUE DEFAULT NULL,
  email VARCHAR(100) UNIQUE DEFAULT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  avatar VARCHAR(255) DEFAULT '',
  points INT DEFAULT 0,
  badges INT DEFAULT 0,
  role ENUM('user', 'admin') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 健康档案表
CREATE TABLE IF NOT EXISTS health_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  gender ENUM('male', 'female', '') DEFAULT '',
  birthday DATE DEFAULT NULL,
  diseases JSON DEFAULT NULL,
  disliked_foods JSON DEFAULT NULL,
  allergies JSON DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 体质测试结果表
CREATE TABLE IF NOT EXISTS constitution_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  scores_json JSON NOT NULL COMMENT '各体质转化分',
  top_results_json JSON DEFAULT NULL COMMENT '前三体质结果',
  main_type VARCHAR(20) DEFAULT '' COMMENT '主要体质类型',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 聊天记录表
CREATE TABLE IF NOT EXISTS chat_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  role ENUM('user', 'ai') NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 食谱表
CREATE TABLE IF NOT EXISTS recipes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  ingredients JSON COMMENT '配料列表',
  constitution_types JSON COMMENT '适合的体质类型',
  image_url VARCHAR(255) DEFAULT '',
  is_recommended TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 五色饮食推荐表
CREATE TABLE IF NOT EXISTS food_recommendations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '食物名称',
  color ENUM('yellow','black','white','red','green') NOT NULL COMMENT '五色分类',
  category ENUM('drink','meat','vegetable','fruit','staple') NOT NULL COMMENT '餐盘分类',
  image_file VARCHAR(255) NOT NULL COMMENT '图片文件名',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 饮食打卡日历表
CREATE TABLE IF NOT EXISTS diet_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  record_date DATE NOT NULL COMMENT '打卡日期',
  color ENUM('yellow','black','white','red','green') DEFAULT NULL COMMENT '五色标签',
  recipe_name VARCHAR(100) NOT NULL COMMENT '饮食内容名称',
  image_url VARCHAR(255) DEFAULT '' COMMENT '配图',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_date (user_id, record_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 公告/活动表
CREATE TABLE IF NOT EXISTS announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  content TEXT,
  image_url VARCHAR(255) DEFAULT '',
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认管理员
INSERT IGNORE INTO users (username, email, password_hash, role) VALUES
('admin', 'admin@dowell.com', '$2a$10$defaulthashwillbereplacedonstartup', 'admin');

-- 系统设置表 (用于保存AI厂商配置及其他动态参数)
CREATE TABLE IF NOT EXISTS system_settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 初始化默认配置数据
INSERT IGNORE INTO system_settings (setting_key, setting_value, description) VALUES
('ai_provider', 'aliyun', '当前使用的AI大模型厂商: aliyun 或 volcengine'),
('aliyun_api_key', '', '阿里云 DashScope API Key'),
('volcengine_api_key', '', '字节跳动火山引擎 API Key'),
('volcengine_endpoint_id', '', '火山引擎 endpoint id'),
('ai_prompt_template', '俯视高清拍摄，一张精美考究的高级中式营养圆餐盘，餐盘均匀分为5个区，分别盛放：饮品是{drink}，水果是{fruit}，主菜是{meat}，配菜是{vegetable}，主食是{staple}。整体色彩遵循中医五行（红、黄、绿、白、黑）的均衡养生哲学。食物摆放整齐诱人，食物特征清晰不混杂。微距美食摄影风格，米其林餐厅级打光，背景干净柔和。', '生成餐盘的Prompt模板'),
('ai_model_name', 'wanx-v1', '模型名称(如 wanx-v1, doubao)');

-- AI 餐盘图片生成缓存表 (利用选出的5道菜组合做哈希缓存)
CREATE TABLE IF NOT EXISTS ai_generated_trays (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tray_hash VARCHAR(64) UNIQUE NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    prompt_used TEXT,
    ai_provider VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
