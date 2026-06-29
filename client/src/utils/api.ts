import axios from 'axios';
import type {
  Project,
  Agent,
  Question,
  TestRun,
  Result,
  ResultImage,
  CreateProjectRequest,
  CreateAgentRequest,
  TestAgentRequest,
  CreateQuestionRequest,
  BatchQuestionsRequest,
  CreateTestRunRequest,
  UpdateResultRequest
} from '../types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 项目 API
export const projectApi = {
  getAll: () => api.get<Project[]>('/projects').then(r => r.data),
  getById: (id: number) => api.get<Project>(`/projects/${id}`).then(r => r.data),
  create: (data: CreateProjectRequest) => api.post<Project>('/projects', data).then(r => r.data),
  update: (id: number, data: CreateProjectRequest) => api.put<Project>(`/projects/${id}`, data).then(r => r.data),
  delete: (id: number) => api.delete(`/projects/${id}`)
};

// 智能体 API
export const agentApi = {
  getAll: (projectId: number) => 
    api.get<Agent[]>(`/projects/${projectId}/agents`).then(r => r.data),
  getById: (projectId: number, agentId: number) => 
    api.get<Agent>(`/projects/${projectId}/agents/${agentId}`).then(r => r.data),
  create: (projectId: number, data: CreateAgentRequest) => 
    api.post<Agent>(`/projects/${projectId}/agents`, data).then(r => r.data),
  update: (projectId: number, agentId: number, data: CreateAgentRequest) => 
    api.put<Agent>(`/projects/${projectId}/agents/${agentId}`, data).then(r => r.data),
  delete: (projectId: number, agentId: number) => 
    api.delete(`/projects/${projectId}/agents/${agentId}`),
  test: (projectId: number, data: TestAgentRequest) => 
    api.post<{ success: boolean; message: string }>(`/projects/${projectId}/agents/test`, data).then(r => r.data),
  testSaved: (projectId: number, agentId: number, testMessage?: string) => 
    api.post<{ success: boolean; message: string }>(`/projects/${projectId}/agents/${agentId}/test`, { test_message: testMessage }).then(r => r.data),
};

// 问题 API
export const questionApi = {
  getAll: (agentId: number) => 
    api.get<Question[]>(`/agents/${agentId}/questions`).then(r => r.data),
  create: (agentId: number, data: CreateQuestionRequest) => 
    api.post<Question>(`/agents/${agentId}/questions`, data).then(r => r.data),
  updateBatch: (agentId: number, data: BatchQuestionsRequest) => 
    api.post<Question[]>(`/agents/${agentId}/questions/batch`, data).then(r => r.data),
  update: (agentId: number, questionId: number, data: CreateQuestionRequest) => 
    api.put<Question>(`/agents/${agentId}/questions/${questionId}`, data).then(r => r.data),
  delete: (agentId: number, questionId: number) => 
    api.delete(`/agents/${agentId}/questions/${questionId}`)
};

// 测试运行 API
export const testRunApi = {
  getAll: (agentId?: number) => 
    api.get<TestRun[]>('/test-runs', { params: { agent_id: agentId } }).then(r => r.data),
  getById: (id: number) => api.get<TestRun>(`/test-runs/${id}`).then(r => r.data),
  create: (data: CreateTestRunRequest) => api.post<TestRun>('/test-runs', data).then(r => r.data),
  cancel: (id: number) => api.post(`/test-runs/${id}/cancel`, {}).then(r => r.data),
  updateResult: (testRunId: number, resultId: number, data: UpdateResultRequest) => 
    api.put<Result>(`/test-runs/${testRunId}/results/${resultId}`, data).then(r => r.data),
  rerun: (testRunId: number, resultId: number) => 
    api.post(`/test-runs/${testRunId}/results/${resultId}/rerun`, {}).then(r => r.data),
  updateReview: (testRunId: number, data: { overall_score?: number; overall_review?: string }) =>
    api.put(`/test-runs/${testRunId}/review`, data).then(r => r.data),
  getQuestionHistory: (questionId: number, agentId?: number, limit?: number) =>
    api.get(`/test-runs/history/question/${questionId}`, { params: { agent_id: agentId, limit } }).then(r => r.data)
};

// 上传 API
export const uploadApi = {
  uploadImage: (resultId: number, file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post<ResultImage>(`/uploads/results/${resultId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data);
  },
  deleteImage: (imageId: number) => api.delete(`/uploads/${imageId}`),
  getImageUrl: (filename: string) => `${API_BASE_URL.replace('/api', '')}/uploads/${filename}`
};

export default api;
