const crypto = require("crypto");

module.exports = async function (context, req) {
  const expected = process.env.ADMIN_PASSWORD;
  const received = String(req.body?.password || "");

  if (!expected || !received) {
    context.res = { status: 401, body: { ok: false, error: "Acceso no disponible." } };
    return;
  }

  const valid = received.length === expected.length && crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));
  context.res = valid
    ? { status: 200, headers: { "Content-Type": "application/json", "Set-Cookie": "miriart_admin=authorized; Max-Age=3600; Path=/admin; HttpOnly; Secure; SameSite=Strict" }, body: { ok: true } }
    : { status: 401, body: { ok: false, error: "Contraseña incorrecta." } };
};
