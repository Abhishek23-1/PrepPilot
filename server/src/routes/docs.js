
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createHash } from "crypto";
import { Doc } from "../models/index.js";
import { ingestFile } from "../services/ingest.js";
import { chunksCollection } from "../services/vectorStore.js";

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.resolve(__dirname, "../../uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`;
      cb(null, uniqueName);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.get("/", async (req, res) => {
  try {
    const docs = await Doc.find({ userId: req.userId })
      .sort({ createdAt: -1 });

    res.json({ docs });
  } catch (err) {
    console.error("Document fetch error:", err);
    res.status(500).json({ error: "Couldn't load documents." });
  }
});

router.post("/", upload.single("file"), async (req, res) => {
  const { file } = req;

  if (!file) {
    return res.status(400).json({
      error: "Choose a PDF, TXT or MD file to upload.",
    });
  }

  const topic = (req.body.topic || "").trim().toLowerCase();

  if (!topic) {
    return res.status(400).json({
      error: "Add a topic tag, e.g. dbms or graphs.",
    });
  }

  const title = (req.body.title || file.originalname).trim();

  // Generate a unique hash from file contents.
  const fileHash = createHash("sha256")
  .update(fs.readFileSync(file.path))
  .digest("hex");
  try {
    // Prevent duplicate uploads by the same user.
    const existingDoc = await Doc.findOne({
      userId: req.userId,
      fileHash,
    });

    if (existingDoc) {
      return res.status(409).json({
        error: "This file has already been uploaded.",
        doc: existingDoc,
      });
    }

    // Create document with processing status.
   const doc = await Doc.create({
  userId: req.userId,
  title,
  topic,
  fileName: file.originalname,
  filePath: file.path,
  mimeType: file.mimetype,
  fileSize: file.size,
  fileHash,
  status: "processing",
  chunkCount: 0,
});

    try {
      const fileBuffer = fs.readFileSync(file.path);

doc.chunkCount = await ingestFile({
  file: {
    ...file,
    buffer: fileBuffer,
  },
  userId: req.userId,
  docId: doc._id,
  title,
  topic,
});

      doc.status = "ready";
      await doc.save();

      return res.status(201).json({ doc });
    } catch (err) {
      console.error("Document processing error:", err);

     if (fs.existsSync(file.path)) {
  fs.unlinkSync(file.path);
}

doc.filePath = undefined;
await doc.save();
      await chunksCollection().deleteMany({
        docId: String(doc._id),
        userId: String(req.userId),
      });
if (doc.filePath && fs.existsSync(doc.filePath)) {
  fs.unlinkSync(doc.filePath);
} 
      return res.status(422).json({
        error: err.message || "Couldn't process that file.",
        doc,
      });
    }
  } catch (err) {
    console.error("Document upload error:", err);

    if (err.code === 11000) {
      return res.status(409).json({
        error: "This file has already been uploaded.",
      });
    }

    return res.status(500).json({
      error: "Document upload failed.",
    });
  }
});
router.get("/:id/file", async (req, res) => {
  try {
    const doc = await Doc.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!doc) {
      return res.status(404).json({ error: "Document not found." });
    }

    if (!doc.filePath || !fs.existsSync(doc.filePath)) {
      return res.status(404).json({
        error: "Original document file not found.",
      });
    }

    res.setHeader(
      "Content-Type",
      doc.mimeType || "application/pdf"
    );
    res.setHeader("Content-Disposition", "inline");

    const stream = fs.createReadStream(doc.filePath);
    stream.on("error", (err) => {
      console.error("PDF stream error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Couldn't open document." });
      } else {
        res.destroy(err);
      }
    });

    stream.pipe(res);
  } catch (err) {
    console.error("Document opening error:", err);
    res.status(500).json({ error: "Couldn't open document." });
  }
});
router.delete("/:id", async (req, res) => {
  try {
    const doc = await Doc.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!doc) {
      return res.status(404).json({
        error: "Document not found.",
      });
    }

    await chunksCollection().deleteMany({
      docId: String(doc._id),
      userId: String(req.userId),
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Document deletion error:", err);
    res.status(500).json({
      error: "Couldn't delete document.",
    });
  }
});

export default router;
