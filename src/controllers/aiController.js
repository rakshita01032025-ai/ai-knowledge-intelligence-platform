const ragService = require('../services/ragService');

async function query(req, res) {
  const { question, topK } = req.body;
  const result = await ragService.query(question, Math.min(topK || 5, 20));
  res.json(result);
}

module.exports = { query };
