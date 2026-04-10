/**
 * CityForm.jsx
 *
 * The main input form. Collects:
 *   1. Current city (text input)
 *   2. Target city  (text input)
 *   3. Lifestyle priorities (multi-select pill buttons)
 *
 * Calls `onSubmit` with { currentCity, targetCity, priorities }
 * when the user clicks the Analyze button.
 */

import { useState } from "react";

// ── Priority options ───────────────────────────────────────────────────────────
// Each entry has a machine-readable `id` (passed to the API), a display `label`,
// and an emoji `icon` for the pill UI.
const PRIORITY_OPTIONS = [
  { id: "cost of living",  label: "Cost of Living",  icon: "💰" },
  { id: "weather",         label: "Weather",         icon: "☀️" },
  { id: "job market",      label: "Job Market",      icon: "💼" },
  { id: "community",       label: "Community",       icon: "🤝" },
  { id: "nightlife",       label: "Nightlife",       icon: "🎉" },
  { id: "safety",          label: "Safety",          icon: "🛡️" },
  { id: "outdoor activities", label: "Outdoors",     icon: "🏔️" },
  { id: "public transit",  label: "Public Transit",  icon: "🚇" },
  { id: "food & dining",   label: "Food & Dining",   icon: "🍜" },
  { id: "education",       label: "Education",       icon: "🎓" },
  { id: "healthcare",      label: "Healthcare",      icon: "🏥" },
  { id: "diversity & culture", label: "Culture",     icon: "🎭" },
];

// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {object}   props
 * @param {function} props.onSubmit   - Called with form data on valid submission.
 * @param {boolean}  props.isLoading  - Disables the form while a request is pending.
 */
export default function CityForm({ onSubmit, isLoading }) {
  const [currentCity, setCurrentCity]       = useState("");
  const [targetCity, setTargetCity]         = useState("");
  const [selectedPriorities, setSelectedPriorities] = useState([]);
  const [validationError, setValidationError] = useState("");

  // Toggle a priority in/out of the selected set.
  function togglePriority(priorityId) {
    setSelectedPriorities((prev) =>
      prev.includes(priorityId)
        ? prev.filter((p) => p !== priorityId)
        : [...prev, priorityId]
    );
  }

  // Handle form submission with basic client-side validation.
  function handleSubmit(e) {
    e.preventDefault();
    setValidationError("");

    if (!currentCity.trim()) {
      setValidationError("Please enter your current city.");
      return;
    }
    if (!targetCity.trim()) {
      setValidationError("Please enter the city you're considering.");
      return;
    }
    if (selectedPriorities.length === 0) {
      setValidationError("Please select at least one lifestyle priority.");
      return;
    }

    onSubmit({
      currentCity: currentCity.trim(),
      targetCity: targetCity.trim(),
      priorities: selectedPriorities,
    });
  }

  return (
    <div className="card">
      <p className="section-label">Step 1 of 1</p>
      <h2 className="form-title">Where are you thinking of moving?</h2>
      <p className="form-subtitle">
        Enter both cities and choose what matters most to you — the AI will do the rest.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        {/* ── City inputs ─────────────────────────────────── */}
        <div className="city-row">
          <div className="input-group">
            <label className="input-label" htmlFor="current-city">
              Current City
            </label>
            <input
              id="current-city"
              type="text"
              className="text-input"
              placeholder="e.g. Chicago, IL"
              value={currentCity}
              onChange={(e) => setCurrentCity(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
              spellCheck="false"
            />
          </div>

          <div className="arrow-divider" aria-hidden="true">→</div>

          <div className="input-group">
            <label className="input-label" htmlFor="target-city">
              Target City
            </label>
            <input
              id="target-city"
              type="text"
              className="text-input"
              placeholder="e.g. Austin, TX"
              value={targetCity}
              onChange={(e) => setTargetCity(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
              spellCheck="false"
            />
          </div>
        </div>

        {/* ── Priority pills ──────────────────────────────── */}
        <span className="priorities-label">
          What matters most to you? (select all that apply)
        </span>
        <div className="priorities-grid" role="group" aria-label="Lifestyle priorities">
          {PRIORITY_OPTIONS.map((opt) => {
            const isSelected = selectedPriorities.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                className={`priority-pill${isSelected ? " selected" : ""}`}
                onClick={() => togglePriority(opt.id)}
                disabled={isLoading}
                aria-pressed={isSelected}
              >
                <span className="pill-icon" aria-hidden="true">{opt.icon}</span>
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* ── Validation error ────────────────────────────── */}
        {validationError && (
          <div className="error-banner" role="alert">
            <span aria-hidden="true">⚠️</span>
            {validationError}
          </div>
        )}

        {/* ── Submit ──────────────────────────────────────── */}
        <button
          type="submit"
          className="submit-btn"
          disabled={isLoading}
          style={{ marginTop: validationError ? "16px" : "0" }}
        >
          {isLoading ? (
            <>
              <span className="spinner-ring" style={{ width: 18, height: 18, borderWidth: 2 }} />
              Analysing…
            </>
          ) : (
            <>
              ✨ Analyse This Move
            </>
          )}
        </button>
      </form>
    </div>
  );
}
