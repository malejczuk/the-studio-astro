-- One row for each trip on each device. No names, accounts or IP addresses.
CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  country TEXT,
  route TEXT NOT NULL,
  first_seen TEXT NOT NULL DEFAULT (datetime('now')),
  updated TEXT NOT NULL DEFAULT (datetime('now'))
);
