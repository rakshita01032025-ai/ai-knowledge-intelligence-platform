const pool = require('../config/db');
const { toVectorLiteral } = require('../utils/vector');

async function list({ limit = 20, offset = 0, organism, gene }) {
  const conditions = [];
  const params = [];
  if (organism) {
    params.push(`%${organism}%`);
    conditions.push(`organism ILIKE $${params.length}`);
  }
  if (gene) {
    params.push(`%${gene}%`);
    conditions.push(`gene ILIKE $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT id, name, organism, gene, function, source,
            length(sequence) AS sequence_length
     FROM proteins ${where}
     ORDER BY id
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const count = await pool.query(`SELECT count(*)::int AS total FROM proteins ${where}`, params.slice(0, params.length - 2));
  return { rows, total: count.rows[0].total };
}

async function findById(id) {
  const { rows } = await pool.query('SELECT * FROM proteins WHERE id = $1', [id]);
  return rows[0] || null;
}

async function textSearch({ query, limit = 20 }) {
  const { rows } = await pool.query(
    `SELECT id, name, organism, gene, function, source,
            ts_rank(search_vector, plainto_tsquery('english', $1)) AS rank
     FROM proteins
     WHERE search_vector @@ plainto_tsquery('english', $1)
        OR name ILIKE '%' || $1 || '%'
        OR gene ILIKE '%' || $1 || '%'
     ORDER BY rank DESC NULLS LAST, id
     LIMIT $2`,
    [query, limit]
  );
  return rows;
}

async function similaritySearch(embedding, limit = 5) {
  const literal = toVectorLiteral(embedding);
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.organism, p.gene, p.function, p.source,
            1 - (e.embedding <=> $1::vector) AS similarity
     FROM protein_embeddings e
     JOIN proteins p ON p.id = e.protein_id
     ORDER BY e.embedding <=> $1::vector
     LIMIT $2`,
    [literal, limit]
  );
  return rows;
}

module.exports = { list, findById, textSearch, similaritySearch };
