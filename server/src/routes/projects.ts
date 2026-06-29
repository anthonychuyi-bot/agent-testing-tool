import { Router } from 'express';
import { getDb } from '../db/database';

const router = Router();

// 获取所有项目
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const projects = await db.all(`
      SELECT p.*, COUNT(a.id) as agent_count
      FROM projects p
      LEFT JOIN agents a ON p.id = a.project_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 获取单个项目（包含智能体列表）
router.get('/:id', async (req, res) => {
  try {
    const db = getDb();
    const project = await db.get('SELECT * FROM projects WHERE id = ?', req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // 获取项目下的所有智能体（不包含问题）
    const agents = await db.all(
      `SELECT id, project_id, name, base_url, app_id, embed_code, created_at, updated_at,
        (SELECT COUNT(*) FROM questions WHERE agent_id = agents.id) as question_count
       FROM agents 
       WHERE project_id = ? 
       ORDER BY created_at DESC`,
      req.params.id
    );
    
    res.json({ ...project, agents });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 创建项目
router.post('/', async (req, res) => {
  try {
    const db = getDb();
    const { name, description } = req.body;
    
    const result = await db.run(
      'INSERT INTO projects (name, description) VALUES (?, ?)',
      [name, description]
    );
    
    const project = await db.get('SELECT * FROM projects WHERE id = ?', result.lastID);
    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 更新项目
router.put('/:id', async (req, res) => {
  try {
    const db = getDb();
    const { name, description } = req.body;
    
    await db.run(
      'UPDATE projects SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, description, req.params.id]
    );
    
    const project = await db.get('SELECT * FROM projects WHERE id = ?', req.params.id);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 删除项目
router.delete('/:id', async (req, res) => {
  try {
    const db = getDb();
    await db.run('DELETE FROM projects WHERE id = ?', req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
