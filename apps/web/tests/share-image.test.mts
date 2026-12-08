import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import sharp from 'sharp';
import { getLocalShareImageDataUrl } from '../lib/share-image.ts';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

test('rasteriza arte SVG local para PNG nos cards sem repetir o texto incorporado', async () => {
  const dataUrl = await getLocalShareImageDataUrl('/images/corinthians-remo-2026.svg');
  assert.ok(dataUrl?.startsWith('data:image/png;base64,'));

  const png = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
  const metadata = await sharp(png).metadata();
  assert.equal(metadata.format, 'png');
  assert.ok((metadata.width ?? 0) > 0);
  assert.ok((metadata.height ?? 0) > 0);
});

test('mantém arte raster local e rejeita caminhos fora da pasta pública de imagens', async () => {
  const raster = await getLocalShareImageDataUrl('/images/articles/corinthians-fluminense-copinha-2026.png');
  assert.ok(raster?.startsWith('data:image/png;base64,'));

  assert.equal(await getLocalShareImageDataUrl('https://example.com/photo.png'), null);
  assert.equal(await getLocalShareImageDataUrl('/images/../secret.png'), null);
});
