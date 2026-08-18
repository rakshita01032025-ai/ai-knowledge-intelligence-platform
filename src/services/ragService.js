const embeddingService = require('./embeddingService');
const llmService = require('./llmService');
const proteinRepository = require('../repositories/proteinRepository');

const DEFAULT_TOP_K = 5;

async function query(question, topK = DEFAULT_TOP_K) {
  const started = process.hrtime.bigint();

  // 1. Embed the question
  const embedding = await embeddingService.embed(question);

  // 2. pgvector cosine similarity search
  const records = await proteinRepository.similaritySearch(embedding, topK);

  // 3-4. Build context + call LLM (or mock fallback)
  const answerText = await llmService.answer(question, records);

  const latencyMs = Number(process.hrtime.bigint() - started) / 1e6;

  return {
    answer: answerText,
    evidence: records.map((r) => ({
      id: r.id,
      name: r.name,
      organism: r.organism,
      gene: r.gene,
      function: r.function,
      source: r.source,
      similarity: r.similarity !== undefined ? Number(Number(r.similarity).toFixed(4)) : undefined
    })),
    latencyMs: Math.round(latencyMs)
  };
}

module.exports = { query };
