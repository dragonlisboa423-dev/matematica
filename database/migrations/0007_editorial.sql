CREATE TABLE IF NOT EXISTS editorial_topics (
  id TEXT PRIMARY KEY,
  lesson TEXT NOT NULL REFERENCES course_lessons(id),
  position INTEGER NOT NULL CHECK(position > 0),
  body TEXT NOT NULL CHECK(json_valid(body)),
  source TEXT NOT NULL,
  UNIQUE(lesson, position)
);
CREATE TABLE IF NOT EXISTS editorial_attempts (
  uid TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  topic TEXT NOT NULL REFERENCES editorial_topics(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK(outcome IN ('correct','incorrect','review')),
  PRIMARY KEY(uid, topic, item)
);
