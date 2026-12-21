CREATE TABLE IF NOT EXISTS customer_requests(
 uid TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,
 reference TEXT NOT NULL UNIQUE, created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE TABLE IF NOT EXISTS invoice_details(
 payment TEXT PRIMARY KEY REFERENCES billing_payments ON DELETE CASCADE,
 url TEXT, method TEXT, net INTEGER, confirmed INTEGER, checked INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS contract_history(
 reference TEXT PRIMARY KEY REFERENCES billing_subscriptions(reference) ON DELETE CASCADE,
 product TEXT NOT NULL, canceled INTEGER NOT NULL
);
CREATE VIEW IF NOT EXISTS contracts AS
 SELECT s.uid,coalesce(h.product,s.product) product,s.provider,s.amount,s.reference,s.created,s.status,h.canceled
 FROM billing_subscriptions s LEFT JOIN contract_history h ON h.reference=s.reference;
CREATE TABLE IF NOT EXISTS billing_checks(
 provider TEXT PRIMARY KEY REFERENCES billing_subscriptions(provider) ON DELETE CASCADE,
 checked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS billing_by_contract ON billing_payments(subscription,starts DESC);
CREATE INDEX IF NOT EXISTS ledger_status ON entitlement_ledger(product,active,ends,starts);
CREATE INDEX IF NOT EXISTS customer_events ON webhook_inbox(payment,status);
CREATE INDEX IF NOT EXISTS scheduled_review ON user_topic_progress(uid,review_at,topic);
