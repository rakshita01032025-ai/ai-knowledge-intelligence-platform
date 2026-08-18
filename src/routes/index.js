const { Router } = require('express');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const authController = require('../controllers/authController');
const proteinController = require('../controllers/proteinController');
const aiController = require('../controllers/aiController');
const sequenceController = require('../controllers/sequenceController');
const reportController = require('../controllers/reportController');

const router = Router();

// Auth
router.post(
  '/auth/register',
  validate({
    email: { type: 'string', required: true, max: 254 },
    password: { type: 'string', required: true, min: 8, max: 128 },
    name: { type: 'string', max: 100 }
  }),
  asyncHandler(authController.register)
);
router.post(
  '/auth/login',
  validate({
    email: { type: 'string', required: true },
    password: { type: 'string', required: true }
  }),
  asyncHandler(authController.login)
);

// Proteins
router.get('/proteins', asyncHandler(proteinController.list));
router.get('/proteins/:id', asyncHandler(proteinController.getById));
router.post(
  '/proteins/search',
  validate({ query: { type: 'string', required: true, min: 1, max: 500 } }),
  asyncHandler(proteinController.search)
);

// AI (RAG) — requires auth
router.post(
  '/ai/query',
  auth,
  validate({ question: { type: 'string', required: true, min: 3, max: 2000 } }),
  asyncHandler(aiController.query)
);

// Sequence analysis
router.post(
  '/sequence/analyze',
  validate({ sequence: { type: 'string', required: true, min: 1, max: 100000 } }),
  asyncHandler(sequenceController.analyze)
);

// Reports — requires auth
router.post(
  '/reports',
  auth,
  validate({
    question: { type: 'string', required: true, min: 3, max: 2000 },
    title: { type: 'string', max: 200 },
    answer: { type: 'string', max: 20000 }
  }),
  asyncHandler(reportController.create)
);
router.get('/reports/:id', auth, asyncHandler(reportController.getById));

module.exports = router;
