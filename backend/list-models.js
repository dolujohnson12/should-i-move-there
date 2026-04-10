/**
 * list-models.js
 * Quick diagnostic — run with: node list-models.js
 * Lists all Gemini models available to your API key that support generateContent.
 */
require("dotenv").config();

const https = require("https");

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("❌ GEMINI_API_KEY not set in .env");
  process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

https.get(url, (res) => {
  let data = "";
  res.on("data", (chunk) => (data += chunk));
  res.on("end", () => {
    const json = JSON.parse(data);
    if (!json.models) {
      console.error("Unexpected response:", json);
      return;
    }
    const supported = json.models.filter((m) =>
      m.supportedGenerationMethods?.includes("generateContent")
    );
    console.log("\n✅ Models available for generateContent:\n");
    supported.forEach((m) => console.log(" •", m.name.replace("models/", "")));
  });
});
