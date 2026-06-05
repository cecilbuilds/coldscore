import { RuleResult } from '../types';

export function analyzeSubjectLine(subject: string): RuleResult {
  const details: RuleResult['details'] = [];
  const suggestions: string[] = [];
  let score = 20;

  if (!subject || subject.trim().length === 0) {
    return {
      score: 0,
      maxScore: 20,
      label: 'Subject Line',
      suggestions: ['Add a subject line! Emails without subjects have terrible open rates.'],
      details: [{ check: 'No subject line provided', passed: false, impact: 20 }],
    };
  }

  const words = subject.trim().split(/\s+/);
  const wordCount = words.length;

  // Length: 3-7 words ideal
  if (wordCount >= 3 && wordCount <= 7) {
    details.push({ check: `${wordCount} words — ideal length (3-7)`, passed: true, impact: 0 });
  } else if (wordCount < 3) {
    const penalty = 3;
    score -= penalty;
    details.push({ check: `${wordCount} word(s) — too short (3-7 ideal)`, passed: false, impact: penalty });
    suggestions.push('Subject line is too short. Add context to increase open rates.');
  } else if (wordCount <= 10) {
    const penalty = 1;
    score -= penalty;
    details.push({ check: `${wordCount} words — slightly long (3-7 ideal)`, passed: false, impact: penalty });
    suggestions.push('Trim your subject to 3-7 words. Long subjects get cut off on mobile.');
  } else {
    const penalty = 4;
    score -= penalty;
    details.push({ check: `${wordCount} words — too long (3-7 ideal)`, passed: false, impact: penalty });
    suggestions.push(`Your subject is ${wordCount} words — mobile shows ~7 max. Cut it down.`);
  }

  // Character length (< 60 chars for mobile)
  if (subject.length > 60) {
    const penalty = 2;
    score -= penalty;
    details.push({ check: `${subject.length} characters — truncated on mobile (max 60)`, passed: false, impact: penalty });
    suggestions.push('Keep subject under 60 characters so it\'s fully visible on phones.');
  } else {
    details.push({ check: `${subject.length} characters — fits on mobile`, passed: true, impact: 0 });
  }

  // ALL CAPS subject
  if (subject === subject.toUpperCase() && /[A-Z]/.test(subject)) {
    const penalty = 5;
    score -= penalty;
    details.push({ check: 'Subject is ALL CAPS — major spam signal', passed: false, impact: penalty });
    suggestions.push('NEVER use an ALL CAPS subject line. It screams spam.');
  }

  // Lowercase vs Title Case (lowercase preferred for cold email)
  const isLowercase = subject === subject.toLowerCase() || /^[a-z]/.test(subject);
  if (isLowercase) {
    score += 0; // neutral — already accounted for
    details.push({ check: 'Lowercase/sentence case — feels personal', passed: true, impact: 0 });
  }

  // Question format
  const isQuestion = /\?$/.test(subject.trim());
  if (isQuestion) {
    details.push({ check: 'Question format — drives curiosity', passed: true, impact: 0 });
    score = Math.min(20, score + 1); // small bonus
  }

  // Re:/Fwd: prefix
  if (/^(re:|fwd?:)/i.test(subject.trim())) {
    const penalty = 4;
    score -= penalty;
    details.push({ check: 'Fake Re:/Fwd: prefix — deceptive spam tactic', passed: false, impact: penalty });
    suggestions.push('Remove the Re:/Fwd: prefix. It\'s a known spam trick and kills trust instantly.');
  }

  // Emoji in subject
  const emojiPattern = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
  if (emojiPattern.test(subject)) {
    details.push({ check: 'Contains emoji — can help or hurt depending on audience', passed: true, impact: 0 });
    suggestions.push('Emojis in subject lines work for some audiences (SMBs, creative) but may hurt B2B open rates.');
  }

  // Spam trigger words in subject specifically
  const subjectSpamTriggers = ['free', 'guaranteed', 'act now', 'urgent', 'limited time',
    'last chance', 'special offer', 'exclusive', 'deal', 'discount', 'sale'];
  const found = subjectSpamTriggers.filter(t => subject.toLowerCase().includes(t));
  if (found.length > 0) {
    const penalty = Math.min(found.length * 2, 5);
    score -= penalty;
    details.push({ check: `Spam words in subject: ${found.join(', ')}`, passed: false, impact: penalty });
    suggestions.push(`Remove "${found[0]}" from your subject — it's a red flag for spam filters.`);
  } else {
    details.push({ check: 'No spam trigger words in subject', passed: true, impact: 0 });
  }

  return {
    score: Math.max(0, Math.round(score)),
    maxScore: 20,
    label: 'Subject Line',
    suggestions,
    details,
  };
}
