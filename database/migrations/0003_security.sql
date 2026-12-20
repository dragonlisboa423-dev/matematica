CREATE TABLE IF NOT EXISTS pending_deletions(uid TEXT PRIMARY KEY,requested INTEGER DEFAULT(unixepoch()));
CREATE TABLE IF NOT EXISTS rate_limits(subject TEXT PRIMARY KEY,window INTEGER,count INTEGER);
CREATE TRIGGER IF NOT EXISTS tree_insert BEFORE INSERT ON curriculum_nodes WHEN NEW.parent IS NOT NULL BEGIN
 SELECT RAISE(ABORT,'cycle') WHERE NEW.id IN (WITH RECURSIVE parents(id) AS (SELECT NEW.parent UNION SELECT parent FROM curriculum_nodes JOIN parents ON curriculum_nodes.id=parents.id) SELECT id FROM parents); END;
CREATE TRIGGER IF NOT EXISTS immutable_link BEFORE UPDATE ON relationships BEGIN SELECT RAISE(ABORT,'replace relationship instead'); END;
CREATE TABLE IF NOT EXISTS plans(id TEXT PRIMARY KEY,product TEXT,period TEXT,price_cents INTEGER,commission REAL);
CREATE TABLE IF NOT EXISTS classrooms(id TEXT PRIMARY KEY,institution TEXT REFERENCES institutions,title TEXT);
CREATE TABLE IF NOT EXISTS members(classroom TEXT REFERENCES classrooms,uid TEXT REFERENCES users ON DELETE CASCADE,PRIMARY KEY(classroom,uid));
CREATE TABLE IF NOT EXISTS resources(id TEXT PRIMARY KEY,material TEXT REFERENCES materials,kind TEXT,payload TEXT CHECK(json_valid(payload)),source TEXT REFERENCES sources);
CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY,uid TEXT REFERENCES users ON DELETE CASCADE,lesson INTEGER,created INTEGER DEFAULT(unixepoch()));
CREATE INDEX IF NOT EXISTS activity_time ON activity(created,lesson);
