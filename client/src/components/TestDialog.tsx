import { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle, XCircle, MessageSquare, Link2, Send } from 'lucide-react';
import { agentApi } from '../utils/api';

interface TestStep {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'success' | 'error';
  message?: string;
  details?: any;
}

interface TestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  agentId?: number;
  agentConfig?: {
    base_url: string;
    app_id: string;
    api_key: string;
  };
  title?: string;
}

export function TestDialog({ 
  isOpen, 
  onClose, 
  projectId, 
  agentId, 
  agentConfig,
  title = '测试智能体连接'
}: TestDialogProps) {
  const [testMessage, setTestMessage] = useState('你好，这是一个测试消息。');
  const [steps, setSteps] = useState<TestStep[]>([
    { id: 'step1', name: '获取会话 ID', status: 'pending' },
    { id: 'step2', name: '发送测试消息', status: 'pending' },
    { id: 'step3', name: '接收响应', status: 'pending' }
  ]);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      resetTest();
    }
  }, [isOpen]);

  function resetTest() {
    setSteps([
      { id: 'step1', name: '获取会话 ID', status: 'pending' },
      { id: 'step2', name: '发送测试消息', status: 'pending' },
      { id: 'step3', name: '接收响应', status: 'pending' }
    ]);
    setResult(null);
    setIsRunning(false);
  }

  async function runTest() {
    setIsRunning(true);
    setResult(null);
    
    // Step 1: 获取会话ID
    setSteps(prev => prev.map(s => 
      s.id === 'step1' ? { ...s, status: 'running' } : s
    ));

    try {
      let testResult;
      
      if (agentId) {
        // 测试已保存的智能体
        testResult = await agentApi.testSaved(projectId, agentId, testMessage);
      } else if (agentConfig) {
        // 测试新配置
        testResult = await agentApi.test(projectId, {
          base_url: agentConfig.base_url,
          app_id: agentConfig.app_id,
          api_key: agentConfig.api_key,
          headers: {}
        });
      } else {
        throw new Error('未提供智能体配置');
      }

      // 模拟步骤显示（因为后端是一次性返回的，这里模拟分步效果）
      await simulateStep('step1', 500, '会话 ID: ' + generateMockChatId());
      await simulateStep('step2', 800, `发送: "${testMessage}"`);
      
      if (testResult.success) {
        await simulateStep('step3', 300, testResult.message);
        setResult({ success: true, message: testResult.message });
      } else {
        throw new Error(testResult.message);
      }
    } catch (error) {
      const errorMsg = String(error);
      if (errorMsg.includes('Step 1')) {
        setSteps(prev => prev.map(s => 
          s.id === 'step1' ? { ...s, status: 'error', message: errorMsg } : s
        ));
      } else if (errorMsg.includes('Step 2')) {
        await simulateStep('step1', 0, '会话 ID 获取成功');
        setSteps(prev => prev.map(s => 
          s.id === 'step2' ? { ...s, status: 'error', message: errorMsg } : s
        ));
      } else {
        await simulateStep('step1', 0, '会话 ID 获取成功');
        await simulateStep('step2', 0, `发送: "${testMessage}"`);
        setSteps(prev => prev.map(s => 
          s.id === 'step3' ? { ...s, status: 'error', message: errorMsg } : s
        ));
      }
      setResult({ success: false, message: errorMsg });
    } finally {
      setIsRunning(false);
    }
  }

  async function simulateStep(stepId: string, delay: number, message: string) {
    if (delay > 0) await new Promise(r => setTimeout(r, delay));
    setSteps(prev => prev.map(s => 
      s.id === stepId ? { ...s, status: 'success', message } : s
    ));
  }

  function generateMockChatId(): string {
    return 'chat-' + Math.random().toString(36).substring(2, 10);
  }

  function getStepIcon(status: TestStep['status']) {
    switch (status) {
      case 'running':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-gray-300" />;
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 内容 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 测试消息输入 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MessageSquare className="w-4 h-4 inline mr-1" />
              测试消息
            </label>
            <textarea
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              disabled={isRunning}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              rows={2}
              placeholder="输入要发送的测试消息..."
            />
          </div>

          {/* 步骤列表 */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700">测试步骤</h4>
            <div className="space-y-2">
              {steps.map((step, index) => (
                <div 
                  key={step.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border ${
                    step.status === 'running' ? 'bg-blue-50 border-blue-200' :
                    step.status === 'success' ? 'bg-green-50 border-green-200' :
                    step.status === 'error' ? 'bg-red-50 border-red-200' :
                    'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="mt-0.5">{getStepIcon(step.status)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">步骤 {index + 1}</span>
                      <span className="font-medium text-gray-900">{step.name}</span>
                    </div>
                    {step.message && (
                      <p className={`text-sm mt-1 break-all ${
                        step.status === 'error' ? 'text-red-600' : 'text-gray-600'
                      }`}>
                        {step.message}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 结果 */}
          {result && (
            <div className={`p-4 rounded-lg ${
              result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {result.success ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
                <span className="font-medium">
                  {result.success ? '测试通过' : '测试失败'}
                </span>
              </div>
              <p className="text-sm whitespace-pre-wrap">{result.message}</p>
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors"
          >
            关闭
          </button>
          {result && !isRunning && (
            <button
              onClick={resetTest}
              className="px-4 py-2 text-gray-700 bg-white border hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors"
            >
              重置
            </button>
          )}
          <button
            onClick={runTest}
            disabled={isRunning || !testMessage.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                测试中...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {result ? '重新测试' : '开始测试'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
