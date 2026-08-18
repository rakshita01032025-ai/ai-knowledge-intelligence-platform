const HttpError = require('../utils/httpError');
const proteinRepository = require('../repositories/proteinRepository');

async function list(req, res) {
  const limit = Math.min(parseInt(req.query.limit || '20', 10) || 20, 100);
  const page = Math.max(parseInt(req.query.page || '1', 10) || 1, 1);
  const { rows, total } = await proteinRepository.list({
    limit,
    offset: (page - 1) * limit,
    organism: req.query.organism,
    gene: req.query.gene
  });
  res.json({ data: rows, page, limit, total });
}

async function getById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Invalid protein id');
  const protein = await proteinRepository.findById(id);
  if (!protein) throw new HttpError(404, 'Protein not found');
  res.json(protein);
}

async function search(req, res) {
  const { query, limit } = req.body;
  const rows = await proteinRepository.textSearch({
    query,
    limit: Math.min(limit || 20, 100)
  });
  res.json({ data: rows, count: rows.length });
}

module.exports = { list, getById, search };
