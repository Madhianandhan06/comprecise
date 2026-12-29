export type ImageFormat = "image/jpeg" | "image/webp";

export interface CompressionResult {
  blob: Blob;
  width: number;
  height: number;
}

const MAX_QUALITY = 0.95;
const MIN_QUALITY = 0.08;
const QUALITY_SEARCH_STEPS = 8;
const MAX_RESIZE_STEPS = 14;
const MIN_LONG_EDGE = 128;

function encodeCanvas(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          if (blob.type !== format) {
            reject(new Error(`This browser could not encode ${format}.`));
            return;
          }
          resolve(blob);
        } else {
          reject(new Error(`This browser could not encode ${format}.`));
        }
      },
      format,
      quality,
    );
  });
}

async function findBestQuality(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  targetBytes: number,
): Promise<Blob> {
  let low = MIN_QUALITY;
  let high = MAX_QUALITY;
  let best: Blob | null = null;

  for (let step = 0; step < QUALITY_SEARCH_STEPS; step += 1) {
    const quality = (low + high) / 2;
    const blob = await encodeCanvas(canvas, format, quality);

    if (blob.size <= targetBytes) {
      best = blob;
      low = quality;
    } else {
      high = quality;
    }
  }

  return best ?? encodeCanvas(canvas, format, MIN_QUALITY);
}

export async function compressImage(
  source: Blob,
  targetBytes: number,
  format: ImageFormat,
): Promise<CompressionResult> {
  if (!Number.isFinite(targetBytes) || targetBytes <= 0) {
    throw new Error("The target size must be greater than zero.");
  }

  const bitmap = await createImageBitmap(source);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("This browser could not prepare the image for compression.");
  }

  let width = bitmap.width;
  let height = bitmap.height;
  let result: Blob | null = null;

  try {
    for (let step = 0; step <= MAX_RESIZE_STEPS; step += 1) {
      canvas.width = width;
      canvas.height = height;
      context.clearRect(0, 0, width, height);
      context.drawImage(bitmap, 0, 0, width, height);
      result = await findBestQuality(canvas, format, targetBytes);

      if (result.size <= targetBytes) {
        break;
      }

      const longEdge = Math.max(width, height);
      if (step === MAX_RESIZE_STEPS || longEdge <= MIN_LONG_EDGE) {
        break;
      }

      const scale = Math.max(
        MIN_LONG_EDGE / longEdge,
        Math.min(0.85, Math.sqrt(targetBytes / result.size) * 0.9),
      );
      const nextWidth = Math.max(1, Math.floor(width * scale));
      const nextHeight = Math.max(1, Math.floor(height * scale));

      if (nextWidth === width && nextHeight === height) {
        break;
      }

      width = nextWidth;
      height = nextHeight;
    }
  } finally {
    bitmap.close();
  }

  if (!result) {
    throw new Error("Image compression did not produce a result.");
  }

  return { blob: result, width, height };
}
