CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  salt TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE epreuves (
  slug TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  niveau TEXT NOT NULL,
  matiere TEXT NOT NULL,
  annee INTEGER,
  duree_min INTEGER NOT NULL,
  publiee INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  epreuve_slug TEXT NOT NULL REFERENCES epreuves(slug) ON DELETE CASCADE,
  ordre INTEGER NOT NULL,
  enonce TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('qcm', 'court')),
  choix TEXT,
  solution TEXT NOT NULL,
  points INTEGER NOT NULL
);

CREATE TABLE resultats (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  epreuve_slug TEXT NOT NULL REFERENCES epreuves(slug),
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_questions_epreuve ON questions(epreuve_slug, ordre);
CREATE INDEX idx_resultats_user ON resultats(user_id, epreuve_slug);
