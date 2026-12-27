-- Someone thinks a photo isn't a good example. One flag per player per photo.
-- Nothing happens by itself: `npm run catalog:flagged` lists what needs another look.
CREATE TABLE flags (
  photo_id   TEXT NOT NULL REFERENCES photos (id),
  player_id  TEXT NOT NULL REFERENCES players (id),
  created_at TEXT NOT NULL,                   -- UTC, ISO 8601
  PRIMARY KEY (photo_id, player_id)
);
