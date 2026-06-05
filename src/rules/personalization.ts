import { RuleResult } from '../types';

const MERGE_PATTERNS = [
  /\{\{first[_\s]?name\}\}/i,
  /\{first[_\s]?name\}/i,
  /\[\[first[_\s]?name\]\]/i,
  /\{\{company\}\}/i,
  /\{company\}/i,
  /\[\[company\]\]/i,
  /\{\{name\}\}/i,
  /\{name\}/i,
  /\{\{last[_\s]?name\}\}/i,
  /\{last[_\s]?name\}/i,
];

const PERSONALIZATION_SIGNALS = [
  { pattern: /\b(saw|noticed|read|loved|enjoyed)\s+(your|that)\b/i, label: 'observation reference' },
  { pattern: /\b(your (post|article|tweet|talk|podcast|video|linkedin))\b/i, label: 'content reference' },
  { pattern: /\bcongrats on\b/i, label: 'congratulation trigger' },
  { pattern: /\b(your (company|team|product|startup|blog|newsletter))\b/i, label: 'company reference' },
  { pattern: /\b(at|with|from)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/, label: 'named company' },
  { pattern: /\byour role as\b/i, label: 'role reference' },
  { pattern: /\b(VP|CTO|CEO|CMO|Director|Head of|Manager)\b/i, label: 'title reference' },
  { pattern: /\b(fellow|also|like you)\b/i, label: 'common ground' },
  { pattern: /\b(industry|sector|space|market|vertical)\b/i, label: 'industry reference' },
  { pattern: /\bmutual\b/i, label: 'mutual connection' },
];

export function analyzePersonalization(body: string, subject: string): RuleResult {
  const fullText = `${subject} ${body}`;
  const details: RuleResult['details'] = [];
  const suggestions: string[] = [];
  let score = 0;

  // Check for merge fields (first name, company, etc.)
  let hasMergeFields = false;
  for (const pattern of MERGE_PATTERNS) {
    if (pattern.test(fullText)) {
      hasMergeFields = true;
      break;
    }
  }

  // Also check if they use an actual name (Hi John, Hey Sarah patterns)
  const greetingWithName = /\b(hi|hey|hello|dear)\s+[A-Z][a-z]{2,}\b/.test(fullText);

  if (hasMergeFields || greetingWithName) {
    score += 5;
    details.push({ check: 'Name personalization detected', passed: true, impact: 5 });
  } else {
    details.push({ check: 'No name personalization (merge field or actual name)', passed: false, impact: 5 });
    suggestions.push('Add {{firstName}} or their actual name. Personalized greetings increase reply rates 30%+.');
  }

  // Check for company name merge fields
  const hasCompanyMerge = /\{\{company\}\}|\{company\}|\[\[company\]\]/i.test(fullText);
  const hasCompanyRef = /\b(your (company|team|org|startup|business|product))\b/i.test(fullText);
  if (hasCompanyMerge || hasCompanyRef) {
    score += 4;
    details.push({ check: 'Company/org reference present', passed: true, impact: 4 });
  } else {
    details.push({ check: 'No company reference', passed: false, impact: 4 });
    suggestions.push('Reference their company name or product — shows you did research.');
  }

  // Check for personalization signals
  const foundSignals: string[] = [];
  for (const signal of PERSONALIZATION_SIGNALS) {
    if (signal.pattern.test(fullText)) {
      foundSignals.push(signal.label);
    }
  }

  if (foundSignals.length >= 2) {
    score += 6;
    details.push({ check: `Strong personalization: ${foundSignals.slice(0, 3).join(', ')}`, passed: true, impact: 6 });
  } else if (foundSignals.length === 1) {
    score += 3;
    details.push({ check: `Light personalization: ${foundSignals[0]}`, passed: true, impact: 3 });
    suggestions.push('Add a specific observation about their work — "saw your post about X" or "loved your talk on Y".');
  } else {
    details.push({ check: 'No personalization signals (observations, references, triggers)', passed: false, impact: 6 });
    suggestions.push('Add a researched observation: reference a specific post, article, or achievement. Generic emails get ignored.');
  }

  // Depth check: is personalization beyond surface level?
  const hasSpecificDetail = /\b(specifically|particular|recent|latest|last week|yesterday)\b/i.test(fullText);
  if (hasSpecificDetail && foundSignals.length > 0) {
    score += 5;
    details.push({ check: 'Deep personalization with specific details', passed: true, impact: 5 });
  } else if (foundSignals.length > 0) {
    score += 2;
    details.push({ check: 'Surface-level personalization (could be deeper)', passed: true, impact: 2 });
    suggestions.push('Make personalization more specific — instead of "your company," mention a specific product feature or metric.');
  } else {
    details.push({ check: 'Missing specific research-backed details', passed: false, impact: 5 });
  }

  return {
    score: Math.min(20, Math.round(score)),
    maxScore: 20,
    label: 'Personalization',
    suggestions,
    details,
  };
}
