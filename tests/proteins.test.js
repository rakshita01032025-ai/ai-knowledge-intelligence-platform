const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

afterAll(async () => {
  await pool.end();
});

describe('Protein API', () => {
  test('GET /api/proteins returns paginated list', async () => {
    const res = await request(app).get('/api/proteins?limit=5&page=1');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
    expect(res.body.total).toBeGreaterThan(9000);
    expect(res.body.data[0]).toHaveProperty('name');
    expect(res.body.data[0]).toHaveProperty('organism');
  });

  test('GET /api/proteins/:id returns full record', async () => {
    const res = await request(app).get('/api/proteins/1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('sequence');
    expect(res.body).toHaveProperty('function');
  });

  test('GET /api/proteins/:id 404s for missing record', async () => {
    const res = await request(app).get('/api/proteins/99999999');
    expect(res.status).toBe(404);
  });

  test('POST /api/proteins/search finds relevant records', async () => {
    const res = await request(app).post('/api/proteins/search').send({ query: 'oxygen transport', limit: 5 });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    const names = res.body.data.map((r) => r.name.toLowerCase()).join(' ');
    expect(names).toContain('hemoglobin');
  });
});
