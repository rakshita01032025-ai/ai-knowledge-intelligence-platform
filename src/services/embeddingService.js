const crypto = require('crypto');
const config = require('../config');

/**
 * Deterministic local embedding (feature-hashing of word n-grams into a
 * fixed-size vector, L2-normalized). Not semantically as strong as a real
 * embedding model, but fully offline, deterministic, and good enough for
 * keyword-level relevance (with stopword removal and light stemming) so the
 * whole RAG pipeline works without API keys.
 */
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'to', 'for', 'by', 'with', 'that',
  'is', 'are', 'was', 'were', 'be', 'as', 'at', 'from', 'into', 'its', 'it',
  'which', 'what', 'who', 'whose', 'how', 'when', 'where', 'why', 'do', 'does',
  'protein', 'proteins', 'me', 'tell', 'about', 'involved'
]);

// Very light stemmer so query/document word forms match (fix ~ fixing, enzyme ~ enzymes)
function stem(w) {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
  return w;
}

function localEmbed(text, dim = config.embeddingDim) {
  const vec = new Float64Array(dim);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w))
    .map(stem);
  const grams = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) grams.push(tokens[i] + '_' + tokens[i + 1]);
  for (const g of grams) {
    const h = crypto.createHash('md5').update(g).digest();
    const idx = h.readUInt32BE(0) % dim;
    const sign = h[4] % 2 === 0 ? 1 : -1;
    vec[idx] += sign;
  }
  let norm = Math.sqrt(vec.reduce((s, x) => s + x * x, 0)) || 1;
  return Array.from(vec, (x) => x / norm);
}

async function openaiEmbed(text) {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`
    },
    body: JSON.stringify({ model: 'text-embedding-3-small', input: text, dimensions: config.embeddingDim })
  });
  if (!res.ok) throw new Error(`OpenAI embeddings failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.data[0].embedding;
}

async function embed(text) {
  if (config.embeddingProvider === 'openai' && config.openaiApiKey) return openaiEmbed(text);
  return localEmbed(text);
}

module.exports = { embed, localEmbed };
