# PrepPilot

An AI study mentor that answers from **your own notes**. Upload PDFs, ask questions, get cited answers streamed live, take quizzes generated from your material, and see which topics to revise.

**Stack:** React 19 · Tailwind 4 · Node/Express 5 · MongoDB Atlas (data + Vector Search) · LangChain.js · Socket.IO

## Features
- **RAG over personal notes**: PDF/TXT/MD ingestion, page-aware chunking, embeddings in Atlas Vector Search
- **Per-user isolation**: every chunk carries `userId`; retrieval uses an Atlas `preFilter`
- **Tool-calling agent** (LangChain `createAgent`): `search_notes` (cited retrieval) and `log_mastery`
- **Hint ladder**: the mentor gives one hint at a time and withholds full solutions until asked
- **Streaming answers** over Socket.IO with click-to-open source passages
- **Quizzes** generated from your notes with structured output (Zod); results feed a mastery dashboard
- **Eval script**: retrieval hit rate and LLM-judged faithfulness across different `k` values
- JWT auth, REST + socket rate limiting, provider-agnostic models (Google / OpenAI / Anthropic)

## Architecture
```mermaid
flowchart LR
  UI[React client] -- REST --> API[Express API]
  UI <-- Socket.IO tokens --> API
  API --> Agent[LangChain agent]
  Agent -->|search_notes| Retriever[Atlas Vector Search + userId preFilter]
  Agent -->|log_mastery| DB[(MongoDB)]
  API -->|upload| Ingest[Parse > chunk > embed]
  Ingest --> Retriever
```

## Setup
1. `npm run install:all`
2. `cp server/.env.example server/.env` and fill in `MONGODB_URI`, `JWT_SECRET`, and the API key for your chosen provider.
3. **Create the Atlas Vector Search index** (Atlas UI → your cluster → Search → Create Search Index → *Vector Search* → JSON editor) on database `preppilot`, collection `chunks`, index name `vector_index`:
```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 3072, "similarity": "cosine" },
    { "type": "filter", "path": "userId" },
    { "type": "filter", "path": "docId" },
    { "type": "filter", "path": "topic" }
  ]
}
```
   `numDimensions` must match your embedding model (3072 for `gemini-embedding-001`, 1536 for OpenAI `text-embedding-3-small`). Create the `chunks` collection first if Atlas asks for it. If you switch embedding model, re-create the index and re-upload notes.
4. `npm run dev` → client on http://localhost:5173, API on :5000.

## Evaluate retrieval
Upload notes, put your user `_id` in `EVAL_USER_ID`, edit `server/eval/dataset.json`, then:
```
npm run eval --prefix server -- 2 4 8
```
Prints hit rate and faithfulness per `k`. Put the numbers in your resume bullet.

## Ideas to extend
Re-ranking, hybrid (keyword + vector) search, DSA problem-link ingestion, spaced-repetition scheduling, Docker + CI, deploy on Render + Atlas.
---

## 📸 Project Screenshots

### Dashboard
<img width="1895" height="902" alt="image" src="https://github.com/user-attachments/assets/6b5c4a05-c4bd-4c23-881a-3a2c7386af85" />


### AI Chat with RAG
<img width="1892" height="902" alt="image" src="https://github.com/user-attachments/assets/be77aca7-188e-48a2-a221-d526ddcfb0bc" />


### Document Library
<img width="1905" height="907" alt="image" src="https://github.com/user-attachments/assets/70de76ff-c96d-4241-94d5-747a337c0403" />


### AI Quiz
<img width="1891" height="910" alt="image" src="https://github.com/user-attachments/assets/0361e997-f757-46e1-b93a-5cc56bf85f7d" />


### Learning Progress
<img width="1912" height="907" alt="image" src="https://github.com/user-attachments/assets/9f243645-16b4-44cf-ba82-5df79be3a460" />

