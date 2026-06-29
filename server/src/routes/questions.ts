import { Router } from 'express';
import { getDb } from '../db/database';

const router = Router({ mergeParams: true });

// 获取智能体的所有问题
router.get('/', async (req: any, res) => {
  try {
    const db = getDb();
    const agentId = req.params.agentId;
    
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
    
    res.json(questions);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 批量创建/更新问题（覆盖式）
router.post('/batch', async (req: any, res) => {
  try {
    const db = getDb();
    const agentId = req.params.agentId;
    const { questions } = req.body;
    
    if (!Array.isArray(questions)) {
      return res.status(400).json({ error: 'questions must be an array' });
    }
    
    // 先删除该智能体的所有现有问题
    await db.run('DELETE FROM questions WHERE agent_id = ?', agentId);
    
    // 批量插入新问题
    const createdQuestions = [];
    
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.content || !q.content.trim()) continue;
      
      const result = await db.run(
        'INSERT INTO questions (agent_id, content, answer, test_criteria, tags, sequence) VALUES (?, ?, ?, ?, ?, ?)',
        [
          agentId, 
          q.content, 
          q.answer || null, 
          q.test_criteria || null,
          JSON.stringify(q.tags || []),
          i
        ]
      );
      
      const question = await db.get('SELECT * FROM questions WHERE id = ?', result.lastID);
      if (question.tags) {
        try {
          question.tags = JSON.parse(question.tags);
        } catch {
          question.tags = [];
        }
      } else {
        question.tags = [];
      }
      createdQuestions.push(question);
    }
    
    res.status(201).json(createdQuestions);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 创建单个问题
router.post('/', async (req: any, res) => {
  try {
    const db = getDb();
    const agentId = req.params.agentId;
    const { content, answer, test_criteria, tags, sequence } = req.body;
    
    const result = await db.run(
      'INSERT INTO questions (agent_id, content, answer, test_criteria, tags, sequence) VALUES (?, ?, ?, ?, ?, ?)',
      [agentId, content, answer || null, test_criteria || null, JSON.stringify(tags || []), sequence || 0]
    );
    
    const question = await db.get('SELECT * FROM questions WHERE id = ?', result.lastID);
    if (question.tags) {
      try {
        question.tags = JSON.parse(question.tags);
      } catch {
        question.tags = [];
      }
    } else {
      question.tags = [];
    }
    
    res.status(201).json(question);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 更新单个问题
router.put('/:questionId', async (req: any, res) => {
  try {
    const db = getDb();
    const { questionId } = req.params;
    const { content, answer, test_criteria, tags, sequence } = req.body;
    
    await db.run(
      'UPDATE questions SET content = ?, answer = ?, test_criteria = ?, tags = ?, sequence = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [content, answer || null, test_criteria || null, JSON.stringify(tags || []), sequence || 0, questionId]
    );
    
    const question = await db.get('SELECT * FROM questions WHERE id = ?', questionId);
    if (question.tags) {
      try {
        question.tags = JSON.parse(question.tags);
      } catch {
        question.tags = [];
      }
    } else {
      question.tags = [];
    }
    
    res.json(question);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 删除问题
router.delete('/:questionId', async (req: any, res) => {
  try {
    const db = getDb();
    await db.run('DELETE FROM questions WHERE id = ?', req.params.questionId);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
