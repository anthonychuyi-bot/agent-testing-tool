export interface Project {
  id: number;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  agents?: Agent[];
}

export interface Agent {
  id: number;
  project_id: number;
  name: string;
  base_url?: string;      // MAXKB 基础URL，如 https://your-maxkb-host.example.com
  app_id?: string;        // MAXKB 应用ID
  api_key?: string;       // MAXKB Authorization
  embed_code?: string;    // 嵌入代码
  question_count?: number;
  created_at: string;
  updated_at: string;
  questions?: Question[];
}

export interface Question {
  id: number;
  agent_id: number;
  content: string;
  answer?: string;
  test_criteria?: string;
  tags: string[];
  sequence: number;
  created_at: string;
  updated_at: string;
}

export interface TestRun {
  id: number;
  agent_id: number;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress_current: number;
  progress_total: number;
  current_question_id?: number;
  overall_score?: number;
  overall_review?: string;
  agent_name?: string;
  project_name?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  results?: Result[];
}

export interface Result {
  id: number;
  test_run_id: number;
  question_id: number;
  response_text?: string;
  response_time_ms?: number;
  tokens_used?: number;
  manual_score?: number;
  note?: string;
  status: 'pending' | 'success' | 'error' | 'skipped';
  error_message?: string;
  executed_at?: string;
  created_at: string;
  
  question_content?: string;
  standard_answer?: string;
  tags?: string[];
  images?: ResultImage[];
}

export interface ResultImage {
  id: number;
  result_id: number;
  filename: string;
  original_name?: string;
  created_at: string;
}

// Request types
export interface CreateProjectRequest {
  name: string;
  description?: string;
}

export interface CreateAgentRequest {
  name: string;
  base_url?: string;
  app_id?: string;
  api_key?: string;
  embed_code?: string;
  headers?: Record<string, string>;
}

export interface TestAgentRequest {
  base_url: string;
  app_id: string;
  api_key: string;
  headers?: Record<string, string>;
  test_message?: string;
}

export interface CreateQuestionRequest {
  content: string;
  answer?: string;
  test_criteria?: string;
  tags?: string[];
  sequence?: number;
}

export interface BatchQuestionsRequest {
  questions: CreateQuestionRequest[];
}

export interface CreateTestRunRequest {
  agent_id: number;
  name: string;
}

export interface UpdateResultRequest {
  manual_score?: number;
  note?: string;
}

export interface QuestionHistory {
  id: number;
  manual_score?: number;
  note?: string;
  response_text?: string;
  status: string;
  executed_at?: string;
  test_run_id: number;
  test_run_name: string;
  test_run_score?: number;
  test_created_at: string;
}
