import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, RefreshCw, Star, Clock, 
  Trash2, BookOpen, CheckCircle, XCircle, Loader2,
  History, Edit2, Save, X, LayoutGrid, LayoutList, Trash,
  FileCheck, Eye, EyeOff, StopCircle
} from 'lucide-react';
import { testRunApi, uploadApi, questionApi } from '../utils/api';
import { ChatDialog } from '../components/ChatDialog';
import { MarkdownRender } from '../components/MarkdownRender';
import { StarRatingDisplay } from '../components/StarRating';
import { HistoryDialog } from '../components/HistoryDialog';
import type { TestRun, Result } from '../types';

export function TestRunDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [testRun, setTestRun] = useState<TestRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedResult, setSelectedResult] = useState<Result | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [showStandardAnswer, setShowStandardAnswer] = useState(true);
  
  // 单个结果编辑
  const [editingResult, setEditingResult] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ 
    manual_score: 0, 
    note: '' 
  });
  
  // 整体评价编辑
  const [editingReview, setEditingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    overall_score: 0,
    overall_review: ''
  });
  
  // 历史记录弹窗
  const [historyResult, setHistoryResult] = useState<Result | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  
  useEffect(() => {
    if (id) loadData();
    const interval = setInterval(() => {
      if (testRun?.status === 'running') {
        loadData(true);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [id, testRun?.status]);
  
  async function loadData(silent = false) {
    if (!silent) setLoading(true);
    try {
      const data = await testRunApi.getById(Number(id));
      setTestRun(data);
      setReviewForm({
        overall_score: data.overall_score || 0,
        overall_review: data.overall_review || ''
      });
    } finally {
      setLoading(false);
    }
  }
  
  async function handleUpdateResult(resultId: number) {
    try {
      await testRunApi.updateResult(Number(id), resultId, {
        manual_score: editForm.manual_score || undefined,
        note: editForm.note
      });
      setEditingResult(null);
      loadData();
    } catch (error) {
      alert('更新失败: ' + error);
    }
  }

  async function handleDeleteResultReview(resultId: number) {
    if (!confirm('确定要删除这个评价吗？')) return;
    try {
      await testRunApi.updateResult(Number(id), resultId, {
        manual_score: undefined,
        note: ''
      });
      loadData();
    } catch (error) {
      alert('删除失败: ' + error);
    }
  }

  // 一键登记标准答案
  async function handleSetStandardAnswer(result: Result) {
    if (!result.response_text) {
      alert('没有可用的回答内容');
      return;
    }
    if (!confirm('确定将此回答登记为标准答案吗？')) return;
    try {
      if (!testRun?.agent_id) return;
      await questionApi.update(testRun.agent_id, result.question_id, {
        content: result.question_content || '',
        answer: result.response_text,
        test_criteria: result.standard_answer || ''
      });
      alert('标准答案已更新');
      loadData();
    } catch (error) {
      alert('更新标准答案失败: ' + error);
    }
  }
  
  async function handleUpdateReview() {
    try {
      await testRunApi.updateReview(Number(id), {
        overall_score: reviewForm.overall_score || undefined,
        overall_review: reviewForm.overall_review
      });
      setEditingReview(false);
      loadData();
    } catch (error) {
      alert('保存评价失败: ' + error);
    }
  }
  
  async function handleRerun(resultId: number) {
    if (!confirm('确定要重新运行这个测试吗？')) return;
    try {
      await testRunApi.rerun(Number(id), resultId);
      alert('已开始重新运行');
      loadData();
    } catch (error) {
      alert('重新运行失败: ' + error);
    }
  }
  
  async function handleUploadImage(resultId: number, file: File) {
    try {
      await uploadApi.uploadImage(resultId, file);
      loadData();
    } catch (error) {
      alert('上传失败: ' + error);
    }
  }
  
  async function handleDeleteImage(imageId: number) {
    if (!confirm('确定要删除这张图片吗？')) return;
    try {
      await uploadApi.deleteImage(imageId);
      loadData();
    } catch (error) {
      alert('删除失败: ' + error);
    }
  }
  
  function openDialog(result: Result) {
    setSelectedResult(result);
    setIsDialogOpen(true);
  }
  
  function startEdit(result: Result) {
    setEditingResult(result.id);
    setEditForm({
      manual_score: result.manual_score || 0,
      note: result.note || ''
    });
  }
  
  function openHistory(result: Result) {
    setHistoryResult(result);
    setIsHistoryOpen(true);
  }

  async function handleCancelTest() {
    if (!confirm('确定要终止这个测试吗？')) return;
    try {
      await testRunApi.cancel(Number(id));
      alert('测试已终止');
      loadData();
    } catch (error) {
      alert('终止测试失败：' + error);
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'pending': return <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />;
      default: return null;
    }
  }

  // 渲染评价区域（右侧紧凑版）
  function renderReviewSection(result: Result) {
    if (editingResult === result.id) {
      return (
        <div className="space-y-1 p-2 bg-yellow-50 rounded border border-yellow-200">
          <StarRating
            value={editForm.manual_score}
            onChange={(v) => setEditForm({ ...editForm, manual_score: v })}
            size="xs"
          />
          <textarea
            value={editForm.note}
            onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
            className="w-full px-2 py-1 border rounded text-xs"
            rows={2}
            placeholder="评价..."
          />
          <div className="flex gap-1">
            <button
              onClick={() => handleUpdateResult(result.id)}
              className="flex-1 px-2 py-1 bg-blue-600 text-white text-xs rounded"
            >
              保存
            </button>
            <button
              onClick={() => setEditingResult(null)}
              className="px-2 py-1 text-gray-600 text-xs hover:bg-gray-200 rounded"
            >
              取消
            </button>
          </div>
        </div>
      );
    }

    if (result.manual_score || result.note) {
      return (
        <div className="p-2 bg-yellow-50 rounded border border-yellow-200">
          <div className="flex items-center justify-between mb-1">
            {result.manual_score && (
              <StarRatingDisplay value={result.manual_score} size="xs" />
            )}
            <div className="flex items-center gap-1">
              <button
                onClick={() => startEdit(result)}
                className="p-0.5 text-gray-400 hover:text-blue-600"
                title="修改"
              >
                <Edit2 className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleDeleteResultReview(result.id)}
                className="p-0.5 text-gray-400 hover:text-red-600"
                title="删除"
              >
                <Trash className="w-3 h-3" />
              </button>
            </div>
          </div>
          {result.note && (
            <p className="text-xs text-gray-700 line-clamp-2">{result.note}</p>
          )}
        </div>
      );
    }

    return (
      <button
        onClick={() => startEdit(result)}
        className="w-full py-1 text-xs text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded border border-dashed border-gray-300"
      >
        + 评价
      </button>
    );
  }
  
  if (loading) {
    return <div className="text-center py-12 text-gray-500">加载中...</div>;
  }
  
  if (!testRun) {
    return <div className="text-center py-12 text-gray-500">测试不存在</div>;
  }
  
  const results = testRun.results || [];
  const completedCount = results.filter(r => r.status === 'success' || r.status === 'error').length;
  const isCompleted = testRun.status === 'completed';
  
  return (
    <div>
      <button
        onClick={() => navigate('/tests')}
        className="flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        返回测试列表
      </button>
      
      {/* 测试信息 */}
      <div className="bg-white rounded-lg border p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{testRun.name}</h1>
            <p className="text-gray-500 mt-1">
              {testRun.project_name} / {testRun.agent_name}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* 标准答案开关 */}
            <button
              onClick={() => setShowStandardAnswer(!showStandardAnswer)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                showStandardAnswer ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              }`}
              title={showStandardAnswer ? '隐藏标准答案' : '显示标准答案'}
            >
              {showStandardAnswer ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              标准答案
            </button>

            {/* 视图切换 */}
            <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('single')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded text-sm transition-colors ${
                  viewMode === 'single' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <LayoutList className="w-4 h-4" />
                单列
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded text-sm transition-colors ${
                  viewMode === 'grid' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                双列
              </button>
            </div>

            {testRun.status === 'running' ? (
              <div className="flex items-center gap-3">
                <div className="w-40 h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${testRun.progress_total > 0 ? (testRun.progress_current / testRun.progress_total) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-blue-600">
                  {testRun.progress_current}/{testRun.progress_total}
                </span>
                <button
                  onClick={handleCancelTest}
                  className="flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  title="终止测试"
                >
                  <StopCircle className="w-4 h-4" />
                  终止
                </button>
              </div>
            ) : (
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                testRun.status === 'completed' ? 'bg-green-100 text-green-700' :
                testRun.status === 'failed' ? 'bg-red-100 text-red-700' :
                testRun.status === 'cancelled' ? 'bg-gray-100 text-gray-700' :
                'bg-blue-100 text-blue-700'
              }`}>
                {testRun.status === 'completed' ? '已完成' :
                 testRun.status === 'failed' ? '失败' :
                 testRun.status === 'cancelled' ? '已取消' : '运行中'}
              </span>
            )}
            <button
              onClick={() => loadData()}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        {testRun.status === 'running' && (
          <p className="text-sm text-gray-500 mt-2">
            正在测试... {completedCount}/{results.length} 已完成
          </p>
        )}
        
        {/* 整体评价 */}
        {isCompleted && (
          <div className="mt-4 pt-4 border-t">
            {!editingReview ? (
              <div className="flex items-center gap-4">
                {testRun.overall_score ? (
                  <StarRatingDisplay value={testRun.overall_score} size="sm" />
                ) : null}
                {testRun.overall_review ? (
                  <span className="text-sm text-gray-700 line-clamp-1 flex-1">{testRun.overall_review}</span>
                ) : (
                  <span className="text-sm text-gray-400 italic flex-1">暂无整体评价</span>
                )}
                <button
                  onClick={() => setEditingReview(true)}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded"
                >
                  <Edit2 className="w-4 h-4" />
                  {testRun.overall_score || testRun.overall_review ? '编辑' : '添加评价'}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <StarRating 
                    value={reviewForm.overall_score} 
                    onChange={(v) => setReviewForm({ ...reviewForm, overall_score: v })}
                    size="sm"
                  />
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      onClick={handleUpdateReview}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 rounded"
                    >
                      <Save className="w-4 h-4" />
                      保存
                    </button>
                    <button
                      onClick={() => {
                        setEditingReview(false);
                        setReviewForm({
                          overall_score: testRun.overall_score || 0,
                          overall_review: testRun.overall_review || ''
                        });
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded"
                    >
                      <X className="w-4 h-4" />
                      取消
                    </button>
                  </div>
                </div>
                <textarea
                  value={reviewForm.overall_review}
                  onChange={(e) => setReviewForm({ ...reviewForm, overall_review: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  rows={2}
                  placeholder="输入整体评价..."
                />
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* 结果列表 - 单列模式 */}
      {viewMode === 'single' ? (
        <div className="space-y-3">
          {results.map((result, index) => (
            <div key={result.id} className="bg-white rounded-lg border p-3">
              <div className="flex items-start gap-3">
                {/* 左侧内容 */}
                <div className="flex-1 min-w-0">
                  {/* 头部信息 */}
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-gray-500">#{index + 1}</span>
                    {getStatusIcon(result.status)}
                    {result.response_time_ms && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        {result.response_time_ms}ms
                      </span>
                    )}
                    {result.tags && result.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {result.tags.map((tag, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* 问题 */}
                  <p className="font-medium text-gray-900 text-sm mb-2">{result.question_content}</p>
                  
                  {/* 标准答案 */}
                  {showStandardAnswer && result.standard_answer && (
                    <div className="p-2 bg-green-50 rounded text-xs mb-2">
                      <span className="text-green-700 font-medium">标准答案：</span>
                      <span className="text-green-600 line-clamp-1">{result.standard_answer}</span>
                    </div>
                  )}
                  
                  {/* 回答预览 */}
                  <div 
                    onClick={() => openDialog(result)}
                    className="p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 border text-sm"
                  >
                    <p className="text-xs text-gray-500 mb-1">回答：</p>
                    {result.status === 'success' ? (
                      <div className="line-clamp-2">
                        <MarkdownRender content={result.response_text || ''} />
                      </div>
                    ) : result.status === 'error' ? (
                      <p className="text-red-600 text-xs">错误: {result.error_message}</p>
                    ) : (
                      <p className="text-gray-400 text-xs">等待中...</p>
                    )}
                  </div>
                  
                  {/* 图片 */}
                  {result.images && result.images.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {result.images.map(img => (
                        <div key={img.id} className="relative group">
                          <img
                            src={uploadApi.getImageUrl(img.filename)}
                            alt={img.original_name}
                            className="w-10 h-10 object-cover rounded border cursor-pointer"
                            onClick={() => window.open(uploadApi.getImageUrl(img.filename), '_blank')}
                          />
                          <button
                            onClick={() => handleDeleteImage(img.id)}
                            className="absolute -top-1 -right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-2 h-2" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* 右侧操作区 */}
                <div className="w-28 flex-shrink-0 space-y-2">
                  {/* 评分按钮 */}
                  <button
                    onClick={() => startEdit(result)}
                    className={`w-full flex items-center justify-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                      result.manual_score 
                        ? 'bg-yellow-100 text-yellow-700' 
                        : 'bg-gray-100 text-gray-600 hover:bg-yellow-100 hover:text-yellow-700'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${result.manual_score ? 'fill-yellow-500' : ''}`} />
                    {result.manual_score ? result.manual_score.toFixed(1) : '评分'}
                  </button>
                  
                  {/* 评价内容 */}
                  {renderReviewSection(result)}
                  
                  {/* 操作按钮组 */}
                  <div className="flex items-center justify-center gap-1 pt-1 border-t">
                    <button
                      onClick={() => openHistory(result)}
                      className="p-1 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded"
                      title="历史评分"
                    >
                      <History className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleSetStandardAnswer(result)}
                      className="p-1 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                      title="登记为标准答案"
                    >
                      <FileCheck className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleRerun(result.id)}
                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                      title="重新测试"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* 结果列表 - 双列模式 */
        <div className="grid grid-cols-2 gap-3">
          {results.map((result, index) => (
            <div key={result.id} className="bg-white rounded-lg border p-3">
              {/* 头部 */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">#{index + 1}</span>
                  {getStatusIcon(result.status)}
                  {result.response_time_ms && (
                    <span className="text-xs text-gray-500">{result.response_time_ms}ms</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openHistory(result)}
                    className="p-1 text-gray-400 hover:text-purple-600 rounded"
                    title="历史评分"
                  >
                    <History className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleSetStandardAnswer(result)}
                    className="p-1 text-gray-400 hover:text-green-600 rounded"
                    title="登记为标准答案"
                  >
                    <FileCheck className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleRerun(result.id)}
                    className="p-1 text-gray-400 hover:text-blue-600 rounded"
                    title="重新测试"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* 问题 */}
              <p className="font-medium text-gray-900 text-sm mb-2 line-clamp-2">{result.question_content}</p>
              
              {/* 两列布局：标准答案 | 回答 */}
              <div className={`grid gap-2 mb-2 ${showStandardAnswer ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {/* 左侧：标准答案 */}
                {showStandardAnswer && (
                  <div className="p-2 bg-green-50 rounded text-xs min-h-[80px]">
                    <p className="text-green-700 font-medium mb-1">标准答案</p>
                    <p className="text-green-600 line-clamp-4">{result.standard_answer || '无'}</p>
                  </div>
                )}
                
                {/* 右侧：回答 */}
                <div 
                  onClick={() => openDialog(result)}
                  className="p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 border text-xs min-h-[80px]"
                >
                  <p className="text-gray-500 mb-1">回答</p>
                  {result.status === 'success' ? (
                    <div className="line-clamp-4">
                      <MarkdownRender content={result.response_text || ''} />
                    </div>
                  ) : result.status === 'error' ? (
                    <p className="text-red-600">错误</p>
                  ) : (
                    <p className="text-gray-400">等待中...</p>
                  )}
                </div>
              </div>

              {/* 底部：评价 + 操作 */}
              <div className="flex items-start gap-2 pt-2 border-t">
                <div className="flex-1">
                  {renderReviewSection(result)}
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => startEdit(result)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                      result.manual_score 
                        ? 'bg-yellow-100 text-yellow-700' 
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${result.manual_score ? 'fill-yellow-500' : ''}`} />
                    {result.manual_score ? result.manual_score.toFixed(1) : '评分'}
                  </button>
                </div>
              </div>

              {/* 图片 */}
              {result.images && result.images.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {result.images.map(img => (
                    <img
                      key={img.id}
                      src={uploadApi.getImageUrl(img.filename)}
                      alt={img.original_name}
                      className="w-8 h-8 object-cover rounded border cursor-pointer"
                      onClick={() => window.open(uploadApi.getImageUrl(img.filename), '_blank')}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      
      <ChatDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        result={selectedResult || undefined}
      />
      
      {historyResult && (
        <HistoryDialog
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          questionId={historyResult.question_id}
          questionContent={historyResult.question_content || ''}
          agentId={testRun?.agent_id}
        />
      )}
    </div>
  );
}
