# Plano de validação

Este documento define o que será verificado nas fases de implementação; não afirma que testes já existam ou tenham sido executados.

## Camadas

- **Unitários**: schemas, transições de status, canonização de URL, deduplicação, score e gates editoriais, UTMs, montagem de metadados e idempotência.
- **Integração**: Prisma/PostgreSQL, constraints e migrações; API e autorização; adaptadores com fixtures sanitizadas; armazenamento de mídia; webhooks autenticados.
- **Contrato**: OpenAPI e schemas de entrada/saída; compatibilidade dos payloads entre n8n e API.
- **E2E**: artigo publicado aparece na home/categoria/detalhe com fontes e metadados; quarentena não fica pública; formulário de newsletter confirma e permite descadastro; compartilhamento escolhe formato e registra evento permitido.
- **Resiliência**: retries, backoff, timeout, indisponibilidade de fonte/provedor, falha de share card isolada, reexecução idempotente e restauração de backup.
- **Segurança e privacidade**: RBAC, rate limits, sanitização, SSRF em URLs, segredo ausente dos logs, consentimento e retenção.
- **Desempenho/acessibilidade**: páginas mobile, Core Web Vitals, navegação por teclado, contraste e carga nas rotas de leitura.

## Gates antes do release

1. Migrações aplicam e revertem/recuperam em banco descartável.
2. Regras editoriais críticas e estados inválidos cobertos.
3. Conteúdo em rascunho/quarentena jamais retornado pela API pública.
4. Operações de publicação e geração repetidas não duplicam efeito.
5. Fluxo de newsletter demonstra consentimento, confirmação e descadastro.
6. Jobs e logs mantêm correlação sem expor credenciais ou dados pessoais.
7. Backup é restaurado em ambiente isolado.
8. Integrações externas têm testes com mocks e verificação manual controlada antes de ativar.

Dados de fixture devem ser claramente fictícios e nunca alimentar páginas públicas de produção. Cada release registra comandos executados e resultados; nenhum status de teste é presumido.

## Execução local em 8 de dezembro de 2026

- `npm run test:unit`: aprovado, 10 testes, incluindo remetente de newsletter simples e com nome de exibição, rasterização SVG segura, persistência idempotente de share cards e validação de caminhos locais.
- `npm run test:semantic-clustering --workspace @giro-alvinegro/api`: aprovado com duas chamadas reais ao Gemini; embeddings de 768 dimensões persistidos e títulos semanticamente semelhantes agrupados acima do limiar de 0,82. Os registros fictícios de teste foram removidos.
- `npm run db:validate`: aprovado.
- `npm run build:api` e `npm run build:web`: aprovados.
- Containers locais API, web, PostgreSQL e n8n: saudáveis após rebuild/recriação de API e web.
- Smoke tests HTTP: API `http://localhost:4000/health/live` e `/health/ready` (PostgreSQL `ok`), portal `http://localhost:3000/api/health`, `/noticias`, `/categoria/resultados`, `/sitemap.xml`, `/news-sitemap.xml`, `/robots.txt`, os dois artigos publicados, imagem otimizada e artes OG/feed/story responderam `200`; uma arte horizontal, uma feed e uma story foram abertas para inspeção visual.
- Em servidor Next local na porta 3100, a matéria do Remo e os endpoints OG/feed/story/Open Graph responderam `200`, `image/png`, nas dimensões previstas; a arte horizontal foi inspecionada e não repetiu o placar/manchete já desenhados pela capa.
- No Compose em 08/12, as rotas OG/feed/story das duas matérias criaram seis PNGs no volume `share_cards_data` e seis registros `share_cards`; chamadas repetidas mantiveram o mesmo hash e não criaram novas linhas.
- A configuração Compose de produção foi validada com valores fictícios de ambiente, sem usar ou exibir segredos reais.
- `/politica-editorial` e `/sobre` responderam `200`; a política informa explicitamente quando o e-mail de correções não foi configurado.
- Integração/E2E automatizados, carga, auditoria de segurança e teste de restauração de backup continuam pendentes.
- `docker compose -f docker-compose.production.yml config --quiet`: aprovado com valores temporários; não equivale a provisionar domínio nem executar o deploy.
- Configuração da API validada com `NEWSLETTER_FROM_EMAIL=Giro Alvinegro <noticias@giro.example>` sem exibir ou persistir segredos.
