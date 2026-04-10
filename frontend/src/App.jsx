/**
 * App.jsx
 *
 * Root component. Manages top-level state and orchestrates the three
 * main UI phases:
 *   1. idle    — show the input form
 *   2. loading — show a spinner while the API call is in-flight
 *   3. done    — show the results card
 *
 * API call flow:
 *   CityForm submits → App posts to /api/analyze → backend proxies to
 *   Claude API → result returned → App hands data to ResultsCard.
 */

import { useState } from "react";
import CityForm from "./components/CityForm";
import ResultsCard from "./components/ResultsCard";
import LoadingSpinner from "./components/LoadingSpinner";

// The backend is proxied through Vite in dev (/api → http://localhost:3001/api)
// and should point to the deployed backend URL in production.
const API_BASE = "/api";

export default function App() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [phase, setPhase]           = useState("idle");     // 'idle' | 'loading' | 'done'
  const [analysis, setAnalysis]     = useState(null);       // Claude's parsed JSON response
  const [apiError, setApiError]     = useState("");         // Error message for the user
  const [lastQuery, setLastQuery]   = useState(null);       // { currentCity, targetCity } for display

  // ── Handlers ───────────────────────────────────────────────────────────────

  /**
   * Called by CityForm when the user submits.
   * Sends a POST to /api/analyze and updates state based on the response.
   *
   * @param {object} formData - { currentCity, targetCity, priorities }
   */
  async function handleAnalyze(formData) {
    setPhase("loading");
    setApiError("");
    setLastQuery({ currentCity: formData.currentCity, targetCity: formData.targetCity });

    try {
      const response = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        // The backend returned a 4xx / 5xx with an error message.
        throw new Error(data.error || "An unexpected error occurred.");
      }

      setAnalysis(data.analysis);
      setPhase("done");

    } catch (err) {
      console.error("API error:", err.message);
      setApiError(err.message || "Could not connect to the server. Is the backend running?");
      setPhase("idle");
    }
  }

  /** Reset to the initial form state. */
  function handleReset() {
    setPhase("idle");
    setAnalysis(null);
    setApiError("");
    setLastQuery(null);
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app-wrapper">

      {/* ── Hero header ──────────────────────────────────────────── */}
      <header className="hero">
        <div className="hero-badge">
          <span aria-hidden="true">🤖</span> AI-Powered
        </div>
        <h1 className="hero-title">
          Should I Move to <span>That City?</span>
        </h1>
        <p className="hero-subtitle">
          Enter your current city, your target city, and what matters most to
          you — and get an AI-powered recommendation in seconds.
        </p>
      </header>

      {/* ── Main content ─────────────────────────────────────────── */}
      <main className="main-content">

        {/* Phase: loading */}
        {phase === "loading" && (
          <LoadingSpinner
            currentCity={lastQuery?.currentCity ?? ""}
            targetCity={lastQuery?.targetCity ?? ""}
          />
        )}

        {/* Phase: idle — show the input form */}
        {phase === "idle" && (
          <>
            <CityForm onSubmit={handleAnalyze} isLoading={false} />

            {/* API-level error displayed below the form */}
            {apiError && (
              <div className="error-banner" role="alert" style={{ marginTop: 16 }}>
                <span aria-hidden="true">⚠️</span>
                {apiError}
              </div>
            )}
          </>
        )}

        {/* Phase: done — show the results */}
        {phase === "done" && analysis && (
          <ResultsCard
            analysis={analysis}
            currentCity={lastQuery.currentCity}
            targetCity={lastQuery.targetCity}
            onReset={handleReset}
          />
        )}
      </main>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer className="footer">
        <p>
          Powered by{" "}
          <a
            href="https://ai.google.dev"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google Gemini
          </a>{" "}
          · Data is for informational purposes only
        </p>
      </footer>

    </div>
  );
}
