/**
 * Client-side square cropping & image compression using Canvas.
 * Keeps uploads fast and small (<60 KB) even for high-res phone camera shots.
 */

export function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => resolve({ img, dataUrl: e.target.result });
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Crops the image centered (with optional pan offsets & zoom) and exports a compressed JPEG File + DataURL.
 */
export async function cropAndCompressImage(
  img,
  {
    outputSize = 400,
    zoom = 1,
    offsetX = 0, // -0.5 to 0.5 normalized pan
    offsetY = 0, // -0.5 to 0.5 normalized pan
    quality = 0.85,
    fileName = 'avatar.jpg',
  } = {}
) {
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');

  const minSide = Math.min(img.width, img.height);
  const cropSide = minSide / Math.max(1, zoom);

  const maxShiftX = (img.width - cropSide) / 2;
  const maxShiftY = (img.height - cropSide) / 2;

  const sx = Math.max(0, Math.min(img.width - cropSide, (img.width - cropSide) / 2 - offsetX * maxShiftX * 2));
  const sy = Math.max(0, Math.min(img.height - cropSide, (img.height - cropSide) / 2 - offsetY * maxShiftY * 2));

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outputSize, outputSize);
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, outputSize, outputSize);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  const compressedFile = blob ? new File([blob], fileName, { type: 'image/jpeg' }) : null;

  return { dataUrl, file: compressedFile };
}

export async function compressAlbumPhoto(file, maxDimension = 1000, quality = 0.82) {
  const { img } = await loadImageFromFile(file);
  const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const w = Math.round(img.width * ratio);
  const h = Math.round(img.height * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  const compressedFile = blob
    ? new File([blob], (file.name || 'photo').replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' })
    : file;

  return { dataUrl, file: compressedFile };
}
