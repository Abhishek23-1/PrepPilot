
import { Router } from "express";
import { Chat } from "../models/index.js";

const router = Router();

// Get all chats
router.get("/", async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.userId })
      .select("title updatedAt")
      .sort({ updatedAt: -1 })
      .limit(50);

    res.json({ chats });
  } catch (err) {
    res.status(500).json({ error: "Failed to load chats." });
  }
});

// Get a particular chat
router.get("/:id", async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!chat) {
      return res.status(404).json({ error: "Chat not found." });
    }

    res.json({ chat });
  } catch (err) {
    res.status(500).json({ error: "Failed to load chat." });
  }
});

// Rename a chat
router.patch("/:id", async (req, res) => {
  try {
    const title = req.body.title?.trim();

    if (!title || title.length > 100) {
      return res.status(400).json({
        error: "Title must contain 1 to 100 characters.",
      });
    }

    const chat = await Chat.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.userId,
      },
      { title },
      { new: true, runValidators: true }
    );

    if (!chat) {
      return res.status(404).json({ error: "Chat not found." });
    }

    res.json({ chat });
  } catch (err) {
    res.status(500).json({ error: "Failed to rename chat." });
  }
});

// Delete a chat
router.delete("/:id", async (req, res) => {
  try {
    const result = await Chat.deleteOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!result.deletedCount) {
      return res.status(404).json({ error: "Chat not found." });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete chat." });
  }
});

export default router;
