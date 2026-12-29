/**
 * Retrieval + faithfulness evaluation against YOUR uploaded notes.
 *   1. Upload your notes through the app, copy your user _id into EVAL_USER_ID.
 *   2. Edit eval/dataset.json: question + keywords a correct passage must contain.
 *   3. npm run eval -- 2 4 8   (compares retrieval k values)
 * Report the numbers in your README / resume.
 */
import "dotenv/config";
import fs from "fs";
import * as z from "zod";
import { connectDB } from "../src/config/db.js";
import { getChatModel } from "../src/config/llm.js";
import { searchNotes } from "../src/services/rag.js";
import mongoose from "mongoose";

const userId = process.env.EVAL_USER_ID;
if (!userId) throw new Error("Set EVAL_USER_ID in .env");

const dataset = JSON.parse(fs.readFileSync(new URL("../eval/dataset.json", import.meta.url)));
const ks = process.argv.slice(2).map(Number).filter(Boolean);
const kValues = ks.length ? ks : [Number(process.env.RETRIEVAL_K) || 5];

const judge = getChatModel({ temperature: 0 }).withStructuredOutput(
  z.object({ faithful: z.boolean().describe("true only if every claim in the answer is supported by the context") })
);
const answerer = getChatModel({ temperature: 0 });

await connectDB();

for (const k of kValues) {
  let hits = 0;
  let faithful = 0;
  for (const item of dataset) {
    const results = await searchNotes(userId, item.question, { k });
    const joined = results.map((r) => r.text.toLowerCase()).join("\n");
    if (item.expected.some((kw) => joined.includes(kw.toLowerCase()))) hits++;

    const context = results.map((r, i) => `[${i + 1}] ${r.text}`).join("\n\n");
    const answer = await answerer.invoke(`Answer using ONLY this context.\n\nCONTEXT:\n${context}\n\nQUESTION: ${item.question}`);
    const verdict = await judge.invoke(
      `CONTEXT:\n${context}\n\nANSWER:\n${answer.content}\n\nIs every claim in the answer supported by the context?`
    );
    if (verdict.faithful) faithful++;
  }
  const n = dataset.length;
  console.log(`k=${k}  retrieval hit rate: ${((hits / n) * 100).toFixed(0)}%   faithfulness: ${((faithful / n) * 100).toFixed(0)}%   (n=${n})`);
}

await mongoose.disconnect();
