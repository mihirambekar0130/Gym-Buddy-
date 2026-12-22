export interface PreparedImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  thumbnailDataUrl: string;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

function resizeToDataUrl(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    const scale = maxDimension / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function prepareImageFile(file: File): Promise<PreparedImage> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(rawDataUrl);
  const optimizedDataUrl = resizeToDataUrl(img, 1280, 0.84);
  const thumbnailDataUrl = resizeToDataUrl(img, 240, 0.72);
  const base64 = optimizedDataUrl.split(',')[1] ?? '';

  return {
    dataUrl: optimizedDataUrl,
    base64,
    mimeType: 'image/jpeg',
    thumbnailDataUrl,
  };
}

export async function prepareImageFromUrl(url: string): Promise<PreparedImage> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Could not load sample image.');
  }
  const blob = await res.blob();
  const file = new File([blob], 'sample.jpg', {
    type: blob.type || 'image/jpeg',
  });
  return prepareImageFile(file);
}
