-- Rôle des comptes : 'eleve' ou 'admin'.
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'eleve';

-- Cours en PDF, stockés dans R2 (fichier_cle).
CREATE TABLE cours (
  id TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  niveau TEXT NOT NULL,
  matiere TEXT NOT NULL,
  chapitre INTEGER,
  ordre INTEGER NOT NULL DEFAULT 0,
  fichier_cle TEXT,
  publie INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_cours_niveau ON cours(niveau, matiere, chapitre, ordre);

-- Premier cours : métadonnées du chapitre 1. Le PDF est ajouté depuis le tableau de bord, puis le cours est publié.
INSERT INTO cours (id, titre, niveau, matiere, chapitre, ordre, fichier_cle, publie, created_at) VALUES
  ('seconde-maths-ch1', 'Chapitre 1 : Calcul dans R', 'seconde', 'mathematiques', 1, 1, NULL, 0, 0);
