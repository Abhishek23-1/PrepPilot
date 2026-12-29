import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { connectDB } from "./config/db.js";
import { requireAuth } from "./middleware/auth.js";
import authRoutes from "./routes/auth.js";
import docRoutes from "./routes/docs.js";
import chatRoutes from "./routes/chats.js";
import studyRoutes from "./routes/study.js";
import { attachSocket } from "./socket.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }), authRoutes);
app.use("/api/docs", requireAuth, docRoutes);
app.use("/api/chats", requireAuth, chatRoutes);
app.use("/api/study", requireAuth, studyRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error. Try again." });
});

const server = http.createServer(app);
attachSocket(server);

const port = process.env.PORT || 5000;
connectDB()
  .then(() => server.listen(port, () => console.log(`PrepPilot API on :${port}`)))
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
