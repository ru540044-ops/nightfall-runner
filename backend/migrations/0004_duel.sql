-- 階級つきプレイヤーとの対戦（倒すと称号・Creator を倒すと武器）。判定はサーバーが持つ
ALTER TABLE players ADD COLUMN duel_on INTEGER NOT NULL DEFAULT 0;   -- 1 = 対戦を受ける（既定はオフ。オフの間は倒しても何も起きない）
ALTER TABLE presence ADD COLUMN duel INTEGER NOT NULL DEFAULT 0;     -- 位置を送るたびに、階級あり＋対戦オンかを写す

CREATE TABLE duel_state (
  player_id TEXT PRIMARY KEY REFERENCES players(id),
  hp REAL NOT NULL,
  hit_at INTEGER NOT NULL,            -- 最後に殴られた時刻（体力の回復は殴られなくなってから）
  down_until INTEGER NOT NULL DEFAULT 0,
  shield_until INTEGER NOT NULL DEFAULT 0,
  notify TEXT                          -- 次の位置送信の返事で本人に知らせる文（読んだら消す）
);
CREATE TABLE duel_attacker (           -- 攻撃の間隔の制限用
  player_id TEXT PRIMARY KEY,
  last_at INTEGER NOT NULL
);
CREATE TABLE duel_kills (
  id TEXT PRIMARY KEY,
  killer_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  tier TEXT NOT NULL,                  -- 倒した相手の階級
  prize TEXT,                          -- 出した武器の種類（出さなければ NULL）
  at INTEGER NOT NULL
);
CREATE INDEX duel_kills_killer ON duel_kills(killer_id, at);
CREATE TABLE player_titles (
  player_id TEXT NOT NULL REFERENCES players(id),
  tier TEXT NOT NULL,                  -- 倒した相手の階級 = 称号の種類
  at INTEGER NOT NULL,
  PRIMARY KEY (player_id, tier)
);
