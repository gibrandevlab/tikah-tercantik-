const { createHmac, timingSafeEqual } = require("node:crypto");

const COOKIE_NAME = "__Host-tikah_session";
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function createSessionToken(secret, now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(now / 1000) + SESSION_MAX_AGE_SECONDS,
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function verifySessionToken(token, secret, now = Date.now()) {
  if (
    typeof token !== "string" ||
    token.length > 1024 ||
    typeof secret !== "string" ||
    Buffer.byteLength(secret) < 32
  ) {
    return false;
  }

  const [payload, signature, extra] = token.split(".");
  if (
    !payload ||
    !signature ||
    extra !== undefined ||
    !/^[A-Za-z0-9_-]+$/.test(payload) ||
    !/^[A-Za-z0-9_-]+$/.test(signature)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return false;
  }

  let session;
  try {
    session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) {
      return false;
    }
    throw error;
  }

  return Number.isSafeInteger(session.exp) && session.exp > Math.floor(now / 1000);
}

module.exports = {
  COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
};
