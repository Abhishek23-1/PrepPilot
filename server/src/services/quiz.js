import * as z from "zod";
import { getChatModel } from "../config/llm.js";
import { searchNotes } from "./rag.js";

const QuizSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).length(4),
      answerIndex: z.number().int().min(0).max(3),
      explanation: z.string(),
    })
  ),
});

/** Generate MCQs grounded in the user's own notes for a topic. */
export async function generateQuiz(userId, topic, count = 5) {
  const hits = await searchNotes(userId, topic, { topic, k: 8 });
  if (!hits.length) return null;

  const context = hits.map((h, i) => `(${i + 1}) ${h.text}`).join("\n\n");
  const model = getChatModel({ temperature: 0.4 }).withStructuredOutput(QuizSchema);
  const result = await model.invoke(
    `Write ${count} multiple-choice questions that test understanding of the notes below.
Rules: exactly 4 options; one correct answer; use only facts present in the notes; a one-sentence explanation per question.

NOTES:
${context}`
  );
  return result.questions;
}
