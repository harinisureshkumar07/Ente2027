export interface ResizedJpegResult {
  blob: Blob;
  width: number;
  height: number;
  byteSize: number;
  mimeType: "image/jpeg";
}

function renderResizedCanvas(
  img: HTMLImageElement
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const maxSide = 640;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
  }
  return { canvas, width, height };
}

/**
 * Resizes an uploaded image file so its longest side is at most 640px and
 * encodes it as a JPEG Blob (quality 0.82) for private Supabase Storage upload.
 */
export function resizeImageFileToJpegBlob(
  file: File
): Promise<ResizedJpegResult> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const { canvas, width, height } = renderResizedCanvas(img);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error("Failed to encode image as JPEG."));
              return;
            }
            resolve({
              blob,
              width,
              height,
              byteSize: blob.size,
              mimeType: "image/jpeg",
            });
          },
          "image/jpeg",
          0.82
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

/**
 * Resizes an uploaded image file so its longest side is at most 640px and
 * encodes it as JPEG (quality 0.82) data URL.
 */
export function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const { canvas } = renderResizedCanvas(img);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
