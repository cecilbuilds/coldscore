export interface RuleResult {
  score: number;      // 0-20 per category
  maxScore: number;   // always 20
  label: string;
  suggestions: string[];
  details: { check: string; passed: boolean; impact: number }[];
}

export interface AnalysisResult {
  totalScore: number;
  grade: string;
  gradeColor: string;
  categories: {
    spam: RuleResult;
    personalization: RuleResult;
    readability: RuleResult;
    subjectLine: RuleResult;
    engagement: RuleResult;
  };
}

export function getGrade(score: number): { grade: string; color: string } {
  if (score >= 90) return { grade: 'A+', color: '#22c55e' };
  if (score >= 80) return { grade: 'A', color: '#4ade80' };
  if (score >= 70) return { grade: 'B+', color: '#a3e635' };
  if (score >= 60) return { grade: 'B', color: '#facc15' };
  if (score >= 50) return { grade: 'C+', color: '#fb923c' };
  if (score >= 40) return { grade: 'C', color: '#f97316' };
  if (score >= 30) return { grade: 'D', color: '#ef4444' };
  return { grade: 'F', color: '#dc2626' };
}
