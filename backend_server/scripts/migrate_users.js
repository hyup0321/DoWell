const db = require('./db/connection');

async function migrateUsers() {
    try {
        console.log('Migrating users table for WeChat login...');
        
        // Add openid column if not exists
        try {
            await db.query(`ALTER TABLE users ADD COLUMN openid VARCHAR(100) UNIQUE DEFAULT NULL AFTER username`);
            console.log('✅ Added openid column');
        } catch (e) {
            if (e.code === 'ER_DUP_FIELDNAME') console.log('⚡ openid column already exists');
            else throw e;
        }

        // Make email nullable
        await db.query(`ALTER TABLE users MODIFY COLUMN email VARCHAR(100) UNIQUE DEFAULT NULL`);
        console.log('✅ Modified email column to be nullable');

        // Make password_hash nullable
        await db.query(`ALTER TABLE users MODIFY COLUMN password_hash VARCHAR(255) DEFAULT NULL`);
        console.log('✅ Modified password_hash column to be nullable');

        console.log('🎉 Migration completed successfully!');
        process.exit(0);
    } catch (e) {
        console.error('❌ Migration failed:', e);
        process.exit(1);
    }
}

migrateUsers();
