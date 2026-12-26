-- The reveal now shows a simple drawing of the photo instead of lines on top of it.
ALTER TABLE photos RENAME COLUMN overlay TO sketch;
