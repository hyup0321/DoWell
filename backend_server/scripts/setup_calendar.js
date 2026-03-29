const db = require('./db/connection');

async function createTable() {
    try {
        await db.query(`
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('✅ diet_logs table created successfully!');
        process.exit(0);
    } catch (e) {
        console.error('❌ Error creating table:', e.message);
        process.exit(1);
    }
}

createTable();
