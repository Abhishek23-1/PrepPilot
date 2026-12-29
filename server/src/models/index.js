import mongoose from "mongoose";
const { Schema, model } = mongoose;

export const User = model(
  "User",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true },
      password: { type: String, required: true },
    },
    { timestamps: true }
  )
);


export const Doc = model(
  "Doc",
  new Schema(
    {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        index: true,
        required: true,
      },
      title: { type: String, required: true },
      topic: { type: String, required: true, lowercase: true, trim: true },
    fileName: String,
filePath: { type: String },
mimeType: { type: String },

      // New fields
      fileSize: { type: Number, default: 0 },
      fileHash: { type: String },
      status: {
        type: String,
        enum: ["processing", "ready", "failed"],
        default: "processing",
      },

      chunkCount: Number,
    },
    { timestamps: true }
  ).index(
    { userId: 1, fileHash: 1 },
    {
      unique: true,
      partialFilterExpression: { fileHash: { $type: "string" } },
    }
  )
);


export const Chat = model(
  "Chat",
  new Schema(
    {
      userId: { type: Schema.Types.ObjectId, ref: "User", index: true, required: true },
      title: { type: String, default: "New chat" },
      messages: [
        {
          role: { type: String, enum: ["user", "assistant"] },
          content: String,
          sources: [{
  n: Number,
  docId: String,
  title: String,
  page: Number,
  topic: String,
  text: String,
}],
        },
      ],
    },
    { timestamps: true }
  )
);

export const Mastery = model(
  "Mastery",
  new Schema(
    {
      userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      topic: { type: String, required: true, lowercase: true, trim: true },
      attempts: { type: Number, default: 0 },
      correct: { type: Number, default: 0 },
      lastAt: Date,
    },
    { timestamps: true }
  ).index({ userId: 1, topic: 1 }, { unique: true })
);
