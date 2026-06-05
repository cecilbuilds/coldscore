import { RuleResult } from '../types';

const SPAM_TRIGGERS = [
  'free', 'guaranteed', 'act now', 'click here', 'click below', 'buy now',
  'order now', 'limited time', 'urgent', 'don\'t miss', 'exclusive deal',
  'no obligation', 'risk free', 'risk-free', 'winner', 'you\'ve been selected',
  'congratulations', 'earn money', 'make money', 'cash bonus', 'double your',
  'incredible deal', 'lowest price', 'best price', 'save big', 'save up to',
  'discount', 'special promotion', 'limited offer', 'once in a lifetime',
  'apply now', 'sign up free', 'no cost', 'no fees', 'no credit card',
  'as seen on', 'million dollars', 'be your own boss', 'work from home',
  'extra income', 'financial freedom', 'get rich', 'get paid', 'money back',
  'obligation', 'opt in', 'please read', 'see for yourself', 'take action',
  'this isn\'t spam', 'this is not spam', 'unsubscribe', 'what are you waiting for',
  'while supplies last', 'you have been chosen', 'you\'re a winner',
  '100% free', '100% satisfied', 'additional income', 'affordable',
  'bargain', 'billing', 'bonus', 'cheap', 'compare rates', 'credit',
  'dear friend', 'drastically reduced', 'earn extra', 'eliminate debt',
  'for free', 'get it now', 'gift', 'giving away', 'great offer',
  'guarantee', 'increase sales', 'info you requested', 'instant',
  'investment', 'join millions', 'last chance', 'luxury', 'marketing',
  'massive', 'miracle', 'mlm', 'no catch', 'no experience',
  'no hidden', 'no investment', 'no purchase necessary', 'no strings',
  'offer expires', 'only $', 'opportunity', 'opt-in', 'order today',
  'outstanding values', 'prize', 'profits', 'promise', 'pure profit',
  'remove', 'sale', 'sales', 'satisfaction guaranteed', 'serious cash',
  'shopper', 'special offer', 'supplies are limited', 'they\'re all doing it',
  'trial', 'unlimited', 'unsolicited', 'we hate spam', 'weight loss',
  'while you sleep', 'winner', 'you won', 'your income',
];

export function analyzeSpam(body: string, subject: string): RuleResult {
  const fullText = `${subject} ${body}`;
  const lower = fullText.toLowerCase();
  const details: RuleResult['details'] = [];
  const suggestions: string[] = [];
  let score = 20;

  // Check spam trigger words
  const foundTriggers: string[] = [];
  for (const trigger of SPAM_TRIGGERS) {
    if (lower.includes(trigger)) {
      foundTriggers.push(trigger);
    }
  }
  if (foundTriggers.length > 0) {
    const penalty = Math.min(foundTriggers.length * 1.5, 10);
    score -= penalty;
    details.push({ check: `Spam trigger words found: ${foundTriggers.slice(0, 5).join(', ')}${foundTriggers.length > 5 ? ` (+${foundTriggers.length - 5} more)` : ''}`, passed: false, impact: penalty });
    suggestions.push(`Remove spam triggers: ${foundTriggers.slice(0, 3).map(t => `"${t}"`).join(', ')}. These hurt deliverability.`);
  } else {
    details.push({ check: 'No spam trigger words detected', passed: true, impact: 0 });
  }

  // ALL CAPS detection
  const words = fullText.split(/\s+/).filter(w => w.length > 2);
  const capsWords = words.filter(w => w === w.toUpperCase() && /[A-Z]/.test(w));
  const capsRatio = words.length > 0 ? capsWords.length / words.length : 0;
  if (capsRatio > 0.15) {
    const penalty = Math.min(capsRatio * 10, 4);
    score -= penalty;
    details.push({ check: `${Math.round(capsRatio * 100)}% ALL CAPS words (max 15%)`, passed: false, impact: penalty });
    suggestions.push('Reduce ALL CAPS usage — it triggers spam filters and looks aggressive.');
  } else {
    details.push({ check: 'CAPS usage within normal range', passed: true, impact: 0 });
  }

  // Exclamation marks
  const exclamationCount = (fullText.match(/!/g) || []).length;
  if (exclamationCount > 1) {
    const penalty = Math.min(exclamationCount * 1, 4);
    score -= penalty;
    details.push({ check: `${exclamationCount} exclamation marks (max 1)`, passed: false, impact: penalty });
    suggestions.push('Use at most 1 exclamation mark in the entire email. Multiple "!" screams spam.');
  } else {
    details.push({ check: 'Exclamation marks within limits', passed: true, impact: 0 });
  }

  // Link density (rough check for http/https/www)
  const linkMatches = fullText.match(/https?:\/\/|www\./gi) || [];
  if (linkMatches.length > 2) {
    const penalty = Math.min((linkMatches.length - 2) * 1.5, 4);
    score -= penalty;
    details.push({ check: `${linkMatches.length} links detected (max 2 for cold email)`, passed: false, impact: penalty });
    suggestions.push('Keep links to 1-2 max. Multiple links look like marketing blasts.');
  } else {
    details.push({ check: `${linkMatches.length} link(s) — good density`, passed: true, impact: 0 });
  }

  // Dollar signs / money references
  const moneyRefs = (fullText.match(/\$\d|€\d|£\d|\d+%\s*off/gi) || []).length;
  if (moneyRefs > 0) {
    const penalty = Math.min(moneyRefs * 1.5, 3);
    score -= penalty;
    details.push({ check: `${moneyRefs} price/discount reference(s)`, passed: false, impact: penalty });
    suggestions.push('Avoid dollar amounts and discount percentages in cold emails — they trigger spam filters.');
  } else {
    details.push({ check: 'No price/discount references', passed: true, impact: 0 });
  }

  return {
    score: Math.max(0, Math.round(score)),
    maxScore: 20,
    label: 'Spam Risk',
    suggestions,
    details,
  };
}
