-- 化验小记 · Cloudflare D1 建表
CREATE TABLE IF NOT EXISTS experiments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT DEFAULT '',
  principle TEXT DEFAULT '',
  instrument TEXT DEFAULT '',
  reagent TEXT DEFAULT '',
  step TEXT DEFAULT '',
  result TEXT DEFAULT '',
  caution TEXT DEFAULT '',
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
