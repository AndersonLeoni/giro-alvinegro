# Contratos de API — proposta inicial

Base `/api/v1`. JSON UTF-8, datas ISO 8601 UTC. Schemas são validados na entrada e saída. APIs administrativas exigem autenticação e autorização; API pública só retorna conteúdo publicado. Exemplos definem forma, não indicam que endpoints já estejam implementados.

## Formato de erro

```json
{"error":{"code":"VALIDATION_ERROR","message":"Dados inválidos","requestId":"uuid","details":[]}}
```

Não retornar stack trace, segredo ou conteúdo bruto sensível. `requestId` correlaciona logs.

## Público

- `GET /articles?category=&cursor=&limit=`: lista publicada, ordenada por `publishedAt` desc; paginação cursor.
- `GET /articles/{slug}`: artigo publicado, fontes atribuídas, categoria, datas e relacionados publicados.
- `GET /categories/{slug}/articles`: feed de categoria.
- `POST /newsletter/subscriptions`: cadastra e inicia double opt-in; resposta genérica para evitar enumeração.
- `GET /share-cards/{articleSlug}?format=og|feed|story`: URL pública estável para card disponível.
- `POST /events/share`: recebe apenas tipo/canal/campanha permitidos; rate limit, sem identificador pessoal.

## Administração

- `GET|POST /admin/sources`, `PATCH|DELETE /admin/sources/{id}`: gestão de fontes; delete lógico se referenciada.
- `GET /admin/raw-articles?status=&sourceId=`: consulta itens coletados.
- `GET /admin/clusters/{id}`: pauta, fontes, linha do tempo e avaliações.
- `GET|POST /admin/articles`, `PATCH /admin/articles/{id}`: rascunhos e versões.
- `POST /admin/articles/{id}/evaluate`: enfileira avaliação/reprocessamento.
- `POST /admin/articles/{id}/publish`: publica somente quando regras e estado permitirem; exige chave de idempotência.
- `POST /admin/articles/{id}/retract`: retira artigo público, registra motivo e auditoria.
- `GET /admin/workflow-executions`: estado e erro sanitizado das execuções.

## Convenções

- `Idempotency-Key` obrigatório em mutações que iniciem publicação, coleta manual, geração de card ou envio de campanha.
- Paginação: `nextCursor`; limites máximos no servidor.
- Concorrência: `ETag`/`If-Match` em edições administrativas para evitar sobrescrita.
- Status HTTP: 400 schema, 401 não autenticado, 403 sem permissão, 404 inexistente/não público, 409 conflito/estado inválido, 429 limite, 5xx falha interna.
- Webhooks internos autenticados por segredo rotacionável e assinatura; nunca aceitar evento de publicação sem validar estado no backend.
- OpenAPI será gerado e versionado junto com os handlers na Fase 4.
