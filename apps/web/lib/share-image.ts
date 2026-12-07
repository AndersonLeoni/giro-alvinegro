import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';

const supportedImageTypes: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

/** Embeds only project-local, public raster artwork into server-rendered share cards. */
export async function getLocalShareImageDataUrl(publicUrl: string | null | undefined): Promise<string | null> {
  if (!publicUrl?.startsWith('/images/')) return null;

  const extension = publicUrl.slice(publicUrl.lastIndexOf('.')).toLowerCase();
  const mimeType = supportedImageTypes[extension];
  if (!mimeType || publicUrl.includes('..') || publicUrl.includes('\\')) return null;

  const publicDirectory = resolve(process.cwd(), 'public');
  const filePath = resolve(publicDirectory, publicUrl.slice(1));
  const fromPublicDirectory = relative(publicDirectory, filePath);
  if (isAbsolute(fromPublicDirectory) || fromPublicDirectory === '..' || fromPublicDirectory.startsWith(`..${sep}`)) return null;

  try {
    const image = await readFile(filePath);
    return `data:${mimeType};base64,${image.toString('base64')}`;
  } catch (error) {
    console.error('[share-image] Não foi possível carregar a arte local da matéria.', error instanceof Error ? error.name : 'UnknownError');
    return null;
  }
}
