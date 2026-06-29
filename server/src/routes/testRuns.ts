import { Router } from 'express';
import { getDb } from '../db/database';
import { callAgent } from '../utils/agentCaller';

const router = Router();

// 存储正在运行的测试任务（用于进度追踪）
const runningTests = new Map<number, { cancel: boolean }>();

// 获取测试列表
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const { agent_id } = req.query;
    
    let query = `
      SELECT tr.*, a.name as agent_name, p.name as project_name
      FROM test_runs tr
      JOIN agents a ON tr.agent_id = a.id
      JOIN projects p ON a.project_id = p.id
    `;
    let params: any[] = [];
    
    if (agent_id) {
      query += ' WHERE tr.agent_id = ?';
      params.push(agent_id);
    }
    
    query += ' ORDER BY tr.created_at DESC';
    
    const testRuns = await db.all(query, params);
    res.json(testRuns);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 获取单个测试详情
router.get('/:id', async (req, res) => {
  try {
    const db = getDb();
    const testRun = await db.get(`
      SELECT tr.*, a.name as agent_name, a.project_id
      FROM test_runs tr
      JOIN agents a ON tr.agent_id = a.id
      WHERE tr.id = ?
    `, req.params.id);
    
    if (!testRun) {
      return res.status(404).json({ error: 'Test run not found' });
    }
    
    // 获取测试结果，包含问题信息
    const results = await db.all(`
      SELECT r.*, q.content as question_content, q.answer as standard_answer, q.tags
      FROM results r
      JOIN questions q ON r.question_id = q.id
      WHERE r.test_run_id = ?
      ORDER BY q.sequence, r.id
    `, req.params.id);
    
    // 解析 tags
    results.forEach((r: any) => {
      if (r.tags) {
        try {
          r.tags = JSON.parse(r.tags);
        } catch {
          r.tags = [];
        }
      } else {
        r.tags = [];
      }
    });
    
    // 获取图片
    for (const result of results) {
      const images = await db.all(
        'SELECT id, filename, original_name, created_at FROM result_images WHERE result_id = ?',
        result.id
      );
      result.images = images;
    }
    
    res.json({ ...testRun, results });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 创建并启动测试
router.post('/', async (req, res) => {
  try {
    const db = getDb();
    const { agent_id, name, question_ids } = req.body;

    // 获取智能体信息
    const agent = await db.get('SELECT * FROM agents WHERE id = ?', agent_id);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    // 获取问题列表（如果指定了 question_ids，则只获取这些问题）
    let questions: any[];
    if (question_ids && question_ids.length > 0) {
      const placeholders = question_ids.map(() => '?').join(',');
      questions = await db.all(
        `SELECT * FROM questions WHERE agent_id = ? AND id IN (${placeholders}) ORDER BY sequence`,
        [agent_id, ...question_ids]
      );
    } else {
      // 获取该智能体的所有问题
      questions = await db.all(
        'SELECT * FROM questions WHERE agent_id = ? ORDER BY sequence',
        agent_id
      );
    }

    if (questions.length === 0) {
      return res.status(400).json({ error: 'Agent has no questions' });
    }

    // 创建测试运行记录
    const result = await db.run(
      `INSERT INTO test_runs (agent_id, name, status, progress_total, started_at)
       VALUES (?, ?, ?, ?, ?)`,
      [agent_id, name, 'running', questions.length, new Date().toISOString()]
    );

    const testRunId = result.lastID;

    // 初始化结果记录
    for (const question of questions) {
      await db.run(
        'INSERT INTO results (test_run_id, question_id, status) VALUES (?, ?, ?)',
        [testRunId, question.id, 'pending']
      );
    }

    const testRun = await db.get('SELECT * FROM test_runs WHERE id = ?', testRunId);
    res.status(201).json(testRun);

    // 在后台执行测试
    const cancelToken = { cancel: false };
    runningTests.set(testRunId, cancelToken);
    runTests(testRunId, agent, questions, cancelToken);

  } catch (error) {
    console.error('Create test run error:', error);
    res.status(500).json({ error: String(error) });
  }
});

// 取消测试
router.post('/:id/cancel', async (req, res) => {
  try {
    const db = getDb();
    const testRunId = parseInt(req.params.id);
    
    const testRun = await db.get('SELECT * FROM test_runs WHERE id = ?', testRunId);
    if (!testRun) {
      return res.status(404).json({ error: 'Test run not found' });
    }
    
    if (testRun.status !== 'running') {
      return res.status(400).json({ error: 'Test is not running' });
    }
    
    // 设置取消标志
    const token = runningTests.get(testRunId);
    if (token) {
      token.cancel = true;
    }
    
    // 更新状态
    await db.run(
      "UPDATE test_runs SET status = 'cancelled', completed_at = ? WHERE id = ?",
      [new Date().toISOString(), testRunId]
    );
    
    res.json({ message: 'Test cancelled' });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 后台执行测试
async function runTests(
  testRunId: number, 
  agent: any, 
  questions: any[],
  cancelToken: { cancel: boolean }
) {
  const db = getDb();
  
  // 请求间隔（毫秒），避免触发上游 API 速率限制
  const REQUEST_INTERVAL_MS = 3000;
  
  try {
    for (let i = 0; i < questions.length; i++) {
      // 检查是否取消
      if (cancelToken.cancel) {
        console.log(`Test ${testRunId} cancelled`);
        break;
      }
      
      const question = questions[i];
      
      // 更新当前进度
      await db.run(
        'UPDATE test_runs SET progress_current = ?, current_question_id = ? WHERE id = ?',
        [i, question.id, testRunId]
      );
      
      // 获取结果记录ID
      const resultRecord = await db.get(
        'SELECT id FROM results WHERE test_run_id = ? AND question_id = ?',
        [testRunId, question.id]
      );
      
      try {
        // 调用智能体（MAXKB 两步模式）
        const response = await callAgent({
          baseUrl: agent.base_url,
          appId: agent.app_id,
          apiKey: agent.api_key,
          headers: agent.headers ? JSON.parse(agent.headers) : {}
        }, question.content);
        
        // 更新成功结果
        await db.run(
          `UPDATE results SET 
            response_text = ?, 
            response_time_ms = ?, 
            tokens_used = ?, 
            status = ?,
            executed_at = ?
           WHERE id = ?`,
          [
            response.text, 
            response.responseTimeMs, 
            response.tokensUsed, 
            'success',
            new Date().toISOString(),
            resultRecord.id
          ]
        );
        
      } catch (error) {
        // 更新失败结果
        await db.run(
          `UPDATE results SET 
            status = ?, 
            error_message = ?,
            executed_at = ?
           WHERE id = ?`,
          ['error', String(error), new Date().toISOString(), resultRecord.id]
        );
      }
      
      // 更新进度
      await db.run(
        'UPDATE test_runs SET progress_current = ? WHERE id = ?',
        [i + 1, testRunId]
      );
      
      // 请求间隔，避免触发速率限制
      if (i < questions.length - 1 && !cancelToken.cancel) {
        await new Promise(resolve => setTimeout(resolve, REQUEST_INTERVAL_MS));
      }
    }
    
    // 完成测试
    if (!cancelToken.cancel) {
      await db.run(
        "UPDATE test_runs SET status = 'completed', completed_at = ? WHERE id = ?",
        [new Date().toISOString(), testRunId]
      );
    }
    
  } catch (error) {
    console.error('Test run error:', error);
    await db.run(
      "UPDATE test_runs SET status = 'failed' WHERE id = ?",
      testRunId
    );
  } finally {
    runningTests.delete(testRunId);
  }
}

// 更新结果（评分、备注）
router.put('/:id/results/:resultId', async (req, res) => {
  try {
    const db = getDb();
    const { manual_score, note } = req.body;
    
    await db.run(
      'UPDATE results SET manual_score = ?, note = ? WHERE id = ? AND test_run_id = ?',
      [manual_score, note, req.params.resultId, req.params.id]
    );
    
    const result = await db.get('SELECT * FROM results WHERE id = ?', req.params.resultId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 重新运行单个测试
router.post('/:id/results/:resultId/rerun', async (req, res) => {
  try {
    const db = getDb();
    const resultId = req.params.resultId;
    
    // 获取结果和智能体信息
    const result = await db.get(`
      SELECT r.*, q.content as question_content, a.*
      FROM results r
      JOIN questions q ON r.question_id = q.id
      JOIN test_runs tr ON r.test_run_id = tr.id
      JOIN agents a ON tr.agent_id = a.id
      WHERE r.id = ?
    `, resultId);
    
    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }
    
    // 重置状态
    await db.run(
      "UPDATE results SET status = 'pending', error_message = NULL WHERE id = ?",
      resultId
    );
    
    res.json({ message: 'Rerun started' });
    
    // 异步执行
    try {
      const response = await callAgent({
        baseUrl: result.base_url,
        appId: result.app_id,
        apiKey: result.api_key,
        headers: result.headers ? JSON.parse(result.headers) : {}
      }, result.question_content);
      
      await db.run(
        `UPDATE results SET 
          response_text = ?, 
          response_time_ms = ?, 
          tokens_used = ?, 
          status = ?,
          executed_at = ?
         WHERE id = ?`,
        [
          response.text, 
          response.responseTimeMs, 
          response.tokensUsed, 
          'success',
          new Date().toISOString(),
          resultId
        ]
      );
    } catch (error) {
      await db.run(
        'UPDATE results SET status = ?, error_message = ? WHERE id = ?',
        ['error', String(error), resultId]
      );
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 更新测试整体评价
router.put('/:id/review', async (req, res) => {
  try {
    const db = getDb();
    const { overall_score, overall_review } = req.body;
    
    await db.run(
      'UPDATE test_runs SET overall_score = ?, overall_review = ? WHERE id = ?',
      [overall_score, overall_review, req.params.id]
    );
    
    const testRun = await db.get('SELECT * FROM test_runs WHERE id = ?', req.params.id);
    res.json(testRun);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// 获取某个问题的历史评分记录
router.get('/history/question/:questionId', async (req, res) => {
  try {
    const db = getDb();
    const { questionId } = req.params;
    const { agent_id, limit = '10' } = req.query;
    
    let query = `
      SELECT 
        r.id,
        r.manual_score,
        r.note,
        r.response_text,
        r.status,
        r.executed_at,
        tr.id as test_run_id,
        tr.name as test_run_name,
        tr.overall_score as test_run_score,
        tr.created_at as test_created_at
      FROM results r
      JOIN test_runs tr ON r.test_run_id = tr.id
      WHERE r.question_id = ? 
        AND r.status = 'success'
        AND r.manual_score IS NOT NULL
    `;
    
    const params: any[] = [questionId];
    
    if (agent_id) {
      query += ' AND tr.agent_id = ?';
      params.push(agent_id);
    }
    
    query += ' ORDER BY tr.created_at DESC LIMIT ?';
    params.push(parseInt(limit as string));
    
    const history = await db.all(query, params);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
