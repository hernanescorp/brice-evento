const { createHmac, timingSafeEqual } = require("node:crypto");

const sessionLifetime = 3600;

function sign(expiry) {
  const { ADMIN_PASSWORD, AZURE_STORAGE_CONNECTION_STRING } = process.env;
  if (!ADMIN_PASSWORD || !AZURE_STORAGE_CONNECTION_STRING) return null;

  return createHmac("sha256", AZURE_STORAGE_CONNECTION_STRING)
    .update(JSON.stringify(["portfolio", ADMIN_PASSWORD, expiry]))
    .digest("hex");
}

function createSession() {
  const expiry = Math.floor(Date.now() / 1000) + sessionLifetime;
  const signature = sign(expiry);
  return signature && `${expiry}.${signature}`;
}

function hasSession(req) {
  const token = (req.headers["x-portfolio-session"] || "").match(/^(\d{10})\.([a-f0-9]{64})$/);
  if (!token) return false;

  const expiry = Number(token[1]);
  const signature = sign(expiry);
  return Boolean(expiry > Date.now() / 1000 && signature &&
    timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(token[2], "hex")));
}

module.exports = { createSession, hasSession };
