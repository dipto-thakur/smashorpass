CREATE TABLE uploaders(id INTEGER PRIMARY KEY,anonymous_identifier TEXT UNIQUE NOT NULL,user_id TEXT,contact_email TEXT,created_at INTEGER DEFAULT(unixepoch()));
CREATE TABLE subjects(id TEXT PRIMARY KEY,image_url TEXT NOT NULL,imagekit_file_id TEXT NOT NULL,smash_count INTEGER DEFAULT 0,pass_count INTEGER DEFAULT 0,total_votes INTEGER DEFAULT 0,status TEXT DEFAULT 'pending' CHECK(status IN('pending','published','review','removed')),uploader_id INTEGER REFERENCES uploaders(id),created_at INTEGER DEFAULT(unixepoch()),updated_at INTEGER DEFAULT(unixepoch()));
CREATE TABLE votes(id INTEGER PRIMARY KEY,subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,voter_hash TEXT NOT NULL,vote_type TEXT CHECK(vote_type IN('smash','pass')),created_at INTEGER DEFAULT(unixepoch()),UNIQUE(subject_id,voter_hash));
CREATE TABLE reports(id INTEGER PRIMARY KEY,subject_id TEXT REFERENCES subjects(id) ON DELETE CASCADE,reason TEXT,description TEXT,reporter_hash TEXT,status TEXT DEFAULT 'open',created_at INTEGER DEFAULT(unixepoch()),reviewed_at INTEGER,UNIQUE(subject_id,reporter_hash));
CREATE TABLE admin_audit_logs(id INTEGER PRIMARY KEY,subject_id TEXT,action TEXT,reason TEXT,created_at INTEGER DEFAULT(unixepoch()));
CREATE INDEX i_status ON subjects(status,created_at);
CREATE INDEX i_votes ON votes(created_at,subject_id);
CREATE TRIGGER t_vote AFTER INSERT ON votes BEGIN
UPDATE subjects SET total_votes=total_votes+1,smash_count=smash_count+(NEW.vote_type='smash'),pass_count=pass_count+(NEW.vote_type='pass'),updated_at=unixepoch() WHERE id=NEW.subject_id;END;
