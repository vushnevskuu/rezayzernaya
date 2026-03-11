export type ResizeMode = 'contain' | 'cover';

export interface TargetSize {
  width: number;
  height: number;
  id?: string;
}

export interface ResizeResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

/**
 * Resize/crop image to target dimensions using Canvas.
 * contain = fit whole image, possible letterboxing
 * cover = fill target, crop center
 */
export async function resizeImage(
  image: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  mode: ResizeMode = 'cover'
): Promise<ResizeResult> {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2d context unavailable');

  const sw = image.naturalWidth;
  const sh = image.naturalHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = sw;
  let sHeight = sh;
  let dx = 0;
  let dy = 0;
  let dWidth = targetWidth;
  let dHeight = targetHeight;

  if (mode === 'cover') {
    const scale = Math.max(targetWidth / sw, targetHeight / sh);
    sWidth = targetWidth / scale;
    sHeight = targetHeight / scale;
    sx = (sw - sWidth) / 2;
    sy = (sh - sHeight) / 2;
  } else {
    const scale = Math.min(targetWidth / sw, targetHeight / sh);
    dWidth = sw * scale;
    dHeight = sh * scale;
    dx = (targetWidth - dWidth) / 2;
    dy = (targetHeight - dHeight) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(image, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to create blob'))),
      'image/png'
    );
  });

  return {
    blob,
    url: URL.createObjectURL(blob),
    width: targetWidth,
    height: targetHeight,
  };
}

/**
 * Load image from File into HTMLImageElement
 */
export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}
