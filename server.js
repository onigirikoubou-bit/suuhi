import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;

const ALLOWED_ORIGINS = [
  "https://onigirikoubou-bit.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500"
];

app.use(cors({
  origin(origin, cb) {
    // curl やサーバー間通信など Origin ヘッダーが無いケースは許可
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error("Not allowed by CORS"));
  }
}));

// JSON リクエストボディを受け取る（CORS の後に置く）
app.use(express.json({ limit: "1mb" }));

// Render の生存確認用
app.get("/health", (req, res) => {
  res.json({ ok: true });
});

// AI鑑定エンドポイント
app.post("/api/reading", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY_2;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
    }

    const { prompt, promptTone, numerology } = req.body || {};
    const finalPrompt =
      typeof prompt === "string" && prompt.trim()
        ? prompt.trim()
        : buildFallbackPrompt({ promptTone, numerology });

    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: finalPrompt }]
          }
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Gemini API error"
      });
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("")
        .trim() || "";

    return res.json({ reading: text, text });
  } catch (err) {
    console.error("POST /api/reading error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

function buildFallbackPrompt({ promptTone, numerology }) {
  const toneText = promptTone ? `トーン: ${promptTone}\n` : "";
  const dataText = numerology ? `数秘データ: ${JSON.stringify(numerology)}\n` : "";
  return `${toneText}${dataText}数秘術の観点から簡潔で分かりやすい鑑定文を作成してください。`;
}

app.listen(PORT, () => {
  console.log(`Numerology API server listening on port ${PORT}`);
});