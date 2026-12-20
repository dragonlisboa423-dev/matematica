CREATE TABLE IF NOT EXISTS curriculum_nodes(
 id TEXT PRIMARY KEY,parent TEXT REFERENCES curriculum_nodes, title TEXT NOT NULL, slug TEXT NOT NULL, type TEXT NOT NULL, year INTEGER, difficulty TEXT, classification TEXT, position INTEGER,
 description TEXT, objectives TEXT, minutes INTEGER, status TEXT DEFAULT 'PLANNED' CHECK(status IN ('PLANNED','DRAFT','AWAITING_REVIEW','REVISION_REQUIRED','APPROVED','PUBLISHED','ARCHIVED')),access TEXT DEFAULT 'FREE',created_at INTEGER DEFAULT(unixepoch()),updated_at INTEGER DEFAULT(unixepoch()), UNIQUE(parent,slug));
CREATE INDEX IF NOT EXISTS by_year ON curriculum_nodes(year,type);
CREATE TABLE IF NOT EXISTS relationships(src TEXT REFERENCES curriculum_nodes,dst TEXT REFERENCES curriculum_nodes,kind TEXT,PRIMARY KEY(src,dst,kind));
CREATE TABLE IF NOT EXISTS paths(title TEXT PRIMARY KEY,items TEXT CHECK(json_valid(items)),edition TEXT,source TEXT);
CREATE TABLE IF NOT EXISTS skills(code TEXT PRIMARY KEY,source TEXT NOT NULL,edition TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS node_skills(node TEXT REFERENCES curriculum_nodes,code TEXT REFERENCES skills,PRIMARY KEY(node,code));
CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY,author TEXT,license TEXT,version TEXT,url TEXT,attribution TEXT,terms TEXT);
CREATE TABLE IF NOT EXISTS materials(id TEXT PRIMARY KEY,node TEXT REFERENCES curriculum_nodes,kind TEXT,title TEXT,body TEXT,status TEXT CHECK(status IN ('PLANNED','DRAFT','AWAITING_REVIEW','REVISION_REQUIRED','APPROVED','PUBLISHED','ARCHIVED')),access TEXT CHECK(access IN ('FREE','PREMIUM')),position INTEGER,source TEXT REFERENCES sources,updated INTEGER);
CREATE INDEX IF NOT EXISTS catalog ON materials(status,node);
CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY,material TEXT REFERENCES materials,snapshot TEXT,created INTEGER DEFAULT(unixepoch()));
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY,version INTEGER REFERENCES versions,decision TEXT,notes TEXT);
CREATE TABLE IF NOT EXISTS knowledge_documents(id TEXT PRIMARY KEY,version INTEGER REFERENCES versions,chunks TEXT);
CREATE TRIGGER IF NOT EXISTS tree_cycle BEFORE UPDATE OF parent ON curriculum_nodes BEGIN
 SELECT RAISE(ABORT,'cycle') WHERE NEW.id IN (WITH RECURSIVE ancestors(id) AS (SELECT NEW.parent UNION SELECT parent FROM curriculum_nodes JOIN ancestors ON curriculum_nodes.id=ancestors.id) SELECT id FROM ancestors); END;
CREATE TRIGGER IF NOT EXISTS no_cycle BEFORE INSERT ON relationships WHEN NEW.kind='requires' BEGIN
 SELECT RAISE(ABORT,'cycle') WHERE NEW.src IN (WITH RECURSIVE deps(id) AS (SELECT NEW.dst UNION SELECT dst FROM relationships JOIN deps ON src=deps.id WHERE kind='requires') SELECT id FROM deps); END;
