-- 称号の段階（階級ごとに 1 回 / 10 回 / 50 回）と、名札に出す称号
CREATE TABLE title_progress (
  player_id TEXT NOT NULL REFERENCES players(id),
  tier TEXT NOT NULL,                  -- 倒した相手の階級
  kills INTEGER NOT NULL DEFAULT 0,    -- その階級を倒した回数（同じ相手の連続は数えない）
  PRIMARY KEY (player_id, tier)
);
-- すでに取っている称号（1 回目）は、倒した回数 1 として引き継ぐ
INSERT INTO title_progress(player_id, tier, kills) SELECT player_id, tier, 1 FROM player_titles;
