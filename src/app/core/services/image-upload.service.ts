import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class ImageUploadService {
  // Decode, resize and re-encode a small raster avatar without sending it to another service.
  async uploadImage(file: File) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2097152)
      throw new Error('Choose a PNG, JPG or WebP under 2 MB.');
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      const width = Math.min(bitmap.width, bitmap.height);
      canvas
        .getContext('2d')!
        .drawImage(
          bitmap,
          (bitmap.width - width) / 2,
          (bitmap.height - width) / 2,
          width,
          width,
          0,
          0,
          192,
          192,
        );
      const url = canvas.toDataURL('image/jpeg', 0.78);
      if (url.length >= 70000) throw new Error('Try a smaller image.');
      return { url };
    } finally {
      bitmap.close();
    }
  }
}
