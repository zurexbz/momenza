import type { Decoration, FilterChoice, LayoutChoice } from "../types";

export type ExportFormat = "story" | "square" | "strip";

export function canvasFilterFor(filter: FilterChoice): string {
  if (filter === "warm") return "saturate(1.1) sepia(0.16) contrast(1.03)";
  if (filter === "mono") return "grayscale(1) contrast(1.08)";
  if (filter === "contrast") return "contrast(1.35) saturate(1.25)";
  return "none";
}

export function orderedPhotosForExport(photos: readonly string[]): string[] {
  return [...photos];
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("One of the memory frames could not be prepared."));
    image.src = source;
  });
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

function drawDecoration(
  context: CanvasRenderingContext2D,
  decoration: Decoration,
  width: number,
  height: number,
) {
  const x = (decoration.x / 100) * width;
  const y = (decoration.y / 100) * height;
  context.save();
  context.translate(x, y);
  context.rotate((decoration.rotation * Math.PI) / 180);
  context.scale(decoration.scale, decoration.scale);
  context.font = decoration.kind === "sticker" ? "96px sans-serif" : "800 42px Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineWidth = 12;
  context.strokeStyle = "#111111";
  context.strokeText(decoration.value, 0, 0);
  context.fillStyle = decoration.color;
  context.fillText(decoration.value, 0, 0);
  context.restore();
}

export async function renderMemory(
  photos: string[],
  decorations: Decoration[],
  format: ExportFormat,
  preferredLayout: LayoutChoice,
  drawing?: string,
  background = "#ffd84d",
  frame = "#111111",
  filter: FilterChoice = "normal",
): Promise<Blob> {
  if (photos.length === 0) throw new Error("Capture at least one frame before exporting.");
  const images = await Promise.all(orderedPhotosForExport(photos).map(loadImage));
  const canvas = document.createElement("canvas");
  const isStrip = format === "strip" || (format === "story" && preferredLayout === "strip");
  canvas.width = format === "square" ? 1600 : isStrip ? 1200 : 1800;
  canvas.height = format === "square" ? 1600 : isStrip ? 2600 : 1800;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not create an export canvas.");

  context.fillStyle = "#fffdf5";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = frame;
  context.fillRect(34, 34, canvas.width - 40, canvas.height - 40);
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width - 40, canvas.height - 40);

  const padding = 70;
  const gap = 30;
  const innerWidth = canvas.width - padding * 2;
  const innerHeight = canvas.height - padding * 2 - 90;
  if (isStrip) {
    const slotHeight = (innerHeight - gap * (images.length - 1)) / images.length;
    images.forEach((image, index) => {
      const y = padding + index * (slotHeight + gap);
      context.fillStyle = "#111111";
      context.fillRect(padding + 10, y + 10, innerWidth, slotHeight);
      context.save();
      context.filter = canvasFilterFor(filter);
      drawCover(context, image, padding, y, innerWidth, slotHeight);
      context.restore();
    });
  } else {
    const columns = 2;
    const rows = Math.ceil(images.length / columns);
    const slotWidth = (innerWidth - gap) / columns;
    const slotHeight = (innerHeight - gap * (rows - 1)) / rows;
    images.forEach((image, index) => {
      const x = padding + (index % columns) * (slotWidth + gap);
      const y = padding + Math.floor(index / columns) * (slotHeight + gap);
      context.save();
      context.filter = canvasFilterFor(filter);
      drawCover(context, image, x, y, slotWidth, slotHeight);
      context.restore();
    });
  }

  if (drawing) {
    const drawingImage = await loadImage(drawing);
    context.drawImage(drawingImage, 0, 0, canvas.width, canvas.height);
  }
  decorations.forEach((decoration) => drawDecoration(context, decoration, canvas.width, canvas.height));
  context.fillStyle = "#111111";
  context.font = "900 30px Arial, sans-serif";
  context.textAlign = "left";
  context.fillText("MOMENZA / MADE LOCALLY", padding, canvas.height - 38);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The export could not be encoded."))),
      "image/png",
      1,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
