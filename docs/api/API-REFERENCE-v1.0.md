# Agent Testing Tool - API 接口文档

> 版本: 1.0  
> 基础 URL: `http://localhost:3001/api`

---

## 通用说明

### 响应格式
所有响应均为 JSON 格式。

**成功响应**:
```json
{
  "data": { ... }
}
```

**错误响应**:
```json
{
  "error": "错误信息"
}
```

### HTTP 状态码
| 状态码 | 含义 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 204 | 删除成功（无内容） |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 1. 健康检查

### GET /health
检查服务状态。

**响应示例**:
```json
{
  "status": "ok",
  "timestamp": "2026-03-04T01:33:23.621Z"
}
```

---

## 2. 项目管理

### GET /projects
获取项目列表。

**响应示例**:
```json
[
  {
    "id": 1,
    "name": "客服机器人测试",
    "description": "测试不同模型的客服能力",
    "system_prompt": "你是专业客服...",
    "created_at": "2026-03-04T01:00:00.000Z",
    "updated_at": "2026-03-04T01:00:00.000Z"
  }
]
```

### POST /projects
创建项目。

**请求体**:
```json
{
  "name": "项目名称（必填）",
  "description": "项目描述（可选）",
  "system_prompt": "通用提示词（可选）"
}
```

### GET /projects/:id
获取项目详情，包含问题和智能体。

**响应示例**:
```json
{
  "id": 1,
  "name": "客服机器人测试",
  "description": "...",
  "system_prompt": "...",
  "questions": [...],
  "agents": [...],
  "created_at": "...",
  "updated_at": "..."
}
```

### PUT /projects/:id
更新项目。

**请求体**:
```json
{
  "name": "新名称",
  "description": "新描述",
  "system_prompt": "新提示词"
}
```

### DELETE /projects/:id
删除项目及其所有关联数据。

---

## 3. 智能体管理

### GET /agents
获取智能体列表。

**查询参数**:
- `project_id`: 按项目筛选

**响应示例**:
```json
[
  {
    "id": 1,
    "project_id": 1,
    "name": "GPT-4",
    "api_url": "https://api.openai.com/v1/chat/completions",
    "api_type": "openai",
    "model": "gpt-4",
    "temperature": 0.7,
    "max_tokens": 2048,
    "created_at": "...",
    "updated_at": "..."
  }
]
```

**注意**: 响应中不包含 `api_key` 字段。

### POST /agents
创建智能体。

**请求体**:
```json
{
  "project_id": 1,                    // 关联项目（可选）
  "name": "智能体名称（必填）",
  "api_url": "API地址（必填）",
  "api_key": "API密钥（可选）",
  "api_type": "openai|coze",         // 默认 openai
  "model": "模型名称或Bot ID",
  "temperature": 0.7,
  "max_tokens": 2048,
  "headers": {}                       // 额外请求头
}
```

### POST /agents/test
测试智能体连接（无需先保存）。

**请求体**:
```json
{
  "api_url": "https://api.coze.cn/v3/chat",
  "api_key": "pat_xxxxx",
  "api_type": "coze",
  "model": "123456789",
  "temperature": 0.7,
  "max_tokens": 2048,
  "headers": {},
  "test_message": "你好",            // 测试消息（可选）
  "system_prompt": "你是助手"        // 系统提示词（可选）
}
```

**响应示例**:
```json
{
  "success": true,
  "message": "连接成功！响应时间: 1234ms",
  "response": {
    "text": "你好！很高兴为你服务。",
    "responseTimeMs": 1234,
    "tokensUsed": 50
  }
}
```

### POST /agents/:id/test
测试已保存的智能体。

**请求体**:
```json
{
  "test_message": "你好（可选，默认有测试消息）"
}
```

### PUT /agents/:id
更新智能体。`api_key` 为空时不更新密钥。

**请求体**: 同创建

### DELETE /agents/:id
删除智能体。

---

## 4. 问题管理

### GET /projects/:project_id/questions
获取项目的问题列表。

**响应示例**:
```json
[
  {
    "id": 1,
    "project_id": 1,
    "content": "产品价格是多少？",
    "answer": "我们的产品是免费使用的。",
    "test_criteria": "必须说明价格\n可以提及免费原因",
    "category": "价格咨询",
    "sequence": 0,
    "created_at": "...",
    "updated_at": "..."
  }
]
```

### POST /projects/:project_id/questions
创建单个问题。

**请求体**:
```json
{
  "content": "问题内容（必填）",
  "answer": "标准答案（可选）",
  "test_criteria": "测试标准（可选）",
  "category": "分类（可选）",
  "sequence": 0
}
```

