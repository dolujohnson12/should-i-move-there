/**
 * ResultsCard.jsx
 *
 * Displays the structured analysis returned by Claude. Shows:
 *   - A coloured verdict banner (yes / no / maybe) with a score gauge
 *   - An executive summary
 *   - A highlight callout (standout city fact)
 *   - Side-by-side pros and cons lists
 *   - An "Analyse another move" reset button
 */

// Map each verdict to a human-readable label and emoji.
const VERDICT_META = {
  yes:   { emoji: "✅", label: "Yes, make the move!",      color: "yes" },
  no:    { emoji: "❌", label: "Not recommended",          color: "no"  },
  maybe: { emoji: "🤔", label: "It depends…",              color: "maybe" },
};

/**
 * @param {object}   props
 * @param {object}   props.analysis     - The parsed response object from the API.
 * @param {string}   props.currentCity  - For display in the banner subtitle.
 * @param {string}   props.targetCity   - For display in the banner subtitle.
 * @param {function} props.onReset      - Callback to clear results and show the form again.
 */
export default function ResultsCard({ analysis, currentCity, targetCity, onReset }) {
  const { verdict, score, summary, pros, cons, highlight } = analysis;

  // Fall back gracefully if Claude returns an unexpected verdict string.
  const meta = VERDICT_META[verdict] ?? VERDICT_META.maybe;

  return (
    <div className="results-wrapper" role="region" aria-label="Relocation analysis results">

      {/* ── Verdict banner ──────────────────────────────────────── */}
      <div className={`verdict-banner ${meta.color}`}>
        <div className="verdict-left">
          <span className="verdict-emoji" aria-hidden="true">{meta.emoji}</span>
          <div className="verdict-meta">
            <span className="verdict-tag">AI Verdict</span>
            <span className="verdict-label">{meta.label}</span>
            <span className="verdict-cities">
              {currentCity} → {targetCity}
            </span>
          </div>
        </div>

        {/* Score gauge */}
        <div className="score-gauge" aria-label={`Score: ${score} out of 100`}>
          <div className="score-circle">
            <span className="score-number">{score}</span>
            <span className="score-label">/ 100</span>
          </div>
        </div>
      </div>

      {/* ── Results body ────────────────────────────────────────── */}
      <div className="results-body">

        {/* Summary */}
        <p className="summary-text">{summary}</p>

        {/* Highlight callout */}
        <div className="highlight-box">
          <span className="highlight-icon" aria-hidden="true">💡</span>
          <p className="highlight-text">{highlight}</p>
        </div>

        {/* Pros & Cons */}
        <div className="pros-cons-grid">

          {/* Pros column */}
          <div className="pros-cons-col pros-col">
            <h3>
              <span aria-hidden="true">✅</span> Pros
            </h3>
            <ul className="pros-cons-list">
              {pros.map((pro, i) => (
                <li key={i} className="pros-cons-item">
                  <span className="item-dot" aria-hidden="true" />
                  {pro}
                </li>
              ))}
            </ul>
          </div>

          {/* Cons column */}
          <div className="pros-cons-col cons-col">
            <h3>
              <span aria-hidden="true">⚠️</span> Cons
            </h3>
            <ul className="pros-cons-list">
              {cons.map((con, i) => (
                <li key={i} className="pros-cons-item">
                  <span className="item-dot" aria-hidden="true" />
                  {con}
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Reset button */}
        <button className="reset-btn" onClick={onReset} type="button">
          ← Analyse another move
        </button>
      </div>
    </div>
  );
}
