# Giro Intelligence Engine

## Processamento

Itens `DISCOVERED` entram no processador local a cada minuto ou podem ser processados manualmente pela API. O processador normaliza títulos, tenta detectar uma URL canônica já agrupada e compara pautas abertas/monitoradas atualizadas nas últimas 72 horas. A comparação Jaccard (≥ 0,45 e dois tokens relevantes) permanece como fallback determinístico. Quando `GEMINI_API_KEY` está configurada, o processador também calcula embeddings de 768 dimensões com `GEMINI_EMBEDDING_MODEL`, persiste em pgvector e consulta os vizinhos mais próximos com distância cosseno. O agrupamento semântico requer similaridade ≥ 0,82 e ao menos uma entidade/token relevante compartilhado; nesse modo, a busca considera pautas recentes de qualquer editoria para não perder paráfrases classificadas com temas diferentes. Sem embedding ou diante de falha do provedor, o agrupamento lexical continua funcionando com filtro temático. Pautas consultadas são limitadas a 250; cada comparação lexical considera até 30 títulos recentes. Transações seriais e estados do item protegem reprocessamento concorrente.

Uma pauta nova recebe o título original da primeira publicação e uma classificação temática heurística quando palavras-chave são reconhecidas. Os temas correspondem às editorias existentes. Sem correspondência suficiente, `topicKey` fica nulo.

## Duplicação

Uma mesma URL canônica ou manchete normalizada idêntica encontrada em outra fonte marca a nova publicação como `DUPLICATE` e a anexa à pauta já existente. O registro original, URL e fonte permanecem preservados para auditoria. Duplicatas exatas não contam como fontes independentes no gate de publicação.

## Alegações e evidências

O motor cria uma alegação candidata a partir da manchete e registra como evidência a manchete ou o trecho RSS limitado, atribuído à fonte original. A postura inicial é `MENTIONS` e a classificação inicial é `UNVERIFIED`. Similaridade textual não decide se uma informação é verdadeira. Um editor pode vincular itens da mesma pauta à alegação, registrar postura `SUPPORTS`, `CONTRADICTS` ou `MENTIONS` por item e classificar como oficial, corroborada independentemente, atribuída, especulativa, conflitante ou não verificada; cada alteração é auditada. Corroboração exige duas fontes distintas favoráveis; conflito exige fontes distintas favorável e contrária; confirmação oficial exige fonte do tipo `OFFICIAL` favorável.

Esta fase ainda não extrai afirmações semânticas do corpo completo das matérias nem faz fact checking automático: as classificações continuam dependendo de revisão editorial. A geração estruturada usa somente evidências aprovadas; a publicação permanece sujeita aos gates de qualidade e evidência.

## Fontes de desenvolvimento

Os feeds RSS da Gazeta Esportiva (Corinthians) e da Central do Timão foram verificados e ativados no ambiente local. O primeiro ciclo trouxe itens recentes para processamento. Dois feeds antigos previamente cadastrados do UOL e do GE retornaram apenas publicações de 2016 e 2008; foram desativados, e os 60 registros históricos coletados por eles foram colocados em quarentena e suas pautas arquivadas. Itens RSS servem para descoberta e atribuição; só matérias originais revisadas e aprovadas entram no portal público.

Para confirmar que os feeds cadastrados continuam atuais antes de habilitá-los em um ambiente novo, confira as publicações recentes nos próprios feeds. Eles permanecem inativos por padrão no seed.

## Rotas administrativas

- `POST /api/v1/admin/raw-articles/{id}/process`
- `POST /api/v1/admin/raw-articles/process-pending`
- `GET /api/v1/admin/clusters`
- `GET /api/v1/admin/clusters/{id}`
- `PATCH /api/v1/admin/clusters/{id}/claims/{claimId}`
