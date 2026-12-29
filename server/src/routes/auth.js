import { Router } from "express";
import bcrypt from "bcryptjs";
import * as z from "zod";
import { User } from "../models/index.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8, "Use at least 8 characters."),
});

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { name, email, password } = parsed.data;
  if (await User.findOne({ email })) return res.status(409).json({ error: "That email is already registered." });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken(user._id), user: { id: user._id, name, email } });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = email && (await User.findOne({ email: String(email).toLowerCase() }));
  if (!user || !(await bcrypt.compare(password || "", user.password))) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }
  res.json({ token: signToken(user._id), user: { id: user._id, name: user.name, email: user.email } });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select("name email");
  res.json({ user });
});

export default router;
