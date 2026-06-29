# MAXKB API 集成技能

MAXKB (Max Knowledge Base) 是一个开源的知识库问答系统。本技能总结与 MAXKB API 对接的核心要点和最佳实践。

## 核心概念

### 两步调用模式

MAXKB 的 API 采用**会话模式**，任何对话都需要先开启会话，然后发送消息：

```
Step 1: GET  /api/application/{app_id}/chat/open  → 返回 chat_id
Step 2: POST /api/application/chat_message/{chat_id}  → 发送消息并获取回复
```

**关键点**：
- `chat/open` 是 **GET** 请求，不是 POST
- `chat_message/{chat_id}` 是 POST 请求
- 需要在 Header 中提供 `Authorization`

## 认证方式

MAXKB 使用单一的 Authorization Token 进行认证：

```http
Authorization: application-xxxxxxxxxxxxxxxx
Content-Type: application/json
```

**获取方式**：在 MAXKB 后台 → 应用 → API 访问中获取。

## 完整调用示例

### TypeScript/Node.js

```typescript
interface AgentConfig {
  baseUrl: string;    // 如: https://your-maxkb-host.example.com
  appId: string;      // 如: your-app-id
  apiKey: string;     // Authorization Token
}

interface AgentResponse {
  text: string;
  tokensUsed?: number;
  responseTimeMs: number;
  chatId?: string;
}

async function callAgent(config: AgentConfig, message: string): Promise<AgentResponse> {
  const startTime = Date.now();
  
  // === Step 1: 开启会话 (GET) ===
  const openUrl = `${config.baseUrl}/api/application/${config.appId}/chat/open`;
  
  const openResponse = await fetch(openUrl, {
    method: 'GET',  // ⚠️ 注意是 GET，不是 POST
    headers: {
      'Authorization': config.apiKey,
      'Content-Type': 'application/json'
    }
  });
  
  if (!openResponse.ok) {
    const errorText = await openResponse.text();
    throw new Error(`Step 1 failed: ${openResponse.status} ${errorText}`);
  }
  
  const openData = await openResponse.json();
  if (openData.code !== 200) {
    throw new Error(`Step 1 error: ${openData.code} ${openData.message}`);
  }
  
  const chatId = openData.data;
  if (!chatId) {
    throw new Error('Step 1 failed: no chat_id returned');
  }
  
  // === Step 2: 发送消息 (POST) ===
  const messageUrl = `${config.baseUrl}/api/application/chat_message/${chatId}`;
  
  const messageResponse = await fetch(messageUrl, {
    method: 'POST',
    headers: {
      'Authorization': config.apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: message,
      re_chat: false,   // 是否重新生成
      stream: false     // 是否流式返回
    })
  });
  
  const messageData = await messageResponse.json();
  const responseTimeMs = Date.now() - startTime;
  
  if (messageData.code !== 200) {
    throw new Error(`Step 2 error: ${messageData.code} ${messageData.message}`);
  }
  
  const data = messageData.data || {};
  return {
    text: data.content || '',
    tokensUsed: data.prompt_tokens + data.completion_tokens,
    responseTimeMs,
    chatId
  };
}
```

## 常见错误与解决方案

| 错误 | 原因 | 解决方案 |
|------|------|----------|
| `500 方法 "POST" 不被允许` | 使用了 POST 调用 `chat/open` | 改为 **GET** 请求 |
| `401 Unauthorized` | Authorization Token 无效 | 检查 token 是否过期，从 MAXKB 后台重新获取 |
| `404 Not Found` | app_id 错误或应用不存在 | 确认 app_id 与 MAXKB 后台一致 |
| `Step 1 failed: no chat_id returned` | 响应格式异常 | 检查 MAXKB 版本，确认返回结构 |

## API 响应结构

### Step 1 响应 (chat/open)
```json
{
  "code": 200,
  "message": "操作成功",
  "data": "chat-abc123xyz"  // chat_id
}
```

### Step 2 响应 (chat_message)
```json
{
  "code": 200,
  "message": "操作成功",
  "data": {
    "content": "这是AI的回复内容...",
    "prompt_tokens": 150,
    "completion_tokens": 200
  }
}
```

## 最佳实践

### 1. 会话复用
对于连续的对话，复用同一个 `chat_id` 可以保持上下文：

```typescript
// 首次调用获取 chatId
const { text, chatId } = await callAgent(config, "你好");

// 后续调用复用 chatId（需要修改 callAgent 支持传入 chatId）
const { text: reply } = await callAgent(config, "继续刚才的话题", chatId);
```

### 2. 连接测试 UI
建议提供分步测试界面，让用户清楚看到每一步的状态：

```
[✓] 步骤 1: 获取会话 ID
[✓] 步骤 2: 发送测试消息  
[✓] 步骤 3: 接收响应

测试通过！响应时间: 1.2s
```

### 3. 超时处理
MAXKB 响应可能较慢，建议设置合理的超时时间：

```typescript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超时

const response = await fetch(url, {
  ...options,
  signal: controller.signal
});

clearTimeout(timeoutId);
```

### 4. 流式响应（可选）
如需流式输出，将 `stream` 设为 `true`：

```typescript
body: JSON.stringify({
  message: message,
  re_chat: false,
  stream: true  // 开启流式
})
```

然后使用 `ReadableStream` 处理分块返回的数据。

## 配置项说明

| 配置项 | 说明 | 示例 |
|--------|------|------|
| `baseUrl` | MAXKB 服务地址 | `https://your-maxkb-host.example.com` |
| `appId` | 应用 ID | `your-app-id` |
| `apiKey` | 授权令牌 | `application-xxxxxxxxxxxxxxxx` |

## 调试技巧

1. **使用浏览器开发者工具**：在 Network 面板中观察两步请求的详细信息
2. **日志记录**：记录每一步的响应时间和返回状态
3. **curl 测试**：
   ```bash
   # Step 1
   curl -X GET "https://your-maxkb-host.example.com/api/application/{app_id}/chat/open" \
        -H "Authorization: application-xxx"
   
   # Step 2
   curl -X POST "https://your-maxkb-host.example.com/api/application/chat_message/{chat_id}" \
        -H "Authorization: application-xxx" \
        -H "Content-Type: application/json" \
        -d '{"message":"你好","re_chat":false,"stream":false}'
   ```

## 参考资源

- MAXKB 官方文档：https://maxkb.cn/docs/
- 本技能来自项目：`agent-testing-tool`
