const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_ACCEPTED_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_ACCEPTED_PHOTO_DIMENSION = 2048;

export function validateAcceptedPhoto(type: string, size: number, width: number, height: number): string | null {
  if (!ACCEPTED_IMAGE_TYPES.has(type)) return "Use a JPEG, PNG, or WebP image.";
  if (size <= 0 || size > MAX_ACCEPTED_PHOTO_BYTES) return "The accepted photo must be smaller than 8 MB.";
  if (width < 320 || height < 240) return "The accepted photo is too small.";
  if (width > 8192 || height > 8192) return "The accepted photo dimensions are too large.";
  return null;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The accepted photo could not be read."));
    image.src = source;
  });
}

export async function compressAcceptedPhoto(source: string): Promise<Blob> {
  const image = await loadImage(source);
  const scale = Math.min(1, MAX_ACCEPTED_PHOTO_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the accepted photo.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const error = validateAcceptedPhoto("image/jpeg", Math.min(MAX_ACCEPTED_PHOTO_BYTES, source.length), canvas.width, canvas.height);
  if (error) throw new Error(error);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The accepted photo could not be compressed.")), "image/jpeg", 0.84));
}
