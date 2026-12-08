import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { environment } from '../config.js';

export type EditorialArtwork = {
  storageKey: string;
  publicUrl: string;
  altText: string;
  sha256: string;
  width: number;
  height: number;
};

export async function generateEditorialArtwork(input: { title: string; summary: string; category: string }): Promise<EditorialArtwork> {
  if (!environment.GEMINI_API_KEY) throw new Error('IMAGE_PROVIDER_NOT_CONFIGURED');
  const ai = new GoogleGenAI({ apiKey: environment.GEMINI_API_KEY, httpOptions: { timeout: 180_000, retryOptions: { attempts: 1 } } });
  const response = await ai.interactions.create({
    model: environment.GEMINI_IMAGE_MODEL,
    input: `Crie uma arte editorial original horizontal 16:9 para uma reportagem esportiva independente brasileira. Tema da editoria: ${input.category}. Manchete: ${input.title}. Resumo factual: ${input.summary}. Ilustre visualmente apenas o assunto geral, sem tentar reencenar um fato como se fosse fotografia documental. Use linguagem visual jornalística, profissional e sóbria; sem texto, sem marcas, sem escudos de clubes e sem representar pessoas reais. Não invente uniforme, placar, falas ou detalhes específicos. A imagem será a arte de capa individual desta matéria.`,
    response_format: { type: 'image', aspect_ratio: '16:9', image_size: '1K', mime_type: 'image/png' },
    store: false,
  });
  const image = response.output_image;
  if (response.status !== 'completed' || image?.mime_type !== 'image/png' || !image.data) throw new Error('IMAGE_PROVIDER_INVALID_OUTPUT');
  const bytes = Buffer.from(image.data, 'base64');
  if (bytes.length < 20_000 || bytes.length > 12_000_000 || !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error('IMAGE_PROVIDER_INVALID_OUTPUT');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width < 800 || height < 450 || Math.abs(width / height - 16 / 9) > 0.08) throw new Error('IMAGE_PROVIDER_INVALID_OUTPUT');

  const filename = `${randomUUID()}.png`;
  const storageKey = `media/articles/${filename}`;
  const directory = join(environment.ARTICLE_MEDIA_STORAGE_DIR, 'articles');
  await mkdir(directory, { recursive: true });
  const temporaryPath = join(directory, `${filename}.tmp`);
  const targetPath = join(directory, filename);
  await writeFile(temporaryPath, bytes, { flag: 'wx' });
  await rename(temporaryPath, targetPath);

  return {
    storageKey,
    publicUrl: `/media/articles/${filename}`,
    altText: `Ilustração editorial original para: ${input.title}`,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    width,
    height,
  };
}
