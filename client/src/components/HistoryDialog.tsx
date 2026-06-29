import { useEffect, useState } from 'react';
import { X, Clock, MessageSquare, Star } from 'lucide-react';
import { testRunApi } from '../utils/api';
import { StarRatingDisplay } from './StarRating';
import { MarkdownRender } from './MarkdownRender';
import type { QuestionHistory } from '../types';

interface HistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  questionId: number;
  questionContent: string;
  agentId?: number;
}

export function HistoryDialog({ 
  isOpen, 
  onClose, 
  questionId, 
  questionContent,
  agentId 
}: HistoryDialogProps) {
  const [history, setHistory] = useState<QuestionHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<QuestionHistory | null>(null);

  useEffect(() => {
    if (isOpen && questionId) {
      loadHistory();
    }
  }, [isOpen, questionId]);

  async function loadHistory() {
    setLoading(true);
    try {
      const data = await testRunApi.getQuestionHistory(questionId, agentId, 10);
      setHistory(data);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">历史评分记录</h3>
            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{questionContent}</p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 内容 */}
        <div className="flex-1 overflow-hidden flex">
          {/* 左侧列表 */}
          <div className="w-1/3 border-r overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-gray-500">加载中...</div>
            ) : history.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <Clock className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>暂无历史评分记录</p>
              </div>
            ) : (
              <div className="divide-y">
                {history.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedItem?.id === item.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">
                        {new Date(item.test_created_at).toLocaleDateString()}
                      </span>
                      {item.manual_score && (
                        <StarRatingDisplay value={item.manual_score} size="sm" />
                      )}
                    </div>
                    <p className="text-sm font-medium text-gray-900 line-clamp-1">
                      {item.test_run_name}
                    </p>
                    {item.note && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {item.note}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 右侧详情 */}
          <div className="flex-1 overflow-y-auto p-6">
            {selectedItem ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-gray-900">{selectedItem.test_run_name}</h4>
                  <span className="text-sm text-gray-500">
                    {new Date(selectedItem.test_created_at).toLocaleString()}
                  </span>
                </div>

                {selectedItem.manual_score && (
                  <div className="flex items-center gap-2 p-3 bg-yellow-50 rounded-lg">
                    <span className="text-sm text-gray-600">评分：</span>
                    <StarRatingDisplay value={selectedItem.manual_score} size="md" />
                  </div>
                )}

                {selectedItem.note && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">评价：</p>
                    <p className="text-sm text-gray-900">{selectedItem.note}</p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-gray-600 mb-2 flex items-center gap-1">
                    <MessageSquare className="w-4 h-4" />
                    AI 回答：
                  </p>
                  <div className="p-4 bg-gray-50 rounded-lg border">
                    <MarkdownRender content={selectedItem.response_text || ''} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <Clock className="w-12 h-12 mx-auto mb-2" />
                  <p>选择左侧记录查看详情</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
