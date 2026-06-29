import { Router } from 'express';
import { getStorageInfo, manualBackup } from '../db/database';
import { listBackups, restoreDatabase } from '../utils/backup';
import { getDatabasePath } from '../db/database';
import path from 'path';

const router = Router();

// 获取存储信息
router.get('/storage', async (req, res) => {
  try {
    const info = await getStorageInfo();
    res.json(info);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 手动备份
router.post('/backup', async (req, res) => {
  try {
    const backupPath = await manualBackup();
    if (backupPath) {
      res.json({ success: true, path: backupPath });
    } else {
      res.status(500).json({ error: 'Backup failed' });
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 列出备份
router.get('/backups', async (req, res) => {
  try {
    const dbPath = getDatabasePath();
    const backups = await listBackups(dbPath);
    res.json(backups);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 恢复备份
router.post('/restore', async (req, res) => {
  try {
    const { backupName } = req.body;
    if (!backupName) {
      return res.status(400).json({ error: 'backupName is required' });
    }
    
    const dbPath = getDatabasePath();
    const backupPath = path.join(path.dirname(dbPath), 'backups', backupName);
    
    const success = await restoreDatabase(backupPath, dbPath);
    if (success) {
      res.json({ success: true, message: 'Database restored successfully' });
    } else {
      res.status(500).json({ error: 'Restore failed' });
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
