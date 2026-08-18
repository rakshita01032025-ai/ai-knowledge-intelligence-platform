# AI Knowledge Intelligence Platform

A backend platform over 9,500 protein records that answers natural-language questions using Retrieval-Augmented Generation (RAG). User questions are embedded, matched against protein records with **pgvector** cosine similarity, and the retrieved evidence is passed to an LLM to produce a grounded answer with supporting records.

## Architecture

```
Client
  │  JWT (bcrypt-hashed credentials)
  ▼
Express API  ──►  helmet / CORS / rate limit / validation / central error handler
  │
  ├── Auth ─────────────► users table
  ├── Proteins ─────────► proteins table (full-text + ILIKE search)
  ├── Sequence analyze ─► pure computation (no DB)
  ├── Reports ──────────► reports table (saved Q&A with evidence)
  └── AI query (RAG):
        question ─► embedding ─► pgvector HNSW cosine search (protein_embeddings)
                 ─► top-K records ─► prompt context ─► LLM ─► answer + evidence + latencyMs
```

**Layers:** `routes → controllers → services → repositories → PostgreSQL`

## Features

- JWT auth with bcrypt password hashing
- 9,500-record protein database (name, organism, gene, sequence, function, source)
- RAG pipeline: embedding → pgvector similarity → context assembly → LLM answer
- Pluggable LLM (Anthropic / OpenAI / offline mock fallback — no API key required to run)
- Pluggable embeddings (OpenAI / deterministic local feature-hashing embedder)
- Protein sequence analysis (length, amino-acid frequencies, approximate molecular weight, validation)
- Saved reports per user
- helmet, CORS, rate limiting, request validation, centralized error handling
- Jest + Supertest tests; latency benchmark script

## Data note

The bundled seed script generates **synthetic demo records** (deterministically, from real protein family names, organisms, and function descriptions). Every record's `source` field is labeled as generated. To use real data (e.g., a UniProt export), load it into the `proteins` table and re-embed.

## Setup

Requirements: Node 18+, PostgreSQL 14+ with the [pgvector](https://github.com/pgvector/pgvector) extension.

```bash
# 1. Database
createdb ai_knowledge
psql -d ai_knowledge -c 'CREATE EXTENSION vector;'

# 2. App
cp .env.example .env        # edit DATABASE_URL / JWT_SECRET
npm install
npm run migrate             # creates tables + indexes
npm run seed                # seeds 9,500 records + embeddings (~1 min)

# 3. Run
npm start                   # http://localhost:3000
npm test                    # test suite (needs seeded DB)
npm run benchmark           # measures real RAG latency against a running server
```

## Environment variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | local dev URL |
| `JWT_SECRET` | Secret for signing JWTs | — (set your own) |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `LLM_PROVIDER` | `anthropic` \| `openai` \| `mock` | `mock` |
| `ANTHROPIC_API_KEY` | Used when `LLM_PROVIDER=anthropic` | — |
| `OPENAI_API_KEY` | Used for OpenAI LLM and/or embeddings | — |
| `LLM_MODEL` | Model name for the chosen provider | `claude-sonnet-4-6` |
| `EMBEDDING_PROVIDER` | `openai` \| `local` | `local` |
| `EMBEDDING_DIM` | Embedding dimension (must match schema: 384) | `384` |

Without any API key the platform is fully functional: retrieval runs on a deterministic local embedder and the LLM step falls back to a clearly-labeled mock answer composed from the retrieved records.

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register (email, password, name?) |
| POST | `/api/auth/login` | — | Login → JWT |
| GET | `/api/proteins` | — | Paginated list (`page`, `limit`, `organism`, `gene`) |
| GET | `/api/proteins/:id` | — | Full record incl. sequence |
| POST | `/api/proteins/search` | — | Full-text search (`query`, `limit?`) |
| POST | `/api/ai/query` | JWT | RAG question answering (`question`, `topK?`) |
| POST | `/api/sequence/analyze` | — | Sequence stats (`sequence`) |
| POST | `/api/reports` | JWT | Save a report (`question`, `title?`, `answer?` — runs RAG if no answer given) |
| GET | `/api/reports/:id` | JWT | Fetch own report |

## How RAG works here

1. `POST /api/ai/query` receives a question.
2. The question is embedded (`embeddingService` — OpenAI or local hashing embedder).
3. `pgvector` cosine similarity search over `protein_embeddings` (HNSW index) returns the top-K proteins.
4. Retrieved records are formatted into a numbered context block.
5. Context + question go to the LLM (`llmService` — Anthropic, OpenAI, or mock fallback).
6. Response returns the answer, the evidence records with similarity scores, and the measured pipeline latency.

## Sample request/response

```bash
curl -X POST http://localhost:3000/api/ai/query \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"question": "Which proteins are involved in oxygen transport?"}'
```

```json
{
  "answer": "Based on the retrieved records, the most relevant proteins ... [1] Hemoglobin subunit ...",
  "evidence": [
    {
      "id": 8123,
      "name": "Hemoglobin subunit isoform 5",
      "organism": "Homo sapiens",
      "gene": "HB5",
      "function": "Oxygen transport protein that binds and carries oxygen from the lungs to peripheral tissues. ...",
      "source": "Generated demo record (synthetic dataset, not from a real database)",
      "similarity": 0.4402
    }
  ],
  "latencyMs": 4
}
```

## Project structure

```
src/
  app.js  server.js
  config/         env config, PG pool
  controllers/    request handlers
  routes/         API routing + validation schemas
  services/       embeddingService, llmService, ragService, sequenceService
  repositories/   SQL data access (users, proteins, reports)
  middleware/     auth (JWT), validate, errorHandler
  utils/          asyncHandler, HttpError, vector serialization
database/
  migrations/001_init.sql   tables, FKs, GIN + HNSW indexes
  migrate.js  seed.js
tests/            auth, sequence, proteins, ai (Jest + Supertest)
scripts/
  benchmark.js    real latency measurement for /api/ai/query
```

## Performance

Latency is measured, not assumed — run `npm run benchmark` against your own deployment. With the local embedder and mock LLM (no external API calls), the retrieval + context-assembly pipeline over 9,500 records completes in single-digit milliseconds on modest hardware; with a real LLM provider, total latency is dominated by the LLM call.

## License

MIT
