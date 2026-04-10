/**
 * database.js
 *
 * Sets up a lightweight SQLite database using better-sqlite3.
 * Creates the `queries` table if it doesn't already exist, and
 * exposes a single helper — `logQuery` — for inserting new records.
 */

const Database = require("better-sqlite3");
const path = require("path");

// Store the database file in the same directory as this module.
// In production you'd point this at a persistent volume or swap in
// a hosted DB (e.g. Supabase/Postgres), but SQLite is perfect for
// a self-contained local setup.
const DB_PATH = path.join(__dirname, "queries.db");

// Open (or create) the database file.
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance.
db.pragma("journal_mode = WAL");

// Create the table the first time the server boots.
db.exec(`
  CREATE TABLE IF NOT EXISTS queries (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    current_city  TEXT    NOT NULL,
    target_city   TEXT    NOT NULL,
    priorities    TEXT    NOT NULL,  -- JSON array serialised as a string
    verdict       TEXT,              -- 'yes' | 'no' | 'maybe' returned by Claude
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

/**
 * Insert a query record into the database.
 *
 * @param {string}   currentCity  - The city the user is moving from.
 * @param {string}   targetCity   - The city the user is considering moving to.
 * @param {string[]} priorities   - Array of lifestyle priority strings selected by the user.
 * @param {string}   verdict      - The verdict returned by Claude ('yes' | 'no' | 'maybe').
 * @returns {number} The auto-incremented row ID of the new record.
 */
function logQuery(currentCity, targetCity, priorities, verdict) {
  const stmt = db.prepare(`
    INSERT INTO queries (current_city, target_city, priorities, verdict)
    VALUES (?, ?, ?, ?)
  `);

  const result = stmt.run(
    currentCity,
    targetCity,
    JSON.stringify(priorities), // Serialise array to JSON string
    verdict
  );

  return result.lastInsertRowid;
}

/**
 * Retrieve the most recent N queries (useful for an admin view or debugging).
 *
 * @param {number} limit - How many rows to return (default: 20).
 * @returns {object[]} Array of query records.
 */
function getRecentQueries(limit = 20) {
  const stmt = db.prepare(`
    SELECT * FROM queries
    ORDER BY created_at DESC
    LIMIT ?
  `);
  return stmt.all(limit);
}

module.exports = { logQuery, getRecentQueries };
