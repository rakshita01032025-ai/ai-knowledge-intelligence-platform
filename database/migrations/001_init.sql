CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  name          VARCHAR(100),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS proteins (
  id        SERIAL PRIMARY KEY,
  name      VARCHAR(200) NOT NULL,
  organism  VARCHAR(200) NOT NULL,
  gene      VARCHAR(100) NOT NULL,
  sequence  TEXT NOT NULL,
  function  TEXT NOT NULL,
  source    TEXT NOT NULL,
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(name,'') || ' ' || coalesce(gene,'') || ' ' ||
                coalesce(organism,'') || ' ' || coalesce(function,''))
  ) STORED
);

CREATE INDEX IF NOT EXISTS idx_proteins_organism ON proteins (organism);
CREATE INDEX IF NOT EXISTS idx_proteins_gene ON proteins (gene);
CREATE INDEX IF NOT EXISTS idx_proteins_search ON proteins USING GIN (search_vector);

CREATE TABLE IF NOT EXISTS protein_embeddings (
  protein_id INTEGER PRIMARY KEY REFERENCES proteins(id) ON DELETE CASCADE,
  embedding  vector(384) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HNSW ANN index for cosine distance (good recall without tuning probes)
CREATE INDEX IF NOT EXISTS idx_protein_embeddings_cosine
  ON protein_embeddings USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS reports (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      VARCHAR(200) NOT NULL,
  question   TEXT NOT NULL,
  answer     TEXT NOT NULL,
  evidence   JSONB NOT NULL DEFAULT '[]',
  latency_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_user ON reports (user_id);
