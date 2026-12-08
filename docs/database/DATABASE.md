# Modelo de dados inicial

PostgreSQL é a fonte de verdade; Prisma ORM 7 gerencia schema e migrações. Modelos usam UUID, timestamps com timezone e nomes de tabelas/colunas em snake_case no banco. Dados publicados sempre preservam proveniência.

## Entidades e relações

- `User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `AuditLog`: identidade administrativa, RBAC e auditoria.
- `Source` 1:N `SourceFetch` e `RawArticle`: configuração da fonte, tentativas de coleta e itens originais normalizados. Restrição única de `(source_id, canonical_url)` quando URL existir; `content_hash` fica disponível como sinal adicional de comparação.
- `StoryCluster` N:M `RawArticle` via `ClusterArticle`; cluster tem assunto, tema heurístico, entidades, status, confiança e timestamps. `FactClaim` agrupa alegações candidatas e `ClaimEvidence` liga cada alegação à manchete/trecho e fonte original.
- `Article` N:M `RawArticle` via `ArticleSource`; `Article` 1:N `ArticleVersion`; artigos também relacionam `Category`, `Tag`, `MediaAsset` e opcionalmente `StoryCluster`.
- `AiGeneration` e `EditorialEvaluation`: modelo/prompt versionados, entradas referenciadas, saída estruturada, notas por critério e resultado; sem guardar segredos.
- `ShareCard` pertence a `Article`, chave idempotente `(article_id, format, template_version)`; a rota do portal armazena PNGs no volume `share_cards_data` e registra hash/URL na API. `ShareEvent` guarda evento agregado/minimizado, sem identidade de quem compartilhou.
- `NewsletterSubscriber`, `NewsletterCampaign`, `NewsletterDelivery`: consentimento, estado de confirmação, descadastro e resultado do envio. Tokens de confirmação/descadastro devem ser armazenados como hash.
- `WorkflowExecution`, `SystemLog`, `SystemMetric`, `SeoMetric`: rastreabilidade operacional com retenção definida.
- `Entity`, `RawArticleEntity`, `StoryClusterEntity`: entidades extraídas e vínculos estruturados; extração semântica de alegações ainda está pendente.

## Regras de integridade

- IDs UUID; timestamps UTC; `created_at`/`updated_at` em entidades mutáveis.
- URLs e slugs normalizados; slug único entre artigos públicos.
- FKs com políticas explícitas. Conteúdo publicado não é apagado em cascata junto de fonte/usuário.
- Índices para status/data, publicação, fonte/data de coleta, relações de cluster e consultas de newsletter.
- Unicidade em chaves de idempotência para ingestão, publicação e geração de cards.
- Restrições SQL cobrem notas/confianças de 0 a 100, similaridade de 0 a 1 e contadores/custos não negativos.
- `RawArticleEmbedding` armazena em pgvector um embedding de 768 dimensões por matéria bruta/modelo; a busca exata usa distância cosseno e considera os 300 vizinhos mais próximos. A versão do modelo e a dimensão ficam registradas. Um índice ANN poderá ser adicionado quando o volume justificar; na ingestão sem `GEMINI_API_KEY`, o processador continua com a comparação lexical.
- Armazenar referência e trecho mínimo permitido de origem, não cópia integral de matérias protegidas.

## Migrações e retenção

Migrações são versionadas e revisadas. Seeds contêm apenas categorias padrão e fontes inativas/identificadas como configuração, nunca notícias fictícias no portal. Retenção de logs, itens brutos e métricas será configurável, documentada e compatível com obrigações de privacidade; exclusão preserva auditoria minimizada quando necessário.

O Prisma usa um banco shadow dedicado (`giro_app_shadow`) em desenvolvimento. A URL fica em `SHADOW_DATABASE_URL`; o Compose cria o banco e habilita pgvector nos dois bancos do aplicativo quando inicializa um volume novo. O shadow URL local usa o superusuário PostgreSQL porque o Prisma recria extensões durante `migrate dev`; `DATABASE_URL` continua usando o usuário restrito `giro_app`. Deploy executa `migrate deploy`, sem usar o shadow.

## Separação de acesso

O usuário `giro` do PostgreSQL é reservado ao n8n. O aplicativo usa o usuário `giro_app`, dono somente do banco `giro_app`; nenhuma credencial real é versionada. `DATABASE_URL` no `.env` local aponta para `localhost` para os comandos Prisma executados no host. O Compose substitui essa URL dentro do contêiner da API para usar o DNS interno `postgres`.

## Diagrama lógico resumido

```text
Source ──< SourceFetch
   └────< RawArticle >──< ClusterArticle >── StoryCluster ──< Article
                              Article ──< ArticleSource >── RawArticle
                              Article ──< ArticleVersion
                              Article ──< ShareCard
                              Article ──< ShareEvent
NewsletterSubscriber ──< NewsletterDelivery >── NewsletterCampaign
```
