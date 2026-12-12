const maxUploadSide = 1600;
const preparationThreshold = 1024 * 1024;

async function prepareImage(file) {
  if (file.size <= preparationThreshold) return file;

  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, maxUploadSide / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo preparar la foto en este navegador.");

    context.imageSmoothingQuality = "high";
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const prepared = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.94));
    if (!prepared) throw new Error("No se pudo preparar la foto. Prueba con otro JPG, PNG o WebP.");
    return prepared.size < file.size ? prepared : file;
  } finally {
    picture.close();
  }
}

export async function encodePortfolioImage(file) {
  const image = await prepareImage(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(new Error("No se pudo leer la foto seleccionada."));
    reader.readAsDataURL(image);
  });
}
