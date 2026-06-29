import { X, MessageCircle, Bot, User, Clock, Star, BookOpen, Tag } from 'lucide-react';
import type { Result } from '../types';
import { uploadApi } from '../utils/api';
import { MarkdownRender } from './MarkdownRender';

interface ChatDialogProps {
  isOpen: boolean;
  onClose: () => void;
  result?: Result;
}

export function ChatDialog({ isOpen, onClose, result }: ChatDialogProps) {
  if (!isOpen || !result) return null;
  
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div 
        className="fixed inset-0 bg-black/60 transition-opacity"
        onClick={onClose}
      />
      
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden">
          {/* 标题栏 */}
          <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
            <div className="flex items-center gap-3">
              <MessageCircle className="w-6 h-6" />
              <div>
                <h3 className="text-lg font-semibold">测试详情</h3>
                <p className="text-sm text-blue-100">
                  {result.status === 'success' ? '执行成功' : 
                   result.status === 'error' ? '执行失败' : '等待中'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-blue-100 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          {/* 统计信息 */}
          <div className="flex items-center gap-6 px-6 py-3 bg-gray-50 border-b text-sm">
            {result.response_time_ms && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <Clock className="w-4 h-4" />
                <span>{result.response_time_ms}ms</span>
              </div>
            )}
            {result.tokens_used && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <span>Tokens: {result.tokens_used}</span>
              </div>
            )}
            {result.manual_score !== undefined && result.manual_score !== null && (
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-yellow-500" />
                <span className="font-medium text-blue-600">{result.manual_score.toFixed(1)} 分</span>
              </div>
            )}
          </div>
          
          {/* 对话内容 */}
          <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-auto bg-gray-50">
            {/* 标签 */}
            {result.tags && result.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {result.tags.map((tag, i) => (
                  <span key={i} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* 标准答案 */}
            {result.standard_answer && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <p className="text-green-800 font-medium mb-1">标准答案</p>
                    <p className="text-green-700 whitespace-pre-wrap">{result.standard_answer}</p>
                  </div>
                </div>
              </div>
            )}

            {/* 用户问题 */}
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="bg-white rounded-lg p-4 shadow-sm border">
                  <p className="text-gray-800 whitespace-pre-wrap">{result.question_content}</p>
                </div>
                <span className="text-xs text-gray-400 mt-1 ml-1">问题</span>
              </div>
            </div>
            
            {/* AI 回答 */}
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="flex-1">
                <div className="bg-white rounded-lg p-4 shadow-sm border border-indigo-100">
                  {result.status === 'error' ? (
                    <div className="text-red-600">
                      <p className="font-medium">调用失败</p>
                      <p className="text-sm mt-1">{result.error_message}</p>
                    </div>
                  ) : (
                    <MarkdownRender content={result.response_text || ''} />
                  )}
                </div>
                <span className="text-xs text-gray-400 mt-1 ml-1">回答</span>
              </div>
            </div>
            
            {/* 备注 */}
            {result.note && (
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-sm font-medium text-yellow-800 mb-1">备注</p>
                <p className="text-sm text-yellow-700">{result.note}</p>
              </div>
            )}
            
            {/* 图片 */}
            {result.images && result.images.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-600 mb-2">附件图片</p>
                <div className="flex flex-wrap gap-2">
                  {result.images.map((img) => (
                    <a
                      key={img.id}
                      href={uploadApi.getImageUrl(img.filename)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-24 h-24 rounded-lg overflow-hidden border hover:border-blue-500 transition-colors"
                    >
                      <img
                        src={uploadApi.getImageUrl(img.filename)}
                        alt={img.original_name}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
