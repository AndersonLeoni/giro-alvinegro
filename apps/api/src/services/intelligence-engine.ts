import { createHash } from 'node:crypto';
import { prisma } from '@giro-alvinegro/database';
import { ApiError } from '../lib/errors.js';

const stopWords = new Set([
  'a', 'ao', 'aos', 'as', 'com', 'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'entre', 'na', 'nas', 'no', 'nos', 'o', 'os', 'para', 'por', 'que', 'um', 'uma',
  'corinthians', 'timao', 'timão', 'clube', 'time', 'jogador', 'jogadores', 'sobre', 'apos', 'após', 'tem', 'ter', 'vai', 'pode', 'diz', 'veja', 'saiba',
  'confirma', 'confirmou', 'anuncia', 'anunciou', 'contrata', 'contratacao', 'negocia', 'negociacao', 'renova', 'renovacao', 'acerta', 'acertou', 'fecha', 'fechou', 'avanca', 'avancou', 'proposta', 'reforco', 'vence', 'venceu', 'derrota', 'perde', 'perdeu', 'empata', 'empatou',
]);
const activeProcessing = new Set<string>();

function normalizeTitle(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function titleTokens(value: string) {
  return new Set(normalizeTitle(value).split(/\s+/u).filter((token) => token.length >= 3 && !stopWords.has(token)));
}

function compareTitles(left: string, right: string) {
  const leftTokens = titleTokens(left);
  const rightTokens = titleTokens(right);
  if (!leftTokens.size || !rightTokens.size) return { score: 0, overlap: 0 };
  const overlap = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  return { score: overlap / (leftTokens.size + rightTokens.size - overlap), overlap };
}

function classifyTopic(title: string) {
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

function digestTitle(title: string) {
  return createHash('sha256').update(normalizeTitle(title)).digest('hex');
}

function isSerializationConflict(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'P2034');
}

export async function processRawArticle(rawArticleId: string) {
  if (activeProcessing.has(rawArticleId)) throw new ApiError(409, 'PROCESSING_IN_PROGRESS', 'Este item já está sendo processado');
  activeProcessing.add(rawArticleId);
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await prisma.$transaction(async (transaction) => {
          const raw = await transaction.rawArticle.findUnique({
            where: { id: rawArticleId },
            include: { source: { select: { id: true, name: true } }, clusters: { take: 1, orderBy: { assignedAt: 'desc' }, select: { storyClusterId: true, similarity: true } } },
          });
          if (!raw) throw new ApiError(404, 'NOT_FOUND', 'Item coletado não encontrado');
          if (raw.status !== 'DISCOVERED') return { rawArticleId, status: raw.status, clusterId: raw.clusters[0]?.storyClusterId ?? null, similarity: raw.clusters[0]?.similarity ?? null, repeated: true };

          const tokens = titleTokens(raw.title);
          if (tokens.size === 0) {
            await transaction.rawArticle.updateMany({ where: { id: raw.id, status: 'DISCOVERED' }, data: { status: 'QUARANTINED' } });
            return { rawArticleId, status: 'QUARANTINED', clusterId: null, similarity: null, repeated: false };
          }

          const existingCanonical = raw.canonicalUrl ? await transaction.rawArticle.findFirst({
            where: {
              id: { not: raw.id }, canonicalUrl: raw.canonicalUrl, status: { not: 'DUPLICATE' },
              clusters: { some: { cluster: { status: { in: ['OPEN', 'MONITORING'] } } } },
            },
            include: { clusters: { take: 1, orderBy: { assignedAt: 'desc' } } },
          }) : null;

          const topicKey = classifyTopic(raw.title);
          let clusterId = existingCanonical?.clusters[0]?.storyClusterId ?? null;
          let similarity: number | null = existingCanonical ? 1 : null;
          let isDuplicate = Boolean(existingCanonical);

          if (!clusterId) {
            const candidates = await transaction.storyCluster.findMany({
              where: { status: { in: ['OPEN', 'MONITORING'] }, lastUpdatedAt: { gte: new Date(Date.now() - 72 * 60 * 60_000) }, ...(topicKey ? { OR: [{ topicKey }, { topicKey: null }] } : { topicKey: null }) },
              include: { rawArticles: { take: 30, orderBy: { assignedAt: 'desc' }, include: { rawArticle: { select: { title: true, status: true } } } } },
              orderBy: { lastUpdatedAt: 'desc' }, take: 250,
            });
            let best: { id: string; score: number; exactHeadline: boolean } | null = null;
            for (const candidate of candidates) {
              const score = Math.max(0, ...candidate.rawArticles.map(({ rawArticle: existing }) => compareTitles(raw.title, existing.title).score));
              const overlap = Math.max(0, ...candidate.rawArticles.map(({ rawArticle: existing }) => compareTitles(raw.title, existing.title).overlap));
              const exactHeadline = candidate.rawArticles.some(({ rawArticle: existing }) => existing.status !== 'DUPLICATE' && normalizeTitle(existing.title) === normalizeTitle(raw.title));
              if ((score >= 0.45 && overlap >= 2 || exactHeadline) && (!best || score > best.score || score === best.score && exactHeadline && !best.exactHeadline)) best = { id: candidate.id, score, exactHeadline };
            }
            if (best) { clusterId = best.id; similarity = best.score; isDuplicate = best.exactHeadline; }
          }

          if (!clusterId) {
            const cluster = await transaction.storyCluster.create({ data: { subject: raw.title, topicKey } });
            clusterId = cluster.id;
            isDuplicate = false;
          } else {
            await transaction.storyCluster.update({ where: { id: clusterId }, data: { lastUpdatedAt: new Date(), ...(topicKey ? { topicKey } : {}), ...(similarity !== null ? { confidence: Math.round(similarity * 100) } : {}) } });
          }

          const nextStatus = isDuplicate ? 'DUPLICATE' : 'ASSIGNED';
          const changed = await transaction.rawArticle.updateMany({ where: { id: raw.id, status: 'DISCOVERED' }, data: { status: nextStatus } });
          if (changed.count !== 1) throw Object.assign(new Error('ALREADY_PROCESSED'), { code: 'P2034' });

          await transaction.clusterArticle.create({ data: { storyClusterId: clusterId, rawArticleId: raw.id, similarity } });
          const normalizedHash = digestTitle(raw.title);
          const claim = await transaction.factClaim.upsert({
            where: { storyClusterId_normalizedHash: { storyClusterId: clusterId, normalizedHash } },
            update: {},
            create: { storyClusterId: clusterId, text: raw.title, normalizedHash, classification: 'UNVERIFIED' },
          });
          await transaction.claimEvidence.upsert({
            where: { factClaimId_rawArticleId: { factClaimId: claim.id, rawArticleId: raw.id } },
            update: {},
            create: { factClaimId: claim.id, rawArticleId: raw.id, stance: 'MENTIONS', excerpt: (raw.contentExcerpt || raw.title).slice(0, 500) },
          });

          return { rawArticleId, status: nextStatus, clusterId, similarity, repeated: false };
        }, { isolationLevel: 'Serializable' });
      } catch (error) {
        if (isSerializationConflict(error) && attempt < 2) continue;
        if (isSerializationConflict(error)) return { rawArticleId, status: 'DISCOVERED', clusterId: null, similarity: null, repeated: true };
        throw error;
      }
    }
    return { rawArticleId, status: 'DISCOVERED', clusterId: null, similarity: null, repeated: true };
  } finally {
    activeProcessing.delete(rawArticleId);
  }
}

export async function processPendingRawArticles(limit = 50) {
  const pending = await prisma.rawArticle.findMany({ where: { status: 'DISCOVERED' }, orderBy: [{ fetchedAt: 'asc' }, { id: 'asc' }], take: Math.min(Math.max(limit, 1), 100), select: { id: true } });
  const results = [];
  for (const item of pending) {
    try { results.push(await processRawArticle(item.id)); }
    catch { results.push({ rawArticleId: item.id, status: 'FAILED', clusterId: null, similarity: null, repeated: false }); }
  }
  return { processed: results.length, assigned: results.filter(({ status }) => status === 'ASSIGNED').length, duplicates: results.filter(({ status }) => status === 'DUPLICATE').length, quarantined: results.filter(({ status }) => status === 'QUARANTINED').length, failed: results.filter(({ status }) => status === 'FAILED').length };
}
