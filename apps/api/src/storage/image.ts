import sharp from 'sharp';

const MAX_SIDE_PX = 2000;
const MAX_INPUT_PIXELS = 50_000_000;

// Only these decoders may run, so other formats (such as SVG) are refused whatever a file is called.
sharp.block({ operation: ['VipsForeignLoad'] });
sharp.unblock({
  operation: ['VipsForeignLoadJpeg', 'VipsForeignLoadPng', 'VipsForeignLoadWebp'],
});

export interface ProcessedImage {
  content: Buffer;
  mimeType: 'image/webp';
  width: number;
  height: number;
}

/**
 * Reads the actual picture and saves it again as a reasonably sized WebP. This proves the file is an
 * image and drops hidden data, such as the GPS position phones add. Returns undefined if unreadable.
 */
export async function processImage(file: Buffer): Promise<ProcessedImage | undefined> {
  try {
    const { data, info } = await sharp(file, { limitInputPixels: MAX_INPUT_PIXELS })
      .autoOrient()
      .resize({ width: MAX_SIDE_PX, height: MAX_SIDE_PX, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { content: data, mimeType: 'image/webp', width: info.width, height: info.height };
  } catch {
    return undefined;
  }
}
