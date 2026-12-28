-- A player with a passkey can sign in on another device and find the same history there.
-- Nothing personal is saved: no name, no email. Without a passkey, a player is still only a cookie.
CREATE TABLE passkeys (
  id         TEXT PRIMARY KEY,                -- made by the device, not secret
  player_id  TEXT NOT NULL UNIQUE REFERENCES players (id),
  public_key BLOB NOT NULL,                   -- can check a signature, but can't make one
  created_at TEXT NOT NULL                    -- UTC, ISO 8601
);

-- Random values a device has to sign. Each works once, for a few minutes, so a signature
-- that someone copied is useless later.
CREATE TABLE challenges (
  challenge  TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL                    -- UTC, ISO 8601
);
