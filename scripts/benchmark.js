/**
 * Measures real end-to-end latency of the RAG endpoint (POST /api/ai/query)
 * against a running server. Prints avg / p50 / p95 / min / max.
 *
 * Usage: node scripts/benchmark.js [baseUrl] [iterations]
 */
const BASE = process.argv[2] || 'http://localhost:3000';
const N = parseInt(process.argv[3] || '30', 10);

const QUESTIONS = [
  'Which proteins are involved in oxygen transport?',
  'What enzymes break down hydrogen peroxide?',
  'Tell me about proteins involved in DNA replication',
  'Which proteins participate in photosynthesis?',
  'What proteins provide antibiotic resistance in bacteria?',
  'Which motor proteins drive muscle contraction?',
  'What proteins are involved in iron storage and transport?',
  'Which chaperones respond to heat stress?',
  'What proteins mediate vision in photoreceptors?',
  'Which enzymes are part of glycolysis?'
];

async function main() {
  // Register a throwaway user to get a token
  const email = `bench-${Date.now()}@example.com`;
  const reg = await fetch(`${BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'benchmark-pass-123' })
  });
  if (!reg.ok) throw new Error(`Registration failed: ${reg.status} ${await reg.text()}`);
  const { token } = await reg.json();

  // Warm-up
  await fetch(`${BASE}/api/ai/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ question: QUESTIONS[0] })
  });

  const latencies = [];
  for (let i = 0; i < N; i++) {
    const q = QUESTIONS[i % QUESTIONS.length];
    const t0 = performance.now();
    const res = await fetch(`${BASE}/api/ai/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ question: q })
    });
    const t1 = performance.now();
    if (!res.ok) throw new Error(`Query failed: ${res.status}`);
    const body = await res.json();
    latencies.push({ wallMs: t1 - t0, serverMs: body.latencyMs });
  }

  const walls = latencies.map((l) => l.wallMs).sort((a, b) => a - b);
  const servers = latencies.map((l) => l.serverMs).sort((a, b) => a - b);
  const stats = (arr) => ({
    avg: arr.reduce((s, x) => s + x, 0) / arr.length,
    p50: arr[Math.floor(arr.length * 0.5)],
    p95: arr[Math.floor(arr.length * 0.95)],
    min: arr[0],
    max: arr[arr.length - 1]
  });
  const w = stats(walls);
  const s = stats(servers);
  const fmt = (x) => `${x.toFixed(1)}ms`;

  console.log(`\nRAG endpoint benchmark — ${N} requests against ${BASE}`);
  console.log(`LLM provider: ${process.env.LLM_PROVIDER || '(server .env)'}\n`);
  console.log(`End-to-end (client wall clock):  avg ${fmt(w.avg)}  p50 ${fmt(w.p50)}  p95 ${fmt(w.p95)}  min ${fmt(w.min)}  max ${fmt(w.max)}`);
  console.log(`Server-side pipeline (latencyMs): avg ${fmt(s.avg)}  p50 ${fmt(s.p50)}  p95 ${fmt(s.p95)}  min ${fmt(s.min)}  max ${fmt(s.max)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
