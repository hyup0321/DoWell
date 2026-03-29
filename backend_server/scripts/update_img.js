const db = require('./db/connection');

async function fixImg() {
    try {
        const newUrl = 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&q=80';
        await db.query('UPDATE announcements SET image_url = ? WHERE title LIKE ?', [
            newUrl,
            '%0元体验%'
        ]);
        console.log('Fixed broken image URL in DB!');
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

fixImg();
