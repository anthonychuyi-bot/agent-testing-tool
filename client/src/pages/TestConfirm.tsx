import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Play, CheckCircle, Clock, FileQuestion,
  Tag, AlertCircle, Loader2
} from 'lucide-react';
import { agentApi, testRunApi } from '../utils/api';
import type { Agent, Question } from '../types';

export function TestConfirm() {
  const { projectId, agentId } = useParams<{ projectId: string; agentId: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [testName, setTestName] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (projectId && agentId) loadData();
  }, [projectId, agentId]);

  async function loadData() {
    setLoading(true);
    try {
      const [agentData, questionsData] = await Promise.all([
        agentApi.getById(Number(projectId), Number(agentId)),
        agentApi.getById(Number(projectId), Number(agentId)).then(a => a.questions || [])
      ]);
      setAgent(agentData);
      setQuestions(agentData.questions || []);
      // 默认全选
      setSelectedQuestions(new Set((agentData.questions || []).map(q => q.id)));
      setTestName(`${agentData.name} - ${new Date().toLocaleString()}`);
    } finally {
      setLoading(false);
    }
  }

  function toggleQuestion(questionId: number) {
    const newSelected = new Set(selectedQuestions);
    if (newSelected.has(questionId)) {
      newSelected.delete(questionId);
    } else {
      newSelected.add(questionId);
    }
    setSelectedQuestions(newSelected);
  }

  function toggleAll() {
    if (selectedQuestions.size === questions.length) {
      setSelectedQuestions(new Set());
    } else {
      setSelectedQuestions(new Set(questions.map(q => q.id)));
    }
  }

  async function handleStartTest() {
    if (selectedQuestions.size === 0) {
      alert('请至少选择一个问题');
      return;
    }

    setStarting(true);
    try {
      const result = await testRunApi.create({
        agent_id: Number(agentId),
        name: testName,
        question_ids: Array.from(selectedQuestions)
      });
      // 跳转到测试详情页
      navigate(`/tests/${result.id}`);
    } catch (error) {
      alert('启动测试失败: ' + error);
      setStarting(false);
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-gray-500">加载中...</div>;
  }

  if (!agent || questions.length === 0) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
        <p className="text-gray-500">没有可测试的问题</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-blue-600 hover:text-blue-800"
        >
          返回添加问题
        </button>
      </div>
    );
  }

  const selectedCount = selectedQuestions.size;
  const totalCount = questions.length;

  return (
    <div>
      {/* 返回按钮 */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        返回智能体详情
      </button>

      {/* 确认头部 */}
      <div className="bg-white rounded-lg border p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">确认测试任务</h1>
            <p className="text-gray-500 mt-1">
              {agent.project_name} / {agent.name}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-500">已选择</p>
              <p className="text-2xl font-bold text-blue-600">{selectedCount}/{totalCount}</p>
            </div>
          </div>
        </div>

        {/* 测试名称输入 */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            测试任务名称
          </label>
          <input
            type="text"
            value={testName}
            onChange={(e) => setTestName(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
            placeholder="输入测试任务名称"
          />
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t">
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            取消
          </button>
          <button
            onClick={handleStartTest}
            disabled={starting || selectedCount === 0}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {starting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                启动中...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                开始测试
              </>
            )}
          </button>
        </div>
      </div>

      {/* 问题列表 */}
      <div className="bg-white rounded-lg border">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={selectedCount === totalCount && totalCount > 0}
              onChange={toggleAll}
              className="w-4 h-4 text-blue-600 rounded border-gray-300"
            />
            <h2 className="font-semibold text-gray-900">
              选择要测试的问题 ({selectedCount}/{totalCount})
            </h2>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            <span>预计 {Math.ceil(selectedCount * 3)} 秒</span>
          </div>
        </div>

        <div className="divide-y">
          {questions.map((question, index) => (
            <div
              key={question.id}
              className={`p-4 hover:bg-gray-50 transition-colors ${
                selectedQuestions.has(question.id) ? 'bg-blue-50/50' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedQuestions.has(question.id)}
                  onChange={() => toggleQuestion(question.id)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 mt-1"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-500">#{index + 1}</span>
                    {question.tags && question.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {question.tags.map((tag, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                            <Tag className="w-3 h-3 inline mr-0.5" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <p className="text-gray-900">{question.content}</p>
                  
                  {question.answer && (
                    <div className="mt-2 p-2 bg-green-50 rounded text-sm">
                      <span className="text-green-700 font-medium">标准答案：</span>
                      <span className="text-green-600 line-clamp-2">{question.answer}</span>
                    </div>
                  )}
                  
                  {question.test_criteria && (
                    <div className="mt-2 p-2 bg-yellow-50 rounded text-sm">
                      <span className="text-yellow-700 font-medium">测试标准：</span>
                      <span className="text-yellow-600">{question.test_criteria}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
