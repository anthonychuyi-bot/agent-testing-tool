# Agent Testing Tool - 开发指南

## 项目概述

这是一个智能体测试工具，用于管理和测试 MAXKB 智能体的问答效果。

## 技术栈

- **前端**: React + Vite + TypeScript + Tailwind CSS
- **后端**: Node.js + Express + SQLite3
- **API 集成**: MAXKB 两步调用模式

## 项目结构

```
agent-testing-tool/
├── client/          # React 前端
│   ├── src/
│   │   ├── components/  # 通用组件
│   │   ├── pages/       # 页面组件
│   │   ├── utils/       # 工具函数 (API 封装)
│   │   └── types/       # TypeScript 类型定义
│   └── vite.config.ts
├── server/          # Express 后端
│   └── src/
│       ├── routes/      # API 路由
│       ├── db/          # 数据库操作
│       └── utils/       # 工具函数 (agentCaller)
├── tests/           # API 测试
└── docs/skills/     # 技能文档
```

## 开发命令

```bash
# 启动后端服务（端口 3001）
npm run test:server

# 启动前端服务（端口 3000）
npm run test:client

# 运行 API 测试
npm test
```

## MAXKB 集成

本项目对接 MAXKB 知识库系统，使用两步调用模式：

1. **获取会话 ID**: `GET /api/application/{app_id}/chat/open`
2. **发送消息**: `POST /api/application/chat_message/{chat_id}`

详细文档参见：[docs/skills/maxkb-integration/SKILL.md](./docs/skills/maxkb-integration/SKILL.md)

### 核心配置（在界面填写，按 agent 存入本地数据库）

- **base_url**: 如 `https://your-maxkb-host.example.com`
- **app_id**: 你的应用 ID
- **Authorization**: 授权令牌

可选：通过 `client/.env` 的 `VITE_DEFAULT_BASE_URL` / `VITE_DEFAULT_APP_ID` 预填表单默认值。

## 数据库模型

- **Projects** → **Agents** → **Questions**
- **TestRuns** → **Results**
- 级联删除：删除 Agent 会同时删除其 Questions

## API 前缀

所有 API 以 `/api` 开头，Vite 开发服务器配置代理：

```typescript
// vite.config.ts
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3001',
      changeOrigin: true
    }
  }
}
```

## 注意事项

1. **前端路由**: 使用 BrowserRouter，Vite 开发服务器自动处理 history fallback
2. **API URL**: 前端使用相对路径 `/api`，不要硬编码完整 URL
3. **CORS**: 开发环境通过 Vite 代理解决跨域
4. **数据库**: 服务器启动时自动备份到 `backups/` 目录
