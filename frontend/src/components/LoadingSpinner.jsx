/**
 * LoadingSpinner.jsx
 *
 * Displayed while the API request is in-flight. Shows a spinning
 * ring animation, a heading, and a reassuring sub-copy line.
 */

/**
 * @param {object} props
 * @param {string} props.currentCity  - City the user is moving from (for copy).
 * @param {string} props.targetCity   - City being considered (for copy).
 */
export default function LoadingSpinner({ currentCity, targetCity }) {
  return (
    <div className="loading-container">
      <div className="spinner-ring" aria-hidden="true" />
      <p className="loading-text">Analysing the move…</p>
      <p className="loading-sub">
        Comparing {currentCity} → {targetCity} with AI
      </p>
    </div>
  );
}
