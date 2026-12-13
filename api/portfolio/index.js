const { createHash, randomUUID } = require("node:crypto");
const { BlobServiceClient } = require("@azure/storage-blob");
const { hasSession } = require("../portfolio-session");
const { createVariants, widths } = require("./images");

const services = new Set(["live-art", "obra-novios", "marcasitios", "encargos-personalizados"]);
const maxBytes = 20 * 1024 * 1024;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const validId = (id) => typeof id === "string" && (/^[1-9]\d{0,8}$/.test(id) || uuid.test(id));
const currentPrefix = "current-";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
let processing = false;

function json(status, body) {
  return { status, headers, body };
}

function matchesEtag(value, etag) {
  return Boolean(etag && value?.split(",").some((entry) => {
    const tag = entry.trim().replace(/^W\//, "");
    return tag === "*" || tag === etag;
  }));
}

function artwork(blob) {
  const { title, service, version, variants } = blob.metadata ?? {};
  const id = blob.name.startsWith(currentPrefix) ? blob.name.slice(currentPrefix.length) : blob.name;
  const images = version && variants ? Object.entries(JSON.parse(variants)).map(([size, variant]) => ({
    ...variant,
    size,
    url: `/api/portfolio?image=${id}&version=${version}&size=${size}&v=${encodeURIComponent(variant.etag)}`,
  })) : [];
  return {
    id,
    image: images.find(({ size }) => size === "medium")?.url
      ?? `/api/portfolio?image=${id}&v=${encodeURIComponent(blob.properties?.etag ?? "")}`,
    images: images.map(({ url, width, height }) => ({ url, width, height })),
    ...(service && title ? { service, title: decodeURIComponent(title) } : {}),
  };
}

async function readImage(container, req) {
  const { image: id, v, version, size } = req.query;
  const notFound = () => json(404, { error: "Imagen no encontrada." });
  if (!validId(id)) return notFound();

  let blob = container.getBlobClient(id);
  if (version !== undefined || size !== undefined) {
    if (!uuid.test(version) || !Object.hasOwn(widths, size) || !v) return notFound();
    const path = `artworks/${id}/${version}`;
    const { metadata } = await container.getBlobClient(`${path}/ready`).getProperties();
    const variant = JSON.parse(metadata.variants)[size];
    if (variant.etag !== v) return notFound();
    blob = container.getBlobClient(`${path}/${size}.webp`);
  }

  const conditional = req.headers["if-none-match"];
  if (conditional) {
    const { etag } = await blob.getProperties();
    if (version && etag !== v) return notFound();
    if (matchesEtag(conditional, etag)) {
      return { status: 304, headers: imageHeaders(etag, v) };
    }
  }

  const download = await blob.download(0, undefined, version ? { conditions: { ifMatch: v } } : {});
  const chunks = [];
  for await (const chunk of download.readableStreamBody) chunks.push(chunk);
  return {
    status: 200,
    headers: { ...imageHeaders(download.etag, v), "Content-Type": download.contentType },
    body: Buffer.concat(chunks),
    isRaw: true,
  };
}

function imageHeaders(etag, requestedVersion) {
  return {
    ...headers,
    ETag: etag,
    "Cache-Control": etag && requestedVersion === etag
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  };
}

async function readCatalog(container, req) {
  const items = new Map();
  for await (const blob of container.listBlobsByHierarchy("/", { includeMetadata: true })) {
    if (blob.kind !== "blob") continue;
    if (blob.name.startsWith(currentPrefix)) {
      const current = blob.metadata?.hidden === "true"
        ? { id: blob.name.slice(currentPrefix.length), hidden: true }
        : artwork(blob);
      items.set(current.id, current);
    } else if (validId(blob.name) && !items.has(blob.name)) {
      items.set(blob.name, artwork(blob));
    }
  }
  const body = { items: [...items.values()] };
  const etag = `"${createHash("sha256").update(JSON.stringify(body)).digest("hex")}"`;
  const catalogHeaders = { ...headers, ETag: etag, "Cache-Control": "no-cache" };
  return matchesEtag(req.headers["if-none-match"], etag)
    ? { status: 304, headers: catalogHeaders }
    : { status: 200, headers: catalogHeaders, body };
}

async function write(container, req) {
  if (req.body?.action === "hide") return hideArtwork(container, req.body.id);

  const { id, title, service, image } = req.body ?? {};
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (id === undefined ? !cleanTitle || cleanTitle.length > 120 || !services.has(service) : !validId(id)) {
    return json(400, { error: "Indica una obra válida o el título y el servicio de la nueva obra." });
  }
  if (typeof image !== "string" || image.length > Math.ceil(maxBytes / 3) * 4) {
    return json(400, { error: "Selecciona una imagen de hasta 20 MB." });
  }
  const bytes = Buffer.from(image, "base64");
  if (bytes.length > maxBytes) {
    return json(400, { error: "Selecciona una imagen de hasta 20 MB." });
  }
  if (processing) return json(429, { error: "Se está procesando otra foto. Vuelve a intentarlo en unos segundos." });
  processing = true;
  let processed;
  try {
    processed = await createVariants(bytes);
  } catch {
    return json(422, { error: "No se pudo procesar la foto. Usa un JPG, PNG o WebP válido de hasta 48 megapíxeles y 12 000 píxeles por lado." });
  } finally {
    processing = false;
  }

  await container.createIfNotExists();
  const artworkId = id ?? randomUUID();
  const current = container.getBlockBlobClient(`${currentPrefix}${artworkId}`);
  let conditions = { ifNoneMatch: "*" };
  let metadata = {};
  if (!id) {
    metadata = { title: encodeURIComponent(cleanTitle.toWellFormed()), service };
  } else {
    try {
      const properties = await current.getProperties();
      metadata = properties.metadata;
      if (metadata?.hidden === "true") return json(409, { error: "Esta obra ya se ha retirado del portfolio." });
      conditions = { ifMatch: properties.etag };
    } catch (error) {
      if (error.statusCode !== 404) throw error;
      if (uuid.test(id)) ({ metadata } = await container.getBlobClient(id).getProperties());
    }
  }
  const version = randomUUID();
  const path = `artworks/${artworkId}/${version}`;
  const variants = {};
  for (const [size, { bytes: content, width, height }] of Object.entries(processed)) {
    const { etag } = await container.getBlockBlobClient(`${path}/${size}.webp`).uploadData(content, {
      conditions: { ifNoneMatch: "*" },
      blobHTTPHeaders: { blobContentType: "image/webp" },
    });
    variants[size] = { etag, width, height };
  }
  metadata = { ...metadata, version, variants: JSON.stringify(variants) };
  await container.getBlockBlobClient(`${path}/ready`).upload("", 0, { metadata, conditions: { ifNoneMatch: "*" } });
  await current.upload("", 0, { metadata, conditions });
  return json(200, { item: artwork({ name: current.name, metadata }) });
}

async function hideArtwork(container, id) {
  if (!validId(id)) return json(400, { error: "Selecciona una obra válida." });

  await container.createIfNotExists();
  const current = container.getBlockBlobClient(`${currentPrefix}${id}`);
  try {
    const { metadata, etag } = await current.getProperties();
    if (metadata?.hidden !== "true") {
      await current.setMetadata({ ...metadata, hidden: "true" }, { conditions: { ifMatch: etag } });
    }
  } catch (error) {
    if (error.statusCode !== 404) throw error;
    if (uuid.test(id)) await container.getBlobClient(id).getProperties();
    await current.upload("", 0, { metadata: { hidden: "true" }, conditions: { ifNoneMatch: "*" } });
  }
  return json(200, { item: { id, hidden: true } });
}

module.exports = async function (context, req) {
  const writing = req.method === "POST";
  if (writing && !hasSession(req)) {
    context.res = json(401, { error: "Vuelve a iniciar sesión para publicar." });
    return;
  }
  try {
    const storage = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING);
    const container = storage.getContainerClient("miriart-portfolio");
    context.res = writing ? await write(container, req)
      : req.query.image === undefined ? await readCatalog(container, req) : await readImage(container, req);
  } catch (error) {
    if (error.statusCode === 412) {
      context.res = writing
        ? json(409, { error: "La obra cambió durante la operación. Recarga el portfolio y vuelve a intentarlo." })
        : json(404, { error: "Versión de imagen no encontrada." });
      return;
    }
    if (error.statusCode === 404) {
      context.res = !writing && req.query.image === undefined && error.code === "ContainerNotFound"
        ? json(200, { items: [] })
        : json(404, { error: "Obra o imagen no encontrada." });
      return;
    }
    context.log.error("Error en el almacenamiento del portfolio", error.code || error.name);
    context.res = json(503, { error: "El almacenamiento del portfolio no está disponible." });
  }
};
