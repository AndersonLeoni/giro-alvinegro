import assert from 'node:assert/strict';
import { prisma } from '@giro-alvinegro/database';
import { processRawArticle } from '../src/services/intelligence-engine.js';

if (process.env.NODE_ENV === 'production') throw new Error('Este smoke test é restrito a ambientes locais.');
if (!process.env.GEMINI_API_KEY) throw new Error('Configure GEMINI_API_KEY para executar o smoke test semântico.');

const marker = `Zarco${crypto.randomUUID().replaceAll('-', '').slice(0, 8)}`;
const prefix = `Teste de integração semântica ${marker}`;
const source = await prisma.source.findFirst({ select: { id: true } });
if (!source) throw new Error('É necessária ao menos uma fonte cadastrada no banco local.');

const rawArticleIds: string[] = [];
try {
  const titles = [
    `Corinthians confirma contratação do atacante uruguaio ${marker}`,
    `Timão anuncia a chegada do uruguaio ${marker} para reforçar o ataque`,
  ];
  let lastResult: Awaited<ReturnType<typeof processRawArticle>> | undefined;

  for (const [index, title] of titles.entries()) {
    const rawArticle = await prisma.rawArticle.create({
      data: {
        sourceId: source.id,
        sourceUrl: `https://example.invalid/${encodeURIComponent(prefix)}/${index}`,
        canonicalUrl: `https://example.invalid/${encodeURIComponent(prefix)}/${index}`,
        title,
        contentExcerpt: `${prefix}. Conteúdo fictício, não é notícia e será removido ao final. O clube anunciou contratação de um atacante uruguaio para o elenco.`,
        status: 'DISCOVERED',
      },
      select: { id: true },
    });
    rawArticleIds.push(rawArticle.id);
    lastResult = await processRawArticle(rawArticle.id);
  }

  const rows = await prisma.rawArticle.findMany({
    where: { id: { in: rawArticleIds } },
    select: { status: true, clusters: { select: { storyClusterId: true, similarity: true } }, embeddings: { select: { dimensions: true } } },
  });
  assert.equal(rows.length, 2);
  assert.ok(rows.every((row) => row.embeddings[0]?.dimensions === 768), 'ambos os embeddings 768d devem ser persistidos');
  assert.equal(rows[0].clusters[0]?.storyClusterId, rows[1].clusters[0]?.storyClusterId, 'os títulos semanticamente similares devem compartilhar a pauta');
  assert.ok((lastResult?.similarity ?? 0) >= 0.82, 'o score semântico deve respeitar o corte conservador');
  console.log(JSON.stringify({ integration: 'passed', embeddings: 2, dimensions: 768, sharedCluster: true, semanticScore: lastResult?.similarity }));
} finally {
  const links = await prisma.clusterArticle.findMany({ where: { rawArticleId: { in: rawArticleIds } }, select: { storyClusterId: true } });
  const clusterIds = [...new Set(links.map(({ storyClusterId }) => storyClusterId))];
  await prisma.claimEvidence.deleteMany({ where: { rawArticleId: { in: rawArticleIds } } });
  if (clusterIds.length) await prisma.factClaim.deleteMany({ where: { storyClusterId: { in: clusterIds }, text: { in: [`Corinthians confirma contratação do atacante uruguaio ${marker}`, `Timão anuncia a chegada do uruguaio ${marker} para reforçar o ataque`] } } });
  await prisma.rawArticle.deleteMany({ where: { id: { in: rawArticleIds } } });
  if (clusterIds.length) await prisma.storyCluster.deleteMany({ where: { id: { in: clusterIds }, subject: { contains: marker }, rawArticles: { none: {} }, articles: { none: {} } } });
  await prisma.$disconnect();
}
