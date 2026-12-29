import { createAgent, tool } from "langchain";
import * as z from "zod";
import { AIMessageChunk, HumanMessage, AIMessage } from "@langchain/core/messages";
import { getChatModel } from "../config/llm.js";
import { searchNotes } from "./rag.js";
import { Mastery } from "../models/index.js";

const SYSTEM_PROMPT = `You are PrepPilot, a study mentor for a student preparing for placements and technical interviews.

How to answer:
1. For any question about the student's material, call search_notes first and answer from what it returns.
2. Cite sources inline as [1], [2] using the numbers search_notes gives you. Never invent a citation.
3. If the notes don't cover the question, say so in one sentence, then answer from general knowledge and mark it "(not from your notes)".
4. When the student is stuck on a problem, teach with a hint ladder: give ONE hint at a time (nudge, then approach, then pseudo-code). Do not reveal the full solution or code until they ask for it explicitly.
5. When the student tells you they got something right or wrong on a topic, call log_mastery.
Keep answers short and concrete. Use Markdown.`;

/** Normalise message content (string or content blocks) into plain text. */
export function textOf(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((b) => (typeof b === "string" ? b : b?.type === "text" ? b.text : "")).join("");
  }
  return "";
}

/** Build a per-request agent whose tools are bound to this user. `sources` collects citations. */
export function buildAgent({ userId, sources }) {
  const searchTool = tool(
    async ({ query, topic }) => {
      const hits = await searchNotes(userId, query, { topic });
      if (!hits.length) return "No matching passages found in the student's notes.";
      return hits
        .map((h) => {
          sources.push({
  n: sources.length + 1,
  docId: h.docId,
  title: h.title,
  page: h.page,
  topic: h.topic,
  text: h.text,
});
          return `[${sources.length}] (${h.title}, p.${h.page})\n${h.text}`;
        })
        .join("\n\n");
    },
    {
      name: "search_notes",
      description: "Search the student's uploaded notes. Returns numbered passages to cite.",
      schema: z.object({
        query: z.string().describe("What to look for"),
        topic: z.string().optional().describe("Optional topic tag to restrict the search, e.g. 'dbms'"),
      }),
    }
  );

  const masteryTool = tool(
    async ({ topic, correct }) => {
      await Mastery.findOneAndUpdate(
        { userId, topic: topic.toLowerCase().trim() },
        { $inc: { attempts: 1, correct: correct ? 1 : 0 }, $set: { lastAt: new Date() } },
        { upsert: true }
      );
      return "Logged.";
    },
    {
      name: "log_mastery",
      description: "Record whether the student got a question on a topic right or wrong.",
      schema: z.object({ topic: z.string(), correct: z.boolean() }),
    }
  );

  return createAgent({
    model: getChatModel(),
    tools: [searchTool, masteryTool],
    systemPrompt: SYSTEM_PROMPT,
  });
}

/**
 * Run the agent and call onToken for each streamed piece of the final answer.
 * Returns { answer, sources }.
 */
export async function runAgent({ userId, history, question, onToken }) {
  const sources = [];
  const agent = buildAgent({ userId, sources });

  const messages = [
    ...history.map((m) => (m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content))),
    new HumanMessage(question),
  ];

  let answer = "";
  const stream = await agent.stream({ messages }, { streamMode: "messages" });
  for await (const [chunk] of stream) {
    // Only model output; skip tool results and tool-call fragments.
    if (!(chunk instanceof AIMessageChunk)) continue;
    if (chunk.tool_call_chunks?.length) continue;
    const text = textOf(chunk.content);
    if (!text) continue;
    answer += text;
    onToken(text);
  }
  return { answer, sources };
}
