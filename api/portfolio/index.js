const { randomUUID } = require("node:crypto");
const { BlobServiceClient } = require("@azure/storage-blob");
const { hasSession } = require("../portfolio-session");

const services = new Set(["live-art", "obra-novios", "marcasitios", "encargos-personalizados"]);
const maxBytes = 20 * 1024 * 1024;
const validId = /^(?:[1-9]\d{0,8}|[a-f0-9-]{36})$/;
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function json(status, body) {
  return { status, headers, body };
}

function imageType(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

function artwork(blob) {
  const { title, service } = blob.metadata ?? {};
  return {
    id: blob.name,
    image: `/api/portfolio?image=${blob.name}&v=${encodeURIComponent(blob.properties?.etag ?? "")}`,
    ...(service && title ? { service, title: decodeURIComponent(title) } : {}),
  };
}

async function read(container, id) {
  if (id !== undefined) {
    if (!validId.test(id)) return json(404, { error: "Imagen no encontrada." });
    const blob = container.getBlobClient(id);
    const download = await blob.download();
    const chunks = [];
    for await (const chunk of download.readableStreamBody) chunks.push(chunk);
    return {
      status: 200,
      headers: { ...headers, "Content-Type": download.contentType },
      body: Buffer.concat(chunks),
      isRaw: true,
    };
  }

  const items = [];
  for await (const blob of container.listBlobsFlat({ includeMetadata: true })) {
    if (validId.test(blob.name)) items.push(artwork(blob));
  }
  return json(200, { items });
}

async function write(container, req) {
  const { id, title, service, image } = req.body ?? {};
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (id === undefined ? !cleanTitle || cleanTitle.length > 120 || !services.has(service) : typeof id !== "string" || !validId.test(id)) {
    return json(400, { error: "Indica una obra válida o el título y el servicio de la nueva obra." });
  }
  if (typeof image !== "string" || image.length > Math.ceil(maxBytes / 3) * 4) {
    return json(400, { error: "Selecciona una imagen de hasta 20 MB." });
  }
  const bytes = Buffer.from(image, "base64");
  const contentType = imageType(bytes);
  if (!contentType || bytes.length > maxBytes) {
    return json(400, { error: "Usa una imagen JPG, PNG o WebP de hasta 20 MB." });
  }

  await container.createIfNotExists();
  const blob = container.getBlockBlobClient(id ?? randomUUID());
  let metadata = {};
  if (!id) {
    metadata = { title: encodeURIComponent(cleanTitle), service };
  } else if (id.includes("-")) {
    ({ metadata } = await blob.getProperties());
  }
  const { etag } = await blob.uploadData(bytes, { metadata, blobHTTPHeaders: { blobContentType: contentType } });
  return json(200, { item: artwork({ name: blob.name, metadata, properties: { etag } }) });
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
    context.res = writing ? await write(container, req) : await read(container, req.query.image);
  } catch (error) {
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
