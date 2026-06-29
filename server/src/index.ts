import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { initDatabase } from './db/database';

import projectsRouter from './routes/projects';
import agentsRouter from './routes/agents';
import questionsRouter from './routes/questions';
import testRunsRouter from './routes/testRuns';
import uploadsRouter from './routes/uploads';
import backupRouter from './routes/backup';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());

// 静态文件服务（图片）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 路由
app.use('/api/projects', projectsRouter);
app.use('/api/projects/:projectId/agents', agentsRouter);
app.use('/api/agents/:agentId/questions', questionsRouter);
app.use('/api/test-runs', testRunsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/system', backupRouter);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 错误处理
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 启动服务器
async function startServer() {
  try {
    // 初始化数据库
    await initDatabase();
    console.log('Database initialized');
    
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
