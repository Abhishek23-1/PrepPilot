import { getVectorStore } from "./vectorStore.js";

/**
 * Retrieve the top-k chunks for ONE user (optionally one topic).
 * `preFilter` fields must be declared as `filter` fields in the Atlas index.
 */
export async function searchNotes(userId, query, { topic, k = Number(process.env.RETRIEVAL_K) || 5 } = {}) {
  const preFilter = { userId: { $eq: String(userId) } };
  if (topic) preFilter.topic = { $eq: topic.toLowerCase().trim() };
  const results = await getVectorStore().similaritySearchWithScore(query, k, { preFilter });
  return results.map(([doc, score]) => ({
  text: doc.pageContent,
  docId: doc.metadata.docId,
  title: doc.metadata.title,
  page: doc.metadata.page,
  topic: doc.metadata.topic,
  score,
}));
}
