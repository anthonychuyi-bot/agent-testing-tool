# 测试脚本说明

## 运行测试

### 前置条件
1. 服务端必须已启动 (`npm run dev` 在 server 目录)
2. 服务端运行在 http://localhost:3001

### 运行测试

```bash
cd tests
node api.test.js
```

或在项目根目录：

```bash
npm test
```

## 测试覆盖

### 1. 健康检查
- [x] 服务状态检查

### 2. 项目 CRUD
- [x] 创建项目
- [x] 获取项目列表
- [x] 获取单个项目
- [x] 更新项目
- [x] 删除项目

### 3. 智能体 CRUD
- [x] 创建智能体（含embed_code）
- [x] 获取智能体列表
- [x] 获取单个智能体
- [x] 更新智能体
- [x] 删除智能体

### 4. 问题批量管理
- [x] 批量创建问题
- [x] 问题标签解析
- [x] 获取问题列表

### 5. 测试运行
- [x] 创建测试
- [x] 获取测试详情
- [x] 更新结果评分

### 6. 数据清理
- [x] 级联删除验证

## CI/CD 集成

在 GitHub Actions 中使用：

```yaml
- name: Run API Tests
  run: |
    cd server && npm start &
    sleep 5
    cd tests && node api.test.js
```

## 故障排除

### 测试失败常见原因

1. **服务未启动**
   ```
   Error: fetch failed
   ```
   解决：确保服务端在 http://localhost:3001 运行

2. **数据库锁定**
   ```
   Error: SQLITE_BUSY
   ```
   解决：重启服务，确保只有一个进程访问数据库

3. **端口占用**
   ```
   Error: EADDRINUSE
   ```
   解决：关闭占用3001端口的进程
