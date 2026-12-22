export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  byteSize: number;
  mimeType: string;
}

const MAX_DIMENSION = 1200;
const WEBP_QUALITY = 0.8;

function estimateBase64Bytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  return Math.floor((base64.length * 3) / 4);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to decode image.'));
    image.src = src;
  });
}

async function renderScaledCanvas(
  file: File,
  maxDimension: number
): Promise<{ canvas: HTMLCanvasElement | null; sourceUrl: string; width: number; height: number }> {
  const sourceUrl = await readFileAsDataUrl(file);
  const image = await loadImage(sourceUrl);

  const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
  const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
  const targetWidth = Math.max(1, Math.round(image.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const context = canvas.getContext('2d');
  if (!context) {
    return {
      canvas: null,
      sourceUrl,
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  }

  context.drawImage(image, 0, 0, targetWidth, targetHeight);
  return { canvas, sourceUrl, width: targetWidth, height: targetHeight };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressImageToWebP(
  file: File,
  maxDimension: number = MAX_DIMENSION,
  quality: number = WEBP_QUALITY
): Promise<CompressedImageResult> {
  const { canvas, sourceUrl, width, height } = await renderScaledCanvas(file, maxDimension);
  if (!canvas) {
    return {
      dataUrl: sourceUrl,
      width,
      height,
      byteSize: estimateBase64Bytes(sourceUrl),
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
