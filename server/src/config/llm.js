import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatAnthropic } from "@langchain/anthropic";

/** Chat model, chosen by env so the app isn't tied to one vendor. */
export function getChatModel({ temperature = 0.2 } = {}) {
  const provider = process.env.LLM_PROVIDER || "google";
  const model = process.env.LLM_MODEL;
  switch (provider) {
    case "openai":
      return new ChatOpenAI({ model: model || "gpt-4o-mini", temperature });
    case "anthropic":
      return new ChatAnthropic({ model, temperature });
    case "google":
    default:
     return new ChatGoogleGenerativeAI({ model: model || "gemini-3.5-flash-lite", temperature });
  }
}

export function getEmbeddings() {
  const provider = process.env.EMBEDDING_PROVIDER || "google";
  const model = process.env.EMBEDDING_MODEL;
  if (provider === "openai") {
    return new OpenAIEmbeddings({ model: model || "text-embedding-3-small" });
  }
  return new GoogleGenerativeAIEmbeddings({ model: model || "gemini-embedding-001" });
}
