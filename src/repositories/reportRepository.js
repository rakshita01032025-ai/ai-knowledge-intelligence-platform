const pool = require('../config/db');

async function create({ userId, title, question, answer, evidence, latencyMs }) {
  const { rows } = await pool.query(
    `INSERT INTO reports (user_id, title, question, answer, evidence, latency_ms)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)
     RETURNING id, user_id, title, question, answer, evidence, latency_ms, created_at`,
    [userId, title, question, answer, JSON.stringify(evidence || []), latencyMs]
  );
  return rows[0];
}

async function findById(id, userId) {
  const { rows } = await pool.query(
    'SELECT * FROM reports WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return rows[0] || null;
}

module.exports = { create, findById };
