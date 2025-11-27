// backend.js - ملف واحد للـ Backend
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// إعداد قاعدة البيانات
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

// إنشاء جدول الفيديوهات
async function initializeDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS videos (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                video_id VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ جدول الفيديوهات جاهز');
    } catch (error) {
        console.error('❌ خطأ في إنشاء الجدول:', error);
    }
}

initializeDatabase();

// GET - الحصول على جميع الفيديوهات
app.get('/api/videos', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, title, video_id, created_at FROM videos ORDER BY created_at DESC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('خطأ:', error);
        res.status(500).json({ error: 'خطأ في الخادم' });
    }
});

// POST - إضافة فيديو جديد
app.post('/api/videos', async (req, res) => {
    try {
        const { title, videoId } = req.body;
        
        if (!title || !videoId) {
            return res.status(400).json({ error: 'العنوان ومعرف الفيديو مطلوبان' });
        }
        
        const result = await pool.query(
            'INSERT INTO videos (title, video_id) VALUES ($1, $2) RETURNING *',
            [title, videoId]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('خطأ:', error);
        res.status(500).json({ error: 'خطأ في الخادم' });
    }
});

// DELETE - حذف فيديو
app.delete('/api/videos/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await pool.query(
            'DELETE FROM videos WHERE id = $1 RETURNING *',
            [id]
        );
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'الفيديو غير موجود' });
        }
        
        res.json({ message: 'تم حذف الفيديو بنجاح' });
    } catch (error) {
        console.error('خطأ:', error);
        res.status(500).json({ error: 'خطأ في الخادم' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 الخادم يعمل على http://localhost:${PORT}`);
});

module.exports = app;