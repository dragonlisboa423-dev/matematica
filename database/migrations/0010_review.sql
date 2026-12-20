CREATE TABLE IF NOT EXISTS institution_managers(
 uid TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,
 institution TEXT NOT NULL REFERENCES institutions
);
CREATE TABLE IF NOT EXISTS topic_reviews(
 topic TEXT NOT NULL, revision INTEGER NOT NULL, actor TEXT NOT NULL,
 decision TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER DEFAULT(unixepoch()),
 FOREIGN KEY(topic,revision) REFERENCES topic_revisions(topic,revision)
);
