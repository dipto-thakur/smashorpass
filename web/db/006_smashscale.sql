-- SmashScale: independent of votes. Run once.
CREATE TABLE IF NOT EXISTS smashscale_ratings(
  id INTEGER PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  voter_hash TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 10),
  created_at INTEGER NOT NULL DEFAULT(unixepoch()),
  UNIQUE(subject_id,voter_hash)
);
CREATE TABLE IF NOT EXISTS smashscale_buckets(
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(subject_id,rating)
);
ALTER TABLE subjects ADD COLUMN rating_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE subjects ADD COLUMN rating_sum INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS i_scale_voter ON smashscale_ratings(voter_hash,created_at);
CREATE INDEX IF NOT EXISTS i_scale_time ON smashscale_ratings(created_at,subject_id);

CREATE TRIGGER IF NOT EXISTS t_scale_add AFTER INSERT ON smashscale_ratings BEGIN
  UPDATE subjects SET rating_count=rating_count+1,rating_sum=rating_sum+NEW.rating,updated_at=unixepoch() WHERE id=NEW.subject_id;
  INSERT INTO smashscale_buckets(subject_id,rating,n) VALUES(NEW.subject_id,NEW.rating,1)
    ON CONFLICT(subject_id,rating) DO UPDATE SET n=n+1;
END;
CREATE TRIGGER IF NOT EXISTS t_scale_del AFTER DELETE ON smashscale_ratings BEGIN
  UPDATE subjects SET rating_count=rating_count-1,rating_sum=rating_sum-OLD.rating WHERE id=OLD.subject_id;
  UPDATE smashscale_buckets SET n=n-1 WHERE subject_id=OLD.subject_id AND rating=OLD.rating;
END;