import pdf from "pdf-parse/lib/pdf-parse.js";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { getVectorStore } from "./vectorStore.js";

/** Turn an uploaded file into page-aware Documents. */
async function parseFile(file) {
  const isPdf = file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return [new Document({ pageContent: file.buffer.toString("utf8"), metadata: { page: 1 } })];
  }
  const pages = [];
  await pdf(file.buffer, {
    pagerender: async (pageData) => {
      const content = await pageData.getTextContent();
      const text = content.items.map((i) => i.str).join(" ");
      pages.push(text);
      return text;
    },
  });
  return pages
    .map((text, i) => new Document({ pageContent: text, metadata: { page: i + 1 } }))
    .filter((d) => d.pageContent.trim().length > 0);
}

/**
 * Parse -> chunk -> embed -> store. Every chunk carries userId so retrieval
 * can be isolated per user with an Atlas preFilter.
 */
export async function ingestFile({ file, userId, docId, title, topic }) {
  const pages = await parseFile(file);
  if (!pages.length) throw new Error("No readable text found in this file.");

  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 150 });
  const chunks = await splitter.splitDocuments(pages);

  const docs = chunks.map(
    (c, i) =>
      new Document({
        pageContent: c.pageContent,
        metadata: { userId: String(userId), docId: String(docId), title, topic, page: c.metadata.page, chunkIndex: i },
      })
  );

  const store = getVectorStore();
  const BATCH = 50; // stay under embedding API rate limits
  for (let i = 0; i < docs.length; i += BATCH) {
    await store.addDocuments(docs.slice(i, i + BATCH));
  }
  return docs.length;
}
