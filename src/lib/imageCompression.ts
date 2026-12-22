export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  byteSize: number;
  mimeType: string;
}

const MAX_DIMENSION = 1200;
const WEBP_QUALITY = 0.78;

function estimateBase64Bytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  return Math.floor((base64.length * 3) / 4);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to decode image.'));
    image.src = src;
  });
}

async function decodeImageSource(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      void 0;
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(objectUrl);
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function renderScaledCanvas(
  file: File,
  maxDimension: number
): Promise<{ canvas: HTMLCanvasElement | null; width: number; height: number }> {
  const decoded = await decodeImageSource(file);
  try {
    const longestSide = Math.max(decoded.width, decoded.height);
    const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
    const targetWidth = Math.max(1, Math.round(decoded.width * scale));
    const targetHeight = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      return {
        canvas: null,
        width: decoded.width,
        height: decoded.height,
      };
    }

    context.drawImage(decoded.source, 0, 0, targetWidth, targetHeight);
    return { canvas, width: targetWidth, height: targetHeight };
  } finally {
    decoded.cleanup();
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image blob.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}

export async function compressImageToWebP(
  file: File,
  maxDimension: number = MAX_DIMENSION,
  quality: number = WEBP_QUALITY
): Promise<CompressedImageResult> {
  const { canvas, width, height } = await renderScaledCanvas(file, maxDimension);
  if (!canvas) {
    const dataUrl = await blobToDataUrl(file);
    return {
      dataUrl,
      width,
      height,
      byteSize: estimateBase64Bytes(dataUrl),
      mimeType: file.type || 'image/jpeg',
    };
  }

  const webpUrl = canvas.toDataURL('image/webp', quality);
  const finalUrl = webpUrl.startsWith('data:image/webp')
    ? webpUrl
    : canvas.toDataURL('image/jpeg', quality);
  const mimeType = finalUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';

  return {
    dataUrl: finalUrl,
    width,
    height,
    byteSize: estimateBase64Bytes(finalUrl),
    mimeType,
  };
}

export async function compressImageToWebPFile(
  file: File,
  maxDimension: number = MAX_DIMENSION,
  quality: number = WEBP_QUALITY
): Promise<File> {
  const { canvas } = await renderScaledCanvas(file, maxDimension);
  if (!canvas) {
    return file;
  }

  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  const finalBlob = webpBlob ?? (await canvasToBlob(canvas, 'image/jpeg', quality));
  if (!finalBlob) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
  const ext = finalBlob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([finalBlob], `${baseName}.${ext}`, {
    type: finalBlob.type,
  });
}
