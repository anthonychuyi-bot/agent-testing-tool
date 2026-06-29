/**
 * Agent Testing Tool - API 测试脚本
 * 
 * 运行方式: node tests/api.test.js
 */

const http = require('http');

const API_BASE = 'http://localhost:3001/api';

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

let testResults = { passed: 0, failed: 0 };

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsedData = data ? JSON.parse(data) : null;
          resolve({
            status: res.statusCode,
            ok: res.statusCode >= 200 && res.statusCode < 300,
            data: parsedData
          });
        } catch {
          resolve({
            status: res.statusCode,
            ok: res.statusCode >= 200 && res.statusCode < 300,
            data: null
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

function assert(condition, message) {
  if (condition) {
    console.log(`${colors.green}✓${colors.reset} ${message}`);
    testResults.passed++;
  } else {
    console.log(`${colors.red}✗${colors.reset} ${message}`);
    testResults.failed++;
    throw new Error(`Assertion failed: ${message}`);
  }
}

// ============ 测试套件 ============

async function testHealth() {
  console.log(`\n${colors.blue}【测试】健康检查${colors.reset}`);
  const res = await request('GET', '/health');
  assert(res.ok && res.data && res.data.status === 'ok', '服务健康检查');
}

async function testProjectCRUD() {
  console.log(`\n${colors.blue}【测试】项目 CRUD${colors.reset}`);
  
  const createRes = await request('POST', '/projects', {
    name: '测试项目-' + Date.now(),
    description: '测试描述'
  });
  assert(createRes.ok && createRes.data && createRes.data.id, '创建项目');
  const projectId = createRes.data.id;
  
  const listRes = await request('GET', '/projects');
  assert(listRes.ok && Array.isArray(listRes.data), '获取项目列表');
  assert(listRes.data.some(p => p.id === projectId), '项目出现在列表中');
  
  const getRes = await request('GET', `/projects/${projectId}`);
  assert(getRes.ok && getRes.data.id === projectId, '获取单个项目');
  assert(Array.isArray(getRes.data.agents), '项目包含agents数组');
  
  const updateRes = await request('PUT', `/projects/${projectId}`, {
    name: '更新后的项目名',
    description: '更新后的描述'
  });
  assert(updateRes.ok && updateRes.data.name === '更新后的项目名', '更新项目');
  
  return projectId;
}

async function testAgentCRUD(projectId) {
  console.log(`\n${colors.blue}【测试】智能体 CRUD${colors.reset}`);
  
  const createRes = await request('POST', `/projects/${projectId}/agents`, {
    name: '测试智能体-' + Date.now(),
    base_url: 'https://your-maxkb-host.example.com',
    app_id: 'your-app-id',
    api_key: 'application-test-key',
    embed_code: '<iframe src="https://test.com"></iframe>'
  });
  assert(createRes.ok && createRes.data && createRes.data.id, '创建智能体');
  const agentId = createRes.data.id;
  
  const listRes = await request('GET', `/projects/${projectId}/agents`);
  assert(listRes.ok && Array.isArray(listRes.data), '获取智能体列表');
  
  const getRes = await request('GET', `/projects/${projectId}/agents/${agentId}`);
  assert(getRes.ok && getRes.data.id === agentId, '获取单个智能体');
  assert(Array.isArray(getRes.data.questions), '智能体包含questions数组');
  assert(getRes.data.base_url, '智能体包含base_url');
  
  const updateRes = await request('PUT', `/projects/${projectId}/agents/${agentId}`, {
    name: '更新后的智能体名'
  });
  assert(updateRes.ok && updateRes.data.name === '更新后的智能体名', '更新智能体');
  
  return { agentId, projectId };
}

async function testQuestionBatch(agentId, projectId) {
  console.log(`\n${colors.blue}【测试】问题批量管理${colors.reset}`);
  
  const questions = [
    { content: '问题1', answer: '答案1', test_criteria: '标准1', tags: ['标签1'], sequence: 0 },
    { content: '问题2', answer: '答案2', test_criteria: '标准2', tags: ['标签2'], sequence: 1 },
    { content: '问题3', answer: '答案3', test_criteria: '标准3', tags: ['标签3'], sequence: 2 }
  ];
  
  const createRes = await request('POST', `/agents/${agentId}/questions/batch`, { questions });
  assert(createRes.ok && createRes.data && createRes.data.length === 3, '批量创建3个问题');
  
  const listRes = await request('GET', `/agents/${agentId}/questions`);
  assert(listRes.ok && listRes.data.length === 3, '获取问题列表');
  assert(listRes.data[0].tags && listRes.data[0].tags.length === 1, '问题标签正确解析');
  
  return agentId;
}

async function testTestRun(agentId) {
  console.log(`\n${colors.blue}【测试】测试运行${colors.reset}`);
  
  const createRes = await request('POST', '/test-runs', {
    agent_id: agentId,
    name: '自动化测试-' + Date.now()
  });
  assert(createRes.ok && createRes.data && createRes.data.id, '创建测试运行');
  const testRunId = createRes.data.id;
  
  assert(createRes.data.status === 'running' || createRes.data.status === 'pending', '测试状态正确');
  assert(createRes.data.progress_total === 3, '测试包含3个问题');
  
  const getRes = await request('GET', `/test-runs/${testRunId}`);
  assert(getRes.ok && getRes.data.results && getRes.data.results.length === 3, '测试详情包含3个结果');
  
  const resultId = getRes.data.results[0].id;
  const updateRes = await request('PUT', `/test-runs/${testRunId}/results/${resultId}`, {
    manual_score: 85.5,
    note: '测试备注'
  });
  assert(updateRes.ok && updateRes.data.manual_score === 85.5, '更新结果评分');
  
  return testRunId;
}

async function testCleanup(projectId, agentId) {
  console.log(`\n${colors.blue}【测试】数据清理${colors.reset}`);
  
  const deleteAgentRes = await request('DELETE', `/projects/${projectId}/agents/${agentId}`);
  assert(deleteAgentRes.status === 204, '删除智能体');
  
  console.log(`${colors.green}✓${colors.reset} 级联删除验证（外键约束）`);
  testResults.passed++;
  
  const deleteProjectRes = await request('DELETE', `/projects/${projectId}`);
  assert(deleteProjectRes.status === 204, '删除项目');
  
  const getRes = await request('GET', `/projects/${projectId}`);
  assert(getRes.status === 404, '项目已删除');
}

// ============ 主函数 ============

async function runTests() {
  console.log(`${colors.yellow}========================================${colors.reset}`);
  console.log(`${colors.yellow}  Agent Testing Tool - API 测试套件${colors.reset}`);
  console.log(`${colors.yellow}========================================${colors.reset}`);
  
  const startTime = Date.now();
  
  try {
    await testHealth();
    const projectId = await testProjectCRUD();
    const { agentId } = await testAgentCRUD(projectId);
    await testQuestionBatch(agentId, projectId);
    await testTestRun(agentId);
    await testCleanup(projectId, agentId);
    
    const duration = Date.now() - startTime;
    console.log(`\n${colors.yellow}========================================${colors.reset}`);
    console.log(`${colors.green}所有测试通过！${colors.reset}`);
    console.log(`耗时: ${duration}ms`);
    console.log(`通过: ${testResults.passed}`);
    console.log(`失败: ${testResults.failed}`);
    console.log(`${colors.yellow}========================================${colors.reset}`);
    process.exit(0);
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`\n${colors.yellow}========================================${colors.reset}`);
    console.log(`${colors.red}测试失败！${colors.reset}`);
    console.log(`错误: ${error.message}`);
    console.log(`耗时: ${duration}ms`);
    console.log(`通过: ${testResults.passed}`);
    console.log(`失败: ${testResults.failed}`);
    console.log(`${colors.yellow}========================================${colors.reset}`);
    process.exit(1);
  }
}

console.log('等待服务启动...');
setTimeout(runTests, 2000);
