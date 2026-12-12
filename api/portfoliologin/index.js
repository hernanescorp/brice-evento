const { createHash, timingSafeEqual } = require("node:crypto");
const { sessionCookie } = require("../portfolio-session");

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
  if (!valid) {
    context.res = { status: 401, body: { ok: false, error: "Contraseña incorrecta." } };
    return;
  }

  const cookie = sessionCookie();
  context.res = cookie
    ? { status: 200, headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" }, body: { ok: true } }
    : { status: 503, body: { ok: false, error: "Almacenamiento del portfolio sin configurar." } };
};
