-- 管理者の強化: ライブ設定・イベント・お知らせの期間/対象・運営メモ
ALTER TABLE messages ADD COLUMN starts_at INTEGER;          -- この時刻から表示（NULL=すぐ）
ALTER TABLE messages ADD COLUMN new_within_days INTEGER;    -- 登録から N 日以内の人だけ（NULL=全員）

CREATE TABLE live_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE live_events (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  target_player TEXT,                -- NULL=全員
  created_at INTEGER NOT NULL
);
CREATE INDEX live_events_end ON live_events(ends_at);

CREATE TABLE player_notes (
  player_id TEXT PRIMARY KEY REFERENCES players(id),
  note TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
