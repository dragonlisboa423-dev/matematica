CREATE TABLE IF NOT EXISTS billing_customers(uid TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, provider TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS billing_subscriptions(
 uid TEXT REFERENCES billing_customers ON DELETE CASCADE,product TEXT,reference TEXT NOT NULL UNIQUE,
 provider TEXT UNIQUE,status TEXT NOT NULL,amount INTEGER NOT NULL,invoice TEXT,created INTEGER DEFAULT(unixepoch()),
 PRIMARY KEY(uid,product)
);
CREATE TABLE IF NOT EXISTS billing_payments(
 payment TEXT PRIMARY KEY,subscription TEXT NOT NULL REFERENCES billing_subscriptions(provider) ON DELETE CASCADE,
 amount INTEGER NOT NULL,currency TEXT NOT NULL CHECK(currency='BRL'),status TEXT NOT NULL,starts INTEGER NOT NULL,ends INTEGER NOT NULL,updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS webhook_inbox(
 event TEXT PRIMARY KEY,payment TEXT NOT NULL,kind TEXT NOT NULL,digest TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'PENDING',attempts INTEGER NOT NULL DEFAULT 0,available INTEGER NOT NULL DEFAULT(unixepoch()),lease TEXT
);
CREATE INDEX IF NOT EXISTS webhook_pending ON webhook_inbox(status,available);
CREATE TABLE IF NOT EXISTS reconciliation_runs(
 id INTEGER PRIMARY KEY,event TEXT REFERENCES webhook_inbox, result TEXT,created INTEGER DEFAULT(unixepoch())
);
CREATE TABLE IF NOT EXISTS entitlement_ledger(
 payment TEXT PRIMARY KEY REFERENCES billing_payments ON DELETE CASCADE,uid TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 product TEXT NOT NULL,starts INTEGER NOT NULL,ends INTEGER NOT NULL,active INTEGER NOT NULL CHECK(active IN (0,1))
);
CREATE INDEX IF NOT EXISTS paid_periods ON entitlement_ledger(uid,product,ends);
CREATE TABLE IF NOT EXISTS referral_codes(
 code TEXT PRIMARY KEY,institution TEXT NOT NULL REFERENCES institutions,enabled INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS referrals(
 uid TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,code TEXT NOT NULL REFERENCES referral_codes,created INTEGER DEFAULT(unixepoch())
);
CREATE TABLE IF NOT EXISTS commissions(
 payment TEXT PRIMARY KEY REFERENCES billing_payments ON DELETE CASCADE,institution TEXT REFERENCES institutions,amount INTEGER NOT NULL,status TEXT NOT NULL
);
