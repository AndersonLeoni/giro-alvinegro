import { createHash } from 'node:crypto';

const stopWords = new Set([
  'a', 'ao', 'aos', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'entre', 'na', 'nas', 'no', 'nos', 'o', 'os', 'para', 'por', 'que', 'um', 'uma',
  'corinthians', 'timao', 'timão', 'clube', 'time', 'jogador', 'jogadores', 'sobre', 'apos', 'após', 'tem', 'ter', 'vai', 'pode', 'diz', 'veja', 'saiba',
  'confirma', 'confirmou', 'anuncia', 'anunciou', 'contrata', 'contratacao', 'negocia', 'negociacao', 'renova', 'renovacao', 'acerta', 'acertou', 'fecha', 'fechou', 'avanca', 'avancou', 'proposta', 'reforco', 'vence', 'venceu', 'derrota', 'perde', 'perdeu', 'empata', 'empatou',
]);

export function normalizeTitle(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function titleTokens(value: string) {
  return new Set(normalizeTitle(value).split(/\s+/u).filter((token) => token.length >= 3 && !stopWords.has(token)));
}

export function compareTitles(left: string, right: string) {
  const leftTokens = titleTokens(left);
  const rightTokens = titleTokens(right);
  if (!leftTokens.size || !rightTokens.size) return { score: 0, overlap: 0 };
  const overlap = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  return { score: overlap / (leftTokens.size + rightTokens.size - overlap), overlap };
}

export function shouldClusterByEmbedding(similarity: number | null | undefined, overlap: number) {
  return typeof similarity === 'number' && Number.isFinite(similarity) && similarity >= 0.82 && overlap >= 1;
}

export function classifyTopic(title: string) {
  const value = normalizeTitle(title);
  const rules: Array<[string, RegExp]> = [
    ['mercado-da-bola', /\b(contrata|contratacao|negocia|negociacao|reforco|transferencia|renovacao|emprestimo|mercado|acerta|acerto|proposta)\b/],
    ['resultados', /\b(vence|vitoria|derrota|empate|placar|goleia|eliminado|classifica|resultado)\b/],
    ['jogos', /\b(jogo|partida|confronto|rodada|brasileirao|libertadores|copa|paulista|classico|escalacao)\b/],
    ['futebol-feminino', /\b(feminino|brabas|braba|mulheres)\b/],
    ['categorias-de-base', /\b(base|sub ?(?:1[0-9]|2[0-3])|juniores|junior|copinha)\b/],
    ['bastidores', /\b(bastidor|vestiario|conselho|bastidores|treino|treinamento)\b/],
    ['clube', /\b(diretoria|presidente|tecnico|treinador|corinthians|timao)\b/],
  ];
  return rules.find(([, pattern]) => pattern.test(value))?.[0] ?? null;
}

export function digestTitle(title: string) {
  return createHash('sha256').update(normalizeTitle(title)).digest('hex');
}
