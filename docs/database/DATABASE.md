# Modelo de dados inicial

PostgreSQL é a fonte de verdade; Prisma gerencia schema e migrações. Os nomes abaixo são conceitos e podem virar modelos Prisma com nomes idiomáticos. Dados publicados sempre preservam proveniência.

## Entidades e relações

- `User`, `Role`, `Permission`, `UserRole`, `AuditLog`: identidade administrativa, RBAC e auditoria.
- `Source` 1:N `SourceFetch` e `RawArticle`: configuração da fonte, tentativas de coleta e itens originais normalizados. Restrição única de `(source_id, canonical_url)` quando URL existir; hash adicional para deduplicação.
- `StoryCluster` N:M `RawArticle` via `ClusterArticle`; cluster tem assunto, entidades, status, confiança e timestamps.
- `Article` N:M `RawArticle` via `ArticleSource`; `Article` 1:N `ArticleVersion`; artigos também relacionam `Category`, `Tag`, `MediaAsset` e opcionalmente `StoryCluster`.
- `AiGeneration` e `EditorialEvaluation`: modelo/prompt versionados, entradas referenciadas, saída estruturada, notas por critério e resultado; sem guardar segredos.
- `ShareCard` pertence a `Article`, chave idempotente `(article_id, format, template_version)`; `ShareEvent` guarda evento agregado/minimizado, sem identidade de quem compartilhou.
- `NewsletterSubscriber`, `NewsletterCampaign`, `NewsletterDelivery`: consentimento, estado de confirmação, descadastro e resultado do envio. Tokens de confirmação/descadastro devem ser armazenados como hash.
- `WorkflowExecution`, `SystemLog`, `SystemMetric`, `SeoMetric`: rastreabilidade operacional com retenção definida.

## Regras de integridade

- IDs UUID; timestamps UTC; `created_at`/`updated_at` em entidades mutáveis.
- URLs e slugs normalizados; slug único entre artigos públicos.
- FKs com políticas explícitas. Conteúdo publicado não é apagado em cascata junto de fonte/usuário.
- Índices para status/data, publicação, fonte/data de coleta, relações de cluster e consultas de newsletter.
- Unicidade em chaves de idempotência para ingestão, publicação e geração de cards.
- Embeddings em tabela/coluna vetorial com modelo e dimensão registrados, adicionados na Fase 6; migração habilita extensão só após validar suporte no ambiente.
- Armazenar referência e trecho mínimo permitido de origem, não cópia integral de matérias protegidas.

## Migrações e retenção

Migrações são versionadas e revisadas. Seeds contêm apenas categorias padrão e fontes inativas/identificadas como configuração, nunca notícias fictícias no portal. Retenção de logs, itens brutos e métricas será configurável, documentada e compatível com obrigações de privacidade; exclusão preserva auditoria minimizada quando necessário.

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
