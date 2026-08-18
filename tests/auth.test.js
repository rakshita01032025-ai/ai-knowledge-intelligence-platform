const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

const email = `test-${Date.now()}@example.com`;
const password = 'strongpassword123';

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await pool.end();
});

describe('Auth', () => {
  test('rejects registration with short password', async () => {
    const res = await request(app).post('/api/auth/register').send({ email, password: 'short' });
    expect(res.status).toBe(400);
  });

  test('registers a new user and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({ email, password, name: 'Tester' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('rejects duplicate registration', async () => {
    const res = await request(app).post('/api/auth/register').send({ email, password });
    expect(res.status).toBe(409);
  });

  test('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrongpassword1' });
    expect(res.status).toBe(401);
  });

  test('protected route rejects missing token', async () => {
    const res = await request(app).post('/api/ai/query').send({ question: 'What is hemoglobin?' });
    expect(res.status).toBe(401);
  });
});
