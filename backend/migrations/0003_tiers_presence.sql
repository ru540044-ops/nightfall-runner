-- 管理者の階級（肩書き）とオンライン表示
ALTER TABLE players ADD COLUMN tier TEXT;        -- NULL=なし / petit / normal / full / head

CREATE TABLE presence (
  player_id TEXT PRIMARY KEY REFERENCES players(id),
  name TEXT NOT NULL,
  tier TEXT,
  x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL, yaw REAL NOT NULL,
  ride INTEGER NOT NULL DEFAULT 0,
  deep INTEGER NOT NULL DEFAULT 0,
  say INTEGER,                                    -- 定型文の番号（NULL=なし）
  say_at INTEGER,
  updated_at INTEGER NOT NULL
);
CREATE INDEX presence_updated ON presence(updated_at);
