-- Limitation des tentatives (connexion, inscription, dépôts) : une ligne par clé surveillée.
CREATE TABLE tentatives (
  cle TEXT PRIMARY KEY,
  echecs INTEGER NOT NULL DEFAULT 0,
  debut INTEGER NOT NULL
);

-- Blocage d'un compte par l'administrateur.
ALTER TABLE users ADD COLUMN bloque INTEGER NOT NULL DEFAULT 0;

-- Banque d'épreuves communautaire : dépôts en PDF, modérés avant publication.
CREATE TABLE depots (
  id TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  niveau TEXT NOT NULL,
  matiere TEXT NOT NULL,
  annee INTEGER,
  fichier_cle TEXT NOT NULL,
  statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'approuve', 'refuse')),
  motif TEXT,
  auteur_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  auteur_nom TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_depots_statut ON depots(statut, niveau, matiere);
CREATE INDEX idx_depots_auteur ON depots(auteur_id, created_at);
