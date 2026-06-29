# MAXKB API 集成指南（两步调用模式）

> 本文档详细说明如何对接 MAXKB 的**两步调用模式**。

---

## 接口调用流程

MAXKB 的 API 需要**分两步调用**：

```
┌─────────────────┐     Step 1: 开启会话      ┌─────────────────┐
│   测试工具       │ ───────────────────────→ │  MAXKB Server   │
│                 │  POST /chat/open         │                 │
│                 │                          │  返回 chat_id   │
│                 │ ←─────────────────────── │                 │
└─────────────────┘                          └─────────────────┘
         │                                           │
         │         Step 2: 发送消息                 │
         ↓                                           ↓
┌─────────────────┐     携带 chat_id      ┌─────────────────┐
│   测试工具       │ ───────────────────→ │  MAXKB Server   │
│                 │  POST /chat_message/  │                 │
│                 │       {chat_id}       │  返回回答内容    │
│                 │ ←───────────────────  │                 │
└─────────────────┘                          └─────────────────┘
```

---

## Step 1: 开启会话

### 请求

```http
POST https://你的域名/api/application/{app_id}/chat/open
```

**请求头**:
```http
Authorization: application-你的密钥
Content-Type: application/json
```

**请求体**: 空（不需要 body）

### 响应

```json
{
    "code": 200,
    "message": "成功",
    "data": "your-chat-id"
}
```

**说明**: `data` 字段就是 **chat_id**（会话ID），后续所有问题都要用这个 ID。

---

## Step 2: 发送消息

### 请求

```http
POST https://你的域名/api/application/chat_message/{chat_id}
```

**URL 参数**:
- `chat_id`: Step 1 获取的会话ID

**请求头**:
```http
Authorization: application-你的密钥
Content-Type: application/json
```

**请求体**:
```json
{
  "message": "你的问题内容",
  "re_chat": false,
  "stream": false
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `message` | string | 是 | 用户输入的问题 |
| `re_chat` | boolean | 否 | 是否重新生成，默认 false |
| `stream` | boolean | 否 | 是否流式输出，默认 false |

### 响应

```json
{
    "code": 200,
    "message": "成功",
    "data": {
        "chat_id": "your-chat-id",
        "id": "42b4c674-17b4-11f1-b897-0242ac130002",
        "content": "AI的回答内容...",
        "is_end": true,
        "completion_tokens": 12225,
        "prompt_tokens": 1081
    }
}
```

**关键字段**:
- `data.content`: AI 的完整回答（Markdown 格式）
- `data.completion_tokens`: 输出 token 数
- `data.prompt_tokens`: 输入 token 数

---

## 完整调用示例

### cURL 示例

**Step 1 - 开启会话**:
```bash
curl --location 'https://your-maxkb-host.example.com/api/application/your-app-id/chat/open' \
--header 'Authorization: application-xxxxxxxxxxxxxxxx' \
--header 'Content-Type: application/json' \
--data ''
```

**Step 2 - 发送消息**:
```bash
curl --location 'https://your-maxkb-host.example.com/api/application/chat_message/your-chat-id' \
--header 'Authorization: application-xxxxxxxxxxxxxxxx' \
--header 'Content-Type: application/json' \
--data '{
  "message": "房地产项目售价与销售量的关系，用什么指标来评价",
  "re_chat": false,
  "stream": false
}'
```

---

## 在测试工具中的配置

### 需要填写的参数

| 参数 | 示例值 | 说明 |
|------|--------|------|
| **API URL** | `https://your-maxkb-host.example.com` | MAXKB 服务域名 |
| **App ID** | `your-app-id` | 应用ID（在URL中） |
| **Authorization** | `application-xxxxxxxxxxxxxxxx` | 认证密钥 |

### 配置示例

```
智能体名称: 示例问答机器人
API URL: https://your-maxkb-host.example.com
App ID: your-app-id
Authorization: application-xxxxxxxxxxxxxxxx
```

---

## 测试执行逻辑

针对每个问题，系统会：

1. **先调用** `/chat/open` 开启新会话（获取 chat_id）
2. **再调用** `/chat_message/{chat_id}` 发送问题
3. **记录响应** 内容、token使用量、响应时间
4. **关闭会话**（测试完成）

**注意**: 每个问题都是独立的会话，互不影响。

---

## 常见问题

### Q1: 为什么需要两步调用？

MAXKB 使用会话（Session）机制来维护对话上下文。`chat/open` 创建会话，`chat_message` 在会话中发送消息。

### Q2: chat_id 会过期吗？

会的。chat_id 有过期时间，通常几小时后失效。所以测试时要及时使用。

### Q3: 可以一个会话问多个问题吗？

可以。但我们的测试工具为了简化，每个问题都用独立会话。

### Q4: 如何获取 App ID？

在 MAXKB 后台 → 应用管理 → 应用详情 → URL 中的 UUID 部分：
```
https://your-maxkb-host.example.com/api/application/{这里}/chat/open
```

---

## 参考

- MAXKB 官方文档: https://maxkb.cn/docs/
- 接口调试工具: Postman, curl, 或浏览器开发者工具
