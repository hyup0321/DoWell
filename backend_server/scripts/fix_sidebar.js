const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'views', 'admin');
const files = fs.readdirSync(dir);

files.forEach(file => {
    if (file.endsWith('.ejs')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        
        // 替换带弹窗拦截的 a 标签为实际链接
        const targetString = `<a href="/admin" onclick="alert('开发中')">📢 活动管理</a>`;
        const replacement = `<a href="/admin/activities">📢 活动管理</a>`;
        
        if (content.includes(targetString)) {
            content = content.replace(new RegExp(targetString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replacement);
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`✅ Fixed link in: ${file}`);
        }
    }
});
