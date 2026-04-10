/**
 * server.js
 *
 * Express API server that acts as a secure proxy between the React
 * frontend and the Google Gemini API.  Keeping the API key here
 * (server-side) means it is never exposed in browser source code.
 *
 * Routes:
 *   POST /api/analyze   – Accept city + priorities, call Gemini, return JSON
 *   GET  /api/history   – Return the 20 most-recent logged queries
 *   GET  /health        – Simple liveness check
 */

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { logQuery, getRecentQueries } = require("./database");

// ─────────────────────────────────────────────
// Initialisation
// ─────────────────────────────────────────────

const app = express();
const PORT = process.env.PORT || 6000;

// Instantiate the Google Generative AI client using the key from .env.
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ─────────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────────

// In production, serve the built React app as static files from Express.
// Azure (and any other host) only needs to run this one server process.
if (process.env.NODE_ENV === "production") {
  const frontendDist = path.join(__dirname, "../frontend/dist");
  app.use(express.static(frontendDist));
}

// Allow requests from the React dev server (and production origin).
// In production the frontend is served by Express itself so CORS isn't needed,
// but keeping it here doesn't hurt and makes local dev work without changes.
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    methods: ["GET", "POST"],
  })
);

// Parse incoming JSON request bodies.
app.use(express.json());

// ─────────────────────────────────────────────
// Helper: build the Claude prompt
// ─────────────────────────────────────────────

/**
 * Construct a structured prompt that instructs Gemini to return
 * a well-formed JSON object we can parse and display in the UI.
 *
 * @param {string}   currentCity  - Where the user currently lives.
 * @param {string}   targetCity   - City being considered.
 * @param {string[]} priorities   - User-selected lifestyle factors.
 * @returns {string} The full prompt string.
 */
function buildPrompt(currentCity, targetCity, priorities) {
  const priorityList = priorities.join(", ");

  return `You are a knowledgeable relocation advisor helping someone decide whether to move cities.

The user currently lives in: ${currentCity}
They are considering moving to: ${targetCity}
Their top priorities are: ${priorityList}

Analyse this potential move and respond ONLY with a JSON object in the following exact format — no markdown fences, no extra text:

{
  "verdict": "<yes|no|maybe>",
  "score": <integer 0-100 representing overall recommendation strength>,
  "summary": "<2-3 sentence executive summary of the recommendation>",
  "pros": [
    "<specific pro relevant to their priorities>",
    "<specific pro>",
    "<specific pro>",
    "<specific pro>",
    "<specific pro>"
  ],
  "cons": [
    "<specific con relevant to their priorities>",
    "<specific con>",
    "<specific con>",
    "<specific con>",
    "<specific con>"
  ],
  "highlight": "<one standout fact about the target city that is directly relevant to the user's priorities>"
}

Guidelines:
- Base pros/cons specifically on the user's stated priorities.
- "verdict" must be exactly "yes", "no", or "maybe".
- "score" of 70+ means yes, 40-69 means maybe, below 40 means no.
- Be honest and balanced — do not oversell or undersell the move.
- All strings must be plain text (no markdown).`;
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────

/**
 * POST /api/analyze
 *
 * Body: { currentCity: string, targetCity: string, priorities: string[] }
 *
 * Calls the Gemini API, parses the structured JSON response,
 * logs the query to SQLite, and returns the result to the client.
 */
app.post("/api/analyze", async (req, res) => {
  const { currentCity, targetCity, priorities } = req.body;

  // ── Input validation ──────────────────────────────────────────
  if (!currentCity || typeof currentCity !== "string" || !currentCity.trim()) {
    return res.status(400).json({ error: "currentCity is required." });
  }
  if (!targetCity || typeof targetCity !== "string" || !targetCity.trim()) {
    return res.status(400).json({ error: "targetCity is required." });
  }
  if (!Array.isArray(priorities) || priorities.length === 0) {
    return res
      .status(400)
      .json({ error: "At least one priority must be selected." });
  }

  // ── Call Gemini ───────────────────────────────────────────────
  try {
    const prompt = buildPrompt(
      currentCity.trim(),
      targetCity.trim(),
      priorities
    );

    // Get the Gemini 2.5 Flash model (free tier available via Google AI Studio).
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);

    // Extract the text content from Gemini's response.
    // Strip any markdown code fences Gemini may wrap the JSON in.
    const rawText = result.response.text().trim().replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();

    // ── Parse Gemini's JSON ───────────────────────────────────────
    let analysis;
    try {
      analysis = JSON.parse(rawText);
    } catch (parseErr) {
      console.error("Failed to parse Gemini response as JSON:", rawText);
      return res
        .status(502)
        .json({ error: "Received an unexpected response from the AI. Please try again." });
    }

    // ── Validate required fields ──────────────────────────────────
    const required = ["verdict", "score", "summary", "pros", "cons", "highlight"];
    for (const field of required) {
      if (!(field in analysis)) {
        console.error(`Missing field "${field}" in Claude response.`);
        return res
          .status(502)
          .json({ error: "AI response was incomplete. Please try again." });
      }
    }

    // ── Log to database ───────────────────────────────────────────
    const rowId = logQuery(
      currentCity.trim(),
      targetCity.trim(),
      priorities,
      analysis.verdict
    );
    console.log(`Query #${rowId} logged: ${currentCity} → ${targetCity}`);

    // ── Return to client ──────────────────────────────────────────
    return res.json({ success: true, analysis });

  } catch (err) {
    // Surface Gemini API errors with specific messages for common failure modes.
    console.error("Gemini API error:", err.message);

    let userMessage = "Failed to contact the AI service. Please try again.";

    if (err.message?.includes("429") || err.message?.includes("TooManyRequests") || err.message?.includes("quota")) {
      userMessage = "Rate limit reached. The free Gemini tier allows ~15 requests/min — please wait a moment and try again.";
    } else if (err.message?.includes("API_KEY_INVALID") || err.message?.includes("API key not valid")) {
      userMessage = "Invalid API key. Check that GEMINI_API_KEY in your .env file is correct.";
    } else if (err.message?.includes("404") || err.message?.includes("not found")) {
      userMessage = "AI model not found. Check the model name in server.js.";
    }

    return res.status(500).json({ error: userMessage });
  }
});

/**
 * GET /api/history
 *
 * Returns the 20 most recent relocation queries stored in SQLite.
 * Useful for a lightweight admin view or debugging.
 */
app.get("/api/history", (req, res) => {
  try {
    const rows = getRecentQueries(20);
    return res.json({ success: true, queries: rows });
  } catch (err) {
    console.error("Database error:", err.message);
    return res.status(500).json({ error: "Failed to retrieve history." });
  }
});

/**
 * GET /health
 *
 * Simple liveness probe — useful for deployment health checks.
 */
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─────────────────────────────────────────────
// Production catch-all — serve React's index.html
// for any route that isn't an API route, so that
// client-side routing works after a hard refresh.
// ─────────────────────────────────────────────
if (process.env.NODE_ENV === "production") {
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
  });
}

// ─────────────────────────────────────────────
// Start server
// ─────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`✅ Should I Move There? backend running on http://localhost:${PORT}`);
  console.log(`   POST /api/analyze  — Run a city analysis`);
  console.log(`   GET  /api/history  — View recent queries`);
  console.log(`   GET  /health       — Liveness check`);
});