### POST /projects/:project_id/questions/batch
批量创建问题。

**请求体**:
```json
{
  "questions": [
    {
      "content": "问题1",
      "answer": "答案1",
      "test_criteria": "标准1",
      "category": "分类1",
      "sequence": 0
    },
    {
      "content": "问题2",
      "answer": "答案2",
      "test_criteria": "标准2",
      "category": "分类2",
      "sequence": 1
    }
  ]
}
```

**注意**: 这会创建新的问题，不会删除已有的。

### PUT /projects/:project_id/questions/batch
批量更新问题。

**请求体**:
```json
{
  "questions": [
    {
      "id": 1,              // 更新已有问题
      "content": "更新后的问题",
      "answer": "更新后的答案"
    },
    {
      "content": "新问题",   // 没有 id 会创建（但此接口主要用于更新）
      "answer": "新答案"
    }
  ]
}
```

### PUT /projects/:project_id/questions/:id
更新单个问题。

### DELETE /projects/:project_id/questions/:id
删除问题。

---

## 5. 测试运行

### GET /test-runs
获取测试列表。

**查询参数**:
- `project_id`: 按项目筛选

**响应示例**:
```json
[
  {
    "id": 1,
    "project_id": 1,
    "name": "第一轮对比测试",
    "status": "completed",
    "started_at": "2026-03-04T02:00:00.000Z",
    "completed_at": "2026-03-04T02:05:00.000Z",
    "created_at": "..."
  }
]
```

### POST /test-runs
创建并启动测试。

**请求体**:
```json
{
  "project_id": 1,                    // 项目 ID（必填）
  "name": "测试名称（必填）",
  "agent_ids": [1, 2, 3]             // 要测试的智能体 ID 数组（必填）
}
```

**说明**:
- 创建后立即返回，测试在后台异步执行
- 系统会为每个问题的每个智能体创建一条 result 记录

### GET /test-runs/:id
获取测试详情和结果。

**响应示例**:
```json
{
  "id": 1,
  "project_id": 1,
  "name": "第一轮对比测试",
  "status": "completed",
  "results": [
    {
      "id": 1,
      "question_id": 1,
      "agent_id": 1,
      "question_content": "产品价格是多少？",
      "standard_answer": "免费使用",
      "agent_name": "GPT-4",
      "api_type": "openai",
      "response_text": "我们的产品是免费使用的！",
      "response_time_ms": 1234,
      "tokens_used": 50,
      "manual_score": 95,
      "note": "回答准确且友好",
      "status": "success",
      "images": []
    }
  ]
}
```

### PUT /test-runs/:id/results/:result_id
更新结果（评分、备注）。

**请求体**:
```json
{
  "manual_score": 95,     // 人工评分 0-100（可选）
  "note": "备注内容"       // 备注（可选）
}
```

### POST /test-runs/:id/results/:result_id/rerun
重新运行单个测试。

---

## 6. 文件上传

### POST /uploads/results/:result_id
上传图片到测试结果。

**请求体**: `multipart/form-data`
- `image`: 图片文件

**响应示例**:
```json
{
  "id": 1,
  "result_id": 1,
  "filename": "1712345678901-123456789.jpg",
  "original_name": "screenshot.jpg",
  "created_at": "..."
}
```

### GET /uploads/:filename
获取图片。

### DELETE /uploads/:image_id
删除图片。

---

## 7. Coze API 接入示例

### 配置参数
```json
{
  "name": "Coze 客服机器人",
  "api_type": "coze",
  "api_url": "https://api.coze.cn/v3/chat",
  "api_key": "pat_xxxxxxxxxxxxxxxxxxxxxx",
  "model": "123456789",           // Bot ID
  "temperature": 0.7,
  "max_tokens": 2048
}
```

### 测试连接
```bash
curl -X POST http://localhost:3001/api/agents/test \
  -H "Content-Type: application/json" \
  -d '{
    "api_url": "https://api.coze.cn/v3/chat",
    "api_key": "pat_xxx",
    "api_type": "coze",
    "model": "123456789",
    "test_message": "你好"
  }'
```

---

## 8. 错误码说明

| 错误信息 | 说明 | 处理建议 |
|----------|------|----------|
| Agent API error: 401 | API Key 无效 | 检查 Key 是否正确 |
| Agent API error: 404 | API URL 错误 | 检查 URL 是否正确 |
| Agent API error: 429 | 请求过于频繁 | 稍后重试或降低并发 |
| Database not initialized | 数据库未初始化 | 重启服务 |
