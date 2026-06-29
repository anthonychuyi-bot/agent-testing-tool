# Coze 工作流接入指南

> 本文档详细介绍如何配置 Coze 工作流作为智能体测试源。

---

## 目录

1. [Coze 简介](#1-coze-简介)
2. [获取必要信息](#2-获取必要信息)
3. [配置步骤](#3-配置步骤)
4. [常见问题](#4-常见问题)
5. [调试技巧](#5-调试技巧)

---

## 1. Coze 简介

Coze（扣子）是字节跳动推出的 AI 应用开发平台，支持：
- 可视化工作流编排
- 插件扩展能力
- API 发布和调用

支持的平台：
- [Coze 国内版](https://www.coze.cn) - 对接豆包大模型
- [Coze 国际版](https://www.coze.com) - 对接 GPT-4 等

本系统支持 Coze 的 Chat API 格式。

---

## 2. 获取必要信息

### 2.1 获取 Bot ID

**方法一：从 URL 获取**
1. 打开 Coze 平台，进入你的 Bot
2. 查看浏览器地址栏：
   ```
   https://www.coze.cn/space/xxx/bot/123456789
   ```
3. `123456789` 就是 Bot ID

**方法二：从设置页面获取**
1. 进入 Bot 编辑页面
2. 点击右上角「设置」
3. 在基本信息中查看 Bot ID

### 2.2 获取 Personal Access Token

1. 登录 Coze 平台
2. 点击右上角头像 → 「设置」→ 「访问令牌」
3. 点击「创建令牌」
4. 填写名称，选择有效期，勾选权限（至少需要 `Bot` 权限）
5. 复制生成的 Token（格式：`pat_xxxxxxxxxx`）

**⚠️ 重要**: Token 只在创建时显示一次，请妥善保存！

### 2.3 确认 API 端点

| 平台 | API URL |
|------|---------|
| Coze 国内版 | `https://api.coze.cn/v3/chat` |
| Coze 国际版 | `https://api.coze.com/v3/chat` |

---

## 3. 配置步骤

### 3.1 在系统中添加 Coze 智能体

1. 进入项目详情页 → 「智能体」标签
2. 点击「添加智能体」
3. 填写配置：

```
名称: Coze 客服机器人
API 类型: Coze 工作流
API URL: https://api.coze.cn/v3/chat
API Key: pat_xxxxxxxxxxxxx
Bot ID: 123456789
Temperature: 0.7
Max Tokens: 2048
```

### 3.2 测试连接

1. 在编辑表单中，找到「连接测试」区域
2. 可以修改测试消息（默认：「你好，这是一个测试消息。」）
3. 点击「测试连接」按钮
4. 等待结果：
   - ✅ **成功**: 显示响应时间和 Bot 返回的内容
   - ❌ **失败**: 显示错误信息，根据提示排查

### 3.3 保存并使用

测试通过后，点击「保存」按钮。

---

## 4. 常见问题

### Q1: 测试连接返回 401 Unauthorized

**原因**: Token 无效或过期

**解决**:
1. 检查 Token 是否完整复制（包含 `pat_` 前缀）
2. 检查 Token 是否在有效期内
3. 在 Coze 平台重新创建 Token

### Q2: 测试连接返回 404 Not Found

**原因**: Bot ID 错误或 Bot 未发布

**解决**:
1. 确认 Bot ID 正确
2. 在 Coze 平台检查 Bot 是否已发布为 API
   - 进入 Bot → 发布 → 选择「API」渠道 → 发布

### Q3: 返回 "The bot does not support API access"

**原因**: Bot 没有启用 API 访问

**解决**:
1. 进入 Bot 设置
2. 找到「API 访问」选项
3. 开启 API 访问权限

### Q4: 响应很慢或超时

**原因**: 
- 工作流执行时间长
- 网络延迟

**解决**:
1. 优化 Coze 工作流，减少不必要的节点
2. 检查网络连接
3. 增大前端超时时间（后续版本支持配置）

### Q5: 返回的内容格式不正确

**原因**: Coze 工作流输出格式问题

**解决**:
1. 检查工作流的「结束」节点输出格式
2. 确保输出是文本格式
3. 在工作流中添加「文本处理」节点格式化输出

---

## 5. 调试技巧

### 5.1 使用 Coze 平台调试

1. 在 Coze 平台的「预览与调试」中测试相同的问题
2. 确认工作流输出正常
3. 对比 API 返回和平台返回是否一致

### 5.2 查看详细错误

在系统的「测试连接」功能中，会显示完整的错误信息：
```json
{
  "success": false,
  "message": "Coze API error: 400 Bad Request - {\"error\":\"invalid bot_id\"}"
}
```

### 5.3 使用 cURL 测试

```bash
curl -X POST https://api.coze.cn/v3/chat \
  -H "Authorization: Bearer pat_xxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "bot_id": "123456789",
    "user": "test_user",
    "query": "你好",
    "stream": false
  }'
```

如果 cURL 能成功但系统不行，检查：
- API Key 是否包含多余空格
- 网络代理设置

### 5.4 检查请求格式

系统发送的 Coze 请求格式：
```json
{
  "bot_id": "配置的模型值",
  "user": "test_user",
  "query": "问题内容（前面会加上项目的 system_prompt）",
  "stream": false
}
```

---

## 附录

### Coze 官方文档
- [Coze 国内版文档](https://www.coze.cn/docs/developer_guides/chat_v3)
- [Coze 国际版文档](https://www.coze.com/docs/developer_guides/chat_v3)

### 相关配置示例

**完整配置示例**:
```json
{
  "name": "Coze 智能客服",
  "api_type": "coze",
  "api_url": "https://api.coze.cn/v3/chat",
  "api_key": "pat_xxxxxxxxxxxxxxxxxxxxxx",
  "model": "123456789",
  "temperature": 0.7,
  "max_tokens": 2048,
  "headers": {}
}
```

---

**最后更新**: 2026-03-04  
**适用版本**: v1.0.0+
