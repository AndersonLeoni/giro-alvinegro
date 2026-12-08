import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyTopic, compareTitles, digestTitle, normalizeTitle, shouldClusterByEmbedding } from '../src/services/intelligence-text.ts';
import { editorialDecision, weightedScore } from '../src/services/evaluation-score.ts';
import { emailSenderSchema } from '../src/lib/email-sender.ts';

test('aceita remetente de e-mail simples ou com nome de exibição', () => {
  assert.equal(emailSenderSchema.parse('noticias@giroalvinegro.com.br'), 'noticias@giroalvinegro.com.br');
  assert.equal(emailSenderSchema.parse('Giro Alvinegro <noticias@giroalvinegro.com.br>'), 'Giro Alvinegro <noticias@giroalvinegro.com.br>');
  assert.equal(emailSenderSchema.parse('"Giro Alvinegro" <noticias@giroalvinegro.com.br>'), '"Giro Alvinegro" <noticias@giroalvinegro.com.br>');
  assert.equal(emailSenderSchema.safeParse('Giro Alvinegro <inválido>').success, false);
});

test('normaliza acentos, pontuação e caixa antes de deduplicar títulos', () => {
  assert.equal(normalizeTitle('Vitória do Timão!'), 'vitoria do timao');
  assert.equal(digestTitle('Corinthians vence o Remo') , digestTitle('CORINTHIANS vence o Remo.'));
  assert.match(digestTitle('Uma pauta'), /^[a-f0-9]{64}$/);
});

test('mede sobreposição sem stopwords e mantém pauta curta sem falso positivo', () => {
  assert.deepEqual(compareTitles('Corinthians vence Remo no Brasileirão', 'Remo perde para Corinthians no Brasileirão'), { score: 1, overlap: 2 });
  assert.deepEqual(compareTitles('e o de', 'a da'), { score: 0, overlap: 0 });
  assert.equal(compareTitles('Timão ganha', 'Corinthians vence').score, 0);
});

test('só usa similaridade semântica com score alto e entidade compartilhada', () => {
  assert.equal(shouldClusterByEmbedding(0.82, 1), true);
  assert.equal(shouldClusterByEmbedding(0.81, 4), false);
  assert.equal(shouldClusterByEmbedding(0.94, 0), false);
  assert.equal(shouldClusterByEmbedding(Number.NaN, 2), false);
});

test('classifica editorias com acentos no título', () => {
  assert.equal(classifyTopic('Vitória do Corinthians na Copa'), 'resultados');
  assert.equal(classifyTopic('Corinthians negocia contratação de reforço'), 'mercado-da-bola');
  assert.equal(classifyTopic('Corinthians feminino avança na Copinha'), 'futebol-feminino');
  assert.equal(classifyTopic('Assunto sem tema conhecido'), null);
});

test('aplica pesos editoriais e limites de decisão de publicação', () => {
  const perfect = { sourceReliability: 100, factualConsistency: 100, originality: 100, relevance: 100, freshness: 100, editorialQuality: 100 };
  assert.equal(weightedScore(perfect), 100);
  assert.equal(weightedScore({ ...perfect, sourceReliability: 0, factualConsistency: 0 }), 50);
  assert.equal(editorialDecision(85), 'ELIGIBLE');
  assert.equal(editorialDecision(84), 'REPROCESS');
  assert.equal(editorialDecision(70), 'REPROCESS');
  assert.equal(editorialDecision(69), 'QUARANTINE');
});
