CREATE TABLE IF NOT EXISTS curriculum_topics(
 id TEXT PRIMARY KEY, lesson TEXT NOT NULL REFERENCES course_lessons(id), title TEXT NOT NULL,
 position INTEGER NOT NULL, UNIQUE(lesson,position)
);
CREATE TABLE IF NOT EXISTS topic_aliases(url TEXT PRIMARY KEY,topic TEXT NOT NULL REFERENCES curriculum_topics(id));
CREATE TABLE IF NOT EXISTS topic_revisions(
 topic TEXT NOT NULL REFERENCES curriculum_topics(id),revision INTEGER NOT NULL,
 body TEXT NOT NULL CHECK(json_valid(body)),stage TEXT NOT NULL CHECK(stage IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED')),
 updated INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(topic,revision)
);
CREATE UNIQUE INDEX IF NOT EXISTS published_topic ON topic_revisions(topic) WHERE stage='PUBLISHED';
CREATE TABLE IF NOT EXISTS topic_assets(name TEXT,part INTEGER,data TEXT NOT NULL,PRIMARY KEY(name,part));
CREATE TABLE IF NOT EXISTS exercise_attempts(
 id INTEGER PRIMARY KEY,uid TEXT NOT NULL REFERENCES users ON DELETE CASCADE,topic TEXT NOT NULL REFERENCES editorial_topics(id),
 item TEXT NOT NULL, revision INTEGER NOT NULL, outcome TEXT NOT NULL CHECK(outcome IN('correct','incorrect','review')),
 created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS student_attempts ON exercise_attempts(uid,topic,created);
CREATE TABLE IF NOT EXISTS user_topic_progress(
 uid TEXT NOT NULL REFERENCES users ON DELETE CASCADE, topic TEXT REFERENCES editorial_topics(id),
 last_seen INTEGER NOT NULL, review_at INTEGER, PRIMARY KEY(uid,topic)
);
CREATE TABLE IF NOT EXISTS public_limits(bucket TEXT PRIMARY KEY,window INTEGER,count INTEGER);
CREATE INDEX IF NOT EXISTS limit_age ON public_limits(window);
