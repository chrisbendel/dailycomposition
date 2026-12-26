-- Photos are loaded from catalog/photos/*.json by scripts/sync-catalog.ts.
CREATE TABLE photos (
  id              TEXT PRIMARY KEY,
  file            TEXT NOT NULL,              -- image name without size: /photos/<file>-1600.webp
  width           INTEGER NOT NULL,           -- size of the large version, in pixels
  height          INTEGER NOT NULL,
  title           TEXT NOT NULL,
  creator         TEXT NOT NULL,
  source_url      TEXT NOT NULL,
  license         TEXT NOT NULL,
  license_url     TEXT NOT NULL,
  alt_text        TEXT NOT NULL,
  primary_element TEXT NOT NULL,
  other_elements  TEXT NOT NULL,              -- JSON array, e.g. ["framing"]
  explanation     TEXT NOT NULL,
  field_cue       TEXT NOT NULL,
  overlay         TEXT NOT NULL,              -- JSON, see Overlay in shared/types.ts
  status          TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved'))
);

-- A player is only a random ID. An accounts table could point here later.
CREATE TABLE players (
  id         TEXT PRIMARY KEY,
  created_at TEXT NOT NULL
);

CREATE TABLE responses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  photo_id    TEXT NOT NULL REFERENCES photos (id),
  player_id   TEXT NOT NULL REFERENCES players (id),
  tap_x       REAL NOT NULL CHECK (tap_x BETWEEN 0 AND 100),
  tap_y       REAL NOT NULL CHECK (tap_y BETWEEN 0 AND 100),
  choice      TEXT NOT NULL,
  correct     INTEGER NOT NULL CHECK (correct IN (0, 1)),
  response_ms INTEGER NOT NULL,
  is_first    INTEGER NOT NULL CHECK (is_first IN (0, 1)),  -- only 1s count in public totals
  created_at  TEXT NOT NULL                                 -- UTC, ISO 8601
);

-- The database itself guarantees one "first answer" per player per photo.
CREATE UNIQUE INDEX responses_one_first ON responses (photo_id, player_id) WHERE is_first = 1;
CREATE INDEX responses_by_player ON responses (player_id, photo_id);

-- Which photo was used on which UTC date.
CREATE TABLE daily_photos (
  date     TEXT PRIMARY KEY,                  -- YYYY-MM-DD
  photo_id TEXT NOT NULL REFERENCES photos (id)
);
