import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { getDb } from '../db/database';

const router = Router();

// 配置 multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// 上传图片
router.post('/results/:resultId', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const db = getDb();
    const resultId = req.params.resultId;
    
    await db.run(
      'INSERT INTO result_images (result_id, filename, original_name, mime_type, size) VALUES (?, ?, ?, ?, ?)',
      [resultId, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size]
    );
    
    const image = await db.get(
      'SELECT id, filename, original_name, created_at FROM result_images WHERE filename = ?',
      req.file.filename
    );
    
    res.status(201).json(image);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 获取图片
router.get('/:filename', (req, res) => {
  const filePath = path.join(__dirname, '../../uploads', req.params.filename);
  res.sendFile(filePath);
});

// 删除图片
router.delete('/:imageId', async (req, res) => {
  try {
    const db = getDb();
    const image = await db.get('SELECT * FROM result_images WHERE id = ?', req.params.imageId);
    
    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }
    
    // 删除数据库记录
    await db.run('DELETE FROM result_images WHERE id = ?', req.params.imageId);
    
    // 删除文件
    const fs = await import('fs/promises');
    const filePath = path.join(__dirname, '../../uploads', image.filename);
    await fs.unlink(filePath).catch(() => {});
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
