# Contratos de API — versão 1

Base `/api/v1`. JSON UTF-8, datas ISO 8601 UTC. Entrada é validada com Zod; erros não expõem detalhes internos. Endpoints administrativos exigem bearer token e permissão RBAC. A definição OpenAPI é gerada em `/api/docs/openapi.json`. A Fase 4 cobre as rotas abaixo; coleta, avaliação editorial e newsletter entram em fases posteriores.

## Formato de erro

```json
{"error":{"code":"VALIDATION_ERROR","message":"Dados inválidos","requestId":"uuid","details":[]}}
```

Não retornar stack trace, segredo ou conteúdo bruto sensível. `requestId` correlaciona logs.

## Público

- `GET /categories`: editorias ativas.
- `GET /articles?category=&cursor=&limit=`: matérias publicadas, ordenadas por `publishedAt` desc; paginação cursor.
- `GET /articles/{slug}`: matéria publicada, fontes atribuídas, categoria e datas.
- `GET /categories/{slug}/articles`: feed publicado de uma editoria ativa.
- `POST /newsletter/subscriptions`: cadastra e inicia double opt-in; resposta genérica para evitar enumeração.
- `GET /share-cards/{articleSlug}?format=og|feed|story`: URL pública estável para card disponível.
- `POST /events/share`: recebe apenas tipo/canal/campanha permitidos; rate limit, sem identificador pessoal.

## Administração

- `POST /admin/auth/login`, `GET /admin/auth/me`: login JWT (15 minutos) e consulta de identidade/permissões. A criação inicial da conta usa `npm run admin:create` no terminal local.
- `GET|POST /admin/sources`, `GET|PATCH|DELETE /admin/sources/{id}`: gestão auditada de fontes; `DELETE` desativa sem apagar histórico.
- `GET|POST /admin/articles`, `GET|PATCH /admin/articles/{id}`: rascunhos e histórico versionado.
- `POST /admin/articles/{id}/publish`: publica somente com estado `QUEUED`, avaliação `ELIGIBLE` de pelo menos 85 pontos e duas fontes independentes; exige `Idempotency-Key`.
- `POST /admin/articles/{id}/retract`: retira artigo público, registra motivo e auditoria; exige `Idempotency-Key`.
- `GET /admin/raw-articles?status=&sourceId=`, `GET /admin/clusters/{id}`, `POST /admin/articles/{id}/evaluate` e `GET /admin/workflow-executions` permanecem previstos para as fases de ingestão e motor editorial.

## Convenções

- `Idempotency-Key` obrigatório em mutações que iniciem publicação, coleta manual, geração de card ou envio de campanha.
- Paginação: `nextCursor`; limites máximos no servidor.
- Concorrência: ETag numérico e `If-Match` obrigatório em alterações de fonte e edição de rascunho.
- Status HTTP: 400 schema, 401 não autenticado, 403 sem permissão, 404 inexistente/não público, 409 conflito/estado inválido, 429 limite, 5xx falha interna.
- Webhooks internos autenticados por segredo rotacionável e assinatura; nunca aceitar evento de publicação sem validar estado no backend.
- OpenAPI é gerado a partir dos handlers e servido em `/api/docs/openapi.json`.

## Permissões da Fase 4

- `sources:read`, `sources:write`
- `articles:read`, `articles:write`, `articles:publish`
- `raw-articles:read`, `workflows:read`, `users:manage`

A seed cria papéis `admin`, `editor` e `analyst`, mas não cria contas ou senhas. O limite por IP usa armazenamento em memória e serve à instância local única; uma implantação com réplicas precisará de um armazenamento compartilhado para rate limit.
