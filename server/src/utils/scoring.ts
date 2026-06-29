export interface ScoringCriteria {
  keywords?: string[]; // 关键词匹配
  minLength?: number; // 最小长度要求
  maxLength?: number; // 最大长度要求
  contains?: string[]; // 必须包含的内容
  excludes?: string[]; // 不能包含的内容
}

export interface ScoringResult {
  score: number; // 0-100
  details: {
    keywordScore?: number;
    lengthScore?: number;
    containsScore?: number;
    excludeScore?: number;
  };
  feedback: string[];
}

export function autoScore(
  response: string,
  referenceAnswer: string,
  criteria?: ScoringCriteria
): ScoringResult {
  const details: ScoringResult['details'] = {};
  const feedback: string[] = [];
  let totalScore = 0;
  let factorCount = 0;
  
  // 1. 关键词匹配 (30%)
  if (criteria?.keywords?.length) {
    const matchedKeywords = criteria.keywords.filter(kw => 
      response.toLowerCase().includes(kw.toLowerCase())
    );
    details.keywordScore = (matchedKeywords.length / criteria.keywords.length) * 100;
    totalScore += details.keywordScore * 0.3;
    factorCount++;
    
    const missedKeywords = criteria.keywords.filter(kw => 
      !response.toLowerCase().includes(kw.toLowerCase())
    );
    if (missedKeywords.length > 0) {
      feedback.push(`缺少关键词: ${missedKeywords.join(', ')}`);
    }
  }
  
  // 2. 长度评分 (20%)
  if (criteria?.minLength || criteria?.maxLength) {
    const length = response.length;
    let lengthScore = 100;
    
    if (criteria.minLength && length < criteria.minLength) {
      lengthScore = (length / criteria.minLength) * 100;
      feedback.push(`回答偏短 (${length}/${criteria.minLength} 字符)`);
    }
    if (criteria.maxLength && length > criteria.maxLength) {
      lengthScore = Math.min(lengthScore, (criteria.maxLength / length) * 100);
      feedback.push(`回答偏长 (${length}/${criteria.maxLength} 字符)`);
    }
    
    details.lengthScore = Math.round(lengthScore);
    totalScore += details.lengthScore * 0.2;
    factorCount++;
  }
  
  // 3. 必须包含的内容 (25%)
  if (criteria?.contains?.length) {
    const matchedContains = criteria.contains.filter(c => 
      response.toLowerCase().includes(c.toLowerCase())
    );
    details.containsScore = (matchedContains.length / criteria.contains.length) * 100;
    totalScore += details.containsScore * 0.25;
    factorCount++;
    
    const missedContains = criteria.contains.filter(c => 
      !response.toLowerCase().includes(c.toLowerCase())
    );
    if (missedContains.length > 0) {
      feedback.push(`缺少必要内容: ${missedContains.join(', ')}`);
    }
  }
  
  // 4. 不能包含的内容 (25%)
  if (criteria?.excludes?.length) {
    const violatedExcludes = criteria.excludes.filter(e => 
      response.toLowerCase().includes(e.toLowerCase())
    );
    details.excludeScore = ((criteria.excludes.length - violatedExcludes.length) / criteria.excludes.length) * 100;
    totalScore += details.excludeScore * 0.25;
    factorCount++;
    
    if (violatedExcludes.length > 0) {
      feedback.push(`包含不应出现的内容: ${violatedExcludes.join(', ')}`);
    }
  }
  
  // 如果没有设置任何评分标准，基于语义相似度给个基础分
  if (factorCount === 0) {
    // 简单的字符串相似度
    const similarity = calculateSimilarity(response.toLowerCase(), referenceAnswer.toLowerCase());
    totalScore = similarity * 100;
    details.keywordScore = totalScore;
    feedback.push('基于文本相似度评分');
  }
  
  return {
    score: Math.round(totalScore),
    details,
    feedback: feedback.length > 0 ? feedback : ['评分通过']
  };
}

// 简单的字符串相似度计算 (Jaccard 相似度)
function calculateSimilarity(str1: string, str2: string): number {
  const set1 = new Set(str1.split(''));
  const set2 = new Set(str2.split(''));
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}
