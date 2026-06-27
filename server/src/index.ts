import express from "express";
import cors from "cors";
import settingsRouter from "./routes/settings.js";
import analyzeRouter from "./routes/analyze.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
//app.use(cors({ origin: "http://localhost:5173" }));
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Routes
app.use("/api/settings", settingsRouter);
app.use("/api/analyze", analyzeRouter);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 Bug Report Enhancer server running on http://localhost:${PORT}`);
});
