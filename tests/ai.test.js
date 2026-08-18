const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

let token;
const email = `ai-test-${Date.now()}@example.com`;

beforeAll(async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'strongpassword123' });
  token = res.body.token;
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await pool.end();
});

describe('POST /api/ai/query (RAG)', () => {
  test('returns answer, evidence, latencyMs', async () => {
    const res = await request(app)
      .post('/api/ai/query')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'Which proteins are involved in oxygen transport?' });
    expect(res.status).toBe(200);
    expect(typeof res.body.answer).toBe('string');
    expect(res.body.answer.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.evidence)).toBe(true);
    expect(res.body.evidence.length).toBeGreaterThan(0);
    expect(typeof res.body.latencyMs).toBe('number');
    expect(res.body.evidence[0]).toHaveProperty('similarity');
  });

  test('retrieved evidence is topically relevant', async () => {
    const res = await request(app)
      .post('/api/ai/query')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'hemoglobin oxygen transport protein', topK: 5 });
    const text = res.body.evidence.map((e) => (e.name + ' ' + e.function).toLowerCase()).join(' ');
    expect(text).toMatch(/oxygen|hemoglobin/);
  });

  test('rejects empty question', async () => {
    const res = await request(app)
      .post('/api/ai/query')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: '' });
    expect(res.status).toBe(400);
  });
});
