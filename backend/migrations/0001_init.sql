-- NIGHTFALL RUNNER オンライン機能のスキーマ。時刻はすべてエポック ms
CREATE TABLE players (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  banned INTEGER NOT NULL DEFAULT 0,
  banned_until INTEGER,            -- NULL かつ banned=1 は無期限
  ban_reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX players_seen ON players(last_seen);
CREATE INDEX players_banned ON players(banned);

CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id),
  kind TEXT NOT NULL CHECK (kind IN ('inquiry','bug')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  diag_json TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','open','resolved','rejected')),
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX reports_status ON reports(status, created_at);
CREATE INDEX reports_player ON reports(player_id);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  player_id TEXT,                  -- NULL は全員宛て
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  report_id TEXT,
  expires_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX messages_player ON messages(player_id, created_at);

CREATE TABLE message_reads (
  player_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  read_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, message_id)
);

CREATE TABLE gifts (
  id TEXT PRIMARY KEY,
  player_id TEXT,                  -- 引換コードで受け取る場合は NULL（受け取り時に埋める）
  report_id TEXT,
  code TEXT UNIQUE,
  item_json TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','claimed','revoked')),
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);
CREATE INDEX gifts_player ON gifts(player_id, status);

CREATE TABLE ban_log (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('ban','unban')),
  reason TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  days INTEGER,                    -- NULL は無期限
  auto INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX ban_log_player ON ban_log(player_id, created_at);

CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX audit_time ON audit_log(created_at);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX rate_expire ON rate_limits(expires_at);
