import 'dotenv/config';
import { prisma } from '@giro-alvinegro/database';

const [slug, publicUrl, altText, widthArgument = '1600', heightArgument = '900'] = process.argv.slice(2);
if (!slug || !publicUrl || !altText) {
  throw new Error('Uso: npm run media:attach -- <slug> <url-publica> <texto-alternativo> [largura] [altura]');
}
if (!publicUrl.startsWith('/images/') || publicUrl.includes('..')) {
  throw new Error('A URL deve apontar para um arquivo seguro em /images/ do portal.');
}
const width = Number(widthArgument);
const height = Number(heightArgument);
if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
  throw new Error('Largura e altura devem ser números inteiros positivos.');
}
const mimeType = publicUrl.endsWith('.svg') ? 'image/svg+xml' : publicUrl.endsWith('.webp') ? 'image/webp' : publicUrl.endsWith('.png') ? 'image/png' : 'image/jpeg';
const storageKey = publicUrl.slice(1);

try {
  await prisma.$transaction(async (transaction) => {
    const article = await transaction.article.findUnique({ where: { slug } });
    if (!article) throw new Error(`Matéria não encontrada: ${slug}`);
    const idempotencyKey = `article-media:${article.id}:${storageKey}`;
    if (await transaction.auditLog.findUnique({ where: { idempotencyKey }, select: { id: true } })) return;
    const media = await transaction.mediaAsset.upsert({
      where: { storageKey },
      update: { publicUrl, altText, width, height, mimeType, licenseType: 'OWNED', licenseSource: 'Ilustração original criada para o Giro Alvinegro.' },
      create: { storageKey, publicUrl, altText, width, height, mimeType, licenseType: 'OWNED', licenseSource: 'Ilustração original criada para o Giro Alvinegro.' },
    });
    const changed = await transaction.article.updateMany({ where: { id: article.id, version: article.version }, data: { heroMediaId: media.id, version: { increment: 1 } } });
    if (changed.count !== 1) throw new Error('A matéria foi alterada durante a vinculação da imagem.');
    const lastVersion = await transaction.articleVersion.aggregate({ where: { articleId: article.id }, _max: { version: true } });
    await transaction.articleVersion.create({ data: { articleId: article.id, version: (lastVersion._max.version ?? 0) + 1, title: article.title, subtitle: article.subtitle, summary: article.summary, content: article.content, changeReason: 'Capa editorial original vinculada à matéria.' } });
    await transaction.auditLog.create({ data: { action: 'article.media.attached', targetType: 'article', targetId: article.id, idempotencyKey, metadata: { storageKey, licenseType: 'OWNED' } } });
  });
  process.stdout.write(`Imagem vinculada à matéria ${slug}.\n`);
} finally {
  await prisma.$disconnect();
}
