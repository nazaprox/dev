-- Paramètres du site (ex. code d'accès administrateur, stocké haché).
CREATE TABLE config (
  cle TEXT PRIMARY KEY,
  valeur TEXT NOT NULL
);

-- Moment où la session a franchi le code d'accès administrateur (valable 2 heures).
ALTER TABLE sessions ADD COLUMN admin_ok_at INTEGER;
