const db = require('../db/connection');

async function run() {
    try {
        console.log('Clearing existing activities...');
        await db.query('TRUNCATE TABLE announcements');
        
        console.log('Inserting default activities...');
        await db.query(`INSERT INTO announcements (title, content, image_url, is_active) VALUES
        ('【21天五色养生打卡挑战】', '每天使用 AI 营养师生成专属五色餐盘并完成一次养生豆浆制作。连续打卡21天，即可免费兑换“DoWell 联名恒温随行杯”及 500 积分！', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80', 1),
        ('【春季祛湿——私房配方征集】', '分享你的独家去湿气破壁机材料配比，一旦被官方采纳录入APP的“公有云食谱池”，即可获得 888 元现金红包！', 'https://images.unsplash.com/photo-1543362906-acfc16c67564?w=800&q=80', 1),
        ('【0元体验：第四代AI破壁机招募】', 'DoWell 新款双层静音破壁机即将发布。现在提交健康档案，我们将随机抽取50位幸运用户成为首批【首席体验官】，抢先免费试用！', 'https://images.unsplash.com/photo-1588636906236-fa1ec9630ac0?w=800&q=80', 1)`);
        
        console.log('Successfully inserted activities!');
        process.exit(0);
    } catch (e) {
        console.error('Script Error:', e);
        process.exit(1);
    }
}
run();
