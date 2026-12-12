const { createHmac, timingSafeEqual } = require("node:crypto");

const sessionLifetime = 3600;

function sign(expiry) {
  const { ADMIN_PASSWORD, AZURE_STORAGE_CONNECTION_STRING } = process.env;
  if (!ADMIN_PASSWORD || !AZURE_STORAGE_CONNECTION_STRING) return null;

  return createHmac("sha256", AZURE_STORAGE_CONNECTION_STRING)
    .update(JSON.stringify(["portfolio", ADMIN_PASSWORD, expiry]))
    .digest("hex");
}

function sessionCookie() {
  const expiry = Math.floor(Date.now() / 1000) + sessionLifetime;
  const signature = sign(expiry);
  return signature && `portfolio_session=${expiry}.${signature}; Max-Age=${sessionLifetime}; Path=/api/portfolio; HttpOnly; Secure; SameSite=Strict`;
}

function hasSession(req) {
  const cookie = (req.headers.cookie || "").match(/(?:^|;\s*)portfolio_session=(\d{10})\.([a-f0-9]{64})(?:;|$)/);
  if (!cookie) return false;

  const expiry = Number(cookie[1]);
  const signature = sign(expiry);
  return Boolean(expiry > Date.now() / 1000 && signature &&
    timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(cookie[2], "hex")));
}

module.exports = { sessionCookie, hasSession };
