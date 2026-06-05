import { RuleResult } from '../types';

export function analyzeEngagement(body: string): RuleResult {
  const details: RuleResult['details'] = [];
  const suggestions: string[] = [];
  let score = 0;

  // CTA presence
  const ctaPatterns = [
    /\b(would you be open|are you open|interested in|want to|like to|up for)\b/i,
    /\b(let'?s (chat|talk|connect|hop on|jump on|schedule|book|set up))\b/i,
    /\b(grab (a |some )?(time|coffee|a call|15 min|30 min))\b/i,
    /\b(free (this|next) (week|monday|tuesday|wednesday|thursday|friday))\b/i,
    /\b(how about|what about|does .+ work)\b/i,
    /\b(reply|respond|shoot me|drop me|send me)\b/i,
    /\b(calendar|calendly|schedule|book a|meeting link)\b/i,
    /\?$/m, // question at end of a line
  ];

  let ctaCount = 0;
  for (const pattern of ctaPatterns) {
    if (pattern.test(body)) ctaCount++;
  }

  if (ctaCount >= 2) {
    score += 5;
    details.push({ check: 'Clear CTA detected', passed: true, impact: 5 });
  } else if (ctaCount === 1) {
    score += 3;
    details.push({ check: 'CTA present but could be stronger', passed: true, impact: 3 });
    suggestions.push('Make your CTA more specific — "free for a 15-min call Thursday?" beats "let\'s connect sometime."');
  } else {
    details.push({ check: 'No clear call-to-action', passed: false, impact: 5 });
    suggestions.push('Add a specific CTA: "Would you be open to a 15-min call this Thursday?" Always end with an easy yes/no question.');
  }

  // CTA specificity
  const specificCTA = /\b(\d+\s*min|monday|tuesday|wednesday|thursday|friday|this week|next week|tomorrow)\b/i;
  if (specificCTA.test(body)) {
    score += 3;
    details.push({ check: 'Time-specific CTA (day/duration mentioned)', passed: true, impact: 3 });
  } else if (ctaCount > 0) {
    score += 1;
    details.push({ check: 'CTA lacks time specificity', passed: false, impact: 2 });
    suggestions.push('Include a specific time frame: "15 min this week" converts better than "sometime."');
  }

  // Value proposition
  const valuePatterns = [
    /\b(help(ed|ing|s)?( you| your| teams?)?)\b/i,
    /\b(increase|boost|improve|grow|save|reduce|cut|eliminate|solve|fix)\b/i,
    /\b(\d+%|\d+x|doubled?|tripled?|halved?)\b/i,
    /\b(result|outcome|ROI|revenue|growth|savings)\b/i,
  ];
  let valueSignals = 0;
  for (const pattern of valuePatterns) {
    if (pattern.test(body)) valueSignals++;
  }

  if (valueSignals >= 2) {
    score += 4;
    details.push({ check: 'Strong value proposition with specifics', passed: true, impact: 4 });
  } else if (valueSignals === 1) {
    score += 2;
    details.push({ check: 'Some value mentioned but vague', passed: true, impact: 2 });
    suggestions.push('Quantify your value: "helped 50 companies increase reply rates by 40%" beats "we help companies grow."');
  } else {
    details.push({ check: 'No clear value proposition', passed: false, impact: 4 });
    suggestions.push('Lead with value. What specific result do you deliver? Use numbers: "saves 10 hrs/week" or "increased X by 35%."');
  }

  // Social proof / credibility
  const socialProofPatterns = [
    /\b(companies like|teams at|used by|trusted by|working with)\b/i,
    /\b(YC|Y Combinator|TechCrunch|Forbes|featured in|as seen)\b/i,
    /\b(\d+\+?\s*(customers|clients|companies|teams|users|founders))\b/i,
    /\b(case study|testimonial|review)\b/i,
  ];
  let hasSocialProof = false;
  for (const pattern of socialProofPatterns) {
    if (pattern.test(body)) {
      hasSocialProof = true;
      break;
    }
  }

  if (hasSocialProof) {
    score += 4;
    details.push({ check: 'Social proof or credibility signal present', passed: true, impact: 4 });
  } else {
    details.push({ check: 'No social proof (customer names, metrics, press)', passed: false, impact: 4 });
    suggestions.push('Add social proof: "helped 200+ SDR teams" or "used by companies like [Name]." Credibility drives replies.');
  }

  // Soft ask vs hard sell
  const hardSell = /\b(buy|purchase|sign up|subscribe|pricing|demo|trial)\b/i;
  const softAsk = /\b(quick question|thought|curious|wondering|would you be open|mind if|worth)\b/i;
  if (softAsk.test(body) && !hardSell.test(body)) {
    score += 2;
    details.push({ check: 'Soft ask — conversational, not salesy', passed: true, impact: 2 });
  } else if (hardSell.test(body)) {
    const penalty = 2;
    score -= penalty;
    details.push({ check: 'Hard sell language detected', passed: false, impact: penalty });
    suggestions.push('Soften your ask. "Would you be open to chatting?" beats "Sign up for a demo." Cold emails should start conversations, not close deals.');
  }

  // PS line (increases read-through)
  const hasPS = /\b(p\.?s\.?|ps:)/i.test(body);
  if (hasPS) {
    score += 2;
    details.push({ check: 'P.S. line — proven to increase read-through', passed: true, impact: 2 });
  } else {
    details.push({ check: 'No P.S. line (optional but effective)', passed: true, impact: 0 });
  }

  return {
    score: Math.max(0, Math.min(20, Math.round(score))),
    maxScore: 20,
    label: 'Engagement Hooks',
    suggestions,
    details,
  };
}
