-- We no longer ask where your eye goes first, so there is no tap to store.
ALTER TABLE responses DROP COLUMN tap_x;
ALTER TABLE responses DROP COLUMN tap_y;
