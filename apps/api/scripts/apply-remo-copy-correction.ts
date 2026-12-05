import 'dotenv/config';
import { prisma } from '@giro-alvinegro/database';

const slug = 'corinthians-vence-remo-garante-vaga-sul-americana-2026';
const idempotencyKey = `editorial-correction:${slug}:match-report-v2`;
const reason = 'Ampliação da matéria com a sequência dos lances, contexto da tabela e texto editorial; fontes reunidas ao final.';
const content = `O Corinthians fechou o Campeonato Brasileiro de 2026 com uma vitória convincente fora de casa. Na noite de quarta-feira (2), o Timão venceu o Remo por 3 a 0 no Mangueirão, em Belém, pela 38ª e última rodada. Depois de um primeiro tempo sem gols, Matheus Bidu, Yuri Alberto e Kaio César marcaram na etapa final.

O resultado encerrou a campanha corinthiana com 47 pontos e a 12ª colocação. A posição confirmou a permanência na Série A e garantiu ao clube uma vaga na Copa Sul-Americana de 2027. O Remo já entrou em campo rebaixado e concluiu o campeonato na vice-lanterna, com 32 pontos.

## Um primeiro tempo de chances dos dois lados

O Corinthians começou buscando o gol. Aos cinco minutos, Yuri Alberto finalizou para fora depois de aproveitar uma sobra de cobrança de falta de Rodrigo Garro. Matheus Bidu também arriscou de fora da área, e Kaio César teve uma tentativa cruzada defendida por Marcelo Rangel. Mais tarde, o Remo respondeu em uma falta de Marlon, afastada por Hugo Souza.

O intervalo chegou sem alteração no placar, mas o jogo ganhou velocidade na volta. O Remo teve uma finalização de Picco logo no início da etapa complementar. Na resposta corinthiana, Breno Bidon recuperou a bola e acionou Kaio César, que cortou para o meio e bateu rente à trave.

## Três gols em 23 minutos

A abertura do placar veio aos 22 minutos do segundo tempo. Garro cobrou escanteio, Yuri Alberto desviou de cabeça e Matheus Bidu apareceu na pequena área para completar. Cinco minutos depois, Garro avançou pelo meio e encontrou Yuri. O camisa 9 bateu rasteiro, no canto esquerdo de Marcelo Rangel, e ampliou.

O terceiro saiu aos 45 minutos. Vitinho cruzou rasteiro e Kaio César finalizou de primeira, no contrapé do goleiro, para fechar o resultado. A sequência transformou o domínio corinthiano da etapa final em uma vitória por três gols e deu ao time um encerramento positivo para a campanha nacional.

## Corinthians garante calendário continental

Com 47 pontos e a 12ª posição, o Corinthians assegurou a classificação para a Sul-Americana de 2027. A vitória também confirmou a permanência na elite nacional. Para o Remo, o jogo marcou o fim de sua participação na Série A após a equipe já ter confirmado o rebaixamento.

O placar no Mangueirão ficou definido por três jogadas diferentes: a bola parada de Garro no primeiro gol, a construção pelo meio no segundo e o cruzamento de Vitinho no último. Os melhores momentos estão incorporados nesta página, com o vídeo publicado pela ge TV.`;

try {
  await prisma.$transaction(async (transaction) => {
    if (await transaction.auditLog.findUnique({ where: { idempotencyKey }, select: { id: true } })) return;
    const article = await transaction.article.findUnique({ where: { slug } });
    if (!article || article.status !== 'PUBLISHED') throw new Error('A matéria publicada não foi encontrada.');
    const changed = await transaction.article.updateMany({ where: { id: article.id, version: article.version, status: 'PUBLISHED' }, data: { content, version: { increment: 1 } } });
    if (changed.count !== 1) throw new Error('A matéria foi alterada durante a correção; nenhuma alteração foi aplicada.');
    const priorVersions = await transaction.articleVersion.aggregate({ where: { articleId: article.id }, _max: { version: true } });
    await transaction.articleVersion.create({ data: { articleId: article.id, version: (priorVersions._max.version ?? 0) + 1, title: article.title, subtitle: article.subtitle, summary: article.summary, content, changeReason: reason } });
    await transaction.auditLog.create({ data: { action: 'article.corrected', targetType: 'article', targetId: article.id, idempotencyKey, metadata: { reason, fields: 'content' } } });
  });
  process.stdout.write('Texto editorial atualizado com histórico de versão.\n');
} finally {
  await prisma.$disconnect();
}
