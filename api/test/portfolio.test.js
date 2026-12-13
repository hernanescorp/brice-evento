const assert = require("node:assert/strict");
const { test } = require("node:test");
const sharp = require("sharp");
const { BlobServiceClient } = require("@azure/storage-blob");
const { createVariants } = require("../portfolio/images");
const portfolio = require("../portfolio");
const login = require("../portfoliologin");
const { hasSession } = require("../portfolio-session");

function jpeg(width, height, orientation = 1) {
  return sharp({ create: { width, height, channels: 3, background: "#567bae" } })
    .jpeg().withMetadata({ orientation }).toBuffer();
}

test("orients, strips metadata, preserves aspect ratio and does not upscale", async () => {
  const variants = await createVariants(await jpeg(1800, 900, 6));
  assert.deepEqual(Object.values(variants).map(({ width, height }) => [width, height]), [
    [200, 400], [400, 800], [800, 1600],
  ]);
  const metadata = await sharp(variants.large.bytes).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.exif, undefined);
  assert.equal(metadata.icc, undefined);
  const small = await createVariants(await jpeg(80, 60));
  assert.equal(small.large.width, 80);
  assert.equal(small.large.height, 60);
});

test("rejects malformed, truncated and oversized input", async () => {
  await assert.rejects(createVariants(Buffer.from("<svg/>")));
  const input = await jpeg(600, 400);
  await assert.rejects(createVariants(input.subarray(0, input.length - 100)));
  await assert.rejects(createVariants(await jpeg(12001, 10)));
  await assert.rejects(createVariants(await jpeg(7000, 7000)));
});

async function call(handler, { method = "GET", headers = {}, body, query = {} } = {}) {
  const context = { log: { error() {} } };
  await handler(context, { method, headers, body, query });
  return context.res;
}

test("publishes and replaces through a private Azurite container", { skip: !process.env.TEST_AZURITE }, async () => {
  // This integration suite only writes to the local emulator.
  process.env.AZURE_STORAGE_CONNECTION_STRING = "UseDevelopmentStorage=true";
  process.env.ADMIN_PASSWORD = "local-test-password";
  const storage = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING);
  const container = storage.getContainerClient("miriart-portfolio");
  await container.createIfNotExists();
  const old = await jpeg(80, 60);
  const legacy = await container.getBlockBlobClient("15").uploadData(old, {
    blobHTTPHeaders: { blobContentType: "image/jpeg" },
  });
  const legacyImage = await call(portfolio, { query: { image: "15", v: legacy.etag } });
  assert.deepEqual(legacyImage.body, old);
  assert.match(legacyImage.headers["Cache-Control"], /immutable/);
  assert.equal((await call(portfolio, { query: { image: "15", v: "old" } })).headers["Cache-Control"], "no-cache");

  assert.equal((await call(portfolio, { method: "POST" })).status, 401);
  const access = await call(login, { method: "POST", body: { password: process.env.ADMIN_PASSWORD } });
  assert.equal(access.status, 200);
  assert.equal(access.headers["Cache-Control"], "no-store");
  const headers = { "x-portfolio-session": access.body.token };
  const invalidHeaders = { "x-portfolio-session": access.body.token + "x" };
  assert.equal(hasSession({ headers }), true);
  assert.equal(hasSession({ headers: invalidHeaders }), false);
  const expired = Date.now;
  try {
    Date.now = () => expired() + 3601 * 1000;
    assert.equal(hasSession({ headers }), false);
  } finally {
    Date.now = expired;
  }

  const body = { title: "Álbum", service: "marcasitios", image: old.toString("base64") };
  const created = await call(portfolio, { method: "POST", headers, body });
  assert.equal(created.status, 200);
  assert.equal(created.headers["Cache-Control"], "no-store");
  const { item } = created.body;
  assert.equal(item.title, "Álbum");
  assert.equal(item.images.length, 3);
  const query = Object.fromEntries(new URL(item.image, "https://local").searchParams);
  const incompleteVersion = "1bf75726-3e8b-479f-811e-1fb6f4a8f97a";
  const incomplete = await container.getBlockBlobClient(`artworks/${item.id}/${incompleteVersion}/medium.webp`).uploadData(old);
  assert.equal((await call(portfolio, { query: { ...query, version: incompleteVersion, v: incomplete.etag } })).status, 404);
  const first = await call(portfolio, { query });
  assert.equal(first.status, 200);
  assert.equal(first.headers["Content-Type"], "image/webp");
  assert.match(first.headers["Cache-Control"], /immutable/);
  const notModified = await call(portfolio, { query, headers: { "if-none-match": `"other", W/${first.headers.ETag}` } });
  assert.equal(notModified.status, 304);
  assert.equal(notModified.body, undefined);
  assert.equal((await call(portfolio, { query: { ...query, v: "incorrect" } })).status, 404);
  assert.equal((await call(portfolio, { query: { ...query, size: "other" } })).status, 404);

  const invalid = await call(portfolio, { method: "POST", headers, body: { id: item.id, image: "bad" } });
  assert.equal(invalid.status, 422);
  const before = await call(portfolio);
  assert.equal(before.body.items.find(({ id }) => id === item.id).image, item.image);
  const upToDate = await call(portfolio, { headers: { "if-none-match": before.headers.ETag } });
  assert.equal(upToDate.status, 304);
  assert.equal(upToDate.headers["Cache-Control"], "no-cache");
  const newImage = (await jpeg(900, 900)).toString("base64");
  const replacement = await call(portfolio, { method: "POST", headers, body: { id: item.id, image: newImage } });
  assert.equal(replacement.status, 200);
  assert.equal(replacement.body.item.title, item.title);
  assert.notEqual(replacement.body.item.image, item.image);
  assert.deepEqual((await call(portfolio, { query })).body, first.body);
  assert.equal((await call(portfolio, { headers: { "if-none-match": before.headers.ETag } })).status, 200);

  const staticReplacement = await call(portfolio, { method: "POST", headers, body: { id: "15", image: newImage } });
  assert.equal(staticReplacement.status, 200);
  const after = await call(portfolio);
  assert.equal(after.body.items.find(({ id }) => id === "15").image, staticReplacement.body.item.image);
  assert.deepEqual((await call(portfolio, { query: { image: "15", v: legacy.etag } })).body, old);

  const action = { action: "hide", id: item.id };
  assert.equal((await call(portfolio, { method: "POST", body: action })).status, 401);
  for (const id of [item.id, "15", "16"]) {
    const body = { action: "hide", id };
    for (let attempt = 0; attempt < 2; attempt++) {
      const removed = await call(portfolio, { method: "POST", headers, body });
      assert.equal(removed.status, 200);
      assert.deepEqual(removed.body.item, { id, hidden: true });
    }
    const catalog = await call(portfolio);
    assert.deepEqual(catalog.body.items.find((entry) => entry.id === id), { id, hidden: true });
  }
  assert.equal((await call(portfolio, { headers: { "if-none-match": after.headers.ETag } })).status, 200);
  assert.equal((await call(portfolio, { method: "POST", headers, body: { id: item.id, image: newImage } })).status, 409);
  assert.deepEqual((await call(portfolio, { query })).body, first.body);
});
