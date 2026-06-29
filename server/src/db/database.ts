import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import fs from 'fs/promises';
import { backupDatabase, cleanOldBackups } from '../utils/backup';

let db: any = null;

export function getDatabasePath(): string {
  if (process.env.DATABASE_PATH) {
    return process.env.DATABASE_PATH;
  }
  const dataDir = path.join(__dirname, '../../data');
  return path.join(dataDir, 'data.sqlite');
}

async function ensureDataDir(dbPath: string): Promise<void> {
  const dir = path.dirname(dbPath);
  try {
    await fs.access(dir);
  } catch {
    await fs.mkdir(dir, { recursive: true });
    console.log(`Created data directory: ${dir}`);
  }
}

export async function initDatabase(): Promise<any> {
  if (db) return db;
  
  const dbPath = getDatabasePath();
  await ensureDataDir(dbPath);
  
  let isNewDatabase = false;
  try {
    await fs.access(dbPath);
  } catch {
    isNewDatabase = true;
    console.log('Creating new database...');
  }
  
  if (!isNewDatabase) {
    console.log('Existing database found, creating backup...');
    await backupDatabase(dbPath);
    await cleanOldBackups(dbPath, 10);
  }
  
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });
  
  await createTables();
  await migrateDatabase();
  
  if (isNewDatabase) {
    console.log(`Database initialized: ${dbPath}`);
  } else {
    console.log(`Database loaded: ${dbPath}`);
  }
  
  return db;
}

/**
 * 数据库迁移
 */
async function migrateDatabase() {
  if (!db) return;
  
  // 迁移 1: 为 test_runs 表添加 overall_score 和 overall_review 字段
  const testRunColumns = await db.all("PRAGMA table_info(test_runs)");
  const hasOverallScore = testRunColumns.some((col: any) => col.name === 'overall_score');
  const hasOverallReview = testRunColumns.some((col: any) => col.name === 'overall_review');
  
  if (!hasOverallScore) {
    console.log('Migrating: adding overall_score to test_runs...');
    await db.exec('ALTER TABLE test_runs ADD COLUMN overall_score REAL');
  }
  if (!hasOverallReview) {
    console.log('Migrating: adding overall_review to test_runs...');
    await db.exec('ALTER TABLE test_runs ADD COLUMN overall_review TEXT');
  }
  
  // 检查是否需要添加 app_id 字段
  const columns = await db.all("PRAGMA table_info(agents)");
  const hasAppId = columns.some((col: any) => col.name === 'app_id');
  const hasApiUrl = columns.some((col: any) => col.name === 'api_url');
  
  // 如果存在旧的 api_url 但没有 app_id，需要重建表
  if (hasApiUrl && !hasAppId) {
    console.log('Migrating: updating agents table schema...');
    await db.exec(`
      CREATE TABLE agents_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        base_url TEXT,           -- MAXKB 基础URL，如 https://your-maxkb-host.example.com
        app_id TEXT,             -- MAXKB 应用ID
        api_key TEXT,            -- MAXKB Authorization
        embed_code TEXT,
        headers TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );
      
      -- 迁移旧数据（api_url -> base_url）
      INSERT INTO agents_new (id, project_id, name, base_url, api_key, embed_code, headers, created_at, updated_at)
      SELECT id, project_id, name, api_url, api_key, embed_code, headers, created_at, updated_at FROM agents;
      
      DROP TABLE agents;
      ALTER TABLE agents_new RENAME TO agents;
    `);
    console.log('Migration completed: agents table updated');
  } else if (!hasApiUrl && !hasAppId) {
    // 全新的表，不需要迁移
    console.log('Fresh database, no migration needed');
  }
}

async function createTables() {
  if (!db) return;
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      base_url TEXT,           -- MAXKB 基础URL，如 https://your-maxkb-host.example.com
      app_id TEXT,             -- MAXKB 应用ID
      api_key TEXT,            -- MAXKB Authorization
      embed_code TEXT,
      headers TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      answer TEXT,
      test_criteria TEXT,
      tags TEXT,
      sequence INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
    )
  `);
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS test_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      progress_current INTEGER DEFAULT 0,
      progress_total INTEGER DEFAULT 0,
      current_question_id INTEGER,
      overall_score REAL,
      overall_review TEXT,
      started_at DATETIME,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
    )
  `);
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_run_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      response_text TEXT,
      response_time_ms INTEGER,
      tokens_used INTEGER,
      manual_score REAL,
      note TEXT,
      status TEXT DEFAULT 'pending',
      error_message TEXT,
      executed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
    )
  `);
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS result_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      result_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT,
      mime_type TEXT,
      size INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (result_id) REFERENCES results(id) ON DELETE CASCADE
    )
  `);
  
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_agents_project ON agents(project_id);
    CREATE INDEX IF NOT EXISTS idx_questions_agent ON questions(agent_id);
    CREATE INDEX IF NOT EXISTS idx_test_runs_agent ON test_runs(agent_id);
    CREATE INDEX IF NOT EXISTS idx_results_test_run ON results(test_run_id);
    CREATE INDEX IF NOT EXISTS idx_results_question ON results(question_id);
  `);
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export async function manualBackup(): Promise<string | null> {
  const dbPath = getDatabasePath();
  return backupDatabase(dbPath);
}

export async function getStorageInfo() {
  const dbPath = getDatabasePath();
  const backupDir = path.join(path.dirname(dbPath), 'backups');
  
  let dbSize = 0;
  let dbTime = null;
  
  try {
    const stat = await fs.stat(dbPath);
    dbSize = stat.size;
    dbTime = stat.mtime;
  } catch {}
  
  const backups: Array<{name: string, size: number, time: Date}> = [];
  try {
    const files = await fs.readdir(backupDir);
    for (const f of files.filter(f => f.endsWith('.sqlite'))) {
      const stat = await fs.stat(path.join(backupDir, f));
      backups.push({ name: f, size: stat.size, time: stat.mtime });
    }
  } catch {}
  
  backups.sort((a, b) => b.time.getTime() - a.time.getTime());
  
  return {
    database: { path: dbPath, size: dbSize, modified: dbTime },
    backups: { path: backupDir, count: backups.length, list: backups.slice(0, 5) }
  };
}
