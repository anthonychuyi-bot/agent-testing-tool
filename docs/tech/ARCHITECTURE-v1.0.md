# Agent Testing Tool - 技术架构文档

> 版本: 1.0  
> 更新日期: 2026-03-04

---

## 1. 技术栈

### 1.1 后端
| 组件 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 运行时 | Node.js | 20.x | JavaScript 运行时 |
| 框架 | Express | 4.18.x | Web 框架 |
| 数据库 | SQLite3 | 5.1.x | 数据存储 |
| ORM | sqlite (npm) | 5.1.x | SQLite 异步封装 |
| 类型系统 | TypeScript | 5.3.x | 类型安全 |

### 1.2 前端
| 组件 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 框架 | React | 18.x | UI 框架 |
| 构建工具 | Vite | 5.x | 构建和开发服务器 |
| 路由 | React Router | 6.x | 前端路由 |
| 状态管理 | Zustand | 4.x | 全局状态管理 |
| 样式 | Tailwind CSS | 3.x | 原子化 CSS |
| 图标 | Lucide React | 0.294.x | 图标库 |
| HTTP 客户端 | Axios | 1.6.x | API 请求 |

---

## 2. 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                         客户端                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │  项目列表    │  │  项目详情    │  │     测试详情         │ │
│  │  Projects   │──│ ProjectDetail│──│   TestRunDetail     │ │
│  └─────────────┘  │  - 问题表格  │  └─────────────────────┘ │
│                   │  - 智能体配置 │                         │
│                   │  - 通用提示词 │                         │
│                   └─────────────┘                          │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP / REST API
┌────────────────────────▼────────────────────────────────────┐
│                        服务端                                │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                    Express Server                     │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐│   │
│  │  │/api/proj │ │/api/agen │ │/api/ques │ │/api/test ││   │
│  │  │  ects    │ │   ts     │ │  tions   │ │  -runs   ││   │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘│   │
│  └──────────────────────────────────────────────────────┘   │
│                         │                                   │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │                 SQLite Database                      │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌──────────┐   │   │
│  │  │ projects│ │ agents  │ │questions│ │test_runs │   │   │
│  │  └─────────┘ └─────────┘ └─────────┘ └──────────┘   │   │
│  │  ┌─────────┐ ┌─────────┐                             │   │
│  │  │ results │ │result_  │                             │   │
│  │  │         │ │images   │                             │   │
│  │  └─────────┘ └─────────┘                             │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. 数据模型

### 3.1 ER 图

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Project    │     │    Agent     │     │  Question    │
├──────────────┤     ├──────────────┤     ├──────────────┤
│ id (PK)      │◄────┤ id (PK)      │     │ id (PK)      │
│ name         │     │ project_id   │     │ project_id   │◄─┐
│ description  │     │ name         │     │ content      │  │
│ system_prompt│     │ api_url      │     │ answer       │  │
│ created_at   │     │ api_type     │     │ test_criteria│  │
│ updated_at   │     │ api_key      │     │ category     │  │
└──────────────┘     │ model        │     │ sequence     │  │
       ▲             │ temperature  │     │ created_at   │  │
       │             │ max_tokens   │     └──────────────┘  │
       │             │ headers      │              ▲        │
       │             │ created_at   │              │        │
       │             └──────────────┘              │        │
       │                                           │        │
       │       ┌──────────────┐     ┌──────────────┤        │
       │       │   TestRun    │     │    Result    │        │
       │       ├──────────────┤     ├──────────────┤        │
       └───────┤ id (PK)      │◄────┤ id (PK)      │        │
               │ project_id   │     │ test_run_id  │        │
               │ name         │     │ question_id  ├────────┘
               │ status       │     │ agent_id     │
               │ started_at   │     │ response_text│
               │ completed_at │     │ response_time│
               │ created_at   │     │ tokens_used  │
               └──────────────┘     │ manual_score │
                                    │ note         │
                                    │ status       │
                                    └──────────────┘
                                           │
                                    ┌──────┴──────┐
                                    │ ResultImage │
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ result_id   │
                                    │ filename    │
                                    │ created_at  │
                                    └─────────────┘
