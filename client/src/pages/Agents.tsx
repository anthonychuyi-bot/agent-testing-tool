import { useEffect, useState } from 'react';
import { Plus, Bot, Trash2, Edit, ExternalLink } from 'lucide-react';
import { useStore } from '../stores/useStore';
import { agentApi } from '../utils/api';
import { Modal } from '../components/Modal';
import type { Agent } from '../types';

export function Agents() {
  const { agents, setAgents, removeAgent, loading, setLoading } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    api_url: '',
    api_key: '',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    max_tokens: 2048,
    system_prompt: '',
    headers: ''
  });
  
  useEffect(() => {
    loadAgents();
  }, []);
  
  async function loadAgents() {
    setLoading('agents', true);
    try {
      const data = await agentApi.getAll();
      setAgents(data);
    } finally {
      setLoading('agents', false);
    }
  }
  
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const data = {
      ...formData,
      headers: formData.headers ? JSON.parse(formData.headers) : {}
    };
    
    try {
      if (editingAgent) {
        await agentApi.update(editingAgent.id, data);
      } else {
        await agentApi.create(data);
      }
      setIsModalOpen(false);
      setEditingAgent(null);
      resetForm();
      loadAgents();
    } catch (error) {
      alert('保存失败: ' + error);
    }
  }
  
  async function handleDelete(id: number) {
    if (!confirm('确定要删除这个智能体吗？')) return;
    try {
      await agentApi.delete(id);
      removeAgent(id);
    } catch (error) {
      alert('删除失败: ' + error);
    }
  }
  
  function openEdit(agent: Agent) {
    setEditingAgent(agent);
    setFormData({
      name: agent.name,
      api_url: agent.api_url,
      api_key: '',
      model: agent.model || 'gpt-3.5-turbo',
      temperature: agent.temperature ?? 0.7,
      max_tokens: agent.max_tokens || 2048,
      system_prompt: agent.system_prompt || '',
      headers: agent.headers ? JSON.stringify(agent.headers, null, 2) : ''
    });
    setIsModalOpen(true);
  }
  
  function openCreate() {
    setEditingAgent(null);
    resetForm();
    setIsModalOpen(true);
  }
  
  function resetForm() {
    setFormData({
      name: '',
      api_url: '',
      api_key: '',
      model: 'gpt-3.5-turbo',
      temperature: 0.7,
      max_tokens: 2048,
      system_prompt: '',
      headers: ''
    });
  }
  
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">智能体配置</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          添加智能体
        </button>
      </div>
      
      {loading.agents ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : agents.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border">
          <Bot className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无智能体，点击上方按钮添加</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {agents.map((agent) => (
            <div key={agent.id} className="bg-white rounded-lg border p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-blue-600" />
                    <h3 className="font-semibold text-gray-900">{agent.name}</h3>
                  </div>
                  
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <ExternalLink className="w-4 h-4" />
                      <span className="truncate">{agent.api_url}</span>
                    </div>
                    
                    {agent.model && (
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded">
                          {agent.model}
                        </span>
                        {agent.temperature !== undefined && (
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                            temp: {agent.temperature}
                          </span>
                        )}
                        {agent.max_tokens && (
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                            max: {agent.max_tokens}
                          </span>
                        )}
                      </div>
                    )}
                    
                    {agent.system_prompt && (
                      <p className="text-gray-500 line-clamp-2">
                        System: {agent.system_prompt}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-1 ml-4">
                  <button
                    onClick={() => openEdit(agent)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(agent.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAgent ? '编辑智能体' : '添加智能体'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">名称 *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              placeholder="如：GPT-4"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">API URL *</label>
            <input
              type="text"
              value={formData.api_url}
              onChange={(e) => setFormData({ ...formData, api_url: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              placeholder="https://api.openai.com/v1/chat/completions"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
            <input
              type="password"
              value={formData.api_key}
              onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={editingAgent ? '留空表示不修改' : 'sk-...'}
            />
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">模型</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="gpt-3.5-turbo"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Temperature</label>
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Tokens</label>
              <input
                type="number"
                value={formData.max_tokens}
                onChange={(e) => setFormData({ ...formData, max_tokens: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt</label>
            <textarea
              value={formData.system_prompt}
              onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="你是一个有帮助的助手..."
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">额外 Headers (JSON)</label>
            <textarea
              value={formData.headers}
              onChange={(e) => setFormData({ ...formData, headers: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              rows={2}
              placeholder='{"X-Custom-Header": "value"}'
            />
          </div>
          
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              保存
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
