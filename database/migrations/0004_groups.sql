CREATE TABLE IF NOT EXISTS material_groups(child TEXT PRIMARY KEY REFERENCES materials ON DELETE CASCADE,parent TEXT NOT NULL REFERENCES materials);
CREATE INDEX IF NOT EXISTS grouped ON material_groups(parent);
CREATE TRIGGER IF NOT EXISTS groups_acyclic BEFORE INSERT ON material_groups BEGIN
 SELECT RAISE(ABORT,'cycle') WHERE NEW.child IN
 (WITH RECURSIVE parents(id) AS (SELECT NEW.parent UNION SELECT parent FROM material_groups JOIN parents ON child=parents.id) SELECT id FROM parents);
END;
CREATE TRIGGER IF NOT EXISTS groups_fixed BEFORE UPDATE ON material_groups BEGIN SELECT RAISE(ABORT,'replace grouping instead'); END;
