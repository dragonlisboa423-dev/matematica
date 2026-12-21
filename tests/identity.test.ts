import { afterEach, test, expect, vi } from "vitest";
import { identify, type Env } from "../worker/identity";
const verify = vi.hoisted(() => vi.fn());
vi.mock("jose", () => ({ createRemoteJWKSet: () => ({}), jwtVerify: verify }));
const req = new Request("https://local.test/api/me", {
  headers: { Authorization: "Bearer fixture" },
});
const env = {
  FIREBASE_PROJECT_ID: "local",
  FIREBASE_API_KEY: "fixture",
} as Env;
const auth_time = 1700000000;
const claims = {
  sub: "test",
  email_verified: true,
  auth_time,
  firebase: { sign_in_second_factor: "totp" },
};
const user = {
  localId: "test",
  validSince: String(auth_time),
  emailVerified: true,
};
afterEach(() => {
  vi.unstubAllGlobals();
  verify.mockReset();
});
test("credencial inválida ou email pendente não consulta conta", async () => {
  const lookup = vi.fn();
  vi.stubGlobal("fetch", lookup);
  verify
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce({ payload: { ...claims, email_verified: false } });
  await expect(identify(req, env)).rejects.toThrow("401");
  await expect(identify(req, env)).rejects.toThrow("403");
  expect(lookup).not.toHaveBeenCalled();
});
test.each([
  { disabled: true },
  { validSince: String(auth_time + 1) },
  { localId: "other" },
  { emailVerified: false },
])("autorização atual do Firebase prevalece %o", async (patch) => {
  verify.mockResolvedValue({ payload: claims });
  vi.stubGlobal("fetch", async () =>
    Response.json({ users: [{ ...user, ...patch }] }),
  );
  await expect(identify(req, env)).rejects.toThrow("401");
});
test("MFA vem da identidade e algoritmo, emissor e audiência são fixos", async () => {
  verify.mockResolvedValue({ payload: claims });
  vi.stubGlobal("fetch", async () => Response.json({ users: [user] }));
  expect(await identify(req, env)).toMatchObject({ uid: "test", mfa: true });
  expect(verify.mock.calls[0][2]).toMatchObject({
    algorithms: ["RS256"],
    issuer: "https://securetoken.google.com/local",
    audience: "local",
  });
});
