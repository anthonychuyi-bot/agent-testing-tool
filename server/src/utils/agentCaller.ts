export interface AgentConfig {
  baseUrl: string;
  appId: string;
  apiKey: string;
  headers?: Record<string, string>;
}

export interface AgentResponse {
  text: string;
  tokensUsed?: number;
  promptTokens?: number;
  completionTokens?: number;
  responseTimeMs: number;
  chatId?: string;
  rawResponse?: any;
}

export interface TestResult {
  success: boolean;
  message: string;
  response?: AgentResponse;
}

/**
 * MAXKB 两步调用模式
 * Step 1: POST /api/application/{app_id}/chat/open -> 获取 chat_id
 * Step 2: POST /api/application/chat_message/{chat_id} -> 发送消息
 */
export async function callAgent(
  config: AgentConfig,
  message: string
): Promise<AgentResponse> {
  const startTime = Date.now();
  
  // Step 1: 开启会话
  const openUrl = `${config.baseUrl}/api/application/${config.appId}/chat/open`;
  
  const openHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': config.apiKey,
    ...(config.headers || {})
  };
  
  const openResponse = await fetch(openUrl, {
    method: 'GET',
    headers: openHeaders
  });
  
  if (!openResponse.ok) {
    const errorText = await openResponse.text();
    throw new Error(`Step 1 (open chat) failed: ${openResponse.status} ${errorText}`);
  }
  
  const openData: any = await openResponse.json();
  
  if (openData.code !== 200) {
    throw new Error(`Step 1 (open chat) error: ${openData.code} ${openData.message}`);
  }
  
  const chatId = openData.data;
  if (!chatId) {
    throw new Error('Step 1 (open chat) failed: no chat_id returned');
  }
  
  // Step 2: 发送消息
  const messageUrl = `${config.baseUrl}/api/application/chat_message/${chatId}`;

  const messageBody = {
    message: message,
    re_chat: false,
    stream: false
  };

  const messageHeaders: Record<string, string> = {
    ...openHeaders,
    'Content-Type': 'application/json; charset=utf-8'
  };

  const messageResponse = await fetch(messageUrl, {
    method: 'POST',
    headers: messageHeaders,
    body: JSON.stringify(messageBody)
  });

  let messageData: any;
  const responseText = await messageResponse.text();
  try {
    messageData = JSON.parse(responseText);
  } catch {
    throw new Error(`Step 2 (send message) failed: Invalid JSON response: ${responseText.substring(0, 200)}`);
  }

  const responseTimeMs = Date.now() - startTime;

  // MAXKB 响应格式特殊：即使 code=500，data 也可能有内容
  // 需要检查 data.content 是否包含实际回答
  const data = messageData.data || {};

  // 检查 content 是否包含错误信息
  let content = data.content || '';
  let hasError = false;
  let errorMessage = '';

  // 如果 code 不是 200，检查是否有有效数据
  if (messageData.code !== 200) {
    // 检查 content 是否包含错误信息
    if (content && typeof content === 'string') {
      if (content.includes('Error code:') || content.includes('error_code') || content.includes('error_msg')) {
        hasError = true;
        errorMessage = `MAXKB error: ${messageData.message || content.substring(0, 200)}`;
      }
    }

    // 检查 data 中的错误字段
    if (data.error_code || data.error_msg) {
      hasError = true;
      errorMessage = `MAXKB error: ${data.error_msg || data.error_code || messageData.message}`;
    }

    // 如果没有 answer_list 或 answer_list 为空，则是错误
    if (!hasError && (!data.answer_list || data.answer_list.length === 0)) {
      hasError = true;
      errorMessage = `MAXKB returned code ${messageData.code}: ${messageData.message}`;
    }
  }

  // 如果没有错误，尝试从 answer_list 提取答案
  if (!hasError && !content) {
    if (data.answer_list && data.answer_list.length > 0) {
      const firstAnswer = data.answer_list[0];
      content = firstAnswer.content || '';
    }
  }

  // 再次检查 content 是否包含错误
  if (content && typeof content === 'string' && content.includes('Error code:')) {
    hasError = true;
    errorMessage = content;
  }

  if (hasError) {
    throw new Error(errorMessage);
  }

  const promptTokens = data.prompt_tokens;
  const completionTokens = data.completion_tokens;
  const tokensUsed = promptTokens && completionTokens
    ? promptTokens + completionTokens
    : undefined;

  return {
    text: content,
    tokensUsed,
    promptTokens,
    completionTokens,
    responseTimeMs,
    chatId,
    rawResponse: messageData
  };
}

/**
 * 测试智能体连接
 */
export async function testAgentConnection(
  config: AgentConfig,
  testMessage: string = "你好，这是一个测试消息。"
): Promise<TestResult> {
  try {
    const response = await callAgent(config, testMessage);
    return {
      success: true,
      message: `连接成功！\n- 响应时间: ${response.responseTimeMs}ms\n- 输入Token: ${response.promptTokens || '-'}\n- 输出Token: ${response.completionTokens || '-'}`,
      response
    };
  } catch (error) {
    return {
      success: false,
      message: `连接失败: ${error}`
    };
  }
}
