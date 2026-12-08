import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { getOrCreateStoredShareCard } from '../lib/share-card-storage.ts';

test('persiste PNG de forma idempotente e reutiliza o arquivo em novas requisições', async () => {
  const storageDirectory = await mkdtemp(join(tmpdir(), 'giro-share-cards-'));
  process.env.SHARE_CARD_STORAGE_DIR = storageDirectory;
  try {
    const image = await sharp({ create: { width: 2, height: 2, channels: 4, background: '#111111' } }).png().toBuffer();
    let renders = 0;
    const key = { slug: 'corinthians-vence-remo', format: 'og' as const, templateVersion: 'ga-v2' };
    const first = await getOrCreateStoredShareCard(key, async () => { renders += 1; return image; });
    const second = await getOrCreateStoredShareCard(key, async () => { renders += 1; return image; });

    assert.equal(renders, 1);
    assert.equal(first.imageHash, second.imageHash);
    assert.deepEqual(first.image, second.image);
    assert.match(first.imageHash, /^[a-f0-9]{64}$/);
  } finally {
    delete process.env.SHARE_CARD_STORAGE_DIR;
    await rm(storageDirectory, { recursive: true, force: true });
  }
});

test('recusa slug inseguro antes de acessar o armazenamento', async () => {
  await assert.rejects(
    getOrCreateStoredShareCard({ slug: '../secrets', format: 'og', templateVersion: 'ga-v2' }, async () => Buffer.alloc(0)),
    /SLUG_INVALIDO/,
  );
});
