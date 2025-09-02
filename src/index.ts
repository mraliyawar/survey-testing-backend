import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";

import companies from "./routes/companies";
import surveys from "./routes/surveys";
import questions from "./routes/questions";
import options from "./routes/options";
import pub from "./routes/public";
import results from "./routes/results";
import stats from "./routes/stats";

dotenv.config();

const app = express();

/**
 * Body size limits
 * Use env var JSON_LIMIT to override (e.g. "15mb").
 * Default: 10mb (enough for a few base64 images).
 */
const JSON_LIMIT = process.env.JSON_LIMIT || "10mb";
app.use(express.json({ limit: JSON_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: JSON_LIMIT }));

/**
 * CORS
 * Supports a single origin or comma-separated list in CORS_ORIGIN
 * e.g. CORS_ORIGIN=http://localhost:3000,https://yourdomain.com
 */
const ORIGIN_RAW = process.env.CORS_ORIGIN || "http://localhost:3000";
const ORIGINS = ORIGIN_RAW.split(",").map((s) => s.trim());
app.use(
  cors({
    origin: ORIGINS.length > 1 ? ORIGINS : ORIGINS[0],
    credentials: false,
  })
);

// Healthcheck
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// Routes
app.use("/api/companies", companies);
app.use("/api/surveys", surveys);
app.use("/api/questions", questions);
app.use("/api/options", options);
app.use("/api/public", pub);
app.use("/api/results", results);
app.use("/api/stats", stats);

// 404 (after all routes)
app.use((req, res, _next) => {
  res.status(404).json({ error: "Not found", path: req.originalUrl });
});

// Error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: err.message || "Server error" });
});

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/launchalot";
const PORT = Number(process.env.PORT) || 4000;

// Optional: keep Mongoose strict query mode
mongoose.set("strictQuery", true);

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("Mongo connected");
    app.listen(PORT, () => {
      console.log(`API listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Mongo connection error:", err);
    process.exit(1);
  });
