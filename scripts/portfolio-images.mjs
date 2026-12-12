import { mkdir, readFile, writeFile } from "node:fs/promises";
import { artworks } from "../src/data/artworks.js";
import processor from "../api/portfolio/images.js";

const publicRoot = new URL("../public/", import.meta.url);
const target = new URL("images/portfolio-responsive/", publicRoot);
const manifest = {};
let originalBytes = 0;
const totals = { thumbnail: 0, medium: 0, large: 0 };
await mkdir(target, { recursive: true });

for (const artwork of artworks.filter((item) => item.service && item.image)) {
  const original = await readFile(new URL(artwork.image.slice(1), publicRoot));
  const variants = await processor.createVariants(original);
  const images = new Map();
  originalBytes += original.length;

  for (const [size, { bytes, width, height }] of Object.entries(variants)) {
    totals[size] += bytes.length;
    if (images.has(width)) continue;
    const filename = `${artwork.id}-${width}.webp`;
    await writeFile(new URL(filename, target), bytes);
    images.set(width, { url: `/images/portfolio-responsive/${filename}`, width, height });
  }
  manifest[artwork.id] = { image: images.get(variants.medium.width).url, images: [...images.values()] };
}

await writeFile(new URL("../src/data/portfolio-images.json", import.meta.url), JSON.stringify(manifest, null, 2) + "\n");
console.log({ count: Object.keys(manifest).length, originalBytes, ...totals });
