const sequenceService = require('../services/sequenceService');

async function analyze(req, res) {
  res.json(sequenceService.analyze(req.body.sequence));
}

module.exports = { analyze };
