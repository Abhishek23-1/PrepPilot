import mongoose from "mongoose";
import { MongoDBAtlasVectorSearch } from "@langchain/mongodb";
import { getEmbeddings } from "../config/llm.js";

let store;

/** Chunks live in the `chunks` collection; metadata (userId, docId, topic...) is stored top-level. */
export function getVectorStore() {
  if (!store) {
    store = new MongoDBAtlasVectorSearch(getEmbeddings(), {
      collection: mongoose.connection.db.collection("chunks"),
      indexName: process.env.VECTOR_INDEX || "vector_index",
      textKey: "text",
      embeddingKey: "embedding",
    });
  }
  return store;
}

export function chunksCollection() {
  return mongoose.connection.db.collection("chunks");
}
