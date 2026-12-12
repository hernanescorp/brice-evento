const { createHash, timingSafeEqual } = require("node:crypto");
const { createSession } = require("../portfolio-session");
const headers = { "Cache-Control": "no-store" };

module.exports = async function (context, req) {
  const expected = process.env.ADMIN_PASSWORD;
  const received = req.body?.password;

  if (!expected) {
    context.res = { status: 503, headers, body: { ok: false, error: "Acceso no disponible." } };
    return;
  }

  if (typeof received !== "string" || !received) {
    context.res = { status: 401, headers, body: { ok: false, error: "Contraseña incorrecta." } };
    return;
  }

  const expectedHash = createHash("sha256").update(expected).digest();
  const receivedHash = createHash("sha256").update(received).digest();
  const valid = timingSafeEqual(receivedHash, expectedHash);
  if (!valid) {
    context.res = { status: 401, headers, body: { ok: false, error: "Contraseña incorrecta." } };
    return;
  }

  const token = createSession();
  context.res = token
    ? { status: 200, headers, body: { ok: true, token } }
    : { status: 503, headers, body: { ok: false, error: "Almacenamiento del portfolio sin configurar." } };
};
