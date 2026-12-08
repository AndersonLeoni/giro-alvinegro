# Contratos de API — versão 1

Base `/api/v1`. JSON UTF-8, datas ISO 8601 UTC. Entrada é validada com Zod; erros não expõem detalhes internos. Endpoints administrativos exigem bearer token e permissão RBAC. A definição OpenAPI é gerada em `/api/docs/openapi.json`.

## Formato de erro

```json
{"error":{"code":"VALIDATION_ERROR","message":"Dados inválidos","requestId":"uuid","details":[]}}
```

Não retornar stack trace, segredo ou conteúdo bruto sensível. `requestId` correlaciona logs.

## Público

- `GET /categories`: editorias ativas.
- `GET /articles?category=&cursor=&limit=`: matérias publicadas, ordenadas por `publishedAt` desc; paginação cursor.
- `GET /articles/{slug}`: matéria publicada, imagem de capa licenciada, fontes atribuídas, categoria e datas.
- `GET /media/articles/{filename}`: entrega PNG editorial próprio previamente vinculado e registrado no banco.
- `GET /categories/{slug}/articles`: feed publicado de uma editoria ativa.
- `POST /newsletter/subscriptions`: cadastra e inicia double opt-in; resposta genérica para evitar enumeração.
- `GET /noticia/{slug}/share/{format}` (portal): gera/reutiliza PNG OG/feed/story em volume durável; o uso registra o card no banco.
- `POST /share-cards/register` (API, rede interna): registra hash, formato, URL pública e versão do template para matéria publicada; idempotente e limitado por IP.
- `POST /events/share`: recebe apenas tipo/canal/campanha permitidos; rate limit, sem identificador pessoal.

## Administração

- `POST /admin/auth/login`, `GET /admin/auth/me`: login JWT (15 minutos) e consulta de identidade/permissões. O login aceita JSON no portal ou HTTP Basic para credenciais protegidas em clientes como n8n. A criação inicial da conta usa `npm run admin:create` no terminal local.
- A área `/admin` usa um proxy same-origin do Next.js; o JWT fica em cookie `HttpOnly`, `Secure` em produção, `SameSite=Strict`, com escopo limitado a `/api/admin` e expiração igual à sessão de 15 minutos da API. O token não é exposto ao JavaScript do navegador.
- `GET|POST /admin/sources`, `GET|PATCH|DELETE /admin/sources/{id}`: gestão auditada de fontes; `DELETE` desativa sem apagar histórico.
- `POST /admin/sources/{id}/fetch`: coleta manual idempotente de feed RSS ativo. A ingestão automática roda na API por padrão; após configurar WF01, `INGESTION_SCHEDULER=n8n` transfere essa agenda ao n8n para evitar coleta duplicada.
- `POST /admin/sources/{id}/fetch` exige `sources:fetch` e chave `Idempotency-Key`.
- `GET /admin/raw-articles?status=&sourceId=`: itens descobertos, com metadados e trecho curto permitido.
- `POST /admin/raw-articles/{id}/process`, `POST /admin/raw-articles/process-pending`: deduplica e agrupa itens descobertos.
- `GET /admin/clusters?status=&topicKey=`, `GET /admin/clusters/{id}`: pautas, fontes, similaridade, linha do tempo e evidências.
- `PATCH /admin/clusters/{id}/claims/{claimId}`: classifica alegação e registra postura (`SUPPORTS`, `CONTRADICTS`, `MENTIONS`) por `rawArticleId` da pauta após revisão; mudanças são auditadas.
- `GET /admin/source-fetches?status=&sourceId=`: tentativas de coleta registradas, incluindo resultado e erro sanitizado.
- `GET /admin/workflow-executions?status=&workflowKey=`: execuções do orquestrador n8n.
- `GET|POST /admin/articles`, `GET|PATCH /admin/articles/{id}`: rascunhos e histórico versionado.
- `PATCH /admin/articles/{id}` aceita correções em matérias publicadas somente com motivo, ETag atual e auditoria.
- `POST /admin/articles/{id}/schedule`: agenda matéria elegível para horário futuro com ETag e chave idempotente; os critérios são revalidados no horário da publicação.
- `POST /admin/articles/{id}/publish`: publica somente com estado `QUEUED`, avaliação `ELIGIBLE` de pelo menos 85 pontos e duas fontes independentes; exige `Idempotency-Key`.
- `POST /admin/articles/{id}/retract`: retira artigo público, registra motivo e auditoria; exige `Idempotency-Key`.
- `POST /admin/articles/{id}/evaluate` e extração semântica de entidades permanecem previstos para etapas posteriores.

## Convenções

- `Idempotency-Key` obrigatório em mutações que iniciem publicação, coleta manual, geração de card ou envio de campanha.
- Paginação: `nextCursor`; limites máximos no servidor.
- Concorrência: ETag numérico e `If-Match` obrigatório em alterações de fonte e edição de rascunho.
- Status HTTP: 400 schema, 401 não autenticado, 403 sem permissão, 404 inexistente/não público, 409 conflito/estado inválido, 429 limite, 5xx falha interna.
- Webhooks internos autenticados por segredo rotacionável e assinatura; nunca aceitar evento de publicação sem validar estado no backend.
- OpenAPI é gerado a partir dos handlers e servido em `/api/docs/openapi.json`.

## Permissões administrativas

- `sources:read`, `sources:write`
- `sources:fetch`
- `articles:read`, `articles:write`, `articles:publish`
- `raw-articles:read`, `workflows:read`, `users:manage`
- `raw-articles:process`, `clusters:read`, `claims:review`

A seed cria papéis `admin`, `editor` e `analyst`, mas não cria contas ou senhas. O limite por IP e o agendador usam a instância local; uma implantação com réplicas precisará de armazenamento compartilhado e coordenação distribuída.
