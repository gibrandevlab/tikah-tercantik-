const { createHash, timingSafeEqual } = require("node:crypto");
const {
  COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
} = require("../../lib/session");

const MIN_PIN_LENGTH = 12;
const MIN_SESSION_SECRET_LENGTH = 32;

function respond(res, status, error) {
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json({ error });
}

export default function login(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return respond(res, 405, "method_not_allowed");
  }

  const host = req.headers.host;
  const origin = req.headers.origin;
  const expectedOrigin =
    typeof host === "string"
      ? `${process.env.NODE_ENV === "production" ? "https" : "http"}://${host}`
      : null;
  if (
    typeof origin !== "string" ||
    origin !== expectedOrigin
  ) {
    return respond(res, 403, "invalid_origin");
  }

  const pin = req.body && req.body.pin;
  if (typeof pin !== "string" || pin.length > 64) {
    return respond(res, 400, "invalid_request");
  }

  const appPin = process.env.APP_PIN;
  const sessionSecret = process.env.SESSION_SECRET;
  if (
    typeof appPin !== "string" ||
    !/^\d+$/.test(appPin) ||
    appPin.length < MIN_PIN_LENGTH ||
    typeof sessionSecret !== "string" ||
    Buffer.byteLength(sessionSecret) < MIN_SESSION_SECRET_LENGTH
  ) {
    return respond(res, 503, "not_configured");
  }

  const receivedHash = createHash("sha256").update(pin).digest();
  const expectedHash = createHash("sha256").update(appPin).digest();
  if (!timingSafeEqual(receivedHash, expectedHash)) {
    return respond(res, 401, "invalid_pin");
  }

  const token = createSessionToken(sessionSecret);
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; HttpOnly; Secure; SameSite=Strict`,
  );
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ ok: true });
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "1kb",
    },
  },
};
