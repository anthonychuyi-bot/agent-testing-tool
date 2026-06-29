import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Plus, Play, Save, Trash2, Edit, 
  FileQuestion, CheckCircle, XCircle, Loader2, 
  Tag, BarChart3, Clock, Smartphone, Code, Eye, EyeOff,
  MessageSquare, Copy, Check
} from 'lucide-react';
import { agentApi, questionApi, testRunApi } from '../utils/api';
import { Modal } from '../components/Modal';
import { TestDialog } from '../components/TestDialog';
import type { Agent, Question } from '../types';

interface QuestionRow {
  content: string;
  answer: string;
  test_criteria: string;
  tags: string;
}

// 智能体配置表单 - 简化版：只需要 Authorization
function AgentForm({ 
  agent, 
  projectId, 
  onSave, 
  onCancel 
}: { 
  agent?: Agent; 
  projectId: number; 
  onSave: () => void; 
  onCancel: () => void;
}) {
  // 默认 MAXKB 配置：可通过环境变量预填，否则留空由用户在界面填写
  const HARDCODED_BASE_URL = import.meta.env.VITE_DEFAULT_BASE_URL || '';
  const HARDCODED_APP_ID = import.meta.env.VITE_DEFAULT_APP_ID || '';
  
  const [formData, setFormData] = useState({
    name: agent?.name || '',
    authorization: agent?.api_key || '',
    embed_code: agent?.embed_code || ''
  });
  const [showTestDialog, setShowTestDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'api' | 'embed'>('api');

  async function handleSave() {
    try {
      const data = {
        name: formData.name,
        base_url: HARDCODED_BASE_URL,
        app_id: HARDCODED_APP_ID,
        api_key: formData.authorization,
        embed_code: formData.embed_code || undefined,
        headers: {}
      };
      
      if (agent) {
        await agentApi.update(projectId, agent.id, data);
      } else {
        await agentApi.create(projectId, data);
      }
      onSave();
    } catch (error) {
      alert('保存失败: ' + error);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">名称 *</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg text-sm"
          required
          placeholder="如：客服机器人"
        />
      </div>

      {/* 已预配置提示 */}
      <div className="p-3 bg-blue-50 rounded-lg text-sm">
        <p className="text-blue-800 font-medium">已预配置 MAXKB 连接</p>
        <p className="text-blue-600 text-xs mt-1">如需修改连接地址，请联系管理员</p>
      </div>

      {/* 标签切换 */}
      <div className="flex border-b">
        <button
          type="button"
          onClick={() => setActiveTab('api')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'api' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Code className="w-4 h-4 inline mr-1" />
          API 配置
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('embed')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'embed' 
              ? 'border-blue-600 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Smartphone className="w-4 h-4 inline mr-1" />
          嵌入预览
        </button>
      </div>

      {activeTab === 'api' ? (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Authorization *
            </label>
            <input
              type="password"
              value={formData.authorization}
              onChange={(e) => setFormData({ ...formData, authorization: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
              required
              placeholder="application-xxxxxxxxxx"
            />
            <p className="text-xs text-gray-500 mt-1">
              从 MAXKB 后台获取的 Authorization Token
            </p>
          </div>

          {/* 测试区域 */}
          <div className="border-t pt-4 mt-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium text-gray-700">连接测试</label>
                <p className="text-xs text-gray-500">测试与 MAXKB 的连接是否正常</p>
              </div>
              <button
                type="button"
                onClick={() => setShowTestDialog(true)}
                disabled={!formData.authorization}
                className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50"
              >
                <MessageSquare className="w-3 h-3" />
                测试连接
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">嵌入代码</label>
            <textarea
              value={formData.embed_code}
              onChange={(e) => setFormData({ ...formData, embed_code: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
              rows={6}
              placeholder={`<iframe
src="https://your-maxkb-host.example.com/ui/chat/xxx?mode=mobile"
style="width: 100%; height: 100%;"
frameborder="0"
allow="microphone">
</iframe>`}
            />
            <p className="text-xs text-gray-500 mt-1">
              粘贴 MAXKB 的嵌入 iframe 代码，保存后可在右侧预览
            </p>
          </div>
          
          {formData.embed_code && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700">
                <CheckCircle className="w-4 h-4 inline mr-1" />
                已配置嵌入代码，保存后可在右侧预览
              </p>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm"
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!formData.name || !formData.authorization}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50"
        >
          保存
        </button>
      </div>

      {/* 测试弹窗 */}
      <TestDialog
        isOpen={showTestDialog}
        onClose={() => setShowTestDialog(false)}
        projectId={projectId}
        agentConfig={{
          base_url: HARDCODED_BASE_URL,
          app_id: HARDCODED_APP_ID,
          api_key: formData.authorization
        }}
        title={agent ? `测试: ${agent.name}` : '测试新智能体'}
      />
    </div>
  );
}

export function AgentDetail() {
  const { projectId, agentId } = useParams<{ projectId: string; agentId: string }>();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditingQuestions, setIsEditingQuestions] = useState(false);
  const [questionRows, setQuestionRows] = useState<QuestionRow[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [testName, setTestName] = useState('');
  const [showAgentForm, setShowAgentForm] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  
  useEffect(() => {
    if (projectId && agentId) loadData();
  }, [projectId, agentId]);

  useEffect(() => {
    if (agent) {
      setTestName(`${agent.name} - ${new Date().toLocaleString()}`);
    }
  }, [agent]);
  
  async function loadData() {
    setLoading(true);
    try {
      const [agentData, questionsData] = await Promise.all([
        agentApi.getById(Number(projectId), Number(agentId)),
        questionApi.getAll(Number(agentId))
      ]);
      setAgent(agentData);
      setQuestions(questionsData);
      setQuestionRows(questionsData.map(q => ({
        content: q.content,
        answer: q.answer || '',
        test_criteria: q.test_criteria || '',
        tags: q.tags?.join(', ') || ''
      })));
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveQuestions() {
    const validRows = questionRows.filter(row => row.content.trim());
    
    if (validRows.length === 0) {
      alert('请至少添加一个有效的问题');
      return;
    }

    try {
      await questionApi.updateBatch(Number(agentId), {
        questions: validRows.map((row, index) => ({
          content: row.content,
          answer: row.answer,
          test_criteria: row.test_criteria,
          tags: row.tags.split(',').map(t => t.trim()).filter(Boolean),
          sequence: index
        }))
      });
      
      setIsEditingQuestions(false);
      loadData();
    } catch (error) {
      alert('保存失败: ' + error);
    }
  }

  function handleStartTest() {
    if (questions.length === 0) {
      alert('请先添加问题');
      return;
    }
    // 跳转到测试确认页面
    navigate(`/projects/${projectId}/agents/${agentId}/test-confirm`);
  }

  function addQuestionRow() {
    setQuestionRows([...questionRows, { content: '', answer: '', test_criteria: '', tags: '' }]);
  }

  function addMultipleRows(contents: string[]) {
    const newRows = contents.map(content => ({
      content: content.trim(),
      answer: '',
      test_criteria: '',
      tags: ''
    })).filter(row => row.content);
    
    if (newRows.length > 0) {
      setQuestionRows([...questionRows, ...newRows]);
    }
  }

  function updateQuestionRow(index: number, field: keyof QuestionRow, value: string) {
    const newRows = [...questionRows];
    newRows[index] = { ...newRows[index], [field]: value };
    setQuestionRows(newRows);
  }

  function removeQuestionRow(index: number) {
    setQuestionRows(questionRows.filter((_, i) => i !== index));
  }

  // 处理 Excel 粘贴（单列数据）
  function handleExcelPaste(index: number, field: keyof QuestionRow, e: React.ClipboardEvent) {
    const pastedText = e.clipboardData.getData('text');
    
    // 检测是否是多行文本（来自 Excel 的单列复制）
    const lines = pastedText.split(/\r?\n/).filter(line => line.trim());
    
    if (lines.length > 1) {
      e.preventDefault();
      
      // 第一行填入当前单元格
      const firstLine = lines[0];
      const remainingLines = lines.slice(1);
      
      const newRows = [...questionRows];
      newRows[index] = { ...newRows[index], [field]: firstLine };
      
      // 剩余行添加为新行（如果是 content 字段）
      if (field === 'content') {
        remainingLines.forEach((line, i) => {
          newRows.splice(index + 1 + i, 0, {
            content: line.trim(),
            answer: '',
            test_criteria: '',
            tags: ''
          });
        });
      }
      
      setQuestionRows(newRows);
    }
    // 单行则使用默认粘贴行为
  }

  async function handleDeleteQuestion(questionId: number) {
    if (!confirm('确定要删除这个问题吗？')) return;
    try {
      await questionApi.delete(Number(agentId), questionId);
      loadData();
    } catch (error) {
      alert('删除失败: ' + error);
    }
  }

  async function handleCopyQuestion(question: Question) {
    const textToCopy = `问题：${question.content}${question.answer ? '\n\n标准答案：' + question.answer : ''}${question.test_criteria ? '\n\n测试标准：' + question.test_criteria : ''}${question.tags?.length ? '\n\n标签：' + question.tags.join(', ') : ''}`;
    
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(question.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      alert('复制失败: ' + error);
    }
  }

  // 提取 iframe src
  function extractIframeSrc(embedCode: string): string | null {
    const match = embedCode.match(/src=["']([^"']+)["']/);
    return match ? match[1] : null;
  }
  
  if (loading) {
    return <div className="text-center py-12 text-gray-500">加载中...</div>;
  }
  
  if (!agent) {
    return <div className="text-center py-12 text-gray-500">智能体不存在</div>;
  }

  const iframeSrc = agent.embed_code ? extractIframeSrc(agent.embed_code) : null;
  
  return (
    <div className="flex h-[calc(100vh-140px)]">
      {/* 左侧内容区 */}
      <div className="flex-1 overflow-auto">
        <button
          onClick={() => navigate(`/projects/${projectId}`)}
          className="flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          返回项目
        </button>
        
        {/* 智能体信息 */}
        <div className="bg-white rounded-lg border p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{agent.name}</h1>
              {agent.base_url && (
                <p className="text-gray-500 mt-1">{agent.base_url}</p>
              )}
              {agent.api_key ? (
                <span className="inline-flex items-center gap-1 mt-2 px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                  <CheckCircle className="w-3 h-3" />
                  已配置 Authorization
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 mt-2 px-2 py-1 bg-yellow-100 text-yellow-700 text-xs rounded">
                  <XCircle className="w-3 h-3" />
                  未配置 Authorization
                </span>
              )}
              {agent.embed_code && (
                <span className="inline-flex items-center gap-1 mt-2 ml-2 px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                  <Smartphone className="w-3 h-3" />
                  已配置预览
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowAgentForm(!showAgentForm)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                <Edit className="w-4 h-4" />
                配置
              </button>
              <button
                onClick={handleStartTest}
                disabled={questions.length === 0 || isTesting}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                {isTesting ? '启动中...' : '开始测试'}
              </button>
            </div>
          </div>
        </div>

        {/* 智能体配置表单 */}
        {showAgentForm && (
          <div className="bg-white rounded-lg border p-6 mb-6">
            <h3 className="font-medium text-gray-900 mb-4">智能体配置</h3>
            <AgentForm
              agent={agent}
              projectId={Number(projectId)}
              onSave={() => {
                setShowAgentForm(false);
                loadData();
              }}
              onCancel={() => setShowAgentForm(false)}
            />
          </div>
        )}
        
        {/* 问题列表 */}
        <div className="bg-white rounded-lg border">
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              问题集 ({questions.length})
            </h2>
            {isEditingQuestions ? (
              <button
                onClick={handleSaveQuestions}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Save className="w-4 h-4" />
                保存全部
              </button>
            ) : (
              <button
                onClick={() => setIsEditingQuestions(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Edit className="w-4 h-4" />
                编辑问题
              </button>
            )}
          </div>

          {!isEditingQuestions ? (
            <div className="divide-y">
              {questions.length === 0 ? (
                <div className="text-center py-12">
                  <FileQuestion className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无问题，点击"编辑问题"添加</p>
                </div>
              ) : (
                questions.map((question, index) => (
                  <div key={question.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                        {index + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-gray-900 whitespace-pre-wrap">{question.content}</p>
                        
                        {question.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {question.tags.map((tag, i) => (
                              <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded flex items-center gap-1">
                                <Tag className="w-3 h-3" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        
                        {question.answer && (
                          <div className="mt-3 p-3 bg-green-50 rounded text-sm">
                            <p className="text-green-800 font-medium mb-1">标准答案：</p>
                            <p className="text-green-700 whitespace-pre-wrap">{question.answer}</p>
                          </div>
                        )}

                        {question.test_criteria && (
                          <div className="mt-2 p-3 bg-yellow-50 rounded text-sm">
                            <p className="text-yellow-800 font-medium mb-1">测试标准：</p>
                            <p className="text-yellow-700 whitespace-pre-wrap">{question.test_criteria}</p>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyQuestion(question)}
                          className={`p-1.5 rounded transition-colors ${
                            copiedId === question.id 
                              ? 'text-green-600 bg-green-50' 
                              : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
                          }`}
                          title="复制"
                        >
                          {copiedId === question.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(question.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] table-fixed">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700 w-8">#</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700" style={{width:'40%'}}>问题 *</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700" style={{width:'28%'}}>标准答案</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700" style={{width:'18%'}}>测试标准</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700" style={{width:'10%'}}>标签</th>
                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {questionRows.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-2 py-1 text-xs text-gray-500">{index + 1}</td>
                      <td className="px-2 py-1">
                        <textarea
                          value={row.content}
                          onChange={(e) => updateQuestionRow(index, 'content', e.target.value)}
                          onPaste={(e) => handleExcelPaste(index, 'content', e)}
                          className="w-full px-2 py-1 border rounded text-xs min-h-[40px] resize-none"
                          placeholder="输入问题内容"
                          rows={2}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <textarea
                          value={row.answer}
                          onChange={(e) => updateQuestionRow(index, 'answer', e.target.value)}
                          onPaste={(e) => handleExcelPaste(index, 'answer', e)}
                          className="w-full px-2 py-1 border rounded text-xs min-h-[40px] resize-none"
                          placeholder="标准答案"
                          rows={2}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <textarea
                          value={row.test_criteria}
                          onChange={(e) => updateQuestionRow(index, 'test_criteria', e.target.value)}
                          onPaste={(e) => handleExcelPaste(index, 'test_criteria', e)}
                          className="w-full px-2 py-1 border rounded text-xs min-h-[40px] resize-none"
                          placeholder="测试标准"
                          rows={2}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="text"
                          value={row.tags}
                          onChange={(e) => updateQuestionRow(index, 'tags', e.target.value)}
                          className="w-full px-2 py-1 border rounded text-xs"
                          placeholder="标签1,标签2"
                        />
                      </td>
                      <td className="px-2 py-1">
                        <button
                          onClick={() => removeQuestionRow(index)}
                          className="p-1 text-gray-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-3 py-2 border-t bg-gray-50 flex items-center justify-between">
                <button
                  onClick={addQuestionRow}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded"
                >
                  <Plus className="w-4 h-4" />
                  添加一行
                </button>
                <p className="text-xs text-gray-500">
                  💡 可从Excel复制单列粘贴
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 右侧预览面板 */}
      {iframeSrc && showPreview && (
        <div className="fixed right-0 top-[64px] w-[400px] h-[calc(100vh-64px)] bg-gray-100 border-l shadow-lg flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 bg-white border-b">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-gray-600" />
              <span className="font-medium text-gray-900">移动端预览</span>
            </div>
            <button
              onClick={() => setShowPreview(false)}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 p-4 overflow-auto">
            <div className="w-full min-h-full bg-white rounded-xl shadow-inner overflow-hidden border border-gray-200" style={{ minHeight: '600px' }}>
              <iframe
                src={iframeSrc}
                className="w-full h-full"
                style={{ width: '100%', height: '100%', minHeight: '600px', border: 'none' }}
                frameBorder="0"
                allow="microphone"
                title="MAXKB 预览"
              />
            </div>
          </div>
        </div>
      )}

      {/* 显示预览按钮（当预览关闭时） */}
      {iframeSrc && !showPreview && (
        <button
          onClick={() => setShowPreview(true)}
          className="fixed right-4 top-[80px] p-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 z-50"
          title="显示预览"
        >
          <Eye className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
