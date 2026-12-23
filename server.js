import express from "express";
import cors from "cors";

const app = express();
app.use(express.json({ limit: "1mb" }));

// GitHub Pages のオリジンだけを許可（ローカル検証時は適宜追加）
const ALLOWED_ORIGINS = [
  "https://あなたのユーザー名.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500"
];

app.use(cors({
  origin(origin, cb) {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  }
}));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/reading", async (req, res) => {
  try {
    const { prompt } = req.body || {};
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "prompt is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    }

    // 必要に応じて最新の Gemini モデル名に合わせる
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!r.ok) {
      const errText = await r.text();
      return res.status(r.status).json({ error: errText });
    }

    const data = await r.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "";

    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: err.message || "server error" });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Listening on ${port}`));