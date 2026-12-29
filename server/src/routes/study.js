import { Router } from "express";
import { Mastery } from "../models/index.js";
import { generateQuiz } from "../services/quiz.js";

const router = Router();

router.post("/quiz", async (req, res) => {
  const topic = String(req.body.topic || "").toLowerCase().trim();
  if (!topic) return res.status(400).json({ error: "Pick a topic." });
  const questions = await generateQuiz(req.userId, topic, Math.min(Number(req.body.count) || 5, 10));
  if (!questions) return res.status(404).json({ error: `No notes found for "${topic}". Upload some in Library first.` });
  res.json({ questions });
});

router.post("/mastery", async (req, res) => {
  const topic = String(req.body.topic || "").toLowerCase().trim();
  if (!topic) return res.status(400).json({ error: "Topic is required." });
  await Mastery.findOneAndUpdate(
    { userId: req.userId, topic },
    { $inc: { attempts: 1, correct: req.body.correct ? 1 : 0 }, $set: { lastAt: new Date() } },
    { upsert: true }
  );
  res.json({ ok: true });
});

router.get("/mastery", async (req, res) => {
  const rows = await Mastery.find({ userId: req.userId });
  const topics = rows
    .map((r) => ({ topic: r.topic, attempts: r.attempts, correct: r.correct, accuracy: r.attempts ? Math.round((r.correct / r.attempts) * 100) : 0 }))
    .sort((a, b) => a.accuracy - b.accuracy);
  res.json({ topics, reviseNext: topics.filter((t) => t.accuracy < 70).slice(0, 3) });
});

export default router;
