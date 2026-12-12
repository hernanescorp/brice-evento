const sharp = require("sharp");

const widths = { thumbnail: 400, medium: 800, large: 1600 };
const maxPixels = 48_000_000;
const allowedFormats = new Set(["jpeg", "png", "webp"]);

async function createVariants(bytes) {
  const raster = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
    bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ||
    (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP");
  if (!raster) throw new Error("Unsupported image format");

  const image = sharp(bytes, { limitInputPixels: maxPixels, failOn: "warning" });
  const metadata = await image.metadata();
  if (!allowedFormats.has(metadata.format) || metadata.pages > 1 ||
      !metadata.width || !metadata.height || Math.max(metadata.width, metadata.height) > 12000) {
    throw new Error("Unsupported image format or dimensions");
  }

  const variants = {};
  const { width, height } = metadata.autoOrient;
  let originalSize;
  for (const [name, maximum] of Object.entries(widths)) {
    const fits = Math.max(width, height) <= maximum;
    const variant = (fits && originalSize) ||
      await image.clone().autoOrient().resize({
        width: maximum,
        height: maximum,
        fit: "inside",
        withoutEnlargement: true,
      }).webp({ quality: 84, effort: 4 }).toBuffer({ resolveWithObject: true });
    if (fits) originalSize = variant;
    variants[name] = { bytes: variant.data, width: variant.info.width, height: variant.info.height };
  }
  return variants;
}

module.exports = { createVariants, widths };
