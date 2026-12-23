import cors from "cors";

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