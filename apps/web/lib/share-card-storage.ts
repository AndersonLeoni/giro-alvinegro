import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

export type ShareCardFormat = 'og' | 'feed' | 'story';

type ShareCardKey = { slug: string; format: ShareCardFormat; templateVersion: string };
type StoredCard = { image: Buffer; imageHash: string };

const inFlight = new Map<string, Promise<StoredCard>>();
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function getStoragePath({ slug, format, templateVersion }: ShareCardKey): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('SLUG_INVALIDO');
  if (!['og', 'feed', 'story'].includes(format)) throw new Error('FORMATO_INVALIDO');
  if (!/^ga-v[1-9]\d*$/.test(templateVersion)) throw new Error('VERSAO_INVALIDA');
  const root = resolve(process.env.SHARE_CARD_STORAGE_DIR ?? resolve(process.cwd(), '.share-cards'));
  return resolve(root, `${slug}-${templateVersion}-${format}.png`);
}

function toStoredCard(image: Buffer): StoredCard {
  if (image.byteLength < pngSignature.length || !image.subarray(0, pngSignature.length).equals(pngSignature)) {
    throw new Error('SHARE_CARD_PNG_INVALIDO');
  }
  return { image, imageHash: createHash('sha256').update(image).digest('hex') };
}

async function readExisting(path: string): Promise<StoredCard | null> {
  try {
    const image = await readFile(path);
    if (image.byteLength > 15 * 1024 * 1024 || !image.subarray(0, pngSignature.length).equals(pngSignature)) {
      await unlink(path).catch(() => undefined);
      return null;
    }
    return toStoredCard(image);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
    throw error;
  }
}

/** Reuses persistent PNGs and coalesces concurrent first renders for the same template. */
export async function getOrCreateStoredShareCard(key: ShareCardKey, render: () => Promise<Buffer>): Promise<StoredCard> {
  const path = getStoragePath(key);
  const existing = await readExisting(path);
  if (existing) return existing;

  const pending = inFlight.get(path);
  if (pending) return pending;

  const operation = (async () => {
    const latest = await readExisting(path);
    if (latest) return latest;

    const card = toStoredCard(await render());
    await mkdir(dirname(path), { recursive: true });
    const temporaryPath = `${path}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, card.image, { flag: 'wx', mode: 0o600 });
    try {
      await rename(temporaryPath, path);
    } catch (error) {
      await unlink(temporaryPath).catch(() => undefined);
      const concurrent = await readExisting(path);
      if (concurrent) return concurrent;
      throw error;
    }
    return card;
  })();

  inFlight.set(path, operation);
  try {
    return await operation;
  } finally {
    inFlight.delete(path);
  }
}
