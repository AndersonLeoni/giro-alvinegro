import { GoogleGenAI } from '@google/genai';
import { environment } from '../config.js';

export const embeddingDimensions = 768;

export function validEmbedding(values: unknown): values is number[] {
  return Array.isArray(values)
    && values.length === embeddingDimensions
    && values.every((value) => typeof value === 'number' && Number.isFinite(value))
    && values.some((value) => value !== 0);
}

export async function embedRawArticle(title: string, excerpt: string | null): Promise<number[] | null> {
  if (!environment.GEMINI_API_KEY) return null;

  try {
    const ai = new GoogleGenAI({
      apiKey: environment.GEMINI_API_KEY,
      httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } },
    });
    const response = await ai.models.embedContent({
      model: environment.GEMINI_EMBEDDING_MODEL,
      contents: `${title}\n${excerpt?.slice(0, 2_000) ?? ''}`,
      config: {
        taskType: 'RETRIEVAL_DOCUMENT',
        title: title.slice(0, 200),
        outputDimensionality: embeddingDimensions,
      },
    });
    const values = response.embeddings?.[0]?.values;
    if (!validEmbedding(values)) {
      console.warn('Gemini retornou embedding inválido; agrupamento lexical será usado.');
      return null;
    }
    return values;
  } catch {
    console.warn('Não foi possível gerar embedding; agrupamento lexical será usado.');
    return null;
  }
}
