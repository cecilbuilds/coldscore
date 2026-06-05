import { useState, useCallback } from 'react';
import { analyzeEmail } from './analyzer';
import { AnalysisResult, RuleResult } from './types';

const SAMPLE_SUBJECT = 'quick question about {{company}}';
const SAMPLE_BODY = `Hi {{firstName}},

Saw your recent post about scaling outbound — loved the bit about personalization at scale.

We built ColdScore to help SDR teams like yours catch email quality issues before they tank reply rates. Teams using structured email analysis see 30-40% higher response rates.

Would you be open to a quick 15-min call this Thursday to see if it's a fit?

Best,
Alex

P.S. No pressure at all — happy to share our cold email checklist either way.`;

function ScoreCircle({ score, grade, color }: { score: number; grade: string; color: string }) {
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div style={{ position: 'relative', width: 140, height: 140 }}>
      <svg width="140" height="140" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="#1e293b" strokeWidth="8" />
        <circle
          cx="60" cy="60" r="54" fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 36, fontWeight: 800, color, lineHeight: 1 }}>{score}</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginTop: 2 }}>{grade}</span>
      </div>
    </div>
  );
}

function CategoryBar({ result, expanded, onToggle }: {
  result: RuleResult; expanded: boolean; onToggle: () => void;
}) {
  const pct = (result.score / result.maxScore) * 100;
  const barColor = pct >= 75 ? '#22c55e' : pct >= 50 ? '#facc15' : pct >= 25 ? '#f97316' : '#ef4444';
  return (
    <div style={{
      background: '#0f172a', borderRadius: 12, padding: '16px 20px',
      cursor: 'pointer', userSelect: 'none', border: '1px solid #1e293b',
      transition: 'border-color 0.2s',
    }}
      onClick={onToggle}
      onMouseEnter={e => (e.currentTarget.style.borderColor = '#334155')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = '#1e293b')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 14, color: '#e2e8f0' }}>{result.label}</span>
        <span style={{ fontWeight: 700, fontSize: 14, color: barColor }}>{result.score}/{result.maxScore}</span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: '#1e293b', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: 3, background: barColor,
          width: `${pct}%`, transition: 'width 0.5s ease',
        }} />
      </div>
      {expanded && (
        <div style={{ marginTop: 14 }}>
          {result.details.map((d, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 8,
              fontSize: 13, color: d.passed ? '#86efac' : '#fca5a5',
              marginBottom: 4, lineHeight: 1.4,
            }}>
              <span style={{ flexShrink: 0 }}>{d.passed ? '✓' : '✗'}</span>
              <span>{d.check}</span>
            </div>
          ))}
          {result.suggestions.length > 0 && (
            <div style={{ marginTop: 10 }}>
              {result.suggestions.map((s, i) => (
                <div key={i} style={{
                  fontSize: 13, color: '#fbbf24', marginBottom: 6,
                  padding: '8px 12px', background: 'rgba(251,191,36,0.08)',
                  borderRadius: 8, borderLeft: '3px solid #fbbf24', lineHeight: 1.4,
                }}>
                  💡 {s}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function App() {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [analyzed, setAnalyzed] = useState(false);

  const analyze = useCallback(() => {
    const r = analyzeEmail(subject, body);
    setResult(r);
    setAnalyzed(true);
    setExpanded({});
  }, [subject, body]);

  const loadSample = useCallback(() => {
    setSubject(SAMPLE_SUBJECT);
    setBody(SAMPLE_BODY);
    const r = analyzeEmail(SAMPLE_SUBJECT, SAMPLE_BODY);
    setResult(r);
    setAnalyzed(true);
    setExpanded({});
  }, []);

  const toggleCategory = (key: string) => {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const categories = result ? [
    { key: 'spam', result: result.categories.spam },
    { key: 'personalization', result: result.categories.personalization },
    { key: 'readability', result: result.categories.readability },
    { key: 'subjectLine', result: result.categories.subjectLine },
    { key: 'engagement', result: result.categories.engagement },
  ] : [];

  return (
    <div style={{
      minHeight: '100vh', background: '#020617', color: '#e2e8f0',
      fontFamily: "'Inter', -apple-system, sans-serif",
    }}>
      {/* Header */}
      <header style={{
        borderBottom: '1px solid #1e293b', padding: '16px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24 }}>🎯</span>
          <span style={{ fontWeight: 800, fontSize: 20, letterSpacing: '-0.5px' }}>ColdScore</span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>Free • No signup • 100% client-side</span>
      </header>

      {/* Main Layout */}
      <main style={{
        maxWidth: 1100, margin: '0 auto', padding: '32px 24px',
        display: 'grid', gridTemplateColumns: result ? '1fr 380px' : '1fr',
        gap: 32, alignItems: 'start',
      }}>
        {/* Left: Input */}
        <div>
          <h1 style={{
            fontSize: 32, fontWeight: 800, letterSpacing: '-1px',
            marginBottom: 4, lineHeight: 1.2,
          }}>
            Score your cold email<br />
            <span style={{ color: '#3b82f6' }}>before you hit send</span>
          </h1>
          <p style={{ color: '#94a3b8', fontSize: 15, marginBottom: 24, marginTop: 8 }}>
            Paste your email below. Get an instant quality score with specific fixes.
            {' '}<span style={{ color: '#64748b' }}>Your data never leaves your browser.</span>
          </p>

          {/* Subject line */}
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder='e.g. "quick question about {{company}}"'
              style={{
                width: '100%', padding: '12px 16px', background: '#0f172a',
                border: '1px solid #1e293b', borderRadius: 10, color: '#e2e8f0',
                fontSize: 14, outline: 'none', boxSizing: 'border-box',
                fontFamily: "'Inter', sans-serif",
              }}
              onFocus={e => (e.target.style.borderColor = '#3b82f6')}
              onBlur={e => (e.target.style.borderColor = '#1e293b')}
            />
          </div>

          {/* Body */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
              Email Body
            </label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Paste your cold email here..."
              rows={12}
              style={{
                width: '100%', padding: '14px 16px', background: '#0f172a',
                border: '1px solid #1e293b', borderRadius: 10, color: '#e2e8f0',
                fontSize: 14, lineHeight: 1.6, resize: 'vertical', outline: 'none',
                boxSizing: 'border-box', fontFamily: "'Inter', sans-serif",
              }}
              onFocus={e => (e.target.style.borderColor = '#3b82f6')}
              onBlur={e => (e.target.style.borderColor = '#1e293b')}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={analyze} style={{
              padding: '12px 28px', background: '#3b82f6', color: '#fff',
              fontWeight: 700, fontSize: 15, borderRadius: 10, border: 'none',
              cursor: 'pointer', transition: 'background 0.2s',
              fontFamily: "'Inter', sans-serif",
            }}
              onMouseEnter={e => (e.currentTarget.style.background = '#2563eb')}
              onMouseLeave={e => (e.currentTarget.style.background = '#3b82f6')}
            >
              Analyze Email
            </button>
            <button onClick={loadSample} style={{
              padding: '12px 20px', background: 'transparent', color: '#64748b',
              fontWeight: 600, fontSize: 14, borderRadius: 10,
              border: '1px solid #334155', cursor: 'pointer',
              transition: 'border-color 0.2s, color 0.2s',
              fontFamily: "'Inter', sans-serif",
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#64748b'; e.currentTarget.style.color = '#94a3b8'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#334155'; e.currentTarget.style.color = '#64748b'; }}
            >
              Try Sample Email
            </button>
          </div>

          {analyzed && !result && (
            <p style={{ color: '#f97316', marginTop: 16, fontSize: 14 }}>
              Enter a subject line and/or email body to analyze.
            </p>
          )}
        </div>

        {/* Right: Results */}
        {result && (
          <div style={{
            position: 'sticky', top: 32,
            display: 'flex', flexDirection: 'column', gap: 12,
          }}>
            {/* Score circle */}
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              padding: '24px 20px', background: '#0f172a', borderRadius: 16,
              border: '1px solid #1e293b',
            }}>
              <ScoreCircle score={result.totalScore} grade={result.grade} color={result.gradeColor} />
              <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 12, textAlign: 'center' }}>
                {result.totalScore >= 80 ? 'Great email! Minor tweaks could push it higher.' :
                 result.totalScore >= 60 ? 'Solid foundation. Fix the flagged issues for better results.' :
                 result.totalScore >= 40 ? 'Needs work. Focus on the red categories below.' :
                 'Major issues detected. Rewrite before sending.'}
              </p>
            </div>

            {/* Category bars */}
            {categories.map(({ key, result: r }) => (
              <CategoryBar
                key={key}
                result={r}
                expanded={!!expanded[key]}
                onToggle={() => toggleCategory(key)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        textAlign: 'center', padding: '32px 24px', borderTop: '1px solid #1e293b',
        color: '#475569', fontSize: 13,
      }}>
        Built by <a href="https://github.com/cecilbuilds" target="_blank" rel="noopener"
          style={{ color: '#3b82f6', textDecoration: 'none' }}>Cecil</a>.
        100% client-side. Your emails never leave your browser.
      </footer>
    </div>
  );
}
