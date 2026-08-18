const HttpError = require('../utils/httpError');
const reportRepository = require('../repositories/reportRepository');
const ragService = require('../services/ragService');

// Creates a saved report. If answer is omitted, runs the RAG pipeline for the question.
async function create(req, res) {
  const { title, question, answer } = req.body;
  let finalAnswer = answer;
  let evidence = [];
  let latencyMs = null;
  if (!finalAnswer) {
    const result = await ragService.query(question);
    finalAnswer = result.answer;
    evidence = result.evidence;
    latencyMs = result.latencyMs;
  }
  const report = await reportRepository.create({
    userId: req.user.sub,
    title: title || question.slice(0, 120),
    question,
    answer: finalAnswer,
    evidence,
    latencyMs
  });
  res.status(201).json(report);
}

async function getById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Invalid report id');
  const report = await reportRepository.findById(id, req.user.sub);
  if (!report) throw new HttpError(404, 'Report not found');
  res.json(report);
}

module.exports = { create, getById };