```

### 3.2 表结构详情

#### projects
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| name | TEXT | 项目名称 |
| description | TEXT | 项目描述 |
| system_prompt | TEXT | 通用提示词（第二层测试标准） |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

#### agents
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| project_id | INTEGER FK | 关联项目（可为空） |
| name | TEXT | 智能体名称 |
| api_url | TEXT | API 地址 |
| api_key | TEXT | API 密钥 |
| api_type | TEXT | 类型：openai/coze |
| model | TEXT | 模型名称/Bot ID |
| temperature | REAL | 温度参数 |
| max_tokens | INTEGER | 最大 Token |
| headers | TEXT | JSON 格式的额外请求头 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

#### questions
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| project_id | INTEGER FK | 关联项目 |
| content | TEXT | 问题内容 |
| answer | TEXT | 标准答案 |
| test_criteria | TEXT | 测试标准（第一层） |
| category | TEXT | 分类 |
| sequence | INTEGER | 序号 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

#### test_runs
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| project_id | INTEGER FK | 关联项目 |
| name | TEXT | 测试名称 |
| status | TEXT | 状态：pending/running/completed/failed |
| started_at | DATETIME | 开始时间 |
| completed_at | DATETIME | 完成时间 |
| created_at | DATETIME | 创建时间 |

#### results
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| test_run_id | INTEGER FK | 关联测试运行 |
| question_id | INTEGER FK | 关联问题 |
| agent_id | INTEGER FK | 关联智能体 |
| response_text | TEXT | 响应内容 |
| response_time_ms | INTEGER | 响应时间（毫秒） |
| tokens_used | INTEGER | Token 使用量 |
| manual_score | REAL | 人工评分（0-100） |
| note | TEXT | 备注 |
| status | TEXT | 状态：pending/success/error |
| error_message | TEXT | 错误信息 |
| created_at | DATETIME | 创建时间 |

---

## 4. 核心模块设计

### 4.1 Agent Caller 模块
**文件**: `server/src/utils/agentCaller.ts`

**职责**: 
- 封装不同 API 格式的调用逻辑
- 记录响应时间和 Token 使用量
- 提供连接测试功能

**接口**:
```typescript
callAgent(config, message, systemPrompt?): Promise<AgentResponse>
testAgentConnection(config, testMessage?): Promise<TestResult>
```

### 4.2 测试执行器
**文件**: `server/src/routes/testRuns.ts`

**执行流程**:
1. 创建 test_run 记录，状态设为 running
2. 为每个 (question, agent) 组合创建 result 记录
3. 异步执行：
   - 获取项目 system_prompt
   - 调用 agentCaller.callAgent
   - 更新 result 记录
4. 完成后更新 test_run 状态

### 4.3 批量问题管理
**文件**: `client/src/pages/ProjectDetail.tsx`

**交互逻辑**:
- 点击"批量编辑"进入编辑模式
- 使用本地状态管理表格数据
- 保存时调用批量创建 API
- 支持动态添加/删除行

---

## 5. API 路由设计

```
/api
├── /health                    # 健康检查
├── /agents
│   ├── GET    ?project_id=    # 获取智能体列表
│   ├── POST                   # 创建智能体
│   ├── POST   /test           # 测试智能体连接
│   ├── GET    /:id            # 获取单个智能体
│   ├── PUT    /:id            # 更新智能体
│   ├── DELETE /:id            # 删除智能体
│   └── POST   /:id/test       # 测试已保存的智能体
├── /projects
│   ├── GET                    # 获取项目列表
│   ├── POST                   # 创建项目
│   ├── GET    /:id            # 获取项目详情（含问题和智能体）
│   ├── PUT    /:id            # 更新项目
│   ├── DELETE /:id            # 删除项目
│   └── /:project_id/questions
│       ├── GET                # 获取问题列表
│       ├── POST               # 创建单个问题
│       ├── POST /batch        # 批量创建问题
│       ├── PUT  /batch        # 批量更新问题
│       ├── PUT  /:id          # 更新单个问题
│       └── DELETE /:id        # 删除问题
├── /test-runs
│   ├── GET    ?project_id=    # 获取测试列表
│   ├── POST                   # 创建并启动测试
│   ├── GET    /:id            # 获取测试详情（含结果）
│   ├── PUT    /:id/results/:rid  # 更新结果（评分、备注）
│   └── POST   /:id/results/:rid/rerun  # 重新运行单个测试
└── /uploads
    ├── POST   /results/:id    # 上传图片
    ├── GET    /:filename      # 获取图片
    └── DELETE /:imageId       # 删除图片
```

---

## 6. 部署架构

### 6.1 开发环境
```bash
# 服务端
cd server
npm install
npm run dev        # 使用 nodemon 热重载

# 客户端
cd client
npm install
npm run dev        # Vite dev server，端口 3000
```

### 6.2 生产环境
```bash
# 构建服务端
cd server
npm run build      # tsc 编译到 dist/
npm start          # node dist/index.js

# 构建客户端
cd client
npm run build      # vite build，输出到 dist/
```

### 6.3 团队共享部署
```
服务器
├── agent-testing-tool/
│   ├── server/
│   │   ├── dist/           # 编译后的服务端代码
│   │   ├── uploads/        # 上传的图片
│   │   ├── data.sqlite     # SQLite 数据库
│   │   └── .env            # 环境变量
│   └── client/
│       └── dist/           # 编译后的前端代码（可用 nginx 托管）
```

**局域网访问**:
- 服务端启动后监听 `0.0.0.0:3001`
- 团队通过 `http://服务器IP:3001` 访问 API
- 前端通过配置 `.env` 指向服务器 IP

---

## 7. 安全考虑

### 7.1 当前版本
- API Key 存储在服务器数据库中（明文）
- 前端不暴露 API Key
- 仅用于内网环境

### 7.2 后续优化建议
- [ ] API Key 加密存储
- [ ] 添加访问密码保护
- [ ] 支持 HTTPS
- [ ] 操作日志记录
