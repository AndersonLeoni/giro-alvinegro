import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import sharp from 'sharp';

const supportedImageTypes: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/png',
};

const shareImageCache = new Map<string, Promise<string | null>>();

/** Embeds only project-local artwork, rasterizing SVGs for server-rendered share cards. */
export async function getLocalShareImageDataUrl(publicUrl: string | null | undefined): Promise<string | null> {
  if (!publicUrl?.startsWith('/images/')) return null;

  const extension = publicUrl.slice(publicUrl.lastIndexOf('.')).toLowerCase();
  const mimeType = supportedImageTypes[extension];
  if (!mimeType || publicUrl.includes('..') || publicUrl.includes('\\')) return null;

  const cached = shareImageCache.get(publicUrl);
  if (cached) return cached;

  const publicDirectory = resolve(process.cwd(), 'public');
  const filePath = resolve(publicDirectory, publicUrl.slice(1));
  const fromPublicDirectory = relative(publicDirectory, filePath);
  if (isAbsolute(fromPublicDirectory) || fromPublicDirectory === '..' || fromPublicDirectory.startsWith(`..${sep}`)) return null;

  const imagePromise = (async () => {
    try {
      const image = await readFile(filePath);
      if (image.byteLength > 20 * 1024 * 1024) return null;
      let rasterInput = image;
      if (extension === '.svg') {
        const svg = image.toString('utf8');
        if (/(?:href\s*=\s*["']\s*(?:https?:|\/\/|data:)|url\(\s*["']?\s*(?:https?:|\/\/|data:))/i.test(svg)) return null;
        // Article SVGs may already contain a headline/score; keep the artwork and let the share template set its own copy.
        rasterInput = Buffer.from(svg.replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, ''));
      }
      const embeddableImage = extension === '.svg' ? await sharp(rasterInput, { density: 144 }).png().toBuffer() : image;
      return `data:${mimeType};base64,${embeddableImage.toString('base64')}`;
    } catch (error) {
      console.error('[share-image] Não foi possível carregar a arte local da matéria.', error instanceof Error ? error.name : 'UnknownError');
      return null;
    }
  })();
  shareImageCache.set(publicUrl, imagePromise);
  return imagePromise;
}
