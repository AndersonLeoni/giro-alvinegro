# Giro Intelligence Engine

## Processamento

Itens `DISCOVERED` entram no processador local a cada minuto ou podem ser processados manualmente pela API. O processador normaliza títulos, tenta detectar uma URL canônica já agrupada, compara títulos recentes e associa o item a uma pauta aberta ou monitorada dos últimos 72 horas. A similaridade Jaccard precisa ser de pelo menos 0,45 e ter dois tokens relevantes em comum. Pautas consultadas são limitadas a 250; cada comparação considera até 30 títulos recentes. Transações seriais e estados do item protegem reprocessamento concorrente.

Uma pauta nova recebe o título original da primeira publicação e uma classificação temática heurística quando palavras-chave são reconhecidas. Os temas correspondem às editorias existentes. Sem correspondência suficiente, `topicKey` fica nulo.

## Duplicação

Uma mesma URL canônica ou manchete normalizada idêntica encontrada em outra fonte marca a nova publicação como `DUPLICATE` e a anexa à pauta já existente. O registro original, URL e fonte permanecem preservados para auditoria. Duplicatas exatas não contam como fontes independentes no gate de publicação.

## Alegações e evidências

O motor cria uma alegação candidata a partir da manchete e registra como evidência a manchete ou o trecho RSS limitado, atribuído à fonte original. A postura inicial é `MENTIONS` e a classificação inicial é `UNVERIFIED`. Similaridade textual não decide se uma informação é verdadeira. Um editor pode vincular itens da mesma pauta à alegação, registrar postura `SUPPORTS`, `CONTRADICTS` ou `MENTIONS` por item e classificar como oficial, corroborada independentemente, atribuída, especulativa, conflitante ou não verificada; cada alteração é auditada. Corroboração exige duas fontes distintas favoráveis; conflito exige fontes distintas favorável e contrária; confirmação oficial exige fonte do tipo `OFFICIAL` favorável.

Esta fase não extrai afirmações semânticas do corpo completo das matérias nem faz fact checking automático: as classificações continuam dependendo de revisão editorial. A Fase 7 acrescenta geração estruturada com Gemini usando somente evidências aprovadas e mantém a publicação bloqueada até revisão e aprovação explícitas.

## Fontes de desenvolvimento

Os feeds RSS da Gazeta Esportiva (Corinthians) e da Central do Timão foram verificados e ativados no ambiente local. O primeiro ciclo trouxe itens recentes para processamento. Dois feeds antigos previamente cadastrados do UOL e do GE retornaram apenas publicações de 2016 e 2008; foram desativados, e os 60 registros históricos coletados por eles foram colocados em quarentena e suas pautas arquivadas. Itens RSS servem para descoberta e atribuição; só matérias originais revisadas e aprovadas entram no portal público.

Para confirmar que os feeds cadastrados continuam atuais antes de habilitá-los em um ambiente novo, confira as publicações recentes nos próprios feeds. Eles permanecem inativos por padrão no seed.

## Rotas administrativas

- `POST /api/v1/admin/raw-articles/{id}/process`
- `POST /api/v1/admin/raw-articles/process-pending`
- `GET /api/v1/admin/clusters`
- `GET /api/v1/admin/clusters/{id}`
- `PATCH /api/v1/admin/clusters/{id}/claims/{claimId}`
