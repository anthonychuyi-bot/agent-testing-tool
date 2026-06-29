import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { AgentDetail } from './pages/AgentDetail';
import { TestConfirm } from './pages/TestConfirm';
import { Tests } from './pages/Tests';
import { TestRunDetail } from './pages/TestRunDetail';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/projects/:projectId/agents/:agentId" element={<AgentDetail />} />
          <Route path="/projects/:projectId/agents/:agentId/test-confirm" element={<TestConfirm />} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/tests/:id" element={<TestRunDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
