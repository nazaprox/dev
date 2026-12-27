-- Épreuves d'entraînement originales, rédigées pour le programme de Seconde.
INSERT INTO epreuves (slug, titre, niveau, matiere, annee, duree_min, publiee) VALUES
  ('seconde-maths-entrainement-1', 'Entraînement 1 : fonctions et équations', 'seconde', 'mathematiques', 2026, 30, 1),
  ('seconde-maths-entrainement-2', 'Entraînement 2 : statistiques et géométrie', 'seconde', 'mathematiques', 2026, 30, 1);

INSERT INTO questions (id, epreuve_slug, ordre, enonce, type, choix, solution, points) VALUES
  ('e1-q1', 'seconde-maths-entrainement-1', 1, 'Soit f(x) = 2x − 3. Quelle est l’image de 4 par f ?', 'qcm', '["5","8","1","11"]', '0', 2),
  ('e1-q2', 'seconde-maths-entrainement-1', 2, 'Résoudre 3x + 5 = 20. Donner la valeur de x.', 'court', NULL, '5', 2),
  ('e1-q3', 'seconde-maths-entrainement-1', 3, 'Quel est le coefficient directeur de la droite d’équation y = −4x + 7 ?', 'qcm', '["7","−4","4","−7"]', '1', 2),
  ('e1-q4', 'seconde-maths-entrainement-1', 4, 'Calculer 2/3 + 1/6. Donner le résultat sous forme de fraction irréductible.', 'court', NULL, '5/6', 3),
  ('e1-q5', 'seconde-maths-entrainement-1', 5, 'Le point A(1 ; 2) appartient-il à la droite d’équation y = 2x ?', 'qcm', '["Oui","Non"]', '0', 3),
  ('e2-q1', 'seconde-maths-entrainement-2', 1, 'Quelle est la moyenne de 4, 8, 12 et 16 ?', 'qcm', '["8","10","12","9"]', '1', 2),
  ('e2-q2', 'seconde-maths-entrainement-2', 2, 'Un rectangle mesure 7 cm de long et 3 cm de large. Quel est son périmètre, en cm ?', 'court', NULL, '20', 2),
  ('e2-q3', 'seconde-maths-entrainement-2', 3, 'Dans un triangle rectangle, le côté opposé à l’angle droit s’appelle :', 'qcm', '["l’hypoténuse","la médiane","la hauteur"]', '0', 2),
  ('e2-q4', 'seconde-maths-entrainement-2', 4, 'Une urne contient 3 boules rouges et 1 boule bleue. Quelle est la probabilité de tirer une boule rouge ? (fraction)', 'court', NULL, '3/4', 3),
  ('e2-q5', 'seconde-maths-entrainement-2', 5, 'Quelle est l’aire d’un carré de côté 5 cm, en cm² ?', 'qcm', '["10","20","25","15"]', '2', 3);
