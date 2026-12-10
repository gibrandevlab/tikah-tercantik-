const assert = require("node:assert/strict");
const test = require("node:test");
const {
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
} = require("../lib/session");

const secret = "local-test-secret-with-at-least-32-bytes";
const now = 1_700_000_000_000;

test("accepts a signed session before expiry", () => {
  const token = createSessionToken(secret, now);

  assert.equal(verifySessionToken(token, secret, now), true);
});

test("rejects expired, modified, and malformed sessions", () => {
  const token = createSessionToken(secret, now);
  const [payload, signature] = token.split(".");
  const modifiedToken = `${Buffer.from("{\"exp\":9999999999}").toString("base64url")}.${signature}`;

  assert.equal(
    verifySessionToken(token, secret, now + SESSION_MAX_AGE_SECONDS * 1000),
    false,
  );
  assert.equal(verifySessionToken(modifiedToken, secret, now), false);
  assert.equal(verifySessionToken("not-a-session", secret, now), false);
  assert.equal(verifySessionToken(`${payload}.${signature}.extra`, secret, now), false);
  assert.equal(verifySessionToken(token, `${secret}-wrong`, now), false);
});
