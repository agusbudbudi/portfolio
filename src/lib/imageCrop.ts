// Crops an image to a fixed aspect (16:9 for product galleries) in the browser,
// resizes it and re-encodes to WebP before /api/upload. The crop geometry is
// pure (cropRect) so the admin preview and the canvas output always match.

export const PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png'] as const;
export const PRODUCT_IMAGE_RATIO = 16 / 9;
export const PRODUCT_IMAGE_WIDTH = 1600;

/** Where the crop sits: zoom ≥ 1, x/y in 0..1 (0 = left/top edge, 1 = right/bottom edge). */
export interface CropState { zoom: number; x: number; y: number }

export interface CropRect { sx: number; sy: number; sw: number; sh: number }

/** The source rectangle for a crop of `ratio` out of a w × h image. */
export function cropRect(w: number, h: number, ratio: number, { zoom, x, y }: CropState): CropRect {
  let sw = w;
  let sh = w / ratio;
  if (sh > h) { sh = h; sw = h * ratio; }
  const z = Math.max(1, zoom);
  sw /= z;
  sh /= z;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { sx: clamp(x) * (w - sw), sy: clamp(y) * (h - sh), sw, sh };
}

export interface CroppedImage { dataBase64: string; contentType: string; filename: string; width: number; height: number }

/** Draws the crop at most `maxWidth` wide and encodes it as WebP. */
export async function cropImage(img: HTMLImageElement, crop: CropState, filename: string, ratio = PRODUCT_IMAGE_RATIO, maxWidth = PRODUCT_IMAGE_WIDTH, quality = 0.82): Promise<CroppedImage> {
  const r = cropRect(img.naturalWidth, img.naturalHeight, ratio, crop);
  const width = Math.round(Math.min(maxWidth, r.sw));
  const height = Math.round(width / ratio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
  if (!blob) throw new Error('Gagal memproses gambar.');
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return { dataBase64, contentType: 'image/webp', filename: filename.replace(/\.[^./\\]+$/, '') + '.webp', width, height };
}
