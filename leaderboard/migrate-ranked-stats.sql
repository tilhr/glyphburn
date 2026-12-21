-- Apply once, only to an existing pre-stats database. A fresh DB uses schema.sql.
-- Add nullable columns: previous scores retain unknown statistics.
ALTER TABLE scores ADD COLUMN accuracy INTEGER CHECK (accuracy BETWEEN 0 AND 100);
ALTER TABLE scores ADD COLUMN interceptions INTEGER CHECK (interceptions >= 0);
ALTER TABLE scores ADD COLUMN best_streak INTEGER CHECK (best_streak >= 0);
