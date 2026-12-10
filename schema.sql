CREATE TABLE IF NOT EXISTS shops (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  hours TEXT DEFAULT '',
  hold_hours INTEGER DEFAULT 4,
  lang TEXT DEFAULT 'fr',
  email_alerts INTEGER DEFAULT 1,
  till_provider TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  name TEXT NOT NULL,
  price_cents INTEGER DEFAULT 0,
  description TEXT DEFAULT '',
  ref TEXT DEFAULT '',
  has_image INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1,
  scans INTEGER DEFAULT 0,
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS items_shop ON items(shop_id);
CREATE TABLE IF NOT EXISTS variants (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  color TEXT DEFAULT '',
  size TEXT DEFAULT '',
  qty INTEGER DEFAULT 0,
  pos INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS variants_item ON variants(item_id);
CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  variant_label TEXT DEFAULT '',
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  code TEXT NOT NULL,
  status TEXT DEFAULT 'new',
  hold_until TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS res_shop ON reservations(shop_id, created_at);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  item_id TEXT DEFAULT '',
  item_name TEXT DEFAULT '',
  thread TEXT NOT NULL,
  customer_name TEXT DEFAULT '',
  contact TEXT DEFAULT '',
  body TEXT NOT NULL,
  reply TEXT DEFAULT '',
  status TEXT DEFAULT 'new',
  created_at TEXT NOT NULL,
  replied_at TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS msg_shop ON messages(shop_id, created_at);
CREATE INDEX IF NOT EXISTS msg_thread ON messages(thread);
CREATE TABLE IF NOT EXISTS push_subs (
  endpoint TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
