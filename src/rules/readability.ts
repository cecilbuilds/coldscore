import { RuleResult } from '../types';

function syllableCount(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const m = word.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

function fleschKincaid(text: string): number {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = text.split(/\s+/).filter(w => w.length > 0);
  if (sentences.length === 0 || words.length === 0) return 0;
  const totalSyllables = words.reduce((acc, w) => acc + syllableCount(w), 0);
  return 0.39 * (words.length / sentences.length) + 11.8 * (totalSyllables / words.length) - 15.59;
}

export function analyzeReadability(body: string): RuleResult {
  const details: RuleResult['details'] = [];
  const suggestions: string[] = [];
  let score = 20;

  const words = body.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  // Word count (target: 50-125 words)
  if (wordCount >= 50 && wordCount <= 125) {
    details.push({ check: `${wordCount} words — ideal range (50-125)`, passed: true, impact: 0 });
  } else if (wordCount < 50) {
    const penalty = Math.min((50 - wordCount) / 10, 3);
    score -= penalty;
    details.push({ check: `${wordCount} words — too short (aim for 50-125)`, passed: false, impact: penalty });
    suggestions.push(`At ${wordCount} words, your email may feel rushed. Aim for 50-125 words to convey value.`);
  } else if (wordCount <= 175) {
    const penalty = 1;
    score -= penalty;
    details.push({ check: `${wordCount} words — slightly long (aim for 50-125)`, passed: false, impact: penalty });
    suggestions.push('Slightly long. Cut filler phrases — every word should earn its place.');
  } else {
    const penalty = Math.min((wordCount - 125) / 25, 5);
    score -= penalty;
    details.push({ check: `${wordCount} words — too long (aim for 50-125)`, passed: false, impact: penalty });
    suggestions.push(`At ${wordCount} words, most recipients won't read it all. Cut to 125 words max. Be ruthless.`);
  }

  // Flesch-Kincaid grade level (target: 5th-8th grade)
  const fkGrade = fleschKincaid(body);
  if (fkGrade >= 3 && fkGrade <= 8) {
    details.push({ check: `Reading level: Grade ${fkGrade.toFixed(1)} — easy to scan`, passed: true, impact: 0 });
  } else if (fkGrade > 8 && fkGrade <= 12) {
    const penalty = (fkGrade - 8) * 0.5;
    score -= penalty;
    details.push({ check: `Reading level: Grade ${fkGrade.toFixed(1)} — too complex (target 5-8)`, passed: false, impact: penalty });
    suggestions.push('Simplify your language. Write at a 5th-8th grade level — shorter words, shorter sentences.');
  } else if (fkGrade > 12) {
    const penalty = 4;
    score -= penalty;
    details.push({ check: `Reading level: Grade ${fkGrade.toFixed(1)} — way too complex`, passed: false, impact: penalty });
    suggestions.push('Your email reads like an academic paper. Use simple words. Replace "utilize" with "use," "facilitate" with "help."');
  } else {
    details.push({ check: `Reading level: Grade ${fkGrade.toFixed(1)}`, passed: true, impact: 0 });
  }

  // Average sentence length
  const sentences = body.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const avgSentenceLength = sentences.length > 0 ? wordCount / sentences.length : 0;
  if (avgSentenceLength <= 20) {
    details.push({ check: `Avg sentence: ${avgSentenceLength.toFixed(1)} words — good`, passed: true, impact: 0 });
  } else {
    const penalty = Math.min((avgSentenceLength - 20) * 0.5, 4);
    score -= penalty;
    details.push({ check: `Avg sentence: ${avgSentenceLength.toFixed(1)} words — too long (max 20)`, passed: false, impact: penalty });
    suggestions.push('Break up long sentences. Each sentence should convey one idea. Short sentences = easy scanning.');
  }

  // Paragraph structure
  const paragraphs = body.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const longParagraphs = paragraphs.filter(p => {
    const pSentences = p.split(/[.!?]+/).filter(s => s.trim().length > 0);
    return pSentences.length > 3;
  });
  if (longParagraphs.length === 0) {
    details.push({ check: 'Short paragraphs (1-3 sentences each)', passed: true, impact: 0 });
  } else {
    const penalty = Math.min(longParagraphs.length * 1.5, 4);
    score -= penalty;
    details.push({ check: `${longParagraphs.length} paragraph(s) with 4+ sentences`, passed: false, impact: penalty });
    suggestions.push('Keep paragraphs to 1-3 sentences. Walls of text kill reply rates on mobile.');
  }

  // Passive voice detection (simple heuristic)
  const passivePatterns = /\b(is|are|was|were|been|being|be)\s+(being\s+)?\w+ed\b/gi;
  const passiveMatches = body.match(passivePatterns) || [];
  if (passiveMatches.length > 2) {
    const penalty = Math.min(passiveMatches.length * 0.5, 3);
    score -= penalty;
    details.push({ check: `${passiveMatches.length} passive voice instances`, passed: false, impact: penalty });
    suggestions.push('Use active voice. "We built X" hits harder than "X was built by us."');
  } else {
    details.push({ check: 'Active voice dominant', passed: true, impact: 0 });
  }

  return {
    score: Math.max(0, Math.round(score)),
    maxScore: 20,
    label: 'Readability',
    suggestions,
    details,
  };
}
