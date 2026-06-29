import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FlaskConical, CheckCircle, XCircle, Loader2, 
  ArrowRight, BarChart3, Clock, RotateCcw 
} from 'lucide-react';
import { testRunApi } from '../utils/api';
import type { TestRun } from '../types';

export function Tests() {
  const navigate = useNavigate();
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  useEffect(() => {
    loadData();
  }, []);
  
  // 自动刷新进行中的测试
  useEffect(() => {
    const hasRunning = testRuns.some(t => t.status === 'running');
    if (!hasRunning) return;
    
    const interval = setInterval(() => {
      loadData(true);
    }, 3000);
    return () => clearInterval(interval);
  }, [testRuns.filter(t => t.status === 'running').length]);
  
  async function loadData(silent = false) {
    if (!silent) setLoading(true);
    try {
      const data = await testRunApi.getAll();
      setTestRuns(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }
  
  async function handleCancel(testId: number) {
    if (!confirm('确定要取消这个测试吗？')) return;
    try {
      await testRunApi.cancel(testId);
      loadData();
    } catch (error) {
      alert('取消失败: ' + error);
    }
  }
  
  function getStatusIcon(status: string) {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-gray-500" />;
      case 'running':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-gray-300" />;
    }
  }
  
  function getStatusText(status: string) {
    switch (status) {
      case 'completed': return '已完成';
      case 'failed': return '失败';
      case 'cancelled': return '已取消';
      case 'running': return '运行中';
      default: return '等待中';
    }
  }
  
  if (loading) {
    return <div className="text-center py-12 text-gray-500">加载中...</div>;
  }
  
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">测试记录</h1>
        <button
          onClick={() => loadData()}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
        >
          <RotateCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          刷新
        </button>
      </div>
      
      {testRuns.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border">
          <FlaskConical className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无测试记录</p>
          <p className="text-sm text-gray-400 mt-2">进入智能体详情页开始测试</p>
        </div>
      ) : (
        <div className="space-y-3">
          {testRuns.map((run) => (
            <div
              key={run.id}
              className="bg-white rounded-lg border p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getStatusIcon(run.status)}
                  <div>
                    <h3 className="font-semibold text-gray-900">{run.name}</h3>
                    <p className="text-sm text-gray-500">
                      {run.project_name} / {run.agent_name}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  {run.status === 'running' && (
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${run.progress_total > 0 ? (run.progress_current / run.progress_total) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600">
                        {run.progress_current}/{run.progress_total}
                      </span>
                    </div>
                  )}
                  
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    run.status === 'completed' ? 'bg-green-100 text-green-700' :
                    run.status === 'failed' ? 'bg-red-100 text-red-700' :
                    run.status === 'cancelled' ? 'bg-gray-100 text-gray-700' :
                    run.status === 'running' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {getStatusText(run.status)}
                  </span>
                  
                  {run.status === 'running' && (
                    <button
                      onClick={() => handleCancel(run.id)}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      取消
                    </button>
                  )}
                  
                  <button
                    onClick={() => navigate(`/tests/${run.id}`)}
                    className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
                  >
                    查看
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                <span>{new Date(run.created_at).toLocaleString()}</span>
                {run.status === 'completed' && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <BarChart3 className="w-4 h-4" />
                      {run.progress_total} 个问题
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
