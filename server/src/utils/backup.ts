import fs from 'fs/promises';
import path from 'path';

/**
 * 备份数据库文件
 */
export async function backupDatabase(dbPath: string): Promise<string | null> {
  try {
    // 检查数据库文件是否存在
    await fs.access(dbPath);
    
    // 创建备份目录
    const backupDir = path.join(path.dirname(dbPath), 'backups');
    await fs.mkdir(backupDir, { recursive: true });
    
    // 生成备份文件名: data-YYYYMMDD-HHmmss.sqlite
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupName = `data-${timestamp}.sqlite`;
    const backupPath = path.join(backupDir, backupName);
    
    // 复制文件
    await fs.copyFile(dbPath, backupPath);
    
    console.log(`Database backed up to: ${backupPath}`);
    return backupPath;
  } catch (error) {
    console.error('Backup failed:', error);
    return null;
  }
}

/**
 * 清理旧备份文件（保留最近 N 个）
 */
export async function cleanOldBackups(dbPath: string, keepCount: number = 10): Promise<void> {
  try {
    const backupDir = path.join(path.dirname(dbPath), 'backups');
    
    // 读取备份目录
    const files = await fs.readdir(backupDir);
    const backupFiles = files
      .filter(f => f.startsWith('data-') && f.endsWith('.sqlite'))
      .map(f => ({
        name: f,
        path: path.join(backupDir, f),
        time: fs.stat(path.join(backupDir, f)).then(s => s.mtime.getTime())
      }));
    
    // 按时间排序
    const sorted = await Promise.all(
      backupFiles.map(async f => ({ ...f, mtime: await f.time }))
    );
    sorted.sort((a, b) => b.mtime - a.mtime);
    
    // 删除旧备份
    const toDelete = sorted.slice(keepCount);
    for (const file of toDelete) {
      await fs.unlink(file.path);
      console.log(`Old backup removed: ${file.name}`);
    }
  } catch (error) {
    console.error('Clean old backups failed:', error);
  }
}

/**
 * 列出所有备份文件
 */
export async function listBackups(dbPath: string): Promise<Array<{name: string, path: string, size: number, time: Date}>> {
  try {
    const backupDir = path.join(path.dirname(dbPath), 'backups');
    await fs.access(backupDir);
    
    const files = await fs.readdir(backupDir);
    const backupFiles = files.filter(f => f.startsWith('data-') && f.endsWith('.sqlite'));
    
    const details = await Promise.all(
      backupFiles.map(async f => {
        const filePath = path.join(backupDir, f);
        const stat = await fs.stat(filePath);
        return {
          name: f,
          path: filePath,
          size: stat.size,
          time: stat.mtime
        };
      })
    );
    
    return details.sort((a, b) => b.time.getTime() - a.time.getTime());
  } catch {
    return [];
  }
}

/**
 * 从备份恢复数据库
 */
export async function restoreDatabase(backupPath: string, dbPath: string): Promise<boolean> {
  try {
    // 先备份当前数据库
    await backupDatabase(dbPath);
    
    // 恢复备份
    await fs.copyFile(backupPath, dbPath);
    
    console.log(`Database restored from: ${backupPath}`);
    return true;
  } catch (error) {
    console.error('Restore failed:', error);
    return false;
  }
}
