import { Router } from 'express';
import { getDb } from '../db/database';
import { callAgent, testAgentConnection } from '../utils/agentCaller';

const router = Router({ mergeParams: true });

// 获取项目的所有智能体
router.get('/', async (req: any, res) => {
  try {
    const db = getDb();
    const projectId = req.params.projectId;
    
    const agents = await db.all(
      `SELECT id, project_id, name, base_url, app_id, embed_code, created_at, updated_at 
       FROM agents 
       WHERE project_id = ? 
       ORDER BY created_at DESC`,
      projectId
    );
    
    res.json(agents);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 获取单个智能体详情（包含问题列表）
router.get('/:agentId', async (req: any, res) => {
  try {
    const db = getDb();
    const { agentId } = req.params;
    
    const agent = await db.get(
      'SELECT id, project_id, name, base_url, app_id, api_key, embed_code, headers, created_at, updated_at FROM agents WHERE id = ?',
      agentId
    );
    
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    
    // 获取问题列表
    const questions = await db.all(
      'SELECT * FROM questions WHERE agent_id = ? ORDER BY sequence, created_at',
      agentId
    );
    
    // 解析 tags JSON
    questions.forEach((q: any) => {
      if (q.tags) {
        try {
          q.tags = JSON.parse(q.tags);
        } catch {
          q.tags = [];
        }
      } else {
        q.tags = [];
      }
    });
    
    res.json({ ...agent, questions });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 创建智能体
router.post('/', async (req: any, res) => {
  try {
    const db = getDb();
    const projectId = req.params.projectId;
    const { name, base_url, app_id, api_key, embed_code, headers } = req.body;
    
    const result = await db.run(
      `INSERT INTO agents (project_id, name, base_url, app_id, api_key, embed_code, headers)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [projectId, name, base_url || null, app_id || null, api_key || null, embed_code || null, JSON.stringify(headers || {})]
    );
    
    const agent = await db.get(
      'SELECT id, project_id, name, base_url, app_id, embed_code, created_at, updated_at FROM agents WHERE id = ?',
      result.lastID
    );
    
    res.status(201).json(agent);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 更新智能体
router.put('/:agentId', async (req: any, res) => {
  try {
    const db = getDb();
    const { agentId } = req.params;
    const { name, base_url, app_id, api_key, embed_code, headers } = req.body;
    
    let updates: string[] = [];
    let params: any[] = [];
    
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (base_url !== undefined) {
      updates.push('base_url = ?');
      params.push(base_url);
    }
    if (app_id !== undefined) {
      updates.push('app_id = ?');
      params.push(app_id);
    }
    if (api_key !== undefined) {
      updates.push('api_key = ?');
      params.push(api_key);
    }
    if (embed_code !== undefined) {
      updates.push('embed_code = ?');
      params.push(embed_code);
    }
    if (headers !== undefined) {
      updates.push('headers = ?');
      params.push(JSON.stringify(headers));
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(agentId);
    
    await db.run(
      `UPDATE agents SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    const agent = await db.get(
      'SELECT id, project_id, name, base_url, app_id, embed_code, created_at, updated_at FROM agents WHERE id = ?',
      agentId
    );
    
    res.json(agent);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 删除智能体
router.delete('/:agentId', async (req: any, res) => {
  try {
    const db = getDb();
    await db.run('DELETE FROM agents WHERE id = ?', req.params.agentId);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 测试智能体连接（不需要保存）
router.post('/test', async (req, res) => {
  try {
    const { base_url, app_id, api_key, headers, test_message } = req.body;
    
    if (!base_url || !app_id || !api_key) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required fields: base_url, app_id, api_key' 
      });
    }
    
    const result = await testAgentConnection({
      baseUrl: base_url,
      appId: app_id,
      apiKey: api_key,
      headers: headers || {}
    }, test_message);
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: String(error) });
  }
});

// 测试已保存的智能体
router.post('/:agentId/test', async (req: any, res) => {
  try {
    const db = getDb();
    const agent = await db.get('SELECT * FROM agents WHERE id = ?', req.params.agentId);
    
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found' });
    }
    
    if (!agent.base_url || !agent.app_id || !agent.api_key) {
      return res.status(400).json({ 
        success: false, 
        message: '智能体配置不完整，需要 base_url, app_id, api_key' 
      });
    }
    
    const { test_message } = req.body;
    
    const result = await testAgentConnection({
      baseUrl: agent.base_url,
      appId: agent.app_id,
      apiKey: agent.api_key,
      headers: agent.headers ? JSON.parse(agent.headers) : {}
    }, test_message);
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: String(error) });
  }
});

export default router;
