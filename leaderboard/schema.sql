CREATE TABLE IF NOT EXISTS runs (
  ticket TEXT PRIMARY KEY, mode TEXT NOT NULL, seed INTEGER NOT NULL,
  issued INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS runs_expiry ON runs(expires_at);
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY, initials TEXT NOT NULL, mode TEXT NOT NULL,
  score INTEGER NOT NULL, wave INTEGER NOT NULL, ticks INTEGER NOT NULL,
  recorded_at INTEGER NOT NULL,
  accuracy INTEGER CHECK (accuracy BETWEEN 0 AND 100),
  interceptions INTEGER CHECK (interceptions >= 0),
  best_streak INTEGER CHECK (best_streak >= 0)
);
CREATE INDEX IF NOT EXISTS score_order ON scores(mode,score DESC,wave DESC,ticks,recorded_at,id);
