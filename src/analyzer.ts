import { AnalysisResult, getGrade } from './types';
import { analyzeSpam } from './rules/spam';
import { analyzePersonalization } from './rules/personalization';
import { analyzeReadability } from './rules/readability';
import { analyzeSubjectLine } from './rules/subject';
import { analyzeEngagement } from './rules/engagement';

export function analyzeEmail(subject: string, body: string): AnalysisResult | null {
  if (!body.trim() && !subject.trim()) return null;

  const spam = analyzeSpam(body, subject);
  const personalization = analyzePersonalization(body, subject);
  const readability = analyzeReadability(body);
  const subjectLine = analyzeSubjectLine(subject);
  const engagement = analyzeEngagement(body);

  const totalScore = spam.score + personalization.score + readability.score + subjectLine.score + engagement.score;
  const { grade, color } = getGrade(totalScore);

  return {
    totalScore,
    grade,
    gradeColor: color,
    categories: {
      spam,
      personalization,
      readability,
      subjectLine,
      engagement,
    },
  };
}
