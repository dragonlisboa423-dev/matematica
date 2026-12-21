import { offer as brand } from "./offer";
export const trialSQL =
  "INSERT INTO trials(uid,product,started,ends) SELECT uid,?, ?, ? FROM users WHERE uid=? AND consent=1 AND suspended=0 AND role='STUDENT' AND revoked<? ON CONFLICT(uid,product) DO NOTHING";
export const trialArgs = (uid: string, now: number, auth: number) => [
  brand.product,
  now,
  now + brand.trialHours * 3600,
  uid,
  auth,
];
export function state(
  now: number,
  ends: number | null,
  rights: { state: string; until: number }[],
  suspended = false,
) {
  if (suspended) return "SUSPENDED";
  if (
    rights.some(
      (r) => r.until > now && ["ACTIVE", "CANCELED"].includes(r.state),
    )
  )
    return "ACTIVE";
  if (ends && now < ends) return "TRIAL";
  return rights.some((r) => r.state === "PAST_DUE")
    ? "PAST_DUE"
    : rights.some((r) => r.state === "CANCELED")
      ? "CANCELED"
      : ends || rights.length
        ? "EXPIRED"
        : "FREE";
}
export function owner(
  uid: string,
  configured: string | undefined,
  mfa: boolean,
  auth: number,
  revoked: number,
) {
  return (
    !!configured &&
    /^[A-Za-z0-9_-]{1,128}$/.test(configured) &&
    uid === configured &&
    mfa &&
    auth > revoked
  );
}
export function can(
  resource: string,
  level: string,
  admin: boolean,
  access: string,
) {
  if (resource === "admin") return admin;
  if (resource === "ai" || level === "SUSPENDED") return false;
  return (
    access === "FREE" ||
    admin ||
    (access === "PREMIUM" && ["ACTIVE", "TRIAL"].includes(level))
  );
}
