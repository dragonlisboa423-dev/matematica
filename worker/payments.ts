// Only a configured gateway adapter may verify and normalize an event.
// No public HTTP entry point until a payment provider is approved.
export interface Gateway {
  verify(request: Request): Promise<{
    id: string;
    entitlement: string;
    kind: "renewal" | "refund" | "cancel" | "paid" | "pending";
    until: number;
  } | null>;
}
export async function receive(
  request: Request,
  gateway: Gateway,
  db: D1Database,
) {
  const event = await gateway.verify(request);
  if (
    !event ||
    !event.id ||
    !event.entitlement ||
    !Number.isSafeInteger(event.until)
  )
    return false;
  const state = {
    renewal: "ACTIVE",
    paid: "ACTIVE",
    refund: "EXPIRED",
    cancel: "CANCELED",
    pending: "PAST_DUE",
  }[event.kind];
  const [write] = await db.batch([
    db
      .prepare(
        "INSERT INTO subscription_events(id,entitlement,kind) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING",
      )
      .bind(event.id, event.entitlement, event.kind),
    db
      .prepare(
        "UPDATE entitlements SET state=?,until=? WHERE id=? AND kind='subscription' AND changes()=1",
      )
      .bind(state, event.until, event.entitlement),
  ]);
  return write.meta.changes === 1;
}
