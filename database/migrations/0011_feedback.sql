CREATE TABLE IF NOT EXISTS student_skills(
 uid TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 topic TEXT NOT NULL REFERENCES editorial_topics,
 item TEXT NOT NULL, skill TEXT NOT NULL, outcome TEXT NOT NULL,
 PRIMARY KEY(uid,topic,item)
);
CREATE TRIGGER IF NOT EXISTS apply_topic_review AFTER INSERT ON topic_reviews
BEGIN
 UPDATE topic_revisions SET stage='ARCHIVED',updated=unixepoch() WHERE topic=NEW.topic AND stage='PUBLISHED' AND NEW.decision='PUBLISHED';
 UPDATE topic_revisions SET stage=NEW.decision,updated=unixepoch() WHERE topic=NEW.topic AND revision=NEW.revision;
 INSERT INTO audit(actor,action,target,reason) VALUES(NEW.actor,'topic_'||NEW.decision,NEW.topic||'@'||NEW.revision,NEW.reason);
END;
