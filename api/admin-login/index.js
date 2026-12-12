const { createHash, timingSafeEqual } = require("node:crypto");

module.exports = async function (context, req) {
  const expected = process.env.ADMIN_PASSWORD;
  const received = req.body?.password;

  if (!expected) {
    context.res = { status: 503, body: { ok: false, error: "Acceso no disponible." } };
    return;
  }

  if (typeof received !== "string" || !received) {
    context.res = { status: 401, body: { ok: false, error: "Contraseña incorrecta." } };
    return;
  }

  const expectedHash = createHash("sha256").update(expected).digest();
  const receivedHash = createHash("sha256").update(received).digest();
  const valid = timingSafeEqual(receivedHash, expectedHash);
  context.res = valid
    ? { status: 200, headers: { "Content-Type": "application/json", "Set-Cookie": "miriart_admin=authorized; Max-Age=3600; Path=/admin; HttpOnly; Secure; SameSite=Strict" }, body: { ok: true } }
    : { status: 401, body: { ok: false, error: "Contraseña incorrecta." } };
};
