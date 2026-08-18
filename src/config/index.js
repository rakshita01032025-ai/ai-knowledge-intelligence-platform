require('dotenv').config();

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  env: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'postgres://app:app_password@localhost:5432/ai_knowledge',
  jwtSecret: process.env.JWT_SECRET || 'insecure-dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  llmProvider: (process.env.LLM_PROVIDER || 'mock').toLowerCase(),
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  llmModel: process.env.LLM_MODEL || 'claude-sonnet-4-6',
  embeddingProvider: (process.env.EMBEDDING_PROVIDER || 'local').toLowerCase(),
  embeddingDim: parseInt(process.env.EMBEDDING_DIM || '384', 10)
};
