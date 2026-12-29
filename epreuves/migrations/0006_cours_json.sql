-- Un cours peut être un PDF (type 'pdf') ou un contenu structuré en JSON (type 'json').
ALTER TABLE cours ADD COLUMN type TEXT NOT NULL DEFAULT 'pdf';
ALTER TABLE cours ADD COLUMN contenu TEXT;
