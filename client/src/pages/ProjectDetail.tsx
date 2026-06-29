import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Bot, Trash2, Edit, ChevronRight, Settings, FileQuestion } from 'lucide-react';
import { projectApi, agentApi } from '../utils/api';
import { Modal } from '../components/Modal';
import { TestDialog } from '../components/TestDialog';
import type { Project, Agent } from '../types';

// 智能体编辑组件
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
  const [formData, setFormData] = useState({
    name: agent?.name || '',
    base_url: agent?.base_url || '',
    api_key: '',
    app_id: agent?.app_id || '',
    headers: ''
  });
  const [showTestDialog, setShowTestDialog] = useState(false);

  async function handleSave() {
    try {
      const data = {
        name: formData.name,
        base_url: formData.base_url,
        api_key: formData.api_key || undefined,
        app_id: formData.app_id,
        headers: formData.headers ? JSON.parse(formData.headers) : {}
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

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">MAXKB 基础 URL *</label>
        <input
          type="text"
          value={formData.base_url}
          onChange={(e) => setFormData({ ...formData, base_url: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg text-sm"
          required
          placeholder="https://your-maxkb-host.example.com"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
        <input
          type="password"
          value={formData.api_key}
          onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg text-sm"
          placeholder={agent ? '留空表示不修改' : '请输入 API Key'}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">应用 ID</label>
        <input
          type="text"
          value={formData.app_id}
          onChange={(e) => setFormData({ ...formData, app_id: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg text-sm"
          placeholder="MAXKB 应用 ID"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">额外 Headers (JSON)</label>
        <textarea
          value={formData.headers}
          onChange={(e) => setFormData({ ...formData, headers: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
          rows={2}
          placeholder='{"X-Custom-Header": "value"}'
        />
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
            disabled={!formData.base_url}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50"
          >
            测试连接
          </button>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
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
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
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
          base_url: formData.base_url,
          app_id: formData.app_id,
          api_key: formData.api_key
        }}
        title={agent ? `测试: ${agent.name}` : '测试新智能体'}
      />
    </div>
  );
}

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAgentForm, setShowAgentForm] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [testingAgentId, setTestingAgentId] = useState<number | null>(null);
  
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  
  async function loadData() {
    setLoading(true);
    try {
      const data = await projectApi.getById(Number(id));
      setProject(data);
    } finally {
      setLoading(false);
    }
  }
  
  async function handleDeleteAgent(agentId: number) {
    if (!confirm('确定要删除这个智能体吗？所有问题都将被删除。')) return;
    try {
      await agentApi.delete(Number(id), agentId);
      loadData();
    } catch (error) {
      alert('删除失败: ' + error);
    }
  }

  async function handleTestAgent(agentId: number) {
    setTestingAgentId(agentId);
  }
  
  if (loading) {
    return <div className="text-center py-12 text-gray-500">加载中...</div>;
  }
  
  if (!project) {
    return <div className="text-center py-12 text-gray-500">项目不存在</div>;
  }
  
  const agents = project.agents || [];
  
  return (
    <div>
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        返回项目列表
      </button>
      
      {/* 项目信息 */}
      <div className="bg-white rounded-lg border p-6 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
        {project.description && (
          <p className="text-gray-500 mt-2">{project.description}</p>
        )}
      </div>
      
      {/* 智能体列表 */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">智能体 ({agents.length})</h2>
        <button
          onClick={() => {
            setEditingAgent(null);
            setShowAgentForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          添加智能体
        </button>
      </div>

      {showAgentForm && (
        <div className="bg-white rounded-lg border p-6 mb-6">
          <h3 className="font-medium text-gray-900 mb-4">
            {editingAgent ? '编辑智能体' : '添加智能体'}
          </h3>
          <AgentForm
            agent={editingAgent || undefined}
            projectId={Number(id)}
            onSave={() => {
              setShowAgentForm(false);
              setEditingAgent(null);
              loadData();
            }}
            onCancel={() => {
              setShowAgentForm(false);
              setEditingAgent(null);
            }}
          />
        </div>
      )}
      
      {agents.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border">
          <Bot className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无智能体，点击上方按钮添加</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {agents.map((agent) => (
            <div 
              key={agent.id} 
              className="bg-white rounded-lg border p-5 hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => navigate(`/projects/${id}/agents/${agent.id}`)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-blue-600" />
                    <h3 className="font-semibold text-gray-900">{agent.name}</h3>
                  </div>
                  
                  <div className="mt-3 space-y-1 text-sm text-gray-600">
                    <p className="truncate">{agent.base_url}</p>
                    {agent.app_id && (
                      <p className="text-xs text-gray-500">应用 ID: {agent.app_id}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <FileQuestion className="w-4 h-4" />
                      {agent.question_count} 个问题
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTestAgent(agent.id);
                    }}
                    className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                    title="测试连接"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingAgent(agent);
                      setShowAgentForm(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteAgent(agent.id);
                    }}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 text-sm text-gray-400">
                <span>点击进入管理问题和测试</span>
                <ChevronRight className="w-4 h-4 ml-auto" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 已保存智能体测试弹窗 */}
      {testingAgentId && (
        <TestDialog
          isOpen={true}
          onClose={() => setTestingAgentId(null)}
          projectId={Number(id)}
          agentId={testingAgentId}
          title={`测试: ${project.agents?.find(a => a.id === testingAgentId)?.name || '智能体'}`}
        />
      )}
    </div>
  );
}
