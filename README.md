# Should I Move There? 🏠

A web app that helps you decide whether to move to a new city — powered by Google Gemini AI.

---

## The Problem

I built this because moving cities is genuinely hard to reason about. Most people do it based on vibes — a visit, a Reddit thread, a friend who swears by the place. But what actually matters varies a lot from person to person. Someone prioritising cost of living is making a totally different calculation than someone who cares most about nightlife or healthcare access.

There are plenty of city comparison sites out there, but none of them ask you what you actually care about before giving you a wall of statistics. I wanted something that took your priorities into account and gave you a direct answer: should you make this move, or not?

That's what **Should I Move There?** does. You put in your current city, the city you're considering, and check off the things that matter most to you. The app runs that through an AI and gives you a structured breakdown — pros, cons, a match score, and a clear verdict.

---

## How It Works

The app has two main parts: a React frontend and a Node.js/Express backend.

### User Flow

1. You enter your **current city** and **target city**, then select your **lifestyle priorities** from a set of options like cost of living, weather, job market, nightlife, safety, and more.
2. When you hit Analyse, the frontend sends your input to the backend via a `POST /api/analyze` request.
3. The backend builds a structured prompt and sends it to the **Google Gemini API** (`gemini-2.5-flash`). The prompt instructs Gemini to return a JSON object containing a verdict (yes/no/maybe), a score out of 100, a short summary, five pros, five cons, and one standout fact about the target city.
4. The backend validates the response and logs the query — current city, target city, priorities, verdict, and timestamp — to a local **SQLite database**.
5. The result gets sent back to the frontend, which renders it as a colour-coded results card.

### Why a Backend?

I could have called the Gemini API directly from the browser, but that would expose the API key in the client-side code. Instead, the Express server acts as a proxy — the frontend only ever talks to `localhost:6000`, and the API key stays on the server where it belongs.

### Database

Every query gets saved to a SQLite database (`backend/queries.db`) using `better-sqlite3`. It's lightweight, requires no setup, and persists between server restarts. The `GET /api/history` endpoint lets you pull up the 20 most recent queries if you want to review them.

---

## Tech Stack

| Layer    | Technology                                  |
|----------|---------------------------------------------|
| Frontend | React 18, Vite, custom CSS                  |
| Backend  | Node.js, Express                            |
| AI       | Google Gemini API (`@google/generative-ai`) |
| Database | SQLite via `better-sqlite3`                 |

I wrote all the CSS from scratch — no Bootstrap, no Tailwind. The design uses CSS custom properties for a consistent colour system, with Space Grotesk for headings and Inter for body text.

---

## Running Locally

### What you need

- **Node.js** v18 or later
- A free **Gemini API key** from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- `npm` (comes with Node)

### Setup

**1. Clone the repo**

```bash
git clone https://github.com/your-username/should-i-move-there.git
cd should-i-move-there
```

**2. Set up the backend**

```bash
cd backend
cp .env.example .env
```

Open `.env` and add your Gemini key:

```
GEMINI_API_KEY=your_key_here
PORT=6000
CLIENT_ORIGIN=http://localhost:5173
```

**3. Install and start the backend**

```bash
npm install
npm run dev
```

You should see:
```
✅ Should I Move There? backend running on http://localhost:6000
```

**4. Install and start the frontend** (new terminal tab)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

The Vite dev server proxies `/api/*` requests to the backend on port 6000, so everything works without any extra CORS configuration.

---

## Project Structure

```
should-i-move-there/
├── backend/
│   ├── server.js          # Express server, API routes, Gemini integration
│   ├── database.js        # SQLite setup and helper functions
│   ├── list-models.js     # Utility script to list available Gemini models
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── vite.config.js     # Dev server config with /api proxy
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx        # State management and API call logic
│       ├── index.css      # Custom design system
│       └── components/
│           ├── CityForm.jsx       # City inputs and priority pill selector
│           ├── ResultsCard.jsx    # Analysis results display
│           └── LoadingSpinner.jsx
├── .gitignore
└── README.md
```

---

## API Endpoints

| Method | Endpoint        | Description                                                          |
|--------|----------------|----------------------------------------------------------------------|
| `POST` | `/api/analyze` | Runs a city analysis. Body: `{ currentCity, targetCity, priorities }` |
| `GET`  | `/api/history` | Returns the 20 most recent logged queries.                           |
| `GET`  | `/health`      | Basic liveness check.                                                |

---

## Design Decisions

A few things I thought about while building this:

- **Structured prompting** — instead of asking Gemini for free-form text, the prompt specifies an exact JSON schema. This makes the response predictable and easy to render without any parsing guesswork. The backend also strips markdown code fences in case Gemini wraps the JSON anyway.
- **Priority-driven analysis** — the selected priorities are passed directly into the prompt so Gemini tailors its pros and cons to what actually matters to that specific user, not generic city facts.
- **Error transparency** — the backend catches different Gemini error types (rate limits, invalid key, model not found) and returns specific messages so you know exactly what went wrong.

---

## Deployment

To deploy, run `npm run build` inside `/frontend` and serve the `dist/` folder statically. The backend can be hosted on any Node-compatible platform (Railway, Render, Fly.io). Just make sure to set `CLIENT_ORIGIN` to your production frontend URL to keep CORS scoped correctly.

---

*Powered by [Google Gemini](https://ai.google.dev) · Data is for informational purposes only.*
